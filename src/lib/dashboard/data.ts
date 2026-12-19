import { cache } from "react";
import { cookies } from "next/headers";
import { activeSite, isPaused } from "@/lib/active-site";
import { readPreferences } from "@/lib/account/preferences";
import { requireClaims } from "@/lib/auth/session";
import { browserName, deviceOf } from "@/lib/dashboard/browser";
import { onDay } from "@/lib/dashboard/format";
import { buildStats, type ReportEvent } from "@/lib/dashboard/stats";
import type { ReportKind, ReportPriority, ReportStatus } from "@/lib/dashboard/status";
import { monthStart, PLANS, type PlanId } from "@/lib/plans";
import { ENDING } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

/** Newest reports loaded for the overview and the list. */
export const REPORTS_SHOWN = 200;

/** `paused`: the plan covers fewer sites than the owner has, and this one is not the chosen one. */
export type Site = Database["public"]["Tables"]["sites"]["Row"] & { paused: boolean };
export type Report = Database["public"]["Tables"]["reports"]["Row"];
export type ReportEventRow = Database["public"]["Tables"]["report_events"]["Row"];
export type { ReportStatus };

/** A row in the list. A locked report has a page and a time, and nothing else. */
export type ReportItem = {
  id: string;
  siteId: string;
  siteName: string;
  page: string;
  createdAt: string;
} & ({ locked: true } | {
      locked: false;
      ticket: number;
      message: string;
      status: ReportStatus;
      kind: ReportKind;
      priority: ReportPriority;
      browser: string | null;
      /** Name or email of the visitor, when there is one. */
      from: string | null;
      email: string | null;
      hasPicture: boolean;
    }
);

function must<T>(result: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (result.error) throw new Error(result.error.message);
  return result.data as NonNullable<T>;
}

const LOGINS: Record<string, string> = { email: "Email and password", google: "Google", github: "GitHub" };

/** Everything the shell and the overview need. All reads use the owner's session, so RLS applies. */
export const getAccount = cache(async () => {
  const claims = await requireClaims();
  const supabase = await createClient();
  const since = monthStart().toISOString();

  const [user, subscription, siteRows, reportRows, lockedRows, openThisMonth] = await Promise.all([
    supabase.auth.getUser(), // the session token can hold old settings, this does not
    supabase.from("subscriptions").select("plan, status, current_period_end").eq("user_id", claims.sub).maybeSingle(),
    supabase.from("sites").select("*").order("created_at"),
    supabase
      .from("reports")
      .select("id, site_id, message, page_path, status, created_at, user_agent, ticket_no, kind, priority, reporter_name, reporter_email, screenshot_path")
      .order("created_at", { ascending: false })
      .limit(REPORTS_SHOWN),
    supabase.rpc("locked_reports", undefined, { get: true }),
    supabase.from("reports").select("id", { count: "exact" }).gte("created_at", since).limit(1),
  ]);

  if (subscription.error) throw new Error(subscription.error.message);
  if (openThisMonth.error) throw new Error(openThisMonth.error.message);

  const providers: string[] = user.data.user?.app_metadata.providers ?? ["email"];
  const plan: PlanId = subscription.data?.plan ?? "free";
  const end = subscription.data?.status === ENDING ? subscription.data.current_period_end : null;
  const rows = must(siteRows);
  const sites: Site[] = rows.map((site) => ({ ...site, paused: isPaused(plan, rows, site.id) }));
  const proEndsOn = plan === "pro" && end ? onDay(Date.parse(end) / 1000, "short") : null;
  const locked = must(lockedRows);
  const names = new Map(sites.map((site) => [site.id, site.name]));

  const items: ReportItem[] = [
    ...must(reportRows).map((row) => ({
      id: row.id,
      siteId: row.site_id,
      siteName: names.get(row.site_id) ?? "Deleted site",
      page: row.page_path || "/",
      createdAt: row.created_at,
      locked: false as const,
      ticket: row.ticket_no,
      message: row.message,
      status: row.status,
      kind: row.kind,
      priority: row.priority,
      from: row.reporter_name ?? row.reporter_email,
      email: row.reporter_email,
      hasPicture: Boolean(row.screenshot_path),
      browser: browserName(row.user_agent),
    })),
    ...locked.map((row) => ({
      id: row.id,
      siteId: row.site_id,
      siteName: names.get(row.site_id) ?? "Deleted site",
      page: row.page_path || "/",
      createdAt: row.created_at,
      locked: true as const,
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const lockedThisMonth = locked.filter((row) => new Date(row.created_at) >= new Date(since)).length;

  return {
    email: typeof claims.email === "string" ? claims.email : "",
    preferences: readPreferences(user.data.user?.user_metadata),
    hasPassword: providers.includes("email"),
    /** The ways they can log in, in words. */
    logins: providers.map((provider) => LOGINS[provider] ?? provider).join(", "),
    plan,
    limits: PLANS[plan],
    /** Their plan in two to five words. A cancelled Pro says until when, so nobody thinks the cancelling failed. */
    planLabel: proEndsOn ? `Pro until ${proEndsOn}` : `${PLANS[plan].name} plan`,
    proEndsOn,
    sites,
    /** The one site that is on when Free covers fewer than they have. Null when there is nothing to choose. */
    freeSite: sites.length > PLANS.free.sites ? activeSite(sites) : null,
    reports: items,
    newCount: items.filter((item) => !item.locked && item.status === "new").length,
    usedThisMonth: (openThisMonth.count ?? 0) + lockedThisMonth,
    lockedThisMonth,
  };
});

export type Account = Awaited<ReturnType<typeof getAccount>>;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Null when there is no such report for this owner, or when it is locked. */
export async function getReport(id: string): Promise<Report | null> {
  if (!UUID.test(id)) return null;
  await requireClaims();
  const supabase = await createClient();
  const { data, error } = await supabase.from("reports").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** Notes and steps of one ticket, oldest first. */
export async function getReportEvents(id: string): Promise<ReportEventRow[]> {
  if (!UUID.test(id)) return [];
  await requireClaims();
  const supabase = await createClient();
  return must(await supabase.from("report_events").select("*").eq("report_id", id).order("created_at").limit(200));
}

const PAGE = 1000; // the most rows Supabase returns at once
const MAX_PAGES = 12; // two years at the Pro limit

async function readEvents(): Promise<ReportEvent[]> {
  await requireClaims();
  const supabase = await createClient();
  const locked = supabase.rpc("locked_reports", undefined, { get: true }).select("created_at");
  const events: ReportEvent[] = [];

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const rows = must(
      await supabase
        .from("reports")
        .select("status, created_at, user_agent")
        .order("created_at", { ascending: false })
        .order("id")
        .range(page * PAGE, (page + 1) * PAGE - 1),
    );
    for (const row of rows) {
      events.push({ at: Date.parse(row.created_at), status: row.status, device: deviceOf(row.user_agent) });
    }
    if (rows.length < PAGE) break;
  }
  for (const row of must(await locked)) {
    events.push({ at: Date.parse(row.created_at), status: "locked", device: null });
  }
  return events;
}

/** The numbers behind the charts, in the visitor's own time zone. */
export async function getStats() {
  const saved = Number((await cookies()).get("bb-tz")?.value);
  const offset = Number.isFinite(saved) && Math.abs(saved) <= 840 ? saved : 0;
  return buildStats(await readEvents(), Date.now(), offset);
}

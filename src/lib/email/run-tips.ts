import type { User } from "@supabase/supabase-js";
import { isPaused } from "@/lib/active-site";
import { readPreferences } from "@/lib/account/preferences";
import { tellYourBuilder } from "@/lib/dashboard/install";
import { readAppUrl } from "@/lib/env";
import { monthStart } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { readWidgetConfig } from "@/lib/widget/config";
import { planOf } from "@/lib/widget/site";
import { sendOnce } from "./account-emails";
import { nextTip, tipEmail, type Facts } from "./tips";
import { stopUrlOf } from "./unsubscribe";

type Admin = ReturnType<typeof createAdminClient>;

/** Resend's free plan sends 100 a day, and reports come first. Who is left over gets theirs on the next day. */
const MAX_SENDS = 50;
const MAX_MS = 240_000;
const PAGE = 200;
const SENT = "tip_";

const NORMAL_LOOK = JSON.stringify(readWidgetConfig({}));

async function factsOf(admin: Admin, user: User, now: Date): Promise<Facts> {
  const thisMonth = monthStart(now);
  const lastMonth = monthStart(new Date(thisMonth.getTime() - 1));
  const count = () => admin.from("reports").select("id", { count: "exact" }).eq("owner_id", user.id).limit(1);
  const inLastMonth = () => count().gte("created_at", lastMonth.toISOString()).lt("created_at", thisMonth.toISOString());

  const [plan, sites, ...counts] = await Promise.all([
    planOf(admin, user.id),
    admin.from("sites").select("id, name, url, public_key, created_at, first_seen_at, chosen_at, widget").eq("owner_id", user.id).order("created_at"),
    count(),
    count().neq("status", "new"),
    count().gte("created_at", thisMonth.toISOString()),
    inLastMonth(),
    inLastMonth().in("status", ["resolved", "closed"]),
  ]);
  if (sites.error) throw new Error(sites.error.message);
  const [reports, worked, usedThisMonth, cameIn, done] = counts.map(({ count: number, error }) => {
    if (error) throw new Error(error.message);
    return number ?? 0;
  });

  return {
    plan,
    createdAt: user.created_at,
    sites: sites.data.filter((site) => !isPaused(plan, sites.data, site.id)).map((site) => {
      const look = readWidgetConfig(site.widget);
      return {
        id: site.id,
        name: site.name,
        url: site.url,
        createdAt: site.created_at,
        connectedAt: site.first_seen_at,
        changedLook: JSON.stringify(look) !== NORMAL_LOOK,
        label: look.label,
        color: look.color,
        installMessage: tellYourBuilder(site.public_key),
      };
    }),
    reports,
    worked,
    usedThisMonth,
    lastMonth: { reports: cameIn, done },
  };
}

/** When each tip went to this owner, by its id. */
function sentTo(user: User): Record<string, string> {
  return Object.fromEntries(
    Object.entries(user.app_metadata).flatMap(([key, at]) => (key.startsWith(SENT) && typeof at === "string" ? [[key.slice(SENT.length), at]] : [])),
  );
}

async function* allUsers(admin: Admin) {
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PAGE });
    if (error) throw new Error(error.message);
    yield* data.users;
    if (data.users.length < PAGE) return;
  }
}

type Options = {
  /** Counts who would get what, and sends nothing. */
  dry?: boolean;
  /** For tests: one account, and another day. */
  only?: string;
  now?: Date;
};

/** Once a day: every owner who wants tips gets the one that fits, or none. One after the other, to stay under Resend's limit per second. */
export async function runTips({ dry = false, only, now = new Date() }: Options = {}) {
  const admin = createAdminClient();
  const started = Date.now();
  const result = { looked: 0, failed: 0, sent: {} as Record<string, number> };
  let sends = 0;

  for await (const user of allUsers(admin)) {
    if (sends >= MAX_SENDS || Date.now() - started > MAX_MS) break;
    if ((only && user.id !== only) || !user.email || !readPreferences(user.user_metadata).email_tips) continue;
    result.looked += 1;
    try {
      const facts = await factsOf(admin, user, now);
      const tip = nextTip(facts, sentTo(user), now);
      if (!tip) continue;
      const email = tipEmail(tip, facts, { appUrl: readAppUrl(), stopUrl: stopUrlOf(user.id), now, postalAddress: process.env.MAIL_POSTAL_ADDRESS });
      if (!dry && !(await sendOnce(admin, user, `${SENT}${tip.id}`, email, now))) {
        result.failed += 1;
        continue;
      }
      sends += 1;
      result.sent[tip.id] = (result.sent[tip.id] ?? 0) + 1;
    } catch (error) {
      result.failed += 1;
      console.error("tips", error instanceof Error ? error.message : error);
    }
  }
  return result;
}

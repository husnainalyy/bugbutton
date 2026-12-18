import { createHash, randomUUID } from "node:crypto";
import { after } from "next/server";
import { PLANS, monthStart } from "@/lib/plans";
import { savePrompt } from "@/lib/prompt/save";
import { emailOwner, thankVisitor } from "@/lib/reports/emails";
import { payloadSchema, type Payload } from "@/lib/reports/payload";
import { savePicture } from "@/lib/reports/pictures";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkOrigin, findSite, planOf, preflight, reply, withinLimit, type WidgetSite } from "@/lib/widget/site";

/** The prompt and the emails are written after the visitor has their answer. */
export const maxDuration = 60;

const MAX_BODY_BYTES = 4_400_000; // what Vercel lets through
const HOUR = 3600;
const PER_VISITOR = 20; // more than the free plan holds, so an owner who tests alone also gets to report 11
const PER_SITE = 60;

export const OPTIONS = preflight;

type Admin = ReturnType<typeof createAdminClient>;

/** Who sent it, without keeping their address. */
function visitorOf(request: Request): string {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return createHash("sha256").update(address).digest("hex").slice(0, 24);
}

/**
 * How many reports the owner got this month, up to and including this ticket number.
 * No `head: true` here: when many reports come in at once, it made the database API drop other requests.
 */
async function usedThisMonth(admin: Admin, ownerId: string, upTo?: number): Promise<number> {
  let query = admin
    .from("reports")
    .select("id", { count: "exact" })
    .eq("owner_id", ownerId)
    .gte("created_at", monthStart().toISOString())
    .limit(1);
  if (upTo !== undefined) query = query.lte("ticket_no", upTo);
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

function rowOf(payload: Payload, request: Request) {
  const { account } = payload;
  return {
    message: payload.message,
    kind: payload.kind,
    reporter_name: payload.name || account?.name || null,
    reporter_email: payload.email || account?.email || null,
    account: account && (account.id || account.email || account.name) ? account : null,
    page_path: payload.page,
    user_agent: request.headers.get("user-agent")?.slice(0, 400) ?? null,
    viewport: payload.viewport,
    console_errors: payload.errors,
    failed_requests: payload.requests,
    recent_clicks: payload.clicks,
    picked_element: payload.picked,
    context: payload.context,
  };
}

async function save(admin: Admin, site: WidgetSite, payload: Payload, form: FormData, request: Request) {
  const id = randomUUID();
  const folder = `${site.owner_id}/${id}`;
  const [plan, used, shot, ...added] = await Promise.all([
    planOf(admin, site.owner_id),
    usedThisMonth(admin, site.owner_id),
    savePicture(admin, folder, "screenshot", form.get("screenshot")),
    savePicture(admin, folder, "added-1", form.get("picture1")),
    savePicture(admin, folder, "added-2", form.get("picture2")),
  ]);
  const limit = PLANS[plan].reportsPerMonth;
  const lockedAtOnce = used >= limit;
  const { data, error } = await admin
    .from("reports")
    .insert({
      id,
      site_id: site.id,
      owner_id: site.owner_id,
      ...rowOf(payload, request),
      screenshot_path: shot,
      attachment_paths: added.filter((path) => path !== null),
      locked: lockedAtOnce,
      ai_status: "pending", // a locked report gets its prompt when it opens
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  if (lockedAtOnce) return { report: data, plan, filledPlan: false };

  // Reports that came in at the same moment all counted the same number before they were saved.
  // The database gives out ticket numbers one by one, so now each one knows its real place.
  const place = await usedThisMonth(admin, site.owner_id, data.ticket_no);
  const locked = place > limit;
  if (locked) {
    const { error: lockError } = await admin.from("reports").update({ locked }).eq("id", id);
    if (lockError) throw new Error(lockError.message);
  }
  return { report: { ...data, locked }, plan, filledPlan: place === limit };
}

/** A visitor's report. Public, so everything in it is checked, cut and cleaned first. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return reply(413, { error: "The pictures are too big. Take one out and send it again." }, origin);
  }

  let form: FormData;
  let body: unknown;
  try {
    form = await request.formData();
    body = JSON.parse(String(form.get("payload")));
  } catch {
    return reply(400, { error: "This report could not be read." }, origin);
  }
  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) return reply(400, { error: parsed.error.issues[0]?.message ?? "This report could not be read." }, origin);

  try {
    const admin = createAdminClient();
    const site = await findSite(admin, parsed.data.key);
    if (!site) return reply(404, { error: "This key does not belong to a site." }, origin);
    if (!(await checkOrigin(admin, site, origin))) return reply(403, { error: "This site is not allowed to send reports yet." }, origin);

    const [visitorOk, siteOk] = await Promise.all([
      withinLimit(admin, `report:${site.id}:${visitorOf(request)}`, PER_VISITOR, HOUR),
      withinLimit(admin, `report:${site.id}`, PER_SITE, HOUR),
    ]);
    if (!visitorOk || !siteOk) return reply(429, { error: "Too many reports for now. Try again in an hour." }, origin);

    const { report, plan, filledPlan } = await save(admin, site, parsed.data, form, request);
    after(() =>
      Promise.allSettled([
        report.locked ? null : savePrompt(report),
        emailOwner(admin, { site, report, filledPlan: filledPlan && plan === "free" }),
        thankVisitor(admin, { site, report }),
      ]),
    );
    return reply(202, { sent: true }, origin);
  } catch (error) {
    console.error("report", error instanceof Error ? error.message : error);
    return reply(503, { error: "The report could not be saved. Your text is still here, so try again." }, origin);
  }
}

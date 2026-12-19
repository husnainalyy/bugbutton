import { after } from "next/server";
import { sendConnected } from "@/lib/email/account-emails";
import { PLANS } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { readWidgetConfig } from "@/lib/widget/config";
import { checkOrigin, findSite, preflight, reply, standingOf } from "@/lib/widget/site";

const SEEN_EVERY_MS = 60_000;

export const OPTIONS = preflight;

/** How the button looks on this site. Asking for it also marks the site as connected. */
export async function GET(request: Request) {
  const origin = request.headers.get("origin");
  try {
    const admin = createAdminClient();
    const site = await findSite(admin, new URL(request.url).searchParams.get("key"));
    if (!site) return reply(404, { error: "This key does not belong to a site." }, origin);
    if (!(await checkOrigin(admin, site, origin))) {
      return reply(403, { error: "This address is not allowed yet. Allow it on the site's page in BugButton." }, origin);
    }

    // The widget shows no button after a refusal, so a visitor never writes a report that cannot be sent.
    const { plan, paused } = await standingOf(admin, site);
    if (paused) return reply(403, { error: "This site is paused, because the Free plan covers one site. Choose it under Sites in BugButton, or go back to Pro." }, origin);

    const now = new Date();
    const seen = site.last_seen_at ? Date.parse(site.last_seen_at) : 0;
    if (now.getTime() - seen > SEEN_EVERY_MS) {
      await admin
        .from("sites")
        .update({ last_seen_at: now.toISOString(), first_seen_at: site.first_seen_at ?? now.toISOString() })
        .eq("id", site.id);
    }
    if (!site.first_seen_at) after(() => sendConnected(site));
    return reply(200, { config: readWidgetConfig(site.widget), badge: PLANS[plan].badge }, origin);
  } catch (error) {
    console.error("widget", error instanceof Error ? error.message : error);
    return reply(503, { error: "BugButton did not answer. Try again in a minute." }, origin);
  }
}

import { createHash } from "node:crypto";
import { readPreferences } from "@/lib/account/preferences";
import type { Report } from "@/lib/dashboard/data";
import { sendEmail } from "@/lib/email/send";
import { limitEmail, lockedReportEmail, newReportEmail, receivedEmail } from "@/lib/email/templates";
import { readAppUrl } from "@/lib/env";
import { PLANS } from "@/lib/plans";
import { RECEIVED } from "@/lib/reports/answers";
import type { createAdminClient } from "@/lib/supabase/admin";
import { withinLimit, type WidgetSite } from "@/lib/widget/site";

const PER_SITE_AN_HOUR = 20;
const THANKS_A_DAY = 3;
const DAY = 86_400;

type Admin = ReturnType<typeof createAdminClient>;
type Input = { site: WidgetSite; report: Report; filledPlan: boolean };

/** Tells the owner about a new report. Answering that email writes to the visitor, when they left an address. */
export async function emailOwner(admin: Admin, { site, report, filledPlan }: Input) {
  const { data } = await admin.auth.admin.getUserById(site.owner_id);
  const login = data.user?.email;
  const to = site.notify_email ?? login;
  if (!to) return;
  const wants = readPreferences(data.user?.user_metadata);
  const appUrl = readAppUrl();

  if (wants.email_new_reports && (await withinLimit(admin, `mail:${site.id}`, PER_SITE_AN_HOUR, 3600))) {
    await sendEmail({
      to,
      ...(report.locked
        ? lockedReportEmail({ appUrl, siteName: site.name, page: report.page_path ?? "/" })
        : {
            replyTo: report.reporter_email ?? undefined,
            ...newReportEmail({
              appUrl,
              reportId: report.id,
              ticket: report.ticket_no,
              siteName: site.name,
              page: report.page_path ?? "/",
              message: report.message,
              from: [report.reporter_name, report.reporter_email].filter(Boolean).join(", "),
              hasPicture: Boolean(report.screenshot_path),
            }),
          }),
    });
  }
  if (filledPlan && wants.email_limit && login) {
    await sendEmail({ to: login, ...limitEmail({ appUrl, limit: PLANS.free.reportsPerMonth }) });
  }
}

/**
 * Thanks the visitor, on every plan and for locked reports too: they did their part. The address may
 * belong to someone else, so one address gets only a few a day, over all sites.
 */
export async function thankVisitor(admin: Admin, { site, report }: Pick<Input, "site" | "report">) {
  const to = report.reporter_email;
  if (!to) return;
  const address = createHash("sha256").update(to).digest("hex").slice(0, 24);
  if (!(await withinLimit(admin, `thanks:${address}`, THANKS_A_DAY, DAY))) return;
  if (!(await sendEmail({ to, ...receivedEmail({ siteName: site.name, siteUrl: site.url }) }))) return;
  const { error } = await admin
    .from("report_events")
    .insert({ report_id: report.id, owner_id: report.owner_id, kind: "told", body: RECEIVED });
  if (error) console.error("thank you history", error.message);
}

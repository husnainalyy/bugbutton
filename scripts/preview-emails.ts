import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tellYourBuilder } from "../src/lib/dashboard/install";
import { LOGO } from "../src/lib/email/logo";
import * as mail from "../src/lib/email/templates";
import { TIPS, tipEmail, type Facts } from "../src/lib/email/tips";

/* `npm run emails` writes every email with example data, to look at in a browser. It sends nothing. */
const out = path.resolve(import.meta.dirname, "../.next/emails");
const appUrl = "http://localhost:3000";
const stopUrl = `${appUrl}/unsubscribe?token=example`;
const now = new Date("2027-01-03T09:00:00Z");
const site = { siteName: "Recipe box", siteUrl: "https://recipebox.lovable.app" };
const owner: Facts = {
  plan: "free",
  createdAt: "2026-12-18T09:00:00Z",
  sites: [
    {
      id: "1", name: site.siteName, url: site.siteUrl, createdAt: "2026-12-18T09:00:00Z", connectedAt: "2026-12-19T09:00:00Z", changedLook: false,
      label: "Report a bug", color: "#20e7b7", installMessage: tellYourBuilder("bb_pk_example"),
    },
  ],
  reports: 14, usedThisMonth: 8, worked: 0, lastMonth: { reports: 6, done: 4 },
};
const message = "Save does nothing. I filled in the whole recipe and pressed Save three times.";

const emails: Record<string, { subject: string; html: string; text: string }> = {
  welcome: mail.welcomeEmail({ appUrl, stopUrl }),
  connected: mail.connectedEmail({ appUrl, siteId: "1", ...site, label: "Report a bug", color: "#20e7b7" }),
  new_report: mail.newReportEmail({ appUrl, reportId: "1", ticket: 7, siteName: site.siteName, page: "/recipes/new", message, from: "Omar, omar@example.com", hasPicture: true }),
  limit: mail.limitEmail({ appUrl, limit: 10 }),
  locked_report: mail.lockedReportEmail({ appUrl, siteName: site.siteName, page: "/recipes/new" }),
  visitor_thanks: mail.receivedEmail(site),
  visitor_fixed: mail.answerEmail({ ...site, template: "fixed", text: "The problem you told us about is fixed. Thank you for your help.", credits: 50, message }),
  pro_started: mail.proStartedEmail({ appUrl, price: "$9 a month", nextOn: "18 January 2027" }),
  payment_failed: mail.paymentFailedEmail({ appUrl, price: "$9 a month" }),
  pro_ended: mail.proEndedEmail({ appUrl, active: site.siteName, paused: 9 }),
  confirm_address: mail.confirmAddressEmail({ siteName: site.siteName, href: appUrl }),
  test: mail.testEmail(appUrl),
  ...Object.fromEntries(TIPS.map((tip) => [`tip_${tip.id}`, tipEmail(tip, owner, { appUrl, stopUrl, now })])),
};

mkdirSync(out, { recursive: true });
for (const [name, { html, text }] of Object.entries(emails)) {
  writeFileSync(path.join(out, `${name}.html`), html.replaceAll(`cid:${LOGO.id}`, `data:image/png;base64,${LOGO.png}`));
  writeFileSync(path.join(out, `${name}.txt`), text);
}
const list = Object.entries(emails).map(([name, { subject }]) => `<li><a href="${name}.html">${name}</a> ${subject}</li>`);
writeFileSync(path.join(out, "index.html"), `<!doctype html><meta charset="utf-8"><title>BugButton emails</title><body style="font:16px/1.8 sans-serif;padding:32px"><ul>${list.join("")}</ul>`);
console.log(`${Object.keys(emails).length} emails in ${out}/index.html`);

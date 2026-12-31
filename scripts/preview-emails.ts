import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { LOGO } from "../src/lib/email/logo";
import * as mail from "../src/lib/email/templates";

/* `npm run emails` writes every email with example data, to look at in a browser. It sends nothing. */
const out = path.resolve(import.meta.dirname, "../.next/emails");
const appUrl = "http://localhost:3000";
const site = { siteName: "Recipe box", siteUrl: "https://recipebox.lovable.app" };
const message = "Save does nothing. I filled in the whole recipe and pressed Save three times.";

const emails: Record<string, { subject: string; html: string; text: string }> = {
  welcome: mail.welcomeEmail({ appUrl }),
  connected: mail.connectedEmail({ appUrl, siteId: "1", ...site, label: "Report a bug", color: "#20e7b7" }),
  new_report: mail.newReportEmail({ appUrl, reportId: "1", ticket: 7, siteName: site.siteName, page: "/recipes/new", message, from: "Omar, omar@example.com", hasPicture: true }),
  limit: mail.limitEmail({ appUrl, limit: 10 }),
  locked_report: mail.lockedReportEmail({ appUrl, siteName: site.siteName, page: "/recipes/new" }),
  visitor_thanks: mail.receivedEmail(site),
  visitor_fixed: mail.answerEmail({ ...site, template: "fixed", text: "The problem you told us about is fixed. Thank you for your help.", message }),
  pro_started: mail.proStartedEmail({ appUrl, price: "$9 a month, plus tax where it applies", nextOn: "18 January 2027" }),
  payment_failed: mail.paymentFailedEmail({ appUrl, price: "$9 a month, plus tax where it applies" }),
  pro_ended: mail.proEndedEmail({ appUrl, active: site.siteName, paused: 9 }),
  confirm_address: mail.confirmAddressEmail({ siteName: site.siteName, href: appUrl }),
  test: mail.testEmail(appUrl),
};

mkdirSync(out, { recursive: true });
for (const [name, { html, text }] of Object.entries(emails)) {
  writeFileSync(path.join(out, `${name}.html`), html.replaceAll(`cid:${LOGO.id}`, `data:image/png;base64,${LOGO.png}`));
  writeFileSync(path.join(out, `${name}.txt`), text);
}
const list = Object.entries(emails).map(([name, { subject }]) => `<li><a href="${name}.html">${name}</a> ${subject}</li>`);
writeFileSync(path.join(out, "index.html"), `<!doctype html><meta charset="utf-8"><title>BugButton emails</title><body style="font:16px/1.8 sans-serif;padding:32px"><ul>${list.join("")}</ul>`);
console.log(`${Object.keys(emails).length} emails in ${out}/index.html`);

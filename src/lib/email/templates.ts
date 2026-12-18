import { answerOf, creditsLine, type Answer } from "@/lib/reports/answers";
import type { Email } from "./send";

type Content = Omit<Email, "to">;

/** Reporter text is untrusted. It goes into an email as text, never as markup. */
function escape(value: string): string {
  const map: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return value.replace(/[&<>"']/g, (char) => map[char]);
}

/** Subjects are one line. A line break in a site name must not add a header. */
const oneLine = (value: string, max: number) => value.replace(/\s+/g, " ").trim().slice(0, max);

type Layout = {
  /** Who the email speaks for. Visitors know the site, not us. */
  brand?: string;
  title: string;
  body: string;
  /** One sentence that has to stand out. */
  extra?: string;
  quote?: string;
  button: string;
  href: string;
  foot: string;
};

function layout({ brand = "bugbutton", title, body, extra, quote, button, href, foot }: Layout): Pick<Content, "html" | "text"> {
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#efefed;font-family:'DM Sans',Helvetica,Arial,sans-serif;color:#121212">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:22px"><tr><td style="padding:32px">
<p style="margin:0 0 28px;font-size:17px;font-weight:700">${escape(brand)}</p>
<h1 style="margin:0 0 12px;font-size:26px;line-height:1.15;font-weight:600;letter-spacing:-0.5px">${escape(title)}</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#4f4f4c;white-space:pre-line">${escape(body)}</p>
${extra ? `<p style="margin:0 0 20px;font-size:15px;line-height:1.5;font-weight:600">${escape(extra)}</p>` : ""}
${quote ? `<p style="margin:0 0 24px;padding:14px 16px;border-radius:14px;background:#f1f1ef;font-size:15px;line-height:1.5;white-space:pre-wrap">${escape(quote)}</p>` : ""}
<a href="${escape(href)}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#121212;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none">${escape(button)}</a>
<p style="margin:28px 0 0;font-size:12.5px;line-height:1.5;color:#636360">${escape(foot)}</p>
</td></tr></table></td></tr></table></body></html>`;
  return { html, text: [title, body, extra, quote, `${button}: ${href}`, foot].filter(Boolean).join("\n\n") };
}

const SETTINGS_NOTE = "You can turn these emails off in BugButton, under Settings, Emails.";

export function testEmail(appUrl: string): Content {
  return {
    subject: "BugButton emails work",
    ...layout({
      title: "Emails work",
      body: "When a visitor reports a bug, you get an email like this one, with their words and a link to the fix prompt.",
      button: "Open your dashboard",
      href: `${appUrl}/dashboard`,
      foot: "You asked for this test in Settings.",
    }),
  };
}

type NewReport = {
  appUrl: string;
  reportId: string;
  ticket: number;
  siteName: string;
  page: string;
  message: string;
  /** Name and email the visitor gave, or an empty string. */
  from: string;
  hasPicture: boolean;
};

/** MAIL-1. The report endpoint sends this. */
export function newReportEmail({ appUrl, reportId, ticket, siteName, page, message, from, hasPicture }: NewReport): Content {
  const who = from ? oneLine(from, 160) : "A visitor";
  return {
    subject: oneLine(`Bug #${ticket} on ${siteName}: ${message}`, 120),
    ...layout({
      title: `New bug report on ${oneLine(siteName, 80)}`,
      body: `${who} wrote this on ${oneLine(page, 120)}:`,
      quote: message.slice(0, 400),
      button: hasPicture ? "See the screenshot and the fix prompt" : "Read it and copy the fix prompt",
      href: `${appUrl}/dashboard/reports/${reportId}`,
      foot: from.includes("@") ? `Answer this email to write to the visitor. ${SETTINGS_NOTE}` : SETTINGS_NOTE,
    }),
  };
}

/** The report is over the free limit, so the email does not give its words away either. */
export function lockedReportEmail({ appUrl, siteName, page }: { appUrl: string; siteName: string; page: string }): Content {
  return {
    subject: oneLine(`A bug report on ${siteName} is waiting`, 120),
    ...layout({
      title: "A report is waiting",
      body: `A visitor reported a problem on ${oneLine(siteName, 80)}, on ${oneLine(page, 120)}. It is saved, and opens when you upgrade.`,
      button: "See the plans",
      href: `${appUrl}/dashboard/billing?plan=pro&period=month`,
      foot: SETTINGS_NOTE,
    }),
  };
}

type ToVisitor = { siteName: string; siteUrl: string };

/**
 * Goes out by itself for every report with an address. Anyone can type any address into the widget,
 * so this repeats nothing the visitor wrote, and does not show the owner's address.
 */
export function receivedEmail({ siteName, siteUrl }: ToVisitor): Content {
  const name = oneLine(siteName, 80);
  return {
    fromName: name,
    subject: oneLine(`Thank you for your report on ${name}`, 120),
    ...layout({
      brand: name,
      title: "Thank you for telling us",
      body: `Your report reached ${name}. If they have a question or news about it, they write to you at this address.`,
      button: `Open ${name}`,
      href: siteUrl,
      foot: `You get this because this address was left with a report on ${name}. If that was not you, ignore it. Answers to this email are not read.`,
    }),
  };
}

type ToReporter = ToVisitor & Pick<Answer, "template" | "text" | "credits"> & { message: string };

/** Written by the owner from a ready text, and sent when they press the button. */
export function answerEmail({ siteName, siteUrl, template, text, credits, message }: ToReporter): Content {
  const name = oneLine(siteName, 80);
  const { subject, title } = answerOf(template);
  return {
    fromName: name,
    subject: oneLine(subject(name), 120),
    ...layout({
      brand: name,
      title,
      body: text,
      extra: credits === null ? undefined : creditsLine(credits),
      quote: `You wrote: ${message.slice(0, 400)}`,
      button: `Open ${name}`,
      href: siteUrl,
      foot: `Answer this email to write to ${name}. You get it because you left your address with a report there.`,
    }),
  };
}

/** A new address for reports has to be confirmed by the person who reads it. */
export function confirmAddressEmail({ siteName, href }: { siteName: string; href: string }): Content {
  const name = oneLine(siteName, 80);
  return {
    subject: oneLine(`Confirm: get bug reports from ${siteName} here`, 120),
    ...layout({
      title: "Get bug reports at this address?",
      body: `Someone asked BugButton to send bug reports from ${name} to you. Confirm it and they start coming here.`,
      button: "Yes, send them here",
      href,
      foot: "The link works for one day. If you did not expect this, do nothing and you will get no more emails.",
    }),
  };
}

export function limitEmail({ appUrl, limit }: { appUrl: string; limit: number }): Content {
  return {
    subject: `You used all ${limit} free reports this month`,
    ...layout({
      title: `You used all ${limit} free reports this month`,
      body: "New reports are still saved. They stay locked until you upgrade.",
      button: "See the plans",
      href: `${appUrl}/dashboard/billing`,
      foot: SETTINGS_NOTE,
    }),
  };
}

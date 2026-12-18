import type { Email } from "./send";

type Content = Omit<Email, "to">;

/** Reporter text is untrusted. It goes into an email as text, never as markup. */
function escape(value: string): string {
  const map: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return value.replace(/[&<>"']/g, (char) => map[char]);
}

/** Subjects are one line. A line break in a site name must not add a header. */
const oneLine = (value: string, max: number) => value.replace(/\s+/g, " ").trim().slice(0, max);

type Layout = { title: string; body: string; quote?: string; button: string; href: string; foot: string };

function layout({ title, body, quote, button, href, foot }: Layout): Pick<Content, "html" | "text"> {
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#efefed;font-family:'DM Sans',Helvetica,Arial,sans-serif;color:#121212">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:22px"><tr><td style="padding:32px">
<p style="margin:0 0 28px;font-size:17px;font-weight:700">bugbutton</p>
<h1 style="margin:0 0 12px;font-size:26px;line-height:1.15;font-weight:600;letter-spacing:-0.5px">${escape(title)}</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#4f4f4c">${escape(body)}</p>
${quote ? `<p style="margin:0 0 24px;padding:14px 16px;border-radius:14px;background:#f1f1ef;font-size:15px;line-height:1.5;white-space:pre-wrap">${escape(quote)}</p>` : ""}
<a href="${escape(href)}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#121212;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none">${escape(button)}</a>
<p style="margin:28px 0 0;font-size:12.5px;line-height:1.5;color:#636360">${escape(foot)}</p>
</td></tr></table></td></tr></table></body></html>`;
  return { html, text: [title, body, quote, `${button}: ${href}`, foot].filter(Boolean).join("\n\n") };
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

type NewReport = { appUrl: string; reportId: string; siteName: string; page: string; message: string };

/** MAIL-1. The report endpoint sends this, at most once per site every 10 minutes. */
export function newReportEmail({ appUrl, reportId, siteName, page, message }: NewReport): Content {
  return {
    subject: oneLine(`New bug report on ${siteName}`, 120),
    ...layout({
      title: `New bug report on ${oneLine(siteName, 80)}`,
      body: `A visitor wrote this on ${oneLine(page, 120)}:`,
      quote: message.slice(0, 400),
      button: "Read it and copy the fix prompt",
      href: `${appUrl}/dashboard/reports/${reportId}`,
      foot: SETTINGS_NOTE,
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

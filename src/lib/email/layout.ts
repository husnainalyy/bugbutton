import { LOGO } from "./logo";

/* One look for every email, from the dashboard: white card, black pill, mint mark. Written as tables with
   inline styles, because mail programs drop style sheets, flexbox and SVG. Colors follow dashboard.css. */
const PAGE = "#f3f5f4";
const INK = "#121212";
const QUIET = "#4f4f4c";
const FAINT = "#5f5f5c";
const WELL = "#f1f3f2";
const LINE = "#e3e6e4";
const MINT = "#20e7b7";
const FONT = "'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

/** Names, reports and pages are written by other people. They go into an email as text, never as markup. */
export function escape(value: string): string {
  const map: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return value.replace(/[&<>"']/g, (char) => map[char]);
}

/** Subjects are one line. A line break in a site name must not add a header. */
export const oneLine = (value: string, max: number) => value.replace(/\s+/g, " ").trim().slice(0, max);

/** A part of an email, once for the eye and once as plain text. */
export type Block = { html: string; text: string };

const table = (inner: string, style = "", attributes = "") =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ${attributes} style="border-collapse:separate;${style}">${inner}</table>`;

export function paragraph(value: string, strong = false): Block {
  return {
    html: `<p style="margin:0 0 20px;font-size:16px;line-height:1.55;color:${strong ? INK : QUIET};${strong ? "font-weight:600;" : ""}white-space:pre-line">${escape(value)}</p>`,
    text: value,
  };
}

export function quote(value: string): Block {
  return {
    html: table(
      `<tr><td width="4" style="background:${MINT};border-radius:4px;font-size:0">&nbsp;</td><td style="padding:4px 0 4px 18px;font-size:18px;line-height:1.45;color:${INK};font-weight:500;white-space:pre-wrap;overflow-wrap:anywhere">${escape(value)}</td></tr>`,
      "margin:4px 0 28px",
    ),
    text: value,
  };
}

export function code(value: string): Block {
  return {
    html: `<p style="margin:4px 0 28px;padding:18px 20px;border-radius:16px;background:${INK};color:#f6f6f4;font-family:${MONO};font-size:12.5px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word">${escape(value)}</p>`,
    text: value,
  };
}

/** What to do, in order. */
export function steps(items: [title: string, body: string][]): Block {
  const rows = items.map(
    ([title, body], i) =>
      `<tr><td width="32" valign="top" style="padding:16px 0;${i ? `border-top:1px solid ${LINE}` : ""}"><span style="display:block;width:26px;font-size:15px;line-height:24px;font-weight:600;color:${FAINT}">${i + 1}</span></td><td valign="top" style="padding:16px 0;${i ? `border-top:1px solid ${LINE}` : ""}"><span style="display:block;font-size:16px;line-height:24px;font-weight:600;color:${INK}">${escape(title)}</span><span style="display:block;font-size:15px;line-height:1.5;color:${QUIET}">${escape(body)}</span></td></tr>`,
  );
  return { html: table(rows.join(""), "margin:0 0 24px"), text: items.map(([title, body], i) => `${i + 1}. ${title}\n   ${body}`).join("\n") };
}

/** Label on the left, value on the right, like the receipt on the Billing page. */
export function facts(items: [label: string, value: string][]): Block {
  const rows = items.map(
    ([label, value]) =>
      `<tr><td style="padding:13px 16px 13px 0;border-bottom:1px solid ${LINE};font-size:14px;color:${QUIET}">${escape(label)}</td><td align="right" style="padding:13px 0;border-bottom:1px solid ${LINE};font-size:15px;font-weight:600;color:${INK};overflow-wrap:anywhere">${escape(value)}</td></tr>`,
  );
  return { html: table(rows.join(""), "margin:0 0 28px"), text: items.map(([label, value]) => `${label}: ${value}`).join("\n") };
}

/** Up to three big numbers next to each other. Only real ones. */
export function figures(items: [value: string, label: string][]): Block {
  const cells = items.map(
    ([value, label], i) =>
      `<td width="${Math.floor(100 / items.length)}%" valign="top" style="padding:${i ? "0 0 0 10px" : "0"}">${table(`<tr><td style="padding:18px 18px 16px;border-radius:18px;background:${i ? WELL : INK}"><span style="display:block;font-size:32px;line-height:1;font-weight:600;letter-spacing:-1px;color:${i ? INK : "#ffffff"}">${escape(value)}</span><span style="display:block;margin-top:8px;font-size:13px;line-height:1.35;color:${i ? QUIET : "#c9c9c6"}">${escape(label)}</span></td></tr>`)}</td>`,
  );
  return { html: table(`<tr>${cells.join("")}</tr>`, "margin:4px 0 28px"), text: items.map(([value, label]) => `${label}: ${value}`).join("\n") };
}

/** How much of the month is used. */
export function meter(used: number, limit: number): Block {
  const share = Math.min(100, Math.round((used / limit) * 100));
  const rest = share < 100 ? `<td style="font-size:0;line-height:0">&nbsp;</td>` : "";
  return {
    html: table(
      `<tr><td style="padding:22px 24px 24px;border-radius:20px;background:${INK}"><span style="font-size:36px;line-height:1;font-weight:600;letter-spacing:-1px;color:#ffffff">${used}</span><span style="font-size:15px;color:#c9c9c6">&nbsp; of ${limit} reports used</span>${table(`<tr><td width="${share}%" height="10" style="background:${MINT};border-radius:10px;font-size:0;line-height:0">&nbsp;</td>${rest}</tr>`, "margin-top:18px;background:#333333;border-radius:10px")}</td></tr>`,
      "margin:4px 0 28px",
    ),
    text: `${used} of ${limit} reports used`,
  };
}

const bar = (width: string, height = 8, color = "#d5d9d7") =>
  `<div style="width:${width};height:${height}px;border-radius:${height}px;background:${color};font-size:0;line-height:0">&nbsp;</div>`;
const gap = (height: number) => `<div style="height:${height}px;font-size:0;line-height:0">&nbsp;</div>`;

/** A drawing of what the owner gets. The words are an example and say so. */
export function reportPicture(): Block {
  const prompt = "The save request is refused by a row policy on recipes. Let signed-in people add their own rows, and test it once.";
  const card = `<tr><td style="padding:22px;border-radius:18px;background:#ffffff">
<p style="margin:0 0 10px;font-size:12.5px;line-height:1.3;color:${FAINT}"><span style="display:inline-block;width:8px;height:8px;border-radius:8px;background:${MINT}"></span>&nbsp; New &nbsp;&nbsp; #7 &nbsp;&nbsp; /recipes/new</p>
<p style="margin:0 0 16px;font-size:20px;line-height:1.2;font-weight:600;letter-spacing:-0.4px;color:${INK}">Save does nothing</p>
${table(`<tr><td style="padding:16px;border-radius:14px;background:${WELL}">${bar("38%", 10, "#c3c9c6")}${gap(12)}${bar("100%", 34, "#e0e4e2")}${gap(10)}<div style="width:72px;padding:6px 0;border-radius:20px;background:#ffffff;border:2px solid ${INK};font-size:11px;line-height:1.2;font-weight:600;text-align:center;color:${INK}">Save</div></td></tr>`)}
${gap(12)}${table(`<tr><td style="padding:14px 16px;border-radius:14px;background:${INK}"><span style="display:block;margin-bottom:6px;font-size:12px;font-weight:600;color:${MINT}">Fix prompt</span><span style="display:block;font-family:${MONO};font-size:11.5px;line-height:1.6;color:#f6f6f4">${prompt}</span></td></tr>`)}
</td></tr>`;
  return {
    html: table(`<tr><td class="stage" style="padding:28px;border-radius:24px;background:${MINT}">${table(card)}<p style="margin:14px 0 0;font-size:12px;line-height:1.3;color:${INK};text-align:center">An example report</p></td></tr>`, "margin:4px 0 28px"),
    text: `An example report: "Save does nothing", on /recipes/new, with a screenshot and this fix prompt: ${prompt}`,
  };
}

/** The button on a page, in the owner's own color and words. */
export function buttonPicture(label: string, color: string): Block {
  const safe = /^#[0-9a-f]{6}$/i.test(color) ? color : MINT;
  return {
    html: table(
      `<tr><td class="stage" style="padding:28px 0 28px 28px;border-radius:24px;background:${WELL}">${table(
        `<tr><td style="padding:24px 0 24px 24px;border-radius:18px 0 0 18px;background:#ffffff">${bar("46%", 14, "#c3c9c6")}${gap(16)}${bar("78%")}${gap(10)}${bar("64%")}${gap(20)}<table role="presentation" align="right" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:13px 20px 13px 16px;border-left:4px solid ${safe};border-radius:12px 0 0 12px;background:${INK};font-size:14px;line-height:1.2;font-weight:600;color:#ffffff">${escape(label)}</td></tr></table></td></tr>`,
      )}</td></tr>`,
      "margin:4px 0 28px",
    ),
    text: "",
  };
}

type Link = { label: string; href: string };

type Layout = {
  /** Who the email speaks for. Visitors know the site, not us. */
  brand?: string;
  /** The grey line a mailbox shows after the subject. */
  preview?: string;
  title: string;
  blocks: Block[];
  button: Link;
  foot: string;
  links?: Link[];
};

export function layout({ brand, preview, title, blocks, button, foot, links = [] }: Layout): { html: string; text: string } {
  const head = brand
    ? `<span style="font-size:17px;line-height:28px;font-weight:700;color:${INK}">${escape(brand)}</span>`
    : `<img src="cid:${LOGO.id}" width="${LOGO.width}" height="${LOGO.height}" alt="bugbutton" style="display:block;border:0;font-size:20px;font-weight:700;color:${INK}">`;
  const stop = brand || /[.?]$/.test(title) ? "" : `<span style="color:${MINT}">.</span>`;
  const extra = links.map(({ label, href }) => `<a href="${escape(href)}" style="color:${FAINT};text-decoration:underline">${escape(label)}</a>`).join(" &nbsp; ");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${escape(title)}</title>
<style>@media (max-width:520px){.card{padding:28px 22px!important}.title{font-size:28px!important}.stage{padding-top:18px!important;padding-bottom:18px!important;padding-left:18px!important}}</style></head>
<body style="margin:0;padding:0;background:${PAGE};font-family:${FONT};color:${INK};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escape(oneLine(preview ?? blocks[0]?.text ?? "", 140))}</div>
${table(`<tr><td align="center" style="padding:36px 14px 48px">${table(
    `<tr><td style="padding:0 8px 22px">${head}</td></tr>
<tr><td class="card" style="padding:44px;border-radius:28px;background:#ffffff">
<h1 class="title" style="margin:0 0 16px;font-size:34px;line-height:1.08;font-weight:600;letter-spacing:-1.1px;color:${INK};overflow-wrap:anywhere">${escape(title)}${stop}</h1>
${blocks.map((block) => block.html).join("\n")}
<a href="${escape(button.href)}" style="display:inline-block;padding:15px 26px;border-radius:999px;background:${INK};color:#ffffff;font-size:15px;line-height:1.25;font-weight:600;text-decoration:none">${escape(button.label)}</a>
</td></tr>
<tr><td style="padding:24px 8px 0;font-size:13px;line-height:1.55;color:${FAINT}">${escape(foot)}${extra ? `<br>${extra}` : ""}</td></tr>`,
    "max-width:600px;text-align:left",
  )}</td></tr>`, `background:${PAGE}`)}
</body></html>`;
  const text = [title, ...blocks.map((block) => block.text), `${button.label}: ${button.href}`, foot, ...links.map(({ label, href }) => `${label}: ${href}`)];
  return { html, text: text.filter(Boolean).join("\n\n") };
}

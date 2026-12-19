import { PLANS } from "@/lib/plans";
import { answerOf, creditsLine, type Answer } from "@/lib/reports/answers";
import { buttonPicture, facts, layout, meter, oneLine, paragraph, quote, reportPicture, steps, type Block } from "./layout";
import type { Email } from "./send";

type Content = Omit<Email, "to">;

/** The plain shape most emails have: a sentence, sometimes a quote, and one button. */
type Simple = { brand?: string; preview?: string; title: string; body: string; extra?: string; quoted?: string; more?: Block[]; button: string; href: string; foot: string };

const simple = ({ brand, preview, title, body, extra, quoted, more = [], button, href, foot }: Simple) =>
  layout({
    brand,
    preview,
    title,
    blocks: [paragraph(body), ...(extra ? [paragraph(extra, true)] : []), ...(quoted ? [quote(quoted)] : []), ...more],
    button: { label: button, href },
    foot,
  });

const SETTINGS_NOTE = "You can turn these emails off in BugButton, under Settings, Emails.";

export function testEmail(appUrl: string): Content {
  return {
    subject: "BugButton emails work",
    ...simple({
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
    ...simple({
      title: `New bug report on ${oneLine(siteName, 80)}`,
      body: `${who} wrote this on ${oneLine(page, 120)}:`,
      quoted: message.slice(0, 400),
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
    ...simple({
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
    ...simple({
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
    ...simple({
      brand: name,
      title,
      body: text,
      extra: credits === null ? undefined : creditsLine(credits),
      quoted: `You wrote: ${message.slice(0, 400)}`,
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
    ...simple({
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
    ...simple({
      title: `You used all ${limit} free reports this month`,
      body: "New reports are still saved. They stay locked until you upgrade, or you can wait: the count starts again on the 1st.",
      more: [meter(limit, limit)],
      button: "See the plans",
      href: `${appUrl}/dashboard/billing`,
      foot: SETTINGS_NOTE,
    }),
  };
}

/** MAIL-2. Straight after sign-up. */
export function welcomeEmail({ appUrl, stopUrl }: { appUrl: string; stopUrl: string }): Content {
  const { sites, reportsPerMonth } = PLANS.free;
  return {
    subject: "Welcome to BugButton",
    ...layout({
      preview: "Three short steps, and your visitors can tell you what broke.",
      title: "Visitors report the bug. You paste the fix",
      blocks: [
        paragraph("Welcome to BugButton. From now on a visitor can tell you what broke without leaving your page. You get their words, a screenshot, the errors, and a prompt for your AI builder."),
        reportPicture(),
        steps([
          ["Add your site", "Give it a name and its address."],
          ["Paste one message", "We write it for you. It works in Lovable, Cursor, Bolt and v0."],
          ["Send yourself a report", "Press the button on your own site and see what comes in."],
        ]),
        paragraph(`Free covers ${sites} site and ${reportsPerMonth} reports a month. No card needed.`),
      ],
      button: { label: "Add your site", href: `${appUrl}/dashboard/sites/new` },
      foot: "You get this because someone made a BugButton account with this address. If that was not you, stop the emails below and nothing more comes.",
      links: [{ label: "Stop emails with tips", href: stopUrl }],
    }),
  };
}

type Connected = { appUrl: string; siteId: string; siteName: string; siteUrl: string; label: string; color: string };

/** The first time the button loads on the owner's site. */
export function connectedEmail({ appUrl, siteId, siteName, siteUrl, label, color }: Connected): Content {
  const name = oneLine(siteName, 80);
  return {
    subject: oneLine(`Your button is live on ${name}`, 120),
    ...layout({
      title: `Your button is live on ${name}`,
      blocks: [
        paragraph("We saw it load for the first time. Every visitor can now tell you what went wrong."),
        buttonPicture(label, color),
        steps([
          ["Send one yourself", `Open ${siteUrl}, press the button and write a few words.`],
          ["Make it yours", "Change its place, color and words. You see it on a phone while you do."],
        ]),
      ],
      button: { label: "Open the site page", href: `${appUrl}/dashboard/sites/${siteId}` },
      foot: "You get this once for each site.",
    }),
  };
}

/** The first payment went through. Stripe's invoice is under Billing. */
export function proStartedEmail({ appUrl, price, nextOn }: { appUrl: string; price: string; nextOn: string }): Content {
  return {
    subject: "You are on Pro",
    ...layout({
      preview: "What you have now, and where to start.",
      title: "You are on Pro",
      blocks: [
        paragraph("Thank you. Reports that were locked are open now, each with its fix prompt."),
        facts([
          ["You pay", price],
          ["Next payment", nextOn],
          ["Reports", `${PLANS.pro.reportsPerMonth} a month`],
          ["Sites", "As many as you want"],
        ]),
        steps([
          ["Work through your tickets", "Give reports a priority, keep notes and move them along."],
          ["Answer your visitors", "Tell them it is fixed with a ready email. Change the words if you want."],
          ["Add your other sites", "The BugButton badge is gone from all of them."],
        ]),
      ],
      button: { label: "Open your dashboard", href: `${appUrl}/dashboard` },
      foot: "Your invoices are in BugButton, under Billing. You can cancel there at any time.",
    }),
  };
}

export function paymentFailedEmail({ appUrl, price }: { appUrl: string; price: string }): Content {
  return {
    subject: "Your payment for Pro did not go through",
    ...simple({
      title: "Your payment did not go through",
      body: `Your bank refused the payment of ${price}. Nothing has changed yet: you keep Pro while Stripe tries the card again. Change your card to be sure.`,
      button: "Change your card",
      href: `${appUrl}/dashboard/billing`,
      foot: "You get this because you pay for BugButton Pro.",
    }),
  };
}

/** `active` is the site that stays on, and `paused` how many do not. */
export function proEndedEmail({ appUrl, active, paused }: { appUrl: string; active: string | null; paused: number }): Content {
  const others = paused === 1 ? "your other site" : `your other ${paused} sites`;
  return {
    subject: "Your Pro plan has ended",
    ...layout({
      title: "Your Pro plan has ended",
      blocks: [
        paragraph("You are on Free now, and nothing more is charged. Nothing is deleted."),
        ...(active && paused > 0
          ? [paragraph(`Free covers one site. ${oneLine(active, 80)} stays on, and the button is hidden on ${others}. You can choose another site, and with Pro they are all on again.`)]
          : []),
        facts([
          ["Reports you can read", `${PLANS.free.reportsPerMonth} a month`],
          ["More than that", "Saved, but locked"],
          ["Tickets and ready emails", "Back when you are on Pro"],
          ["BugButton badge", "Shown again"],
        ]),
      ],
      button: paused > 0 ? { label: "Choose your site", href: `${appUrl}/dashboard/sites` } : { label: "See your plan", href: `${appUrl}/dashboard/billing` },
      foot: "You get this because you had BugButton Pro.",
    }),
  };
}

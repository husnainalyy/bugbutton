import { PLANS, type PlanId } from "@/lib/plans";
import { buttonPicture, code, facts, figures, layout, meter, oneLine, paragraph, reportPicture, steps, type Block } from "./layout";
import type { Email } from "./send";

/* The emails that bring an owner further: first a working button, then a first fix, then Pro.
   Who gets which one depends on what they did, not only on the day. */

const DAY_MS = 86_400_000;
/** Days between two of these emails. */
export const QUIET_DAYS = 3;
/** After this the one-time tips stop, so an old account never gets a pile of them. */
const LAST_DAY = 45;

export type TipSite = { id: string; name: string; url: string; createdAt: string; connectedAt: string | null; changedLook: boolean; label: string; color: string; installMessage: string };

/** What is true about one owner now. Counts come from the database, nothing is estimated. */
export type Facts = {
  plan: PlanId;
  createdAt: string;
  sites: TipSite[];
  reports: number;
  usedThisMonth: number;
  /** Reports whose prompt was copied, or that went further than that. */
  worked: number;
  lastMonth: { reports: number; done: number };
};

type Tip = {
  id: string;
  /** Comes back each month, as long as the account is used. The others come once, and stop after LAST_DAY. */
  monthly?: boolean;
  /** About getting started. These stop once we said we would stop. */
  setup?: boolean;
  when: (owner: Facts, now: Date) => boolean;
  make: (owner: Facts, appUrl: string, now: Date) => { subject: string; preview: string; title: string; blocks: Block[]; button: { label: string; href: string } };
};

const daysSince = (iso: string, now: Date) => (now.getTime() - Date.parse(iso)) / DAY_MS;
const monthOf = (date: Date) => date.toISOString().slice(0, 7);
const lastMonthOf = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
const connected = ({ sites }: Facts) => sites.filter((site) => site.connectedAt);
const billing = "/dashboard/billing?plan=pro&period=month";
const NEARLY = 0.8;

/** In order of weight. An owner gets the first one that fits. */
export const TIPS: Tip[] = [
  {
    id: "nearly_full",
    monthly: true,
    when: ({ plan, usedThisMonth }) => plan === "free" && usedThisMonth >= PLANS.free.reportsPerMonth * NEARLY && usedThisMonth < PLANS.free.reportsPerMonth,
    make: ({ usedThisMonth }, appUrl) => {
      const limit = PLANS.free.reportsPerMonth;
      const left = limit - usedThisMonth;
      return {
        subject: `${left} free report${left === 1 ? "" : "s"} left this month`,
        preview: `After report ${limit} new ones are saved, but locked.`,
        title: `${left} free report${left === 1 ? "" : "s"} left this month`,
        blocks: [
          paragraph("Your visitors use the button, so you hear what goes wrong while it happens."),
          meter(usedThisMonth, limit),
          paragraph(`After report ${limit}, new ones are saved but you cannot read them until the 1st. With Pro you read up to ${PLANS.pro.reportsPerMonth} a month, for $${PLANS.pro.priceUsd.month}.`),
        ],
        button: { label: "See Pro", href: `${appUrl}${billing}` },
      };
    },
  },
  {
    id: "month",
    monthly: true,
    when: ({ lastMonth }, now) => now.getUTCDate() <= 5 && lastMonth.reports > 0,
    make: ({ lastMonth: { reports, done } }, appUrl, now) => {
      const month = lastMonthOf(now).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
      const open = reports - done;
      return {
        subject: `Your ${month} on BugButton`,
        preview: `${reports} report${reports === 1 ? "" : "s"} came in, ${done} done.`,
        title: `Your ${month}, in three numbers`,
        blocks: [
          figures([
            [String(reports), reports === 1 ? "report came in" : "reports came in"],
            [String(done), "done"],
            [String(open), "still open"],
          ]),
          paragraph(open > 0 ? "The open ones are in your list. Every report you can read has a fix prompt on its page." : "Nothing is left open."),
        ],
        button: open > 0 ? { label: "See what is open", href: `${appUrl}/dashboard/reports` } : { label: "Open your dashboard", href: `${appUrl}/dashboard` },
      };
    },
  },
  {
    id: "add_site",
    setup: true,
    when: ({ sites, createdAt }, now) => sites.length === 0 && daysSince(createdAt, now) >= 1,
    make: (_, appUrl) => ({
      subject: "Where should your button go?",
      preview: "A name and an address is all we need.",
      title: "Where should your button go?",
      blocks: [
        paragraph("Your account is ready, it only needs a site. Give us a name and an address, and we write the message you paste into your AI builder."),
        reportPicture(),
        paragraph("This is what you get when a visitor presses the button: what they saw, what failed, and a prompt to fix it."),
      ],
      button: { label: "Add your site", href: `${appUrl}/dashboard/sites/new` },
    }),
  },
  {
    id: "install",
    setup: true,
    when: ({ sites }, now) => sites.length > 0 && sites.every((site) => !site.connectedAt) && daysSince(sites[0].createdAt, now) >= 1,
    make: ({ sites: [site] }, appUrl) => ({
      subject: oneLine(`One message left for ${site.name}`, 120),
      preview: "Copy it from this email and paste it into your AI builder.",
      title: `One message left for ${oneLine(site.name, 60)}`,
      blocks: [
        paragraph("We have not seen your button on your site yet. Copy this and paste it in the chat in Lovable, Cursor, Bolt or v0:"),
        code(site.installMessage),
        steps([
          ["Publish your app", "The button shows up after that, not in the editor."],
          ["Open your site once", "That first visit connects it. The site page then says Connected."],
        ]),
      ],
      button: { label: "Open the site page", href: `${appUrl}/dashboard/sites/${site.id}` },
    }),
  },
  {
    id: "first_report",
    when: (owner, now) => owner.reports === 0 && connected(owner).some((site) => daysSince(site.connectedAt ?? "", now) >= 2),
    make: (owner) => {
      const [site] = connected(owner);
      return {
        subject: oneLine(`Try the button on ${site.name} yourself`, 120),
        preview: "It takes a minute, and you see what your visitors see.",
        title: "Be your own first visitor",
        blocks: [
          paragraph(`Your button is live on ${oneLine(site.name, 80)}, and nobody has used it yet. Send one report yourself, so you know what arrives when it counts.`),
          buttonPicture(site.label, site.color),
          steps([
            ["Press the button on your site", "Write something small, like a text that is wrong."],
            ["Open the report", "Look at the screenshot and the details that came along."],
            ["Paste the prompt", "Put it in your AI builder and see what it does with it."],
          ]),
        ],
        button: { label: "Open your site", href: site.url },
      };
    },
  },
  {
    id: "fix_prompt",
    when: ({ reports, worked, createdAt }, now) => reports > 0 && worked === 0 && daysSince(createdAt, now) >= 3,
    make: (_, appUrl) => ({
      subject: "Your reports come with the fix",
      preview: "Copy the prompt, paste it, test it.",
      title: "The fix is already written down",
      blocks: [
        paragraph("Every report you can read has a fix prompt on its page. It tells your AI builder what the visitor did, what failed and where to look, so you do not have to explain it."),
        steps([
          ["Copy the fix prompt", "It is at the top of the report."],
          ["Paste it into your AI builder", "The same chat you build in."],
          ["Try what the visitor tried", "It works now? Press Mark resolved."],
        ]),
      ],
      button: { label: "Open your reports", href: `${appUrl}/dashboard/reports` },
    }),
  },
  {
    id: "make_yours",
    when: (owner, now) => connected(owner).length > 0 && connected(owner).every((site) => !site.changedLook) && daysSince(owner.createdAt, now) >= 6,
    make: (owner, appUrl) => {
      const [site] = connected(owner);
      return {
        subject: "Make the button look like yours",
        preview: "Its place, its color and its words.",
        title: "Make the button look like yours",
        blocks: [
          paragraph("Let the button fit the rest of your site. You see every change on a phone before you save it, and you do not have to publish your app again."),
          facts([
            ["Place", "Side tab, corner or in your page"],
            ["Color", "Any color you like"],
            ["Words", "On the button, the form and the thank you"],
          ]),
        ],
        button: { label: "Change the look", href: `${appUrl}/dashboard/sites/${site.id}` },
      };
    },
  },
  {
    id: "pro",
    when: ({ plan, reports, createdAt }, now) => plan === "free" && reports > 0 && daysSince(createdAt, now) >= 10,
    make: (_, appUrl) => {
      const { priceUsd, reportsPerMonth } = PLANS.pro;
      return {
        subject: `What Pro adds for $${priceUsd.month} a month`,
        preview: "More reports, more sites, and answers for your visitors.",
        title: "When one app becomes more",
        blocks: [
          paragraph("Free is fine for one app and a handful of reports. Pro is for when people count on what you built."),
          facts([
            ["Reports", `${reportsPerMonth} a month instead of ${PLANS.free.reportsPerMonth}`],
            ["Sites", "As many as you want"],
            ["Tickets", "Priority, notes and a board"],
            ["Answers", "Tell visitors it is fixed, with a ready email"],
            ["Badge", "No BugButton name on your site"],
          ]),
          paragraph(`$${priceUsd.month} a month, or $${priceUsd.year} a year, which saves you $${priceUsd.month * 12 - priceUsd.year}. Cancel whenever you want.`),
        ],
        button: { label: "See Pro", href: `${appUrl}${billing}` },
      };
    },
  },
  {
    id: "still_there",
    when: (owner, now) => connected(owner).length === 0 && daysSince(owner.createdAt, now) >= 14,
    make: (owner, appUrl) => ({
      subject: "Shall we leave you alone?",
      preview: "Your account stays. This is our last email about setting it up.",
      title: "Still want to hear what breaks?",
      blocks: [
        paragraph("You made an account a while ago, and no site is connected yet. Maybe your app is not ready. That is fine: your account stays, and Free does not run out."),
        paragraph("This is the last email about setting it up. When you are ready, it is one message to paste."),
      ],
      button: owner.sites[0] ? { label: "Finish the setup", href: `${appUrl}/dashboard/sites/${owner.sites[0].id}` } : { label: "Add your site", href: `${appUrl}/dashboard/sites/new` },
    }),
  },
];

/** The one email this owner should get now, or null. `sent` says when each tip last went to them, by its id. */
export function nextTip(owner: Facts, sent: Record<string, string>, now: Date): Tip | null {
  if (Object.values(sent).some((at) => daysSince(at, now) < QUIET_DAYS)) return null;
  const age = daysSince(owner.createdAt, now);
  const isOver = ({ id, monthly, setup }: Tip) =>
    monthly ? Boolean(sent[id]) && monthOf(new Date(sent[id])) === monthOf(now) : Boolean(sent[id]) || age > LAST_DAY || Boolean(setup && sent.still_there);
  return TIPS.find((tip) => !isOver(tip) && tip.when(owner, now)) ?? null;
}

type Around = { appUrl: string; stopUrl: string; now: Date; postalAddress?: string };

export function tipEmail(tip: Tip, owner: Facts, { appUrl, stopUrl, now, postalAddress }: Around): Omit<Email, "to"> {
  const { subject, ...content } = tip.make(owner, appUrl, now);
  return {
    subject,
    stopUrl,
    ...layout({
      ...content,
      foot: `You get tips like this because you have a BugButton account, at most one in ${QUIET_DAYS} days.${postalAddress ? ` ${postalAddress}` : ""}`,
      links: [
        { label: "Stop these emails", href: stopUrl },
        { label: "Email settings", href: `${appUrl}/dashboard/settings?tab=emails` },
      ],
    }),
  };
}

import { PLANS } from "@/lib/plans";

export type Article = { id: string; topic: string; question: string; answer: string[] };

export const TOPICS = [
  { id: "start", label: "Getting started" },
  { id: "reports", label: "Reports and prompts" },
  { id: "privacy", label: "Privacy" },
  { id: "plan", label: "Plans and limits" },
] as const;

const { free, pro } = PLANS;

export const ARTICLES: Article[] = [
  {
    id: "install-builder",
    topic: "start",
    question: "How do I add BugButton in Lovable, Cursor, Bolt or v0?",
    answer: [
      "Open Sites, choose your site and press Copy the message.",
      "Paste it into the chat of your AI builder and let it make the change.",
      "Publish your app, then open it once in your browser. The site turns to Connected here.",
    ],
  },
  {
    id: "install-hand",
    topic: "start",
    question: "How do I add it to a normal HTML page?",
    answer: [
      "Open Sites, choose your site and press Copy the line.",
      "Paste the line into your page just before </body>. On a site with many pages, put it in the shared layout.",
    ],
  },
  {
    id: "waiting",
    topic: "start",
    question: "Why does my site still say Waiting for the first visit?",
    answer: [
      "The line is not live yet, or nobody has opened the page since. Publish your app and open it once.",
      "Check that the address in Sites is the one in your browser's address bar. https://myapp.com and https://www.myapp.com are two different addresses.",
    ],
  },
  {
    id: "inside",
    topic: "reports",
    question: "What is in a report?",
    answer: [
      "What the visitor wrote, a screenshot, the page they were on, the errors on that page, requests that failed, their last clicks, and their browser and device.",
      "If your app uses Supabase login, their name and email come along too. They see that before they send, and can take it out. Other visitors can type a name and email if they want an answer.",
      "From that, BugButton writes a short summary and a prompt to paste into your AI builder.",
    ],
  },
  {
    id: "look",
    topic: "start",
    question: "How do I change how the button looks?",
    answer: [
      "Open Sites and choose your site. Under Make it yours you pick a tab in the side, a button in the corner, or a form in your own page, with your color and your words.",
      "The phone next to it shows the real button. Press Save the look, and your site shows it within five minutes.",
    ],
  },
  {
    id: "email",
    topic: "reports",
    question: "Where do emails about reports go?",
    answer: [
      "To your login email. You can choose another address on the page of each site. We send a link there first, and it works once that link is confirmed.",
      "Answer such an email to write straight to the visitor, if they left an address.",
      "We also send tips about using BugButton, at most one in 3 days. Turn them off in Settings, under Emails, or with the link in the email.",
    ],
  },
  {
    id: "tickets",
    topic: "reports",
    question: "What are tickets?",
    answer: [
      "On Pro, every report is also a ticket. The Tickets page shows what is to do, in progress, resolved and closed. Drag a ticket to move it.",
      "On a report you can set a priority, keep notes, and answer the visitor with a ready email.",
    ],
  },
  {
    id: "answer",
    topic: "reports",
    question: "How do I answer the visitor?",
    answer: [
      "If they left an email, they get a thank you automatically when the report comes in. That works on every plan.",
      "On Pro, open the report and go to Answer them. Pick a ready email, change the words if you want, and press Send email. Their answer comes to your inbox.",
    ],
  },
  {
    id: "credits",
    topic: "reports",
    question: "Can I give credits to someone who found a bug?",
    answer: [
      "Yes, if you want to. Under Answer them, choose Nothing or Credits. With credits, the email tells them how many are coming.",
      "BugButton only sends the email. You add the credits in your own app, so the box to tick reminds you. One report can promise credits once.",
    ],
  },
  {
    id: "use-prompt",
    topic: "reports",
    question: "How do I use the fix prompt?",
    answer: [
      "Open the report, press Copy fix prompt and paste it into Lovable, Cursor, Bolt or v0.",
      "The prompt is a suggestion. Try the steps at the end of it before you publish, then press Mark resolved.",
    ],
  },
  {
    id: "basic-prompt",
    topic: "reports",
    question: "What is a Basic prompt?",
    answer: [
      "When the AI does not answer in time, you still get a prompt made from the evidence in the report.",
      "Press Write it with AI on the report to try again.",
    ],
  },
  {
    id: "private",
    topic: "privacy",
    question: "Are passwords or private details saved?",
    answer: [
      "What people type in fields is never collected, and it is hidden in screenshots. Email addresses, keys and long numbers in errors are replaced with [redacted] before a report is saved.",
      "A visitor can still type something private into their message. You can delete any report.",
    ],
  },
  {
    id: "delete",
    topic: "privacy",
    question: "How do I delete reports?",
    answer: ["Open a report and press Delete. Its pictures go too. Deleting a site also deletes all its reports. Neither can be undone."],
  },
  {
    id: "limit",
    topic: "plan",
    question: `What happens after ${free.reportsPerMonth} reports in a month?`,
    answer: [
      "Your button keeps working and new reports are still saved. They stay locked until you upgrade or delete them.",
      "The count starts again on the 1st of each month.",
    ],
  },
  {
    id: "pro",
    topic: "plan",
    question: "What do I get with Pro?",
    answer: [
      `$${pro.priceUsd.month} a month, or $${pro.priceUsd.year} a year, for unlimited sites and ${pro.reportsPerMonth} reports a month, with tickets, and without the BugButton badge on your button.`,
    ],
  },
  {
    id: "back-to-free",
    topic: "plan",
    question: "What happens to my sites when Pro ends?",
    answer: [
      "Nothing is deleted. Free covers one site, so one stays on and the others pause: their button is hidden and they take no new reports. You can still read the reports they have.",
      "Choose the site that stays on under Sites, before or after Pro ends. Without a choice it is your oldest connected site. With Pro they are all on again.",
    ],
  },
];

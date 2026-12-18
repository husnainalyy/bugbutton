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
      "What the visitor wrote, the page they were on, the errors on that page, requests that failed, their last clicks, and their browser.",
      "From that, BugButton writes a short summary and a prompt to paste into your AI builder.",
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
      "No field values are collected. Email addresses, keys and long numbers in errors are replaced with [redacted] before a report is saved.",
      "A visitor can still type something private into their message. You can delete any report.",
    ],
  },
  {
    id: "delete",
    topic: "privacy",
    question: "How do I delete reports?",
    answer: ["Open a report and press Delete. Deleting a site also deletes all its reports. Neither can be undone."],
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
      `$${pro.priceUsd.month} a month, or $${pro.priceUsd.year} a year, for unlimited sites and ${pro.reportsPerMonth} reports a month, without the BugButton badge on your button.`,
    ],
  },
];

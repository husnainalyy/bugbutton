import type { Metadata } from "next";
import { CONTACT_EMAIL, SELLER } from "@/lib/contact";
import { DocPage, Facts, LINK, Points, type DocSection } from "../_components/doc-page";

export const metadata: Metadata = {
  title: "Privacy · BugButton",
  description: "What a bug report holds, what is never collected, who handles it and how to delete it.",
};

/* Follows the code: widget/src (what is read), src/lib/redact.ts (what is taken out),
   src/lib/reports (what is saved) and src/lib/prompt/save.ts (what the AI gets). */
const SECTIONS: DocSection[] = [
  {
    id: "report",
    title: "What a report holds",
    body: (
      <>
        <p>A report is sent only when a visitor presses Send. Before that, they can open &quot;What is sent with this&quot; in the panel.</p>
        <Facts
          items={[
            ["Their words", "The message, and whether something broke, looks wrong or is an idea."],
            ["Name and email", "Only if they fill them in. With an email they get a thank you, and the owner can answer them."],
            [
              "Their account",
              "If they are logged in to the app: their user ID, email and name. The app can pass these on, or the button reads them from the app's Supabase login in the browser. The panel shows it, they can remove it, and the site owner can turn it off.",
            ],
            ["The page", "Its path and title, the last pages of this visit, and the path they came from."],
            ["What failed", "Up to 20 errors, and up to 20 failed requests with their path, status and the first 300 characters of the answer."],
            ["Last clicks", "The last 10 things they clicked: which element, and the text on it. Also the element they point at, if they do."],
            ["Their device", "Browser, screen size, language, time zone, light or dark, connection, and how long the page took and was open."],
            ["Pictures", "A screenshot of what they see, and up to two pictures they add. They can take each one out before sending."],
          ]}
        />
      </>
    ),
  },
  {
    id: "never",
    title: "What is never collected",
    body: (
      <>
        <Points>
          <li>Passwords, and anything else typed in the page&apos;s own fields.</li>
          <li>Cookies, and the token that keeps someone logged in.</li>
          <li>What the app sends in its requests.</li>
          <li>The part of an address after a ? or a #.</li>
        </Points>
        <p>
          In screenshots, text in fields is replaced by dots, and anything the site owner marked as private is covered. Other text that is visible on the page can be in the picture.
        </p>
      </>
    ),
  },
  {
    id: "removed",
    title: "What is taken out",
    body: (
      <>
        <p>
          Email addresses, login tokens, secret keys and long numbers such as card numbers are replaced with [redacted] in the message, errors, requests and clicks. This happens before anything is saved.
        </p>
        <p>It looks for known patterns, so it cannot catch every private detail. The name and email a visitor gives us are kept, because the owner needs them to answer.</p>
      </>
    ),
  },
  {
    id: "visit",
    title: "When someone only visits",
    body: (
      <>
        <p>The button asks our server how it should look, and we note when the site was last visited. The browser remembers those settings for the visit, where the visitor moved the button, and that they have seen it.</p>
        <p>When a report is sent, we turn the visitor&apos;s IP address into a code to limit how many one person can send. The address itself is not saved with the report.</p>
        <p>The demo on our landing page works the same way, but we do not save its reports. The message and the errors go to OpenAI to write the fix prompt. The screenshot stays in your browser.</p>
      </>
    ),
  },
  {
    id: "services",
    title: "Who handles it for us",
    body: (
      <Facts
        items={[
          ["Supabase", "Stores accounts, reports and pictures. Pictures are private."],
          ["OpenAI", "Writes the fix prompt. It gets the message, page path, errors, failed requests, clicks and the element pointed at. It does not get the name, email, account or pictures."],
          ["Resend", "Sends our emails. Site owners get a welcome, news about their plan, and new reports, with the message and the visitor's name and email. A visitor who left an email gets a thank you, and the site owner can send them answers about that report."],
          ["Paddle", "Sells Pro to you for us, takes the payment, and works out the tax. It gets your email, your country and your payment details. Card numbers go to Paddle and never reach us."],
          ["Vercel", "Runs this website and counts visits to it."],
        ]}
      />
    ),
  },
  {
    id: "account",
    title: "Your BugButton account",
    body: (
      <>
        <p>We keep your email, your name, your sites, your settings and your plan. Cookies keep you logged in and remember your time zone and whether you use light or dark.</p>
        <p>We email you about your account, your plan and your reports. We do not send marketing emails.</p>
        <p>
          {SELLER} runs BugButton. To see, correct or delete what we keep about you, write to{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className={LINK}>
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: "delete",
    title: "Deleting reports",
    body: (
      <>
        <p>Site owners can delete any report. Deleting a site deletes all its reports. The pictures go too, and neither can be undone.</p>
        <p>Did you send a report and want it gone? Ask the website you sent it to. The report belongs to them.</p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return <DocPage title="Privacy" intro="What the Report a bug button collects, what it leaves alone, and who sees it. Last changed on 31 December 2026." sections={SECTIONS} />;
}

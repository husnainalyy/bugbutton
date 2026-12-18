import type { Metadata } from "next";
import Link from "next/link";
import { scriptTag, tellYourBuilder } from "@/lib/dashboard/install";
import { CopyText } from "../../_components/copy-text";
import { DocPage, LINK, Steps, type DocSection } from "../../_components/doc-page";

export const metadata: Metadata = {
  title: "Install guide · BugButton",
  description: "Add the Report a bug button to a Lovable, Cursor, Bolt or v0 app, or to a plain HTML page.",
};

const KEY = "YOUR-KEY";
const LINE = scriptTag(KEY);

/** Not every app has an index.html, so this one names both places. */
const ANY_BUILDER = `Add this script tag so it loads on every page, and change nothing else. In a Vite app it goes in index.html, just before the closing body tag. In a Next.js app it goes at the end of the body in the root layout.\n${LINE}`;

const Code = ({ children }: { children: string }) => <code className="font-mono text-[15px] [overflow-wrap:anywhere] text-black">{children}</code>;

const SECTIONS: DocSection[] = [
  {
    id: "key",
    title: "Get your own line",
    body: (
      <>
        <p>
          <Link href="/signup" className={LINK}>
            Make a free account
          </Link>{" "}
          and add your site with its address. The site&apos;s page then shows this line with your key already in it, ready to copy.
        </p>
        <p>
          The examples below say <strong className="font-semibold text-black">{KEY}</strong>. Put your own key there. The key is not a secret: it only says which site a report belongs to.
        </p>
      </>
    ),
  },
  {
    id: "lovable",
    title: "Lovable",
    body: (
      <>
        <Steps>
          <li>Open your project and paste this in the chat.</li>
          <li>Let Lovable make the change, then publish your app.</li>
          <li>Open the published app once.</li>
        </Steps>
        <CopyText text={tellYourBuilder(KEY)} label="Copy the message" />
      </>
    ),
  },
  {
    id: "other-builders",
    title: "Cursor, Bolt, v0 and others",
    body: (
      <>
        <Steps>
          <li>Paste this in the chat of your AI builder. It works for Vite and for Next.js apps.</li>
          <li>Check that it only added this one tag.</li>
          <li>Put the new version online and open it once.</li>
        </Steps>
        <CopyText text={ANY_BUILDER} label="Copy the message" />
      </>
    ),
  },
  {
    id: "html",
    title: "A page you edit yourself",
    body: (
      <>
        <p>
          Paste this line just before <Code>{"</body>"}</Code>. On a site with many pages, put it in the part they all share.
        </p>
        <CopyText text={LINE} label="Copy the line" />
      </>
    ),
  },
  {
    id: "check",
    title: "Check that it works",
    body: (
      <>
        <p>Open your app once after it is online. In your dashboard, the site changes from &quot;Waiting for the first visit&quot; to &quot;Connected&quot;.</p>
        <p>Still waiting? Look at these two things:</p>
        <Steps>
          <li>The new version is really online. A preview inside your builder can have another address.</li>
          <li>The address you gave is the one in your browser. https://myapp.com and https://www.myapp.com are two different addresses.</li>
        </Steps>
      </>
    ),
  },
  {
    id: "place",
    title: "Choose where it shows",
    body: (
      <>
        <p>The button starts as a small tab on the side of the page. On your site&apos;s page in the dashboard you can change it to a button in the corner, or to a form inside your own page. The line you pasted stays the same.</p>
        <p>
          For a form inside your page, ask your builder to add <Code>{"<div data-bugbutton-form></div>"}</Code> where it should go. To open the panel from your own link or button, add <Code>data-bugbutton-open</Code> to it.
        </p>
      </>
    ),
  },
  {
    id: "hide",
    title: "Keep something out of screenshots",
    body: (
      <>
        <p>
          What visitors typed in fields is always covered. To cover something else, such as a balance or a name, ask your builder to add{" "}
          <Code>data-bugbutton-hide</Code> to that element.
        </p>
        <p>
          The{" "}
          <Link href="/privacy" className={LINK}>
            privacy page
          </Link>{" "}
          lists everything a report can hold.
        </p>
      </>
    ),
  },
];

export default function InstallPage() {
  return <DocPage title="Add the button" intro="One line of code. Your AI builder can paste it for you, so you do not need to read any of it." sections={SECTIONS} />;
}

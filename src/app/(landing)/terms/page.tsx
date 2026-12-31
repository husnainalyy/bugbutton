import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, REFUND_DAYS, SELLER } from "@/lib/contact";
import { PLANS } from "@/lib/plans";
import { DocPage, LINK, Points, type DocSection } from "../_components/doc-page";

export const metadata: Metadata = {
  title: "Terms of service · BugButton",
  description: "The agreement for using BugButton: your account, Free and Pro, payments, and what each side is responsible for.",
};

const { free, pro } = PLANS;

const SECTIONS: DocSection[] = [
  {
    id: "who",
    title: "Who we are",
    body: (
      <>
        <p>
          BugButton is run by {SELLER}, an individual in Pakistan. In these terms, &quot;we&quot; is {SELLER} and &quot;you&quot; is the person or company with the account. By making an account you agree to these terms.
        </p>
        <p>
          You can reach us at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className={LINK}>
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: "what",
    title: "What you get",
    body: (
      <>
        <p>
          BugButton is a web service. It adds a &quot;Report a bug&quot; button to your website. A report comes with a screenshot, the page&apos;s errors and a prompt you can paste into an AI builder such as Lovable, Cursor, Bolt or v0.
        </p>
        <p>An AI model writes the prompts. They can be wrong. Read what your builder changes before you publish it.</p>
      </>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <Points>
        <li>Use an email that is yours, and keep your password to yourself. You are responsible for what happens in your account.</li>
        <li>You have to be 18 or older, or have the permission of a parent or guardian.</li>
        <li>You can stop using BugButton at any time. To have your account deleted, write to us.</li>
      </Points>
    ),
  },
  {
    id: "plans",
    title: "Free and Pro",
    body: (
      <>
        <p>
          Free covers {free.sites} site and {free.reportsPerMonth} reports a month. Pro covers as many sites as you want and {pro.reportsPerMonth} reports a month. It costs ${pro.priceUsd.month} a month or ${pro.priceUsd.year} a year, plus tax where it applies.
        </p>
        <p>Pro renews by itself at the end of each month or year, until you cancel. You can cancel at any time under Billing, and Pro stays open until the end of the time you paid for.</p>
        <p>If a price changes, we tell you by email at least 30 days before you pay the new one, so you can cancel first.</p>
      </>
    ),
  },
  {
    id: "paddle",
    title: "Payments go through Paddle",
    body: (
      <>
        <p>
          Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle provides all customer service inquiries and handles returns.
        </p>
        <p>
          When you buy Pro,{" "}
          <a href="https://www.paddle.com/legal/checkout-buyer-terms" className={LINK}>
            Paddle&apos;s buyer terms
          </a>{" "}
          apply to the purchase too. You can ask for a full refund within {REFUND_DAYS} days of a payment. The{" "}
          <Link href="/refunds" className={LINK}>
            refund policy
          </Link>{" "}
          says how.
        </p>
      </>
    ),
  },
  {
    id: "rules",
    title: "What is not allowed",
    body: (
      <Points>
        <li>Putting the button on a website that is not yours, or that you may not change.</li>
        <li>Using BugButton for anything illegal, or to collect passwords, card numbers or other secrets from visitors.</li>
        <li>Attacking the service, getting around its limits, or trying to reach other people&apos;s data.</li>
        <li>Selling BugButton as your own.</li>
      </Points>
    ),
  },
  {
    id: "data",
    title: "Your reports and your visitors",
    body: (
      <>
        <p>Your sites and reports stay yours. We use them only to run BugButton for you.</p>
        <p>
          You decide to put the button on your website, so tell your visitors about it where the law asks for that. The{" "}
          <Link href="/privacy" className={LINK}>
            privacy page
          </Link>{" "}
          lists what a report holds and who handles it.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "If something goes wrong",
    body: (
      <>
        <p>We work to keep BugButton running and safe, but we provide it as it is. We cannot promise that it is always available, free of mistakes, or that a prompt fixes a bug.</p>
        <p>As far as the law allows, we are not responsible for lost profit, lost data or other indirect damage, and what we owe you in total is no more than what you paid for BugButton in the 12 months before.</p>
        <p>Nothing here takes away rights that the law gives you and that cannot be given up.</p>
      </>
    ),
  },
  {
    id: "end",
    title: "Ending and changes",
    body: (
      <>
        <p>We can close an account that breaks these terms. We tell you why, and warn you first unless there is harm to prevent. If we ever stop BugButton, we tell you at least 30 days before and pay back the time you have not used.</p>
        <p>If we change these terms in a way that matters, we email you before it counts.</p>
      </>
    ),
  },
];

export default function TermsPage() {
  return <DocPage title="Terms" intro="What you can expect from BugButton, and what we expect from you. Last changed on 31 December 2026." sections={SECTIONS} />;
}

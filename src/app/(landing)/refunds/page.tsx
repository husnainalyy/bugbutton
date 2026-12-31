import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, REFUND_DAYS } from "@/lib/contact";
import { PLANS } from "@/lib/plans";
import { DocPage, LINK, Points, type DocSection } from "../_components/doc-page";

export const metadata: Metadata = {
  title: "Refunds and cancelling · BugButton",
  description: `Get your money back within ${REFUND_DAYS} days of a payment, and cancel Pro at any time.`,
};

const SECTIONS: DocSection[] = [
  {
    id: "refunds",
    title: `Your money back within ${REFUND_DAYS} days`,
    body: (
      <>
        <p>
          You can ask for a full refund within {REFUND_DAYS} days of any payment for BugButton Pro, the first one and every renewal, monthly or yearly. You do not have to give a reason.
        </p>
        <p>After {REFUND_DAYS} days a payment is not refunded, unless the law where you live gives you more. Those rights always stay yours.</p>
      </>
    ),
  },
  {
    id: "how",
    title: "How to ask",
    body: (
      <>
        <Points>
          <li>
            Write to{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className={LINK}>
              {CONTACT_EMAIL}
            </a>{" "}
            from the email of your account, or name that email in your message.
          </li>
          <li>
            Or ask Paddle, who takes the payment, at{" "}
            <a href="https://paddle.net" className={LINK}>
              paddle.net
            </a>
            . The receipt they sent you has the details.
          </li>
        </Points>
        <p>Paddle sends the money back the way you paid. How long it takes to show up depends on your bank. With a full refund your account goes back to Free.</p>
      </>
    ),
  },
  {
    id: "cancel",
    title: "Cancelling Pro",
    body: (
      <>
        <p>
          Cancel at any time under{" "}
          <Link href="/dashboard/billing" className={LINK}>
            Billing
          </Link>
          . Nothing more is charged. Pro stays open until the end of the time you paid for, and then your account is on Free.
        </p>
        <p>
          Nothing is deleted. On Free, one site stays on, and you choose which. You can read {PLANS.free.reportsPerMonth} reports a month.
        </p>
      </>
    ),
  },
];

export default function RefundsPage() {
  return <DocPage title="Refunds" intro={`A full refund within ${REFUND_DAYS} days, and you can cancel whenever you want. Last changed on 31 December 2026.`} sections={SECTIONS} />;
}

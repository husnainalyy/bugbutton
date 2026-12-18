import { StripeButton } from "@/components/ui/pricing-section-1";
import type { Billing, Payment } from "@/lib/billing/data";
import type { Offer, PortalIntent } from "@/lib/billing/offer";
import type { Period } from "@/lib/plans";
import { Pane } from "../_components/ui";

const portal = (intent: PortalIntent, label: string): Extract<Offer, { kind: "portal" }> => ({ kind: "portal", intent, label, note: "" });

type Fact = { label: string; value: string; note?: string | null };

function factsOf({ price, nextOn, card, credit, failed }: Payment, endsOn: string | null): Fact[] {
  const next: Fact = endsOn
    ? { label: "Pro ends", value: endsOn, note: "Nothing more is charged" }
    : failed
      ? { label: "Next payment", value: "Due now", note: "Stripe tries your card again" }
      : { label: "Next payment", value: nextOn };
  return [
    { label: endsOn ? "You paid" : "You pay", value: price },
    next,
    { label: "Paid with", value: card?.label ?? "No card saved", note: card?.note },
    ...(credit ? [{ label: "Credit", value: credit, note: "Used before your card" }] : []),
  ];
}

function sentenceOf({ paid, payment }: Billing): string | null {
  if (paid === "unknown") return "Stripe did not answer, so payment details are missing here. Your plan is not affected.";
  if (!payment) return "You have no active payment.";
  if (payment.failed) return "Your last payment did not go through. Change your card to keep Pro.";
  if (typeof paid === "object" && paid.endsOn) return `Pro stays open until ${paid.endsOn}. After that you are on Free.`;
  return null;
}

/** What the owner pays now, and the buttons to change it. The buttons open Stripe's own pages. */
export function PaymentPane({ billing, period, justPaid }: { billing: Billing; period: Period; justPaid: boolean }) {
  const { paid, payment } = billing;
  const endsOn = typeof paid === "object" ? paid.endsOn : null;
  const sentence = sentenceOf(billing);
  const button = { period, className: "app-btn min-h-11" };

  return (
    <Pane title="Payment" className="xl:col-span-12">
      <div aria-live="polite" className="grid gap-1 text-[15px] empty:hidden">
        {justPaid ? <p className="font-semibold">Payment received. You are on Pro.</p> : null}
        {sentence ? <p className={payment?.failed ? "app-error" : undefined}>{sentence}</p> : null}
      </div>
      {payment ? (
        <dl className="mt-4 grid gap-x-8 gap-y-5 first:mt-0 sm:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
          {factsOf(payment, endsOn).map(({ label, value, note }) => (
            <div key={label}>
              <dt className="app-quiet text-[13px] font-semibold">{label}</dt>
              <dd className="mt-1 text-[18px] font-semibold tracking-[-0.02em]">{value}</dd>
              {note ? <dd className="app-faint text-[12.5px]">{note}</dd> : null}
            </div>
          ))}
        </dl>
      ) : null}
      <div className="mt-5 flex flex-wrap gap-2">
        {payment ? <StripeButton offer={portal("card", "Change card")} {...button} /> : null}
        <StripeButton offer={portal("manage", endsOn ? "Keep Pro" : "Billing details")} {...button} />
        {payment && !endsOn ? <StripeButton offer={portal("cancel", "Cancel Pro")} {...button} /> : null}
      </div>
    </Pane>
  );
}

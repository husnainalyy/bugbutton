import { StripeButton } from "@/components/ui/pricing-section-1";
import type { Billing, Payment } from "@/lib/billing/data";
import type { Offer, PortalIntent } from "@/lib/billing/offer";
import type { Period, PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";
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

function sentenceOf({ paid, payment, hasCustomer }: Billing, plan: PlanId): string | null {
  if (paid === "unknown") return "Stripe did not answer, so payment details are missing here. Your plan is not affected.";
  if (!payment) {
    if (plan === "pro") return "Pro was added to this account by hand. Nothing is charged.";
    return hasCustomer ? "You have no active payment." : "You are on Free. No card needed.";
  }
  if (payment.failed) return "Your last payment did not go through. Change your card to keep Pro.";
  if (typeof paid === "object" && paid.endsOn) return `Pro stays open until ${paid.endsOn}. After that you are on Free.`;
  return null;
}

type Props = { billing: Billing; plan: PlanId; period: Period; justPaid: boolean };

/** What the owner pays now, like a receipt, and the buttons to change it. The buttons open Stripe's own pages. */
export function PaymentPane({ billing, plan, period, justPaid }: Props) {
  const { paid, payment, hasCustomer } = billing;
  const endsOn = typeof paid === "object" ? paid.endsOn : null;
  const sentence = sentenceOf(billing, plan);
  const facts = payment ? factsOf(payment, endsOn) : paid === "unknown" ? [] : [{ label: "You pay", value: "$0" }];
  const button = { period, className: "app-btn min-h-11" };

  return (
    <Pane title="Payment" className="flex flex-col">
      {facts.length > 0 ? (
        <dl>
          {facts.map(({ label, value, note }, i) =>
            i === 0 ? (
              <div key={label} className="pb-4">
                <dt className="app-quiet text-[13px] font-semibold">{label}</dt>
                <dd className="mt-1 text-[30px] leading-tight font-semibold tracking-[-0.03em]">{value}</dd>
              </div>
            ) : (
              <div key={label} className="flex items-baseline justify-between gap-4 border-t border-[var(--line)] py-3">
                <dt className="app-quiet text-[13px] font-semibold">{label}</dt>
                <dd className="text-right text-[15px] font-semibold">
                  {value}
                  {note ? <span className="app-faint block text-[12.5px] font-normal">{note}</span> : null}
                </dd>
              </div>
            ),
          )}
        </dl>
      ) : null}
      <div aria-live="polite" className={cn("grid gap-1 text-[14px] empty:hidden", payment && "border-t border-[var(--line)] pt-3")}>
        {justPaid ? <p className="font-semibold">Payment received. You are on Pro.</p> : null}
        {sentence ? <p className={payment?.failed ? "app-error" : undefined}>{sentence}</p> : null}
      </div>
      {hasCustomer ? (
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          {payment ? <StripeButton offer={portal("card", "Change card")} {...button} /> : null}
          <StripeButton offer={portal("manage", endsOn ? "Keep Pro" : "Billing details")} {...button} />
          {payment && !endsOn ? <StripeButton offer={portal("cancel", "Cancel Pro")} {...button} /> : null}
        </div>
      ) : null}
    </Pane>
  );
}

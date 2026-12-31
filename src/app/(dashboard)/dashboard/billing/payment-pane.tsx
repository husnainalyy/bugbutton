import Link from "next/link";
import { BillingButton } from "@/components/ui/pricing-section-1";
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
      ? { label: "Next payment", value: "Due now", note: "Paddle tries your card again" }
      : { label: "Next payment", value: nextOn };
  return [
    { label: endsOn ? "You paid" : "You pay", value: price, note: "Plus tax where it applies" },
    next,
    { label: "Paid with", value: card?.label ?? "No card saved", note: card?.note },
    ...(credit ? [{ label: "Credit", value: credit, note: "Used before your card" }] : []),
  ];
}

const NOTHING_TO_PAY: Fact[] = [
  { label: "You pay", value: "$0" },
  { label: "Next payment", value: "None" },
  { label: "Paid with", value: "No card needed" },
];

function sentenceOf({ paid, payment, hasCustomer }: Billing, plan: PlanId): string | null {
  if (paid === "unknown") return "Paddle did not answer, so payment details are missing here. Your plan is not affected.";
  if (!payment) {
    if (plan === "pro") return "Pro was added to this account by hand. Nothing is charged.";
    return hasCustomer ? "You have no active payment." : "You are on Free.";
  }
  if (payment.failed) return "Your last payment did not go through. Change your card to keep Pro.";
  if (typeof paid === "object" && paid.endsOn) return `Pro stays open until ${paid.endsOn}. After that you are on Free.`;
  return null;
}

/** `freeSite` is the site that stays on when the plan is Free, for owners with more than one. */
type Props = { billing: Billing; plan: PlanId; period: Period; justPaid: boolean; freeSite: string | null };

/** What the owner pays now, like a receipt, and the buttons to change it. Most buttons open Paddle's own pages. */
export function PaymentPane({ billing, plan, period, justPaid, freeSite }: Props) {
  const { paid, payment, hasCustomer } = billing;
  const endsOn = typeof paid === "object" ? paid.endsOn : null;
  const sentence = sentenceOf(billing, plan);
  const [price, ...rows] = payment ? factsOf(payment, endsOn) : paid === "unknown" ? [] : NOTHING_TO_PAY;
  const button = { period, className: "app-btn min-h-11" };

  return (
    <Pane title="Payment" className="flex flex-col lg:col-span-3">
      <div className="grid gap-x-12 gap-y-4 sm:grid-cols-2">
        <div>
          {price ? (
            <dl>
              <dt className="app-quiet text-[13px] font-semibold">{price.label}</dt>
              <dd className="mt-1 text-[34px] leading-tight font-semibold tracking-[-0.035em] lg:text-[44px]">{price.value}</dd>
              {price.note ? <dd className="app-faint text-[12.5px]">{price.note}</dd> : null}
            </dl>
          ) : null}
          <div aria-live="polite" className={cn("grid max-w-[44ch] gap-1 text-[14px] empty:hidden", price && "mt-2")}>
            {justPaid ? <p className="font-semibold">Payment received. You are on Pro.</p> : null}
            {sentence ? <p className={payment?.failed ? "app-error" : undefined}>{sentence}</p> : null}
            {freeSite && (endsOn || plan === "free") ? (
              <p className="[overflow-wrap:anywhere]">
                {endsOn ? `Then ${freeSite} stays on and your other sites pause. ` : `${freeSite} is on, and your other sites are paused. `}
                <Link href="/dashboard/sites" className="app-link">
                  Choose your site
                </Link>
              </p>
            ) : null}
          </div>
        </div>
        {rows.length > 0 ? (
          <dl>
            {rows.map(({ label, value, note }) => (
              <div key={label} className="flex items-baseline justify-between gap-4 border-b border-[var(--line)] py-3.5 max-sm:first:border-t sm:first:pt-0">
                <dt className="app-quiet text-[13px] font-semibold">{label}</dt>
                <dd className="text-right text-[15px] font-semibold">
                  {value}
                  {note ? <span className="app-faint block text-[12.5px] font-normal">{note}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      {hasCustomer ? (
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          {payment ? <BillingButton offer={portal("card", "Change card")} {...button} /> : null}
          {payment && endsOn ? <BillingButton offer={{ kind: "change", change: "keep", label: "Keep Pro", note: "" }} {...button} /> : null}
          <BillingButton offer={portal("manage", "Billing details")} {...button} />
          {payment && !endsOn ? <BillingButton offer={portal("cancel", "Cancel Pro")} {...button} /> : null}
        </div>
      ) : null}
    </Pane>
  );
}

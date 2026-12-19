import { PLANS, type Period, type PlanId } from "@/lib/plans";

/** The plan a signed-in owner has. `paid` is what Stripe says about it. */
export type Owner = {
  /** Null when the plan could not be read. */
  plan: PlanId | null;
  paid: { period: Period; endsOn: string | null } | "nothing" | "unknown";
};

export type PortalIntent = "manage" | "card" | "switch" | "cancel";

export type Offer = { label: string; note: string } & (
  | { kind: "link"; href: string }
  | { kind: "checkout" }
  | { kind: "portal"; intent: PortalIntent }
  | { kind: "none" }
);

/** Billing with this choice already made. */
export const billingPath = (plan: PlanId, period: Period) => `/dashboard/billing?plan=${plan}&period=${period}`;

const everyPeriod = { month: "monthly", year: "yearly" } as const;
const price = (period: Period) => `$${PLANS.pro.priceUsd[period]} a ${period}`;

function offerOnLanding(plan: PlanId, period: Period, owner: Owner | null): Offer {
  if (!owner) {
    return plan === "free"
      ? { kind: "link", href: "/signup", label: "Start free", note: "No card needed." }
      : {
          kind: "link",
          href: `/signup?next=${encodeURIComponent(billingPath(plan, period))}`,
          label: "Get Pro",
          note: "Make your account, then pay on Stripe.",
        };
  }
  if (!owner.plan) return { kind: "link", href: billingPath(plan, period), label: "Continue", note: "Opens your billing page." };
  if (owner.plan === "pro") return { kind: "link", href: "/dashboard/billing", label: "Manage your plan", note: "You are on Pro." };
  if (plan === "free") return { kind: "link", href: "/dashboard", label: "Go to your dashboard", note: "You are on Free." };
  return upgrade(period);
}

const upgrade = (period: Period): Offer => ({
  kind: "checkout",
  label: "Upgrade to Pro",
  note: `You pay ${price(period)} on Stripe. Cancel any time.`,
});

function offerOnBilling(plan: PlanId, period: Period, { plan: current, paid }: Owner): Offer {
  if (current !== "pro") {
    return plan === "free" ? { kind: "none", label: "Your plan", note: "You pay nothing." } : upgrade(period);
  }
  if (paid === "unknown") {
    return { kind: "none", label: plan === "pro" ? "Your plan" : "Go back to Free", note: "Stripe did not answer. Reload to change your plan." };
  }
  if (paid === "nothing") {
    return {
      kind: "none",
      label: plan === "pro" ? "Your plan" : "Go back to Free",
      note: "Pro was added to this account by hand. Nothing is charged.",
    };
  }
  if (paid.endsOn) {
    return plan === "free"
      ? { kind: "none", label: "Already planned", note: `You move to Free on ${paid.endsOn}.` }
      : { kind: "portal", intent: "manage", label: "Keep Pro", note: `Pro ends on ${paid.endsOn} unless you renew it.` };
  }
  if (plan === "free") {
    return { kind: "portal", intent: "cancel", label: "Go back to Free", note: "Pro stays open until the time you paid for ends. Then one site stays on, and you choose which." };
  }
  if (period === paid.period) return { kind: "none", label: "Your plan", note: `You pay ${price(period)}.` };
  return { kind: "portal", intent: "switch", label: `Switch to ${everyPeriod[period]}`, note: "Stripe shows what you pay before you confirm." };
}

/** The one button that fits this choice. `owner` is null for a visitor. */
export function offerFor(place: "landing" | "billing", plan: PlanId, period: Period, owner: Owner | null): Offer {
  return place === "billing" && owner ? offerOnBilling(plan, period, owner) : offerOnLanding(plan, period, owner);
}

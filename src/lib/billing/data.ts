import { requireClaims } from "@/lib/auth/session";
import type { Owner } from "@/lib/billing/offer";
import { PLANS, type Period, type PlanId } from "@/lib/plans";
import { createStripe, currentSubscription, isOpen } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

export type Billing = {
  paid: Owner["paid"];
  hasCustomer: boolean;
  /** What is paid, and when. Null when there is nothing to say. */
  line: string | null;
};

const onDay = (seconds: number) =>
  new Date(seconds * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** What the billing page says about payments. The plan itself always comes from our own table. */
export async function getBilling(plan: PlanId): Promise<Billing> {
  const claims = await requireClaims();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", claims.sub)
    .maybeSingle();
  if (error) throw new Error(error.message);

  const customer = data?.stripe_customer_id;
  if (!customer) return { paid: "nothing", hasCustomer: false, line: null };

  const stripe = createStripe();
  try {
    if (!stripe) throw new Error("no key");
    const subscription = await currentSubscription(stripe, customer);
    const item = subscription?.items.data[0];
    if (plan === "free" || !subscription || !item || !isOpen(subscription)) return { paid: "nothing", hasCustomer: true, line: null };

    const period: Period = item.price.recurring?.interval === "year" ? "year" : "month";
    const end = subscription.cancel_at ?? (subscription.cancel_at_period_end ? item.current_period_end : null);
    const endsOn = end ? onDay(end) : null;
    const price = `$${PLANS.pro.priceUsd[period]}`;
    const line =
      subscription.status === "past_due"
        ? "Your last payment did not go through. Update your card to keep Pro."
        : endsOn
          ? `Pro stays open until ${endsOn}. After that you are on Free, and nothing more is charged.`
          : `You pay ${price} a ${period}. Next payment on ${onDay(item.current_period_end)}.`;
    return { paid: { period, endsOn }, hasCustomer: true, line };
  } catch {
    return { paid: "unknown", hasCustomer: true, line: null };
  }
}

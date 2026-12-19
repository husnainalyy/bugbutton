import Stripe from "stripe";
import { z } from "zod";
import type { Period } from "@/lib/plans";

/** The names our prices and portal settings have in Stripe. `npm run stripe:setup` creates them. */
export const PRICE_KEYS: Record<Period, string> = { month: "bugbutton_pro_month", year: "bugbutton_pro_year" };
export const APP_TAG = "bugbutton";

/** Server only. Null without a key. This project takes test payments only, so a live key is refused. */
export function createStripe(): Stripe | null {
  const key = z.string().regex(/^(sk|rk)_test_/).safeParse(process.env.STRIPE_SECRET_KEY);
  return key.success ? new Stripe(key.data, { timeout: 10_000, maxNetworkRetries: 1 }) : null;
}

/** Past due keeps Pro: Stripe is still trying the card, and tells us when it gives up. */
const OPEN: ReadonlySet<string> = new Set(["active", "trialing", "past_due"]);
export const isOpen = (subscription: Stripe.Subscription | null) => Boolean(subscription && OPEN.has(subscription.status));

/** When a cancelled subscription stops, in seconds. Null while it goes on. Until then it is paid for, so it stays open. */
export const endOf = (subscription: Stripe.Subscription): number | null =>
  subscription.cancel_at ?? (subscription.cancel_at_period_end ? (subscription.items.data[0]?.current_period_end ?? null) : null);

/** Our own status in `subscriptions`, next to Stripe's: cancelled, but paid until `current_period_end`. */
export const ENDING = "ending";

/** The subscription that counts: an open one if there is one, otherwise the newest. */
export async function currentSubscription(stripe: Stripe, customer: string): Promise<Stripe.Subscription | null> {
  const { data } = await stripe.subscriptions.list({ customer, status: "all", limit: 20, expand: ["data.default_payment_method"] });
  return data.find(isOpen) ?? data[0] ?? null;
}

export async function priceId(stripe: Stripe, period: Period): Promise<string> {
  const { data } = await stripe.prices.list({ lookup_keys: [PRICE_KEYS[period]], active: true, limit: 1 });
  if (!data[0]) throw new Error(`Stripe has no price ${PRICE_KEYS[period]}. Run: npm run stripe:setup`);
  return data[0].id;
}

export async function portalSettings(stripe: Stripe): Promise<Stripe.BillingPortal.Configuration | undefined> {
  const { data } = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  return data.find((item) => item.metadata?.app === APP_TAG);
}

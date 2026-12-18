/**
 * Creates BugButton's product, its two prices and the customer portal settings in Stripe test mode.
 * The amounts come from src/lib/plans.ts. Safe to run again: it only adds or updates what is missing.
 * Run: npm run stripe:setup
 */
import type Stripe from "stripe";
import { PERIODS, PLANS, type Period } from "../src/lib/plans";
import { APP_TAG, createStripe, portalSettings, PRICE_KEYS } from "../src/lib/stripe";

const PRODUCT_ID = "bugbutton_pro";

async function ensureProduct(stripe: Stripe) {
  const fields = {
    name: "BugButton Pro",
    description: `Unlimited sites, ${PLANS.pro.reportsPerMonth} reports a month, no BugButton badge.`,
    metadata: { app: APP_TAG },
  };
  try {
    return await stripe.products.update(PRODUCT_ID, fields);
  } catch (error) {
    if ((error as { code?: string }).code !== "resource_missing") throw error;
    return stripe.products.create({ id: PRODUCT_ID, ...fields });
  }
}

async function ensurePrice(stripe: Stripe, period: Period) {
  const amount = PLANS.pro.priceUsd[period] * 100;
  const { data } = await stripe.prices.list({ lookup_keys: [PRICE_KEYS[period]], active: true, limit: 1 });
  if (data[0]?.unit_amount === amount && data[0].product === PRODUCT_ID) return data[0];
  // A price cannot change its amount in Stripe. A new one takes over the name.
  return stripe.prices.create({
    product: PRODUCT_ID,
    currency: "usd",
    unit_amount: amount,
    recurring: { interval: period },
    lookup_key: PRICE_KEYS[period],
    transfer_lookup_key: true,
    metadata: { app: APP_TAG },
  });
}

async function ensurePortal(stripe: Stripe, prices: string[]) {
  const fields = {
    business_profile: { headline: "BugButton: your plan and payments" },
    features: {
      customer_update: { enabled: true, allowed_updates: ["email" as const, "address" as const] },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" as const },
      subscription_update: {
        enabled: true,
        default_allowed_updates: ["price" as const],
        proration_behavior: "always_invoice" as const,
        products: [{ product: PRODUCT_ID, prices }],
      },
    },
    metadata: { app: APP_TAG },
  };
  const saved = await portalSettings(stripe);
  return saved ? stripe.billingPortal.configurations.update(saved.id, fields) : stripe.billingPortal.configurations.create(fields);
}

async function main() {
  const stripe = createStripe();
  if (!stripe) throw new Error("Put a test key (sk_test_...) in STRIPE_SECRET_KEY in .env.local first.");
  const product = await ensureProduct(stripe);
  const prices = await Promise.all(PERIODS.map((period) => ensurePrice(stripe, period)));
  const portal = await ensurePortal(stripe, prices.map((price) => price.id));
  console.log(`Product ${product.id}`);
  prices.forEach((price) => console.log(`Price   ${price.lookup_key}: $${(price.unit_amount ?? 0) / 100} a ${price.recurring?.interval}`));
  console.log(`Portal  ${portal.id}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

import type Stripe from "stripe";
import { billingPath, type PortalIntent } from "@/lib/billing/offer";
import { readAppUrl } from "@/lib/env";
import type { Period } from "@/lib/plans";
import { currentSubscription, isOpen, portalSettings, priceId } from "@/lib/stripe";

export type Payer = { userId: string; email: string; customerId: string | null };

const here = (path: string) => `${readAppUrl()}${path}`;

async function savedCustomer(stripe: Stripe, id: string) {
  try {
    const customer = await stripe.customers.retrieve(id);
    return customer.deleted ? null : customer.id;
  } catch (error) {
    if ((error as { code?: string }).code === "resource_missing") return null; // the key now belongs to another account
    throw error;
  }
}

/** One Stripe customer per user, also when an earlier checkout was left halfway. */
async function findOrCreateCustomer(stripe: Stripe, { userId, email, customerId }: Payer): Promise<string> {
  const saved = customerId ? await savedCustomer(stripe, customerId) : null;
  if (saved) return saved;

  const { data } = await stripe.customers.list({ email, limit: 100 });
  const known = data.find((customer) => customer.metadata.user_id === userId);
  if (known) return known.id;

  return (await stripe.customers.create({ email, metadata: { user_id: userId } })).id;
}

/** The payment page. An owner who already pays goes to the customer portal, so nobody pays twice. */
export async function checkoutUrl(stripe: Stripe, payer: Payer, period: Period): Promise<string> {
  const [customer, price] = await Promise.all([findOrCreateCustomer(stripe, payer), priceId(stripe, period)]);
  const [subscription, open] = await Promise.all([
    currentSubscription(stripe, customer),
    stripe.checkout.sessions.list({ customer, status: "open", limit: 20 }),
  ]);
  if (isOpen(subscription)) return portalUrl(stripe, customer, "manage", period);

  // A payment page left open in another tab could be paid as well.
  await Promise.all(open.data.map((session) => stripe.checkout.sessions.expire(session.id)));

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: payer.userId,
    line_items: [{ price, quantity: 1 }],
    success_url: here("/dashboard/billing?paid=1"),
    cancel_url: here(billingPath("pro", period)),
  });
  if (!session.url) throw new Error("Stripe returned no payment page");
  return session.url;
}

async function flowFor(stripe: Stripe, customer: string, intent: PortalIntent, period: Period) {
  if (intent === "manage") return undefined;
  const after_completion = { type: "redirect" as const, redirect: { return_url: here("/dashboard/billing") } };
  if (intent === "card") return { type: "payment_method_update" as const, after_completion };

  const subscription = await currentSubscription(stripe, customer);
  const item = subscription?.items.data[0];
  if (!subscription || !item || !isOpen(subscription)) return undefined;

  if (intent === "cancel") {
    return { type: "subscription_cancel" as const, subscription_cancel: { subscription: subscription.id }, after_completion };
  }
  return {
    type: "subscription_update_confirm" as const,
    subscription_update_confirm: {
      subscription: subscription.id,
      items: [{ id: item.id, price: await priceId(stripe, period), quantity: 1 }],
    },
    after_completion,
  };
}

/** Stripe's own pages for cards, invoices, switching and cancelling. */
export async function portalUrl(stripe: Stripe, customer: string, intent: PortalIntent, period: Period): Promise<string> {
  const [settings, flow_data] = await Promise.all([portalSettings(stripe), flowFor(stripe, customer, intent, period)]);
  const session = await stripe.billingPortal.sessions.create({
    customer,
    configuration: settings?.id,
    return_url: here("/dashboard/billing"),
    flow_data,
  });
  return session.url;
}

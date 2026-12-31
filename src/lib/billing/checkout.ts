import { ApiError, type Paddle } from "@paddle/paddle-node-sdk";
import type { PortalIntent } from "@/lib/billing/offer";
import type { Period } from "@/lib/plans";
import { currentSubscription, isOpen, priceId, userOf } from "@/lib/paddle";

export type Payer = { userId: string; email: string; customerId: string | null };

/** A reason the owner can read, shown as it is. */
export class BillingError extends Error {}

const codeOf = (error: unknown) => (error instanceof ApiError ? error.code : null);

async function savedCustomer(paddle: Paddle, id: string, userId: string) {
  try {
    const customer = await paddle.customers.get(id);
    return customer.status === "active" && userOf(customer.customData) === userId ? customer.id : null;
  } catch (error) {
    if (codeOf(error) === "not_found") return null; // the key now belongs to another account
    throw error;
  }
}

/**
 * One Paddle customer per user, also when an earlier checkout was left halfway.
 * Paddle allows an email only once. We never take over a customer that is not marked as this user's:
 * sign-up does not prove who owns an email, and the portal shows a customer's invoices.
 */
async function findOrCreateCustomer(paddle: Paddle, { userId, email, customerId }: Payer): Promise<string> {
  const saved = customerId ? await savedCustomer(paddle, customerId, userId) : null;
  if (saved) return saved;

  const known = await paddle.customers.list({ email: [email], status: ["active"] }).next();
  const own = known.find((customer) => userOf(customer.customData) === userId);
  if (own) return own.id;

  try {
    return (await paddle.customers.create({ email, customData: { user_id: userId } })).id;
  } catch (error) {
    if (codeOf(error) !== "customer_already_exists") throw error;
    throw new BillingError("This email already belongs to another payment account. Use an account with a different email to get Pro. Nothing was charged.");
  }
}

/**
 * Where to pay. An owner who already pays goes to the customer portal. A payment that was started before
 * is used again, so a payment page left open in another tab is the same payment and nobody pays twice.
 */
export async function checkoutUrl(paddle: Paddle, payer: Payer, period: Period): Promise<string> {
  const [customerId, price] = await Promise.all([findOrCreateCustomer(paddle, payer), priceId(paddle, period)]);
  const [subscription, begun] = await Promise.all([
    currentSubscription(paddle, customerId),
    paddle.transactions.list({ customerId: [customerId], status: ["draft", "ready", "paid"], perPage: 30 }).next(),
  ]);
  if (isOpen(subscription)) return portalUrl(paddle, customerId, "manage");

  const first = begun.filter((transaction) => !transaction.subscriptionId);
  if (first.some((transaction) => transaction.status === "paid")) return "/dashboard/billing?paid=1";

  const items = [{ priceId: price, quantity: 1 }];
  const left = first[0];
  const { id } = left
    ? await paddle.transactions.update(left.id, { items })
    : await paddle.transactions.create({ items, customerId, customData: { user_id: payer.userId } });
  return `/pay?payment=${id}`;
}

/** Paddle's own pages for the card, invoices and cancelling. The links work once and for a short time. */
export async function portalUrl(paddle: Paddle, customerId: string, intent: PortalIntent): Promise<string> {
  const subscription = intent === "manage" ? null : await currentSubscription(paddle, customerId);
  const open = subscription && isOpen(subscription) ? [subscription.id] : [];
  const { urls } = await paddle.customerPortalSessions.create(customerId, open);
  const own = urls.subscriptions[0];
  if (!own || intent === "manage") return urls.general.overview;
  return intent === "card" ? own.updateSubscriptionPaymentMethod : own.cancelSubscription;
}

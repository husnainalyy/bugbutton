import type Stripe from "stripe";
import { z } from "zod";
import { matchLocks } from "@/lib/billing/reports";
import type { Report } from "@/lib/dashboard/data";
import type { PlanChange } from "@/lib/email/account-emails";
import type { PlanId } from "@/lib/plans";
import { currentSubscription, ENDING, endOf, isOpen } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

const NOTHING = { opened: [], change: null };

/**
 * Copies what Stripe says now into `subscriptions`. It reads the subscription again instead of
 * trusting the event, so events that repeat or arrive in the wrong order end in the same place.
 * Returns the reports that opened, and what changed for the owner.
 */
export async function syncPlan(stripe: Stripe, customerId: string): Promise<{ opened: Report[]; change: PlanChange | null }> {
  const admin = createAdminClient();
  const customer = await stripe.customers.retrieve(customerId);
  const named = z.string().uuid().safeParse(customer.deleted ? null : customer.metadata.user_id);

  const rows = admin.from("subscriptions").select("user_id, plan, status, stripe_customer_id");
  const { data: row, error } = await (named.success
    ? rows.eq("user_id", named.data)
    : rows.eq("stripe_customer_id", customerId)
  ).maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) return NOTHING; // a customer of another app in the same Stripe account, or a deleted user

  const subscription = customer.deleted ? null : await currentSubscription(stripe, customerId);
  const open = isOpen(subscription);
  if (!open && row.stripe_customer_id && row.stripe_customer_id !== customerId) return NOTHING; // an old customer, they pay as another one

  const plan: PlanId = open ? "pro" : "free";
  const stops = subscription && open ? endOf(subscription) : null;
  const end = stops ?? subscription?.items.data[0]?.current_period_end;
  const saved = await admin
    .from("subscriptions")
    .update({
      plan,
      status: stops && subscription?.status !== "past_due" ? ENDING : (subscription?.status ?? "none"),
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription?.id ?? null,
      current_period_end: end ? new Date(end * 1000).toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", row.user_id);
  if (saved.error) throw new Error(saved.error.message);

  const kind = plan !== row.plan ? (open ? "started" : "ended") : subscription?.status === "past_due" && row.status !== "past_due" ? "failed" : null;
  return { opened: await matchLocks(row.user_id, plan), change: kind && { userId: row.user_id, kind, subscription } };
}

/**
 * Stripe's portal saves a new card on the customer, but a subscription goes on charging its own card.
 * This gives the subscription the new one. Safe to repeat.
 */
export async function chargeNewCard(stripe: Stripe, customerId: string) {
  const { data: row, error } = await createAdminClient()
    .from("subscriptions")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) return; // a customer of another app in the same Stripe account

  const [customer, subscription] = await Promise.all([stripe.customers.retrieve(customerId), currentSubscription(stripe, customerId)]);
  const card = customer.deleted ? null : idOf(customer.invoice_settings.default_payment_method);
  if (!card || !subscription || !isOpen(subscription) || idOf(subscription.default_payment_method) === card) return;
  await stripe.subscriptions.update(subscription.id, { default_payment_method: card });
}

const idOf = (method: string | Stripe.PaymentMethod | null) => (typeof method === "string" ? method : (method?.id ?? null));

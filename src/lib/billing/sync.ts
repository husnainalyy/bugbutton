import type { Paddle } from "@paddle/paddle-node-sdk";
import { matchLocks } from "@/lib/billing/reports";
import type { Report } from "@/lib/dashboard/data";
import type { PlanChange } from "@/lib/email/account-emails";
import { currentSubscription, ENDING, endOf, isOpen, userOf } from "@/lib/paddle";
import type { PlanId } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";

const NOTHING = { opened: [], change: null };

/**
 * Copies what Paddle says now into `subscriptions`. It reads the subscription again instead of
 * trusting the event, so events that repeat or arrive in the wrong order end in the same place.
 * Returns the reports that opened, and what changed for the owner.
 */
export async function syncPlan(paddle: Paddle, customerId: string): Promise<{ opened: Report[]; change: PlanChange | null }> {
  const admin = createAdminClient();
  const userId = userOf((await paddle.customers.get(customerId)).customData);

  const rows = admin.from("subscriptions").select("user_id, plan, status, paddle_customer_id");
  const { data: row, error } = await (userId ? rows.eq("user_id", userId) : rows.eq("paddle_customer_id", customerId)).maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) return NOTHING; // a customer of another app in the same Paddle account, or a deleted user

  const subscription = await currentSubscription(paddle, customerId);
  const open = isOpen(subscription);
  if (!open && row.paddle_customer_id && row.paddle_customer_id !== customerId) return NOTHING; // an old customer, they pay as another one

  const plan: PlanId = open ? "pro" : "free";
  const stops = subscription && open ? endOf(subscription) : null;
  const saved = await admin
    .from("subscriptions")
    .update({
      plan,
      status: stops && subscription?.status !== "past_due" ? ENDING : (subscription?.status ?? "none"),
      paddle_customer_id: customerId,
      paddle_subscription_id: subscription?.id ?? null,
      current_period_end: stops ?? subscription?.currentBillingPeriod?.endsAt ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", row.user_id);
  if (saved.error) throw new Error(saved.error.message);

  const kind = plan !== row.plan ? (open ? "started" : "ended") : subscription?.status === "past_due" && row.status !== "past_due" ? "failed" : null;
  return { opened: await matchLocks(row.user_id, plan), change: kind && { userId: row.user_id, kind, subscription } };
}

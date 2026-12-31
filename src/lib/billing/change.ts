import { ApiError, type Paddle } from "@paddle/paddle-node-sdk";
import { BillingError } from "@/lib/billing/checkout";
import { money, onDay } from "@/lib/dashboard/format";
import { currentSubscription, endOf, isOpen, priceId } from "@/lib/paddle";
import type { Period } from "@/lib/plans";

/* Two changes Paddle's portal does not offer: paying by the year or month instead, and taking back a cancellation. */

async function openSubscription(paddle: Paddle, customerId: string) {
  const subscription = await currentSubscription(paddle, customerId);
  if (!subscription || !isOpen(subscription)) throw new BillingError("There is no active payment to change. Reload the page.");
  return subscription;
}

/** The change itself. Preview and purchase use the same one, so the owner sees what they get. */
async function switchTo(paddle: Paddle, customerId: string, period: Period) {
  const subscription = await openSubscription(paddle, customerId);
  if (subscription.billingCycle.interval === period) throw new BillingError(`You already pay by the ${period}.`);
  if (subscription.status === "past_due") throw new BillingError("Your last payment did not go through. Change your card first, then switch.");
  if (endOf(subscription)) throw new BillingError("Your plan is cancelled. Press Keep Pro first, then switch.");
  const change = {
    items: [{ priceId: await priceId(paddle, period), quantity: 1 }],
    prorationBillingMode: "prorated_immediately" as const,
    onPaymentFailure: "prevent_change" as const,
  };
  return { id: subscription.id, change };
}

export type SwitchPreview = { now: { kind: "pay" | "credit" | "nothing"; amount: string }; nextOn: string | null };

/** What a switch costs today, after the unused time is taken off. Changes nothing. */
export async function previewSwitch(paddle: Paddle, customerId: string, period: Period): Promise<SwitchPreview> {
  const { id, change } = await switchTo(paddle, customerId, period);
  const preview = await paddle.subscriptions.previewUpdate(id, change);
  const due = preview.immediateTransaction?.details.totals;
  const result = preview.updateSummary?.result;
  const nextOn = preview.nextBilledAt ? onDay(preview.nextBilledAt) : null;
  if (due && Number(due.grandTotal) > 0) return { now: { kind: "pay", amount: money(due.grandTotal, due.currencyCode) }, nextOn };
  if (result?.action === "credit" && Number(result.amount) !== 0) {
    return { now: { kind: "credit", amount: money(Math.abs(Number(result.amount)), result.currencyCode) }, nextOn };
  }
  return { now: { kind: "nothing", amount: money(0, preview.currencyCode) }, nextOn };
}

export async function switchPeriod(paddle: Paddle, customerId: string, period: Period) {
  const { id, change } = await switchTo(paddle, customerId, period);
  try {
    await paddle.subscriptions.update(id, change);
  } catch (error) {
    if (error instanceof ApiError && error.code === "subscription_payment_declined") {
      throw new BillingError("Your bank refused the payment, so your plan stays as it is. Change your card and try again.");
    }
    throw error;
  }
}

/** Takes back a cancellation that has not happened yet. Safe to repeat. */
export async function keepPro(paddle: Paddle, customerId: string) {
  const subscription = await openSubscription(paddle, customerId);
  if (endOf(subscription)) await paddle.subscriptions.update(subscription.id, { scheduledChange: null });
}

import type { CreditBalance, Subscription, Transaction } from "@paddle/paddle-node-sdk";
import { requireClaims } from "@/lib/auth/session";
import { BillingError } from "@/lib/billing/checkout";
import { previewSwitch, type SwitchPreview } from "@/lib/billing/change";
import { toRows, type InvoiceRow } from "@/lib/billing/invoices";
import type { Owner } from "@/lib/billing/offer";
import { money, onDay } from "@/lib/dashboard/format";
import { createPaddle, currentSubscription, endOf, isOpen, within } from "@/lib/paddle";
import type { Period, PlanId } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";

const INVOICES_SHOWN = 12;

/** What an owner on a paid plan pays, when, and with what. */
export type Payment = {
  price: string;
  nextOn: string;
  card: { label: string; note: string | null } | null;
  /** Money Paddle uses before the card, for example after a switch from yearly to monthly. */
  credit: string | null;
  failed: boolean;
};

export type History = { rows: InvoiceRow[]; more: boolean };

export type Billing = {
  paid: Owner["paid"];
  hasCustomer: boolean;
  payment: Payment | null;
  /** Null when Paddle did not answer. */
  history: History | null;
};

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1).replaceAll("_", " ");

/** Paddle charges what was used last, also when that was only a change of the card. `transactions` are newest first. */
export function cardOf(transactions: Transaction[], subscriptionId: string): Payment["card"] {
  const worked = transactions
    .filter((transaction) => transaction.subscriptionId === subscriptionId)
    .flatMap((transaction) => transaction.payments)
    .find((payment) => payment.status === "captured" || payment.status === "authorized");
  if (!worked?.methodDetails) return null;
  const { card, type } = worked.methodDetails;
  if (!card) return { label: capital(type), note: null };
  return { label: `${capital(card.type)} ending ${card.last4}`, note: `Expires ${String(card.expiryMonth).padStart(2, "0")}/${card.expiryYear}` };
}

type Open = { subscription: Subscription; transactions: Transaction[]; balances: CreditBalance[] };

function paymentOf({ subscription, transactions, balances }: Open): { paid: Owner["paid"]; payment: Payment | null } {
  const item = subscription.items[0];
  if (!item) return { paid: "nothing", payment: null };

  const period: Period = subscription.billingCycle.interval === "year" ? "year" : "month";
  const end = endOf(subscription);
  const next = subscription.nextBilledAt ?? subscription.currentBillingPeriod?.endsAt;
  const credit = balances.find((balance) => balance.currencyCode === subscription.currencyCode)?.balance?.available ?? "0";
  const failed = subscription.status === "past_due";
  return {
    paid: { period, endsOn: end ? onDay(end) : null, failed },
    payment: {
      price: `${money(item.price.unitPrice.amount, item.price.unitPrice.currencyCode)} a ${period}`,
      nextOn: next ? onDay(next) : "Not planned",
      card: cardOf(transactions, subscription.id),
      credit: Number(credit) > 0 ? money(credit, subscription.currencyCode) : null,
      failed,
    },
  };
}

/** The signed-in owner's own Paddle customer. */
async function readCustomerId(): Promise<string | null> {
  const claims = await requireClaims();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .select("paddle_customer_id")
    .eq("user_id", claims.sub)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.paddle_customer_id ?? null;
}

/** What the billing page says about payments. The plan itself always comes from our own table. */
export async function getBilling(plan: PlanId): Promise<Billing> {
  const id = await readCustomerId();
  if (!id) return { paid: "nothing", hasCustomer: false, payment: null, history: { rows: [], more: false } };

  try {
    const paddle = createPaddle();
    if (!paddle) throw new Error("no key");
    const list = paddle.transactions.list({
      customerId: [id],
      status: ["billed", "paid", "completed", "past_due", "canceled"],
      orderBy: "created_at[DESC]",
      perPage: INVOICES_SHOWN,
    });
    const [subscription, transactions, balances] = await within(
      Promise.all([currentSubscription(paddle, id), list.next(), paddle.customers.getCreditBalance(id)]),
    );
    const open = plan === "pro" && subscription && isOpen(subscription);
    return {
      ...(open ? paymentOf({ subscription, transactions, balances }) : { paid: "nothing" as const, payment: null }),
      hasCustomer: true,
      history: { rows: toRows(transactions), more: list.hasMore },
    };
  } catch (error) {
    console.error("paddle billing page", error instanceof Error ? error.message : error);
    return { paid: "unknown", hasCustomer: true, payment: null, history: null };
  }
}

/** What a switch would cost, or a sentence that says why it cannot be done. */
export async function getSwitch(period: Period): Promise<SwitchPreview | { error: string }> {
  const [id, paddle] = [await readCustomerId(), createPaddle()];
  if (!id || !paddle) return { error: "There is no active payment to change." };
  try {
    return await within(previewSwitch(paddle, id, period));
  } catch (error) {
    if (error instanceof BillingError) return { error: error.message };
    console.error("paddle switch preview", error instanceof Error ? error.message : error);
    return { error: "Paddle did not answer. Nothing was changed. Reload this page in a minute." };
  }
}

/** A fresh link to one invoice. Null when it is not this owner's, or there is none. */
export async function getInvoiceUrl(transactionId: string): Promise<string | null> {
  const [id, paddle] = [await readCustomerId(), createPaddle()];
  if (!id || !paddle) return null;
  const transaction = await within(paddle.transactions.get(transactionId));
  if (transaction.customerId !== id) return null;
  return (await within(paddle.transactions.getInvoicePDF(transactionId))).url;
}

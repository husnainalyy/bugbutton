import type Stripe from "stripe";
import { requireClaims } from "@/lib/auth/session";
import { toRows, type InvoiceRow } from "@/lib/billing/invoices";
import type { Owner } from "@/lib/billing/offer";
import { money, onDay } from "@/lib/dashboard/format";
import type { Period, PlanId } from "@/lib/plans";
import { createStripe, currentSubscription, isOpen } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

const INVOICES_SHOWN = 12;

/** What an owner on a paid plan pays, when, and with what. */
export type Payment = {
  price: string;
  nextOn: string;
  card: { label: string; note: string | null } | null;
  /** Money Stripe uses before the card, for example after a switch from yearly to monthly. */
  credit: string | null;
  failed: boolean;
};

export type History = { rows: InvoiceRow[]; more: boolean };

export type Billing = {
  paid: Owner["paid"];
  hasCustomer: boolean;
  payment: Payment | null;
  /** Null when Stripe did not answer. */
  history: History | null;
};

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1).replaceAll("_", " ");

function cardOf(method: string | Stripe.PaymentMethod | null | undefined): Payment["card"] {
  if (!method || typeof method === "string") return null;
  const { card, type } = method;
  if (!card) return { label: capital(type), note: null };
  const expires = `${String(card.exp_month).padStart(2, "0")}/${card.exp_year}`;
  return { label: `${capital(card.brand)} ending ${card.last4}`, note: `Expires ${expires}` };
}

type Open = { subscription: Stripe.Subscription; customer: Stripe.Customer | Stripe.DeletedCustomer };

function paymentOf({ subscription, customer }: Open): { paid: Owner["paid"]; payment: Payment | null } {
  const item = subscription.items.data[0];
  if (!item) return { paid: "nothing", payment: null };

  const period: Period = item.price.recurring?.interval === "year" ? "year" : "month";
  const end = subscription.cancel_at ?? (subscription.cancel_at_period_end ? item.current_period_end : null);
  const balance = customer.deleted ? 0 : customer.balance;
  const customerCard = customer.deleted ? null : customer.invoice_settings.default_payment_method;
  return {
    paid: { period, endsOn: end ? onDay(end) : null },
    payment: {
      price: `${money(item.price.unit_amount ?? 0, item.price.currency)} a ${period}`,
      nextOn: onDay(item.current_period_end),
      card: cardOf(subscription.default_payment_method ?? customerCard), // Stripe charges them in this order
      credit: balance < 0 ? money(-balance, item.price.currency) : null,
      failed: subscription.status === "past_due",
    },
  };
}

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

  const id = data?.stripe_customer_id;
  if (!id) return { paid: "nothing", hasCustomer: false, payment: null, history: { rows: [], more: false } };

  try {
    const stripe = createStripe();
    if (!stripe) throw new Error("no key");
    const [subscription, customer, invoices] = await Promise.all([
      currentSubscription(stripe, id),
      stripe.customers.retrieve(id, { expand: ["invoice_settings.default_payment_method"] }),
      stripe.invoices.list({ customer: id, limit: INVOICES_SHOWN }),
    ]);
    const open = plan === "pro" && subscription && isOpen(subscription);
    return {
      ...(open ? paymentOf({ subscription, customer }) : { paid: "nothing" as const, payment: null }),
      hasCustomer: true,
      history: { rows: toRows(invoices.data), more: invoices.has_more },
    };
  } catch (error) {
    console.error("stripe billing page", error instanceof Error ? error.message : error);
    return { paid: "unknown", hasCustomer: true, payment: null, history: null };
  }
}

import { after } from "next/server";
import type Stripe from "stripe";
import { z } from "zod";
import { writeMissingPrompts } from "@/lib/billing/reports";
import { chargeNewCard, syncPlan } from "@/lib/billing/sync";
import { sendPlanChange } from "@/lib/email/account-emails";
import { createStripe } from "@/lib/stripe";

/** Up to 50 prompts are written after the answer has gone out. */
export const maxDuration = 120;

/** The customer behind the events we act on. Null for every other event. */
function customerOf(event: Stripe.Event): string | null {
  switch (event.type) {
    case "checkout.session.completed":
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "invoice.payment_failed": {
      const { customer } = event.data.object;
      return typeof customer === "string" ? customer : (customer?.id ?? null);
    }
    default:
      return null;
  }
}

/** The customer who just got another default card. Null for every other event. */
function newCardOf(event: Stripe.Event): string | null {
  if (event.type !== "customer.updated") return null;
  return event.data.previous_attributes?.invoice_settings?.default_payment_method === undefined ? null : event.data.object.id;
}

export async function POST(request: Request) {
  const stripe = createStripe();
  const secret = z.string().min(1).safeParse(process.env.STRIPE_WEBHOOK_SECRET);
  if (!stripe || !secret.success) return Response.json({ error: "Stripe is not set up on this server." }, { status: 503 });

  let event: Stripe.Event;
  try {
    const body = await request.text(); // the signature covers the raw body
    event = await stripe.webhooks.constructEventAsync(body, request.headers.get("stripe-signature") ?? "", secret.data);
  } catch {
    return Response.json({ error: "The signature does not match." }, { status: 400 });
  }

  const customer = customerOf(event);
  const newCard = newCardOf(event);
  if (!customer && !newCard) return Response.json({ received: true });

  try {
    if (newCard) await chargeNewCard(stripe, newCard);
    if (customer) {
      const { opened, change } = await syncPlan(stripe, customer);
      if (change) after(() => sendPlanChange(change));
      if (opened.length > 0) after(() => writeMissingPrompts(opened));
    }
  } catch (error) {
    console.error("stripe webhook", event.type, error instanceof Error ? error.message : error);
    return Response.json({ error: "Could not save this event." }, { status: 500 }); // Stripe sends it again
  }
  return Response.json({ received: true });
}

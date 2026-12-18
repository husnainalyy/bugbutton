"use server";

import { redirect } from "next/navigation";
import type Stripe from "stripe";
import { z } from "zod";
import { requireClaims } from "@/lib/auth/session";
import { checkoutUrl, portalUrl, type Payer } from "@/lib/billing/checkout";
import { PERIODS } from "@/lib/plans";
import { createStripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

export type BillingState = { error: string | null };

const periodSchema = z.enum(PERIODS).catch("month");
const intentSchema = z.enum(["manage", "card", "switch", "cancel"]).catch("manage");

async function readPayer(): Promise<Payer & { plan: "free" | "pro" }> {
  const claims = await requireClaims();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .select("plan, stripe_customer_id")
    .eq("user_id", claims.sub)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return {
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    customerId: data?.stripe_customer_id ?? null,
    plan: data?.plan ?? "free",
  };
}

/** Asks Stripe for a page and goes there. A failure comes back as a sentence the owner can read. */
async function goToStripe(open: (stripe: Stripe) => Promise<string>): Promise<BillingState> {
  const stripe = createStripe();
  if (!stripe) return { error: "Payments are not set up on this server yet. Nothing was charged." };
  let url: string;
  try {
    url = await open(stripe);
  } catch (error) {
    console.error("stripe", error instanceof Error ? error.message : error);
    return { error: "Stripe did not answer. Nothing was charged. Try again in a minute." };
  }
  redirect(url);
}

export async function startCheckout(_prev: BillingState, formData: FormData): Promise<BillingState> {
  const payer = await readPayer();
  if (payer.plan === "pro") return { error: "Your account is already on Pro. Reload the page." };
  return goToStripe((stripe) => checkoutUrl(stripe, payer, periodSchema.parse(formData.get("period"))));
}

export async function openPortal(_prev: BillingState, formData: FormData): Promise<BillingState> {
  const { customerId } = await readPayer();
  if (!customerId) return { error: "There is no payment on this account yet." };
  const intent = intentSchema.parse(formData.get("intent"));
  return goToStripe((stripe) => portalUrl(stripe, customerId, intent, periodSchema.parse(formData.get("period"))));
}

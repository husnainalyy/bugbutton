"use server";

import type { Paddle } from "@paddle/paddle-node-sdk";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireClaims } from "@/lib/auth/session";
import { applyPlan } from "@/lib/billing/apply";
import { keepPro, switchPeriod } from "@/lib/billing/change";
import { BillingError, checkoutUrl, portalUrl, type Payer } from "@/lib/billing/checkout";
import { createPaddle, within } from "@/lib/paddle";
import { PERIODS } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";

export type BillingState = { error: string | null };

const periodSchema = z.enum(PERIODS).catch("month");
const intentSchema = z.enum(["manage", "card", "cancel"]).catch("manage");

const NO_PAYMENT = { error: "There is no payment on this account yet." };

async function readPayer(): Promise<Payer & { plan: "free" | "pro" }> {
  const claims = await requireClaims();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .select("plan, paddle_customer_id")
    .eq("user_id", claims.sub)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return {
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    customerId: data?.paddle_customer_id ?? null,
    plan: data?.plan ?? "free",
  };
}

/** Asks Paddle for something and goes to the page it answers with. A failure comes back as a sentence the owner can read. */
async function goWithPaddle(work: (paddle: Paddle) => Promise<string>, failed: string): Promise<BillingState> {
  const paddle = createPaddle();
  if (!paddle) return { error: "Payments are not set up on this server yet. Nothing was charged." };
  let url: string;
  try {
    url = await within(work(paddle));
  } catch (error) {
    if (error instanceof BillingError) return { error: error.message };
    console.error("paddle", error instanceof Error ? error.message : error);
    return { error: failed };
  }
  redirect(url);
}

export async function startCheckout(_prev: BillingState, formData: FormData): Promise<BillingState> {
  const payer = await readPayer();
  if (payer.plan === "pro") return { error: "Your account is already on Pro. Reload the page." };
  return goWithPaddle(
    (paddle) => checkoutUrl(paddle, payer, periodSchema.parse(formData.get("period"))),
    "Paddle did not answer. Nothing was charged. Try again in a minute.",
  );
}

export async function openPortal(_prev: BillingState, formData: FormData): Promise<BillingState> {
  const { customerId } = await readPayer();
  if (!customerId) return NO_PAYMENT;
  return goWithPaddle(
    (paddle) => portalUrl(paddle, customerId, intentSchema.parse(formData.get("intent"))),
    "Paddle did not answer. Nothing was changed. Try again in a minute.",
  );
}

export async function changePlan(_prev: BillingState, formData: FormData): Promise<BillingState> {
  const { customerId } = await readPayer();
  if (!customerId) return NO_PAYMENT;
  const change = z.enum(["switch", "keep"]).safeParse(formData.get("change"));
  const period = z.enum(PERIODS).safeParse(formData.get("period"));
  if (!change.success || !period.success) return { error: "That did not work. Reload the page and try again." };
  return goWithPaddle(async (paddle) => {
    await (change.data === "keep" ? keepPro(paddle, customerId) : switchPeriod(paddle, customerId, period.data));
    // The webhook brings the same news. If this fails the change itself is done, so it is not an error for the owner.
    await applyPlan(paddle, customerId).catch((error) => console.error("paddle sync", error instanceof Error ? error.message : error));
    return "/dashboard/billing";
  }, "Paddle did not answer, so we do not know if this went through. Reload the page before you try again.");
}

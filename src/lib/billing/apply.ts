import type { Paddle } from "@paddle/paddle-node-sdk";
import { after } from "next/server";
import { writeMissingPrompts } from "@/lib/billing/reports";
import { syncPlan } from "@/lib/billing/sync";
import { sendPlanChange } from "@/lib/email/account-emails";

/** Saves the plan, then writes prompts and emails once the answer has gone out. */
export async function applyPlan(paddle: Paddle, customerId: string) {
  const { opened, change } = await syncPlan(paddle, customerId);
  if (change) after(() => sendPlanChange(change));
  if (opened.length > 0) after(() => writeMissingPrompts(opened));
}

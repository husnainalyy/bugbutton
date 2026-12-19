import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import type Stripe from "stripe";
import { writeMissingPrompts } from "@/lib/billing/reports";
import { chargeNewCard, syncPlan } from "@/lib/billing/sync";
import { admin, newOwner, newReport, newSite, ok, readReport, type Owner } from "./help";

/* What a payment does to an owner's plan and reports. Stripe's answers are made up, the database is real. */
type Status = Stripe.Subscription.Status;

function stripeSays(customer: string, owner: Owner | null, status: Status | null, cancel: { cancel_at?: number; cancel_at_period_end?: boolean } = {}) {
  const updates: unknown[] = [];
  const subscription = { id: `sub_${customer}`, status, items: { data: [{ current_period_end: 1_800_000_000 }] }, default_payment_method: "pm_old", ...cancel };
  const stripe = {
    customers: { retrieve: async () => ({ id: customer, metadata: owner ? { user_id: owner.id } : {}, invoice_settings: { default_payment_method: "pm_new" } }) },
    subscriptions: { list: async () => ({ data: status ? [subscription] : [] }), update: async (...change: unknown[]) => void updates.push(change) },
  } as unknown as Stripe;
  return { stripe, updates };
}
const planOf = async (owner: Owner) => ok(await admin.from("subscriptions").select("plan, status, stripe_customer_id").eq("user_id", owner.id).single());
const newCustomer = () => `cus_${randomUUID().slice(0, 12)}`;

test("paying opens the locked reports and writes their prompts. Ending Pro locks what is over the limit", async () => {
  const owner = await newOwner();
  const site = await newSite(owner);
  const customer = newCustomer();
  for (let i = 1; i <= 12; i += 1) await newReport(owner, site.id, { message: `report ${i}`, locked: i > 10 });
  const locked = async () => ok(await admin.from("reports").select("ticket_no").eq("owner_id", owner.id).eq("locked", true).order("ticket_no")).map((row) => row.ticket_no);
  assert.deepEqual(await locked(), [11, 12]);

  const paid = await syncPlan(stripeSays(customer, owner, "active").stripe, customer);
  assert.deepEqual(await planOf(owner), { plan: "pro", status: "active", stripe_customer_id: customer });
  assert.deepEqual([paid.change?.kind, paid.opened.length, await locked()], ["started", 2, []]);
  await writeMissingPrompts(paid.opened);
  for (const report of paid.opened) assert.ok((await readReport(report.id)).fix_prompt);

  const again = await syncPlan(stripeSays(customer, owner, "active").stripe, customer);
  assert.deepEqual([again.change, again.opened], [null, []], "Stripe repeats events, the second one changes nothing");

  const late = await syncPlan(stripeSays(customer, owner, "past_due").stripe, customer);
  assert.deepEqual([late.change?.kind, (await planOf(owner)).plan], ["failed", "pro"]);

  const ended = await syncPlan(stripeSays(customer, owner, "canceled").stripe, customer);
  assert.deepEqual([ended.change?.kind, (await planOf(owner)).plan, await locked()], ["ended", "free", [11, 12]]);
});

test("a cancelled plan stays Pro until the day it is paid for, and knows that day", async () => {
  const owner = await newOwner();
  const customer = newCustomer();
  const saved = async () => {
    const row = ok(await admin.from("subscriptions").select("plan, status, current_period_end").eq("user_id", owner.id).single());
    return [row.plan, row.status, Date.parse(row.current_period_end ?? "") / 1000];
  };
  await syncPlan(stripeSays(customer, owner, "active").stripe, customer);

  // Stripe says it in two ways: at the end of the period, or on a day.
  const cancelled = await syncPlan(stripeSays(customer, owner, "active", { cancel_at_period_end: true }).stripe, customer);
  assert.deepEqual([cancelled.change, await saved()], [null, ["pro", "ending", 1_800_000_000]]);
  await syncPlan(stripeSays(customer, owner, "active", { cancel_at: 1_790_000_000 }).stripe, customer);
  assert.deepEqual(await saved(), ["pro", "ending", 1_790_000_000]);

  await syncPlan(stripeSays(customer, owner, "active").stripe, customer);
  assert.deepEqual(await saved(), ["pro", "active", 1_800_000_000], "they kept Pro after all");
  await syncPlan(stripeSays(customer, owner, "canceled", { cancel_at: 1_790_000_000 }).stripe, customer);
  assert.deepEqual((await saved()).slice(0, 2), ["free", "canceled"]);
});

test("customers of another app in the same Stripe account change nothing", async () => {
  const customer = newCustomer();
  const { stripe, updates } = stripeSays(customer, null, "active");
  assert.deepEqual(await syncPlan(stripe, customer), { opened: [], change: null });
  await chargeNewCard(stripe, customer);
  assert.deepEqual(updates, []);
});

test("an old customer without a subscription does not end the plan of the new one", async () => {
  const owner = await newOwner();
  const [current, old] = [newCustomer(), newCustomer()];
  await syncPlan(stripeSays(current, owner, "active").stripe, current);
  await syncPlan(stripeSays(old, owner, null).stripe, old);
  assert.deepEqual(await planOf(owner), { plan: "pro", status: "active", stripe_customer_id: current });
});

test("a new card is used for the next payments", async () => {
  const owner = await newOwner();
  const customer = newCustomer();
  const { stripe, updates } = stripeSays(customer, owner, "active");
  await syncPlan(stripe, customer);
  await chargeNewCard(stripe, customer);
  assert.deepEqual(updates, [[`sub_${customer}`, { default_payment_method: "pm_new" }]]);
});

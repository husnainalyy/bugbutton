import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import type { Paddle, SubscriptionStatus } from "@paddle/paddle-node-sdk";
import { writeMissingPrompts } from "@/lib/billing/reports";
import { syncPlan } from "@/lib/billing/sync";
import { admin, APP, newOwner, newReport, newSite, ok, ORIGIN, readReport, send, type Owner } from "./help";

/* What a payment does to an owner's plan and reports. Paddle's answers are made up, the database is real. */
const PERIOD_END = "2027-01-15T08:00:00.000Z";
const EARLIER = "2026-09-21T14:13:20.000Z";

function paddleSays(customer: string, owner: Owner | null, status: SubscriptionStatus | null, cancelOn: string | null = null) {
  const subscription = {
    id: `sub_${customer}`,
    status,
    createdAt: "2026-12-15T08:00:00.000Z",
    items: [],
    currentBillingPeriod: { startsAt: "2026-12-15T08:00:00.000Z", endsAt: PERIOD_END },
    scheduledChange: cancelOn ? { action: "cancel", effectiveAt: cancelOn } : null,
  };
  return {
    customers: { get: async () => ({ id: customer, customData: owner ? { user_id: owner.id } : null }) },
    subscriptions: { list: () => ({ next: async () => (status ? [subscription] : []) }) },
  } as unknown as Paddle;
}
const planOf = async (owner: Owner) => ok(await admin.from("subscriptions").select("plan, status, paddle_customer_id").eq("user_id", owner.id).single());
const newCustomer = () => `ctm_${randomUUID().slice(0, 12)}`;

test("paying opens the locked reports and writes their prompts. Ending Pro locks what is over the limit", async () => {
  const owner = await newOwner();
  const site = await newSite(owner);
  const customer = newCustomer();
  for (let i = 1; i <= 12; i += 1) await newReport(owner, site.id, { message: `report ${i}`, locked: i > 10 });
  const locked = async () => ok(await admin.from("reports").select("ticket_no").eq("owner_id", owner.id).eq("locked", true).order("ticket_no")).map((row) => row.ticket_no);
  assert.deepEqual(await locked(), [11, 12]);

  const paid = await syncPlan(paddleSays(customer, owner, "active"), customer);
  assert.deepEqual(await planOf(owner), { plan: "pro", status: "active", paddle_customer_id: customer });
  assert.deepEqual([paid.change?.kind, paid.opened.length, await locked()], ["started", 2, []]);
  await writeMissingPrompts(paid.opened);
  for (const report of paid.opened) assert.ok((await readReport(report.id)).fix_prompt);

  const again = await syncPlan(paddleSays(customer, owner, "active"), customer);
  assert.deepEqual([again.change, again.opened], [null, []], "Paddle repeats events, the second one changes nothing");

  const late = await syncPlan(paddleSays(customer, owner, "past_due"), customer);
  assert.deepEqual([late.change?.kind, (await planOf(owner)).plan], ["failed", "pro"]);

  const ended = await syncPlan(paddleSays(customer, owner, "canceled"), customer);
  assert.deepEqual([ended.change?.kind, (await planOf(owner)).plan, await locked()], ["ended", "free", [11, 12]]);
});

test("a cancelled plan stays Pro until the day it is paid for, and knows that day", async () => {
  const owner = await newOwner();
  const customer = newCustomer();
  const saved = async () => {
    const row = ok(await admin.from("subscriptions").select("plan, status, current_period_end").eq("user_id", owner.id).single());
    return [row.plan, row.status, row.current_period_end && new Date(row.current_period_end).toISOString()];
  };
  await syncPlan(paddleSays(customer, owner, "active"), customer);

  const cancelled = await syncPlan(paddleSays(customer, owner, "active", PERIOD_END), customer);
  assert.deepEqual([cancelled.change, await saved()], [null, ["pro", "ending", PERIOD_END]]);
  await syncPlan(paddleSays(customer, owner, "active", EARLIER), customer);
  assert.deepEqual(await saved(), ["pro", "ending", EARLIER]);

  await syncPlan(paddleSays(customer, owner, "active"), customer);
  assert.deepEqual(await saved(), ["pro", "active", PERIOD_END], "they kept Pro after all");
  await syncPlan(paddleSays(customer, owner, "canceled"), customer);
  assert.deepEqual((await saved()).slice(0, 2), ["free", "canceled"]);
});

test("when Pro ends one site stays on, the owner chooses which, and Pro turns them all on again", async () => {
  const owner = await newOwner("pro");
  const other = await newOwner();
  const customer = newCustomer();
  const sites: Awaited<ReturnType<typeof newSite>>[] = [];
  for (const name of ["Old test", "Live app", "Side project"]) sites.push(await newSite(owner, name));
  const look = (key: string) => fetch(`${APP}/api/v1/widget?key=${key}`, { headers: { origin: ORIGIN } });
  const on = async () => {
    const answers = [];
    for (const site of sites) answers.push((await look(site.public_key)).status === 200);
    return answers;
  };
  assert.equal((await look(sites[1].public_key)).status, 200); // only the live app has had a visit
  await newReport(owner, sites[2].id, { message: "kept" });

  await syncPlan(paddleSays(customer, owner, "active"), customer);
  await syncPlan(paddleSays(customer, owner, "canceled"), customer);
  assert.deepEqual(await on(), [false, true, false], "the connected site, not the older test site");
  const refused = await send(sites[0].public_key);
  assert.deepEqual([refused.status, await refused.json()], [403, { error: "This site does not take reports right now." }]);
  assert.equal((await send(sites[1].public_key)).status, 202);
  assert.equal(ok(await owner.db.from("sites").select("id")).length, 3, "no site is gone");
  assert.equal(ok(await owner.db.from("reports").select("message").eq("site_id", sites[2].id))[0].message, "kept");

  const choose = (who: Owner, id: string) => who.db.from("sites").update({ chosen_at: new Date().toISOString() }).eq("id", id).select("id");
  assert.equal(ok(await choose(other, sites[0].id)).length, 0, "someone else cannot choose");
  ok(await choose(owner, sites[2].id));
  assert.deepEqual(await on(), [false, false, true]);
  assert.match((await owner.db.from("sites").insert({ name: "Fourth", url: ORIGIN, allowed_origins: [ORIGIN] })).error?.message ?? "", /site_limit_reached/);

  await syncPlan(paddleSays(customer, owner, "active"), customer);
  assert.deepEqual(await on(), [true, true, true]);
});

test("customers of another app in the same Paddle account change nothing", async () => {
  const customer = newCustomer();
  assert.deepEqual(await syncPlan(paddleSays(customer, null, "active"), customer), { opened: [], change: null });
});

test("an old customer without a subscription does not end the plan of the new one", async () => {
  const owner = await newOwner();
  const [current, old] = [newCustomer(), newCustomer()];
  await syncPlan(paddleSays(current, owner, "active"), current);
  await syncPlan(paddleSays(old, owner, null), old);
  assert.deepEqual(await planOf(owner), { plan: "pro", status: "active", paddle_customer_id: current });
});

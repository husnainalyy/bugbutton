import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ApiError, type Paddle, type Subscription, type Transaction } from "@paddle/paddle-node-sdk";
import { browserPaddle, endOf, isOpen, paddleMode, PRICE_KEYS, within } from "../paddle";
import { keepPro, previewSwitch, switchPeriod } from "./change";
import { checkoutUrl, portalUrl } from "./checkout";
import { cardOf } from "./data";
import { toRows } from "./invoices";
import { offerFor, type Owner } from "./offer";

const before = { key: process.env.PADDLE_API_KEY, token: process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN };
const set = (name: string, value: string | undefined) => (value === undefined ? delete process.env[name] : (process.env[name] = value));
afterEach(() => {
  set("PADDLE_API_KEY", before.key);
  set("NEXT_PUBLIC_PADDLE_CLIENT_TOKEN", before.token);
});

test("the key says which account it is, and a browser token of the other account is refused", () => {
  const look = (kind: string, token: string) => {
    set("PADDLE_API_KEY", kind && ["pdl", kind, "apikey", "x"].join("_"));
    set("NEXT_PUBLIC_PADDLE_CLIENT_TOKEN", token);
    return [paddleMode(), browserPaddle()?.mode ?? null];
  };
  assert.deepEqual(look("sdbx", "test_x"), ["sandbox", "sandbox"]);
  assert.deepEqual(look("live", "live_x"), ["live", "live"]);
  assert.deepEqual(look("live", "test_x"), ["live", null]);
  assert.deepEqual(look("sdbx", "live_x"), ["sandbox", null]);
  assert.deepEqual(look("", "test_x"), [null, null]);
});

test("a late payment keeps Pro while Paddle still tries, an ended one does not", () => {
  const open = (status: string) => isOpen({ status } as Subscription);
  assert.deepEqual(["active", "trialing", "past_due"].map(open), [true, true, true]);
  assert.deepEqual(["canceled", "paused"].map(open), [false, false]);
  assert.equal(isOpen(null), false);
});

test("a planned end is a planned end, a planned restart is not", () => {
  const end = (action: string | null) => endOf({ scheduledChange: action && { action, effectiveAt: "2027-01-18T00:00:00Z" } } as Subscription);
  assert.deepEqual([end("cancel"), end("resume"), end(null)], ["2027-01-18T00:00:00Z", null, null]);
});

test("a page does not wait for ever", async () => {
  await assert.rejects(within(new Promise(() => {}), 5), /too long/);
  assert.equal(await within(Promise.resolve("ok"), 1000), "ok");
});

test("each visitor and owner gets the one button that fits", () => {
  const pays = (change: Partial<Extract<Owner["paid"], object>> = {}): Owner => ({ plan: "pro", paid: { period: "month", endsOn: null, failed: false, ...change } });
  const free: Owner = { plan: "free", paid: "nothing" };
  assert.deepEqual(offerFor("landing", "free", "month", null).kind, "link");
  assert.match(JSON.stringify(offerFor("landing", "pro", "year", null)), /signup\?next=.*plan%3Dpro%26period%3Dyear/);
  assert.equal(offerFor("billing", "pro", "month", free).kind, "checkout");
  assert.match(offerFor("billing", "pro", "year", free).note, /\$84 a year/);
  assert.equal(offerFor("billing", "pro", "month", pays()).kind, "none");
  assert.deepEqual(offerFor("billing", "pro", "year", pays()), { kind: "link", href: "/dashboard/billing?switch=year", label: "Switch to yearly", note: "You see what you pay before you confirm." });
  assert.equal((offerFor("billing", "free", "month", pays()) as { intent?: string }).intent, "cancel");
  const keep = offerFor("billing", "pro", "month", pays({ endsOn: "1 January 2027" }));
  assert.deepEqual([keep.kind, keep.label], ["change", "Keep Pro"]);
  assert.equal((offerFor("billing", "pro", "year", pays({ failed: true })) as { intent?: string }).intent, "card", "Paddle refuses a switch while a payment is late");
});

test("someone who already pays is never sent to pay again", () => {
  for (const paid of ["nothing", "unknown", { period: "month", endsOn: null, failed: false }, { period: "year", endsOn: "1 January 2027", failed: false }] as Owner["paid"][]) {
    for (const place of ["landing", "billing"] as const) {
      for (const plan of ["free", "pro"] as const) {
        for (const period of ["month", "year"] as const) assert.notEqual(offerFor(place, plan, period, { plan: "pro", paid }).kind, "checkout");
      }
    }
  }
});

const paidOn = "2026-12-18T10:00:00Z";
const transaction = (change: object = {}, totals: object = {}) =>
  ({
    id: "txn_1",
    subscriptionId: "sub_1",
    status: "completed",
    origin: "web",
    invoiceNumber: "1-1",
    currencyCode: "USD",
    createdAt: paidOn,
    billedAt: paidOn,
    billingPeriod: { startsAt: paidOn, endsAt: "2027-01-18T10:00:00Z" },
    details: { totals: { grandTotal: "1089", creditToBalance: "0", ...totals } },
    payments: [],
    ...change,
  }) as unknown as Transaction;

test("invoices show what was paid with tax, what is open, and nothing that was only opened", () => {
  const rows = toRows([
    transaction(),
    transaction({ status: "past_due", origin: "subscription_recurring" }),
    transaction({ status: "canceled" }),
    transaction({ origin: "subscription_update" }, { grandTotal: "0", creditToBalance: "500" }),
    transaction({ status: "canceled", billedAt: null }),
    transaction({ origin: "subscription_payment_method_change" }, { grandTotal: "0" }),
  ]);
  assert.deepEqual(rows.map((row) => [row.status, row.amount]), [["paid", "$10.89"], ["unpaid", "$10.89"], ["cancelled", "$10.89"], ["credit", "$5"]]);
  assert.deepEqual([rows[0].about, rows[3].about, rows[0].pdfUrl], ["Pro, paid monthly", "Switch to paying monthly", "/dashboard/billing/invoice/txn_1"]);
});

test("the card shown is the last one that worked for this subscription", () => {
  const paidWith = (status: string, last4: string, change: object = {}) =>
    transaction({ payments: [{ status, methodDetails: { type: "card", card: { type: "visa", last4, expiryMonth: 4, expiryYear: 2030 } } }], ...change });
  const list = [paidWith("error", "0002"), paidWith("captured", "9999", { subscriptionId: "sub_2" }), paidWith("captured", "4242"), paidWith("captured", "1111")];
  assert.deepEqual(cardOf(list, "sub_1"), { label: "Visa ending 4242", note: "Expires 04/2030" });
  assert.equal(cardOf([], "sub_1"), null);
});

/* Paddle with made-up answers. `calls` holds everything that was asked to change. */
const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const payer = { userId: USER, email: "sara@example.com", customerId: null };

type World = { customers?: object[]; subscriptions?: object[]; transactions?: object[]; emailTaken?: boolean; declined?: boolean; preview?: object };

function fakePaddle({ customers = [], subscriptions = [], transactions = [], emailTaken, declined, preview }: World) {
  const calls: unknown[][] = [];
  const list = (all: unknown[]) => () => ({ next: async () => all, [Symbol.asyncIterator]: async function* () { yield* all; } });
  const refuse = (code: string) => { throw new ApiError({ type: "request_error", code, detail: code, documentation_url: "" }, null, 409); };
  const paddle = {
    customers: {
      list: list(customers),
      get: async (id: string) => customers.find((customer) => (customer as { id: string }).id === id) ?? refuse("not_found"),
      create: async (body: unknown) => (emailTaken ? refuse("customer_already_exists") : (calls.push(["customer", body]), { id: "ctm_new" })),
    },
    prices: { list: list(Object.values(PRICE_KEYS).map((key) => ({ id: `pri_${key}`, customData: { app: "bugbutton", key } }))) },
    subscriptions: {
      list: list(subscriptions),
      previewUpdate: async () => preview,
      update: async (id: string, body: unknown) => (declined ? refuse("subscription_payment_declined") : void calls.push(["subscription", id, body])),
    },
    transactions: {
      list: list(transactions),
      create: async (body: unknown) => (calls.push(["create", body]), { id: "txn_new" }),
      update: async (id: string, body: unknown) => (calls.push(["update", id, body]), { id }),
    },
    customerPortalSessions: {
      create: async (_customer: string, ids: string[]) => ({
        urls: { general: { overview: "overview" }, subscriptions: ids.map(() => ({ cancelSubscription: "cancel", updateSubscriptionPaymentMethod: "card" })) },
      }),
    },
  } as unknown as Paddle;
  return { paddle, calls };
}
const mine = { id: "ctm_1", status: "active", customData: { user_id: USER } };
const active = { id: "sub_1", status: "active", createdAt: paidOn, billingCycle: { interval: "month" }, scheduledChange: null };

test("the first payment makes a customer marked with the user, and a payment for the chosen price", async () => {
  const { paddle, calls } = fakePaddle({});
  assert.equal(await checkoutUrl(paddle, payer, "year"), "/pay?payment=txn_new");
  assert.deepEqual(calls, [
    ["customer", { email: payer.email, customData: { user_id: USER } }],
    ["create", { items: [{ priceId: "pri_bugbutton_pro_year", quantity: 1 }], customerId: "ctm_new", customData: { user_id: USER } }],
  ]);
});

test("nobody pays twice: an open payment is used again, a paid one is waited for, an active plan goes to the portal", async () => {
  const left = fakePaddle({ customers: [mine], transactions: [{ id: "txn_left", status: "ready", subscriptionId: null }] });
  assert.equal(await checkoutUrl(left.paddle, payer, "month"), "/pay?payment=txn_left");
  assert.deepEqual(left.calls, [["update", "txn_left", { items: [{ priceId: "pri_bugbutton_pro_month", quantity: 1 }] }]]);

  const paid = fakePaddle({ customers: [mine], transactions: [{ id: "txn_paid", status: "paid", subscriptionId: null }] });
  assert.equal(await checkoutUrl(paid.paddle, payer, "month"), "/dashboard/billing?paid=1");

  const has = fakePaddle({ customers: [mine], subscriptions: [active] });
  assert.equal(await checkoutUrl(has.paddle, payer, "month"), "overview");
  assert.deepEqual([paid.calls, has.calls], [[], []]);
});

test("signing up with someone's email does not open their payments", async () => {
  const theirs = { id: "ctm_1", status: "active", customData: { user_id: OTHER } };
  const { paddle, calls } = fakePaddle({ customers: [theirs], emailTaken: true });
  await assert.rejects(checkoutUrl(paddle, { ...payer, customerId: "ctm_1" }, "month"), /already belongs to another payment account/);
  assert.deepEqual(calls, []);
});

test("the portal opens on the right page, and on the overview when nothing is active", async () => {
  const { paddle } = fakePaddle({ subscriptions: [active] });
  assert.deepEqual([await portalUrl(paddle, "ctm_1", "card"), await portalUrl(paddle, "ctm_1", "cancel"), await portalUrl(paddle, "ctm_1", "manage")], ["card", "cancel", "overview"]);
  assert.equal(await portalUrl(fakePaddle({}).paddle, "ctm_1", "card"), "overview");
});

test("a switch shows its price first, and a refused card changes nothing", async () => {
  const preview = { currencyCode: "USD", nextBilledAt: "2027-12-18T10:00:00Z", immediateTransaction: { details: { totals: { grandTotal: "8250", currencyCode: "USD" } } } };
  const { paddle, calls } = fakePaddle({ subscriptions: [active], preview });
  assert.deepEqual(await previewSwitch(paddle, "ctm_1", "year"), { now: { kind: "pay", amount: "$82.50" }, nextOn: "18 December 2027" });
  assert.deepEqual(calls, []);
  await switchPeriod(paddle, "ctm_1", "year");
  assert.deepEqual(calls, [["subscription", "sub_1", { items: [{ priceId: "pri_bugbutton_pro_year", quantity: 1 }], prorationBillingMode: "prorated_immediately", onPaymentFailure: "prevent_change" }]]);
  await assert.rejects(switchPeriod(fakePaddle({ subscriptions: [active], declined: true }).paddle, "ctm_1", "year"), /bank refused/);
  await assert.rejects(switchPeriod(paddle, "ctm_1", "month"), /already pay by the month/);
  await assert.rejects(switchPeriod(fakePaddle({ subscriptions: [{ ...active, status: "past_due" }] }).paddle, "ctm_1", "year"), /Change your card first/);
});

test("Keep Pro takes back a cancellation, once", async () => {
  const ending = fakePaddle({ subscriptions: [{ ...active, scheduledChange: { action: "cancel", effectiveAt: "2027-01-18T10:00:00Z" } }] });
  await keepPro(ending.paddle, "ctm_1");
  assert.deepEqual(ending.calls, [["subscription", "sub_1", { scheduledChange: null }]]);
  const going = fakePaddle({ subscriptions: [active] });
  await keepPro(going.paddle, "ctm_1");
  assert.deepEqual(going.calls, []);
  await assert.rejects(keepPro(fakePaddle({}).paddle, "ctm_1"), /no active payment/);
});

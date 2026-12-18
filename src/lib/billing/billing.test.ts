import assert from "node:assert/strict";
import { test } from "node:test";
import type Stripe from "stripe";
import { createStripe, isOpen } from "../stripe";
import { toRows } from "./invoices";
import { offerFor, type Owner } from "./offer";

test("a live Stripe key is refused", () => {
  const before = process.env.STRIPE_SECRET_KEY;
  const works = (key: string) => {
    process.env.STRIPE_SECRET_KEY = key;
    return createStripe() !== null;
  };
  assert.deepEqual([works(["sk", "test", "x"].join("_")), works(["sk", "live", "x"].join("_")), works("")], [true, false, false]);
  if (before === undefined) delete process.env.STRIPE_SECRET_KEY;
  else process.env.STRIPE_SECRET_KEY = before;
});

test("a late payment keeps Pro while Stripe still tries, an ended one does not", () => {
  const open = (status: string) => isOpen({ status } as Stripe.Subscription);
  assert.deepEqual(["active", "trialing", "past_due"].map(open), [true, true, true]);
  assert.deepEqual(["canceled", "unpaid", "incomplete", "incomplete_expired", "paused"].map(open), [false, false, false, false, false]);
  assert.equal(isOpen(null), false);
});

test("each visitor and owner gets the one button that fits", () => {
  const pays = (change: Partial<Extract<Owner["paid"], object>> = {}): Owner => ({ plan: "pro", paid: { period: "month", endsOn: null, ...change } });
  const free: Owner = { plan: "free", paid: "nothing" };
  assert.deepEqual(offerFor("landing", "free", "month", null).kind, "link");
  assert.match(JSON.stringify(offerFor("landing", "pro", "year", null)), /signup\?next=.*plan%3Dpro%26period%3Dyear/);
  assert.equal(offerFor("billing", "pro", "month", free).kind, "checkout");
  assert.match(offerFor("billing", "pro", "year", free).note, /\$84 a year/);
  assert.equal(offerFor("billing", "pro", "month", pays()).kind, "none");
  assert.deepEqual(offerFor("billing", "pro", "year", pays()), { kind: "portal", intent: "switch", label: "Switch to yearly", note: "Stripe shows what you pay before you confirm." });
  assert.equal((offerFor("billing", "free", "month", pays()) as { intent?: string }).intent, "cancel");
  assert.equal(offerFor("billing", "pro", "month", pays({ endsOn: "1 January 2027" })).label, "Keep Pro");
});

test("someone who already pays is never sent to pay again", () => {
  for (const paid of ["nothing", "unknown", { period: "month", endsOn: null }, { period: "year", endsOn: "1 January 2027" }] as Owner["paid"][]) {
    for (const place of ["landing", "billing"] as const) {
      for (const plan of ["free", "pro"] as const) {
        for (const period of ["month", "year"] as const) assert.notEqual(offerFor(place, plan, period, { plan: "pro", paid }).kind, "checkout");
      }
    }
  }
});

test("invoices show what was paid, what is open, and no drafts", () => {
  const month = { period: { start: 0, end: 30 * 86_400 }, amount: 900 };
  const invoice = (change: object) =>
    ({ id: "in_1", number: "A-1", created: 1_797_552_000, currency: "usd", billing_reason: "subscription_create", status: "paid", total: 900, amount_paid: 900, amount_remaining: 0, lines: { data: [month] }, ...change }) as unknown as Stripe.Invoice;
  const rows = toRows([
    invoice({}),
    invoice({ status: "draft" }),
    invoice({ status: "open", amount_paid: 0, amount_remaining: 900 }),
    invoice({ status: "void" }),
    invoice({ total: -500, billing_reason: "subscription_update" }),
  ]);
  assert.deepEqual(rows.map((row) => [row.status, row.amount]), [["paid", "$9"], ["unpaid", "$9"], ["cancelled", "$9"], ["credit", "$5"]]);
  assert.equal(rows[0].about, "Pro, paid monthly");
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { nextTip, QUIET_DAYS, TIPS, tipEmail, type Facts, type TipSite } from "./tips";

const START = Date.parse("2026-12-18T10:00:00Z");
const day = (n: number) => new Date(START + n * 86_400_000);

const site: TipSite = {
  id: "s", name: "Recipe box", url: "https://recipe.example", createdAt: day(0).toISOString(), connectedAt: null,
  changedLook: false, label: "Report a bug", color: "#20e7b7", installMessage: "paste me",
};
const live = { ...site, connectedAt: day(0).toISOString() };
const owner: Facts = { plan: "free", createdAt: day(0).toISOString(), sites: [], reports: 0, usedThisMonth: 0, worked: 0, lastMonth: { reports: 0, done: 0 } };
const pick = (change: Partial<Facts>, now: Date, sent: Record<string, string> = {}) => nextTip({ ...owner, ...change }, sent, now)?.id ?? null;

/** Runs the daily check for some days and lists what would be sent. */
function live100(change: Partial<Facts>, days = 100) {
  const sent: Record<string, string> = {};
  const list: { id: string; day: number }[] = [];
  for (let n = 0; n <= days; n += 1) {
    const id = pick(change, day(n), sent);
    if (!id) continue;
    sent[id] = day(n).toISOString();
    list.push({ id, day: n });
  }
  return list;
}

test("nothing on the day of sign-up, the welcome email is enough", () => {
  assert.equal(pick({}, day(0.5)), null);
});

test("each step of the setup gets its own tip", () => {
  assert.equal(pick({}, day(1)), "add_site");
  assert.equal(pick({ sites: [site] }, day(1)), "install");
  assert.equal(pick({ sites: [live] }, day(2)), "first_report");
  assert.equal(pick({ sites: [live], reports: 2 }, day(3)), "fix_prompt");
  assert.equal(pick({ sites: [live], reports: 2, worked: 1 }, day(6)), "make_yours");
  assert.equal(pick({ sites: [{ ...live, changedLook: true }], reports: 2, worked: 1 }, day(10)), "pro");
});

test("someone who never starts gets two emails and then silence", () => {
  assert.deepEqual(live100({}).map((item) => item.id), ["add_site", "still_there"]);
});

test("setup tips stop after the last one, also when a site is added later", () => {
  assert.equal(pick({ sites: [site] }, day(25), { add_site: day(1).toISOString(), still_there: day(14).toISOString() }), null);
});

test("there are always some quiet days between two emails", () => {
  const list = live100({ sites: [live], reports: 4, usedThisMonth: 8, lastMonth: { reports: 4, done: 1 } });
  assert.ok(list.length > 4);
  list.slice(1).forEach((item, i) => assert.ok(item.day - list[i].day >= QUIET_DAYS, `${list[i].id} and ${item.id}`));
});

test("an old account does not get the tips for beginners", () => {
  assert.equal(pick({}, day(60)), null);
  assert.equal(pick({ sites: [live], reports: 3 }, day(60)), null);
});

test("Pro owners are never asked to buy Pro", () => {
  const ids = live100({ plan: "pro", sites: [live], reports: 40, usedThisMonth: 9, worked: 3 }).map((item) => item.id);
  assert.ok(!ids.includes("pro") && !ids.includes("nearly_full"));
});

test("nearly full: from 8 of 10, not at 10, and again next month", () => {
  assert.equal(pick({ usedThisMonth: 7, sites: [live] }, day(1)), null);
  assert.equal(pick({ usedThisMonth: 8, sites: [live] }, day(1)), "nearly_full");
  assert.equal(pick({ usedThisMonth: 10, sites: [live] }, day(1)), null);
  const sent = { nearly_full: day(1).toISOString() };
  assert.notEqual(pick({ usedThisMonth: 9, sites: [live] }, day(8), sent), "nearly_full");
  assert.equal(pick({ usedThisMonth: 9, sites: [live] }, day(20), sent), "nearly_full");
});

test("the month in numbers comes only in its first days, and only with reports", () => {
  const lastMonth = { reports: 6, done: 4 };
  assert.equal(pick({ lastMonth }, new Date("2027-03-02T10:00:00Z")), "month");
  assert.equal(pick({ lastMonth }, new Date("2027-03-06T10:00:00Z")), null);
  assert.equal(pick({}, new Date("2027-03-02T10:00:00Z")), null);
});

test("every tip can be stopped, and shows words of others as text", () => {
  const bad = { ...live, name: '<img src=x onerror="a()">\nBcc: x@example.com', color: "red;background:url(x)" };
  const facts = { ...owner, sites: [bad], reports: 3, usedThisMonth: 8, lastMonth: { reports: 3, done: 1 } };
  for (const tip of TIPS) {
    const email = tipEmail(tip, facts, { appUrl: "https://app.example", stopUrl: "https://app.example/unsubscribe?token=t", now: day(14) });
    assert.ok(email.html.includes("https://app.example/unsubscribe?token=t") && email.text.includes("/unsubscribe?token=t"), tip.id);
    assert.ok(!email.html.includes("<img src=x") && !email.html.includes("url(x)"), tip.id);
    assert.ok(!/[\r\n]/.test(email.subject), tip.id);
    assert.ok(!/[—!]/.test(email.text.replace(/\nBcc.*/g, "")), tip.id);
  }
});

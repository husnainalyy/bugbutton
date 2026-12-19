import assert from "node:assert/strict";
import { test } from "node:test";
import { initialsOf } from "../account/initials";
import { readPreferences } from "../account/preferences";
import { monthStart, PLANS } from "../plans";
import { browserName, deviceOf } from "./browser";
import { money, onDay, perDay, relativeTime } from "./format";
import { scriptTag, tellYourBuilder } from "./install";
import { siteSchema } from "./site-schema";
import { buildStats, exampleEvents, type ReportEvent } from "./stats";
import { COLUMNS, columnOf, isDone, STATUS, type ReportStatus } from "./status";

const DAY = 86_400_000;
const NOW = Date.parse("2026-12-18T12:00:00Z");

test("addresses are understood the way people type them", () => {
  const url = (value: string) => siteSchema.safeParse({ name: "Recipe box", url: value }).data?.url ?? null;
  assert.deepEqual(url("recipebox.example"), { href: "https://recipebox.example", origin: "https://recipebox.example" });
  assert.deepEqual(url("https://recipebox.example/app/?ref=1#top"), { href: "https://recipebox.example/app", origin: "https://recipebox.example" });
  assert.equal(url("localhost:5173")?.origin, "http://localhost:5173");
  assert.equal(url(`https://${["user", "pass"].join(":")}@recipebox.example`)?.href, "https://recipebox.example");
  for (const bad of ["", "recipebox", "javascript:alert(1)", "data:text/html,x", "ftp://files.example", "https://"]) assert.equal(url(bad), null, bad);
});

test("the plans hold the numbers the pricing page promises", () => {
  assert.deepEqual([PLANS.free.sites, PLANS.free.reportsPerMonth, PLANS.free.badge], [1, 10, true]);
  assert.deepEqual([PLANS.pro.reportsPerMonth, PLANS.pro.badge, PLANS.pro.priceUsd], [500, false, { month: 9, year: 84 }]);
  assert.equal(monthStart(new Date("2026-12-31T23:59:59Z")).toISOString(), "2026-12-01T00:00:00.000Z");
  assert.equal(monthStart(new Date("2027-01-01T00:00:00Z")).toISOString(), "2027-01-01T00:00:00.000Z");
});

test("the install line holds the key and the address of this app", () => {
  process.env.NEXT_PUBLIC_APP_URL = "https://app.example/some/path";
  assert.equal(scriptTag("bb_pk_1"), '<script src="https://app.example/widget.js" data-key="bb_pk_1" defer></script>');
  assert.ok(tellYourBuilder("bb_pk_1").includes(scriptTag("bb_pk_1")));
  delete process.env.NEXT_PUBLIC_APP_URL;
});

test("browsers and devices are recognised", () => {
  const agents: [agent: string, name: string, device: string][] = [
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605 Version/18.0 Mobile/15E148 Safari/604.1", "Safari on iPhone", "Phone"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537 Chrome/143.0 Safari/537.36", "Chrome on Mac", "Computer"],
    ["Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537 Chrome/143.0 Safari/537.36 Edg/143.0", "Edge on Windows", "Computer"],
    ["Mozilla/5.0 (Linux; Android 15; SM-X710) AppleWebKit/537 Chrome/143.0 Safari/537.36", "Chrome on Android", "Tablet"],
  ];
  for (const [agent, name, device] of agents) assert.deepEqual([browserName(agent), deviceOf(agent)], [name, device]);
  assert.deepEqual([browserName(null), deviceOf(null)], [null, null]);
});

test("times and money read well", () => {
  const ago = (ms: number) => relativeTime(new Date(NOW - ms).toISOString(), NOW);
  assert.deepEqual([ago(5_000), ago(5 * 60_000), ago(3 * 3_600_000), ago(DAY), ago(4 * DAY)], ["just now", "5 min ago", "3 h ago", "yesterday", "4 days ago"]);
  assert.deepEqual([money(900, "usd"), money(850, "usd")], ["$9", "$8.50"]);
  assert.equal(onDay(NOW / 1000), "18 December 2026");
  assert.deepEqual(perDay(["2026-12-18T01:00:00Z", "2026-12-18T09:00:00Z", "2026-12-16T09:00:00Z", "2020-01-01T00:00:00Z"], 3, NOW), [1, 0, 2]);
});

test("the numbers on the overview add up", () => {
  const event = (days: number, status: ReportEvent["status"], device: ReportEvent["device"] = "Phone"): ReportEvent => ({ at: NOW - days * DAY, status, device });
  const stats = buildStats([event(1, "new"), event(2, "resolved", "Computer"), event(3, "locked", null), event(10, "copied")], NOW, 0);
  const week = stats.ranges["7d"];
  assert.deepEqual([week.received, week.receivedBefore, week.open, week.resolved, week.resolvedShare], [3, 1, 1, 1, 0.5]);
  assert.equal(stats.ranges["30d"].received, 4);
  assert.equal(stats.years[1].months[11]?.total, 4);
  assert.deepEqual(stats.devices, [{ label: "Phone", value: 2 }, { label: "Computer", value: 1 }, { label: "Tablet", value: 0 }]);
  assert.equal(stats.heat.flat().reduce((sum, value) => sum + value, 0), 4);
});

test("an account without reports has zeros, never NaN", () => {
  assert.doesNotMatch(JSON.stringify(buildStats([], NOW, 0)), /NaN|Infinity/);
  const { resolvedShare, usedShare } = buildStats([], NOW, 0).ranges["7d"];
  assert.deepEqual([resolvedShare, usedShare], [0, 0]);
});

test("the sample numbers are the same on every load and never in the future", () => {
  assert.deepEqual(exampleEvents(NOW, 0), exampleEvents(NOW, 0));
  assert.ok(exampleEvents(NOW, -300).every((event) => event.at <= NOW));
});

test("every status has one column on the ticket board", () => {
  for (const status of Object.keys(STATUS) as ReportStatus[]) {
    assert.equal(COLUMNS.filter((column) => column.holds.includes(status)).length, 1, status);
    assert.ok(columnOf(status).holds.includes(status));
  }
  assert.deepEqual([isDone("resolved"), isDone("closed"), isDone("new")], [true, true, false]);
});

test("settings with a wrong shape become the normal ones", () => {
  assert.deepEqual(readPreferences(null), readPreferences({}));
  assert.equal(readPreferences({ email_limit: "no", name: 5 }).email_limit, true);
  assert.equal(readPreferences({ email_limit: false }).email_limit, false);
  assert.ok(!("plan" in readPreferences({ plan: "pro" })));
  assert.deepEqual([initialsOf("Sara Khan", "x@y.z"), initialsOf("", "ali@y.z")], ["SK", "A"]);
});

import assert from "node:assert/strict";
import { before, test } from "node:test";
import Stripe from "stripe";
import { stopUrlOf } from "@/lib/email/unsubscribe";
import { admin, APP, newOwner, newReport, newSite, ok, ORIGIN, readReport, send, until, visit, type Owner } from "./help";

/* What the widget, Stripe, Vercel and mail programs ask our server, sent to the running app. */
let sara: Owner;
let site: Awaited<ReturnType<typeof newSite>>;
before(async () => {
  sara = await newOwner("pro");
  site = await newSite(sara);
});

const look = (key: string, origin: string | null = ORIGIN) => fetch(`${APP}/api/v1/widget?key=${key}`, { headers: origin ? { origin } : {} });
const reportsOf = async (siteId: string) => ok(await admin.from("reports").select("*").eq("site_id", siteId).order("ticket_no"));
const newest = async (siteId: string) => (await reportsOf(siteId)).at(-1);

test("the first visit connects the site and hands out its look", async () => {
  const owner = await newOwner();
  const own = await newSite(owner);
  assert.equal(own.first_seen_at, null);
  const answer = await look(own.public_key);
  assert.equal(answer.status, 200);
  const body = (await answer.json()) as { config: { label: string }; badge: boolean };
  assert.deepEqual([body.config.label, body.badge], ["Report a bug", true]);
  assert.equal(answer.headers.get("set-cookie"), null);
  assert.ok(ok(await admin.from("sites").select("first_seen_at").eq("id", own.id).single()).first_seen_at);
  assert.equal(((await (await look(site.public_key)).json()) as { badge: boolean }).badge, false, "Pro has no badge");
});

test("a key works only on the addresses the owner allowed", async () => {
  assert.equal((await look("bb_pk_nope")).status, 404);
  assert.equal((await look(`bb_pk_${"0".repeat(32)}`)).status, 404);
  for (const origin of ["https://copycat.example", `${ORIGIN}.evil.example`, "null", null]) {
    assert.equal((await look(site.public_key, origin)).status, 403, String(origin));
    assert.equal((await send(site.public_key, {}, { origin })).status, 403, String(origin));
  }
  assert.equal(ok(await admin.from("sites").select("last_rejected_origin").eq("id", site.id).single()).last_rejected_origin, `${ORIGIN}.evil.example`);
});

test("a report is saved clean, gets a number, and then its fix prompt", async () => {
  const answer = await send(site.public_key, {
    message: "Save does nothing, my password=hunter2",
    email: "Ali@Example.com",
    page: "/recipes/new?token=abc",
    errors: ["Error: user sara@private.example not found"],
    requests: [{ method: "POST", path: "/api/recipes", status: 500 }],
    locked: false,
    owner_id: "someone else",
  });
  assert.equal(answer.status, 202);
  const report = await until("the fix prompt", async () => {
    const row = await newest(site.id);
    return row?.fix_prompt ? row : null;
  });
  assert.deepEqual([report.owner_id, report.page_path, report.reporter_email, report.ai_status], [sara.id, "/recipes/new", "ali@example.com", "fallback"]);
  assert.match(report.fix_prompt ?? "", /\/api\/recipes/);
  assert.doesNotMatch(JSON.stringify(report), /hunter2|sara@private|token=abc/);
});

test("pictures are kept only when they really are pictures", async () => {
  const jpeg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])], { type: "image/jpeg" });
  const page = new Blob(["<script>alert(1)</script>"], { type: "image/jpeg" });
  assert.equal((await send(site.public_key, { message: "with pictures" }, { files: { screenshot: jpeg, picture1: page } })).status, 202);
  const report = (await reportsOf(site.id)).find((item) => item.message === "with pictures");
  assert.match(report?.screenshot_path ?? "", new RegExp(`^${sara.id}/.+/screenshot\\.jpg$`));
  assert.deepEqual(report?.attachment_paths, []);

  const path = `/dashboard/reports/${report?.id}/picture/0`;
  const link = (await visit(path, sara)).headers.get("location") ?? "";
  assert.equal((await fetch(link)).headers.get("content-type"), "image/jpeg");
  assert.equal((await visit(path, await newOwner())).status, 404);
});

test("broken requests get a clear answer, not a crash", async () => {
  const post = (body: BodyInit, headers: Record<string, string> = {}) => fetch(`${APP}/api/v1/reports`, { method: "POST", body, headers: { origin: ORIGIN, ...headers } });
  assert.equal((await post("not a form")).status, 400);
  assert.equal((await post(new FormData())).status, 400);
  assert.equal((await send(site.public_key, { message: "  " })).status, 400);
  assert.equal((await send("bb_pk_nope")).status, 404);
  const big = new FormData();
  big.set("payload", JSON.stringify({ key: site.public_key, message: "x" }));
  big.set("screenshot", new Blob([new Uint8Array(4_500_000)]));
  assert.equal((await post(big)).status, 413);
});

test("Free opens 10 reports a month and keeps the 11th locked, without a prompt", async () => {
  const owner = await newOwner();
  const own = await newSite(owner);
  for (let i = 1; i <= 11; i += 1) assert.equal((await send(own.public_key, { message: `report ${i}` })).status, 202);
  const reports = await reportsOf(own.id);
  assert.deepEqual(reports.map((report) => report.locked), [...Array<boolean>(10).fill(false), true]);
  await until("the prompt of report 10", async () => (await readReport(reports[9].id)).fix_prompt);
  assert.deepEqual([reports[10].fix_prompt, (await readReport(reports[10].id)).ai_status], [null, "pending"]);
});

test("Free opens 10 reports, also when 20 arrive at the same moment", async () => {
  const owner = await newOwner();
  const own = await newSite(owner);
  const answers = await Promise.all(Array.from({ length: 20 }, () => send(own.public_key)));
  assert.ok(answers.every((answer) => answer.status === 202));
  const reports = await reportsOf(own.id);
  assert.deepEqual(reports.filter((report) => !report.locked).map((report) => report.ticket_no), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(reports.length, 20);
});

test("one visitor can send 20 reports an hour, then has to wait", async () => {
  const owner = await newOwner("pro");
  const own = await newSite(owner);
  const answers = await Promise.all(Array.from({ length: 23 }, () => send(own.public_key, {}, { from: "203.0.113.7" })));
  assert.equal(answers.filter((answer) => answer.status === 202).length, 20);
  assert.equal(answers.filter((answer) => answer.status === 429).length, 3);
  assert.equal((await send(own.public_key, {}, { from: "203.0.113.8" })).status, 202, "someone else still can");
});

test("only Stripe can send us Stripe events", async () => {
  const post = (body: string, signature?: string) =>
    fetch(`${APP}/api/stripe/webhook`, { method: "POST", body, headers: signature ? { "stripe-signature": signature } : {} });
  const body = JSON.stringify({ id: "evt_1", object: "event", type: "product.created", data: { object: {} } });
  const signed = (secret: string, timestamp?: number) => Stripe.webhooks.generateTestHeaderString({ payload: body, secret, timestamp });
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? "";
  assert.equal((await post(body)).status, 400);
  assert.equal((await post(body, signed("wrong_secret"))).status, 400);
  assert.equal((await post(body.replace("evt_1", "evt_2"), signed(secret))).status, 400, "changed on the way");
  assert.equal((await post(body, signed(secret, Math.floor(Date.now() / 1000) - 3600))).status, 400, "an old one again");
  assert.equal((await post(body, signed(secret))).status, 200);
});

test("the daily run starts only with its secret", async () => {
  const run = (authorization?: string) => fetch(`${APP}/api/cron/tips?dry=1`, { headers: authorization ? { authorization } : {} });
  assert.deepEqual([(await run()).status, (await run("Bearer wrong")).status], [401, 401]);
  assert.equal((await run(`Bearer ${process.env.CRON_SECRET}`)).status, 200);
});

test("the unsubscribe link stops the tips of its own user", async () => {
  const token = new URL(stopUrlOf(sara.id)).searchParams.get("token") ?? "";
  const stop = (value: string) => fetch(`${APP}/api/email/unsubscribe?token=${encodeURIComponent(value)}`, { method: "POST" });
  assert.equal((await stop(`${sara.id}.wrong`)).status, 400);
  assert.equal((await stop(token)).status, 200);
  assert.equal(ok(await admin.auth.admin.getUserById(sara.id)).user?.user_metadata.email_tips, false);
});

test("visitors cannot turn a spreadsheet export into formulas", async () => {
  await newReport(sara, site.id, { message: '=HYPERLINK("https://evil.example")', reporter_name: "+cmd" });
  const answer = await visit("/dashboard/export", sara);
  const csv = await answer.text();
  assert.match(answer.headers.get("content-type") ?? "", /text\/csv/);
  assert.ok(csv.includes(`"'=HYPERLINK(""https://evil.example"")"`) && csv.includes(`"'+cmd"`));
});

test("the demo writes a clean prompt, only for our own page", async () => {
  const ask = (body: string, origin: string | null = APP) => fetch(`${APP}/api/v1/demo`, { method: "POST", body, headers: origin ? { origin } : {} });
  const report = JSON.stringify({ key: "demo", message: "Save does nothing", page: "/recipes/new?token=abc", errors: ["Failed for sara@private.example"], requests: [{ method: "POST", path: "/api/recipes", status: 500 }] });
  const answer = await ask(report);
  assert.equal(answer.status, 200);
  const { prompt, cause, byAi } = (await answer.json()) as { prompt: string; cause: string; byAi: boolean };
  assert.match(prompt, /\/api\/recipes 500/);
  assert.doesNotMatch(prompt + cause, /sara@private|token=abc/);
  assert.equal(byAi, false, "without a key the template writes");
  for (const origin of ["https://copycat.example", "null", null]) assert.equal((await ask(report, origin)).status, 403, String(origin));
  assert.equal((await ask("not json")).status, 400);
  assert.equal((await ask(JSON.stringify({ key: "demo", message: " " }))).status, 400);
  assert.equal((await ask("x".repeat(40_001))).status, 413);
});

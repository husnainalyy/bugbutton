import assert from "node:assert/strict";
import { before, test } from "node:test";
import { admin, DB_URL, newOwner, newReport, newSite, ok, ORIGIN, readReport, SERVICE_KEY, stranger, type Owner } from "./help";

/* The rules inside the database. They hold even when someone skips our app and asks Supabase directly. */
let sara: Owner;
let omar: Owner;
let site: Awaited<ReturnType<typeof newSite>>;

before(async () => {
  [sara, omar] = await Promise.all([newOwner(), newOwner()]);
  site = await newSite(sara);
});

/** Refused with an error, or nothing matched. Both leave the data as it was. */
const blocked = ({ data, error }: { data: unknown[] | null; error: unknown }) => Boolean(error) || data?.length === 0;

test("a new account starts on Free", async () => {
  const row = ok(await sara.db.from("subscriptions").select("plan, status").single());
  assert.deepEqual(row, { plan: "free", status: "none" });
});

test("someone who is not logged in can read or add nothing, in any table", async () => {
  const about = await fetch(`${DB_URL}/rest/v1/`, { headers: { apikey: SERVICE_KEY, authorization: `Bearer ${SERVICE_KEY}` } });
  const tables = Object.keys(((await about.json()) as { definitions: object }).definitions);
  for (const known of ["sites", "reports", "subscriptions", "report_events", "rate_limits"]) assert.ok(tables.includes(known), known);
  for (const table of tables as "sites"[]) {
    assert.ok((await stranger.from(table).select("*").limit(1)).error, `${table} can be read`);
    assert.ok((await stranger.from(table).insert({} as never)).error, `${table} can be written`);
  }
  assert.ok((await stranger.rpc("locked_reports")).error);
});

test("owners never see or touch each other's rows", async () => {
  const report = await newReport(sara, site.id);
  ok(await sara.db.from("report_events").insert({ report_id: report.id, kind: "note", body: "mine" }).select());
  for (const table of ["sites", "reports", "report_events", "subscriptions"] as const) {
    const column = table === "subscriptions" ? "user_id" : "owner_id";
    assert.equal(ok(await omar.db.from(table).select("*").eq(column as never, sara.id as never)).length, 0, table);
  }
  assert.ok(blocked(await omar.db.from("sites").update({ name: "taken" }).eq("id", site.id).select("id")));
  assert.ok(blocked(await omar.db.from("sites").delete().eq("id", site.id).select("id")));
  assert.ok(blocked(await omar.db.from("reports").update({ status: "closed" }).eq("id", report.id).select("id")));
  assert.ok(blocked(await omar.db.from("reports").delete().eq("id", report.id).select("id")));
  assert.ok((await omar.db.from("report_events").insert({ report_id: report.id, kind: "note", body: "hi" })).error);
  assert.equal((await readReport(report.id)).status, "new");
});

test("an owner cannot give themselves Pro, open a report, or change what we set", async () => {
  const report = await newReport(sara, site.id, { locked: true });
  assert.ok((await sara.db.from("subscriptions").update({ plan: "pro" }).eq("user_id", sara.id)).error);
  assert.ok((await sara.db.from("reports").update({ locked: false } as never).eq("id", report.id)).error);
  assert.ok((await sara.db.from("reports").insert({ site_id: site.id, owner_id: sara.id, message: "fake" })).error);
  assert.ok((await sara.db.from("sites").update({ public_key: "bb_pk_mine" } as never).eq("id", site.id)).error);
  assert.ok((await sara.db.from("sites").update({ notify_email: "victim@example.com" } as never).eq("id", site.id)).error);
  assert.ok((await sara.db.rpc("hit_limit", { limit_key: "x", max_count: 1, window_seconds: 60 })).error);
  assert.equal(ok(await admin.from("subscriptions").select("plan").eq("user_id", sara.id).single()).plan, "free");
  assert.equal((await readReport(report.id)).locked, true);
});

test("a locked report shows its page and time, and nothing else", async () => {
  const report = await newReport(sara, site.id, { locked: true, message: "the secret words", page_path: "/pay" });
  assert.equal(ok(await sara.db.from("reports").select("*").eq("id", report.id)).length, 0);
  const row = ok(await sara.db.rpc("locked_reports")).find((item) => item.id === report.id);
  assert.deepEqual(Object.keys(row ?? {}).sort(), ["created_at", "id", "page_path", "site_id"]);
  assert.ok(!ok(await omar.db.rpc("locked_reports")).some((item) => item.id === report.id));
});

test("Free holds one site, also when two are added at the same moment. Pro holds more", async () => {
  const [quick, pro] = await Promise.all([newOwner(), newOwner("pro")]);
  const add = (owner: Owner) => owner.db.from("sites").insert({ name: "Site", url: ORIGIN, allowed_origins: [ORIGIN] });
  const tries = await Promise.all([add(quick), add(quick), add(quick)]);
  assert.equal(tries.filter(({ error }) => !error).length, 1);
  for (const { error } of tries) if (error) assert.match(error.message, /site_limit_reached/);
  for (const { error } of await Promise.all([add(pro), add(pro), add(pro)])) assert.equal(error, null);
});

test("reports that arrive together still get their own numbers", async () => {
  const owner = await newOwner();
  const own = await newSite(owner);
  const made = await Promise.all(Array.from({ length: 8 }, () => newReport(owner, own.id)));
  assert.deepEqual(made.map((report) => report.ticket_no).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test("the limit counts every try, also at the same moment", async () => {
  const tries = await Promise.all(Array.from({ length: 12 }, () => admin.rpc("hit_limit", { limit_key: `test:${sara.id}`, max_count: 5, window_seconds: 86_400 })));
  assert.equal(tries.filter(({ data }) => data === true).length, 5);
});

test("wrong addresses and a report on someone else's site are refused", async () => {
  assert.ok((await sara.db.from("sites").update({ url: "javascript:alert(1)" }).eq("id", site.id)).error);
  assert.ok((await admin.from("reports").insert({ site_id: site.id, owner_id: omar.id, message: "mixed up" })).error);
});

test("pictures are private, and only pictures fit", async () => {
  const store = (who: typeof admin) => who.storage.from("screenshots");
  const path = `${sara.id}/test/picture.jpg`;
  const picture = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], { type: "image/jpeg" });
  ok(await store(admin).upload(path, picture, { contentType: "image/jpeg" }));
  for (const who of [stranger, sara.db, omar.db]) {
    assert.ok((await store(who).download(path)).error);
    assert.ok((await store(who).upload(`${sara.id}/test/more.jpg`, picture, { contentType: "image/jpeg" })).error);
  }
  assert.ok(!(await fetch(`${DB_URL}/storage/v1/object/public/screenshots/${path}`)).ok);
  assert.ok((await store(admin).upload(`${sara.id}/test/page.html`, new Blob(["<script>"]), { contentType: "text/html" })).error);
});

test("deleting an account takes its sites and reports along", async () => {
  const owner = await newOwner();
  const own = await newSite(owner);
  await newReport(owner, own.id);
  ok(await admin.auth.admin.deleteUser(owner.id));
  for (const table of ["sites", "reports"] as const) assert.equal(ok(await admin.from(table).select("id").eq("owner_id", owner.id)).length, 0);
});

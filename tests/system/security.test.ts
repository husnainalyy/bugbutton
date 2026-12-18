import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { before, test } from "node:test";
import { APP, newOwner, newReport, newSite, visit, type Owner } from "./help";

/* Attacks on the running app, the way someone outside would try them. */
const ROOT = path.resolve(import.meta.dirname, "../..");
let sara: Owner;
let omar: Owner;
let open: Awaited<ReturnType<typeof newReport>>;
let locked: Awaited<ReturnType<typeof newReport>>;
let siteId: string;

before(async () => {
  [sara, omar] = await Promise.all([newOwner(), newOwner()]);
  siteId = (await newSite(sara, "Sara's kitchen")).id;
  open = await newReport(sara, siteId, { message: "open-words <img src=x onerror=alert(1)>", reporter_email: "visitor@example.com" });
  locked = await newReport(sara, siteId, { message: "locked-words", locked: true, fix_prompt: "locked-prompt", reporter_email: "hidden@example.com" });
});

test("every dashboard page sends people who are not logged in to the login page", async () => {
  const folder = path.join(ROOT, "src/app/(dashboard)");
  const files = (await readdir(folder, { recursive: true })).filter((file) => /(^|\/)(page\.tsx|route\.ts)$/.test(file));
  assert.ok(files.length >= 10, "the pages were not found");
  for (const file of files) {
    const route = `/${path.dirname(file)}`.replace("[reportId]", open.id).replace("[siteId]", siteId).replace("[index]", "0");
    const answer = await visit(route);
    assert.equal(answer.status, 307, route);
    assert.match(answer.headers.get("location") ?? "", /\/login\?next=/, route);
    const forged = await visit(route, undefined, { headers: { cookie: "sb-127-auth-token=base64-e30; sb-localhost-auth-token=forged" } });
    assert.match(forged.headers.get("location") ?? "", /\/login/, `${route} with a forged cookie`);
  }
});

test("one owner cannot open another owner's site, report or export", async () => {
  assert.equal((await visit(`/dashboard/reports/${open.id}`, sara)).status, 200);
  for (const route of [`/dashboard/reports/${open.id}`, `/dashboard/sites/${siteId}`, "/dashboard/reports", "/dashboard/export", "/dashboard"]) {
    const text = await (await visit(route, omar)).text();
    assert.doesNotMatch(text, /open-words|visitor@example\.com|Sara(&#x27;|')s kitchen/, route);
  }
});

test("the words of a locked report never reach the browser", async () => {
  for (const route of [`/dashboard/reports/${locked.id}`, "/dashboard/reports", "/dashboard/export", "/dashboard", "/dashboard/tickets"]) {
    for (const headers of [undefined, { rsc: "1" }]) {
      const text = await (await visit(route, sara, { headers })).text();
      assert.doesNotMatch(text, /locked-words|locked-prompt|hidden@example\.com/, route);
    }
  }
});

test("a report with markup in it is shown as text", async () => {
  const html = await (await visit(`/dashboard/reports/${open.id}`, sara)).text();
  assert.ok(html.includes("open-words"));
  assert.ok(!html.includes("<img src=x"));
});

test("login and the email links never lead to another site", async () => {
  for (const next of ["https://evil.example", "//evil.example", "/\\evil.example", "/dashboard/../..//evil.example"]) {
    const to = encodeURIComponent(next);
    for (const answer of [await visit(`/login?next=${to}`, sara), await visit(`/auth/callback?code=wrong&next=${to}`)]) {
      const location = answer.headers.get("location") ?? "";
      assert.ok(location, `no redirect for ${next}`);
      assert.equal(new URL(location, APP).origin, APP, location);
    }
  }
});

test("pages cannot be put inside a frame on another site", async () => {
  for (const [route, owner] of [["/", undefined], ["/login", undefined], ["/dashboard", sara]] as const) {
    const { headers } = await visit(route, owner);
    assert.equal(headers.get("x-frame-options"), "SAMEORIGIN", route);
    assert.equal(headers.get("x-content-type-options"), "nosniff", route);
    assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin", route);
  }
});

test("private pages are never kept by a shared cache", async () => {
  for (const route of ["/dashboard", "/dashboard/export", "/dashboard/notices"]) {
    assert.match((await visit(route, sara)).headers.get("cache-control") ?? "", /private|no-store/, route);
  }
});

test("no server secret is in the files a browser can download", async () => {
  const names = ["SUPABASE_SERVICE_ROLE_KEY", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "CRON_SECRET"];
  let looked = 0;
  for (const folder of [".next/static", "public"]) {
    const full = path.join(ROOT, folder);
    for (const file of await readdir(full, { recursive: true })) {
      if (!/\.(js|css|json|html|map|txt)$/.test(file)) continue;
      const text = await readFile(path.join(full, file), "utf8");
      looked += 1;
      for (const name of names) assert.ok(!text.includes(process.env[name] || name), `${name} is in ${folder}/${file}`);
    }
  }
  assert.ok(looked > 10, "the built files were not found");
});

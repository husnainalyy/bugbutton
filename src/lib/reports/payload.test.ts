import assert from "node:assert/strict";
import { test } from "node:test";
import { payloadSchema } from "./payload";

const base = { key: "bb_pk_x", message: "Save does nothing" };
const read = (change: object = {}) => payloadSchema.parse({ ...base, ...change });

test("a message alone is enough", () => {
  const report = read();
  assert.equal(report.message, "Save does nothing");
  assert.equal(report.kind, "broken");
  assert.equal(report.page, "/");
  assert.deepEqual([report.errors, report.requests, report.clicks], [[], [], []]);
});

test("an empty or endless message is refused with a sentence for the visitor", () => {
  const refuse = (message: string) => payloadSchema.safeParse({ ...base, message }).error?.issues[0]?.message;
  assert.equal(refuse("   "), "Write what went wrong first.");
  assert.equal(refuse("a".repeat(1001)), "Use at most 1000 characters.");
  assert.equal(payloadSchema.safeParse({ ...base, email: "not an email" }).success, false);
});

test("every captured text is cleaned on the server too", () => {
  const secret = "hunter2";
  const report = read({
    message: `password=${secret}`,
    errors: [`password=${secret}`],
    requests: [{ method: "POST", path: `/login?password=${secret}`, status: 401, body: `{"password":"${secret}"}` }],
    clicks: [{ selector: "#save", text: `password=${secret}` }],
    picked: { selector: "#save", text: `password=${secret}` },
    page: `/login?password=${secret}`,
    context: { title: `password=${secret}`, trail: [`/a?password=${secret}`] },
  });
  assert.ok(!JSON.stringify(report).includes(secret));
});

test("the newest items are kept and wrong ones are dropped, not the report", () => {
  const report = read({
    errors: [...Array.from({ length: 30 }, (_, i) => `error ${i}`), 42, null],
    clicks: Array.from({ length: 25 }, (_, i) => ({ selector: `#b${i}` })),
    requests: "nonsense",
    viewport: { width: -5, height: "tall" },
    kind: "hacked",
  });
  assert.equal(report.errors.at(-1), "error 29");
  assert.ok(report.errors.length <= 20);
  assert.deepEqual([report.clicks.length, report.clicks.at(-1)?.selector], [10, "#b24"]);
  assert.deepEqual([report.requests, report.viewport, report.kind], [[], null, "broken"]);
});

test("fields we do not know never get through", () => {
  const report = read({ locked: false, owner_id: "someone", ai_status: "done" });
  for (const field of ["locked", "owner_id", "ai_status"]) assert.ok(!(field in report), field);
});

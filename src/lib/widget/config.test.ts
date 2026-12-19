import assert from "node:assert/strict";
import { test } from "node:test";
import { readWidgetConfig } from "./config";
import { preflight, reply } from "./site";

const normal = readWidgetConfig({});

test("a site without a saved look gets a working button", () => {
  assert.deepEqual([normal.style, normal.side, normal.label, normal.color], ["tab", "right", "Report a bug", "#20e7b7"]);
  for (const odd of [null, undefined, "text", 5, []]) assert.deepEqual(readWidgetConfig(odd), normal);
});

test("one wrong value does not lose the others", () => {
  const look = readWidgetConfig({ label: "Help", color: "red;background:url(https://evil.example)", offset: 999, side: "left" });
  assert.deepEqual([look.label, look.side, look.color, look.offset], ["Help", "left", normal.color, normal.offset]);
});

test("every site may ask, but cookies are never allowed along", async () => {
  const answer = reply(200, { ok: true }, "https://recipebox.example");
  assert.equal(answer.headers.get("access-control-allow-origin"), "https://recipebox.example");
  assert.equal(answer.headers.get("access-control-allow-credentials"), null);
  assert.equal(answer.headers.get("cache-control"), "no-store");
  const before = preflight(new Request("https://app.example", { method: "OPTIONS", headers: { origin: "https://recipebox.example" } }));
  assert.deepEqual([before.status, before.headers.get("access-control-allow-credentials")], [204, null]);
});

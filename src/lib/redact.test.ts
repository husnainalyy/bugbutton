import assert from "node:assert/strict";
import { test } from "node:test";
import { pathOnly, redact } from "./redact";

// Put together here, so that no line of this file looks like a real secret to a scanner.
const JWT = ["eyJhbGciOiJIUzI1NiJ9", "eyJzdWIiOiIxMjM0In0", "c2lnbmF0dXJlLWhlcmU"].join(".");
const STRIPE = ["sk", "test", "abcdefgh12345678"].join("_");

test("secrets and personal details are taken out", () => {
  const cases: [name: string, text: string, secret: string][] = [
    ["JWT", `session ${JWT} ended`, JWT],
    ["bearer token", "Authorization: Bearer abc123def456ghi", "abc123def456ghi"],
    ["Stripe key", `key ${STRIPE} refused`, STRIPE],
    ["password in text", "password=hunter2 was wrong", "hunter2"],
    ["password in JSON", '{"password":"hunter2"}', "hunter2"],
    ["API key", "api_key: zzz999", "zzz999"],
    ["refresh token", "refresh_token=r-123-456", "r-123-456"],
    ["email", "no user ali.khan+test@example.co.uk", "ali.khan"],
    ["card number", "card 4242 4242 4242 4242 declined", "4242 4242"],
    ["card number with dashes", "4242-4242-4242-4242", "4242-4242"],
  ];
  for (const [name, text, secret] of cases) {
    const clean = redact(text);
    assert.ok(!clean.includes(secret), `${name} is still in: ${clean}`);
    assert.ok(clean.includes("[redacted]"), `${name} left no mark`);
  }
});

test("several secrets in one text all go", () => {
  const clean = redact(`a@b.co and c@d.co, ${STRIPE}, ${JWT}`);
  assert.equal(clean.match(/\[redacted\]/g)?.length, 4);
});

test("normal text stays as it is", () => {
  for (const text of [
    "TypeError: Cannot read properties of undefined (reading 'id')",
    "POST /api/recipes 500",
    "I pressed Save 3 times on 18 December 2026",
    "Order 12345678 is missing",
  ]) assert.equal(redact(text), text);
});

test("cleaning twice changes nothing more: the widget and the server both do it", () => {
  const once = redact(`password=hunter2 ${JWT} a@b.co`);
  assert.equal(redact(once), once);
});

test("a path loses its address, query and hash", () => {
  assert.equal(pathOnly("https://shop.example/cart?token=abc#pay"), "/cart");
  assert.equal(pathOnly("/reset?code=123"), "/reset");
  assert.equal(pathOnly("https://shop.example"), "/");
  assert.equal(pathOnly(""), "/");
  assert.equal(pathOnly("/user/ali@example.com"), "/user/[redacted]");
  assert.equal(pathOnly(`/${"a".repeat(900)}`).length, 300);
});

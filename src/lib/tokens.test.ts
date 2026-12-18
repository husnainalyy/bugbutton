import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { readStopToken, stopUrlOf } from "./email/unsubscribe";
import { isSigned, sign } from "./signature";
import { addressToken, readAddressToken } from "./widget/address-token";

/* The signed links in our emails. They work without logging in, so the signature is all there is. */
const USER = "3f2b8c1e-5d4a-4e6f-8a7b-9c0d1e2f3a4b";
const OTHER = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  process.env.SUPABASE_SERVICE_ROLE_KEY = "unit-test-signing-key";
  mock.timers.reset();
});

test("a signature fits one purpose, one text and one key", () => {
  const mark = sign("a", "text");
  assert.ok(isSigned("a", "text", mark));
  assert.ok(!isSigned("b", "text", mark));
  assert.ok(!isSigned("a", "other", mark));
  assert.ok(!isSigned("a", "text", ""));
  process.env.SUPABASE_SERVICE_ROLE_KEY = "another-key";
  assert.ok(!isSigned("a", "text", mark));
});

test("the address link carries the site and the address, and nothing can be changed in it", () => {
  const token = addressToken(USER, "sara@example.com");
  assert.deepEqual(readAddressToken(token), { site: USER, email: "sara@example.com" });

  const [, mark] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ site: OTHER, email: "evil@example.com", until: Date.now() + 1e9 })).toString("base64url");
  for (const bad of [`${forged}.${mark}`, token.slice(0, -2), "", "a.b", null, undefined, 7, "x".repeat(2000)]) {
    assert.equal(readAddressToken(bad), null);
  }
});

test("the address link stops working after a day", () => {
  mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-18T10:00:00Z") });
  const token = addressToken(USER, "sara@example.com");
  mock.timers.setTime(Date.parse("2026-12-19T09:59:00Z"));
  assert.ok(readAddressToken(token));
  mock.timers.setTime(Date.parse("2026-12-19T10:01:00Z"));
  assert.equal(readAddressToken(token), null);
});

test("the unsubscribe link works for its own user only", () => {
  const token = new URL(stopUrlOf(USER)).searchParams.get("token") ?? "";
  assert.equal(readStopToken(token), USER);
  assert.equal(readStopToken(`${OTHER}.${token.split(".")[1]}`), null);
  assert.equal(readStopToken(USER), null);
});

test("a link of one kind is not accepted as the other", () => {
  assert.equal(readStopToken(addressToken(USER, "sara@example.com")), null);
  assert.equal(readAddressToken(new URL(stopUrlOf(USER)).searchParams.get("token")), null);
});

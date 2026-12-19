import assert from "node:assert/strict";
import { test } from "node:test";
import { friendlyAuthError, readAuthQuery, safeNextPath } from "./messages";
import { credentialsSchema, firstIssue } from "./schema";

test("after login people only go to our own pages", () => {
  for (const ok of ["/dashboard", "/dashboard/billing?plan=pro&period=month", "/login/update-password"]) assert.equal(safeNextPath(ok), ok);
  for (const bad of [
    "https://evil.example", "//evil.example", "/\\evil.example", "\\\\evil.example", "javascript:alert(1)",
    "/dashboard/../../evil", "/dashboard?to=https://evil.example", "/pricing", "", null, undefined, ["/dashboard"],
  ]) assert.equal(safeNextPath(bad), "/dashboard", String(bad));
});

test("the login page shows only messages we wrote", () => {
  assert.match(readAuthQuery({ error: "session" }).error ?? "", /expired/);
  assert.equal(readAuthQuery({ error: "<script>alert(1)</script>" }).error, null);
  assert.equal(readAuthQuery({ error: "Call this number", notice: "You won" }).notice, null);
});

test("login details are checked before they are sent", () => {
  const problem = (email: string, password: string) => {
    const { error } = credentialsSchema.safeParse({ email, password });
    return error ? firstIssue(error) : null;
  };
  assert.equal(problem(" sara@example.com ", "long enough"), null);
  assert.equal(problem("", "long enough"), "Enter your email address.");
  assert.equal(problem("sara@", "long enough"), "Enter a valid email address.");
  assert.equal(problem("sara@example.com", "short"), "Use at least 8 characters.");
  assert.equal(problem("sara@example.com", "x".repeat(73)), "Use at most 72 characters.");
});

test("errors of the login service are never shown as they are", () => {
  assert.equal(friendlyAuthError("Invalid login credentials"), "That email and password do not match. Try again.");
  assert.equal(friendlyAuthError("Email rate limit exceeded"), "Too many attempts. Wait a minute and try again.");
  assert.equal(friendlyAuthError("pq: relation auth.users does not exist"), "Something went wrong. Try again.");
});

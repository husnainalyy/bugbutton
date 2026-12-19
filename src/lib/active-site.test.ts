import assert from "node:assert/strict";
import { test } from "node:test";
import { activeSite, isPaused } from "./active-site";

const site = (id: string, change: { chosen_at?: string; first_seen_at?: string } = {}) => ({
  id, chosen_at: null, first_seen_at: null, created_at: `2026-12-0${id}T09:00:00Z`, ...change,
});
const seen = { first_seen_at: "2026-12-10T09:00:00Z" };

test("the site the owner chose last stays on, otherwise the oldest that is connected", () => {
  assert.equal(activeSite([]), null);
  assert.equal(activeSite([site("2"), site("1")])?.id, "1");
  assert.equal(activeSite([site("1"), site("3", seen), site("2", seen)])?.id, "2");
  const chosen = [site("1", seen), site("2", { chosen_at: "2026-12-11T09:00:00Z" }), site("3", { chosen_at: "2026-12-12T09:00:00Z" })];
  assert.equal(activeSite(chosen)?.id, "3");
});

test("only Free pauses sites, and never the only one", () => {
  const sites = [site("1"), site("2"), site("3")];
  assert.deepEqual(sites.map(({ id }) => isPaused("free", sites, id)), [false, true, true]);
  assert.deepEqual(sites.map(({ id }) => isPaused("pro", sites, id)), [false, false, false]);
  assert.equal(isPaused("free", [sites[2]], "3"), false);
});

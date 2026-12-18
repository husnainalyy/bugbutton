import { randomBytes, randomUUID } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/types/database";

/* Shared by the system tests. They write to the database, so they only ever run on a local one. */
const must = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing. Run these tests with: npm run test:system`);
  return value;
};

export const APP = must("NEXT_PUBLIC_APP_URL");
export const DB_URL = must("NEXT_PUBLIC_SUPABASE_URL");
export const SERVICE_KEY = must("SUPABASE_SERVICE_ROLE_KEY");
const ANON_KEY = must("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
for (const url of [APP, DB_URL]) {
  if (!["localhost", "127.0.0.1"].includes(new URL(url).hostname)) throw new Error(`Refusing to test against ${url}`);
}

type Db = SupabaseClient<Database>;
const plain = { auth: { persistSession: false, autoRefreshToken: false } };
/** Skips the access rules, like our server does. */
export const admin: Db = createClient<Database>(DB_URL, SERVICE_KEY, plain);
/** Someone who is not logged in. */
export const stranger: Db = createClient<Database>(DB_URL, ANON_KEY, plain);

type Answer = { data: unknown; error: { message: string } | null };
/** The data, or a clear failure. */
export function ok<A extends Answer>({ data, error }: A): NonNullable<Extract<A, { error: null }>["data"]> {
  if (error) throw new Error(error.message);
  return data as NonNullable<Extract<A, { error: null }>["data"]>;
}

export type Owner = { id: string; email: string; password: string; db: Db; cookie: string };

/** A new account that is logged in, with the same cookies the app sets. */
export async function newOwner(plan: "free" | "pro" = "free"): Promise<Owner> {
  const email = `owner-${randomUUID()}@example.com`;
  const password = randomBytes(12).toString("hex");
  const { user } = ok(await admin.auth.admin.createUser({ email, password, email_confirm: true }));
  if (!user) throw new Error("No user was made");
  if (plan === "pro") ok(await admin.from("subscriptions").update({ plan }).eq("user_id", user.id).select());

  const jar = new Map<string, string>();
  const login = createServerClient<Database>(DB_URL, ANON_KEY, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (all) => all.forEach(({ name, value }) => jar.set(name, value)),
    },
  });
  // Supabase allows 30 logins in 5 minutes. A second run right after the first has to wait for its turn.
  let answer = await login.auth.signInWithPassword({ email, password });
  while (answer.error?.status === 429) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    answer = await login.auth.signInWithPassword({ email, password });
  }
  const { session } = ok(answer);
  const db = createClient<Database>(DB_URL, ANON_KEY, { ...plain, global: { headers: { Authorization: `Bearer ${session?.access_token}` } } });
  return { id: user.id, email, password, db, cookie: [...jar].map(([name, value]) => `${name}=${value}`).join("; ") };
}

export const ORIGIN = "https://recipebox.example";

export async function newSite(owner: Owner, name = "Recipe box") {
  return ok(await owner.db.from("sites").insert({ name, url: ORIGIN, allowed_origins: [ORIGIN] }).select().single());
}

type ReportRow = Database["public"]["Tables"]["reports"]["Insert"];

/** Puts a report straight into the database. */
export async function newReport(owner: Owner, siteId: string, change: Partial<ReportRow> = {}) {
  return ok(await admin.from("reports").insert({ site_id: siteId, owner_id: owner.id, message: "Save does nothing", page_path: "/new", ...change }).select().single());
}

export const readReport = async (id: string) => ok(await admin.from("reports").select("*").eq("id", id).single());

/** Asks the app for a page as this owner, or as nobody. Redirects are not followed. */
export const visit = (path: string, owner?: Owner, init: RequestInit = {}) =>
  fetch(`${APP}${path}`, { redirect: "manual", ...init, headers: { ...(owner ? { cookie: owner.cookie } : {}), ...init.headers } });

let visitors = 0;
/** Sends a report the way the widget does. Each call is a new visitor, unless `from` says who it is. */
export function send(key: string, payload: Record<string, Json> = {}, { origin = ORIGIN, from, files = {} }: { origin?: string | null; from?: string; files?: Record<string, Blob> } = {}) {
  visitors += 1;
  const form = new FormData();
  form.set("payload", JSON.stringify({ key, message: "Save does nothing", ...payload }));
  for (const [name, file] of Object.entries(files)) form.set(name, file, "picture.jpg");
  const address = from ?? `${randomBytes(2).readUInt16BE()}.${visitors}`;
  return fetch(`${APP}/api/v1/reports`, { method: "POST", body: form, headers: { "x-forwarded-for": address, ...(origin ? { origin } : {}) } });
}

/** Asks again until there is an answer. Work like the fix prompt is done after the visitor was answered. */
export async function until<T>(what: string, ask: () => Promise<T | null | undefined | false>, seconds = 20): Promise<T> {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; ) {
    const found = await ask();
    if (found) return found;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Waited ${seconds} seconds for: ${what}`);
}

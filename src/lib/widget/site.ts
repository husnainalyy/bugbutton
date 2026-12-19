import { createHash } from "node:crypto";
import { isPaused } from "@/lib/active-site";
import { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;

const KEY = /^bb_pk_[0-9a-f]{32}$/;
const COLUMNS = "id, owner_id, name, url, allowed_origins, last_rejected_origin, first_seen_at, last_seen_at, widget, notify_email";

export async function findSite(admin: Admin, key: string | null) {
  if (!key || !KEY.test(key)) return null;
  const { data, error } = await admin.from("sites").select(COLUMNS).eq("public_key", key).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export type WidgetSite = NonNullable<Awaited<ReturnType<typeof findSite>>>;

const isLocal = (origin: string) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);

/**
 * A browser always sends the real address, so this stops other sites from using the key.
 * It does not stop a script outside a browser. The limits do.
 */
export async function checkOrigin(admin: Admin, site: WidgetSite, origin: string | null): Promise<boolean> {
  if (!origin) return false;
  if (site.allowed_origins.includes(origin) || isLocal(origin)) return true;
  if (/^https?:\/\/[^\s/]{1,200}$/.test(origin) && origin !== site.last_rejected_origin) {
    await admin.from("sites").update({ last_rejected_origin: origin }).eq("id", site.id);
  }
  return false;
}

/** The widget runs on other people's addresses. Nothing here is private, and no cookies are used. */
export function reply(status: number, body: object, origin: string | null): Response {
  return Response.json(body, {
    status,
    headers: { "Access-Control-Allow-Origin": origin ?? "*", Vary: "Origin", "Cache-Control": "no-store" },
  });
}

export function preflight(request: Request): Response {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": request.headers.get("origin") ?? "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Private-Network": "true", // lets a published site reach this app on localhost while testing
      "Access-Control-Max-Age": "600",
      Vary: "Origin",
    },
  });
}

/** Who sent it, without keeping their address. */
export function visitorOf(request: Request): string {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return createHash("sha256").update(address).digest("hex").slice(0, 24);
}

/** Counts one try. When the counter itself fails, the visitor is let through, unless the caller says otherwise. */
export async function withinLimit(admin: Admin, key: string, max: number, seconds: number, whenBroken = true): Promise<boolean> {
  const { data, error } = await admin.rpc("hit_limit", { limit_key: key, max_count: max, window_seconds: seconds });
  if (error) console.error("rate limit", error.message);
  return error ? whenBroken : data;
}

/** The owner's plan, and if this site is paused because the plan covers fewer sites than they have. */
export async function standingOf(admin: Admin, site: WidgetSite): Promise<{ plan: "free" | "pro"; paused: boolean }> {
  const [plan, sites] = await Promise.all([
    planOf(admin, site.owner_id),
    admin.from("sites").select("id, chosen_at, first_seen_at, created_at").eq("owner_id", site.owner_id),
  ]);
  if (sites.error) throw new Error(sites.error.message);
  return { plan, paused: isPaused(plan, sites.data, site.id) };
}

export async function planOf(admin: Admin, ownerId: string): Promise<"free" | "pro"> {
  const { data, error } = await admin.from("subscriptions").select("plan").eq("user_id", ownerId).maybeSingle();
  if (error) throw new Error(error.message);
  return data?.plan ?? "free";
}

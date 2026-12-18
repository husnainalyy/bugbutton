import { requireClaims } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/** When the last thing happened that the bell should show. Small, because every open dashboard asks for it. */
export async function GET() {
  await requireClaims();
  const supabase = await createClient();
  const newestFirst = { ascending: false, nullsFirst: false };
  const [open, locked, connected] = await Promise.all([
    supabase.from("reports").select("created_at").order("created_at", newestFirst).limit(1),
    supabase.rpc("locked_reports", undefined, { get: true }).select("created_at").order("created_at", newestFirst).limit(1),
    supabase.from("sites").select("first_seen_at").order("first_seen_at", newestFirst).limit(1),
  ]);
  const times = [open.data?.[0]?.created_at, locked.data?.[0]?.created_at, connected.data?.[0]?.first_seen_at];
  const latest = Math.max(0, ...times.map((time) => (time ? Date.parse(time) : 0)));
  return Response.json({ latest }, { headers: { "Cache-Control": "private, no-store" } });
}

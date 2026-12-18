import { initialsOf } from "@/lib/account/initials";
import { readPreferences } from "@/lib/account/preferences";
import { readSupabasePublicEnv } from "@/lib/env";
import type { PlanId } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";

/** Who is looking at the landing page. `plan` is null when it could not be read in time. */
export type Viewer = { initials: string; plan: PlanId | null };

const PLAN_MS = 2_000; // the landing page never waits longer than this for the plan

/** The signed-in person, or null for a visitor. */
export async function getViewer(): Promise<Viewer | null> {
  if (!readSupabasePublicEnv()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;

  const { sub, email, user_metadata } = data.claims;
  const subscription = await supabase
    .from("subscriptions")
    .select("plan")
    .eq("user_id", sub)
    .abortSignal(AbortSignal.timeout(PLAN_MS))
    .maybeSingle();

  return {
    initials: initialsOf(readPreferences(user_metadata).name, typeof email === "string" ? email : ""),
    plan: subscription.error ? null : (subscription.data?.plan ?? "free"),
  };
}

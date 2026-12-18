import { redirect } from "next/navigation";
import { cache } from "react";
import { readSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export async function redirectIfSignedIn(nextPath = "/dashboard") {
  if (!readSupabasePublicEnv()) return;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect(nextPath);
}

/** The signed-in user, or a redirect to the login page. Checked once per request. */
export const requireClaims = cache(async () => {
  if (!readSupabasePublicEnv()) redirect("/login?error=config");

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  return data.claims;
});

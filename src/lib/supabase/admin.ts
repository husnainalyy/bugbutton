import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { readSupabasePublicEnv } from "@/lib/env";
import { fetchWithLimit } from "@/lib/supabase/fetch";
import type { Database } from "@/types/database";

/** Server only. Skips row level security, so every query must name the owner. */
export function createAdminClient() {
  const env = readSupabasePublicEnv();
  const key = z.string().min(1).safeParse(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!env || !key.success) throw new Error("Supabase service key is not configured");
  return createClient<Database>(env.url, key.data, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchWithLimit },
  });
}

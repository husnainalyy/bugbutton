import { createBrowserClient } from "@supabase/ssr";
import { readSupabasePublicEnv } from "@/lib/env";

export function createClient() {
  const env = readSupabasePublicEnv();
  if (!env) return null;

  return createBrowserClient(env.url, env.key);
}

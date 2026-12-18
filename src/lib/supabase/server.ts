import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { readSupabasePublicEnv } from "@/lib/env";
import { fetchWithLimit } from "@/lib/supabase/fetch";
import type { Database } from "@/types/database";

export async function createClient() {
  const env = readSupabasePublicEnv();
  if (!env) {
    throw new Error("Supabase env is not configured");
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(env.url, env.key, {
    global: { fetch: fetchWithLimit },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot write cookies. The proxy refreshes the session.
        }
      },
    },
  });
}

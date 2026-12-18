import { z } from "zod";

/**
 * Public Supabase values only. Server secrets (service role, Stripe, OpenAI)
 * must not be added here: client components import this module.
 */
const publicSchema = z
  .object({
    NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  })
  .refine(
    (value) =>
      Boolean(value.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || value.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    { error: "Missing Supabase publishable key" },
  );

export type SupabasePublicEnv = {
  url: string;
  key: string;
};

export function readSupabasePublicEnv(): SupabasePublicEnv | null {
  const parsed = publicSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  if (!parsed.success) return null;

  const key =
    parsed.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? parsed.data.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!key) return null;

  return {
    url: parsed.data.NEXT_PUBLIC_SUPABASE_URL,
    key,
  };
}

/** Where this app is served. The install line points at the widget on this address. */
export function readAppUrl(): string {
  const parsed = z.string().url().safeParse(process.env.NEXT_PUBLIC_APP_URL);
  return parsed.success ? new URL(parsed.data).origin : "http://localhost:3000";
}

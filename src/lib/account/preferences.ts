import { z } from "zod";

/** Kept in the user's own Supabase metadata. Nothing here may decide a plan or a permission: owners can edit it. */
export const preferencesSchema = z.object({
  name: z.string().max(60).catch("").default(""),
  email_new_reports: z.boolean().catch(true).default(true),
  email_limit: z.boolean().catch(true).default(true),
  email_tips: z.boolean().catch(true).default(true),
  notices_read_at: z.string().nullable().catch(null).default(null),
  test_email_at: z.string().nullable().catch(null).default(null),
});

export type Preferences = z.infer<typeof preferencesSchema>;

export function readPreferences(metadata: unknown): Preferences {
  return preferencesSchema.catch(preferencesSchema.parse({})).parse(metadata ?? {});
}

export type SettingsState = { error: string | null; saved: number };
export const emptySettings: SettingsState = { error: null, saved: 0 };

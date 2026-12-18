"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { readPreferences, type Preferences, type SettingsState } from "@/lib/account/preferences";
import { friendlyAuthError } from "@/lib/auth/messages";
import { firstIssue, passwordSchema } from "@/lib/auth/schema";
import { requireClaims } from "@/lib/auth/session";
import { sendEmail } from "@/lib/email/send";
import { testEmail } from "@/lib/email/templates";
import { readAppUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const TEST_EMAIL_WAIT_MS = 60_000;
const nameSchema = z.object({ name: z.string().trim().max(60, "Use at most 60 characters.") });

const fail = (error: string): SettingsState => ({ error, saved: 0 });
const saved = (): SettingsState => ({ error: null, saved: Date.now() });

async function savePreferences(data: Partial<Preferences>): Promise<SettingsState> {
  await requireClaims();
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ data });
  if (error) return fail("Could not save. Try again.");
  revalidatePath("/dashboard", "layout");
  return saved();
}

export async function saveProfile(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const parsed = nameSchema.safeParse({ name: formData.get("name") });
  return parsed.success ? savePreferences(parsed.data) : fail(firstIssue(parsed.error));
}

const choicesSchema = z.object({ email_new_reports: z.boolean(), email_limit: z.boolean(), email_tips: z.boolean() }).partial();

/** Only what was switched. An open page must not turn tips on again after someone stopped them from an email. */
export async function saveEmailChoices(changed: z.infer<typeof choicesSchema>) {
  const parsed = choicesSchema.safeParse(changed);
  return parsed.success ? savePreferences(parsed.data) : fail("Could not save. Try again.");
}

/** `until` is the newest notice on screen, so one that arrives in between stays unread. */
export async function markNoticesRead(until: string) {
  const parsed = z.iso.datetime({ offset: true }).safeParse(until);
  return parsed.success ? savePreferences({ notices_read_at: parsed.data }) : fail("Could not save. Try again.");
}

export async function changePassword(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  await requireClaims();
  const parsed = passwordSchema.safeParse({ password: formData.get("password") });
  if (!parsed.success) return fail(firstIssue(parsed.error));

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) return fail("Log in again, then change your password.");

  // Someone who finds an open laptop should not be able to take the account.
  if (data.user.app_metadata.providers?.includes("email")) {
    const current = formData.get("current");
    const { error } = await supabase.auth.signInWithPassword({
      email: data.user.email,
      password: typeof current === "string" ? current : "",
    });
    if (error) return fail("Your current password is not right.");
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  return error ? fail(friendlyAuthError(error.message)) : saved();
}

/** Only ever goes to the signed-in owner's own address. */
export async function sendTestEmail(): Promise<SettingsState> {
  await requireClaims();
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) return fail("Log in again, then try once more.");

  const last = Date.parse(readPreferences(data.user.user_metadata).test_email_at ?? "");
  if (Date.now() - last < TEST_EMAIL_WAIT_MS) return fail("Wait a minute before you send another one.");

  await supabase.auth.updateUser({ data: { test_email_at: new Date().toISOString() } });
  const sent = await sendEmail({ to: data.user.email, ...testEmail(readAppUrl()) });
  return sent ? saved() : fail("The email could not be sent. Try again in a minute.");
}

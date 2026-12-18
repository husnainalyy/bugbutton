"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import {
  CONFIG_ERROR,
  friendlyAuthError,
  safeNextPath,
  type AuthFormState,
} from "@/lib/auth/messages";
import {
  credentialsSchema,
  emailSchema,
  firstIssue,
  passwordSchema,
} from "@/lib/auth/schema";
import { sendWelcome } from "@/lib/email/account-emails";
import { readSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

function readField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

async function requestOrigin() {
  const headerList = await headers();
  const origin = headerList.get("origin");
  if (origin) return origin;

  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const proto = headerList.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

function finish(path: string): never {
  revalidatePath("/", "layout");
  redirect(path);
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = credentialsSchema.safeParse({
    email: readField(formData, "email"),
    password: readField(formData, "password"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error), notice: null };
  if (!readSupabasePublicEnv()) return { error: CONFIG_ERROR, notice: null };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: friendlyAuthError(error.message), notice: null };

  finish(safeNextPath(readField(formData, "next")));
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = credentialsSchema.safeParse({
    email: readField(formData, "email"),
    password: readField(formData, "password"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error), notice: null };
  if (!readSupabasePublicEnv()) return { error: CONFIG_ERROR, notice: null };

  const next = safeNextPath(readField(formData, "next"));
  const origin = await requestOrigin();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) return { error: friendlyAuthError(error.message), notice: null };

  // Supabase returns a user with no identities when the email is already registered
  // and confirmation is on. That avoids leaking the account through an error code.
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return {
      error: "An account with that email already exists. Sign in instead.",
      notice: null,
    };
  }

  const { user, session } = data;
  if (user && session) after(() => sendWelcome(user.id)); // with email confirmation on, the callback does this
  if (!session) finish(`/login?notice=confirm&next=${encodeURIComponent(next)}`);

  finish(next);
}

export async function requestPasswordReset(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse({ email: readField(formData, "email") });
  if (!parsed.success) return { error: firstIssue(parsed.error), notice: null };
  if (!readSupabasePublicEnv()) return { error: CONFIG_ERROR, notice: null };

  const origin = await requestOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/login/update-password`,
  });

  if (error) {
    const friendly = friendlyAuthError(error.message);
    if (friendly.startsWith("Too many") || friendly.startsWith("Enter a valid")) {
      return { error: friendly, notice: null };
    }
  }

  return {
    error: null,
    notice: "If an account exists for that email, a reset link is on the way.",
  };
}

export async function updatePassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = passwordSchema.safeParse({ password: readField(formData, "password") });
  if (!parsed.success) return { error: firstIssue(parsed.error), notice: null };
  if (!readSupabasePublicEnv()) return { error: CONFIG_ERROR, notice: null };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) {
    return { error: "That link expired. Request a new password link.", notice: null };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: friendlyAuthError(error.message), notice: null };

  finish("/dashboard");
}

export async function signOut() {
  if (readSupabasePublicEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  finish("/");
}

import { after, NextResponse } from "next/server";
import { safeNextPath } from "@/lib/auth/messages";
import { sendWelcome } from "@/lib/email/account-emails";
import { readSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next") ?? "/dashboard");

  if (!readSupabasePublicEnv()) {
    return NextResponse.redirect(new URL("/login?error=config", url.origin));
  }

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      after(() => sendWelcome(data.user.id)); // only a new account gets it
      return NextResponse.redirect(new URL(next, url.origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=callback", url.origin));
}

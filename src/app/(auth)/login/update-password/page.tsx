import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProSignInAnimation } from "@/components/ui/pro-sign-in-animation";
import { readAuthQuery } from "@/lib/auth/messages";
import { readSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "New password · BugButton",
};

type Search = Record<string, string | string[] | undefined>;

export default async function UpdatePasswordPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  if (!readSupabasePublicEnv()) redirect("/login?error=config");

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login/forgot?error=session");

  const { error, notice } = readAuthQuery(await searchParams);
  return <ProSignInAnimation mode="update-password" error={error} notice={notice} />;
}

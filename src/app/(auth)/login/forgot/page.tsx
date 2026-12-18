import type { Metadata } from "next";
import { ProSignInAnimation } from "@/components/ui/pro-sign-in-animation";
import { readAuthQuery } from "@/lib/auth/messages";

export const metadata: Metadata = {
  title: "Reset password · BugButton",
};

type Search = Record<string, string | string[] | undefined>;

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const { error, notice } = readAuthQuery(await searchParams);
  return <ProSignInAnimation mode="forgot" error={error} notice={notice} />;
}

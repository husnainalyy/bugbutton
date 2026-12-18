import type { Metadata } from "next";
import { ProSignInAnimation } from "@/components/ui/pro-sign-in-animation";
import { readAuthQuery } from "@/lib/auth/messages";
import { redirectIfSignedIn } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Start free · BugButton",
};

type Search = Record<string, string | string[] | undefined>;

export default async function SignupPage({ searchParams }: { searchParams: Promise<Search> }) {
  await redirectIfSignedIn();
  const { error, notice } = readAuthQuery(await searchParams);

  return <ProSignInAnimation mode="signup" error={error} notice={notice} />;
}

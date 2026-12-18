import type { Metadata } from "next";
import { ProSignInAnimation } from "@/components/ui/pro-sign-in-animation";
import { readAuthQuery } from "@/lib/auth/messages";
import { redirectIfSignedIn } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Start free · BugButton",
};

type Search = Record<string, string | string[] | undefined>;

export default async function SignupPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { error, notice, nextPath } = readAuthQuery(await searchParams);
  await redirectIfSignedIn(nextPath);

  return <ProSignInAnimation mode="signup" error={error} notice={notice} nextPath={nextPath} />;
}

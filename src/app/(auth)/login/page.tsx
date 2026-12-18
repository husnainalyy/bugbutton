import type { Metadata } from "next";
import { ProSignInAnimation } from "@/components/ui/pro-sign-in-animation";
import { readAuthQuery } from "@/lib/auth/messages";
import { redirectIfSignedIn } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Sign in · BugButton",
};

type Search = Record<string, string | string[] | undefined>;

export default async function LoginPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { error, notice, nextPath } = readAuthQuery(await searchParams);
  await redirectIfSignedIn(nextPath);

  return <ProSignInAnimation mode="login" error={error} notice={notice} nextPath={nextPath} />;
}

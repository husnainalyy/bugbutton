import type { Metadata } from "next";
import { getAccount } from "@/lib/dashboard/data";
import { SettingsView } from "../_components/settings-view";
import { PageTitle } from "../_components/ui";

export const metadata: Metadata = { title: "Settings · BugButton" };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function SettingsPage({ searchParams }: { searchParams: Search }) {
  const { tab } = await searchParams; // emails link to their own settings
  const { email, preferences, hasPassword } = await getAccount();
  return (
    <>
      <PageTitle>Settings</PageTitle>
      <SettingsView
        email={email}
        name={preferences.name}
        hasPassword={hasPassword}
        choices={{ email_new_reports: preferences.email_new_reports, email_limit: preferences.email_limit, email_tips: preferences.email_tips }}
        startAt={tab === "emails" ? "emails" : "profile"}
      />
    </>
  );
}

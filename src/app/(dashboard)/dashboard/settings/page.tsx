import type { Metadata } from "next";
import { getAccount } from "@/lib/dashboard/data";
import { SettingsView } from "../_components/settings-view";
import { PageTitle } from "../_components/ui";

export const metadata: Metadata = { title: "Settings · BugButton" };

export default async function SettingsPage() {
  const { email, preferences, hasPassword } = await getAccount();
  return (
    <>
      <PageTitle>Settings</PageTitle>
      <SettingsView
        email={email}
        name={preferences.name}
        hasPassword={hasPassword}
        choices={{ email_new_reports: preferences.email_new_reports, email_limit: preferences.email_limit }}
      />
    </>
  );
}

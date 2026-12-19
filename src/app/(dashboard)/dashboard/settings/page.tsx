import type { Metadata } from "next";
import { initialsOf } from "@/lib/account/initials";
import { getAccount } from "@/lib/dashboard/data";
import { AccountCard, Appearance, Emails, Password, Profile } from "../_components/settings-view";
import { PageTitle } from "../_components/ui";

export const metadata: Metadata = { title: "Settings · BugButton" };

export default async function SettingsPage() {
  const { email, preferences, hasPassword, logins, planLabel, sites, usedThisMonth, limits } = await getAccount();
  const { name, email_new_reports, email_limit } = preferences;
  const used = Math.min(usedThisMonth, limits.reportsPerMonth);
  const facts = [
    { label: "Plan", value: planLabel },
    { label: "Reports this month", value: `${used} of ${limits.reportsPerMonth}`, share: used / limits.reportsPerMonth },
    { label: "Sites", value: String(sites.length) },
    { label: "You log in with", value: logins },
  ];

  return (
    <>
      <PageTitle>Settings</PageTitle>
      <div className="grid gap-4 max-sm:gap-2.5 lg:grid-cols-[minmax(300px,4fr)_minmax(0,8fr)]">
        <div className="flex min-w-0 flex-col gap-4 max-sm:gap-2.5">
          <AccountCard initials={initialsOf(name, email)} name={name} email={email} facts={facts} />
          <Appearance />
        </div>
        <div className="flex min-w-0 flex-col gap-4 max-sm:gap-2.5">
          <Profile email={email} name={name} />
          <Emails email={email} choices={{ email_new_reports, email_limit }} />
          <Password hasPassword={hasPassword} />
        </div>
      </div>
    </>
  );
}

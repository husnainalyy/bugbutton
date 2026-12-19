import { cookies } from "next/headers";
import Link from "next/link";
import { Logo } from "@/components/landing/header/Logo";
import { initialsOf } from "@/lib/account/initials";
import { getAccount } from "@/lib/dashboard/data";
import { noticesOf } from "@/lib/dashboard/notices";
import { AccountMenu } from "./dashboard/_components/account-menu";
import { Dock, TopTabs } from "./dashboard/_components/nav";
import { Shell } from "./dashboard/_components/shell";
import "./dashboard.css";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [account, store] = await Promise.all([getAccount(), cookies()]);
  const { email, planLabel, newCount, preferences } = account;

  return (
    <Shell initialTheme={store.get("bb-theme")?.value === "dark" ? "dark" : "light"} zone={store.get("bb-tz")?.value ?? null}>
      <Dock newCount={newCount} notices={noticesOf(account)} />
      <div className="mx-auto w-full max-w-[1600px]">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-5 px-4 pt-4 pb-4 sm:px-6 lg:grid-cols-[1fr_auto_1fr] lg:pt-[22px] lg:pr-7 lg:pb-6 lg:pl-[104px]">
          <Link href="/dashboard" aria-label="BugButton, dashboard" className="justify-self-start">
            <span className="app-logo-light">
              <Logo className="h-8 w-auto" />
            </span>
            <span className="app-logo-dark">
              <Logo className="h-8 w-auto" tone="onDark" />
            </span>
          </Link>
          <TopTabs newCount={newCount} />
          <div className="flex min-w-0 items-center gap-2.5 justify-self-end">
            <Link
              href="/dashboard/billing"
              className="rounded-full bg-[var(--glass)] px-3 py-1.5 text-center text-[12.5px] leading-[16px] font-semibold shadow-[inset_0_0_0_1px_var(--rim)] hover:bg-[var(--glass-3)]"
            >
              {planLabel}
            </Link>
            <AccountMenu initials={initialsOf(preferences.name, email)} name={preferences.name} email={email} plan={planLabel} />
          </div>
        </header>
        <main className="px-4 pb-[120px] sm:px-6 lg:pr-7 lg:pb-12 lg:pl-[104px]">{children}</main>
      </div>
    </Shell>
  );
}

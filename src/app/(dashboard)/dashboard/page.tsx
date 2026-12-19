import type { Metadata } from "next";
import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { getAccount, getStats, type Site } from "@/lib/dashboard/data";
import { scriptTag, tellYourBuilder } from "@/lib/dashboard/install";
import { AutoRefresh, CopyButton } from "./_components/client";
import { MonthChart } from "./_components/month-chart";
import { Overview } from "./_components/overview";
import { ReportsTable } from "./_components/reports-table";
import { Devices, Heatmap } from "./_components/time-charts";
import { EmptyState, PageTitle, Pane, SiteStatus } from "./_components/ui";
import { UsagePane } from "./_components/usage-pane";

export const metadata: Metadata = { title: "Dashboard · BugButton" };

/** Before the first site the numbers are made up, and this is where the page says so. */
function ConnectedPill({ sites, example }: { sites: Site[]; example: boolean }) {
  const connected = sites.filter((site) => site.last_seen_at && !site.paused).length;
  const paused = sites.filter((site) => site.paused).length;
  return (
    <Link
      href="/dashboard/sites"
      className="inline-flex h-9 items-center gap-2.5 rounded-full bg-[var(--glass-2)] pr-4 pl-3.5 text-[13.5px] font-semibold shadow-[inset_0_0_0_1px_var(--line)]"
    >
      <span aria-hidden="true" className={`relative size-2 rounded-full ${connected ? "app-ping bg-accent-muted text-accent-muted" : "bg-[var(--c2)]"}`} />
      {example ? "Sample numbers, no site yet" : connected === 0 ? "No site connected" : connected === 1 ? "1 site connected" : `${connected} sites connected`}
      {paused > 0 ? `, ${paused} paused` : null}
    </Link>
  );
}

function ConnectSite({ site }: { site: Site }) {
  return (
    <Pane className="mb-5 p-6">
      <AutoRefresh seconds={5} />
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">Connect {site.name}</h2>
          <p className="app-quiet mt-1 mb-2">Paste the message into Lovable, Cursor, Bolt or v0. Then open your site once.</p>
          <SiteStatus site={site} />
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={tellYourBuilder(site.public_key)} label="Copy the message" className="app-btn app-btn-ink" />
          <CopyButton text={scriptTag(site.public_key)} label="Copy only the line" />
          <Link href={`/dashboard/sites/${site.id}`} className="app-btn">
            Details
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Pane>
  );
}

export default async function DashboardPage() {
  const account = await getAccount();
  const { sites, reports, newCount } = account;
  const example = sites.length === 0 && reports.length === 0;
  const stats = await getStats({ example });
  const waiting = sites.some((site) => site.last_seen_at && !site.paused) ? undefined : sites.find((site) => !site.paused);

  return (
    <>
      <PageTitle
        beside={
          <Link href="/dashboard/sites" className="app-btn app-btn-mint">
            <Plus size={16} aria-hidden="true" />
            Add site
          </Link>
        }
        action={<ConnectedPill sites={sites} example={example} />}
      >
        Dashboard
      </PageTitle>
      {waiting ? <ConnectSite site={waiting} /> : null}

      <Overview stats={stats} today={stats.today} openCount={newCount} example={example} />

      <div className="mt-4 grid gap-4 max-sm:mt-2.5 max-sm:gap-2.5 xl:grid-cols-12">
        <UsagePane account={account} className="xl:col-span-4" />
        <Pane i={5} className="xl:col-span-8">
          <MonthChart years={stats.years} month={stats.month} />
        </Pane>
        <Pane i={6} className="xl:col-span-7">
          <Heatmap heat={stats.heat} />
        </Pane>
        <Pane i={7} className="xl:col-span-5">
          <Devices devices={stats.devices} />
        </Pane>
        {example ? null : (
          <Pane
            i={8}
            title="Latest reports"
            className="overflow-hidden px-0 pb-0 max-sm:px-0 max-sm:pb-0 xl:col-span-12 [&>header]:px-5 max-sm:[&>header]:px-4"
            action={
              <Link href="/dashboard/reports" className="app-link text-[13px]">
                See all
              </Link>
            }
          >
            {reports.length > 0 ? (
              <ReportsTable reports={reports.slice(0, 6)} />
            ) : (
              <EmptyState title="No reports yet">
                {waiting
                  ? "They show up here after you connect your site and a visitor presses Report a bug."
                  : "Your site is connected. Open it, press Report a bug and send yourself one."}
              </EmptyState>
            )}
          </Pane>
        )}
      </div>
    </>
  );
}

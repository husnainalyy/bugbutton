import type { Metadata } from "next";
import { Download } from "lucide-react";
import type { CSSProperties } from "react";
import { getAccount, REPORTS_SHOWN } from "@/lib/dashboard/data";
import { ReportsView, type Filter } from "../_components/reports-view";
import { PageTitle } from "../_components/ui";

export const metadata: Metadata = { title: "Reports · BugButton" };

const FILTERS: Filter[] = ["all", "new", "copied", "resolved", "locked"];

type Search = Record<string, string | string[] | undefined>;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [account, search] = await Promise.all([getAccount(), searchParams]);
  const { sites, reports, limits, newCount, usedThisMonth } = account;
  const count = (status: string) => reports.filter((report) => !report.locked && report.status === status).length;
  const locked = reports.filter((report) => report.locked).length;
  const filter = FILTERS.find((id) => id === search.status) ?? "all";
  const site = sites.find((item) => item.id === search.site)?.id ?? null;

  const figures = [
    { label: "New", value: newCount, note: "Waiting for you" },
    { label: "Prompt copied", value: count("copied"), note: "A fix is under way" },
    { label: "Resolved", value: count("resolved"), note: "Marked as fixed" },
    { label: "This month", value: usedThisMonth, note: locked > 0 ? `${locked} locked` : `${limits.reportsPerMonth} included` },
  ];

  return (
    <>
      <PageTitle
        action={
          reports.length > 0 ? (
            <a href="/dashboard/export" download className="app-btn">
              <Download size={16} aria-hidden="true" />
              Export
            </a>
          ) : null
        }
      >
        Reports
      </PageTitle>
      <section aria-label="Report figures" className="mb-5 grid grid-cols-2 gap-4 max-sm:gap-2.5 xl:grid-cols-4">
        {figures.map((figure, i) => (
          <div
            key={figure.label}
            className={`app-land grid gap-2 px-5 py-[18px] max-sm:p-4 ${i === 0 ? "app-tile app-tone-ink" : "app-pane"}`}
            style={{ "--i": i } as CSSProperties}
          >
            <p className="app-quiet text-[13px] font-semibold">{figure.label}</p>
            <p className="text-[30px] leading-none font-semibold tracking-[-0.03em]">{figure.value}</p>
            <p className="app-faint truncate text-[12.5px]">{figure.note}</p>
          </div>
        ))}
      </section>
      <ReportsView
        key={`${filter}-${site}`}
        reports={reports}
        sites={sites.map(({ id, name }) => ({ id, name }))}
        startFilter={filter}
        startSite={site}
      />
      {reports.length >= REPORTS_SHOWN ? <p className="app-quiet mt-3">Showing the latest {REPORTS_SHOWN} reports.</p> : null}
    </>
  );
}

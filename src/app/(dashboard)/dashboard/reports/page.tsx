import type { Metadata } from "next";
import { Download } from "lucide-react";
import { getAccount, REPORTS_SHOWN } from "@/lib/dashboard/data";
import { ReportsView, type Filter } from "../_components/reports-view";
import { FigureTiles, PageTitle } from "../_components/ui";

export const metadata: Metadata = { title: "Reports · BugButton" };

const FILTERS: Filter[] = ["all", "new", "copied", "in_progress", "resolved", "closed", "locked"];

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
    { label: "Under way", value: count("copied") + count("in_progress"), note: "Prompt copied or in progress" },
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
      <FigureTiles label="Report figures" figures={figures} />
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

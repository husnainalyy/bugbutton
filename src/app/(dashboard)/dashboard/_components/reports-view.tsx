"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { ReportItem, ReportStatus } from "@/lib/dashboard/data";
import { ReportsTable } from "./reports-table";
import { Segmented } from "./segmented";
import { EmptyState, Pane } from "./ui";

export type Filter = "all" | ReportStatus | "locked";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "new", label: "New" },
  { id: "copied", label: "Prompt copied" },
  { id: "in_progress", label: "In progress" },
  { id: "resolved", label: "Resolved" },
  { id: "closed", label: "Closed" },
  { id: "locked", label: "Locked" },
];

const statusOf = (report: ReportItem) => (report.locked ? "locked" : report.status);

type Props = { reports: ReportItem[]; sites: { id: string; name: string }[]; startFilter: Filter; startSite: string | null };

export function ReportsView({ reports, sites, startFilter, startSite }: Props) {
  const [filter, setFilter] = useState(startFilter);
  const [site, setSite] = useState(startSite);
  const [query, setQuery] = useState("");

  const words = query.trim().toLowerCase();
  const found = reports.filter((report) => {
    if (site && report.siteId !== site) return false;
    if (!words) return true;
    const text = `${report.locked ? "" : `#${report.ticket} ${report.message} ${report.from ?? ""}`} ${report.page} ${report.siteName}`;
    return text.toLowerCase().includes(words);
  });
  const shown = filter === "all" ? found : found.filter((report) => statusOf(report) === filter);
  // Ticket steps only show up for owners who use them.
  const used = FILTERS.filter(
    ({ id }) => (id !== "in_progress" && id !== "closed") || id === filter || reports.some((report) => statusOf(report) === id),
  );
  const items = used.map((item) => ({
    ...item,
    count: item.id === "all" ? found.length : found.filter((report) => statusOf(report) === item.id).length,
  }));

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="app-scrollless -m-1 max-w-full overflow-x-auto p-1">
          <Segmented label="Status" items={items} value={filter} onChange={setFilter} />
        </div>
        {sites.length > 1 ? (
          <div role="group" aria-label="Site" className="flex flex-wrap gap-1.5">
            {[{ id: null, name: "All sites" }, ...sites].map((item) => (
              <button
                key={item.id ?? "all"}
                type="button"
                aria-pressed={item.id === site}
                onClick={() => setSite(item.id)}
                className={`app-btn min-h-9 px-3.5 text-[13px] ${item.id === site ? "app-btn-ink" : ""}`}
              >
                {item.name}
              </button>
            ))}
          </div>
        ) : null}
        <label className="relative ml-auto min-w-0 flex-[1_1_220px] sm:max-w-[320px]">
          <span className="sr-only">Search reports</span>
          <Search size={16} aria-hidden="true" className="app-faint absolute top-1/2 left-3.5 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Words, page, person or #12"
            className="app-input rounded-full pl-10"
          />
        </label>
      </div>

      <Pane className="overflow-hidden p-0 max-sm:p-0">
        {shown.length > 0 ? (
          <ReportsTable reports={shown} />
        ) : reports.length > 0 ? (
          <EmptyState title="No reports here">Try another status, or clear the search.</EmptyState>
        ) : (
          <EmptyState title="No reports yet">
            <p className="mb-4">They show up here when a visitor presses Report a bug on your site.</p>
            <Link href={sites[0] ? `/dashboard/sites/${sites[0].id}` : "/dashboard/sites/new"} className="app-btn app-btn-ink">
              {sites[0] ? "Get the install line" : "Add your site"}
            </Link>
          </EmptyState>
        )}
      </Pane>
    </>
  );
}

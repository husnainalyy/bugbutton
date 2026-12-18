import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReportItem } from "@/lib/dashboard/data";
import { BlurredWords } from "./locked";
import { StatusLabel, Time } from "./ui";

const ROW = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 px-5 max-sm:px-4";
const COLUMNS = {
  allSites: "md:grid-cols-[minmax(0,1fr)_130px_100px_125px_16px] xl:grid-cols-[minmax(0,1fr)_150px_150px_110px_130px_16px]",
  oneSite: "sm:px-7 md:grid-cols-[minmax(0,1fr)_110px_130px_16px]",
};

/** `oneSite` leaves out what the page already says, and the browser, to fit a narrower place. */
export function ReportsTable({ reports, oneSite = false }: { reports: ReportItem[]; oneSite?: boolean }) {
  const columns = `${ROW} ${oneSite ? COLUMNS.oneSite : COLUMNS.allSites}`;
  return (
    <div>
      <div
        aria-hidden="true"
        className={`${columns} app-quiet border-y border-[var(--line)] bg-[var(--glass-2)] py-2.5 text-[12px] font-semibold max-md:hidden`}
      >
        <span>Report</span>
        {oneSite ? null : (
          <>
            <span>Site</span>
            <span className="max-xl:hidden">Browser</span>
          </>
        )}
        <span>Sent</span>
        <span>Status</span>
        <span />
      </div>
      <ul>
        {reports.map((report) => (
          <li key={report.id} className="border-b border-[var(--line)] last:border-b-0">
            <Link
              href={`/dashboard/reports/${report.id}`}
              className={`${columns} min-h-[60px] py-2.5 transition-colors hover:bg-[var(--glass-2)] focus-visible:outline-offset-[-2px]`}
            >
              <span className="min-w-0">
                <span className="block truncate text-[14.5px] font-semibold">
                  {report.locked ? (
                    <span className="flex h-[21px] items-center overflow-hidden pl-1">
                      <span className="sr-only">A locked report.</span>
                      <BlurredWords widths={[52, 34, 78, 46]} />
                    </span>
                  ) : (
                    report.message
                  )}
                </span>
                <span className="app-faint block truncate text-[12.5px]">
                  {report.locked ? `${report.page} · Upgrade to read it` : `#${report.ticket} · ${report.page}${report.from ? ` · ${report.from}` : ""}`}
                </span>
              </span>
              {oneSite ? null : (
                <>
                  <span className="truncate max-md:hidden">{report.siteName}</span>
                  <span className="app-quiet truncate max-xl:hidden">{report.locked ? "Locked" : (report.browser ?? "Not known")}</span>
                </>
              )}
              <span className="app-quiet max-md:hidden">
                <Time iso={report.createdAt} />
              </span>
              <span className="text-right md:text-left">
                <StatusLabel status={report.locked ? "locked" : report.status} />
                <span className="app-faint block text-[12.5px] md:hidden">
                  <Time iso={report.createdAt} />
                </span>
              </span>
              <ArrowRight size={16} aria-hidden="true" className="app-faint max-md:hidden" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

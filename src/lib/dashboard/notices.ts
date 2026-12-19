import type { Account } from "@/lib/dashboard/data";
import { monthStart } from "@/lib/plans";

export type Notice = {
  id: string;
  kind: "report" | "locked" | "connected" | "waiting" | "limit";
  text: string;
  at: string;
  href: string;
  unread: boolean;
};

const SHOWN = 7;

/** Built from what is already loaded. Nothing here is stored except how far the owner has read. */
export function noticesOf(account: Account): Notice[] {
  const { sites, reports, limits, usedThisMonth, preferences } = account;
  const all: Omit<Notice, "unread">[] = [];

  for (const report of reports.slice(0, SHOWN)) {
    const href = `/dashboard/reports/${report.id}`;
    all.push(
      report.locked
        ? { id: report.id, kind: "locked", text: `A report from ${report.siteName} is waiting. Upgrade to read it.`, at: report.createdAt, href }
        : { id: report.id, kind: "report", text: `${report.siteName}: ${report.message}`, at: report.createdAt, href },
    );
  }
  for (const site of sites) {
    if (site.paused && !site.first_seen_at) continue; // it cannot get a first visit now
    const href = `/dashboard/sites/${site.id}`;
    all.push(
      site.first_seen_at
        ? { id: `c-${site.id}`, kind: "connected", text: `${site.name} is connected`, at: site.first_seen_at, href }
        : { id: `w-${site.id}`, kind: "waiting", text: `${site.name} is waiting for its first visit`, at: site.created_at, href },
    );
  }
  // Dated by the report that filled the plan, so later reports do not make this look new again.
  const thisMonth = reports.filter((report) => Date.parse(report.createdAt) >= monthStart().getTime());
  const filledBy = thisMonth[Math.max(0, thisMonth.length - limits.reportsPerMonth)];
  if (usedThisMonth >= limits.reportsPerMonth && filledBy) {
    all.push({
      id: "limit",
      kind: "limit",
      text: `You used all ${limits.reportsPerMonth} reports for this month`,
      at: filledBy.createdAt,
      href: "/dashboard/billing",
    });
  }

  const readAt = preferences.notices_read_at ? Date.parse(preferences.notices_read_at) : 0;
  return all
    .map((notice) => ({ ...notice, unread: Date.parse(notice.at) > readAt }))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, SHOWN);
}

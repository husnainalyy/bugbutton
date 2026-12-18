import type { Device } from "@/lib/dashboard/browser";
import type { ReportStatus } from "@/lib/dashboard/data";

/** One report, cut down to what the charts need. */
export type ReportEvent = {
  at: number;
  status: ReportStatus | "locked";
  device: Device | null;
};

export const RANGES = [
  { id: "7d", label: "7 days", days: 7 },
  { id: "30d", label: "30 days", days: 30 },
  { id: "90d", label: "90 days", days: 90 },
] as const;

export type RangeId = (typeof RANGES)[number]["id"];

export type RangeStats = {
  days: number;
  received: number;
  receivedBefore: number;
  /** Totals of the last three periods, oldest first. */
  periods: number[];
  open: number;
  openBefore: number;
  openTrend: number[];
  resolved: number;
  resolvedBefore: number;
  resolvedShare: number;
  /** Share of readable reports whose prompt was copied, or that were resolved. */
  usedShare: number;
  usedShareBefore: number;
  usedTrend: number[];
};

export type Month = { total: number; resolved: number };
export type YearStats = { year: number; months: (Month | null)[] };

export type Stats = {
  /** Now in the visitor's time zone, as a UTC time, so server and browser print the same date. */
  today: number;
  month: number;
  ranges: Record<RangeId, RangeStats>;
  /** Last year, then this year. Months that have not started are null. */
  years: [YearStats, YearStats];
  /** Four parts of the day by seven weekdays from Monday, last 28 days. */
  heat: number[][];
  devices: { label: string; value: number }[];
};

const DAY = 86_400_000;

const isOpen = (event: ReportEvent) => event.status === "new" || event.status === "copied" || event.status === "in_progress";
const isResolved = (event: ReportEvent) => event.status === "resolved";
const isUsed = (event: ReportEvent) => event.status === "copied" || event.status === "in_progress" || event.status === "resolved";

const share = (part: number, whole: number) => (whole > 0 ? part / whole : 0);

function usedShareOf(events: ReportEvent[]) {
  const readable = events.filter((event) => event.status !== "locked");
  return share(readable.filter(isUsed).length, readable.length);
}

/** Splits a stretch of time into equal parts, oldest first. */
function split(events: ReportEvent[], from: number, to: number, parts: number): ReportEvent[][] {
  const out: ReportEvent[][] = Array.from({ length: parts }, () => []);
  for (const event of events) {
    if (event.at <= from || event.at > to) continue;
    const index = Math.min(parts - 1, Math.floor(((event.at - from) / (to - from)) * parts));
    out[index].push(event);
  }
  return out;
}

function rangeStats(events: ReportEvent[], days: number, now: number): RangeStats {
  const [first, before, current] = split(events, now - 3 * days * DAY, now, 3);
  const count = (list: ReportEvent[], test: (event: ReportEvent) => boolean) => list.filter(test).length;
  const readable = current.filter((event) => event.status !== "locked").length;
  const resolved = count(current, isResolved);

  return {
    days,
    received: current.length,
    receivedBefore: before.length,
    periods: [first.length, before.length, current.length],
    open: count(current, isOpen),
    openBefore: count(before, isOpen),
    openTrend: split(current, now - days * DAY, now, days === 7 ? 7 : 8).map((part) => count(part, isOpen)),
    resolved,
    resolvedBefore: count(before, isResolved),
    resolvedShare: share(resolved, readable),
    usedShare: usedShareOf(current),
    usedShareBefore: usedShareOf(before),
    usedTrend: split(current, now - days * DAY, now, 10).map(usedShareOf),
  };
}

/** `offset` is the visitor's getTimezoneOffset(): minutes behind UTC. */
export function buildStats(events: ReportEvent[], now: number, offset: number): Stats {
  const local = (at: number) => new Date(at - offset * 60_000); // read with the UTC getters
  const today = local(now);
  const thisYear = today.getUTCFullYear();
  const month = today.getUTCMonth();

  const years = [thisYear - 1, thisYear].map((year) => ({
    year,
    months: Array.from({ length: 12 }, (_, i): Month | null =>
      year === thisYear && i > month ? null : { total: 0, resolved: 0 },
    ),
  })) as [YearStats, YearStats];

  const heat = Array.from({ length: 4 }, () => Array.from({ length: 7 }, () => 0));
  const devices: Record<Device, number> = { Phone: 0, Computer: 0, Tablet: 0 };

  for (const event of events) {
    const date = local(event.at);
    const slot = years[date.getUTCFullYear() - thisYear + 1]?.months[date.getUTCMonth()];
    if (slot) {
      slot.total += 1;
      if (isResolved(event)) slot.resolved += 1;
    }
    if (event.at > now - 28 * DAY) heat[Math.floor(date.getUTCHours() / 6)][(date.getUTCDay() + 6) % 7] += 1;
    if (event.device && event.at > now - 90 * DAY) devices[event.device] += 1;
  }

  return {
    today: today.getTime(),
    month,
    ranges: {
      "7d": rangeStats(events, 7, now),
      "30d": rangeStats(events, 30, now),
      "90d": rangeStats(events, 90, now),
    },
    years,
    heat,
    devices: Object.entries(devices).map(([label, value]) => ({ label, value })),
  };
}

/**
 * Made-up reports for an account with no site yet, so the dashboard shows what it will look like.
 * The page labels them "Example data". Same numbers on every load.
 */
export function exampleEvents(now: number, offset: number): ReportEvent[] {
  const midnight = Math.floor((now - offset * 60_000) / DAY) * DAY + offset * 60_000;
  let seed = 172;
  const random = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  const events: ReportEvent[] = [];
  for (let day = 0; day < 700; day += 1) {
    const weekday = new Date(midnight - offset * 60_000 - day * DAY).getUTCDay();
    const weekend = weekday === 0 || weekday === 6 ? 0.5 : 1;
    const amount = Math.floor((0.35 + 1.5 * (1 - day / 700)) * weekend * (0.35 + random() * 1.5) + random() * 0.6);
    for (let i = 0; i < amount; i += 1) {
      const hour = random() < 0.8 ? 8 + random() * 14 : random() * 24;
      const device = random();
      const state = random();
      const age = Math.min(1, day / 20);
      const at = midnight - day * DAY + (hour / 24) * DAY;
      if (at > now) continue;
      events.push({
        at,
        device: device < 0.56 ? "Phone" : device < 0.93 ? "Computer" : "Tablet",
        status: state < 0.3 + 0.5 * age ? "resolved" : state < 0.65 + 0.27 * age ? "copied" : "new",
      });
    }
  }
  return events;
}

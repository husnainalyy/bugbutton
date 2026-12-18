"use client";

import { Clock, Download, Inbox } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { RANGES, type RangeId, type Stats } from "@/lib/dashboard/stats";
import { Bars, Delta, InfoDot, Ring, Spark } from "./figures";
import { Segmented } from "./segmented";

type TileProps = {
  i: number;
  tone: "ink" | "white" | "sand" | "stone";
  label: string;
  tip: string;
  value: string;
  delta: ReactNode;
  note: string;
  href: string;
  more: string;
  children: ReactNode;
};

function Tile({ i, tone, label, tip, value, delta, note, href, more, children }: TileProps) {
  return (
    <article
      className={`app-tile app-tone-${tone} app-land grid min-w-0 gap-3 px-5 pt-[18px] pb-4 max-sm:gap-2 max-sm:p-3.5`}
      style={{ "--i": i } as React.CSSProperties}
    >
      <h2 className="app-quiet flex items-center gap-1.5 text-[13px] font-semibold">
        {label} <InfoDot text={tip} />
      </h2>
      <div className="flex items-end justify-between gap-3">
        <div className="grid min-w-0 gap-2">
          <p className="text-[30px] leading-none font-semibold tracking-[-0.03em] max-sm:text-[26px]">{value}</p>
          <p className="flex min-h-5 flex-wrap items-center gap-x-1.5 gap-y-1 text-[12.5px]">
            {delta}
            <span className="app-faint max-sm:hidden">{note}</span>
          </p>
        </div>
        <div aria-hidden="true" className="flex h-11 flex-none items-end justify-end max-sm:hidden">
          {children}
        </div>
      </div>
      <p className="border-t border-dashed border-[var(--line-strong)] pt-2.5 text-[12.5px]">
        <Link href={href} className="app-link">
          {more}
        </Link>
      </p>
    </article>
  );
}

const dateLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** The range switch, the buttons beside it and the four tiles it drives. */
export function Overview({ stats, today, openCount, example }: { stats: Stats; today: number; openCount: number; example: boolean }) {
  const [rangeId, setRangeId] = useState<RangeId>("30d");
  const range = stats.ranges[rangeId];
  const from = dateLabel.format(today - (range.days - 1) * 86_400_000);
  const before = `vs ${range.days} days before`;

  const change = (now: number, then: number, goodWhen?: "up" | "down") =>
    then > 0 ? <Delta value={(now - then) / then} goodWhen={goodWhen} /> : null;
  const note = (then: number) => (then > 0 ? before : `none in the ${range.days} days before`);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Period" items={RANGES} value={rangeId} onChange={setRangeId} />
        <p className="app-faint flex items-center gap-1.5 text-[13px] max-md:hidden">
          <Clock size={15} aria-hidden="true" />
          {from} to {dateLabel.format(today)}
        </p>
        <div className="flex gap-2 max-sm:w-full">
          <Link href="/dashboard/reports?status=new" className="app-btn max-sm:flex-1">
            <Inbox size={16} aria-hidden="true" />
            New reports{openCount > 0 ? ` (${openCount})` : ""}
          </Link>
          {example ? null : (
            <a href="/dashboard/export" download className="app-btn app-btn-ink max-sm:flex-1">
              <Download size={16} aria-hidden="true" />
              Export
            </a>
          )}
        </div>
      </div>

      <section aria-label="Key figures" className="grid grid-cols-2 gap-4 max-sm:gap-2.5 xl:grid-cols-4">
        <Tile
          i={0}
          tone="ink"
          label="Reports"
          tip="Every report that arrived in this period, locked ones too."
          value={String(range.received)}
          delta={change(range.received, range.receivedBefore)}
          note={note(range.receivedBefore)}
          href="/dashboard/reports"
          more="See reports"
        >
          <Bars wide values={range.periods} />
        </Tile>
        <Tile
          i={1}
          tone="white"
          label="Still open"
          tip="Reports from this period that are not marked resolved."
          value={String(range.open)}
          delta={change(range.open, range.openBefore, "down")}
          note={note(range.openBefore)}
          href="/dashboard/reports?status=new"
          more="Read the new ones"
        >
          <Spark values={range.openTrend} />
        </Tile>
        <Tile
          i={2}
          tone="sand"
          label="Resolved"
          tip="Reports from this period that you marked resolved. The ring is their share."
          value={String(range.resolved)}
          delta={change(range.resolved, range.resolvedBefore, "up")}
          note={note(range.resolvedBefore)}
          href="/dashboard/reports?status=resolved"
          more="See resolved"
        >
          <Ring share={range.resolvedShare} />
        </Tile>
        <Tile
          i={3}
          tone="stone"
          label="Prompts used"
          tip="Share of reports where you copied the fix prompt or marked the bug resolved."
          value={`${Math.round(range.usedShare * 100)}%`}
          delta={range.receivedBefore > 0 ? <Delta value={range.usedShare - range.usedShareBefore} unit=" pt" goodWhen="up" /> : null}
          note={note(range.receivedBefore)}
          href="/dashboard/reports?status=copied"
          more="See copied"
        >
          <Bars values={range.usedTrend} max={1} />
        </Tile>
      </section>
    </>
  );
}

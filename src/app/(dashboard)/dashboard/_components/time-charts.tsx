"use client";

import { useState } from "react";
import type { Stats } from "@/lib/dashboard/stats";
import { InfoDot } from "./figures";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PARTS = [
  { long: "12 AM to 6 AM", short: "12-6a" },
  { long: "6 AM to 12 PM", short: "6a-12p" },
  { long: "12 PM to 6 PM", short: "12-6p" },
  { long: "6 PM to 12 AM", short: "6p-12a" },
];

const reports = (n: number) => `${n} ${n === 1 ? "report" : "reports"}`;

export function Heatmap({ heat }: Pick<Stats, "heat">) {
  const [hot, setHot] = useState<{ row: number; day: number } | null>(null);
  const top = Math.max(...heat.flat());
  const level = (value: number) => (value === 0 ? 0 : Math.max(1, Math.ceil((value / top) * 4)));
  const cells = heat.flatMap((row, r) => row.map((value, day) => ({ value, row: r, day })));
  const busiest = cells.reduce((best, cell) => (cell.value > best.value ? cell : best));

  const spoken =
    top === 0
      ? "No reports in the last 4 weeks"
      : `Busiest: ${DAYS[busiest.day]}, ${PARTS[busiest.row].long}, with ${reports(busiest.value)}`;

  return (
    <>
      <header className="mb-4 flex min-h-8 flex-wrap items-center gap-2.5">
        <h2 className="flex items-center gap-1.5 text-[16px] font-semibold">
          When reports arrive <InfoDot text="The last 4 weeks, in your time zone." />
        </h2>
        <div aria-hidden="true" className="app-faint ml-auto flex items-center gap-1 text-[11.5px]">
          <span className="mr-0.5">0</span>
          {[0, 1, 2, 3, 4].map((step) => (
            <i key={step} className="size-3.5 rounded" style={{ background: `var(--heat-${step})` }} />
          ))}
          <span className="ml-0.5">{Math.max(1, top)}</span>
        </div>
      </header>
      <div
        role="img"
        aria-label={spoken}
        onPointerLeave={() => setHot(null)}
        className="grid grid-cols-[102px_repeat(7,minmax(0,1fr))] items-center gap-[7px] max-md:grid-cols-[46px_repeat(7,minmax(0,1fr))] max-md:gap-[5px]"
      >
        <span />
        {DAYS.map((day) => (
          <span key={day} className="app-faint text-center text-[11.5px]">
            {day}
          </span>
        ))}
        {heat.map((row, r) => (
          <div key={PARTS[r].long} className="contents">
            <span className="app-faint text-[11.5px] whitespace-nowrap">
              <span className="max-md:hidden">{PARTS[r].long}</span>
              <span className="md:hidden">{PARTS[r].short}</span>
            </span>
            {row.map((value, day) => (
              <span
                key={DAYS[day]}
                onPointerEnter={() => setHot({ row: r, day })}
                className={`h-9 rounded-[10px] transition-shadow max-md:h-7 max-md:rounded-[7px] ${hot?.row === r && hot.day === day ? "shadow-[0_0_0_2px_var(--float),0_0_0_3.5px_var(--ink)]" : ""}`}
                style={{ background: `var(--heat-${level(value)})` }}
              />
            ))}
          </div>
        ))}
      </div>
      <p aria-hidden="true" className="app-quiet mt-4 text-[13px]">
        {hot ? `${DAYS[hot.day]}, ${PARTS[hot.row].long}: ${reports(heat[hot.row][hot.day])}` : spoken}
      </p>
    </>
  );
}

const SLICE = ["var(--mark)", "var(--c1)", "var(--c2)"];
const GAP = 1.2;

export function Devices({ devices }: Pick<Stats, "devices">) {
  const [focus, setFocus] = useState<number | null>(null);
  const total = devices.reduce((sum, item) => sum + item.value, 0);
  const largest = devices.reduce((best, item, i) => (item.value > devices[best].value ? i : best), 0);
  const shown = devices[focus ?? largest];
  const percent = (value: number) => (total > 0 ? (value / total) * 100 : 0);
  const startOf = (index: number) => devices.slice(0, index).reduce((sum, item) => sum + percent(item.value), 0);

  return (
    <>
      <header className="mb-4 flex min-h-8 items-center">
        <h2 className="flex items-center gap-1.5 text-[16px] font-semibold">
          Devices <InfoDot text="What visitors used when they sent a report, last 90 days. Locked reports are not counted." />
        </h2>
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)_168px] items-center gap-5 max-sm:grid-cols-1">
        <div className="min-w-0">
          <p className="text-[30px] leading-none font-semibold tracking-[-0.03em]">{total}</p>
          <p className="app-faint mt-1.5 text-[13px]">{total === 1 ? "report" : "reports"} in 90 days</p>
          <ul className="mt-4 grid gap-0.5">
            {devices.map((item, i) => (
              <li key={item.label}>
                <button
                  type="button"
                  aria-label={`${item.label}: ${reports(item.value)}, ${Math.round(percent(item.value))}%`}
                  onPointerEnter={() => setFocus(i)}
                  onPointerLeave={() => setFocus(null)}
                  onFocus={() => setFocus(i)}
                  onBlur={() => setFocus(null)}
                  className={`-ml-2 flex w-full items-center gap-2.5 rounded-[9px] px-2 py-2 transition-opacity hover:bg-[var(--well)] ${focus !== null && focus !== i ? "opacity-45" : ""}`}
                >
                  <i className="size-2.5 flex-none rounded-[3px]" style={{ background: SLICE[i] }} />
                  <span className="app-quiet flex-1 text-left text-[13px]">{item.label}</span>
                  <b className="text-[13px] font-semibold">{item.value}</b>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative size-[168px] max-sm:row-start-1 max-sm:justify-self-center" aria-hidden="true">
          <svg viewBox="0 0 160 160" className="size-full -rotate-90">
            <circle cx="80" cy="80" r="62" fill="none" stroke="var(--well)" strokeWidth={20} />
            {devices.map((item, i) =>
              item.value > 0 ? (
                <circle
                  key={item.label}
                  cx="80"
                  cy="80"
                  r="62"
                  fill="none"
                  strokeWidth={20}
                  stroke={SLICE[i]}
                  pathLength={100}
                  strokeDasharray={`${Math.max(0.5, percent(item.value) - GAP)} 100`}
                  strokeDashoffset={-(startOf(i) + GAP / 2)}
                  opacity={focus === null || focus === i ? 1 : 0.3}
                  className="transition-opacity"
                />
              ) : null,
            )}
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center">
            <b className="text-[28px] leading-none font-semibold tracking-[-0.03em]">{Math.round(percent(shown.value))}%</b>
            <span className="app-faint mt-1 text-[12.5px]">{total > 0 ? shown.label : "No reports"}</span>
          </div>
        </div>
      </div>
    </>
  );
}

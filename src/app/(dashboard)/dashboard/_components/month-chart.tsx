"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import type { Month, Stats } from "@/lib/dashboard/stats";
import { InfoDot } from "./figures";
import { Segmented } from "./segmented";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const STEPS = [1, 2, 5, 10, 15, 20, 25, 50, 75, 100, 150, 200, 250, 500];
const LINES = 4;

const reports = (n: number) => `${n} ${n === 1 ? "report" : "reports"}`;

/** Both years share one scale, so switching year compares like with like. */
function axisTop(years: Stats["years"]) {
  const highest = Math.max(...years.flatMap((year) => year.months.map((month) => month?.total ?? 0)));
  return (STEPS.find((step) => step * LINES >= highest * 1.04) ?? Math.ceil(highest / LINES)) * LINES;
}

/** Average over the months from the first report on. Earlier empty months would only drag it down. */
function average(months: (Month | null)[]) {
  const started = months.filter((month): month is Month => month !== null);
  const counted = started.slice(Math.max(0, started.findIndex((month) => month.total > 0)));
  if (counted.length < 2) return 0; // one month is not an average
  return counted.reduce((sum, month) => sum + month.total, 0) / counted.length;
}

function Tooltip({ month, before, title }: { month: Month | null; before: Month | null; title: string }) {
  const change = month && before ? month.total - before.total : null;
  const rows = month
    ? [
        ["Reports", String(month.total)],
        ["Resolved", String(month.resolved)],
        ["vs month before", change === null ? "No data" : change > 0 ? `+${change}` : String(change)],
      ]
    : [["Reports", "Not started"]];
  return (
    <div className="app-tip min-w-[172px] rounded-xl px-3 py-2.5 text-[12px]">
      <p className="mb-1.5 font-semibold">{title}</p>
      <dl className="grid gap-1">
        {rows.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-4">
            <dt className="opacity-70">{name}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function MonthChart({ years, month }: Pick<Stats, "years" | "month">) {
  const [yearId, setYearId] = useState<"before" | "now">("now");
  const [pinned, setPinned] = useState(month);
  const [hover, setHover] = useState<number | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const shown = hover ?? pinned;
  const index = yearId === "now" ? 1 : 0;
  const { year, months } = years[index];
  const top = axisTop(years);
  const avg = average(months);
  const total = months.reduce((sum, item) => sum + (item?.total ?? 0), 0);
  const drop = (value: number) => (1 - Math.min(1, value / top)) * 100;

  const current = months[shown];
  const before = shown > 0 ? months[shown - 1] : index === 1 ? years[0].months[11] : null;
  const lensDrop = drop(current?.total ?? 0);

  function onKey(event: KeyboardEvent, i: number) {
    const moves: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: 11 };
    const next = moves[event.key];
    if (next === undefined || next < 0 || next > 11) return;
    event.preventDefault();
    setPinned(next);
    buttons.current[next]?.focus();
  }

  return (
    <>
      <header className="mb-5 flex min-h-8 flex-wrap items-center gap-x-2.5 gap-y-1">
        <h2 className="flex items-center gap-1.5 text-[16px] font-semibold">
          Reports by month <InfoDot text="Every report that arrived, locked ones too." />
        </h2>
        <span className="app-faint text-[13px] max-sm:order-3 max-sm:w-full">
          {reports(total)} {index === 1 ? "so far this year" : `in ${year}`}
        </span>
        <div className="ml-auto">
          <Segmented
            small
            label="Year"
            items={[
              { id: "before", label: String(years[0].year) },
              { id: "now", label: String(years[1].year) },
            ]}
            value={yearId}
            onChange={setYearId}
          />
        </div>
      </header>

      <div className="relative pb-7">
        <div className="relative h-[262px] max-sm:h-[210px]">
          <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">
            {Array.from({ length: LINES + 1 }, (_, i) => (
              <div key={i} className="relative h-0 border-t border-dashed border-[var(--line-strong)] ml-9">
                <span className="app-faint absolute -top-2 right-full mr-2.5 text-[11.5px]">{(top / LINES) * (LINES - i)}</span>
              </div>
            ))}
          </div>

          {avg > 0 ? (
            <div
              aria-hidden="true"
              className="app-glide pointer-events-none absolute inset-y-0 right-0 left-9 z-[2]"
              style={{ transform: `translateY(${drop(avg)}%)` }}
            >
              <div className="border-t-[1.5px] border-dashed border-[var(--c3)]" />
              <span className="absolute -top-[22px] left-0 rounded-md bg-[var(--heat-0)] px-[7px] py-px text-[11px] font-semibold">
                average {avg.toFixed(1)}
              </span>
            </div>
          ) : null}

          <div
            role="group"
            aria-label={`Reports by month, ${year}. Use the arrow keys to move between months.`}
            className="absolute inset-y-0 right-0 left-9 grid grid-cols-12"
            onPointerLeave={() => setHover(null)}
          >
            {/* The lens: one dark bar that glides to the month you point at. */}
            <div
              aria-hidden="true"
              className="app-glide pointer-events-none absolute inset-y-0 left-0 z-[1] flex w-[calc(100%/12)] justify-center"
              style={{ transform: `translateX(${shown * 100}%)` }}
            >
              <span className="relative h-full w-[min(32px,66%)] overflow-hidden rounded-full">
                <span className="app-glide absolute inset-0" style={{ transform: `translateY(${lensDrop}%)`, opacity: current?.total ? 1 : 0 }}>
                  <span className="app-lens app-rise block size-full rounded-full">
                    <span className="absolute top-2 left-1/2 -ml-[5px] size-2.5 rounded-full bg-[#121212] shadow-[0_0_0_4px_rgb(255_255_255/34%)]" />
                  </span>
                </span>
              </span>
            </div>

            {MONTHS.map((name, i) => {
              const item = months[i];
              return (
                <button
                  key={name}
                  ref={(element) => {
                    buttons.current[i] = element;
                  }}
                  type="button"
                  tabIndex={i === pinned ? 0 : -1}
                  aria-pressed={i === pinned}
                  aria-label={item ? `${name} ${year}: ${reports(item.total)}, ${item.resolved} resolved` : `${name} ${year}: not started`}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setHover(i);
                  }}
                  onClick={() => setPinned(i)}
                  onKeyDown={(event) => onKey(event, i)}
                  className="relative flex h-full justify-center rounded-[10px] focus-visible:outline-offset-[-2px]"
                >
                  <span className="relative h-full w-[min(32px,66%)] overflow-hidden rounded-full">
                    <span className="app-glide absolute inset-0" style={{ transform: `translateY(${drop(item?.total ?? 0)}%)` }}>
                      <span className="app-hatch app-rise block size-full rounded-full" style={{ "--i": i } as React.CSSProperties} />
                    </span>
                  </span>
                  <span className={`absolute -bottom-[26px] text-[12px] max-sm:text-[10.5px] ${i === shown ? "font-bold" : "app-faint"}`}>{name}</span>
                </button>
              );
            })}

            <div
              aria-hidden="true"
              className="app-glide pointer-events-none absolute inset-y-0 left-0 z-[3] w-[calc(100%/12)]"
              style={{ transform: `translate(${shown * 100}%, ${Math.max(0, lensDrop - 42)}%)` }}
            >
              <div className="app-glide absolute top-0 left-1/2" style={{ transform: `translateX(-${8 + (shown / 11) * 84}%)` }}>
                <Tooltip month={current} before={before} title={`${MONTHS[shown]} ${year}`} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

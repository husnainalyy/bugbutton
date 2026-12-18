import { ArrowUp, Info } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

const order = (i: number) => ({ "--i": i }) as CSSProperties;

export function InfoDot({ text }: { text: string }) {
  return (
    <span className="app-faint inline-grid place-items-center rounded-full" tabIndex={0} role="note" aria-label={text} title={text}>
      <Info size={14} aria-hidden="true" />
    </span>
  );
}

/** A change against the period before. `goodWhen` gives it a color, and without it the chip stays neutral. */
export function Delta({ value, unit = "%", goodWhen }: { value: number; unit?: "%" | " pt"; goodWhen?: "up" | "down" }) {
  const rounded = Math.round(value * 100);
  if (rounded === 0) return <span className="app-delta pl-[7px]">No change</span>;
  const up = rounded > 0;
  return (
    <span className="app-delta" data-good={goodWhen ? (goodWhen === "up") === up : undefined}>
      <ArrowUp size={12} strokeWidth={2.4} aria-hidden="true" className={up ? "" : "rotate-180"} />
      <span className="sr-only">{up ? "up " : "down "}</span>
      {Math.abs(rounded)}
      {unit}
    </span>
  );
}

/** Bars in wells. `wide` is the three-bar version. */
export function Bars({ values, max, wide = false }: { values: number[]; max?: number; wide?: boolean }) {
  const top = max ?? Math.max(1, ...values);
  return (
    <span className={`flex h-[42px] ${wide ? "gap-[5px]" : "gap-[3px]"}`}>
      {values.map((value, i) => (
        <span key={i} className={`relative h-full overflow-hidden bg-[var(--well)] ${wide ? "w-[13px] rounded-[5px]" : "w-[5px] rounded-[3px]"}`}>
          <span className="app-glide absolute inset-0" style={{ transform: `translateY(${(1 - value / top) * 100}%)` }}>
            <span
              className="app-rise block size-full rounded-[inherit]"
              style={{ ...order(i), background: i === values.length - 1 ? "var(--hi)" : "var(--c2)" }}
            />
          </span>
        </span>
      ))}
    </span>
  );
}

export function Spark({ values }: { values: number[] }) {
  const top = Math.max(1, ...values);
  const points = values.map((value, i) => [4 + (i * 76) / (values.length - 1), 34 - (value / top) * 28] as const);
  const line = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [endX, endY] = points[points.length - 1];
  return (
    <svg viewBox="0 0 84 40" className="h-10 w-[84px] overflow-visible">
      <path d={`${line} L80 40 L4 40 Z`} fill="var(--well)" />
      <path
        key={line}
        d={line}
        className="app-draw"
        pathLength={100}
        strokeDasharray="100 100"
        fill="none"
        stroke="var(--c1)"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={endX} cy={endY} r={3.2} fill="var(--mark)" stroke="var(--c1)" strokeWidth={2.2} />
    </svg>
  );
}

export function Ring({ share }: { share: number }) {
  const filled = Math.min(1, share) * 100;
  return (
    <span className="relative size-[46px]">
      <svg viewBox="0 0 44 44" className="size-full -rotate-90">
        <circle cx="22" cy="22" r="17" fill="none" strokeWidth={5} stroke="var(--well)" />
        {filled > 0 ? (
          <circle
            key={filled}
            className="app-draw"
            cx="22"
            cy="22"
            r="17"
            fill="none"
            strokeWidth={5}
            stroke="var(--c1)"
            pathLength={100}
            strokeDasharray={`${filled} 100`}
          />
        ) : null}
      </svg>
      <b className="absolute inset-0 grid place-items-center text-[11px] font-semibold">{Math.round(filled)}%</b>
    </span>
  );
}

const ARC = "M30 125 A90 90 0 0 1 210 125";
const TICKS = Array.from({ length: 31 }, (_, i) => {
  const angle = Math.PI - (i / 30) * Math.PI;
  const outer = i % 5 === 0 ? 113 : 109;
  const at = (radius: number) => [120 + radius * Math.cos(angle), 125 - radius * Math.sin(angle)].map((n) => n.toFixed(2));
  return { inner: at(104), outer: at(outer), share: i / 30 };
});

/** Reports used this month. Locked ones are over the limit, so the count stops at the limit. */
export function UsageGauge({ used, limit, chip }: { used: number; limit: number; chip?: ReactNode }) {
  const shown = Math.min(used, limit);
  const share = shown / limit;
  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <svg viewBox="0 0 240 140" className="block w-full overflow-visible" role="img" aria-label={`${shown} of ${limit} reports used this month`}>
        <defs>
          <linearGradient id="usage-arc" x1="0" x2="1">
            <stop offset="0" style={{ stopColor: "color-mix(in srgb, var(--mark) 45%, #121212)" }} />
            <stop offset="0.6" style={{ stopColor: "var(--mark)" }} />
            <stop offset="1" style={{ stopColor: "var(--accent)" }} />
          </linearGradient>
        </defs>
        {TICKS.map((tick) => (
          <line
            key={tick.share}
            x1={tick.inner[0]}
            y1={tick.inner[1]}
            x2={tick.outer[0]}
            y2={tick.outer[1]}
            stroke="var(--c1)"
            strokeWidth={2}
            strokeLinecap="round"
            opacity={shown > 0 && tick.share <= share ? 0.85 : 0.18}
          />
        ))}
        <path d={ARC} fill="none" stroke="var(--well)" strokeWidth={16} strokeLinecap="round" />
        {shown > 0 ? (
          <path
            className="app-draw"
            d={ARC}
            fill="none"
            stroke="url(#usage-arc)"
            strokeWidth={16}
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${share * 100} 200`}
          />
        ) : null}
        <g className="app-turn" style={{ transformOrigin: "120px 125px", transform: `rotate(${share * 180}deg)` }}>
          <circle cx={30} cy={125} r={10} fill="var(--tone)" stroke="var(--c1)" strokeWidth={3} />
          <circle cx={30} cy={125} r={4} fill="var(--mark)" />
        </g>
      </svg>
      <div className="absolute inset-x-0 bottom-0 grid justify-items-center gap-1" aria-hidden="true">
        <p className="flex items-center gap-2">
          <span className="text-[36px] leading-none font-semibold tracking-[-0.035em]">{shown}</span>
          {chip}
        </p>
        <p className="app-faint text-[12px]">of {limit} reports</p>
      </div>
    </div>
  );
}

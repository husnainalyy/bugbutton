"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef } from "react";
import { useLenis } from "@/components/providers/SmoothScroll";
import { integrations } from "@/components/landing/content/integrations";
import { Eyebrow } from "@/components/ui/eyebrow";

gsap.registerPlugin(ScrollTrigger);

const STAGE =
  "radial-gradient(ellipse 48% 58% at 70% 46%, rgba(32,231,183,0.2), transparent 64%), radial-gradient(ellipse 40% 52% at 16% 40%, rgba(0,255,194,0.1), transparent 70%), #ffffff";

const LABEL = "text-[12px] lg:text-[10px] leading-none font-medium tracking-[0.16em] text-[#545454] uppercase";
const CHIP =
  "inline-flex items-center justify-between gap-2 lg:gap-3 rounded-full border border-black/10 bg-white px-3 py-2 text-[12px] leading-none font-medium tracking-[-0.02em] text-black";
const STATUS =
  "rounded-full bg-accent-muted px-1.5 py-[3px] text-[11px] lg:text-[8px] leading-none font-bold tracking-[0.08em] text-black";

function Hub({ size = 210 }: { size?: number }) {
  return (
    <div
      className="relative rounded-full border border-black/10 bg-white shadow-[0_24px_70px_rgba(0,0,0,0.05)]"
      style={{ width: size, height: size }}
    >
      <img
        src="/logos/bugbutton-mark.svg"
        alt=""
        className="absolute left-1/2 top-1/2 w-auto max-w-none"
        style={{ height: size * 0.46, transform: "translate(-50%, -63%)" }}
      />
    </div>
  );
}

function Plus() {
  return (
    <span className="grid size-4 place-items-center rounded-full border border-black/15 bg-white text-[11px] leading-none text-black/50">
      +
    </span>
  );
}

function Copy({
  number,
  title,
  body,
  cta = false,
}: {
  number: string;
  title: readonly string[];
  body: string;
  cta?: boolean;
}) {
  return (
    <div className="flex min-w-0 max-w-[420px] flex-col items-start gap-5">
      <Eyebrow>{integrations.eyebrow}</Eyebrow>
      <h2 className="max-w-full text-[36px] leading-[0.98] font-medium tracking-[-0.04em] text-balance text-black md:text-[44px] lg:text-[48px]">
        {title.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </h2>
      <p className="max-w-[340px] text-[16px] leading-[1.45] tracking-[-0.02em] text-black lg:text-[18px] lg:leading-[25px]">
        {body}
      </p>
      {cta ? (
        <a
          href={integrations.ctaHref}
          className="mt-1 inline-flex min-h-11 items-center rounded-full border border-black/15 lg:min-h-0 px-4 py-2 text-[12px] leading-none font-bold tracking-[0.14em] text-black uppercase transition-colors duration-300 ease-[var(--ease-soft)] hover:bg-black hover:text-white"
        >
          {integrations.cta}
        </a>
      ) : null}
      <span className="text-[12px] font-medium tracking-[0.14em] text-[#545454] lg:hidden">{number}</span>
    </div>
  );
}

function BuilderMark({ name }: { name: "Lovable" | "Cursor" | "Bolt" | "v0" | "Replit" | "Windsurf" }) {
  if (name === "v0") {
    return <span className="text-[22px] leading-none font-bold tracking-[-0.06em]">v0</span>;
  }
  return (
    <svg viewBox="0 0 24 24" className="size-10" aria-hidden="true">
      {name === "Lovable" ? (
        <path fill="currentColor" d="M12 20.4s-6.5-4-8.7-7.8C1.5 9.8 2.1 6.5 4.8 5.3 6.6 4.5 8.5 5.1 12 8.2c3.5-3.1 5.4-3.7 7.2-2.9 2.7 1.2 3.3 4.5 1.5 7.3-2.2 3.8-8.7 7.8-8.7 7.8z" />
      ) : null}
      {name === "Cursor" ? (
        <path fill="currentColor" d="M5.2 3.2 19.6 12l-7.4 1.2-2.8 6.6L5.2 3.2z" />
      ) : null}
      {name === "Bolt" ? <path fill="currentColor" d="M13 2 5.2 13.2h5.2L9.6 22 18.8 10H13.2L13 2z" /> : null}
      {name === "Replit" ? (
        <>
          <rect x="3" y="3.5" width="7.2" height="17" rx="3.6" fill="currentColor" />
          <rect x="12.2" y="3.5" width="8.8" height="7.4" rx="3.6" fill="currentColor" />
          <rect x="12.2" y="13.1" width="8.8" height="7.4" rx="3.6" fill="currentColor" />
        </>
      ) : null}
      {name === "Windsurf" ? (
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          d="M2.5 15c2.2-4.2 4.2-4.2 6.4 0s4.2 4.2 6.4 0 4.2-4.2 6.2 0M2.5 9.2c2.2-3.2 4.2-3.2 6.4 0s4.2 3.2 6.4 0 4.2-3.2 6.2 0"
        />
      ) : null}
    </svg>
  );
}

function IconSpark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
      <path d="M12 2.5 13.6 8 19 9.5 13.6 11 12 16.5 10.4 11 5 9.5 10.4 8 12 2.5Z" />
    </svg>
  );
}

function IconGear() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 3.5v2.2M12 18.3V20.5M3.5 12h2.2M18.3 12H20.5M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconBolt() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
      <path d="M13 2 5.5 13.5H11L10 22 18.5 10H13L13 2Z" />
    </svg>
  );
}

function IconGem() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden="true">
      <path d="M4 9.5 8 4h8l4 5.5L12 20.5 4 9.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

/* Unit directions around the hub. Outer nodes sit a short gap out, with a dot traveling inward. */
const ORBIT = [
  { id: "lovable", label: "Lovable", x: 0, y: -1, node: <BuilderMark name="Lovable" /> },
  { id: "windsurf", label: "Windsurf", x: -0.824, y: -0.567, node: <BuilderMark name="Windsurf" /> },
  { id: "cursor", label: "Cursor", x: 0.824, y: -0.567, node: <BuilderMark name="Cursor" /> },
  { id: "replit", label: "Replit", x: -0.818, y: 0.575, node: <BuilderMark name="Replit" /> },
  { id: "bolt", label: "Bolt", x: 0.818, y: 0.575, node: <BuilderMark name="Bolt" /> },
  { id: "v0", label: "v0", x: 0, y: 1, node: <BuilderMark name="v0" /> },
];

const HUB = 188;
const NODE = 76;
const GAP = 44;
const HUB_R = HUB / 2;
const ORBIT_R = HUB_R + GAP + NODE / 2;
const ORBIT_STAGE = 500;

/* Every step shares the lower circle, the place the systems diagram needs. */
const HUB_DROP = 48;
const HUB_TOP = `calc(50% - 24px + ${HUB_DROP}px)`;
const SYS_GAP = 68;
const SYS_SIDE = HUB_R + SYS_GAP;

function atHub(x: number, y: number) {
  return {
    left: `calc(50% + ${x}px)`,
    top: `calc(50% - 24px + ${HUB_DROP}px + ${y}px)`,
  };
}

function OrbitDiagram() {
  const center = ORBIT_STAGE / 2;
  const edge = ORBIT_R - NODE / 2;
  return (
    <>
    {/* The drawing is 500px wide. On phones it is made smaller, or the whole page scrolls sideways. */}
    <div className="mx-auto size-[264px] min-[24rem]:size-[330px] sm:size-[500px] lg:hidden">
      <div className="relative size-[500px] origin-top-left scale-[0.528] min-[24rem]:scale-[0.66] sm:scale-100">
        <svg className="absolute inset-0 size-full text-[#868686]" viewBox={`0 0 ${ORBIT_STAGE} ${ORBIT_STAGE}`} aria-hidden="true">
          {ORBIT.map((item) => (
            <line key={item.id} x1={center} y1={center} x2={center + item.x * edge} y2={center + item.y * edge} stroke="currentColor" strokeWidth="1" />
          ))}
        </svg>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <Hub size={HUB} />
        </div>
        {ORBIT.map((item) => (
          <div
            key={item.id}
            aria-label={item.label}
            className="absolute grid size-[76px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-black/10 bg-white text-black"
            style={{ left: center + item.x * ORBIT_R, top: center + item.y * ORBIT_R }}
          >
            {item.node}
          </div>
        ))}
      </div>
    </div>
    <div className="js-int-hub absolute left-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block" style={{ top: HUB_TOP }}>
      <Hub size={HUB} />
    </div>
    <div className="js-int-around absolute inset-0 hidden lg:block">
      <div className="js-orbit-line absolute inset-0">
        {ORBIT.map((item) => {
          const angle = (Math.atan2(item.y, item.x) * 180) / Math.PI;
          const start = HUB_R + 10;
          return (
            <span
              key={`${item.id}-line`}
              className="absolute h-px bg-[#868686]"
              style={{
                ...atHub(item.x * start, item.y * start),
                width: GAP - 10,
                transform: `translateY(-50%) rotate(${angle}deg)`,
                transformOrigin: "0 50%",
              }}
            />
          );
        })}
        {ORBIT.map((item) => (
          <span key={`${item.id}-plus`} className="absolute z-[1] -translate-x-1/2 -translate-y-1/2" style={atHub(item.x * HUB_R, item.y * HUB_R)}>
            <Plus />
          </span>
        ))}
        {ORBIT.map((item) => (
          <span
            key={`${item.id}-dot`}
            className="int-flow-dot absolute z-[1] size-[6px] rounded-full bg-[#868686]"
            style={{
              ...atHub(item.x * edge, item.y * edge),
              ["--dx" as string]: `${-item.x * GAP}px`,
              ["--dy" as string]: `${-item.y * GAP}px`,
            }}
          />
        ))}
      </div>
      <div className="js-orbit-node absolute inset-0">
        {ORBIT.map((item) => (
          <div
            key={item.id}
            aria-label={item.label}
            className="absolute grid size-[76px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-black/10 bg-white text-black shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
            style={atHub(item.x * ORBIT_R, item.y * ORBIT_R)}
          >
            {item.node}
          </div>
        ))}
      </div>
    </div>
    </>
  );
}

const SYSTEMS = ["Message", "Screenshot", "Errors", "Clicks"];
const RECORDS = [
  ["Summary", "Ready"],
  ["Cause", "Ready"],
  ["Prompt", "Ready"],
  ["Page", "Saved"],
];

const PILL = "flex h-[28px] w-[148px] items-center justify-between gap-1.5 rounded-full border border-black/10 bg-white px-2.5 text-[11px] leading-none font-medium tracking-[-0.02em] whitespace-nowrap text-black";

function SystemsDiagram() {
  return (
    <>
    <div className="mx-auto flex w-full max-w-[420px] flex-col items-center gap-6 lg:hidden">
      <p className={LABEL}>They send</p>
      <div className="grid w-full grid-cols-2 gap-2">
        {SYSTEMS.map((name) => (
          <div key={name} className={CHIP}>
            <span>{name}</span>
            <span className={STATUS}>Live</span>
          </div>
        ))}
      </div>
      <Hub size={120} />
      <p className={LABEL}>You receive</p>
      <div className="grid w-full grid-cols-2 gap-2">
        {RECORDS.map(([name, status]) => (
          <div key={name} className={CHIP}>
            <span>{name}</span>
            <span className={STATUS}>{status}</span>
          </div>
        ))}
      </div>
    </div>
    <div className="js-int-hub absolute left-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block" style={{ top: HUB_TOP }}>
      <Hub size={HUB} />
    </div>
    <div className="js-int-around absolute inset-0 hidden lg:block">
      <span className="js-sys-extra absolute left-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] leading-none font-medium tracking-[0.14em] text-black uppercase" style={{ top: `calc(${HUB_TOP} - ${HUB_R}px - 32px)` }}>
        <Plus />
        One script
      </span>
      <div className="js-side-left absolute" style={{ right: `calc(50% + ${SYS_SIDE}px)`, top: HUB_TOP }}>
        <div className="relative w-[200px] -translate-y-1/2">
          <p className={`${LABEL} absolute right-0 bottom-full left-0 mb-2 px-1`}>They send</p>
          <div className="flex flex-col gap-1.5 rounded-2xl border border-black/10 bg-white/60 p-2">
            {SYSTEMS.map((name) => (
              <div key={name} className={`${PILL} w-full`}>
                <span>{name}</span>
                <span className={STATUS}>Live</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="js-sys-extra absolute h-px -translate-y-1/2 bg-[#c8c8c8]" style={{ left: `calc(50% - ${SYS_SIDE}px)`, top: HUB_TOP, width: SYS_GAP }} />
      <span
        className="int-relay-dot js-sys-extra absolute z-[1] size-[6px] rounded-full bg-[#868686]"
        style={{ ...atHub(-(HUB_R + SYS_GAP), 0), ["--dx" as string]: `${SYS_GAP}px`, ["--dur" as string]: "1.6s" }}
      />
      <span className="js-sys-extra absolute z-[1] size-[6px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#868686]" style={atHub(-HUB_R, 0)} />
      <span className="js-sys-extra absolute h-px -translate-y-1/2 bg-[#c8c8c8]" style={{ ...atHub(HUB_R, 0), width: SYS_GAP }} />
      <span
        className="int-relay-dot js-sys-extra absolute z-[1] size-[6px] rounded-full bg-[#868686]"
        style={{ ...atHub(HUB_R, 0), ["--dx" as string]: `${SYS_GAP}px`, ["--dur" as string]: "2.1s", ["--delay" as string]: "0.4s" }}
      />
      <span className="js-sys-extra absolute z-[1] size-[6px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#868686]" style={atHub(HUB_R + SYS_GAP, 0)} />
      <div className="js-side-right absolute" style={{ left: `calc(50% + ${SYS_SIDE}px)`, top: HUB_TOP }}>
        <div className="relative w-[230px] -translate-y-1/2">
          <div className="absolute right-0 bottom-full left-0 mb-2 flex flex-col items-start gap-2">
            <span className="inline-flex h-8 items-center rounded-full border border-black/10 bg-white px-4 text-[11px] leading-none font-medium tracking-[0.12em] text-black uppercase">
              Lovable
            </span>
            <span className="inline-flex h-8 items-center rounded-full border border-black/10 bg-white px-4 text-[11px] leading-none font-medium tracking-[0.12em] text-black uppercase">
              Cursor
            </span>
            <p className={`${LABEL} mt-2 px-1 whitespace-nowrap`}>You receive</p>
          </div>
          <div className="flex flex-col gap-1.5 rounded-2xl border border-black/10 bg-white/60 p-2">
            {RECORDS.map(([name, status]) => (
              <div key={name} className={`${PILL} w-full`}>
                <span>{name}</span>
                <span className={STATUS}>{status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="js-sys-extra absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-2" style={{ top: `calc(${HUB_TOP} + ${HUB_R + 64}px)` }}>
        <span className={LABEL}>Paste the prompt</span>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-black px-3 py-1.5 text-[10px] leading-none font-bold tracking-[0.12em] text-white uppercase">
            Lovable
          </span>
          {["Cursor", "Bolt"].map((item) => (
            <span key={item} className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-[10px] leading-none font-bold tracking-[0.12em] text-black uppercase">
              {item}
            </span>
          ))}
        </div>
      </div>
    </div>
    </>
  );
}

const PARTIAL = [
  true, false, false, true,
  false, false, true, false,
  true, false, false, false,
  false, false, true, false,
];

function Picture({ full, compact = false }: { full: boolean; compact?: boolean }) {
  const cells = full ? Array.from({ length: 16 }, () => true) : PARTIAL;
  return (
    <div className={`grid place-items-center rounded-full border border-[#373737]/30 bg-white ${compact ? "size-[76px] sm:size-[96px]" : "size-[124px]"}`}>
      <span className={`grid grid-cols-4 ${compact ? "gap-[4px]" : "gap-[6px]"}`}>
        {cells.map((on, index) => (
          <span key={index} className={`rounded-full ${compact ? "size-[8px]" : "size-[10px]"} ${on ? "bg-black" : "bg-black/20"}`} />
        ))}
      </span>
    </div>
  );
}

function PictureDiagram() {
  return (
    <>
    <div className="mx-auto w-fit lg:hidden">
      <div className="flex items-center justify-center gap-3 sm:gap-4">
        <Picture full={false} compact />
        <Hub size={96} />
        <Picture full compact />
      </div>
      <div className="mt-4 flex justify-between gap-4">
        <p className={LABEL}>A short note</p>
        <p className={LABEL}>The evidence</p>
      </div>
    </div>
    <div className="js-int-hub absolute left-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block" style={{ top: HUB_TOP }}>
      <Hub size={HUB} />
    </div>
    <div className="js-int-around absolute inset-0 hidden lg:block">
      <div className="absolute -translate-x-1/2 -translate-y-1/2" style={atHub(-192, 0)}>
        <div className="int-breathe">
          <Picture full={false} />
        </div>
      </div>
      <p className={`${LABEL} absolute -translate-x-1/2 whitespace-nowrap`} style={atHub(-192, 78)}>A short note</p>
      <span className="absolute h-px w-9 -translate-y-1/2 bg-[#868686]" style={atHub(-130, 0)} />
      <span className="int-flow-dot absolute size-[6px] rounded-full bg-[#868686]" style={{ ...atHub(-130, 0), ["--dx" as string]: "36px" }} />
      <span className="absolute h-px w-9 -translate-y-1/2 bg-[#868686]" style={atHub(94, 0)} />
      <span className="int-flow-dot absolute size-[6px] rounded-full bg-[#868686]" style={{ ...atHub(130, 0), ["--dx" as string]: "-36px" }} />
      <div className="absolute -translate-x-1/2 -translate-y-1/2" style={atHub(192, 0)}>
        <div className="int-breathe">
          <Picture full />
        </div>
      </div>
      <p className={`${LABEL} absolute -translate-x-1/2 whitespace-nowrap`} style={atHub(192, 78)}>The evidence</p>
    </div>
    </>
  );
}

const WORK_ICONS = [IconSpark, IconGear, IconBolt, IconGem];

function AskDiagram() {
  return (
    <>
    <div className="mx-auto flex w-full max-w-[420px] flex-col items-center gap-6 lg:hidden">
      <p className={LABEL}>Visitor says</p>
      <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-2 text-[12px] font-medium tracking-[0.08em] text-black uppercase">
        Save does nothing
      </span>
      <Hub size={120} />
      <p className={LABEL}>The fix prompt</p>
    </div>
    <div className="js-int-hub absolute left-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block" style={{ top: HUB_TOP }}>
      <Hub size={HUB} />
    </div>
    <div className="js-int-around absolute inset-0 hidden lg:block">
      <div className="absolute flex w-[200px] -translate-y-1/2 flex-col items-end gap-3" style={{ right: "calc(50% + 140px)", top: HUB_TOP }}>
        <p className={LABEL}>Visitor says</p>
        <span className="int-float inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-2 text-[11px] font-medium tracking-[0.08em] text-black uppercase">
          <span className="grid size-4 place-items-center rounded-full border border-black/20 text-[10px]">?</span>
          Save does nothing
        </span>
        <span className={`${CHIP} gap-2 px-3 py-1.5 text-[10px] tracking-[0.14em] uppercase`}>
          On the site
          <span className="size-1.5 rounded-full bg-accent-muted" />
        </span>
      </div>
      <span className="absolute h-px w-9 -translate-y-1/2 bg-black/20" style={{ right: "calc(50% + 94px)", top: HUB_TOP }} />
      <span className="int-flow-dot absolute z-[1] size-[6px] rounded-full bg-[#868686]" style={{ ...atHub(-130, 0), ["--dx" as string]: "36px" }} />
      <span className="absolute h-px w-9 -translate-y-1/2 bg-black/20" style={atHub(94, 0)} />
      <span className="int-flow-dot absolute z-[1] size-[6px] rounded-full bg-[#868686]" style={{ ...atHub(130, 0), ["--dx" as string]: "-36px" }} />
      <div className="absolute w-[168px] -translate-y-1/2 rounded-2xl border border-black/10 bg-white p-4 shadow-[0_16px_40px_rgba(0,0,0,0.04)]" style={{ left: "calc(50% + 130px)", top: HUB_TOP }}>
        <p className={`${LABEL} leading-[1.35]`}>The fix prompt</p>
        <div className="mt-4 flex gap-2">
          {WORK_ICONS.map((Icon, index) => (
            <span key={index} className="grid size-8 place-items-center rounded-full border border-black/10 text-black">
              <Icon />
            </span>
          ))}
        </div>
        <span className="mt-4 inline-flex rounded-full border border-black/10 px-2.5 py-1 text-[9px] font-bold tracking-[0.12em] text-black uppercase">
          {integrations.cta}
        </span>
      </div>
    </div>
    </>
  );
}

const DIAGRAMS = [OrbitDiagram, SystemsDiagram, PictureDiagram, AskDiagram];

export function IntegrationsSection() {
  const rootRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const lenis = useLenis();

  useLayoutEffect(() => {
    const root = rootRef.current;
    const pin = pinRef.current;
    if (!root || !pin) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    if (reduce || !desktop) return;

    const steps = gsap.utils.toArray<HTMLElement>(".js-int-step", root);
    const rails = gsap.utils.toArray<HTMLButtonElement>(".js-int-rail", root);
    const paint = (progress: number) => {
      const active = Math.min(steps.length - 1, Math.floor(progress * steps.length));
      rails.forEach((button, i) => {
        const fill = Math.max(0, Math.min(1, progress * steps.length - i));
        button.style.color = i === active || fill >= 1 ? "#000000" : "rgba(39,39,39,0.3)";
        const mark = button.querySelector<HTMLElement>("[data-rail-fill]");
        if (mark) mark.style.transform = `scaleY(${fill})`;
        if (i === active) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      });
    };

    const copies = steps.map((step) => step.querySelector<HTMLElement>(".js-int-copy"));
    const arounds = steps.map((step) => step.querySelector<HTMLElement>(".js-int-around"));
    const orbitNodes = root.querySelector<HTMLElement>(".js-orbit-node");
    const orbitLines = root.querySelector<HTMLElement>(".js-orbit-line");
    const sideLeft = root.querySelector<HTMLElement>(".js-side-left");
    const sideRight = root.querySelector<HTMLElement>(".js-side-right");
    const sysExtra = gsap.utils.toArray<HTMLElement>(".js-sys-extra", root);

    root.dataset.integrationsPin = "true";
    void root.offsetHeight;
    gsap.set(copies, { autoAlpha: (index: number) => (index === 0 ? 1 : 0) });
    gsap.set(arounds, { autoAlpha: (index: number) => (index === 0 ? 1 : 0) });
    gsap.set(sideLeft, { x: 120, autoAlpha: 0 });
    gsap.set(sideRight, { x: -120, autoAlpha: 0 });
    gsap.set(sysExtra, { autoAlpha: 0 });
    gsap.set(steps.slice(1).map((step) => step.querySelector(".js-int-hub")), { autoAlpha: 0 });
    paint(0);

    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: "+=400%",
        pin,
        scrub: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          paint(self.progress);
        },
      },
    });

    /* Titles swap with a short fade. Leaving the first step, the circles
       fade and then the lines. Entering the second, both sides travel out
       from the hub together. Later steps just fade. */
    timeline.to({}, { duration: steps.length });
    steps.forEach((step, index) => {
      if (index === 0) return;
      const prevCopy = copies[index - 1];
      const nextCopy = copies[index];
      timeline
        .to(prevCopy, { autoAlpha: 0, duration: 0.04 }, index - 0.045)
        .to(nextCopy, { autoAlpha: 1, duration: 0.04 }, index - 0.005);

      if (index === 1 && orbitNodes && orbitLines && sideLeft && sideRight) {
        timeline
          .to(orbitNodes, { autoAlpha: 0, duration: 0.045 }, index - 0.09)
          .to(orbitLines, { autoAlpha: 0, duration: 0.035 }, index - 0.04)
          .to(arounds[index], { autoAlpha: 1, duration: 0.01 }, index - 0.02)
          .to(sideLeft, { x: 0, autoAlpha: 1, duration: 0.06, ease: "power2.out" }, index - 0.015)
          .to(sideRight, { x: 0, autoAlpha: 1, duration: 0.06, ease: "power2.out" }, index - 0.015)
          .to(sysExtra, { autoAlpha: 1, duration: 0.04 }, index - 0.01);
        return;
      }

      timeline
        .to(arounds[index - 1], { autoAlpha: 0, duration: 0.045 }, index - 0.045)
        .to(arounds[index], { autoAlpha: 1, duration: 0.045 }, index - 0.005);
    });

    triggerRef.current = timeline.scrollTrigger ?? null;

    return () => {
      triggerRef.current = null;
      delete root.dataset.integrationsPin;
      timeline.scrollTrigger?.kill();
      timeline.kill();
    };
  }, []);

  const jump = (index: number) => {
    const root = rootRef.current;
    if (!root) return;
    const trigger = triggerRef.current;
    const start = trigger?.start ?? root.getBoundingClientRect().top + window.scrollY;
    const travel = trigger ? trigger.end - trigger.start : Math.max(root.offsetHeight - window.innerHeight, 0);
    const top = start + Math.max(travel, 0) * ((index + 0.5) / integrations.steps.length);
    if (lenis) lenis.scrollTo(top, { duration: 1.05, force: true });
    else window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <section id="loop" ref={rootRef} aria-label={integrations.eyebrow} className="relative bg-white">
      <div ref={pinRef} className="js-int-pin relative flex items-center" style={{ background: STAGE }}>
        <div className="mx-auto w-full max-w-[1440px] px-[24px] py-20 md:px-[48px] lg:px-[70px] lg:py-0">
          <div className="js-int-frame relative">
            {integrations.steps.map((step, index) => {
              const Diagram = DIAGRAMS[index];
              return (
                <article key={step.number} className="js-int-step relative mb-16 grid gap-8 last:mb-0 md:mb-24 md:gap-10 lg:mb-0">
                  <div className="js-int-copy">
                    <Copy number={step.number} title={step.title} body={step.body} cta={index === 3} />
                  </div>
                  <div className="js-int-diagram">
                    <Diagram />
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <ol className="absolute right-7 bottom-1 hidden flex-col lg:flex">
          {integrations.steps.map((step, index) => (
            <li key={step.number}>
              <button
                type="button"
                className="js-int-rail relative flex h-[112px] w-8 items-start justify-end pr-3 text-[12px] leading-none font-normal tracking-normal text-[#272727]/30"
                style={{ color: index === 0 ? "#000000" : "rgba(39,39,39,0.3)" }}
                aria-current={index === 0 ? "true" : undefined}
                aria-label={`${step.number}. ${step.title.join(" ")}`}
                onClick={() => jump(index)}
              >
                {step.number}
                <span className="absolute top-1 right-0 block h-24 w-0.5 overflow-hidden rounded-full bg-[#e6e6e6]">
                  <span data-rail-fill className="block h-full w-full origin-top bg-black" style={{ transform: "scaleY(0)" }} />
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

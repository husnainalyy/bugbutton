import type { CSSProperties } from "react";
import { ARROW, HandArrow } from "@/components/ui/hand-arrow";

export type Spot = { x: number; y: number; width: number; height: number };

const PAD = 8;
const LABEL = "absolute h-[38px] rounded-full px-4 text-[17px] leading-[38px] font-bold whitespace-nowrap";
const LABEL_ROOM = 150; // the longest label and a margin

/** Darkens everything around the thing to press. It lies in the window, whose place it needs. */
export function Spotlight({ spot, within }: { spot: Spot; within: Spot }) {
  const style: CSSProperties = { left: spot.x - within.x - PAD, top: spot.y - within.y - PAD, width: spot.width + PAD * 2, height: spot.height + PAD * 2 };
  return <span aria-hidden="true" style={style} className="demo-spot pointer-events-none absolute rounded-[20px]" />;
}

/** The arrow and its words above the thing to press, with the tip just over it. */
export function DemoPointer({ spot, label }: { spot: Spot; label: string }) {
  const middle = spot.x + spot.width / 2;
  const flip = middle < window.innerWidth / 2 - 40; // from the side with more room
  const left = middle - ARROW.width * (flip ? 1 - ARROW.tipX : ARROW.tipX);
  const top = spot.y - ARROW.height * ARROW.tipY - 6;
  const beside = flip ? left + ARROW.width + LABEL_ROOM < window.innerWidth : left > LABEL_ROOM;
  const place = beside ? `top-[22px] ${flip ? "left-[97%]" : "right-[97%]"}` : `-top-[36px] ${flip ? "right-0" : "left-0"}`;
  return (
    <div aria-hidden="true" className="demo-pointer pointer-events-none fixed top-0 left-0 z-10 text-black" style={{ translate: `${left}px ${top}px`, width: ARROW.width }}>
      <div className="demo-nudge">
        <HandArrow flip={flip} />
        <span className={`${LABEL} ${place} ${flip ? "rotate-3" : "-rotate-3"} bg-black text-white ring-[3px] ring-white`}>{label}</span>
      </div>
    </div>
  );
}

const BACK_ROOM = 84; // where the Back button ends on a phone
const LENGTH = 130;

/** The same arrow, lying between Back and the next button. There it never covers what they are reading. */
export function ButtonPointer({ spot, label, dark }: { spot: Spot; label: string; dark: boolean }) {
  const scale = Math.min(window.innerWidth < 1024 ? 0.7 : 0.85, (spot.x - BACK_ROOM) / LENGTH);
  const left = spot.x - 8 - ARROW.width * ARROW.tipX;
  const top = spot.y + spot.height / 2 - ARROW.height * ARROW.tipY;
  return (
    <div
      aria-hidden="true"
      className={`demo-pointer pointer-events-none fixed top-0 left-0 z-10 [--arrow-back:transparent] ${dark ? "text-white" : "text-black"}`}
      style={{ translate: `${left}px ${top}px`, width: ARROW.width, height: ARROW.height, animationDelay: "1.5s" }}
    >
      <div className="demo-nudge-side h-full">
        <div style={{ rotate: "-20deg", scale, transformOrigin: `${ARROW.tipX * 100}% ${ARROW.tipY * 100}%` }}>
          <HandArrow />
        </div>
        <span className={`${LABEL} right-[96%] bottom-[-14px] -rotate-3 max-sm:hidden ${dark ? "bg-white text-black" : "bg-black text-white"}`}>{label}</span>
      </div>
    </div>
  );
}

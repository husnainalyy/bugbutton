import { cn } from "@/lib/utils";

/* Where the tip is, as a part of the width and height. Whoever places the arrow needs it. */
export const ARROW = { width: 132, height: 92, tipX: 0.95, tipY: 0.93 };

/** A hand-drawn arrow with one loop. It points down to the right, or with `flip` down to the left. */
export function HandArrow({ flip = false, className }: { flip?: boolean; className?: string }) {
  const line = "M6 46C28 14 88-4 93 27c3 20-14 52-28 45-17-9 9-41 38-38 19 2 31 14 39 31";
  const head = "M120 72c12 5 22 7 33 7-3-13-9-27-17-38";
  return (
    <svg aria-hidden="true" viewBox="0 0 160 84" width={ARROW.width} height={ARROW.height} preserveAspectRatio="none" fill="none" strokeLinecap="round" strokeLinejoin="round" className={cn("hand-arrow overflow-visible", className)} style={flip ? { scale: "-1 1" } : undefined}>
      {/* The wide line under it keeps the arrow readable on any background. */}
      {(["back", "front"] as const).map((layer) => (
        <g key={layer} stroke={layer === "back" ? "var(--arrow-back, #fff)" : "currentColor"} strokeWidth={layer === "back" ? 14 : 7}>
          <path d={line} pathLength={1} className="hand-arrow-line" />
          <path d={head} pathLength={1} className="hand-arrow-head" />
        </g>
      ))}
    </svg>
  );
}

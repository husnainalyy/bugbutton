"use client";

import { useEffect, useRef, type ReactNode, type Ref } from "react";

/* The drifting band nk uses for its logo and stats rows, measured on nk.studio:
   - a label sits to the left at 14px, with a mint slash
   - the strip drifts left at 40px per second, looping with no gap
   - items sit 80px apart, and the strip has 80px fades at both edges, 40px on phones
   The strip renders three copies, so it is always full while it moves one
   copy's width to loop. The fades are white, so the band sits on white sections. */

const DEFAULT_SPEED = 40; // px per second, leftward
const DEFAULT_GAP = 80; // px between items, and between copies

type MarqueeProps = {
  label: string;
  items: ReactNode[];
  gap?: number;
  speed?: number;
  /* Height of the strip. Pass a literal Tailwind class so it is generated. */
  stripClassName?: string;
};

function ItemSet({
  innerRef,
  hidden,
  items,
  gap,
}: {
  innerRef?: Ref<HTMLUListElement>;
  hidden?: boolean;
  items: ReactNode[];
  gap: number;
}) {
  return (
    <ul
      ref={innerRef}
      aria-hidden={hidden || undefined}
      role="list"
      className="flex w-max flex-none items-center"
      style={{ gap }}
    >
      {items.map((item, index) => (
        <li key={index} className="flex-none leading-none">
          {item}
        </li>
      ))}
    </ul>
  );
}

export function Marquee({
  label,
  items,
  gap = DEFAULT_GAP,
  speed = DEFAULT_SPEED,
  stripClassName = "h-[56px]",
}: MarqueeProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const firstSetRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const set = firstSetRef.current;
    if (!track || !set) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let offset = 0;
    let last = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const span = set.offsetWidth + gap; // one copy plus its trailing gap
      offset -= speed * dt;
      if (span > 0 && -offset >= span) offset += span;
      track.style.transform = `translate3d(${offset}px,0,0)`;
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [gap, speed]);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-[24px] px-[24px] md:px-[48px] lg:flex-row lg:items-center lg:gap-0 lg:px-[70px]">
      <div className="lg:min-w-[320px] lg:pr-0">
        <p className="shrink-0 text-pretty text-[14px] leading-[20px] tracking-[-0.28px] text-black lg:max-w-[260px]">
          <span className="text-[#20e7b7]">/ </span>
          {label}
        </p>
      </div>

      <div className={`relative min-w-0 overflow-x-clip overflow-y-visible ${stripClassName} lg:flex-1`}>
        <div role="region" aria-label={label} className="relative h-full w-full">
          <div
            ref={trackRef}
            className="absolute inset-y-0 left-0 flex w-max items-center will-change-transform"
            style={{ gap }}
          >
            <ItemSet innerRef={firstSetRef} items={items} gap={gap} />
            <ItemSet hidden items={items} gap={gap} />
            <ItemSet hidden items={items} gap={gap} />
          </div>
        </div>

        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[40px] bg-white md:w-[80px] backdrop-blur-[3px]"
          style={{
            maskImage: "linear-gradient(to left, transparent, black)",
            WebkitMaskImage: "linear-gradient(to left, transparent, black)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-[40px] bg-white md:w-[80px] backdrop-blur-[3px]"
          style={{
            maskImage: "linear-gradient(to right, transparent, black)",
            WebkitMaskImage: "linear-gradient(to right, transparent, black)",
          }}
        />
      </div>
    </div>
  );
}

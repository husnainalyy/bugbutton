"use client";

import gsap from "gsap";
import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { softOut } from "@/lib/ease";

/* nk's custom cursor: a 42px frosted disc that follows the pointer (lerp 0.1),
   with a mint slash that trails it (lerp 0.14). It hides over links and buttons,
   and grows to 102px with a PLAY marquee over [data-custom-cursor-expand]. Desktop
   with a fine pointer only, and not under reduced motion. */
const ENABLED_QUERY = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const LERP = 0.1;
const SLASH_LERP = 0.14;
const PLAY_LABEL = "PLAY";
const PLAY_COPIES = 8;
const PLAY_DURATION_S = 12;
const PLAY_GAP_PX = 12;
const PLAY_TRACK_WIDTH_PX = 260;
const KEEP_ATTR = "data-custom-cursor-keep";
const EXPAND_ATTR = "data-custom-cursor-expand";
const HIDE_SELECTOR =
  '[data-custom-cursor-hide],a[href],button,input,textarea,select,summary,label[for],[role="button"],[role="link"],[role="tab"],[role="menuitem"],[role="option"],[role="switch"],[role="checkbox"]';
const PLAY_MASK = "radial-gradient(circle at 50% 50%, transparent 16px, #000 24px)";

const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;

function toElement(target: EventTarget | null): Element | null {
  if (target instanceof Element) return target;
  if (target instanceof Node) return target.parentElement;
  return null;
}

function isHidden(target: EventTarget | null) {
  const el = toElement(target);
  return !!el && !el.closest(`[${KEEP_ATTR}]`) && el.closest(HIDE_SELECTOR) !== null;
}

function isExpanded(target: EventTarget | null) {
  const el = toElement(target);
  return !!el && el.closest(`[${EXPAND_ATTR}]`) !== null;
}

function subscribeEnabled(callback: () => void) {
  const fine = window.matchMedia(ENABLED_QUERY);
  const reduced = window.matchMedia(REDUCED_QUERY);
  fine.addEventListener("change", callback);
  reduced.addEventListener("change", callback);
  return () => {
    fine.removeEventListener("change", callback);
    reduced.removeEventListener("change", callback);
  };
}

function getEnabled() {
  return window.matchMedia(ENABLED_QUERY).matches && !window.matchMedia(REDUCED_QUERY).matches;
}

function PlayLabels() {
  return (
    <div className="flex shrink-0" style={{ gap: PLAY_GAP_PX, paddingRight: PLAY_GAP_PX }}>
      {Array.from({ length: PLAY_COPIES }, (_, index) => (
        <span key={index} className="text-[12px] leading-[18px] font-bold text-black">
          {PLAY_LABEL}
        </span>
      ))}
    </div>
  );
}

function PlayTrack({ reverse }: { reverse?: boolean }) {
  return (
    <div className={`flex w-max ${reverse ? "custom-cursor-play-track custom-cursor-play-track-reverse" : "custom-cursor-play-track"}`}>
      <PlayLabels />
      <PlayLabels />
    </div>
  );
}

function PlayRow({ edge }: { edge: "top" | "bottom" }) {
  const isTop = edge === "top";
  return (
    <div
      className={`absolute left-1/2 origin-center ${isTop ? "[clip-path:inset(0_0_0_50%)]" : "[clip-path:inset(0_50%_0_0)]"}`}
      style={{
        top: isTop ? "40%" : undefined,
        bottom: isTop ? undefined : "40%",
        width: PLAY_TRACK_WIDTH_PX,
        transform: "translateX(-50%) rotate(-70deg)",
      }}
    >
      <PlayTrack reverse={!isTop} />
    </div>
  );
}

export function CustomCursor() {
  const enabled = useSyncExternalStore(subscribeEnabled, getEnabled, () => false);
  const cursorRef = useRef<HTMLDivElement>(null);
  const slashRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    const slash = slashRef.current;
    if (!enabled || !cursor || !slash) return;

    const target = { x: 0, y: 0 };
    const disc = { x: 0, y: 0 };
    const mark = { x: 0, y: 0 };
    let active = false;
    let hidden = false;
    let expanded = false;
    let fade: gsap.core.Tween | undefined;

    gsap.set(cursor, { opacity: 0, x: 0, y: 0, xPercent: -50, yPercent: -50, force3D: true });
    gsap.set(slash, { x: 0, y: 0, force3D: true });

    const paint = () => {
      gsap.set(cursor, { x: disc.x, y: disc.y, force3D: true });
      gsap.set(slash, { x: mark.x - disc.x, y: mark.y - disc.y, force3D: true });
    };
    const tick = () => {
      if (!active) return;
      disc.x = lerp(disc.x, target.x, LERP);
      disc.y = lerp(disc.y, target.y, LERP);
      mark.x = lerp(mark.x, target.x, SLASH_LERP);
      mark.y = lerp(mark.y, target.y, SLASH_LERP);
      paint();
    };
    const fadeTo = (opacity: number) => {
      fade?.kill();
      fade = gsap.to(cursor, { opacity, duration: 0.42, ease: softOut });
    };
    const setExpanded = (next: boolean) => {
      expanded = next;
      cursor.toggleAttribute("data-expanded", next);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      target.x = event.clientX;
      target.y = event.clientY;
      const nextHidden = isHidden(event.target);
      const nextExpanded = isExpanded(event.target);
      if (!active) {
        active = true;
        disc.x = mark.x = target.x;
        disc.y = mark.y = target.y;
        paint();
        hidden = nextHidden;
        setExpanded(nextExpanded);
        fadeTo(hidden ? 0 : 1);
        return;
      }
      if (nextHidden !== hidden) {
        hidden = nextHidden;
        fadeTo(hidden ? 0 : 1);
      }
      if (nextExpanded !== expanded) setExpanded(nextExpanded);
    };

    const onLeave = (event: PointerEvent) => {
      if (event.relatedTarget !== null || !active) return;
      active = false;
      hidden = false;
      setExpanded(false);
      fadeTo(0);
    };

    gsap.ticker.add(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      gsap.ticker.remove(tick);
      fade?.kill();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cursor.removeAttribute("data-expanded");
      gsap.set(cursor, { clearProps: "opacity,transform" });
      gsap.set(slash, { clearProps: "transform" });
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="group pointer-events-none fixed top-0 left-0 z-[10050] flex size-[42px] items-center justify-center rounded-[24px] bg-gray-100/40 opacity-0 backdrop-blur-[20px] transition-[width,height] duration-[0.72s] ease-[var(--ease-soft)] will-change-transform data-[expanded]:size-[102px]"
    >
      <div
        className="absolute inset-0 overflow-hidden rounded-[inherit] opacity-0 transition-opacity duration-[0.72s] ease-[var(--ease-soft)] group-data-[expanded]:opacity-100"
        style={
          {
            maskImage: PLAY_MASK,
            WebkitMaskImage: PLAY_MASK,
            "--custom-cursor-play-duration": `${PLAY_DURATION_S}s`,
          } as CSSProperties
        }
      >
        <PlayRow edge="top" />
        <PlayRow edge="bottom" />
      </div>
      <span ref={slashRef} className="will-change-transform">
        <span className="relative z-10 flex size-[20px] items-center justify-center overflow-hidden rounded-full bg-accent-muted scale-200 transition-all duration-[0.72s] ease-[var(--ease-soft)] [clip-path:circle(1px_at_50%_50%)] group-data-[expanded]:scale-100 group-data-[expanded]:bg-transparent group-data-[expanded]:[clip-path:circle(8px_at_50%_50%)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logos/bugbutton-mark.svg" alt="" width={14} height={18} className="h-[14px] w-auto shrink-0" />
        </span>
      </span>
    </div>
  );
}

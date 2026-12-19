"use client";

/* eslint-disable @next/next/no-img-element */
import gsap from "gsap";
import { type CSSProperties, Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { SplitWords } from "@/components/landing/motion/SplitWords";
import { voices } from "@/components/landing/content/voices";
import { softOut } from "@/lib/ease";
import { revealWords } from "@/lib/reveal";
import { layoutStrip, loopDelta, mod, placeStrip, placeTexts, type StripLayout, VISIBLE_STEPS } from "./carousel";

/* nk's "leader_voices" slice, ported from its markup and bundle. A gray (#f7f7f7)
   band with the trama grid across the top. A heading, then a logo strip, a quote,
   and an avatar strip, with the person's name under it. The strips loop on their
   own: each avatar's ring fills for six seconds and the carousel steps on, pausing
   while the pointer is over it or it is being dragged. */

const GUTTERS = "mx-auto w-full max-w-[1440px] px-[24px] md:px-[48px] lg:px-[70px]";

const GRAY = "#f7f7f7"; // nk's gray-50
const TRAMA_FADE = "linear-gradient(180deg, #000 0%, #000 50%, transparent 100%)";
const TRAMA_EDGES = "linear-gradient(90deg, transparent 0%, #000 30%, #000 70%, transparent 100%)";
const STRIP_EDGES = "linear-gradient(to right, transparent, #000 20%, #000 80%, transparent)";

/* nk's durations, in seconds. */
const AUTOPLAY = 6; // the ring fills over this long
const PAUSE_BEFORE_STEP = 0.42; // then the carousel waits this long before it steps on
const STEP = 0.72; // one step of the strips

const RING = 2 * Math.PI * 34.5;
const LOGO_WIDTH = 86;
const LOGO_GAP = 252;
const LOGO_FAN = -86;
const AVATAR_WIDTH = 61;
const AVATAR_GAP = 320;
const PX_PER_STEP = 381; // how far a drag moves the strip, per step
const FLING = 140; // how far a quick flick carries the strip on release
const DRAG_START_PX = 8;

const STUDIO_NAME = /BugButton/g;

type Drag = {
  id: number;
  startX: number;
  startY: number;
  startCenter: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  axis: "x" | "y" | null;
};

function maskStyle(image: string): CSSProperties {
  return {
    maskImage: image,
    WebkitMaskImage: image,
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskSize: "100% 100%",
    WebkitMaskSize: "100% 100%",
  };
}

/* Quotes that name the studio set that word in bold. */
function Quote({ text }: { text: string }) {
  return (
    <>
      {text.split(STUDIO_NAME).map((part, index) => (
        <Fragment key={index}>
          {index > 0 ? <span className="font-bold">BugButton</span> : null}
          {part}
        </Fragment>
      ))}
    </>
  );
}

export function VoicesSection() {
  const items = voices.items;
  const count = items.length;

  const blockRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const logoRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const avatarRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const ringRefs = useRef<(SVGCircleElement | null)[]>([]);
  const quoteRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const nameRefs = useRef<(HTMLDivElement | null)[]>([]);

  /* The settled testimonial. It drives aria-pressed and aria-hidden; GSAP drives everything visual. */
  const [active, setActive] = useState(0);

  /* The heading words rise in, and the carousel block fades up as it scrolls into view. */
  useLayoutEffect(() => {
    const heading = headingRef.current;
    const block = blockRef.current;
    if (!heading || !block) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const context = gsap.context(() => {
      revealWords(Array.from(heading.querySelectorAll<HTMLElement>(".js-s-word")), heading, "top 80%");
      gsap.fromTo(
        block,
        { opacity: 0, filter: "blur(8px)" },
        {
          opacity: 1,
          filter: "blur(0px)",
          ease: "none",
          scrollTrigger: { trigger: block, start: "top 90%", end: "top 50%", scrub: true },
        },
      );
    }, block);
    return () => context.revert();
  }, []);

  /* The carousel engine. It works on the DOM directly, because the strips move every
     frame. React only renders the markup and the aria state. */
  useEffect(() => {
    const root = carouselRef.current;
    if (!root || count < 2) return;
    const logoEls = logoRefs.current;
    const avatarEls = avatarRefs.current;
    const ringEls = ringRefs.current;
    const quoteEls = quoteRefs.current;
    const nameEls = nameRefs.current;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const logoLayout: StripLayout = layoutStrip(Array.from({ length: count }, () => LOGO_WIDTH), LOGO_GAP);
    const avatarLayout: StripLayout = layoutStrip(
      Array.from({ length: count }, () => AVATAR_WIDTH),
      AVATAR_GAP,
    );

    let center = 0; // the strips' position, in steps
    let inView = false;
    let held = false; // hovered or dragged: the autoplay waits
    let dragging = false;
    let suppressClick = false;
    let drag: Drag | null = null;
    let tween: gsap.core.Tween | null = null;
    let ring: gsap.core.Animation | null = null;
    const place = (position: number) => {
      center = position;
      placeStrip(logoEls, logoLayout, position, count, LOGO_FAN);
      placeStrip(avatarEls, avatarLayout, position, count);
      placeTexts(quoteEls, position, count);
      placeTexts(nameEls, position, count);
    };

    const setRing = (index: number, progress: number) => {
      ringEls.forEach((ringEl, i) => {
        if (!ringEl) return;
        gsap.set(ringEl, {
          strokeDasharray: RING,
          strokeDashoffset: RING * (1 - (i === index ? progress : 0)),
        });
      });
    };

    const step = (direction: number) => animateTo(Math.round(center) + direction);

    /* The autoplay: the active avatar's ring fills, then the carousel steps on. */
    const startRing = () => {
      ring?.kill();
      ring = null;
      const shown = mod(Math.round(center), count); // the testimonial at the centre
      setRing(shown, 0);
      if (!inView || tween) return;
      if (reduced) {
        setRing(shown, 1);
        ring = gsap.delayedCall(AUTOPLAY, () => step(1));
      } else {
        const target = ringEls[shown];
        if (target) {
          const tl = gsap.timeline();
          tl.fromTo(
            target,
            { strokeDasharray: RING, strokeDashoffset: RING },
            { strokeDashoffset: 0, duration: AUTOPLAY, ease: "none" },
          );
          tl.add(() => step(1), `+=${PAUSE_BEFORE_STEP}`);
          ring = tl;
        }
      }
      if (held) ring?.pause();
    };

    /* Moves the strips to `target` (a continuous position) and settles on its testimonial. */
    function animateTo(target: number) {
      tween?.kill();
      tween = null;
      ring?.kill();
      ring = null;
      const settle = () => {
        place(target);
        setActive(mod(Math.round(target), count));
        startRing();
      };
      if (reduced || Math.abs(target - center) < 1e-4) {
        place(target);
        settle();
        return;
      }
      const proxy = { value: center };
      tween = gsap.to(proxy, {
        value: target,
        duration: STEP,
        ease: softOut,
        onUpdate: () => place(proxy.value),
        onComplete: () => {
          tween = null;
          settle();
        },
      });
    }

    const goTo = (index: number) => animateTo(center + loopDelta(index, center, count));

    const hold = (on: boolean) => {
      held = on;
      if (on) ring?.pause();
      else ring?.resume();
    };

    const onEnter = () => {
      if (canHover) hold(true);
    };
    const onLeave = () => {
      if (canHover && !dragging) hold(false);
    };

    const onDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      suppressClick = false;
      drag = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startCenter: center,
        lastX: event.clientX,
        lastTime: performance.now(),
        velocity: 0,
        axis: null,
      };
      window.addEventListener("pointermove", onMove, { passive: false });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    };

    const onMove = (event: PointerEvent) => {
      const d = drag;
      if (!d || event.pointerId !== d.id) return;
      if (d.axis === null) {
        const dx = event.clientX - d.startX;
        const dy = event.clientY - d.startY;
        if (Math.hypot(dx, dy) < DRAG_START_PX) return;
        d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (d.axis === "x") {
          dragging = true;
          suppressClick = true;
          root.setAttribute("data-dragging", "");
          tween?.kill();
          tween = null;
          hold(true);
          d.startX = event.clientX;
          d.startCenter = center;
        }
      }
      if (d.axis !== "x") return;
      event.preventDefault();
      const now = performance.now();
      const dt = now - d.lastTime;
      if (dt > 0 && dt < 64) d.velocity = (event.clientX - d.lastX) / dt;
      d.lastX = event.clientX;
      d.lastTime = now;
      place(d.startCenter - (event.clientX - d.startX) / PX_PER_STEP);
    };

    const onUp = (event: PointerEvent) => {
      const d = drag;
      if (!d || event.pointerId !== d.id) return;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      drag = null;
      root.removeAttribute("data-dragging");
      if (d.axis !== "x") return;
      dragging = false;
      hold(canHover && root.matches(":hover"));
      const travel = event.clientX - d.startX;
      animateTo(Math.round(d.startCenter - travel / PX_PER_STEP - (FLING * d.velocity) / PX_PER_STEP));
    };

    /* A drag should not also count as a click on the logo or avatar under the pointer. */
    const onClickCapture = (event: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        step(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(-1);
      }
    };

    const onResize = () => place(center);

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        startRing();
      },
      { threshold: 0.35 },
    );

    const clickHandlers: [HTMLElement, () => void][] = [];
    for (let index = 0; index < count; index++) {
      const handler = () => goTo(index);
      for (const el of [logoEls[index], avatarEls[index]]) {
        if (!el) continue;
        el.addEventListener("click", handler);
        clickHandlers.push([el, handler]);
      }
    }

    root.addEventListener("mouseenter", onEnter);
    root.addEventListener("mouseleave", onLeave);
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("click", onClickCapture, true);
    root.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    observer.observe(root);

    place(0);
    quoteEls.forEach((el, i) => {
      if (el) gsap.set(el, { opacity: i === 0 ? 1 : 0 });
    });
    nameEls.forEach((el, i) => {
      if (el) gsap.set(el, { opacity: i === 0 ? 1 : 0 });
    });
    setRing(0, 0);

    return () => {
      observer.disconnect();
      tween?.kill();
      ring?.kill();
      root.removeEventListener("mouseenter", onEnter);
      root.removeEventListener("mouseleave", onLeave);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("click", onClickCapture, true);
      root.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      for (const [el, handler] of clickHandlers) el.removeEventListener("click", handler);
    };
  }, [count]);

  return (
    <>
      <div className="relative w-full text-black" style={{ backgroundColor: GRAY }}>
        <section id="examples" className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 max-h-[500px] w-full"
            style={maskStyle(TRAMA_FADE)}
          >
            <img
              src="/svgs/trama.svg"
              alt=""
              width={1440}
              height={520}
              loading="lazy"
              decoding="async"
              className="h-auto max-h-[500px] w-full object-cover opacity-50 mix-blend-multiply"
              style={maskStyle(TRAMA_EDGES)}
            />
          </div>

          <div className="relative flex flex-col items-center">
            <div aria-hidden="true" className="h-[100px] w-full shrink-0 md:h-[120px]" />

            <div className={GUTTERS}>
              <h2
                ref={headingRef}
                className="mx-auto w-full max-w-[1024px] text-center text-[40px] leading-[36px] font-medium tracking-[-0.02em] text-balance text-black md:text-[72px] md:leading-[68px] lg:text-[100px] lg:leading-[90px]"
              >
                <SplitWords
                  text={voices.title}
                  suffix={<span className="text-accent-muted">{voices.titleAccent}</span>}
                />{" "}
                <span className="text-[#d2d2d2]">
                  <SplitWords text={voices.titleSecondary} />
                </span>
              </h2>
            </div>

            <div aria-hidden="true" className="h-[56px] w-full shrink-0 md:h-[100px]" />

            <div ref={blockRef} className="w-full">
              <div
                ref={carouselRef}
                tabIndex={0}
                aria-roledescription="carousel"
                aria-label={voices.title}
                className="relative w-full cursor-grab touch-pan-y overscroll-x-contain select-none data-[dragging]:cursor-grabbing data-[dragging]:[&_*]:cursor-grabbing data-[dragging]:[&_button]:transition-none"
              >
                <div className={GUTTERS}>
                  <div className="relative w-full overflow-hidden" style={maskStyle(STRIP_EDGES)}>
                    <div className="relative h-11 w-full lg:h-7">
                      {items.map((item, index) => {
                        const hidden = Math.abs(loopDelta(index, active, count)) > VISIBLE_STEPS;
                        return (
                          <button
                            key={item.logo.alt}
                            ref={(el) => {
                              logoRefs.current[index] = el;
                            }}
                            type="button"
                            aria-label={item.logo.alt}
                            aria-pressed={index === active}
                            aria-hidden={hidden}
                            tabIndex={hidden ? -1 : undefined}
                            className="absolute top-0 left-1/2 flex h-full cursor-pointer items-center justify-center will-change-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
                            style={{ width: LOGO_WIDTH, opacity: 0, visibility: "hidden" }}
                          >
                            <span className="text-[15px] leading-none font-medium tracking-[-0.03em] whitespace-nowrap text-black">
                              {item.logo.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div aria-hidden="true" className="h-[48px] w-full shrink-0" />

                <div className={GUTTERS}>
                  <div
                    className="relative mx-auto grid w-full max-w-[540px]"
                    aria-live="polite"
                  >
                    {items.map((item, index) => (
                      <p
                        key={item.logo.alt}
                        ref={(el) => {
                          quoteRefs.current[index] = el;
                        }}
                        aria-hidden={index !== active}
                        className={`col-start-1 row-start-1 self-center text-center text-[16px] leading-[22px] tracking-[-0.02em] text-balance text-black ${
                          index === 0 ? "opacity-100" : "pointer-events-none opacity-0"
                        }`}
                      >
                        <Quote text={item.quote} />
                      </p>
                    ))}
                  </div>
                </div>

                <div aria-hidden="true" className="h-[48px] w-full shrink-0" />

                <div className={GUTTERS}>
                  <div className="relative w-full overflow-hidden py-[13px]" style={maskStyle(STRIP_EDGES)}>
                    <div className="relative w-full" style={{ height: AVATAR_WIDTH }}>
                      {items.map((item, index) => {
                        const hidden = Math.abs(loopDelta(index, active, count)) > VISIBLE_STEPS;
                        return (
                          <button
                            key={item.author.name}
                            ref={(el) => {
                              avatarRefs.current[index] = el;
                            }}
                            type="button"
                            aria-label={item.author.name}
                            aria-pressed={index === active}
                            aria-hidden={hidden}
                            tabIndex={hidden ? -1 : undefined}
                            className="absolute top-0 left-1/2 h-full cursor-pointer will-change-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
                            style={{ opacity: 0, visibility: "hidden" }}
                          >
                            <div
                              className="relative shrink-0 overflow-hidden rounded-full"
                              style={{ width: AVATAR_WIDTH, height: AVATAR_WIDTH }}
                            >
                              <img
                                src={item.author.image.src}
                                alt=""
                                draggable={false}
                                loading="lazy"
                                decoding="async"
                                className="absolute inset-0 size-full object-cover"
                              />
                              <span aria-hidden="true" className="absolute inset-0 bg-black mix-blend-color" />
                            </div>
                            <svg
                              aria-hidden="true"
                              className="pointer-events-none absolute top-1/2 left-1/2 z-[1] origin-center -translate-x-1/2 -translate-y-1/2 -rotate-90 overflow-visible text-accent-muted"
                              width={71}
                              height={71}
                              viewBox="0 0 71 71"
                              fill="none"
                            >
                              <circle
                                ref={(el) => {
                                  ringRefs.current[index] = el;
                                }}
                                cx={35.5}
                                cy={35.5}
                                r={34.5}
                                stroke="currentColor"
                                strokeWidth={2}
                                fill="none"
                                strokeDasharray={RING}
                                strokeDashoffset={RING}
                              />
                            </svg>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="relative mx-auto grid w-[255px] text-center" aria-live="polite">
                  {items.map((item, index) => (
                    <div
                      key={item.author.name}
                      ref={(el) => {
                        nameRefs.current[index] = el;
                      }}
                      aria-hidden={index !== active}
                      className={`col-start-1 row-start-1 flex w-full flex-col items-center self-center ${
                        index === 0 ? "opacity-100" : "pointer-events-none opacity-0"
                      }`}
                    >
                      <p className="w-full text-[16px] leading-[22px] tracking-[-0.02em] text-black">
                        {item.author.name}
                      </p>
                      <p className="w-full text-[14px] leading-[20px] tracking-[-0.02em] text-black/50">
                        {item.author.role}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div aria-hidden="true" className="h-[100px] w-full shrink-0 md:h-[120px]" />
          </div>
        </section>
      </div>
    </>
  );
}

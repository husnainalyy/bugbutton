"use client";

import gsap from "gsap";
import { useLayoutEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { HandArrow } from "@/components/ui/hand-arrow";
import { home } from "@/components/landing/content/home";
import { DEMO_HREF, preloadDemo } from "@/components/landing/demo/Demo";
import { softOut } from "@/lib/ease";
import { groupLines } from "@/lib/split-lines";
import HeroBackground from "./HeroBackground";

export function Hero({ signedIn }: { signedIn: boolean }) {
  const rootRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const paragraph = root.querySelector<HTMLElement>("[data-hero-paragraph]");
    const cta = root.querySelector<HTMLElement>("[data-hero-cta]");
    const original = paragraph?.textContent ?? "";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lines = paragraph ? groupLines(paragraph) : [];

    if (reduce) {
      return () => {
        if (paragraph) paragraph.textContent = original;
      };
    }

    const context = gsap.context(() => {
      gsap.fromTo(
        ".js-word",
        { opacity: 0, yPercent: 100, rotate: 10, y: "0.2em" },
        {
          opacity: 1,
          yPercent: 0,
          rotate: 0,
          y: 0,
          duration: 0.6,
          stagger: 0.07,
          delay: 0.05,
          ease: softOut,
          transformOrigin: "0% 100%",
        },
      );
      if (lines.length) {
        gsap.fromTo(
          lines,
          { opacity: 0, yPercent: 100, rotate: 10 },
          {
            opacity: 1,
            yPercent: 0,
            rotate: 0,
            duration: 0.42,
            stagger: 0.07,
            delay: 0.2,
            ease: softOut,
            transformOrigin: "0% 100%",
          },
        );
      }
      if (cta) {
        gsap.fromTo(
          cta,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.42, delay: 0.35, ease: softOut },
        );
      }
    }, root);

    return () => {
      context.revert();
      if (paragraph) paragraph.textContent = original;
    };
  }, []);

  return (
    /* nk's hero is a display_text slice: an h-lg spacer, then a
       content-container holding one py-[80px] box. The WebGL slot is
       centred on that box, full viewport width, behind the copy. */
    /* Layering inside this section (isolate makes it one stacking context):
       line one z-1, the WebGL slot z-2, line two / paragraph / CTA z-3.
       So the bar crosses over "We create" and passes behind "impact". */
    <section ref={rootRef} className="isolate relative w-full overflow-x-clip bg-white">
      <div aria-hidden className="h-[64px] w-full shrink-0 md:h-[80px] lg:h-[100px] short:h-[56px]" />
      <div className="mx-auto w-full max-w-[1440px] px-[24px] md:px-[48px] lg:px-[70px]">
        <div className="relative w-full py-[80px] short:py-[24px]">
          <HeroBackground />
          <div className="flex w-full flex-col items-center">
            <h1 className="w-full max-w-[980px] text-center text-[56px] leading-[48px] font-medium tracking-[0] text-black md:text-[120px] md:leading-[108px] short:text-[72px] short:leading-[64px] lg:text-[200px] lg:leading-[160px]">
              <span className="relative z-[1] block">
                <span className="js-word inline-block pb-[0.2em] -mb-[0.2em] whitespace-nowrap">
                  {home.hero.lineOne}
                </span>
              </span>
              <span className="relative z-[3] block">
                <span className="js-word inline-block pb-[0.2em] -mb-[0.2em] whitespace-nowrap">
                  {home.hero.lineTwo}
                  <span className="text-[#20e7b7]">.</span>
                </span>
              </span>
            </h1>

            {/* h-lg */}
            <div aria-hidden className="h-[64px] w-full shrink-0 md:h-[80px] lg:h-[100px] short:h-[24px]" />

            {/* On a phone the bar crosses these lines, so they get a soft white back. */}
            <p
              data-hero-paragraph
              className="relative z-[3] w-full max-w-[670px] text-center text-[16px] leading-[22px] tracking-[-0.02em] text-black max-md:bg-[radial-gradient(closest-side,rgb(255_255_255/85%)_60%,transparent)] lg:text-[18px] lg:leading-[25px]"
            >
              {home.hero.paragraph}
            </p>

            {/* h-xs */}
            <div aria-hidden className="h-[14px] w-full shrink-0 md:h-[18px] lg:h-[24px]" />

            <div data-hero-cta className="relative z-[3] grid justify-items-center gap-3 max-md:pt-2">
              <div className="relative flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
                <div aria-hidden="true" className="absolute top-[-46px] right-[calc(100%+6px)] hidden lg:block">
                  <span className="absolute top-[36px] right-[100%] -rotate-3 text-[18px] font-bold tracking-[-0.02em] whitespace-nowrap">See it work</span>
                  <HandArrow />
                </div>
                {/* Stopped here, so the smooth scrolling does not look for a section with this name. */}
                <Button href={DEMO_HREF} variant="ink" onPointerEnter={preloadDemo} onFocus={preloadDemo} onClick={(event) => event.stopPropagation()}>
                  {home.hero.demo}
                  <span aria-hidden="true">→</span>
                </Button>
                {signedIn ? null : (
                  <Button href={home.hero.ctaHref} variant="underline">
                    {home.hero.cta}
                  </Button>
                )}
              </div>
              <p className="text-[14px] leading-[20px] tracking-[-0.01em] text-[#545454]">{home.hero.demoNote}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

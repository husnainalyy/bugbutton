"use client";

import gsap from "gsap";
import { useLayoutEffect, useRef } from "react";
import { SplitWords } from "@/components/landing/motion/SplitWords";
import { impact } from "@/components/landing/content/impact";
import { Eyebrow } from "@/components/ui/eyebrow";
import { softOut } from "@/lib/ease";
import { REVEAL_STAGGER, TITLE_DURATION, revealWords } from "@/lib/reveal";
import { NetworkArt, ResultsArt, TeamsArt } from "./ImpactIllustrations";

const ART = { network: NetworkArt, results: ResultsArt, teams: TeamsArt };

/* The section under the statement video: a pill, a two-line heading, and three
   cards, each with a tag, an illustration, a title and a body. The heading words
   rise in and the cards stagger up, as the rest of the page does. */
export function ImpactSection() {
  const rootRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const heading = headingRef.current;
    const grid = gridRef.current;
    if (!root || !heading || !grid) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const words = Array.from(heading.querySelectorAll<HTMLElement>(".js-s-word"));
    const cards = Array.from(grid.querySelectorAll<HTMLElement>("[data-impact-card]"));
    const context = gsap.context(() => {
      revealWords(words, heading, "top 80%");
      gsap.fromTo(
        cards,
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: TITLE_DURATION,
          ease: softOut,
          stagger: REVEAL_STAGGER,
          scrollTrigger: { trigger: grid, start: "top 80%", once: true },
        },
      );
    }, root);

    return () => context.revert();
  }, []);

  return (
    <section id="how" ref={rootRef} className="relative w-full overflow-x-clip bg-white">
      <div className="mx-auto w-full max-w-[1440px] px-[24px] pt-[140px] pb-[40px] md:px-[48px] lg:px-[70px] lg:pt-[150px] lg:pb-[40px]">
        <Eyebrow>{impact.eyebrow}</Eyebrow>

        <h2
          ref={headingRef}
          className="mt-[32px] max-w-[980px] text-[40px] leading-[44px] font-medium tracking-[-0.03em] text-black md:text-[64px] md:leading-[68px] lg:text-[80px] lg:leading-[84px]"
        >
          <span className="block">
            <SplitWords text={impact.titleLineOne} />
          </span>
          <span className="block">
            <SplitWords
              text={impact.titleLineTwo}
              suffix={<span className="text-accent-muted">.</span>}
            />
          </span>
        </h2>

        <div
          ref={gridRef}
          className="mt-[56px] grid grid-cols-1 gap-[16px] md:grid-cols-3 lg:mt-[72px] lg:gap-[20px]"
        >
          {impact.cards.map((card) => {
            const Art = ART[card.art];
            return (
              <article
                key={card.title}
                data-impact-card
                className="flex flex-col gap-[24px] rounded-[12px] border border-black/10 bg-white p-[16px] md:p-[20px]"
              >
                <span className="inline-flex w-fit items-center rounded-full border border-black/10 px-3 py-[7px] text-[11px] leading-none font-medium tracking-[0.16em] text-black uppercase">
                  {card.tag}
                </span>
                <Art />
                <div className="px-[4px] pb-[8px]">
                  <h3 className="text-[24px] leading-[28px] font-medium tracking-[-0.02em] text-black">
                    {card.title}
                  </h3>
                  <p className="mt-[12px] text-[16px] leading-[24px] tracking-[-0.02em] text-black/70">
                    {card.body}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

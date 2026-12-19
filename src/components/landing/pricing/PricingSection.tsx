"use client";

import gsap from "gsap";
import { useLayoutEffect, useRef } from "react";
import { pricing } from "@/components/landing/content/pricing";
import { SplitWords } from "@/components/landing/motion/SplitWords";
import { Eyebrow } from "@/components/ui/eyebrow";
import { PricingPicker } from "@/components/ui/pricing-section-1";
import type { Owner } from "@/lib/billing/offer";
import { softOut } from "@/lib/ease";
import { revealWords } from "@/lib/reveal";

/** The mint light comes from the top edge and fades to white behind the choices. */
const STAGE = "radial-gradient(125% 125% at 50% 90%, #ffffff 42%, rgba(32,231,183,0.75) 100%)";

export function PricingSection({ owner }: { owner: Owner | null }) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const section = root.current;
    if (!section) return;
    const media = gsap.matchMedia(section);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const title = section.querySelector("h2");
      if (title) revealWords(Array.from(title.querySelectorAll(".js-s-word")), title);
      const items = section.querySelectorAll(".js-price-item");
      gsap.fromTo(
        items,
        { opacity: 0, y: 22 },
        { opacity: 1, y: 0, duration: 0.6, ease: softOut, stagger: 0.06, scrollTrigger: { trigger: items[0], start: "top 85%", once: true } },
      );
    });
    return () => media.revert();
  }, []);

  return (
    <section id="pricing" ref={root} className="scroll-mt-[90px] px-3 py-[40px] md:px-5 md:py-[60px]">
      <div className="mx-auto max-w-[1400px] rounded-[32px] border border-black/10 px-5 py-[64px] md:px-12 md:py-[96px]" style={{ backgroundImage: STAGE, backgroundOrigin: "border-box" }}>
        <div className="mx-auto max-w-[760px] text-center">
          <Eyebrow>{pricing.eyebrow}</Eyebrow>
          <h2 className="mt-7 text-[40px] leading-[1.02] font-medium tracking-[-0.03em] text-balance text-black md:text-[56px] lg:text-[68px]">
            <SplitWords text={pricing.title} suffix="." />
          </h2>
          <p className="mt-5 text-[18px] leading-[26px] tracking-[-0.02em] text-balance text-black/65">{pricing.description}</p>
        </div>
        <PricingPicker place="landing" owner={owner} className="mx-auto mt-14 max-w-[1060px] md:mt-20" />
      </div>
    </section>
  );
}

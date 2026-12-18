"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef } from "react";
import { contactCta as copy } from "@/components/landing/content/contact-cta";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { softOut } from "@/lib/ease";

gsap.registerPlugin(ScrollTrigger);

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" fill="none" className="size-[12px] shrink-0">
      <path
        fill="currentColor"
        d="M0 6.88V4.96h8.176l-3.984-3.6L5.536 0 11.2 5.28v1.265L5.536 11.84l-1.36-1.36 4-3.6z"
      />
    </svg>
  );
}

/* A closing panel: one sentence, then two white actions. The primary is a
   solid white pill; the email is a white outline so both stay readable. */
export function ContactCta({ signedIn }: { signedIn: boolean }) {
  const rootRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const context = gsap.context(() => {
      gsap.fromTo(
        root.querySelectorAll("[data-cta-enter]"),
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.8,
          ease: softOut,
          stagger: 0.08,
          scrollTrigger: { trigger: root, start: "top 80%", once: true },
        },
      );
    }, root);

    return () => context.revert();
  }, []);

  return (
    <section id="start" ref={rootRef} aria-labelledby="contact-cta-title" className="bg-black text-white">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-[24px] py-[72px] md:px-[48px] md:py-[100px] lg:flex-row lg:items-end lg:justify-between lg:gap-16 lg:px-[70px] lg:py-[120px]">
        <div data-cta-enter className="max-w-[680px]">
          <Eyebrow tone="paper">{copy.eyebrow}</Eyebrow>
          <h2
            id="contact-cta-title"
            className="mt-6 text-[40px] leading-[1.02] font-medium tracking-[-0.03em] text-balance text-white md:text-[56px] lg:text-[72px] lg:leading-[0.98]"
          >
            {copy.title}
            <span className="text-accent-muted">.</span>
          </h2>
          <p className="mt-5 max-w-[460px] text-[16px] leading-[22px] tracking-[-0.02em] text-white/70 lg:text-[18px] lg:leading-[25px]">
            {copy.body}
          </p>
        </div>

        <div data-cta-enter className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-stretch">
          <Button href={signedIn ? "/dashboard" : copy.ctaHref} variant="solid">
            {signedIn ? "Your dashboard" : copy.cta}
            <ArrowIcon />
          </Button>
          <Button href={copy.emailHref} variant="outline">
            {copy.email}
          </Button>
        </div>
      </div>
    </section>
  );
}

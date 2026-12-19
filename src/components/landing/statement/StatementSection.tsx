"use client";

/* eslint-disable @next/next/no-img-element */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef, useState } from "react";
import { home } from "@/components/landing/content/home";
import { WordMask } from "@/components/landing/motion/SplitWords";
import { StatsMarquee } from "@/components/landing/marquee/StatsMarquee";
import { softOut } from "@/lib/ease";
import { PARAGRAPH_DURATION, revealLines, revealWords } from "@/lib/reveal";
import { groupLines, NK_LINE_MASK_CLASS } from "@/lib/split-lines";
import { StatementFullscreen } from "./StatementFullscreen";

const SLOT_VIDEO = "/videos/bugbutton-film-slot.mp4";
/* The end card, with the logo. It is the picture for visitors who ask for less motion. */
const STILL_SECONDS = 14.9;
const TRAMA_MASK = "linear-gradient(90deg, transparent 0%, #000 30%, #000 70%, transparent 100%)";

/* nk's DISPLAY_TEXT_VIDEO_SCROLL: the video starts moving when the slot's centre
   reaches the viewport's centre, and finishes when the heading's centre does.
   The scrub is nk's STAGGER.scrub. */
const VIDEO_SCRUB = 0.1;

/* The video's corner radius on screen (nk's --radius-sm). It is set on the element
   as 5px, and the scroll code divides out the scale so it stays 5px while it moves. */
const VIDEO_RADIUS = 5;

/* The film's close-ups are white on a white page, so a hairline shows where it ends. It is an outline
   drawn over the video's edge, and it stays 1px on screen the same way as the radius. */
const VIDEO_BORDER = 1;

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

/* nk's "display_text / withVideo" slice: a 16:9 video slot, a 256px gap, then a
   centred block (heading, paragraph, CTA) over a faded trama mesh, and a stats
   marquee under the CTA. The video is one layer over the slot. Scrolling moves
   it from the slot into the empty placeholder beside "We bring". The slot's button
   is the custom cursor's expand target (PLAY) and opens the fullscreen player. */
export function StatementSection() {
  const rootRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const placeholderRef = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  /* The slot fades in once the video is actually playing (nk does the same with its iframe).
     Visitors who ask for less motion get the film's end card as a still. They can still
     press the slot to play the film full screen. */
  useLayoutEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    const show = () => setShown(true);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const seek = () => {
        video.currentTime = STILL_SECONDS;
      };
      video.pause();
      video.addEventListener("seeked", show);
      if (video.readyState >= 1) seek();
      else video.addEventListener("loadedmetadata", seek);
      return () => {
        video.removeEventListener("seeked", show);
        video.removeEventListener("loadedmetadata", seek);
      };
    }

    video.addEventListener("playing", show);
    // The video can start before this listener exists (hydration), so check once too.
    const frame = requestAnimationFrame(() => {
      if (!video.paused && video.readyState >= 3) setShown(true);
    });
    return () => {
      cancelAnimationFrame(frame);
      video.removeEventListener("playing", show);
    };
  }, []);

  /* Scroll-scrubbed movement, as nk does it. A ScrollTrigger scrubs the progress.
     A ticker places the video from live rects every frame, so it keeps tracking
     the heading after the scrub settles and through resizes. The position eases
     with progress squared and the scale with softOut, as nk does. */
  useLayoutEffect(() => {
    const slot = slotRef.current;
    const media = videoRef.current;
    const title = titleRef.current;
    const line = lineRef.current;
    const placeholder = placeholderRef.current;
    if (!slot || !media || !title || !line || !placeholder) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let progress = 0;

    const place = () => {
      const from = slot.getBoundingClientRect();
      const to = placeholder.getBoundingClientRect();
      const scale = from.width === 0 ? 1 : to.width / from.width;
      const boxHeight = from.height * scale;
      const moveT = progress * progress;
      const scaleT = softOut(progress);
      const toCenterX = to.left + to.width / 2;
      // The small video sits on the bottom of the heading's first line.
      const toCenterY = line.getBoundingClientRect().bottom - boxHeight / 2;

      const v = 1 + (scale - 1) * scaleT;
      gsap.set(media, {
        x: (toCenterX - (from.left + from.width / 2)) * moveT,
        y: (toCenterY - (from.top + from.height / 2)) * moveT,
        scale: v,
        // These scale with the transform, so divide the scale out to keep them on screen.
        borderRadius: VIDEO_RADIUS / v,
        outlineWidth: VIDEO_BORDER / v,
        outlineOffset: -VIDEO_BORDER / v,
      });
    };

    const context = gsap.context(() => {
      ScrollTrigger.create({
        trigger: slot,
        start: "center center",
        endTrigger: title,
        end: "center center",
        scrub: VIDEO_SCRUB,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progress = self.progress;
        },
        onRefresh: (self) => {
          progress = self.progress;
        },
      });
    });
    gsap.ticker.add(place);

    return () => {
      gsap.ticker.remove(place);
      context.revert();
      gsap.set(media, { clearProps: "transform,borderRadius,outlineWidth,outlineOffset" });
    };
  }, []);

  /* Split-text reveals for the heading, paragraph and CTA. They wait for the
     fonts, because the paragraph's line grouping depends on the font metrics. */
  useLayoutEffect(() => {
    const root = rootRef.current;
    const heading = root?.querySelector<HTMLElement>("[data-statement-title]");
    const paragraph = root?.querySelector<HTMLElement>("[data-statement-paragraph]");
    const cta = root?.querySelector<HTMLElement>("[data-statement-cta]");
    if (!root || !heading || !paragraph || !cta) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const original = paragraph.textContent ?? "";
    let cancelled = false;
    let context: gsap.Context | undefined;

    document.fonts.ready.then(() => {
      if (cancelled) return;
      const words = Array.from(heading.querySelectorAll<HTMLElement>(".js-s-word"));
      const lines = groupLines(paragraph, NK_LINE_MASK_CLASS);
      context = gsap.context(() => {
        revealWords(words, heading, "top 80%");
        revealLines(lines, paragraph, { start: "top 80%" });
        gsap.fromTo(
          cta,
          { opacity: 0 },
          {
            opacity: 1,
            duration: PARAGRAPH_DURATION,
            ease: softOut,
            scrollTrigger: { trigger: cta, start: "top 80%", once: true },
          },
        );
      }, root);
    });

    return () => {
      cancelled = true;
      context?.revert();
      paragraph.textContent = original;
    };
  }, []);

  return (
    <section id="paste" ref={rootRef} className="relative w-full overflow-x-clip">
      <div aria-hidden="true" className="h-[80px] w-full shrink-0 md:h-[112px] lg:h-[128px]" />
      <div className="relative w-full">
        <div className="w-full">
          <div className="mx-auto w-full max-w-[1440px] px-[24px] md:px-[48px] lg:px-[70px]">
            <div ref={slotRef} className="relative aspect-video w-full">
              <video
                ref={videoRef}
                src={SLOT_VIDEO}
                aria-hidden="true"
                tabIndex={-1}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                disablePictureInPicture
                className={`pointer-events-none absolute inset-0 size-full rounded-[5px] object-cover outline-1 -outline-offset-1 outline-[var(--border)] will-change-transform transition-opacity duration-[1400ms] ease-[var(--ease-soft)] motion-reduce:transition-none ${
                  shown ? "opacity-100" : "opacity-0"
                }`}
              />
              <button
                type="button"
                data-custom-cursor-keep
                data-custom-cursor-expand
                onClick={() => setFullscreen(true)}
                aria-label="Play video full screen"
                className="absolute inset-0 block size-full cursor-none rounded-[5px] p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
              />
            </div>
          </div>
          <div aria-hidden="true" className="h-[120px] w-full shrink-0 md:h-[220px] short:h-[120px] lg:h-[256px]" />
        </div>

        <div className="relative mx-auto w-full max-w-[1440px] px-[24px] md:px-[48px] lg:px-[70px]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 h-full w-[100vw] -translate-x-1/2 -translate-y-1/2"
          >
            <img
              src="/svgs/trama.svg"
              alt=""
              width={1440}
              height={520}
              loading="lazy"
              className="h-auto max-h-[500px] w-full object-cover opacity-50 mix-blend-multiply"
              style={{
                maskImage: TRAMA_MASK,
                WebkitMaskImage: TRAMA_MASK,
                maskRepeat: "no-repeat",
                WebkitMaskRepeat: "no-repeat",
                maskSize: "100% 100%",
                WebkitMaskSize: "100% 100%",
              }}
            />
          </div>

          <div className="relative flex w-full flex-col items-center">
            <h2
              ref={titleRef}
              data-statement-title
              className="relative w-full max-w-[980px] text-center text-[56px] leading-[48px] font-medium tracking-[0] text-black md:text-[120px] md:leading-[108px] short:text-[72px] short:leading-[64px] lg:text-[200px] lg:leading-[160px]"
            >
              <span ref={lineRef} className="block whitespace-nowrap">
                <WordMask>{home.statement.lineOne}</WordMask>
                {/* nk keeps an empty inline video slot here; it is 0.6em tall at 16:9 */}
                <span
                  ref={placeholderRef}
                  aria-hidden="true"
                  className="inline-block aspect-video w-auto shrink-0 align-baseline"
                  style={{ height: "0.6em", marginLeft: "10px" }}
                />
              </span>
              <span className="block whitespace-nowrap">
                <WordMask>
                  {home.statement.lineTwo}
                  <span className="text-accent-muted">.</span>
                </WordMask>
              </span>
            </h2>

            <div aria-hidden="true" className="h-[32px] w-full shrink-0 md:h-[48px] lg:h-[72px]" />

            <p
              data-statement-paragraph
              className="w-full max-w-[670px] text-center text-[16px] leading-[22px] tracking-[-0.02em] text-black lg:text-[18px] lg:leading-[25px]"
            >
              {home.statement.paragraph}
            </p>

            <div aria-hidden="true" className="h-[14px] w-full shrink-0 md:h-[18px] lg:h-[24px]" />

            <a
              data-statement-cta
              href={home.statement.ctaHref}
              className="group inline-flex cursor-pointer items-center justify-center p-[10px] text-center text-[18px] leading-[26px] font-bold tracking-[-0.02em] whitespace-nowrap text-black uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black lg:text-[20px] lg:leading-[28px]"
            >
              <span className="inline-flex items-center gap-[8px] transition-transform duration-[1200ms] ease-[var(--ease-soft)] group-hover:translate-x-[15px] motion-reduce:transition-none">
                <span className="relative inline-block after:absolute after:inset-x-0 after:top-[calc(100%+0.5px)] after:h-[2px] after:origin-left after:bg-accent-muted after:content-[''] after:transition-transform after:duration-500 after:ease-[var(--ease-soft)] group-hover:after:origin-right group-hover:after:scale-x-0 motion-reduce:after:transition-none">
                  {home.statement.cta}
                </span>
                <span aria-hidden="true" className="relative inline-flex size-[14px] shrink-0 overflow-hidden">
                  <span className="absolute inset-0 flex items-center justify-center transition-transform duration-500 ease-[var(--ease-soft)] group-hover:translate-x-full motion-reduce:transition-none">
                    <ArrowIcon />
                  </span>
                  <span className="absolute inset-0 flex -translate-x-full items-center justify-center transition-transform delay-200 duration-500 ease-[var(--ease-soft)] group-hover:translate-x-0 motion-reduce:transition-none">
                    <ArrowIcon />
                  </span>
                </span>
              </span>
            </a>
          </div>
        </div>

        <div className="mt-[96px] lg:mt-[136px]">
          <StatsMarquee />
        </div>
      </div>

      {fullscreen ? (
        <StatementFullscreen
          getOrigin={() => slotRef.current?.getBoundingClientRect() ?? null}
          onClose={() => setFullscreen(false)}
        />
      ) : null}
    </section>
  );
}

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { softOut } from "@/lib/ease";

gsap.registerPlugin(ScrollTrigger);

/* nk's split-text reveal (bundle: SPLIT_TEXT_*). Words and lines rise out of
   their masks; titles run 0.6s, paragraphs 0.42s, both staggered by 0.07s. */
export const TITLE_DURATION = 0.6;
export const PARAGRAPH_DURATION = 0.42;
export const REVEAL_STAGGER = 0.07;

export const WORD_MASK_CLASS =
  "inline-block align-top overflow-visible pb-[0.2em] -mb-[0.2em] [clip-path:inset(0_-100vw)]";

export const WORD_FROM = {
  opacity: 0,
  yPercent: 100,
  rotate: 10,
  y: "0.2em",
  transformOrigin: "0% 100%",
};

export const WORD_TO = {
  opacity: 1,
  yPercent: 0,
  rotate: 0,
  y: 0,
  ease: softOut,
  duration: TITLE_DURATION,
  stagger: REVEAL_STAGGER,
};

export const LINE_TO = {
  opacity: 1,
  yPercent: 0,
  rotate: 0,
  ease: softOut,
  duration: PARAGRAPH_DURATION,
  stagger: REVEAL_STAGGER,
};

/* Words reveal once, when their trigger element reaches `start`. */
export function revealWords(words: Element[], trigger: Element, start = "top 80%") {
  return gsap.fromTo(words, WORD_FROM, {
    ...WORD_TO,
    scrollTrigger: { trigger, start, once: true },
  });
}

/* Lines start at `yFrom` percent (nk reads data-y-from, default 100) and rotate
   from `rotateFrom` degrees (data-rotate-from, default 10). */
export function revealLines(
  lines: Element[],
  trigger: Element,
  { start = "top 80%", yFrom = 100, rotateFrom = 10 } = {},
) {
  return gsap.fromTo(
    lines,
    { opacity: 0, yPercent: yFrom, rotate: rotateFrom, transformOrigin: "0% 100%" },
    {
      ...LINE_TO,
      scrollTrigger: { trigger, start, once: true },
    },
  );
}

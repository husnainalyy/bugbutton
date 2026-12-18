import gsap from "gsap";

/* The maths behind nk's testimonial carousels, ported from their bundle.
   A strip lays its items out along a loop (a "lap"). The centre moves in whole
   steps, and each item's offset from the centre is wrapped to the shorter way
   round. Items fade, shrink and blur as they get further from the centre. */

/* Items this many steps either side of the centre stay in the accessibility tree. */
export const VISIBLE_STEPS = 2;

const OPACITY_BY_STEP = [1, 0.4, 0.2, 0];
const SCALE_BY_STEP = [1, 0.85, 0.7];
const BLUR_BY_STEP = [0, 2, 4];

export type StripLayout = { positions: number[]; steps: number[]; lap: number };

export function mod(value: number, length: number) {
  if (length <= 0) return 0;
  return ((value % length) + length) % length;
}

/* Signed distance, in steps, from the centre to an item on a loop of `count`. */
export function loopDelta(index: number, center: number, count: number) {
  if (count <= 0) return 0;
  const half = count / 2;
  return mod(index - center + half, count) - half;
}

/* Linear lookup of a table at |t|. Past the end the last value holds. */
function sample(table: number[], t: number) {
  const a = Math.abs(t);
  const last = table.length - 1;
  if (a >= last) return table[last];
  const i = Math.floor(a);
  return table[i] + (a % 1) * (table[i + 1] - table[i]);
}

/* Centre of each item along the lap, the distance to move per step, and the lap length. */
export function layoutStrip(widths: number[], gap: number): StripLayout {
  const positions: number[] = [];
  let cursor = 0;
  for (const width of widths) {
    positions.push(cursor + width / 2);
    cursor += width + gap;
  }
  const steps = widths.map((width, index) => (width + widths[(index + 1) % widths.length]) / 2 + gap);
  return { positions, steps, lap: cursor };
}

/* Places every item of a strip for the continuous centre `center`. `fan` pulls the
   neighbours of the centre together by that many px per step (nk's logo row uses -86). */
export function placeStrip(
  items: (HTMLElement | null)[],
  layout: StripLayout,
  center: number,
  count: number,
  fan = 0,
) {
  const base = Math.floor(center);
  const slot = mod(base, count);
  const u = layout.positions[slot] + (center - base) * layout.steps[slot];
  const half = layout.lap / 2;

  items.forEach((el, index) => {
    if (!el) return;
    const f = loopDelta(index, center, count);
    const dist = Math.abs(f);
    const opacity = sample(OPACITY_BY_STEP, dist) * Math.min(1, Math.max(0, (count / 2 - dist) / 0.5));
    const visible = opacity > 0.01;
    const blur = visible ? sample(BLUR_BY_STEP, f) : 0;
    const spread = fan === 0 ? 0 : Math.max(-VISIBLE_STEPS, Math.min(VISIBLE_STEPS, f)) * fan;
    const x = mod(layout.positions[index] - u + half, layout.lap) - half + spread;

    gsap.set(el, {
      xPercent: -50,
      x,
      scale: sample(SCALE_BY_STEP, f),
      transformOrigin: "50% 50%",
      opacity,
      filter: blur > 0 ? `blur(${blur.toFixed(2)}px)` : "none",
      visibility: visible ? "visible" : "hidden",
      pointerEvents: opacity > 0.05 ? "auto" : "none",
    });
  });
}

/* Texts (quotes, names) follow the strip frame by frame. The text of the item at the
   centre is fully shown, and it fades out as its person moves away, while the next text
   fades in as its person moves in. Texts never move vertically, so each one stays in the
   centre of the column. */
export function placeTexts(items: (HTMLElement | null)[], center: number, count: number) {
  items.forEach((el, index) => {
    if (!el) return;
    const dist = Math.min(1, Math.abs(loopDelta(index, center, count)));
    gsap.set(el, {
      opacity: 1 - dist,
      visibility: dist >= 1 ? "hidden" : "visible",
    });
  });
}

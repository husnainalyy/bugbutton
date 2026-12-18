import type { WidgetConfig } from "../../src/lib/widget/config";
import { h, icon } from "./dom";

const REMEMBER = "bugbutton:height";
const OPENS_AT = 46; // how far the tab has to be pulled
const SLIVER = 22; // what shows of the tab, the same as in styles.ts
const A_CLICK = 6; // a finger is never perfectly still

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function savedHeight(): number | null {
  try {
    const saved = Number(localStorage.getItem(REMEMBER));
    return saved >= 10 && saved <= 90 ? saved : null;
  } catch {
    return null;
  }
}

const MET = "bugbutton:met";

/** Slides out for a moment the first time, so people know what that sliver is. Once for each visitor. */
function sayHello(element: HTMLElement, remember: boolean) {
  try {
    if (remember && localStorage.getItem(MET)) return;
    if (remember) localStorage.setItem(MET, "1");
  } catch {
    return;
  }
  setTimeout(() => element.setAttribute("data-peek", ""), 900);
  setTimeout(() => element.removeAttribute("data-peek"), 3400);
}

/** A round button in the corner. */
function pill(config: WidgetConfig, open: () => void) {
  return h("button", { class: "pill", type: "button", "data-side": config.side, click: open }, icon("bug"), config.label);
}

/**
 * A tab that is almost hidden in the side of the window. Pointing at it or tabbing to it slides it out.
 * Pulling it inwards, a click or Enter opens the panel. Dragging it up or down moves it out of the way,
 * and it stays there for this visitor.
 */
function tab(config: WidgetConfig, open: () => void, remember: boolean) {
  const inward = config.side === "right" ? -1 : 1;
  const element = h(
    "button",
    { class: "tab", type: "button", "data-side": config.side, "aria-label": config.label, title: "Pull out to report a problem. Drag up or down to move it." },
    h("span", { class: "body" }, h("span", { class: "grip" }), icon("bug"), h("span", {}, config.label)),
  );
  const place = (percent: number) => element.style.setProperty("--y", `${percent}%`);
  let height = (remember ? savedHeight() : null) ?? config.offset;
  let start: { x: number; y: number; height: number; way: "in" | "along" | null } | null = null;
  let dragged = false;
  place(height);

  element.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    element.removeAttribute("data-peek");
    start = { x: event.clientX, y: event.clientY, height, way: null };
    dragged = false;
    element.setPointerCapture(event.pointerId);
  });
  element.addEventListener("pointermove", (event) => {
    if (!start) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (!start.way && Math.hypot(x, y) < A_CLICK) return;
    start.way ??= Math.abs(x) > Math.abs(y) ? "in" : "along";
    dragged = true;
    element.setAttribute("data-drag", "");
    if (start.way === "along") {
      height = clamp(start.height + (y / window.innerHeight) * 100, 10, 90);
      place(height);
      return;
    }
    const pulled = clamp(x * inward, 0, element.offsetWidth - SLIVER);
    element.style.setProperty("--pull", `${pulled * inward}px`);
  });
  const release = (event: PointerEvent) => {
    if (!start) return;
    const { way, x } = start;
    start = null;
    element.removeAttribute("data-drag");
    element.style.removeProperty("--pull");
    if (way === "in" && (event.clientX - x) * inward > OPENS_AT) open();
    if (way === "along" && remember) {
      try {
        localStorage.setItem(REMEMBER, String(Math.round(height)));
      } catch {
        // Then it is back in its place next time.
      }
    }
  };
  element.addEventListener("pointerup", release);
  element.addEventListener("pointercancel", () => {
    start = null;
    element.removeAttribute("data-drag");
    element.style.removeProperty("--pull");
  });
  element.addEventListener("click", () => {
    if (!dragged) open();
    dragged = false;
  });
  sayHello(element, remember);
  return element;
}

/** Null when the owner puts the button in the page on their own. */
export function launcher(config: WidgetConfig, open: () => void, remember: boolean): HTMLButtonElement | null {
  if (config.style === "embed") return null;
  return config.style === "button" ? pill(config, open) : tab(config, open, remember);
}

import { selectorOf, textOf } from "./capture";
import { h } from "./dom";

export type Picked = { selector: string; text: string; element: Element };

/** Lets the visitor click the broken thing. The click never reaches the page. Null when they stop. */
export function pickElement(root: HTMLElement): Promise<Picked | null> {
  return new Promise((resolve) => {
    const ring = h("div", { class: "ring", hidden: true });
    const sheet = h("div", { class: "pick" });
    const bar = h("div", { class: "bar", role: "status" }, "Click the thing that is wrong", h("button", { type: "button", click: () => finish(null) }, "Cancel"));
    let current: Element | null = null;

    const under = (x: number, y: number) => {
      sheet.style.pointerEvents = "none";
      const found = document.elementFromPoint(x, y);
      sheet.style.pointerEvents = "";
      return found && found !== document.documentElement && found !== document.body ? found : null;
    };
    const show = (element: Element | null) => {
      current = element;
      ring.hidden = !element;
      if (!element) return;
      const box = element.getBoundingClientRect();
      Object.assign(ring.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      finish(null);
    };
    function finish(element: Element | null) {
      document.removeEventListener("keydown", onKey, true);
      for (const part of [ring, sheet, bar]) part.remove();
      resolve(element ? { element, selector: selectorOf(element), text: textOf(element, 120) } : null);
    }

    sheet.addEventListener("pointermove", (event) => show(under(event.clientX, event.clientY)));
    sheet.addEventListener("click", (event) => {
      event.preventDefault();
      show(under(event.clientX, event.clientY));
      if (current) finish(current);
    });
    document.addEventListener("keydown", onKey, true);
    root.append(sheet, ring, bar);
    bar.querySelector("button")?.focus();
  });
}

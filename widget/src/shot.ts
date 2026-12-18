import { toSvg } from "html-to-image";

/**
 * Draws the part of the page the visitor sees. Loaded only when the panel opens.
 * The page is never changed: the cleaning happens on the copy, before it becomes a picture.
 */
type Box = { x: number; y: number; width: number; height: number };
export type Shoot = (options: { box: Box | null; color: string }) => Promise<Blob>;

const MAX_BYTES = 900_000;
const HIDE = "data-bugbutton-hide";
const KEEPS_VALUE = /^(button|submit|reset|checkbox|radio|range|color|image)$/i;

/** Fields lose what was typed in them. Anything marked as private goes completely. */
function clean(copy: Document, scrollX: number, scrollY: number) {
  for (const field of copy.querySelectorAll("input")) {
    if (KEEPS_VALUE.test(field.getAttribute("type") ?? "text")) continue;
    field.setAttribute("value", field.getAttribute("value") ? "•••••" : "");
  }
  for (const field of copy.querySelectorAll("textarea, [contenteditable]:not([contenteditable=false])")) {
    field.textContent = field.textContent?.trim() ? "•••••" : "";
  }
  for (const option of copy.querySelectorAll("select option")) option.textContent = "•••••";
  for (const secret of copy.querySelectorAll<HTMLElement>(`[${HIDE}]`)) {
    secret.replaceChildren();
    secret.setAttribute("style", `${secret.getAttribute("style") ?? ""};background:#8a8a86 !important;color:transparent !important`);
  }
  // Things fixed to the window must stay where the visitor saw them after the copy is scrolled.
  if (scrollX || scrollY) {
    for (const node of copy.querySelectorAll<HTMLElement>('[style*="position: fixed"]')) {
      node.setAttribute("style", `${node.getAttribute("style")};translate:${scrollX}px ${scrollY}px`);
    }
  }
}

function load(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => image.decode().then(() => resolve(image), () => resolve(image));
    image.onerror = () => reject(new Error("The picture could not be drawn"));
    image.src = url;
  });
}

const toBlob = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No picture"))), "image/jpeg", quality));

/** The colour behind the page, so a see-through body does not turn black. */
function backdrop(): string {
  for (const element of [document.body, document.documentElement]) {
    const color = getComputedStyle(element).backgroundColor;
    if (color && color !== "transparent" && !/rgba\(.*, 0\)/.test(color)) return color;
  }
  return "#ffffff";
}

const shoot: Shoot = async ({ box, color }) => {
  const { innerWidth: width, innerHeight: height, scrollX, scrollY } = window;
  const svg = await toSvg(document.body, {
    width,
    height,
    style: { margin: "0", width: `${document.body.offsetWidth}px`, transform: `translate(${-scrollX}px, ${-scrollY}px)`, transformOrigin: "0 0" },
    imagePlaceholder: "data:image/gif;base64,R0lGODlhAQABAIAAAMzMzAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==",
    preferredFontFormat: "woff2",
  });

  const head = svg.slice(0, svg.indexOf(",") + 1);
  const copy = new DOMParser().parseFromString(decodeURIComponent(svg.slice(head.length)), "image/svg+xml");
  if (copy.querySelector("parsererror")) throw new Error("The copy of the page could not be read");
  clean(copy, scrollX, scrollY);
  const image = await load(head + encodeURIComponent(new XMLSerializer().serializeToString(copy)));

  for (let scale = Math.min(window.devicePixelRatio || 1, 1600 / width, 2); ; scale *= 0.75) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const pen = canvas.getContext("2d");
    if (!pen) throw new Error("No canvas");
    pen.scale(scale, scale);
    pen.fillStyle = backdrop();
    pen.fillRect(0, 0, width, height);
    pen.drawImage(image, 0, 0, width, height);
    if (box) {
      pen.lineWidth = 7;
      pen.strokeStyle = "#000000";
      pen.strokeRect(box.x - 5, box.y - 5, box.width + 10, box.height + 10);
      pen.lineWidth = 4;
      pen.strokeStyle = color;
      pen.strokeRect(box.x - 5, box.y - 5, box.width + 10, box.height + 10);
    }
    const blob = await toBlob(canvas, 0.82);
    if (blob.size <= MAX_BYTES || scale < 0.35) return blob;
  }
};

(window as Window & { __bugbuttonShoot?: Shoot }).__bugbuttonShoot = shoot;

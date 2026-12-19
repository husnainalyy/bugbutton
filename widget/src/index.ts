import type { WidgetConfig } from "../../src/lib/widget/config";
import type { DemoMessage } from "../../src/lib/widget/demo";
import { describePage, identify } from "./about";
import { pageFetch, quietly, seen, startCapture } from "./capture";
import { h } from "./dom";
import { launcher } from "./launcher";
import { createPanel, type Draft, type Send } from "./panel";
import { picturesFrom } from "./pictures";
import { STYLES } from "./styles";

type Answer = { config: WidgetConfig; badge: boolean };
type Api = { open: () => void; close: () => void; identify: (user: unknown) => void };

const FRESH_MS = 300_000;
const SEND_MS = 45_000;
const FAILED = "The report could not be sent. Your text is still here, so try again.";
/** Used when our server does not answer. The same values as in src/lib/widget/config.ts. */
const FALLBACK: WidgetConfig = {
  style: "tab", side: "right", offset: 60, label: "Report a bug", title: "What went wrong?", thanks: "Thank you. We will take a look.",
  color: "#20e7b7", theme: "light", screenshot: true, contact: true, account: true,
};

/** Black or white, whichever reads better on the owner's colour. */
function inkOn(color: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const part = parseInt(color.slice(i, i + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#121212" : "#ffffff";
}

const payloadOf = (key: string, draft: Draft) => ({
  key,
  message: draft.message,
  kind: draft.kind,
  name: draft.name,
  email: draft.email,
  account: draft.account,
  page: location.pathname,
  viewport: { width: innerWidth, height: innerHeight },
  errors: seen.errors,
  requests: seen.requests,
  clicks: seen.clicks,
  picked: draft.picked && { selector: draft.picked.selector, text: draft.picked.text },
  context: describePage(),
});

function makeSend(base: string, key: string): Send {
  return async (draft: Draft) => {
    const form = new FormData();
    form.set("payload", JSON.stringify(payloadOf(key, draft)));
    if (draft.screenshot) form.set("screenshot", draft.screenshot, "screenshot.jpg");
    draft.pictures.forEach((picture, i) => form.set(`picture${i + 1}`, picture, `picture${i + 1}.jpg`));
    try {
      const response = await pageFetch(`${base}/api/v1/reports`, { method: "POST", body: form, credentials: "omit", signal: AbortSignal.timeout(SEND_MS) });
      if (response.ok) return null;
      return ((await response.json()) as { error?: string }).error ?? FAILED;
    } catch {
      return FAILED;
    }
  };
}

async function readAnswer(base: string, key: string): Promise<Answer | null> {
  const place = `bugbutton:${key}`;
  try {
    const saved = JSON.parse(sessionStorage.getItem(place) ?? "null") as (Answer & { at: number }) | null;
    if (saved && Date.now() - saved.at < FRESH_MS) return saved;
  } catch {
    // No storage. Ask each time.
  }
  let response: Response;
  try {
    response = await pageFetch(`${base}/api/v1/widget?key=${encodeURIComponent(key)}`, { credentials: "omit" });
  } catch {
    return { config: FALLBACK, badge: false };
  }
  if (response.status >= 500) return { config: FALLBACK, badge: false };
  const body = (await response.json()) as Answer & { error?: string };
  if (!response.ok) {
    console.info(`BugButton: ${body.error ?? "the button is not available here."}`);
    return null;
  }
  quietly(() => sessionStorage.setItem(place, JSON.stringify({ ...body, at: Date.now() })));
  return body;
}

/** Everything of ours sits in its own shadow tree next to the body, where the page's styles and frameworks do not reach. */
function makeRoot(config: WidgetConfig, into?: Element) {
  const host = document.createElement("bugbutton-widget");
  const shadow = host.attachShadow({ mode: "open" });
  const dark = config.theme === "dark" || (config.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  const root = h("div", { class: "bb", "data-theme": dark ? "dark" : "light" });
  root.style.setProperty("--color", config.color);
  root.style.setProperty("--on", inkOn(config.color));
  const style = document.createElement("style");
  style.textContent = STYLES;
  shadow.append(style, root);
  (into ?? document.documentElement).append(host);
  return { host, root };
}

type Place = { base: string; key: string; send: Send; preview: boolean; still?: boolean; starter?: string };

function mount(answer: Answer, { base, key, send, preview, still = false, starter }: Place) {
  const { config } = answer;
  const badge = answer.badge ? `${base}/?ref=${encodeURIComponent(key)}` : null;
  const { host, root } = makeRoot(config);
  root.toggleAttribute("data-still", still);
  let current: ReturnType<typeof createPanel> | null = null;
  let back: HTMLElement | null = null;

  const close = () => {
    if (!current || current.panel.hidden) return;
    current.panel.hidden = true;
    if (button) button.hidden = false;
    (button ?? back)?.focus({ preventScroll: true });
  };
  const open = (focus = true) => {
    if (current && !current.panel.hidden) return;
    back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!current) {
      current = createPanel({ config, badge, root, inline: false, preview, starter, send, onClose: close });
      root.append(current.panel);
    }
    current.panel.hidden = false;
    if (button) button.hidden = true;
    current.opened(focus);
  };
  const button = launcher(config, () => open(), !preview);
  if (button) root.append(button);

  // Any element of the page can open the panel, and any element can hold the form.
  const onClick = (event: Event) => {
    if (event.target instanceof Element && event.target.closest("[data-bugbutton-open]")) {
      event.preventDefault();
      open();
    }
  };
  document.addEventListener("click", onClick);
  const fill = () => {
    for (const place of document.querySelectorAll("[data-bugbutton-form]:not(:has(bugbutton-widget))")) {
      const inner = makeRoot(config, place);
      const form = createPanel({ config, badge, root: inner.root, inline: true, preview, send, onClose: () => undefined });
      inner.root.append(form.panel);
      form.opened(false);
    }
  };
  const watcher = new MutationObserver(() => quietly(fill)); // the page may draw its form later
  quietly(fill);
  watcher.observe(document.body, { childList: true, subtree: true });

  const remove = () => {
    document.removeEventListener("click", onClick);
    watcher.disconnect();
    host.remove();
    for (const other of document.querySelectorAll("[data-bugbutton-form] > bugbutton-widget")) other.remove();
  };
  return { open, close, remove, isOpen: () => Boolean(current && !current.panel.hidden) };
}

/** The dashboard shows the real widget in its phone. It gets its look by message, and sends nothing. */
function startPreview(base: string) {
  const { origin } = self; // the frame is written by the dashboard itself, so this is the dashboard's
  let shown: ReturnType<typeof mount> | null = null;
  window.addEventListener("message", (event) => {
    const data = event.data as { type?: string; answer?: Answer; open?: boolean } | null;
    if (event.source !== window.parent || event.origin !== origin || data?.type !== "bugbutton:look" || !data.answer) return;
    const still = Boolean(data.open && shown?.isOpen());
    shown?.remove();
    shown = mount(data.answer, { base, key: "preview", send: () => Promise.resolve(null), preview: true, still });
    if (data.open && data.answer.config.style !== "embed") shown.open(false); // the owner is typing next to it
  });
  window.parent.postMessage({ type: "bugbutton:ready" }, origin);
}

const isOurs = (event: Event) => event.composedPath().some((node) => node instanceof Element && node.localName === "bugbutton-widget");

/**
 * The demo on the landing page: the real button on an example app that is broken. The report goes to
 * the page around it instead of to a site, and the words are filled in.
 */
function startDemo(base: string, starter: string) {
  const { origin } = self; // the example app is served by us, next to the page around it
  const tell = (message: DemoMessage) => window.parent.postMessage(message, origin);
  startCapture(isOurs);
  window.addEventListener("bugbutton:look", () => tell({ type: "bugbutton:demo", what: "seen", errors: seen.errors, requests: seen.requests, clicks: seen.clicks }));
  const send: Send = (draft) => {
    tell({ type: "bugbutton:demo", what: "sent", report: payloadOf("demo", draft), screenshot: draft.screenshot });
    return Promise.resolve(null);
  };
  mount({ config: { ...FALLBACK, style: "button", contact: false, account: false }, badge: false }, { base, key: "demo", send, preview: false, starter });
}

async function start(script: HTMLScriptElement) {
  const base = new URL(script.src).origin;
  picturesFrom(base);
  if (script.hasAttribute("data-preview")) return startPreview(base);
  const demo = script.getAttribute("data-demo");
  if (demo) return startDemo(base, demo);

  const key = script.getAttribute("data-key");
  const page = window as Window & { BugButton?: Api };
  if (!key || page.BugButton) return; // no key, or the line is there twice
  startCapture(isOurs);

  let shown: ReturnType<typeof mount> | null = null;
  let wanted = false;
  page.BugButton = {
    identify: (user) => quietly(() => identify(user)),
    open: () => quietly(() => (shown ? shown.open() : (wanted = true))),
    close: () => quietly(() => shown?.close()),
  };
  const answer = await readAnswer(base, key);
  if (!answer) return;
  shown = mount(answer, { base, key, send: makeSend(base, key), preview: false });
  if (wanted) shown.open();
}

const script = document.currentScript;
if (script instanceof HTMLScriptElement) start(script).catch(() => undefined);

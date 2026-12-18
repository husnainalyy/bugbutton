import { pathOnly, redact } from "../../src/lib/redact";

/**
 * Quietly remembers the last errors, failed requests, clicks and pages, so a report can carry them.
 * Nothing leaves the page until the visitor presses Send. The page's own code always runs first, and
 * a mistake in here must never reach it.
 */
export type FailedRequest = { method: string; path: string; status: number; ms: number; body?: string };
export type Click = { selector: string; text: string };

export const seen = {
  errors: [] as string[],
  requests: [] as FailedRequest[],
  clicks: [] as Click[],
  trail: [] as string[],
};

const MAX_ERRORS = 20;
const MAX_REQUESTS = 20;
const MAX_CLICKS = 10;
const MAX_TRAIL = 6;

/** The page's own fetch, kept so our requests are not counted as the page's. */
export const pageFetch = window.fetch.bind(window);

let paused = false;
/** The screenshot tool may log errors of its own. They are not the page's. */
export const pauseCapture = (value: boolean) => void (paused = value);

export function quietly(work: () => void) {
  try {
    work();
  } catch {
    // Never into the page.
  }
}

function keep<T>(list: T[], item: T, max: number) {
  list.push(item);
  if (list.length > max) list.shift();
}

function addError(text: string) {
  if (paused) return;
  const clean = redact(text.slice(0, 1200)).slice(0, 600);
  if (clean && seen.errors[seen.errors.length - 1] !== clean) keep(seen.errors, clean, MAX_ERRORS);
}

function describe(value: unknown): string {
  if (value instanceof Error) {
    const frames = (value.stack ?? "")
      .split("\n")
      .filter((line) => /^\s*at |@/.test(line))
      .slice(0, 5)
      .map((line) => line.trim().replace(/[?#][^\s):]*/g, ""));
    return [`${value.name}: ${value.message}`, ...frames].join("\n");
  }
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/** A short way to find the element again: its id, or its tag and classes under the nearest parent with an id. */
export function selectorOf(element: Element): string {
  const parts: string[] = [];
  for (let node: Element | null = element; node && parts.length < 4 && node !== document.documentElement; node = node.parentElement) {
    if (node.id) {
      parts.unshift(`#${node.id}`);
      break;
    }
    const classes = Array.from(node.classList).slice(0, 2).map((name) => `.${name}`);
    parts.unshift(node.tagName.toLowerCase() + classes.join(""));
  }
  return redact(parts.join(" > ")).slice(0, 200);
}

const FIELD = "input, textarea, select, [contenteditable]";

/** What the element says. For a field that is its label, never what was typed in it. */
export function textOf(element: Element, max: number): string {
  const label = element.getAttribute("aria-label") || element.getAttribute("placeholder") || element.getAttribute("title") || element.getAttribute("alt");
  const isField = element.matches(FIELD);
  const button = element instanceof HTMLInputElement && /^(button|submit|reset)$/.test(element.type) ? element.value : "";
  const text = button || (isField ? "" : (element as HTMLElement).innerText) || label || (isField ? (element.getAttribute("name") ?? "") : "");
  return redact(text.replace(/\s+/g, " ").trim().slice(0, max * 2)).slice(0, max);
}

function watchErrors() {
  const original = console.error;
  console.error = function (...args: unknown[]) {
    original.apply(console, args);
    quietly(() => addError(args.map(describe).join(" ")));
  };
  window.addEventListener(
    "error",
    (event) =>
      quietly(() => {
        const target = event.target;
        if (target instanceof Element) {
          const source = target.getAttribute("src") ?? target.getAttribute("href");
          if (source) addError(`Could not load <${target.tagName.toLowerCase()}> ${pathOnly(source)}`);
          return;
        }
        addError(describe(event.error ?? event.message));
      }),
    true,
  );
  window.addEventListener("unhandledrejection", (event) => quietly(() => addError(`Unhandled: ${describe(event.reason)}`)));
}

function addRequest(method: string, url: string, status: number, started: number, body?: string) {
  if (paused) return;
  const clean = body ? redact(body.slice(0, 600)).slice(0, 300) : undefined;
  keep(seen.requests, { method: method.toUpperCase(), path: pathOnly(url), status, ms: Math.round(performance.now() - started), body: clean }, MAX_REQUESTS);
}

const readable = (type: string | null) => /json|text\/plain/.test(type ?? "");

function watchFetch() {
  const original = window.fetch;
  window.fetch = function (this: unknown, ...args: Parameters<typeof fetch>) {
    const started = performance.now();
    const answer = original.apply((this as Window | undefined) ?? window, args);
    quietly(() => {
      const [input, init] = args;
      const isRequest = typeof Request !== "undefined" && input instanceof Request;
      const url = isRequest ? input.url : String(input);
      const method = init?.method ?? (isRequest ? input.method : "GET");
      answer.then(
        (response) => {
          if (response.status < 400) return;
          if (!readable(response.headers.get("content-type"))) return addRequest(method, url, response.status, started);
          response
            .clone()
            .text()
            .then((body) => addRequest(method, url, response.status, started, body))
            .catch(() => addRequest(method, url, response.status, started));
        },
        (error: unknown) => {
          if ((error as Error | null)?.name !== "AbortError") addRequest(method, url, 0, started);
        },
      ).catch(() => undefined);
    });
    return answer;
  };
}

function watchXhr() {
  const about = new WeakMap<XMLHttpRequest, { method: string; url: string }>();
  const { open, send } = XMLHttpRequest.prototype;
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: unknown[]) {
    quietly(() => about.set(this, { method: String(args[0]), url: String(args[1]) }));
    return (open as (...all: unknown[]) => void).apply(this, args);
  } as typeof open;
  XMLHttpRequest.prototype.send = function (this: XMLHttpRequest, body) {
    quietly(() => {
      const started = performance.now();
      this.addEventListener("loadend", () =>
        quietly(() => {
          const call = about.get(this);
          if (!call || (this.status > 0 && this.status < 400)) return;
          const text = (this.responseType === "" || this.responseType === "text") && readable(this.getResponseHeader("content-type")) ? this.responseText : undefined;
          addRequest(call.method, call.url, this.status, started, text);
        }),
      );
    });
    return send.call(this, body);
  };
}

function watchClicks(isOurs: (event: Event) => boolean) {
  document.addEventListener(
    "click",
    (event) =>
      quietly(() => {
        if (isOurs(event) || !(event.target instanceof Element)) return;
        const element = event.target.closest("button, a, [role=button], label, summary, input, select, textarea") ?? event.target;
        keep(seen.clicks, { selector: selectorOf(element), text: textOf(element, 40) }, MAX_CLICKS);
      }),
    true,
  );
}

function watchPages() {
  const note = () =>
    quietly(() => {
      const path = pathOnly(location.pathname);
      if (seen.trail[seen.trail.length - 1] !== path) keep(seen.trail, path, MAX_TRAIL);
    });
  note();
  for (const name of ["pushState", "replaceState"] as const) {
    const original = history[name];
    history[name] = function (this: History, ...args: Parameters<typeof original>) {
      original.apply(this, args);
      note();
    };
  }
  window.addEventListener("popstate", note);
}

export function startCapture(isOurs: (event: Event) => boolean) {
  for (const watch of [watchErrors, watchFetch, watchXhr, () => watchClicks(isOurs), watchPages]) quietly(watch);
}

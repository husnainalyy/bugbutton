import { pathOnly } from "../../src/lib/redact";
import { seen } from "./capture";

export type Account = { id?: string; email?: string; name?: string };

let told: Account | null = null;

const word = (value: unknown, max: number) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined);

function accountFrom(value: unknown): Account | null {
  if (!value || typeof value !== "object") return null;
  const { id, email, name } = value as Record<string, unknown>;
  const account = { id: word(id, 120) ?? (typeof id === "number" ? String(id) : undefined), email: word(email, 254), name: word(name, 80) };
  return account.id || account.email || account.name ? account : null;
}

/** An app can say who is logged in: BugButton.identify({ id, email, name }). Null forgets it. */
export const identify = (value: unknown) => void (told = accountFrom(value));

/**
 * Who is logged in to the app. Supabase, which Lovable apps use, keeps that in the page's storage.
 * Only the id, the email and the name are read. The login token next to them is never touched.
 */
export function findAccount(): Account | null {
  if (told) return told;
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i) ?? "";
      if (!/^sb-[\w-]+-auth-token$/.test(key)) continue;
      const user = (JSON.parse(localStorage.getItem(key) ?? "null") as { user?: Record<string, unknown> } | null)?.user;
      const extra = user?.user_metadata as Record<string, unknown> | undefined;
      const account = accountFrom(user && { id: user.id, email: user.email, name: extra?.full_name ?? extra?.name });
      if (account) return account;
    }
  } catch {
    // Storage can be blocked. Then there is no account to show.
  }
  return null;
}

type Connection = { effectiveType?: string };

/** The circumstances: what a developer would ask for next. */
export function describePage() {
  const root = document.documentElement;
  const room = root.scrollHeight - window.innerHeight;
  const [load] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return {
    title: document.title.slice(0, 120),
    from: document.referrer ? pathOnly(document.referrer) : undefined,
    trail: seen.trail,
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    screen: `${screen.width} × ${screen.height}${devicePixelRatio === 1 ? "" : ` at ${Math.round(devicePixelRatio * 100) / 100}x`}`,
    network: (navigator as Navigator & { connection?: Connection }).connection?.effectiveType,
    theme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
    online: navigator.onLine,
    touch: matchMedia("(pointer: coarse)").matches,
    loadMs: load?.loadEventEnd ? Math.round(load.loadEventEnd) : undefined,
    secondsOnPage: Math.round(performance.now() / 1000),
    scroll: room > 0 ? Math.min(100, Math.round((window.scrollY / room) * 100)) : 0,
  };
}

const BROWSERS: [RegExp, string][] = [
  [/Edg\//, "Edge"],
  [/OPR\//, "Opera"],
  [/Firefox\/|FxiOS/, "Firefox"],
  [/SamsungBrowser/, "Samsung Internet"],
  [/Chrome\/|CriOS/, "Chrome"],
  [/Safari\//, "Safari"],
];

export const browser = () => BROWSERS.find(([pattern]) => pattern.test(navigator.userAgent))?.[1] ?? "your browser";

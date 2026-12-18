"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";

export type Theme = "light" | "dark";

type ShellValue = {
  theme: Theme;
  /** `from` is where the circle opens. */
  setTheme: (next: Theme, from?: HTMLElement | null) => void;
  /** With `href` it stays longer and can be opened. */
  toast: (text: string, href?: string) => void;
};

const ShellContext = createContext<ShellValue | null>(null);

export function useShell(): ShellValue {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell needs Shell around it");
  return value;
}

const YEAR_SECONDS = 31_536_000;

function remember(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR_SECONDS}; samesite=lax`;
}

function wipe(flip: () => void, from: HTMLElement) {
  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const html = document.documentElement;
  html.dataset.themeWipe = "";
  const run = document.startViewTransition(flip);
  run.ready
    .then(() =>
      html.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 620, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => undefined); // the wipe is decoration
  void run.finished.finally(() => delete html.dataset.themeWipe);
}

export function Shell({ initialTheme, zone, children }: { initialTheme: Theme; zone: string | null; children: ReactNode }) {
  const router = useRouter();
  const [theme, setThemeState] = useState(initialTheme);
  const [toasts, setToasts] = useState<{ id: number; text: string; href?: string }[]>([]);

  // Charts are drawn on the server, so it has to know the visitor's time zone.
  useEffect(() => {
    const offset = String(new Date().getTimezoneOffset());
    if (offset === (zone ?? "0")) return;
    remember("bb-tz", offset);
    router.refresh();
  }, [router, zone]);

  const setTheme = useCallback((next: Theme, from?: HTMLElement | null) => {
    remember("bb-theme", next);
    const flip = () => flushSync(() => setThemeState(next));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (from && !still && "startViewTransition" in document) wipe(flip, from);
    else flip();
  }, []);

  const toast = useCallback((text: string, href?: string) => {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list.slice(-2), { id, text, href }]);
    window.setTimeout(() => setToasts((list) => list.filter((item) => item.id !== id)), href ? 9000 : 3200);
  }, []);

  return (
    <ShellContext value={{ theme, setTheme, toast }}>
      <div className="app min-h-svh" data-theme={theme} data-custom-cursor-hide>
        {children}
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-3 bottom-[92px] z-[90] grid justify-items-center gap-2 lg:bottom-5"
        >
          {toasts.map((item) => (
            <p
              key={item.id}
              className="app-pop app-tip flex max-w-full items-center gap-2.5 rounded-full py-2.5 pr-4 pl-2.5 text-[13.5px] font-semibold"
            >
              <span className="grid size-[26px] flex-none place-items-center rounded-full bg-accent-muted text-black">
                <Check size={14} strokeWidth={2.6} aria-hidden="true" />
              </span>
              <span className="line-clamp-2 min-w-0 [overflow-wrap:anywhere]">{item.text}</span>
              {item.href ? (
                <Link
                  href={item.href}
                  className="app-link pointer-events-auto flex-none"
                  onClick={() => setToasts((list) => list.filter((other) => other.id !== item.id))}
                >
                  Open
                </Link>
              ) : null}
            </p>
          ))}
        </div>
      </div>
    </ShellContext>
  );
}

"use client";

import { Button } from "@/components/ui/button";
import { memberNav, moreNav, primaryNav } from "@/lib/nav";

/* On phones these two are the buttons above, so the small links leave them out. */
const IN_BUTTONS = new Set(["/login", "/signup"]);

type Props = { open: boolean; signedIn: boolean; onClose: () => void };

export function MenuOverlay({ open, signedIn, onClose }: Props) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className="fixed inset-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-black text-white"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-6 pt-24 pb-8 md:px-12 md:pt-32 md:pb-10 short:pt-20 lg:px-16">
        <ol className="flex flex-col">
          {primaryNav.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="group grid grid-cols-[3.25rem_1fr] items-baseline border-b border-white/15 py-3 md:grid-cols-[4.5rem_1fr] md:py-4 short:py-2"
                onClick={onClose}
              >
                <span className="text-xs tracking-[0.14em] text-white/50">({item.number})</span>
                <span className="text-[clamp(28px,4.5vw,56px)] leading-[1.15] tracking-[0.015em] uppercase group-hover:text-[#20e7b7]">
                  {item.label}
                </span>
              </a>
            </li>
          ))}
        </ol>
        {/* Below 640px the header has no room for these two. */}
        {signedIn ? null : (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:hidden">
            <Button href="/signup" variant="solid" className="px-4" onClick={onClose}>
              Start free
            </Button>
            <Button href="/login" variant="outline" className="px-4" onClick={onClose}>
              Log in
            </Button>
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-8 pt-8 text-[13px] tracking-[0.14em] md:pt-12 lg:text-xs uppercase">
          <div className="flex flex-wrap items-center gap-x-6 lg:gap-y-3">
            <span className="text-white/40">More</span>
            {(signedIn ? memberNav : moreNav).map((item) => (
              <a key={item.href} href={item.href} className={`min-h-11 items-center hover:text-[#20e7b7] lg:min-h-0 ${IN_BUTTONS.has(item.href) ? "hidden sm:inline-flex" : "inline-flex"}`} onClick={onClose}>
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

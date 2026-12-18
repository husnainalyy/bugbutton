"use client";

import { memberNav, moreNav, primaryNav } from "@/lib/nav";

type Props = { open: boolean; signedIn: boolean; onClose: () => void };

export function MenuOverlay({ open, signedIn, onClose }: Props) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-black text-white"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-6 pt-32 pb-10 md:px-12 lg:px-16">
        <ol className="flex flex-col">
          {primaryNav.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="group grid grid-cols-[4.5rem_1fr] items-baseline border-b border-white/15 py-3 md:py-4"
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
        <div className="mt-auto flex flex-wrap items-end justify-between gap-8 pt-12 text-xs tracking-[0.14em] uppercase">
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <span className="text-white/40">More</span>
            {(signedIn ? memberNav : moreNav).map((item) => (
              <a key={item.href} href={item.href} className="hover:text-[#20e7b7]" onClick={onClose}>
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

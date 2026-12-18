"use client";

import { CircleHelp, CreditCard, Globe, LogOut, Settings, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { signOut } from "@/lib/auth/actions";
import { useDismiss } from "./use-dismiss";

const LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
  { href: "/dashboard/billing", label: "Billing and plan", icon: CreditCard },
  { href: "/dashboard/sites", label: "Your sites", icon: Globe },
  { href: "/dashboard/help", label: "Help center", icon: CircleHelp },
];
const ROW =
  "flex min-h-11 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[14px] font-semibold hover:bg-[var(--well)] focus-visible:outline-offset-[-2px]";

type Props = { initials: string; name: string; email: string; plan: string };

/** The avatar, and the list of pages it opens. */
export function AccountMenu({ initials, name, email, plan }: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(box, open, close);

  return (
    <div
      ref={box}
      className="relative flex-none"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close(); // tabbed past the end
      }}
    >
      <button
        type="button"
        aria-label="Your account"
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen(!open)}
        className="grid size-11 place-items-center rounded-full bg-[var(--glass-2)] p-[3px] shadow-[inset_0_0_0_1px_var(--rim)]"
      >
        <span aria-hidden="true" className="grid size-full place-items-center rounded-full bg-accent-muted text-[12.5px] font-bold text-black">
          {initials}
        </span>
      </button>
      {open ? (
        <nav
          id="account-menu"
          aria-label="Your account"
          className="app-pop app-float absolute top-[calc(100%+10px)] right-0 z-50 w-[min(280px,calc(100vw-32px))] rounded-[22px] p-2"
        >
          <div className="mb-1 border-b border-[var(--line)] px-3 pt-2 pb-3">
            {name ? <p className="truncate text-[14px] font-semibold">{name}</p> : null}
            <p className="app-quiet truncate text-[13px]">{email}</p>
            <p className="app-quiet text-[13px]">{plan} plan</p>
          </div>
          <ul className="grid gap-0.5">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close} className={ROW}>
                  <link.icon size={17} aria-hidden="true" />
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="mt-1 border-t border-[var(--line)] pt-1">
              <form action={signOut}>
                <button type="submit" className={ROW}>
                  <LogOut size={17} aria-hidden="true" />
                  Log out
                </button>
              </form>
            </li>
          </ul>
        </nav>
      ) : null}
    </div>
  );
}

"use client";

import {
  Bell,
  CircleHelp,
  CreditCard,
  Globe,
  Inbox,
  LayoutGrid,
  LogOut,
  Moon,
  MoreHorizontal,
  Plus,
  Settings,
  Sun,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { signOut } from "@/lib/auth/actions";
import type { Notice } from "@/lib/dashboard/notices";
import { NoticeList } from "./notices";
import { useShell } from "./shell";

type Page = { href: string; label: string; icon: LucideIcon };

const TABS: Page[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { href: "/dashboard/reports", label: "Reports", icon: Inbox },
  { href: "/dashboard/sites", label: "Sites", icon: Globe },
  { href: "/dashboard/billing", label: "Billing", icon: CreditCard },
];
const TOOLS: Page[] = [
  { href: "/dashboard/sites/new", label: "Add a site", icon: Plus },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
  { href: "/dashboard/help", label: "Help center", icon: CircleHelp },
];
/** On phones these three are in the bar and the rest open from "More". */
const PHONE_BAR = TABS.slice(0, 3);
const PHONE_MORE = [TABS[3], ...TOOLS];

/** The most exact match wins, so "Add a site" does not also light up Sites in the dock. */
function useCurrent(pages: Page[]) {
  const path = usePathname();
  return pages
    .filter((page) => path === page.href || (page.href !== "/dashboard" && path.startsWith(`${page.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

const currentPage = (on: boolean) => (on ? ("page" as const) : undefined);

function NewCount({ count }: { count: number }) {
  return (
    <span className="min-w-5 rounded-full bg-accent-muted px-1.5 text-center text-[11px] leading-5 font-bold text-black">
      {count}
      <span className="sr-only"> new</span>
    </span>
  );
}

/** The pill tabs across the top. One pill slides to the open page. */
export function TopTabs({ newCount }: { newCount: number }) {
  const current = useCurrent(TABS);
  const listRef = useRef<HTMLUListElement>(null);
  const [pill, setPill] = useState<{ x: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const place = () => {
      const tab = list.querySelector<HTMLElement>('[aria-current="page"]');
      setPill(tab ? { x: tab.offsetLeft, width: tab.offsetWidth } : null);
    };
    const observer = new ResizeObserver(place); // also fires once at the start, and when the font loads
    observer.observe(list);
    place();
    return () => observer.disconnect();
  }, [current, newCount]);

  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul ref={listRef} className="relative flex gap-0.5 rounded-full bg-[var(--glass)] p-1 shadow-[inset_0_0_0_1px_var(--rim)]">
        {pill ? (
          <li
            aria-hidden="true"
            className="absolute inset-y-1 left-0 rounded-full bg-[var(--pill)] transition-[transform,width] duration-500 ease-[var(--ease)] motion-reduce:transition-none"
            style={{ width: pill.width, transform: `translateX(${pill.x}px)` }}
          />
        ) : null}
        {TABS.map((page) => (
          <li key={page.href}>
            <Link
              href={page.href}
              aria-current={currentPage(page.href === current)}
              className="relative flex h-10 items-center gap-2 rounded-full px-[18px] text-[14px] font-semibold transition-colors duration-300 hover:bg-[var(--well)] aria-[current=page]:bg-transparent aria-[current=page]:text-[var(--on-pill)]"
            >
              {page.label}
              {page.href === "/dashboard/reports" && newCount > 0 ? <NewCount count={newCount} /> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function DockLink({ page, current, className = "", count = 0 }: { page: Page; current?: string; className?: string; count?: number }) {
  return (
    <Link
      href={page.href}
      aria-label={count > 0 ? `${page.label}, ${count} new` : page.label}
      aria-current={currentPage(page.href === current)}
      className={`app-dock-btn ${className}`}
    >
      <page.icon size={18} aria-hidden="true" />
      {count > 0 ? (
        <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 rounded-full shadow-[0_0_0_2px_var(--dock)]">
          <NewCount count={count} />
        </span>
      ) : null}
      <span className="app-dock-tip">{page.label}</span>
    </Link>
  );
}

function ThemeButton() {
  const { theme, setTheme } = useShell();
  const next = theme === "dark" ? "light" : "dark";
  const Icon = theme === "dark" ? Sun : Moon;
  return (
    <button type="button" aria-label={`Switch to ${next} mode`} className="app-dock-btn" onClick={(event) => setTheme(next, event.currentTarget)}>
      <Icon size={18} aria-hidden="true" />
      <span className="app-dock-tip">{next === "dark" ? "Dark mode" : "Light mode"}</span>
    </button>
  );
}

function MoreSheet() {
  const sheet = useRef<HTMLDialogElement>(null);
  const current = useCurrent(PHONE_MORE);
  const close = () => sheet.current?.close();
  const row = "flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[15px] font-semibold hover:bg-[var(--well)] aria-[current=page]:bg-[var(--pill)] aria-[current=page]:text-[var(--on-pill)]";
  return (
    <>
      <button
        type="button"
        aria-label="More pages"
        aria-haspopup="dialog"
        aria-current={currentPage(Boolean(current))}
        className="app-dock-btn lg:hidden"
        onClick={() => sheet.current?.showModal()}
      >
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
      <dialog
        ref={sheet}
        aria-label="More pages"
        className="app-sheet app-float"
        onClick={(event) => {
          if (event.target === event.currentTarget) close(); // a tap outside
        }}
      >
        <ul className="grid gap-0.5">
          {PHONE_MORE.map((page) => (
            <li key={page.href}>
              <Link href={page.href} onClick={close} aria-current={currentPage(page.href === current)} className={row}>
                <page.icon size={18} aria-hidden="true" />
                {page.label}
              </Link>
            </li>
          ))}
          <li className="mt-1 border-t border-[var(--line)] pt-1">
            <form action={signOut}>
              <button type="submit" className={row}>
                <LogOut size={18} aria-hidden="true" />
                Log out
              </button>
            </form>
          </li>
        </ul>
      </dialog>
    </>
  );
}

const Rule = () => <span aria-hidden="true" className="mx-1 my-2.5 w-px bg-white/20 lg:mx-2.5 lg:my-1 lg:h-px lg:w-auto" />;

/** A dark pill at the left edge. On phones it is the bar at the bottom. */
export function Dock({ newCount, notices }: { newCount: number; notices: Notice[] }) {
  const tab = useCurrent(TABS);
  const tool = useCurrent(TOOLS);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex justify-center lg:inset-x-auto lg:top-0 lg:bottom-0 lg:left-5 lg:items-center">
      <nav
        aria-label="Tools"
        className="pointer-events-auto relative flex gap-1 rounded-full bg-[var(--dock)] p-1.5 shadow-[0_20px_40px_-18px_rgb(0_0_0/50%)] lg:flex-col lg:p-2"
      >
        {PHONE_BAR.map((page) => (
          <DockLink key={page.href} page={page} current={tab} className="lg:hidden" count={page.label === "Reports" ? newCount : 0} />
        ))}
        {TOOLS.map((page) => (
          <DockLink key={page.href} page={page} current={tool} className="max-lg:hidden" />
        ))}
        <MoreSheet />
        <Rule />
        <NoticeBell notices={notices} />
        <ThemeButton />
        <form action={signOut} className="contents max-lg:hidden">
          <button type="submit" aria-label="Log out" className="app-dock-btn">
            <LogOut size={18} aria-hidden="true" />
            <span className="app-dock-tip">Log out</span>
          </button>
        </form>
      </nav>
    </div>
  );
}

function NoticeBell({ notices }: { notices: Notice[] }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const [openedOn, setOpenedOn] = useState(path);
  const unread = notices.filter((notice) => notice.unread).length;
  const shown = open && openedOn === path; // moving to another page closes it

  return (
    <NoticeList notices={notices} open={shown} onClose={() => setOpen(false)}>
      <button
        type="button"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-haspopup="dialog"
        aria-expanded={shown}
        className="app-dock-btn"
        onClick={() => {
          setOpen(!shown);
          setOpenedOn(path);
        }}
      >
        <Bell size={18} aria-hidden="true" />
        {unread > 0 ? (
          <span aria-hidden="true" className="absolute top-2.5 right-[11px] size-2 rounded-full bg-accent-muted shadow-[0_0_0_2px_var(--dock)]" />
        ) : null}
        <span className="app-dock-tip">Notifications</span>
      </button>
    </NoticeList>
  );
}

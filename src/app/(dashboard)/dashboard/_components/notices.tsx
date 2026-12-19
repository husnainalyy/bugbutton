"use client";

import { Bell, CircleCheck, Clock, Gauge, Inbox, Lock, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { markNoticesRead } from "@/lib/account/actions";
import { relativeTime } from "@/lib/dashboard/format";
import type { Notice } from "@/lib/dashboard/notices";
import { useShell } from "./shell";
import { useDismiss } from "./use-dismiss";

const ICONS: Record<Notice["kind"], LucideIcon> = {
  report: Inbox,
  locked: Lock,
  connected: CircleCheck,
  waiting: Clock,
  limit: Gauge,
};
const CHECK_MS = 15_000;

/** The things that arrive by themselves. The other notices follow from them. */
const arrivals = (notices: Notice[]) => notices.filter((notice) => ["report", "locked", "connected"].includes(notice.kind));
const newest = (notices: Notice[]) => Math.max(0, ...arrivals(notices).map((notice) => Date.parse(notice.at)));

/** Asks the server if something new arrived, then reloads the page data. Only while the tab is in view. */
function useLiveNotices(notices: Notice[]) {
  const router = useRouter();
  const { toast } = useShell();
  const [refreshing, start] = useTransition();
  const known = useRef(0);
  const told = useRef<number | null>(null);

  useEffect(() => {
    known.current = Math.max(known.current, newest(notices));
    const before = told.current;
    told.current = Math.max(before ?? 0, known.current);
    if (before === null) return; // the first load is not news
    const fresh = arrivals(notices).filter((notice) => Date.parse(notice.at) > before);
    if (fresh.length === 1) toast(fresh[0].text, fresh[0].href);
    if (fresh.length > 1) toast(`${fresh.length} new notifications`, "/dashboard/reports");
  }, [notices, toast]);

  useEffect(() => {
    if (refreshing) return;
    let asking = false;
    const check = async () => {
      if (asking || document.visibilityState !== "visible") return;
      asking = true;
      try {
        const response = await fetch("/dashboard/notices", { signal: AbortSignal.timeout(CHECK_MS) });
        const { latest } = (await response.json()) as { latest: number };
        if (latest > known.current) {
          known.current = latest;
          start(() => router.refresh());
        }
      } catch {
        // Offline or signed out. The next check tries again.
      } finally {
        asking = false;
      }
    };
    const timer = window.setInterval(check, CHECK_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [refreshing, router]);
}

/** The bell and the panel it opens. Opening it marks everything as read. */
export function NoticeBell({ notices }: { notices: Notice[] }) {
  const box = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const [justRead, setJustRead] = useState<ReadonlySet<string>>(new Set());
  const [allRead, setAllRead] = useOptimistic(false);
  const [, start] = useTransition();
  const open = openedOn === path; // moving to another page closes it
  const close = useCallback(() => setOpenedOn(null), []);
  useDismiss(box, open, close);
  useLiveNotices(notices);

  const unread = notices.filter((notice) => notice.unread);
  const count = allRead ? 0 : unread.length;

  function toggle() {
    if (open) return close();
    setOpenedOn(path);
    setJustRead(new Set(unread.map((notice) => notice.id))); // still marked as new while you read them
    if (unread.length === 0) return;
    start(async () => {
      setAllRead(true);
      await markNoticesRead(notices[0].at);
    });
  }

  return (
    <div ref={box} className="contents">
      <button
        type="button"
        aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="app-dock-btn"
        onClick={toggle}
      >
        <Bell size={18} aria-hidden="true" />
        {count > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 min-w-5 rounded-full bg-accent-muted px-1.5 text-center text-[11px] leading-5 font-bold text-black shadow-[0_0_0_2px_var(--dock)]"
          >
            {count}
          </span>
        ) : null}
        <span className="app-dock-tip">Notifications</span>
      </button>
      {open ? (
        <div className="absolute bottom-[calc(100%+10px)] left-1/2 w-[min(370px,calc(100vw-24px))] -translate-x-1/2 lg:bottom-auto lg:left-[calc(100%+14px)] lg:top-1/2 lg:translate-x-0 lg:-translate-y-1/2">
          <div role="dialog" aria-label="Notifications" className="app-pop app-float overflow-hidden rounded-[22px]">
            <div className="flex min-h-12 items-center justify-between border-b border-[var(--line)] px-4 py-2">
              <h2 className="text-[14px] font-bold">Notifications</h2>
              <Link href="/dashboard/settings#emails" onClick={close} className="app-link text-[12.5px]">
                Email settings
              </Link>
            </div>
            {notices.length === 0 ? (
              <p className="app-quiet px-4 py-8 text-center">Nothing yet. New reports show up here.</p>
            ) : (
              <ul className="max-h-[min(440px,60svh)] overflow-y-auto" data-lenis-prevent>
                {notices.map((notice) => {
                  const Icon = ICONS[notice.kind];
                  const isNew = notice.unread || justRead.has(notice.id);
                  return (
                    <li key={notice.id} className="border-b border-[var(--line)] last:border-b-0">
                      <Link
                        href={notice.href}
                        onClick={close}
                        className="flex items-start gap-3 px-4 py-3 hover:bg-[var(--well)] focus-visible:outline-offset-[-2px]"
                      >
                        <span
                          className={`grid size-8 flex-none place-items-center rounded-full ${isNew ? "bg-accent-muted text-black" : "bg-[var(--well)]"}`}
                        >
                          <Icon size={16} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className={`line-clamp-2 text-[13.5px] [overflow-wrap:anywhere] ${isNew ? "font-semibold" : ""}`}>{notice.text}</span>
                          <span className="app-faint block text-[12px]">
                            {relativeTime(notice.at)}
                            {isNew ? ", new" : ""}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

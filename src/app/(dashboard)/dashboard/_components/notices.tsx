"use client";

import { CircleCheck, Clock, Gauge, Inbox, Lock, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useRef, useTransition, type ReactNode } from "react";
import { markNoticesRead } from "@/lib/account/actions";
import { relativeTime } from "@/lib/dashboard/format";
import type { Notice } from "@/lib/dashboard/notices";
import { useDismiss } from "./use-dismiss";

const ICONS: Record<Notice["kind"], LucideIcon> = {
  report: Inbox,
  locked: Lock,
  connected: CircleCheck,
  waiting: Clock,
  limit: Gauge,
};

type Props = { notices: Notice[]; open: boolean; onClose: () => void; children: ReactNode };

/** The bell (children) and the panel it opens. */
export function NoticeList({ notices, open, onClose, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [, start] = useTransition();
  const [allRead, setAllRead] = useOptimistic(false);

  useDismiss(box, open, onClose);

  const unread = allRead ? 0 : notices.filter((notice) => notice.unread).length;

  return (
    <div ref={box} className="contents">
      {children}
      {open ? (
        <div className="absolute bottom-[calc(100%+10px)] left-1/2 w-[min(370px,calc(100vw-24px))] -translate-x-1/2 lg:bottom-auto lg:left-[calc(100%+14px)] lg:top-1/2 lg:translate-x-0 lg:-translate-y-1/2">
          <div role="dialog" aria-label="Notifications" className="app-pop app-float overflow-hidden rounded-[22px]">
            <div className="flex min-h-12 items-center justify-between border-b border-[var(--line)] px-4 py-2">
              <h2 className="text-[14px] font-bold">Notifications</h2>
              {unread > 0 ? (
                <button
                  type="button"
                  className="app-link min-h-8 text-[12.5px]"
                  onClick={() =>
                    start(async () => {
                      setAllRead(true);
                      await markNoticesRead();
                    })
                  }
                >
                  Mark all read
                </button>
              ) : null}
            </div>
            {notices.length === 0 ? (
              <p className="app-quiet px-4 py-8 text-center">Nothing yet. New reports show up here.</p>
            ) : (
              <ul className="max-h-[min(440px,60svh)] overflow-y-auto" data-lenis-prevent>
                {notices.map((notice) => {
                  const Icon = ICONS[notice.kind];
                  const isNew = notice.unread && !allRead;
                  return (
                    <li key={notice.id} className="border-b border-[var(--line)] last:border-b-0">
                      <Link
                        href={notice.href}
                        onClick={onClose}
                        className={`flex gap-3 px-4 py-3 hover:bg-[var(--well)] focus-visible:outline-offset-[-2px] ${isNew ? "bg-[var(--well)]" : ""}`}
                      >
                        <span className="grid size-8 flex-none place-items-center rounded-full bg-[var(--well)]">
                          <Icon size={16} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="line-clamp-2 text-[13.5px] [overflow-wrap:anywhere]">{notice.text}</span>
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

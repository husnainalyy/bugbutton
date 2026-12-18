import { Check, Clock, Lock } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { ReportStatus, Site } from "@/lib/dashboard/data";
import { fullTime, relativeTime } from "@/lib/dashboard/format";
import { cn } from "@/lib/utils";

const order = (i: number) => ({ "--i": i }) as CSSProperties;

/** `beside` sits right after the title, `action` at the other end of the row. The mint full stop is the landing page's. */
export function PageTitle({ children, beside, action }: { children: ReactNode; beside?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex min-h-12 flex-wrap items-center justify-between gap-x-8 gap-y-3">
      <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2">
        <h1 className="min-w-0 text-[30px] leading-[1.05] font-semibold tracking-[-0.03em] [overflow-wrap:anywhere] lg:text-[36px]">
          {children}
          <span aria-hidden="true" className="text-accent-muted">
            .
          </span>
        </h1>
        {beside}
      </div>
      {action}
    </div>
  );
}

type PaneProps = { i?: number; dark?: boolean; className?: string; title?: string; action?: ReactNode; children: ReactNode };

export function Pane({ i = 0, dark = false, className, title, action, children }: PaneProps) {
  return (
    <section aria-label={title} style={order(i)} className={cn("app-land min-w-0 p-5 max-sm:p-4", dark ? "app-dark" : "app-pane", className)}>
      {title ? (
        <header className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-3">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em]">{title}</h2>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}

const STATUS: Record<ReportStatus, { label: string; dot: string }> = {
  new: { label: "New", dot: "bg-accent-muted" },
  copied: { label: "Prompt copied", dot: "bg-[var(--c1)]" },
  resolved: { label: "Resolved", dot: "bg-[var(--c2)]" },
};

export function StatusLabel({ status }: { status: ReportStatus | "locked" }) {
  return (
    <span className="inline-flex items-center gap-2 align-middle text-[13px] font-medium whitespace-nowrap">
      {status === "locked" ? (
        <Lock size={13} aria-hidden="true" />
      ) : (
        <span aria-hidden="true" className={cn("size-2 rounded-full", STATUS[status].dot)} />
      )}
      {status === "locked" ? "Locked" : STATUS[status].label}
    </span>
  );
}

export function SiteStatus({ site }: { site: Pick<Site, "last_seen_at"> }) {
  if (!site.last_seen_at) {
    return (
      <span className="app-quiet inline-flex items-center gap-1.5 text-[13px] font-medium">
        <Clock size={14} aria-hidden="true" />
        Waiting for the first visit
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 text-[13px] font-medium">
      <span className="inline-flex size-[18px] items-center justify-center rounded-full bg-accent-muted text-black">
        <Check size={12} strokeWidth={3} aria-hidden="true" />
      </span>
      Connected
      <span className="app-quiet font-normal">
        Last visit <Time iso={site.last_seen_at} />
      </span>
    </span>
  );
}

export function Time({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} title={fullTime(iso)}>
      {relativeTime(iso)}
    </time>
  );
}

/** One sentence that says why, and one button. */
export function Paywall({ reason }: { reason: string }) {
  return (
    <div className="app-dark app-land grid justify-items-start gap-4 p-6">
      <Lock size={20} aria-hidden="true" />
      <p className="max-w-[46ch] text-[20px] leading-[1.3] font-semibold tracking-[-0.02em]">{reason}</p>
      <Link href="/dashboard/billing" className="app-btn app-btn-ink">
        Upgrade to Pro
      </Link>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-2 px-4 py-12 text-center">
      <p className="text-[16px] font-semibold">{title}</p>
      <div className="app-quiet max-w-[46ch]">{children}</div>
    </div>
  );
}

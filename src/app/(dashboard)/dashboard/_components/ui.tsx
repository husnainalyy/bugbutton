import { ArrowLeft, Check, Clock, Lock, Pause } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { billingPath } from "@/lib/billing/offer";
import type { Site } from "@/lib/dashboard/data";
import { fullTime, relativeTime } from "@/lib/dashboard/format";
import { STATUS, type ReportStatus } from "@/lib/dashboard/status";
import { cn } from "@/lib/utils";

const order = (i: number) => ({ "--i": i }) as CSSProperties;

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mb-3 inline-flex min-h-11 items-center gap-2 font-semibold">
      <ArrowLeft size={16} aria-hidden="true" />
      {children}
    </Link>
  );
}

type Figure = { label: string; value: number; note: string };

/** Four plain numbers in a row. The first one is the one to look at. */
export function FigureTiles({ label, figures }: { label: string; figures: Figure[] }) {
  return (
    <section aria-label={label} className="mb-4 grid grid-cols-2 gap-4 max-sm:gap-2.5 xl:grid-cols-4">
      {figures.map((figure, i) => (
        <div
          key={figure.label}
          className={`app-land grid gap-2 px-5 py-[18px] max-sm:p-4 ${i === 0 ? "app-tile app-tone-ink" : "app-pane"}`}
          style={order(i)}
        >
          <p className="app-quiet text-[13px] font-semibold">{figure.label}</p>
          <p className="text-[30px] leading-none font-semibold tracking-[-0.03em]">{figure.value}</p>
          <p className="app-faint truncate text-[12.5px]">{figure.note}</p>
        </div>
      ))}
    </section>
  );
}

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

type PaneProps = { id?: string; i?: number; dark?: boolean; className?: string; title?: string; action?: ReactNode; children: ReactNode };

export function Pane({ id, i = 0, dark = false, className, title, action, children }: PaneProps) {
  return (
    <section id={id} aria-label={title} style={order(i)} className={cn("app-land min-w-0 scroll-mt-6 p-5 max-sm:p-4", dark ? "app-dark" : "app-pane", className)}>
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

export function SiteStatus({ site }: { site: Pick<Site, "last_seen_at" | "paused"> }) {
  if (site.paused) {
    return (
      <span className="app-quiet inline-flex items-center gap-1.5 text-[13px] font-medium">
        <Pause size={14} aria-hidden="true" />
        Paused
      </span>
    );
  }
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
export function Paywall({ reason, children }: { reason: string; children?: ReactNode }) {
  return (
    <div className="app-dark app-land grid justify-items-start gap-4 p-6">
      <Lock size={20} aria-hidden="true" />
      <p className="max-w-[46ch] text-[20px] leading-[1.3] font-semibold tracking-[-0.02em]">{reason}</p>
      {children}
      <Link href={billingPath("pro", "month")} className="app-btn app-btn-ink">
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

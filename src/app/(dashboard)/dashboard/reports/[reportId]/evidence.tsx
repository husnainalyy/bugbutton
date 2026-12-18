import type { ReactNode } from "react";
import type { Report } from "@/lib/dashboard/data";
import { browserName } from "@/lib/dashboard/browser";
import { readEvidence } from "@/lib/dashboard/evidence";
import { Pane, Time } from "../../_components/ui";

export type EvidenceData = ReturnType<typeof readEvidence>;

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <h3 className="text-[14px] font-semibold">{title}</h3>
      {children}
    </div>
  );
}

/** Served by the picture route next to this page, which checks the session each time. */
function Picture({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return (
    <a href={src} target="_blank" rel="noopener" className={`block overflow-hidden rounded-[14px] bg-[var(--well)] shadow-[inset_0_0_0_1px_var(--line)] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- private, and gone when the report is deleted */}
      <img src={src} alt={alt} className="block max-h-[560px] w-full object-contain object-top" />
    </a>
  );
}

export function PicturesPane({ report }: { report: Report }) {
  const base = `/dashboard/reports/${report.id}/picture`;
  if (!report.screenshot_path && report.attachment_paths.length === 0) return null;
  return (
    <Pane title="What they saw">
      <div className="grid gap-3">
        {report.screenshot_path ? <Picture src={`${base}/0`} alt="Screenshot of the page when the report was sent" /> : null}
        {report.attachment_paths.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {report.attachment_paths.map((path, i) => (
              <Picture key={path} src={`${base}/${i + 1}`} alt={`Picture ${i + 1} the visitor added`} />
            ))}
          </div>
        ) : null}
        <p className="app-quiet text-[12.5px]">Text in fields was hidden before the screenshot left their browser.</p>
      </div>
    </Pane>
  );
}

export function CapturedPane({ evidence }: { evidence: EvidenceData }) {
  const { errors, requests, clicks, picked } = evidence;
  const nothing = errors.length + requests.length + clicks.length === 0 && !picked;
  return (
    <Pane i={2} title="What was captured">
      <div className="grid gap-6">
        {picked ? (
          <Part title="They pointed at">
            <p className="app-code">
              {picked.text ? <strong>{picked.text}</strong> : null}
              {picked.text ? "\n" : ""}
              {picked.selector}
            </p>
          </Part>
        ) : null}
        {errors.length > 0 ? (
          <Part title="Errors">
            {errors.map((line, i) => (
              <p key={i} className="app-code">
                {line}
              </p>
            ))}
          </Part>
        ) : null}
        {requests.length > 0 ? (
          <Part title="Failed requests">
            {requests.map((request, i) => (
              <p key={i} className="app-code">
                <strong>{[request.method, request.path ?? request.url, request.status || "no answer"].filter(Boolean).join(" ")}</strong>
                {request.body ? `\n${request.body}` : ""}
              </p>
            ))}
          </Part>
        ) : null}
        {clicks.length > 0 ? (
          <Part title="Last clicks">
            <ol className="flex flex-wrap gap-2">
              {clicks.map((click, i) => (
                <li key={i} title={click.selector} className="max-w-full truncate rounded-full bg-[var(--well)] px-3 py-1.5 text-[13px]">
                  {click.text || click.selector || "Unnamed element"}
                </li>
              ))}
            </ol>
          </Part>
        ) : null}
        {nothing ? <p className="app-quiet">No errors, failed requests or clicks were captured.</p> : null}
      </div>
    </Pane>
  );
}

function stay(seconds?: number) {
  if (seconds === undefined) return null;
  return seconds < 90 ? `${seconds} seconds` : `${Math.round(seconds / 60)} minutes`;
}

/** Only rows that have something to say. */
export function DetailsPane({ report, evidence, siteName }: { report: Report; evidence: EvidenceData; siteName: string }) {
  const { context, viewport } = evidence;
  const rows: [string, ReactNode][] = [
    ["Site", siteName],
    ["Page", report.page_path || "/"],
    ["Page title", context.title],
    ["Pages before", context.trail.length > 1 ? context.trail.slice(0, -1).join(", ") : null],
    ["Came from", context.from],
    ["Sent", <Time key="sent" iso={report.created_at} />],
    ["On the page", stay(context.secondsOnPage)],
    ["Browser", browserName(report.user_agent)],
    ["Window", viewport],
    ["Screen", context.screen],
    ["Touch", context.touch === undefined ? null : context.touch ? "Yes" : "No"],
    ["Language", context.language],
    ["Time zone", context.timezone],
    ["Connection", context.online === false ? "Offline" : context.network],
    ["Page load", context.loadMs === undefined ? null : `${(context.loadMs / 1000).toFixed(1)} seconds`],
    ["Scrolled", context.scroll === undefined ? null : `${context.scroll}% down`],
  ];
  return (
    <Pane i={4} title="Details">
      <dl className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4 gap-y-2.5 [&_dd]:[overflow-wrap:anywhere] [&_dt]:text-[color:var(--faint)]">
        {rows.map(([label, value]) =>
          value ? (
            <div key={label} className="contents">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ) : null,
        )}
      </dl>
    </Pane>
  );
}

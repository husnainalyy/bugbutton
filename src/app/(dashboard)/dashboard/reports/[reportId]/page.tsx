import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getAccount, getReport } from "@/lib/dashboard/data";
import { browserName } from "@/lib/dashboard/browser";
import { readEvidence } from "@/lib/dashboard/evidence";
import { AutoRefresh, CopyPrompt, DeleteReport, ResolveButton, RewritePrompt } from "../../_components/client";
import { Pane, Paywall, StatusLabel, Time } from "../../_components/ui";

export const metadata: Metadata = { title: "Report · BugButton" };

function Back() {
  return (
    <Link href="/dashboard/reports" className="mb-5 inline-flex min-h-11 items-center gap-2 font-semibold">
      <ArrowLeft size={16} aria-hidden="true" />
      All reports
    </Link>
  );
}

function Evidence({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <h3 className="text-[14px] font-semibold">{title}</h3>
      {children}
    </div>
  );
}

export default async function ReportPage({ params }: { params: Promise<{ reportId: string }> }) {
  const { reportId } = await params;
  const [report, account] = await Promise.all([getReport(reportId), getAccount()]);

  if (!report) {
    const locked = account.reports.find((item) => item.id === reportId && item.locked);
    if (!locked) notFound();
    const limit = account.limits.reportsPerMonth;
    return (
      <>
        <Back />
        <p className="app-quiet mb-4 [overflow-wrap:anywhere]">
          {locked.siteName}, {locked.page}, <Time iso={locked.createdAt} />
        </p>
        <Paywall
          reason={`${Math.min(account.usedThisMonth, limit)} of ${limit} ${account.limits.name.toLowerCase()} reports used this month. Upgrade to read this one.`}
        />
      </>
    );
  }

  const site = account.sites.find((item) => item.id === report.site_id);
  const evidence = readEvidence(report);
  const browser = browserName(report.user_agent);
  const hasEvidence = evidence.errors.length + evidence.requests.length + evidence.clicks.length > 0;

  return (
    <>
      {report.ai_status === "pending" ? <AutoRefresh seconds={2} /> : null}
      <Back />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <StatusLabel status={report.status} />
          <h1 className="mt-2 max-w-[28ch] text-[28px] leading-[1.1] font-semibold tracking-[-0.03em] [overflow-wrap:anywhere] lg:text-[36px]">
            {report.message.length > 120 ? `${report.message.slice(0, 120)}...` : report.message}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <ResolveButton id={report.id} resolved={report.status === "resolved"} />
          <DeleteReport id={report.id} />
        </div>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-12">
        <div className="grid min-w-0 gap-4 xl:col-span-7">
          <Pane
            dark
            title={report.ai_status === "fallback" ? "Basic prompt" : "Fix prompt"}
            action={
              report.fix_prompt ? (
                <CopyPrompt id={report.id} prompt={report.fix_prompt} isNew={report.status === "new"} />
              ) : null
            }
          >
            {report.fix_prompt ? (
              <p className="app-code">{report.fix_prompt}</p>
            ) : (
              <p className="app-quiet" role="status">
                {report.ai_status === "pending"
                  ? "Writing the fix prompt. This takes a few seconds."
                  : "There is no prompt for this report. The evidence below is complete."}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="app-quiet text-[12.5px]">A suggestion. Check it against the evidence.</p>
              {report.ai_status === "done" ? null : <RewritePrompt id={report.id} />}
            </div>
          </Pane>

          <Pane i={1} title="What was captured">
            <div className="grid gap-6">
              {evidence.errors.length > 0 ? (
                <Evidence title="Errors">
                  {evidence.errors.map((line, i) => (
                    <p key={i} className="app-code">
                      {line}
                    </p>
                  ))}
                </Evidence>
              ) : null}
              {evidence.requests.length > 0 ? (
                <Evidence title="Failed requests">
                  {evidence.requests.map((request, i) => (
                    <p key={i} className="app-code">
                      <strong>
                        {[request.method, request.path ?? request.url, request.status ?? "no answer"].filter(Boolean).join(" ")}
                      </strong>
                      {request.body ? `\n${request.body}` : ""}
                    </p>
                  ))}
                </Evidence>
              ) : null}
              {evidence.clicks.length > 0 ? (
                <Evidence title="Last clicks">
                  <ol className="flex flex-wrap gap-2">
                    {evidence.clicks.map((click, i) => (
                      <li key={i} title={click.selector} className="max-w-full truncate rounded-full bg-[var(--well)] px-3 py-1.5 text-[13px]">
                        {click.text || click.selector || "Unnamed element"}
                      </li>
                    ))}
                  </ol>
                </Evidence>
              ) : null}
              {hasEvidence ? null : <p className="app-quiet">No errors, failed requests or clicks were captured.</p>}
            </div>
          </Pane>
        </div>

        <div className="grid min-w-0 gap-4 xl:col-span-5">
          <Pane i={2} title="In plain words">
            <div className="grid gap-4 text-[15px]">
              {report.ai_summary ? <p>{report.ai_summary}</p> : null}
              {report.ai_cause ? (
                <div>
                  <h3 className="text-[14px] font-semibold">Likely cause</h3>
                  <p className="mt-1">{report.ai_cause}</p>
                </div>
              ) : null}
              <div>
                <h3 className="text-[14px] font-semibold">The visitor wrote</h3>
                <p className="mt-1 [overflow-wrap:anywhere] whitespace-pre-wrap">{report.message}</p>
              </div>
            </div>
          </Pane>
          <Pane i={3} title="Details">
            <dl className="grid grid-cols-[90px_minmax(0,1fr)] gap-x-4 gap-y-2.5 [&_dd]:[overflow-wrap:anywhere] [&_dt]:text-[var(--faint)]">
              <dt>Site</dt>
              <dd>{site?.name ?? "Deleted site"}</dd>
              <dt>Page</dt>
              <dd>{report.page_path || "/"}</dd>
              <dt>Sent</dt>
              <dd>
                <Time iso={report.created_at} />
              </dd>
              {browser ? (
                <>
                  <dt>Browser</dt>
                  <dd title={report.user_agent ?? undefined}>{browser}</dd>
                </>
              ) : null}
              {evidence.viewport ? (
                <>
                  <dt>Window</dt>
                  <dd>{evidence.viewport}</dd>
                </>
              ) : null}
            </dl>
          </Pane>
        </div>
      </div>
    </>
  );
}

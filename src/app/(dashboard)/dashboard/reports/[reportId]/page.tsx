import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { billingPath } from "@/lib/billing/offer";
import { getAccount, getReport, getReportEvents } from "@/lib/dashboard/data";
import { readEvidence } from "@/lib/dashboard/evidence";
import { KINDS } from "@/lib/dashboard/status";
import { readSent } from "@/lib/reports/answers";
import { AnswerVisitor, SentEmails } from "../../_components/answer-visitor";
import { AutoRefresh, CopyPrompt, DeleteReport, ResolveButton, RewritePrompt } from "../../_components/client";
import { BlurredReport, BlurredWords } from "../../_components/locked";
import { TicketPanel } from "../../_components/ticket-panel";
import { BackLink, Pane, Paywall, StatusLabel, Time } from "../../_components/ui";
import { CapturedPane, DetailsPane, PicturesPane } from "./evidence";

export const metadata: Metadata = { title: "Report · BugButton" };

export default async function ReportPage({ params }: { params: Promise<{ reportId: string }> }) {
  const { reportId } = await params;
  const [report, account] = await Promise.all([getReport(reportId), getAccount()]);

  if (!report) {
    const locked = account.reports.find((item) => item.id === reportId && item.locked);
    if (!locked) notFound();
    const limit = account.limits.reportsPerMonth;
    return (
      <>
        <BackLink href="/dashboard/reports">All reports</BackLink>
        <div className="mb-6">
          <p className="app-quiet flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium [overflow-wrap:anywhere]">
            <StatusLabel status="locked" />
            <span>{locked.siteName}</span>
            <span>{locked.page}</span>
            <Time iso={locked.createdAt} />
          </p>
          <h1 className="mt-4 mb-2">
            <span className="sr-only">A locked report from {locked.siteName}</span>
            <BlurredWords widths={[118, 74, 156, 92]} className="h-6" />
          </h1>
        </div>
        {/* Both in the same cell, so the paywall lies on top of the blurred report. */}
        <div className="grid">
          <div className="min-w-0 [grid-area:1/1]">
            <BlurredReport />
          </div>
          <div className="z-10 mx-4 mt-12 w-[min(480px,calc(100%-32px))] self-start justify-self-center rounded-[22px] shadow-[var(--pop)] [grid-area:1/1]">
            <Paywall
              reason={`${Math.min(account.usedThisMonth, limit)} of ${limit} ${account.limits.name.toLowerCase()} reports used this month. Upgrade to read this one.`}
            >
              <p className="app-quiet">A visitor sent this report and it is saved here. It opens as soon as you upgrade.</p>
            </Paywall>
          </div>
        </div>
      </>
    );
  }

  const site = account.sites.find((item) => item.id === report.site_id);
  const evidence = readEvidence(report);
  const hasTickets = account.limits.tickets;
  const events = await getReportEvents(report.id);
  const sent = events.filter((event) => event.kind === "told").map((event) => ({ id: event.id, at: event.created_at, ...readSent(event.body) }));
  const { reporter_name: name, reporter_email: email } = report;

  return (
    <>
      {report.ai_status === "pending" ? <AutoRefresh seconds={2} /> : null}
      <BackLink href="/dashboard/reports">All reports</BackLink>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="app-quiet flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium">
            <StatusLabel status={report.status} />
            <span>#{report.ticket_no}</span>
            <span>{KINDS[report.kind]}</span>
          </p>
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

          <PicturesPane report={report} />
          <CapturedPane evidence={evidence} />
        </div>

        <div className="grid min-w-0 gap-4 xl:col-span-5">
          <Pane i={1} title="Who sent it">
            {name || email ? (
              <div className="grid gap-3">
                <div className="[overflow-wrap:anywhere]">
                  {name ? <p className="text-[16px] font-semibold">{name}</p> : null}
                  {email ? <p className="app-quiet">{email}</p> : null}
                </div>
                {evidence.account ? (
                  <p className="app-quiet text-[13px] [overflow-wrap:anywhere]">
                    They were logged in to your app{evidence.account.id ? `. Account ${evidence.account.id}` : ""}.
                  </p>
                ) : (
                  <p className="app-quiet text-[13px]">They typed this themselves, so it is not checked.</p>
                )}
                {email ? (
                  <a href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Your report on ${site?.name ?? "our site"}`)}`} className="app-btn justify-self-start">
                    Write from your own inbox
                  </a>
                ) : (
                  <p className="app-quiet text-[13px]">They left no email, so you cannot answer them.</p>
                )}
              </div>
            ) : (
              <p className="app-quiet">This visitor was not logged in and left no name.</p>
            )}
          </Pane>
          {email ? (
            <Pane i={2} title="Answer them">
              <div className="grid gap-4">
                {sent.length > 0 ? <SentEmails sent={sent} /> : null}
                {hasTickets ? (
                  <AnswerVisitor
                    id={report.id}
                    resolved={report.status === "resolved"}
                    toldFixed={Boolean(report.reporter_told_at)}
                    sent={sent}
                    to={email}
                    answersTo={site?.notify_email ?? account.email}
                  />
                ) : (
                  <p className="app-quiet">
                    Ready emails, with credits if you want to give some, are part of Pro.{" "}
                    <Link href={billingPath("pro", "month")} className="app-link text-[color:var(--ink)]">
                      See Pro
                    </Link>
                  </p>
                )}
              </div>
            </Pane>
          ) : null}
          <Pane i={3} title="In plain words">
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
          <Pane i={4} title="Ticket">
            {hasTickets ? (
              <TicketPanel id={report.id} status={report.status} priority={report.priority} events={events} createdAt={report.created_at} />
            ) : (
              <p className="app-quiet">
                Priorities, notes and a board for your work are part of Pro.{" "}
                <Link href="/dashboard/tickets" className="app-link text-[color:var(--ink)]">
                  See tickets
                </Link>
              </p>
            )}
          </Pane>
          <DetailsPane report={report} evidence={evidence} siteName={site?.name ?? "Deleted site"} />
        </div>
      </div>
    </>
  );
}

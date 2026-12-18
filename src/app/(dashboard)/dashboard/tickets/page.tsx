import type { Metadata } from "next";
import { Check } from "lucide-react";
import { getAccount, REPORTS_SHOWN } from "@/lib/dashboard/data";
import { TicketBoard, type TicketItem } from "../_components/ticket-board";
import { PageTitle, Paywall } from "../_components/ui";

export const metadata: Metadata = { title: "Tickets · BugButton" };

const REASONS = [
  "Move each report from To do to In progress, Resolved or Closed",
  "Set a priority, so the worst bug is on top",
  "Keep notes and see what happened when",
  "Answer visitors with ready emails, and tell them about credits if you give some",
];

export default async function TicketsPage() {
  const { reports, sites, limits } = await getAccount();

  if (!limits.tickets) {
    return (
      <>
        <PageTitle>Tickets</PageTitle>
        <Paywall reason="Tickets turn your reports into a list of work. They are part of Pro.">
          <ul className="grid gap-2">
            {REASONS.map((reason) => (
              <li key={reason} className="app-quiet flex items-start gap-2.5 text-[15px]">
                <Check size={17} aria-hidden="true" className="mt-0.5 flex-none text-accent-muted" />
                {reason}
              </li>
            ))}
          </ul>
        </Paywall>
      </>
    );
  }

  const tickets = reports.filter((report): report is TicketItem => !report.locked);
  const locked = reports.length - tickets.length;
  return (
    <>
      <PageTitle>Tickets</PageTitle>
      <TicketBoard tickets={tickets} sites={sites.map(({ id, name }) => ({ id, name }))} />
      {tickets.length >= REPORTS_SHOWN ? <p className="app-quiet mt-3">Showing the latest {REPORTS_SHOWN} tickets.</p> : null}
      {locked > 0 ? <p className="app-quiet mt-3">{locked} locked reports are not on the board.</p> : null}
    </>
  );
}

"use client";

import { Image as ImageIcon, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition, type DragEvent } from "react";
import type { ReportItem } from "@/lib/dashboard/data";
import { COLUMNS, columnOf, KINDS, PRIORITIES, type ReportPriority, type ReportStatus } from "@/lib/dashboard/status";
import { setPriority, setReportStatus, type Result } from "@/lib/dashboard/ticket-actions";
import { cn } from "@/lib/utils";
import { Segmented } from "./segmented";
import { useShell } from "./shell";
import { Time } from "./ui";

export type TicketItem = Extract<ReportItem, { locked: false }>;
type Change = { id: string; status?: ReportStatus; priority?: ReportPriority };

const SHOWN = 25;
const RANK: Record<ReportPriority, number> = { urgent: 0, high: 1, normal: 2, low: 3 };

type Props = { tickets: TicketItem[]; sites: { id: string; name: string }[] };

/** Four columns. Drag a card, or use the menu on it. */
export function TicketBoard({ tickets, sites }: Props) {
  const { toast } = useShell();
  const [items, change] = useOptimistic(tickets, (list, next: Change) =>
    list.map((item) => (item.id === next.id ? { ...item, ...next } : item)),
  );
  const [, start] = useTransition();
  const [site, setSite] = useState("");
  const [query, setQuery] = useState("");
  const [column, setColumn] = useState<ReportStatus>("new");
  const [over, setOver] = useState<ReportStatus | null>(null);

  const words = query.trim().toLowerCase();
  const found = items
    .filter((item) => (!site || item.siteId === site) && `#${item.ticket} ${item.message} ${item.page} ${item.from ?? ""}`.toLowerCase().includes(words))
    .sort((a, b) => RANK[a.priority] - RANK[b.priority] || b.createdAt.localeCompare(a.createdAt));
  const columns = COLUMNS.map((item) => ({ ...item, tickets: found.filter((ticket) => item.holds.includes(ticket.status)) }));

  function save(next: Change, send: () => Promise<Result>) {
    start(async () => {
      change(next);
      const { error } = await send().catch(() => ({ error: "Could not save. Try again." }));
      if (error) toast(error);
    });
  }
  function move(id: string, status: ReportStatus) {
    const ticket = items.find((item) => item.id === id);
    if (ticket && columnOf(ticket.status).status !== status) save({ id, status }, () => setReportStatus(id, status));
  }
  function drop(event: DragEvent, status: ReportStatus) {
    event.preventDefault();
    setOver(null);
    move(event.dataTransfer.getData("text/plain"), status);
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="app-scrollless -m-1 max-w-full overflow-x-auto p-1 xl:hidden">
          <Segmented
            label="Column"
            items={columns.map(({ status, label, tickets: list }) => ({ id: status, label, count: list.length }))}
            value={column}
            onChange={setColumn}
          />
        </div>
        {sites.length > 1 ? (
          <select aria-label="Site" value={site} onChange={(event) => setSite(event.target.value)} className="app-input w-auto max-w-full rounded-full pr-9 text-[14px] font-semibold">
            <option value="">All sites</option>
            {sites.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        ) : null}
        <label className="relative ml-auto min-w-0 flex-[1_1_220px] sm:max-w-[320px]">
          <span className="sr-only">Search tickets</span>
          <Search size={16} aria-hidden="true" className="app-faint absolute top-1/2 left-3.5 -translate-y-1/2" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Words, person or #12" className="app-input rounded-full pl-10" />
        </label>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-4">
        {columns.map(({ status, label, empty, tickets: list }, i) => (
          <section
            key={status}
            aria-label={`${label}, ${list.length}`}
            style={{ "--i": i } as React.CSSProperties}
            onDragOver={(event) => {
              event.preventDefault();
              setOver(status);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
            }}
            onDrop={(event) => drop(event, status)}
            className={cn("app-pane app-land min-w-0 p-3", status !== column && "max-xl:hidden", over === status && "shadow-[inset_0_0_0_2px_var(--mark)]")}
          >
            <header className="flex items-center justify-between gap-2 px-2 pt-1 pb-3">
              <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{label}</h2>
              <span className="min-w-7 rounded-full bg-[var(--well)] px-2 text-center text-[12.5px] leading-7 font-semibold">{list.length}</span>
            </header>
            <ul className="grid min-h-[88px] content-start gap-2.5">
              {list.slice(0, SHOWN).map((ticket) => (
                <Card
                  key={ticket.id}
                  ticket={ticket}
                  onMove={(next) => move(ticket.id, next)}
                  onPriority={(priority) => save({ id: ticket.id, priority }, () => setPriority(ticket.id, priority))}
                />
              ))}
              {list.length === 0 ? <li className="app-faint px-2 py-6 text-center text-[13px]">{words || site ? "Nothing here matches." : empty}</li> : null}
            </ul>
            {list.length > SHOWN ? <p className="app-quiet px-2 pt-3 text-[13px]">And {list.length - SHOWN} more. Search to find them.</p> : null}
          </section>
        ))}
      </div>
    </>
  );
}

const MENU = "h-9 min-w-0 cursor-pointer rounded-[11px] bg-[var(--well)] px-2 text-[12.5px] font-semibold max-xl:h-11";

type CardProps = { ticket: TicketItem; onMove: (status: ReportStatus) => void; onPriority: (priority: ReportPriority) => void };

function Card({ ticket, onMove, onPriority }: CardProps) {
  const hot = ticket.priority === "urgent" || ticket.priority === "high";
  return (
    <li
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", ticket.id);
        event.dataTransfer.effectAllowed = "move";
      }}
      className="grid cursor-grab gap-2.5 rounded-[16px] bg-[var(--glass-3)] p-3.5 shadow-[0_1px_0_var(--line),inset_0_0_0_1px_var(--line)] active:cursor-grabbing"
    >
      <div className="app-faint flex items-center gap-2 text-[12px]">
        <span className="font-semibold">#{ticket.ticket}</span>
        <span className="truncate">{KINDS[ticket.kind]}</span>
        <span className="ml-auto flex-none">
          <Time iso={ticket.createdAt} />
        </span>
      </div>
      <Link href={`/dashboard/reports/${ticket.id}`} draggable={false} className="line-clamp-3 text-[14.5px] leading-[1.35] font-semibold [overflow-wrap:anywhere] hover:underline">
        {ticket.message}
      </Link>
      <div className="app-quiet flex min-w-0 items-center gap-3 text-[12.5px]">
        <span className="truncate">{ticket.siteName}</span>
        {ticket.from ? (
          <span className="flex min-w-0 items-center gap-1">
            <UserRound size={13} aria-hidden="true" className="flex-none" />
            <span className="truncate">{ticket.from}</span>
          </span>
        ) : null}
        {ticket.hasPicture ? <ImageIcon size={14} role="img" aria-label="Has a screenshot" className="ml-auto flex-none" /> : null}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select aria-label={`Status of #${ticket.ticket}`} value={columnOf(ticket.status).status} onChange={(event) => onMove(event.target.value as ReportStatus)} className={MENU}>
          {COLUMNS.map((item) => (
            <option key={item.status} value={item.status}>
              {item.label}
            </option>
          ))}
        </select>
        <select
          aria-label={`Priority of #${ticket.ticket}`}
          value={ticket.priority}
          onChange={(event) => onPriority(event.target.value as ReportPriority)}
          className={cn(MENU, hot && "bg-[var(--pill)] text-[color:var(--on-pill)]")}
        >
          {PRIORITIES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
    </li>
  );
}

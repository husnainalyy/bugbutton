"use client";

import { Send } from "lucide-react";
import { useOptimistic, useRef, useState, useTransition } from "react";
import type { ReportEventRow } from "@/lib/dashboard/data";
import { COLUMNS, columnOf, PRIORITIES, STATUS, type ReportPriority, type ReportStatus } from "@/lib/dashboard/status";
import { addNote, deleteNote, setPriority, setReportStatus, tellVisitor, type Result } from "@/lib/dashboard/ticket-actions";
import { Segmented } from "./segmented";
import { useShell } from "./shell";
import { Time } from "./ui";

function storyOf(event: ReportEventRow): string {
  if (event.kind === "status") return `Moved to ${STATUS[event.body as ReportStatus]?.label ?? event.body}`;
  if (event.kind === "priority") return `Priority set to ${PRIORITIES.find((item) => item.id === event.body)?.label ?? event.body}`;
  return event.kind === "told" ? "Told the visitor it is fixed" : event.body;
}

type Props = { id: string; status: ReportStatus; priority: ReportPriority; events: ReportEventRow[]; createdAt: string };

/** Status, priority, notes and what happened so far. */
export function TicketPanel({ id, status, priority, events, createdAt }: Props) {
  const [shown, show] = useOptimistic({ status, priority }, (before, next: Partial<{ status: ReportStatus; priority: ReportPriority }>) => ({ ...before, ...next }));
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const run = (work: () => Promise<Result>, after?: () => void) =>
    start(async () => {
      const { error } = await work().catch(() => ({ error: "Could not save. Try again." }));
      setProblem(error);
      if (!error) after?.();
    });

  return (
    <div className="grid gap-5">
      <div className="grid gap-4">
        <div className="app-scrollless -m-1 overflow-x-auto p-1">
          <Segmented
            small
            label="Status"
            items={COLUMNS.map((column) => ({ id: column.status, label: column.label }))}
            value={columnOf(shown.status).status}
            onChange={(next) => run(async () => (show({ status: next }), setReportStatus(id, next)))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[13px] font-semibold">Priority</span>
          <Segmented small label="Priority" items={PRIORITIES} value={shown.priority} onChange={(next) => run(async () => (show({ priority: next }), setPriority(id, next)))} />
        </div>
      </div>
      <ol aria-label="What happened" className="grid gap-2.5 border-t border-[var(--line)] pt-4">
        <li className="app-quiet flex flex-wrap justify-between gap-x-4 text-[13px]">
          <span>Report came in</span>
          <Time iso={createdAt} />
        </li>
        {events.map((event) =>
          event.kind === "note" ? (
            <li key={event.id} className="rounded-[14px] bg-[var(--well)] px-3.5 py-3">
              <p className="[overflow-wrap:anywhere] whitespace-pre-wrap">{event.body}</p>
              <p className="app-faint mt-1 flex items-center justify-between gap-4 text-[12.5px]">
                <Time iso={event.created_at} />
                <button type="button" className="-my-2 min-h-9 px-1 font-semibold hover:underline" disabled={pending} onClick={() => run(() => deleteNote(event.id))}>
                  Delete note
                </button>
              </p>
            </li>
          ) : (
            <li key={event.id} className="app-quiet flex flex-wrap justify-between gap-x-4 text-[13px]">
              <span>{storyOf(event)}</span>
              <Time iso={event.created_at} />
            </li>
          ),
        )}
      </ol>
      <form
        ref={form}
        className="grid gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const text = String(new FormData(event.currentTarget).get("note") ?? "");
          run(() => addNote(id, text), () => form.current?.reset());
        }}
      >
        <label htmlFor="ticket-note" className="text-[13px] font-semibold">
          Add a note
        </label>
        <textarea id="ticket-note" name="note" rows={2} maxLength={1000} placeholder="Only you see notes." className="app-input h-auto resize-y py-2.5" />
        <p role="alert" className="app-error empty:hidden">
          {problem}
        </p>
        <button type="submit" className="app-btn justify-self-start" disabled={pending}>
          Save note
        </button>
      </form>
    </div>
  );
}

/** One email, once. */
export function TellVisitor({ id }: { id: string }) {
  const { toast } = useShell();
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="grid justify-items-start gap-2">
      <button
        type="button"
        className="app-btn"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const { error } = await tellVisitor(id);
            setProblem(error);
            if (!error) toast("Email sent to the visitor");
          })
        }
      >
        <Send size={15} aria-hidden="true" />
        {pending ? "Sending" : "Tell them it is fixed"}
      </button>
      <p role="alert" className="app-error empty:hidden">
        {problem}
      </p>
    </div>
  );
}

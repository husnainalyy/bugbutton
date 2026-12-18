import type { Database } from "@/types/database";

type Enums = Database["public"]["Enums"];
export type ReportStatus = Enums["report_status"];
export type ReportKind = Enums["report_kind"];
export type ReportPriority = Enums["report_priority"];

export const STATUS: Record<ReportStatus, { label: string; dot: string }> = {
  new: { label: "New", dot: "bg-accent-muted" },
  copied: { label: "Prompt copied", dot: "bg-[var(--c1)]" },
  in_progress: { label: "In progress", dot: "border-[2.5px] border-accent-muted" },
  resolved: { label: "Resolved", dot: "bg-[var(--c2)]" },
  closed: { label: "Closed", dot: "border-2 border-[var(--c2)]" },
};

export const KINDS: Record<ReportKind, string> = { broken: "Broken", looks_wrong: "Looks wrong", idea: "Idea" };

export const PRIORITIES: { id: ReportPriority; label: string }[] = [
  { id: "low", label: "Low" },
  { id: "normal", label: "Normal" },
  { id: "high", label: "High" },
  { id: "urgent", label: "Urgent" },
];

/** The columns of the ticket board. `status` is what a ticket becomes when it is dropped there. */
export const COLUMNS: { status: ReportStatus; label: string; holds: ReportStatus[]; empty: string }[] = [
  { status: "new", label: "To do", holds: ["new", "copied"], empty: "Nothing waiting." },
  { status: "in_progress", label: "In progress", holds: ["in_progress"], empty: "Drop a ticket here when you start on it." },
  { status: "resolved", label: "Resolved", holds: ["resolved"], empty: "Fixed tickets land here." },
  { status: "closed", label: "Closed", holds: ["closed"], empty: "For tickets you will not fix." },
];

export const columnOf = (status: ReportStatus) => COLUMNS.find((column) => column.holds.includes(status)) ?? COLUMNS[0];
export const isDone = (status: ReportStatus) => status === "resolved" || status === "closed";

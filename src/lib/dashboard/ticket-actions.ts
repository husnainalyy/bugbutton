"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireClaims } from "@/lib/auth/session";
import { getReport, getReportEvents, type Report } from "@/lib/dashboard/data";
import { sendEmail } from "@/lib/email/send";
import { answerEmail } from "@/lib/email/templates";
import { PLANS } from "@/lib/plans";
import { answerSchema, readSent, writeSent, type Answer } from "@/lib/reports/answers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { withinLimit } from "@/lib/widget/site";

export type Result = { error: string | null };

const FAILED = "Could not save. Try again.";
const NEEDS_PRO = "Tickets are part of Pro.";
const DAY = 86_400;
const ANSWERS_PER_REPORT = 5;
const ANSWERS_PER_OWNER = 50;

const idSchema = z.uuid();
const statusSchema = z.enum(["new", "copied", "in_progress", "resolved", "closed"]);
const prioritySchema = z.enum(["low", "normal", "high", "urgent"]);
const noteSchema = z.string().trim().min(1, "Write a note first.").max(1000, "Use at most 1000 characters.");

type EventKind = "note" | "status" | "priority";

/** The plan comes from the database on every call. What the page shows does not decide it. */
async function open() {
  const claims = await requireClaims();
  const supabase = await createClient();
  const { data, error } = await supabase.from("subscriptions").select("plan").eq("user_id", claims.sub).maybeSingle();
  if (error) throw new Error(error.message);
  return {
    supabase,
    hasTickets: PLANS[data?.plan ?? "free"].tickets,
    login: typeof claims.email === "string" ? claims.email : undefined,
  };
}

type Session = Awaited<ReturnType<typeof open>>["supabase"];

async function remember(supabase: Session, reportId: string, kind: EventKind, body: string): Promise<Result> {
  const { error } = await supabase.from("report_events").insert({ report_id: reportId, kind, body });
  if (error) console.error("ticket history", error.message);
  return { error: error ? FAILED : null };
}

function done(result: Result = { error: null }): Result {
  revalidatePath("/dashboard", "layout");
  return result;
}

/** New, copied and resolved work on every plan. The other two steps are tickets. */
export async function setReportStatus(id: string, status: string): Promise<Result> {
  const reportId = idSchema.parse(id);
  const next = statusSchema.parse(status);
  const { supabase, hasTickets } = await open();
  if (!hasTickets && (next === "in_progress" || next === "closed")) return { error: NEEDS_PRO };

  const { data, error } = await supabase.from("reports").update({ status: next }).eq("id", reportId).neq("status", next).select("id");
  if (error) return { error: FAILED };
  if (data.length > 0) await remember(supabase, reportId, "status", next);
  return done();
}

export async function setPriority(id: string, priority: string): Promise<Result> {
  const reportId = idSchema.parse(id);
  const next = prioritySchema.parse(priority);
  const { supabase, hasTickets } = await open();
  if (!hasTickets) return { error: NEEDS_PRO };

  const { data, error } = await supabase.from("reports").update({ priority: next }).eq("id", reportId).neq("priority", next).select("id");
  if (error) return { error: FAILED };
  if (data.length > 0) await remember(supabase, reportId, "priority", next);
  return done();
}

export async function addNote(id: string, text: string): Promise<Result> {
  const note = noteSchema.safeParse(text);
  if (!note.success) return { error: note.error.issues[0]?.message ?? FAILED };
  const reportId = idSchema.parse(id);
  const { supabase, hasTickets } = await open();
  if (!hasTickets) return { error: NEEDS_PRO };
  const result = await remember(supabase, reportId, "note", note.data);
  return result.error ? result : done();
}

export async function deleteNote(id: string): Promise<Result> {
  const { supabase } = await open();
  const { error } = await supabase.from("report_events").delete().eq("id", idSchema.parse(id)).eq("kind", "note");
  return error ? { error: FAILED } : done();
}

type Admin = ReturnType<typeof createAdminClient>;

/** Why this email may not go out now, or null. */
async function holdBack(admin: Admin, report: Report, { template, credits }: Answer): Promise<string | null> {
  if (template === "fixed" && report.status !== "resolved") return "Mark it as resolved first.";
  // Two clicks at once, or two open tabs, must not send "fixed" or promise credits twice.
  if (!(await withinLimit(admin, `answer:${report.id}`, 1, 5))) return "Wait a few seconds, then send it.";
  const sent = (await getReportEvents(report.id)).filter((event) => event.kind === "told").map((event) => readSent(event.body));
  if (template === "fixed" && (report.reporter_told_at || sent.some((email) => email.template === "fixed"))) return "This visitor already got that email.";
  if (credits !== null && sent.some((email) => email.credits)) return "You already promised credits for this report.";
  const [reportOk, ownerOk] = await Promise.all([
    withinLimit(admin, `answers:${report.id}`, ANSWERS_PER_REPORT, DAY),
    withinLimit(admin, `answers:${report.owner_id}`, ANSWERS_PER_OWNER, DAY),
  ]);
  if (!reportOk) return `You can send ${ANSWERS_PER_REPORT} emails a day about one report. Try again tomorrow.`;
  return ownerOk ? null : `You can send ${ANSWERS_PER_OWNER} of these emails a day. Try again tomorrow.`;
}

/**
 * A ready email to the visitor, with or without credits. The owner decides, and adds the credits in
 * their own app: we only write about them.
 */
export async function answerVisitor(id: string, input: Answer): Promise<Result> {
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? FAILED };
  const answer = parsed.data;
  const { supabase, hasTickets, login } = await open();
  if (!hasTickets) return { error: "Emails to visitors are part of Pro." };
  // Read with the owner's session first: someone else's report, or a locked one, is null here.
  const report = await getReport(id);
  if (!report?.reporter_email) return { error: "This visitor left no address." };
  const { data: site } = await supabase.from("sites").select("name, url, notify_email").eq("id", report.site_id).maybeSingle();
  if (!site) return { error: FAILED };
  const admin = createAdminClient();
  const problem = await holdBack(admin, report, answer);
  if (problem) return { error: problem };

  // Written down before sending, so a promise of credits can never go out without a trace.
  const { data: entry, error } = await supabase
    .from("report_events")
    .insert({ report_id: report.id, kind: "told", body: writeSent(answer) })
    .select("id")
    .single();
  if (error) return { error: FAILED };

  const sent = await sendEmail({
    to: report.reporter_email,
    replyTo: site.notify_email ?? login,
    ...answerEmail({ siteName: site.name, siteUrl: site.url, message: report.message, ...answer }),
  });
  if (!sent) {
    await admin.from("report_events").delete().eq("id", entry.id).eq("owner_id", report.owner_id);
    return { error: "The email could not be sent. Try again in a minute." };
  }
  if (answer.template === "fixed") {
    await admin.from("reports").update({ reporter_told_at: new Date().toISOString() }).eq("id", report.id).eq("owner_id", report.owner_id);
  }
  return done();
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireClaims } from "@/lib/auth/session";
import { getReport } from "@/lib/dashboard/data";
import { sendEmail } from "@/lib/email/send";
import { fixedEmail } from "@/lib/email/templates";
import { PLANS } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type Result = { error: string | null };

const FAILED = "Could not save. Try again.";
const NEEDS_PRO = "Tickets are part of Pro.";

const idSchema = z.uuid();
const statusSchema = z.enum(["new", "copied", "in_progress", "resolved", "closed"]);
const prioritySchema = z.enum(["low", "normal", "high", "urgent"]);
const noteSchema = z.string().trim().min(1, "Write a note first.").max(1000, "Use at most 1000 characters.");

type EventKind = "note" | "status" | "priority" | "told";

/** The plan comes from the database on every call. What the page shows does not decide it. */
async function open() {
  const claims = await requireClaims();
  const supabase = await createClient();
  const { data, error } = await supabase.from("subscriptions").select("plan").eq("user_id", claims.sub).maybeSingle();
  if (error) throw new Error(error.message);
  return { supabase, hasTickets: PLANS[data?.plan ?? "free"].tickets };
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

/** One email to the visitor, once, and only when they left an address. */
export async function tellVisitor(id: string): Promise<Result> {
  const { supabase, hasTickets } = await open();
  if (!hasTickets) return { error: NEEDS_PRO };
  // Read with the owner's session first: someone else's report, or a locked one, is null here.
  const report = await getReport(id);
  if (!report?.reporter_email) return { error: "This visitor left no address." };
  if (report.status !== "resolved") return { error: "Mark it as resolved first." };
  const { data: site } = await supabase.from("sites").select("name, url").eq("id", report.site_id).maybeSingle();
  if (!site) return { error: FAILED };

  // Taken before sending, so two clicks cannot send two emails.
  const admin = createAdminClient();
  const mark = (at: string | null) => admin.from("reports").update({ reporter_told_at: at }).eq("id", report.id).eq("owner_id", report.owner_id);
  const { data: taken, error } = await mark(new Date().toISOString()).is("reporter_told_at", null).select("id");
  if (error) return { error: FAILED };
  if (taken.length === 0) return { error: "This visitor already got the email." };

  const sent = await sendEmail({ to: report.reporter_email, ...fixedEmail({ siteName: site.name, siteUrl: site.url, message: report.message }) });
  if (!sent) {
    await mark(null);
    return { error: "The email could not be sent. Try again in a minute." };
  }
  await remember(supabase, report.id, "told", "fixed");
  return done();
}

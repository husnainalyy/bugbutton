"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireClaims } from "@/lib/auth/session";
import { siteSchema } from "@/lib/dashboard/site-schema";
import { emptySiteForm, type SiteFormState } from "@/lib/dashboard/site-form";
import { getReport } from "@/lib/dashboard/data";
import { readEvidence } from "@/lib/dashboard/evidence";
import { writeFixPrompt } from "@/lib/prompt/build";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const idSchema = z.string().uuid();
const statusSchema = z.enum(["new", "copied", "resolved"]);

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function invalid(values: SiteFormState["values"], error: z.ZodError<z.infer<typeof siteSchema>>): SiteFormState {
  const fields = z.flattenError(error).fieldErrors;
  return { ...emptySiteForm, values, nameError: fields.name?.[0] ?? null, urlError: fields.url?.[0] ?? null };
}

export async function addSite(_prev: SiteFormState, formData: FormData): Promise<SiteFormState> {
  await requireClaims();
  const values = { name: text(formData, "name"), url: text(formData, "url") };
  const parsed = siteSchema.safeParse(values);

  if (!parsed.success) return invalid(values, parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sites")
    .insert({
      name: parsed.data.name,
      url: parsed.data.url.href,
      allowed_origins: [parsed.data.url.origin],
    })
    .select("id")
    .single();

  if (error) {
    // The database trigger has the last word on the plan limit.
    const limitReached = error.message.includes("site_limit_reached");
    return {
      ...emptySiteForm,
      values,
      error: limitReached ? null : "Could not add the site. Try again.",
      limitReached,
    };
  }

  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/sites/${data.id}`);
}

/** Changing the address also moves the one origin the button may report from. */
export async function updateSite(id: string, _prev: SiteFormState, formData: FormData): Promise<SiteFormState> {
  await requireClaims();
  const values = { name: text(formData, "name"), url: text(formData, "url") };
  const parsed = siteSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sites")
    .update({
      name: parsed.data.name,
      url: parsed.data.url.href,
      allowed_origins: [parsed.data.url.origin],
    })
    .eq("id", idSchema.parse(id))
    .select("id");
  if (error || data.length === 0) return { ...emptySiteForm, values, error: "Could not save the site. Try again." };

  revalidatePath("/dashboard", "layout");
  return { ...emptySiteForm, values: { name: parsed.data.name, url: parsed.data.url.href }, saved: Date.now() };
}

export async function deleteSite(formData: FormData) {
  await requireClaims();
  const id = idSchema.parse(text(formData, "id"));
  const supabase = await createClient();
  const { error } = await supabase.from("sites").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/sites");
}

/** Owners may change the status of a report and nothing else. The database enforces that too. */
export async function setReportStatus(id: string, status: string) {
  await requireClaims();
  const supabase = await createClient();
  const { error } = await supabase
    .from("reports")
    .update({ status: statusSchema.parse(status) })
    .eq("id", idSchema.parse(id));
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard", "layout");
}

export async function deleteReport(formData: FormData) {
  await requireClaims();
  const supabase = await createClient();
  const { error } = await supabase.from("reports").delete().eq("id", idSchema.parse(text(formData, "id")));
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/reports");
}

/** Asks the AI again for a report that has no AI prompt yet. Returns a message when it did not work. */
export async function rewritePrompt(id: string): Promise<string | null> {
  // Read with the owner's session first: someone else's report, or a locked one, is null here.
  const report = await getReport(id);
  if (!report || report.ai_status === "done") return "This report already has its prompt.";

  const { errors, requests, clicks } = readEvidence(report);
  const { output, source } = await writeFixPrompt({
    message: report.message,
    page_path: report.page_path ?? "/",
    console_errors: errors,
    failed_requests: requests,
    recent_clicks: clicks,
  });

  // Owners may not write these columns, so the server key does, for this one report.
  const { error } = await createAdminClient()
    .from("reports")
    .update({
      ai_status: source === "model" ? "done" : "fallback",
      ai_summary: output.summary,
      ai_cause: output.likely_cause,
      fix_prompt: output.fix_prompt,
    })
    .eq("id", report.id)
    .eq("owner_id", report.owner_id);

  revalidatePath("/dashboard", "layout");
  return error || source === "template" ? "The AI did not answer. You have the basic prompt for now." : null;
}

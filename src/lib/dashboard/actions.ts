"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireClaims } from "@/lib/auth/session";
import { siteSchema } from "@/lib/dashboard/site-schema";
import { emptySiteForm, type SiteFormState } from "@/lib/dashboard/site-form";
import { getReport } from "@/lib/dashboard/data";
import { savePrompt } from "@/lib/prompt/save";
import { removePictures } from "@/lib/reports/pictures";
import { createClient } from "@/lib/supabase/server";

const idSchema = z.string().uuid();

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

/** Changing the address also moves the first origin the button may report from. Extra ones stay. */
export async function updateSite(id: string, _prev: SiteFormState, formData: FormData): Promise<SiteFormState> {
  await requireClaims();
  const values = { name: text(formData, "name"), url: text(formData, "url") };
  const parsed = siteSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);

  const supabase = await createClient();
  const siteId = idSchema.parse(id);
  const { data: before } = await supabase.from("sites").select("allowed_origins").eq("id", siteId).maybeSingle();
  const { data, error } = await supabase
    .from("sites")
    .update({
      name: parsed.data.name,
      url: parsed.data.url.href,
      allowed_origins: [...new Set([parsed.data.url.origin, ...(before?.allowed_origins.slice(1) ?? [])])],
    })
    .eq("id", siteId)
    .select("id");
  if (error || data.length === 0) return { ...emptySiteForm, values, error: "Could not save the site. Try again." };

  revalidatePath("/dashboard", "layout");
  return { ...emptySiteForm, values: { name: parsed.data.name, url: parsed.data.url.href }, saved: Date.now() };
}

/** The site that stays on when the plan is Free. It can be chosen before Pro ends, and changed later. */
export async function chooseSite(id: string): Promise<{ error: string | null }> {
  await requireClaims();
  const supabase = await createClient();
  const { data, error } = await supabase.from("sites").update({ chosen_at: new Date().toISOString() }).eq("id", idSchema.parse(id)).select("id");
  if (error || data.length === 0) return { error: "Could not save your choice. Try again." };
  revalidatePath("/dashboard", "layout");
  return { error: null };
}

export async function deleteSite(formData: FormData) {
  const claims = await requireClaims();
  const id = idSchema.parse(text(formData, "id"));
  await removePictures(claims.sub, { column: "site_id", value: id });
  const supabase = await createClient();
  const { error } = await supabase.from("sites").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/sites");
}

export async function deleteReport(formData: FormData) {
  const claims = await requireClaims();
  const id = idSchema.parse(text(formData, "id"));
  await removePictures(claims.sub, { column: "id", value: id });
  const supabase = await createClient();
  const { error } = await supabase.from("reports").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/reports");
}

/** Asks the AI again for a report that has no AI prompt yet. Returns a message when it did not work. */
export async function rewritePrompt(id: string): Promise<string | null> {
  // Read with the owner's session first: someone else's report, or a locked one, is null here.
  const report = await getReport(id);
  if (!report || report.ai_status === "done") return "This report already has its prompt.";

  const byAi = await savePrompt(report);
  revalidatePath("/dashboard", "layout");
  return byAi ? null : "The AI did not answer. You have the basic prompt for now.";
}

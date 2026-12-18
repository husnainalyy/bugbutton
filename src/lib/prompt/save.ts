import type { Report } from "@/lib/dashboard/data";
import { readEvidence } from "@/lib/dashboard/evidence";
import { writeFixPrompt } from "@/lib/prompt/build";
import { createAdminClient } from "@/lib/supabase/admin";

/** Writes the prompt and saves it. True when the AI wrote it and it is saved. Check the owner before calling this. */
export async function savePrompt(report: Report): Promise<boolean> {
  const { errors, requests, clicks, picked } = readEvidence(report);
  const { output, source } = await writeFixPrompt({
    message: report.message,
    page_path: report.page_path ?? "/",
    console_errors: errors,
    failed_requests: requests,
    recent_clicks: clicks,
    ...(picked ? { picked_element: [picked.text && `"${picked.text}"`, picked.selector].filter(Boolean).join(", ") } : {}),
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

  return !error && source === "model";
}

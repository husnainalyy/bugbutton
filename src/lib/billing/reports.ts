import type { Report } from "@/lib/dashboard/data";
import { monthStart, PLANS, type PlanId } from "@/lib/plans";
import { savePrompt } from "@/lib/prompt/save";
import { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;

/** The time of the first report this month that is over the plan's limit. */
async function firstOverLimit(admin: Admin, ownerId: string, plan: PlanId): Promise<string | null> {
  const limit = PLANS[plan].reportsPerMonth;
  const { data, error } = await admin
    .from("reports")
    .select("created_at")
    .eq("owner_id", ownerId)
    .gte("created_at", monthStart().toISOString())
    .order("created_at")
    .order("id")
    .range(limit, limit);
  if (error) throw new Error(error.message);
  return data[0]?.created_at ?? null;
}

/**
 * Makes the locks match the plan. Pro opens everything up to its limit, also from earlier months.
 * Free locks what is over its limit this month and leaves older reports as they are.
 * Safe to repeat: it returns only the reports this call opened.
 */
export async function matchLocks(ownerId: string, plan: PlanId): Promise<Report[]> {
  const admin = createAdminClient();
  const cutoff = await firstOverLimit(admin, ownerId, plan);

  if (cutoff) {
    const { error } = await admin.from("reports").update({ locked: true }).eq("owner_id", ownerId).eq("locked", false).gte("created_at", cutoff);
    if (error) throw new Error(error.message);
  }
  if (plan === "free") return [];

  let open = admin.from("reports").update({ locked: false }).eq("owner_id", ownerId).eq("locked", true);
  if (cutoff) open = open.lt("created_at", cutoff);
  const { data, error } = await open.select("*");
  if (error) throw new Error(error.message);
  return data;
}

const MAX_PROMPTS = 50;
const AT_ONCE = 10;

/** Locked reports skip the AI. This writes their prompts once they open. The rest can be asked for by hand. */
export async function writeMissingPrompts(opened: Report[]) {
  const waiting = opened.filter((report) => report.ai_status === "pending").slice(0, MAX_PROMPTS);
  for (let i = 0; i < waiting.length; i += AT_ONCE) {
    await Promise.allSettled(waiting.slice(i, i + AT_ONCE).map(savePrompt));
  }
}

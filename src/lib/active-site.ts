import { PLANS, type PlanId } from "@/lib/plans";

type Choice = { id: string; chosen_at: string | null; first_seen_at: string | null; created_at: string };

/**
 * The site that stays on when the plan covers one: the one the owner chose last. Without a choice it
 * is the oldest that is connected, because a forgotten test site should not win from a live app.
 */
export function activeSite<S extends Choice>(sites: S[]): S | null {
  const [first] = [...sites].sort(
    (a, b) =>
      (b.chosen_at ?? "").localeCompare(a.chosen_at ?? "") ||
      Number(Boolean(b.first_seen_at)) - Number(Boolean(a.first_seen_at)) ||
      a.created_at.localeCompare(b.created_at) ||
      a.id.localeCompare(b.id),
  );
  return first ?? null;
}

/** A paused site keeps everything, but its button is hidden and it takes no reports. */
export function isPaused(plan: PlanId, sites: Choice[], id: string): boolean {
  return sites.length > PLANS[plan].sites && activeSite(sites)?.id !== id;
}

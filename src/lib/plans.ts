/** The one place plan numbers live. The UI, the paywalls and the report endpoint all read this. */
export const PLANS = {
  free: { name: "Free", sites: 1, reportsPerMonth: 10, badge: true, priceUsd: 0 },
  pro: { name: "Pro", sites: Infinity, reportsPerMonth: 500, badge: false, priceUsd: 9 },
} as const;

export type PlanId = keyof typeof PLANS;

/** Plans count by UTC calendar month. */
export function monthStart(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

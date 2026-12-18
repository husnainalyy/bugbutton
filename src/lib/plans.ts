/** The one place plan numbers live. The UI, the paywalls, Stripe setup and the report endpoint all read this. */
export const PLANS = {
  free: { name: "Free", sites: 1, reportsPerMonth: 10, badge: true, tickets: false, priceUsd: { month: 0, year: 0 } },
  pro: { name: "Pro", sites: Infinity, reportsPerMonth: 500, badge: false, tickets: true, priceUsd: { month: 9, year: 84 } },
} as const;

export type PlanId = keyof typeof PLANS;

/** How often Pro is paid. */
export const PERIODS = ["month", "year"] as const;
export type Period = (typeof PERIODS)[number];

/** Plans count by UTC calendar month. */
export function monthStart(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

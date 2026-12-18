import type { Metadata } from "next";
import { z } from "zod";
import { PricingPicker, StripeButton } from "@/components/ui/pricing-section-1";
import { getBilling } from "@/lib/billing/data";
import { getAccount } from "@/lib/dashboard/data";
import { PERIODS } from "@/lib/plans";
import { PageTitle, Pane } from "../_components/ui";
import { UsagePane } from "../_components/usage-pane";
import { Confirming } from "./confirming";

export const metadata: Metadata = { title: "Billing · BugButton" };

type Search = Record<string, string | string[] | undefined>;

const choiceSchema = z.object({
  plan: z.enum(["free", "pro"]).optional().catch(undefined),
  period: z.enum(PERIODS).optional().catch(undefined),
  paid: z.literal("1").optional().catch(undefined),
});

export default async function BillingPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [account, search] = await Promise.all([getAccount(), searchParams]);
  const choice = choiceSchema.parse(search);
  const { paid, hasCustomer, line } = await getBilling(account.plan);
  const paidPeriod = typeof paid === "object" ? paid.period : "month";
  const confirming = choice.paid === "1" && account.plan === "free";

  return (
    <>
      <PageTitle
        action={
          <span className="rounded-full bg-accent-muted px-3.5 py-2 text-[13px] font-semibold text-black">You are on {account.limits.name}</span>
        }
      >
        Billing
      </PageTitle>
      <div className="grid items-start gap-4 xl:grid-cols-12">
        {confirming || hasCustomer ? (
          <Pane className="flex flex-wrap items-center justify-between gap-4 xl:col-span-12">
            <div aria-live="polite" className="text-[15px]">
              {confirming ? (
                <Confirming />
              ) : (
                <>
                  {choice.paid === "1" ? <p className="font-semibold">Payment received. You are on Pro.</p> : null}
                  <p>{line ?? (paid === "unknown" ? "Stripe did not answer, so payment details are missing here. Your plan is not affected." : "You have no active payment.")}</p>
                </>
              )}
            </div>
            {hasCustomer ? (
              <StripeButton
                offer={{ kind: "portal", intent: "manage", label: "Invoices and card", note: "" }}
                period={paidPeriod}
                className="app-btn min-h-11"
              />
            ) : null}
          </Pane>
        ) : null}
        <UsagePane account={account} link={false} className="xl:col-span-4" />
        <Pane i={1} className="p-6 sm:p-8 xl:col-span-8">
          <h2 className="sr-only">Plans</h2>
          <PricingPicker
            key={`${account.plan} ${paidPeriod}`}
            place="billing"
            owner={{ plan: account.plan, paid }}
            start={{ plan: choice.plan ?? account.plan, period: choice.period ?? paidPeriod }}
          />
        </Pane>
      </div>
    </>
  );
}

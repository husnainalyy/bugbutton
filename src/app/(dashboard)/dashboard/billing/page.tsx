import type { Metadata } from "next";
import { z } from "zod";
import { PricingPicker } from "@/components/ui/pricing-section-1";
import { getBilling } from "@/lib/billing/data";
import { getAccount } from "@/lib/dashboard/data";
import { PERIODS } from "@/lib/plans";
import { PageTitle, Pane } from "../_components/ui";
import { UsagePane } from "../_components/usage-pane";
import { Confirming } from "./confirming";
import { HistoryPane } from "./history-pane";
import { PaymentPane } from "./payment-pane";
import { SwitchPane } from "./switch-pane";

export const metadata: Metadata = { title: "Billing · BugButton" };

type Search = Record<string, string | string[] | undefined>;

const choiceSchema = z.object({
  plan: z.enum(["free", "pro"]).optional().catch(undefined),
  period: z.enum(PERIODS).optional().catch(undefined),
  switch: z.enum(PERIODS).optional().catch(undefined),
  paid: z.literal("1").optional().catch(undefined),
});

export default async function BillingPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [account, search] = await Promise.all([getAccount(), searchParams]);
  const choice = choiceSchema.parse(search);
  const billing = await getBilling(account.plan);
  const { paid } = billing;
  const paidPeriod = typeof paid === "object" ? paid.period : "month";
  const endsOn = typeof paid === "object" ? paid.endsOn : null;
  const confirming = choice.paid === "1" && account.plan === "free";

  return (
    <>
      <PageTitle
        action={
          <span className="rounded-full bg-accent-muted px-3.5 py-2 text-[13px] font-semibold text-black">{endsOn ? `Pro until ${endsOn}` : `You are on ${account.limits.name}`}</span>
        }
      >
        Billing
      </PageTitle>
      <div className="grid gap-4 lg:grid-cols-4">
        {choice.switch && typeof paid === "object" && choice.switch !== paid.period ? <SwitchPane to={choice.switch} /> : null}
        {confirming ? (
          <Pane className="lg:col-span-3">
            <Confirming />
          </Pane>
        ) : (
          <PaymentPane billing={billing} plan={account.plan} period={paidPeriod} justPaid={choice.paid === "1"} freeSite={account.freeSite?.name ?? null} />
        )}
        <UsagePane account={account} link={false} />
        <Pane i={1} className="p-6 sm:p-8 lg:col-span-4">
          <h2 className="sr-only">Plans</h2>
          <PricingPicker
            key={`${account.plan} ${paidPeriod}`}
            place="billing"
            owner={{ plan: account.plan, paid }}
            start={{ plan: choice.plan ?? account.plan, period: choice.period ?? paidPeriod }}
          />
        </Pane>
        <HistoryPane history={billing.history} period={paidPeriod} />
      </div>
    </>
  );
}

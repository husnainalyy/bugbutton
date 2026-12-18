import type { Metadata } from "next";
import { PricingPicker } from "@/components/ui/pricing-section-1";
import { getAccount } from "@/lib/dashboard/data";
import { PageTitle, Pane } from "../_components/ui";
import { UsagePane } from "../_components/usage-pane";

export const metadata: Metadata = { title: "Billing · BugButton" };

export default async function BillingPage() {
  const account = await getAccount();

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
        <UsagePane account={account} link={false} className="xl:col-span-4" />
        <Pane i={1} className="p-6 sm:p-8 xl:col-span-8">
          <h2 className="sr-only">Plans</h2>
          <PricingPicker current={account.plan} />
        </Pane>
      </div>
    </>
  );
}

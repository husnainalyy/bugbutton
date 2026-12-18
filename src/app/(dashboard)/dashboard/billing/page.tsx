import type { Metadata } from "next";
import { getAccount } from "@/lib/dashboard/data";
import { PLANS, type PlanId } from "@/lib/plans";
import { PageTitle, Pane } from "../_components/ui";
import { UsagePane } from "../_components/usage-pane";

export const metadata: Metadata = { title: "Billing · BugButton" };

const ORDER: PlanId[] = ["free", "pro"];

export default async function BillingPage() {
  const account = await getAccount();
  const { plan } = account;

  const rows: { label: string; value: (id: PlanId) => string }[] = [
    { label: "Price", value: (id) => (PLANS[id].priceUsd ? `$${PLANS[id].priceUsd} a month` : "$0") },
    { label: "Sites", value: (id) => (Number.isFinite(PLANS[id].sites) ? String(PLANS[id].sites) : "Unlimited") },
    { label: "Reports each month", value: (id) => String(PLANS[id].reportsPerMonth) },
    { label: "AI fix prompt", value: () => "Yes" },
    { label: "BugButton badge", value: (id) => (PLANS[id].badge ? "Shown" : "Removed") },
  ];

  return (
    <>
      <PageTitle>Billing</PageTitle>
      <div className="grid gap-4 xl:grid-cols-12">
        <UsagePane account={account} link={false} className="xl:col-span-4" />
        <Pane i={1} title="Plans" className="xl:col-span-8">
          <table className="w-full text-left text-[15px]">
            <thead>
              <tr className="border-b border-[var(--line)]">
                <td />
                {ORDER.map((id) => (
                  <th key={id} scope="col" className="py-3 pr-2 text-[20px] font-medium tracking-[-0.02em]">
                    {PLANS[id].name}
                    {id === plan ? (
                      <span className="ml-2 inline-block rounded-full max-sm:ml-0 max-sm:block max-sm:w-fit bg-accent-muted px-2 py-0.5 align-middle text-black text-[11.5px] font-semibold tracking-normal">
                        Your plan
                      </span>
                    ) : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-[var(--line)]">
                  <th scope="row" className="app-quiet py-3 pr-3 font-normal">
                    {row.label}
                  </th>
                  {ORDER.map((id) => (
                    <td key={id} className="py-3 pr-2 font-medium">
                      {row.value(id)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {plan === "free" ? <p className="app-quiet mt-5">Paying for Pro is not open yet.</p> : null}
        </Pane>
      </div>
    </>
  );
}

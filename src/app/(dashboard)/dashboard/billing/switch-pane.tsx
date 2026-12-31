import Link from "next/link";
import { BillingButton } from "@/components/ui/pricing-section-1";
import { getSwitch } from "@/lib/billing/data";
import type { SwitchPreview } from "@/lib/billing/change";
import { PLANS, type Period } from "@/lib/plans";
import { Pane } from "../_components/ui";

const NAMES = { month: "monthly", year: "yearly" } as const;

function todayOf({ kind, amount }: SwitchPreview["now"]): string {
  if (kind === "pay") return `You pay ${amount} today, with tax. The time you have not used yet is already taken off.`;
  if (kind === "credit") return `You pay nothing today. ${amount} you have not used yet becomes credit for your next payments.`;
  return "You pay nothing today.";
}

/** What a switch costs, before the owner says yes. */
export async function SwitchPane({ to }: { to: Period }) {
  const preview = await getSwitch(to);
  return (
    <Pane title={`Switch to paying ${NAMES[to]}`} className="lg:col-span-4">
      {"error" in preview ? (
        <p role="alert" className="max-w-[60ch] text-[15px]">
          {preview.error}
        </p>
      ) : (
        <div className="grid max-w-[60ch] gap-1 text-[15px]">
          <p className="font-semibold">{todayOf(preview.now)}</p>
          <p>
            {`From then on it is $${PLANS.pro.priceUsd[to]} a ${to}, plus tax where it applies.`}
            {preview.nextOn ? ` The next payment is on ${preview.nextOn}.` : ""}
          </p>
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        {"error" in preview ? null : (
          <BillingButton offer={{ kind: "change", change: "switch", label: `Switch to ${NAMES[to]}`, note: "" }} period={to} className="app-btn min-h-11" />
        )}
        <Link href="/dashboard/billing" className="app-link inline-flex min-h-11 items-center px-3">
          Leave it as it is
        </Link>
      </div>
    </Pane>
  );
}

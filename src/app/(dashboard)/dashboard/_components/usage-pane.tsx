import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Account } from "@/lib/dashboard/data";
import { InfoDot, UsageGauge } from "./figures";

const plural = (n: number) => `${n} ${n === 1 ? "report" : "reports"}`;

function sentence({ limits, usedThisMonth, lockedThisMonth }: Account): [string, string] {
  const left = Math.max(0, limits.reportsPerMonth - usedThisMonth);
  if (lockedThisMonth > 0) {
    return [`${plural(lockedThisMonth)} waiting`, "You used all your reports for this month. Upgrade to read the rest."];
  }
  if (left === 0) return ["All used for this month", "The next report is still saved, but locked until you upgrade."];
  return [`${plural(left)} left`, `The ${limits.name} plan includes ${limits.reportsPerMonth} a month. The count starts again on the 1st.`];
}

export function UsagePane({ account, link = true, className = "" }: { account: Account; link?: boolean; className?: string }) {
  const [title, body] = sentence(account);
  return (
    <section aria-label="Monthly reports" className={`app-dark app-land flex flex-col p-5 max-sm:p-4 ${className}`}>
      <header className="mb-4 flex min-h-8 items-center justify-center">
        <h2 className="flex items-center gap-1.5 text-[16px] font-semibold">
          Monthly reports <InfoDot text="How many of this month's reports you have used. Locked ones count too." />
        </h2>
      </header>
      <UsageGauge used={account.usedThisMonth} limit={account.limits.reportsPerMonth} />
      <h3 className="mt-6 text-[15px] font-semibold">{title}</h3>
      <p className="app-quiet mt-1 text-[13px]">{body}</p>
      {link ? (
        <p className="mt-auto pt-4">
          <Link href="/dashboard/billing" className="app-link inline-flex items-center gap-1.5 text-[13px]">
            {account.plan === "free" ? "Compare the plans" : "See your plan"}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </p>
      ) : null}
    </section>
  );
}

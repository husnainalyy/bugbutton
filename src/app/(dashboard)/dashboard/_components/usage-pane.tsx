import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Account } from "@/lib/dashboard/data";
import { cn } from "@/lib/utils";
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

type Props = { account: Account; link?: boolean; /** The text goes beside the gauge. */ wide?: boolean; className?: string };

export function UsagePane({ account, link = true, wide = false, className }: Props) {
  const [title, body] = sentence(account);
  return (
    <section aria-label="Monthly reports" className={cn("app-dark app-land flex flex-col p-5 max-sm:p-4", className)}>
      <header className={cn("mb-4 flex min-h-8 items-center justify-center", wide && "sm:justify-start")}>
        <h2 className="flex items-center gap-1.5 text-[16px] font-semibold">
          Monthly reports <InfoDot text="How many of this month's reports you have used. Locked ones count too." />
        </h2>
      </header>
      <div className={cn(wide && "my-auto grid items-center gap-x-10 sm:grid-cols-2")}>
        <UsageGauge used={account.usedThisMonth} limit={account.limits.reportsPerMonth} />
        <div>
          <h3 className={cn("mt-6 text-[15px] font-semibold", wide && "sm:mt-0 sm:text-[24px] sm:leading-tight sm:tracking-[-0.02em]")}>{title}</h3>
          <p className={cn("app-quiet mt-1 text-[13px]", wide && "max-w-[38ch] sm:mt-2 sm:text-[14px]")}>{body}</p>
        </div>
      </div>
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

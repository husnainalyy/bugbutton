"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { PLANS, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

/* Colors read the dashboard's tokens and fall back to the landing page's black and white,
   so one component fits both, in light and dark. */
const INK = "text-[color:var(--ink,#000)]";
const QUIET = "text-[color:var(--quiet,rgb(0_0_0/62%))]";

const reportsOf = (plan: PlanId) => `${PLANS[plan].reportsPerMonth} reports a month`;

function insideOf(plan: PlanId): string[] {
  return [
    plan === "free" ? "1 site" : "As many sites as you want",
    reportsOf(plan),
    plan === "free" ? "Small BugButton badge on the panel" : "No BugButton badge",
    "The errors, the page and the last clicks",
    "A screenshot of what went wrong",
    "A fix prompt for Lovable, Cursor, Bolt or v0",
  ];
}

type SwitchProps = {
  title: string;
  hint: string;
  options: readonly [string, string];
  /** True when the second option is chosen. */
  second: boolean;
  onChange: (second: boolean) => void;
};

/** Two choices and one pill that slides between them. */
function PricingSwitch({ title, hint, options, second, onChange }: SwitchProps) {
  return (
    <div className="js-price-item">
      <h3 className={cn("text-[17px] font-semibold tracking-[-0.02em]", INK)}>{title}</h3>
      <p className={cn("mt-1 mb-3 text-[14px] leading-[20px]", QUIET)}>{hint}</p>
      <div
        role="group"
        aria-label={title}
        className="relative grid grid-cols-2 rounded-full border border-[var(--line-strong,rgb(0_0_0/12%))] bg-[var(--glass-2,#fff)] p-1"
      >
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-[var(--pill,#000)] transition-transform duration-500 ease-[var(--ease-soft)] motion-reduce:transition-none",
            second && "translate-x-full",
          )}
        />
        {options.map((option, i) => {
          const on = second === (i === 1);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(i === 1)}
              className={cn(
                "relative h-12 rounded-full px-3 text-[15px] font-semibold tracking-[-0.01em] transition-colors duration-300 outline-none focus-visible:ring-2 focus-visible:ring-accent-muted focus-visible:ring-offset-2 sm:h-13",
                on ? "text-[color:var(--on-pill,#fff)]" : cn(QUIET, "hover:text-[color:var(--ink,#000)]"),
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Each digit is a strip from 0 to 9 that rolls to its place. */
function RollingPrice({ value }: { value: number }) {
  return (
    <span className="inline-flex gap-[0.02em] leading-none tracking-normal tabular-nums">
      <span className="sr-only">${value}</span>
      <span aria-hidden="true">$</span>
      {String(value)
        .split("")
        .map((digit, i, all) => (
          <span key={all.length - i} aria-hidden="true" className="inline-block h-[1em] overflow-hidden">
            <span
              className="block transition-transform duration-700 ease-[var(--ease-soft)] motion-reduce:transition-none"
              style={{ transform: `translateY(-${digit}em)` }}
            >
              {Array.from({ length: 10 }, (_, n) => (
                <span key={n} className="block h-[1em]">
                  {n}
                </span>
              ))}
            </span>
          </span>
        ))}
    </span>
  );
}

const BUTTON =
  "inline-flex h-14 w-full items-center justify-center rounded-full bg-[var(--pill,#000)] px-6 text-[16px] font-bold tracking-[-0.02em] whitespace-nowrap text-[color:var(--on-pill,#fff)] transition-colors duration-300 outline-none sm:h-16 sm:text-[17px]";

function Action({ plan, current }: { plan: PlanId; current?: PlanId }) {
  if (!current) {
    return (
      <a href="/signup" className={cn(BUTTON, "hover:bg-accent-muted hover:text-black focus-visible:ring-2 focus-visible:ring-accent-muted focus-visible:ring-offset-2")}>
        Start free
      </a>
    );
  }
  return (
    <button type="button" disabled className={cn(BUTTON, plan === current ? "bg-accent-muted text-black" : "opacity-55")}>
      {plan === current ? "Your plan" : plan === "pro" ? "Upgrade to Pro" : "Go back to Free"}
    </button>
  );
}

function note(plan: PlanId, current?: PlanId): string {
  if (!current) return plan === "free" ? "No card needed." : "You start on Free and upgrade when you need it.";
  if (plan === current) return plan === "free" ? "You pay nothing." : "Everything is open on your account.";
  return plan === "pro" ? "Paying for Pro is not open yet." : "Changing your plan is not open yet.";
}

/**
 * Two questions that lead to the right plan, what is in it, and what it costs.
 * `current` is the signed-in owner's plan. Without it this is the version for visitors.
 */
export function PricingPicker({ current, className }: { current?: PlanId; className?: string }) {
  const startsPro = current === "pro";
  const [manySites, setManySites] = useState(startsPro);
  const [manyReports, setManyReports] = useState(startsPro);
  const plan: PlanId = manySites || manyReports ? "pro" : "free";

  return (
    <div className={cn("grid gap-10 md:grid-cols-2 md:gap-12", className)}>
      <div>
        <h3 className={cn("js-price-item text-[24px] font-medium tracking-[-0.03em] sm:text-[28px]", INK)}>What you get</h3>
        <ul className="mt-5 grid gap-4">
          {insideOf(plan).map((line, i) => (
            <li key={i} className="js-price-item flex items-center gap-3">
              <span className="grid size-7 flex-none place-items-center rounded-full bg-accent-muted text-black">
                <Check size={15} strokeWidth={2.8} aria-hidden="true" />
              </span>
              <span
                key={line}
                className={cn("text-[16px] leading-[22px] tracking-[-0.01em] motion-safe:animate-in motion-safe:duration-500 motion-safe:fade-in motion-safe:slide-in-from-bottom-2", INK)}
              >
                {line}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid content-start gap-7">
        <PricingSwitch
          title="How many sites?"
          hint="Each app you want bug reports from is one site."
          options={["One site", "More than one"]}
          second={manySites}
          onChange={setManySites}
        />
        <PricingSwitch
          title="How many reports a month?"
          hint="More than 10 are saved, but locked until you upgrade."
          options={[`Up to ${PLANS.free.reportsPerMonth}`, `Up to ${PLANS.pro.reportsPerMonth}`]}
          second={manyReports}
          onChange={setManyReports}
        />
        <div className="js-price-item grid items-center gap-5 sm:grid-cols-2">
          <div aria-live="polite" className={INK}>
            <p className="text-[15px] font-semibold">{PLANS[plan].name}</p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="text-[56px] font-semibold">
                <RollingPrice value={PLANS[plan].priceUsd} />
              </span>
              <span className={cn("text-[15px]", QUIET)}>a month</span>
            </p>
          </div>
          <div>
            <Action plan={plan} current={current} />
            <p className={cn("mt-2 text-center text-[13px] leading-[18px] text-balance sm:min-h-9", QUIET)}>{note(plan, current)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

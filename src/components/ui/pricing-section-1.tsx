"use client";

import { Check } from "lucide-react";
import { useActionState, useState } from "react";
import { changePlan, openPortal, startCheckout } from "@/lib/billing/actions";
import { offerFor, type Offer, type Owner } from "@/lib/billing/offer";
import { PLANS, type Period, type PlanId } from "@/lib/plans";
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
    ...(PLANS[plan].tickets ? ["Tickets with status, priority and notes", "Ready emails to visitors"] : []),
  ];
}

type SwitchProps<T extends string> = {
  title: string;
  hint: string;
  options: readonly [{ value: T; label: string }, { value: T; label: string }];
  /** Null when neither fits, so no side is marked. */
  value: T | null;
  onChange: (value: T) => void;
};

/** Two choices and one pill that slides between them. */
function PricingSwitch<T extends string>({ title, hint, options, value, onChange }: SwitchProps<T>) {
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
            "absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-[var(--pill,#000)] transition-[transform,opacity] duration-500 ease-[var(--ease-soft)] motion-reduce:transition-none",
            value === options[1].value && "translate-x-full",
            value === null && "opacity-0",
          )}
        />
        {options.map((option) => {
          const on = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(option.value)}
              className={cn(
                "relative h-12 rounded-full px-2 text-[15px] sm:px-3 font-semibold tracking-[-0.01em] transition-colors duration-300 outline-none focus-visible:ring-2 focus-visible:ring-accent-muted focus-visible:ring-offset-2 sm:h-13",
                on ? "text-[color:var(--on-pill,#fff)]" : cn(QUIET, "hover:text-[color:var(--ink,#000)]"),
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Each digit is a strip from 0 to 9 that rolls to its place. The hidden digit gives the strip its width. */
function RollingPrice({ value }: { value: number }) {
  return (
    <span className="inline-flex gap-[0.01em] leading-none tracking-normal">
      <span className="sr-only">${value}</span>
      <span aria-hidden="true">$</span>
      {String(value)
        .split("")
        .map((digit, i, all) => (
          <span key={all.length - i} aria-hidden="true" className="relative inline-block h-[1em] overflow-hidden">
            <span className="invisible">{digit}</span>
            <span
              className="absolute inset-x-0 top-0 block text-center transition-transform duration-700 ease-[var(--ease-soft)] motion-reduce:transition-none"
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

const LIVE = "hover:bg-accent-muted hover:text-black focus-visible:ring-2 focus-visible:ring-accent-muted focus-visible:ring-offset-2";
const NOTE = cn("mt-2 text-center text-[13px] leading-[18px] text-balance sm:min-h-9", QUIET);

const ACTIONS = { checkout: startCheckout, portal: openPortal, change: changePlan };

/** Goes to the payment page or the owner's own pages on Paddle, or changes the plan right here. */
export function BillingButton({ offer, period, className }: { offer: Exclude<Offer, { kind: "link" | "none" }>; period: Period; className?: string }) {
  const [state, formAction, pending] = useActionState(ACTIONS[offer.kind], { error: null });
  return (
    <form action={formAction}>
      <input type="hidden" name="period" value={period} />
      {offer.kind === "portal" ? <input type="hidden" name="intent" value={offer.intent} /> : null}
      {offer.kind === "change" ? <input type="hidden" name="change" value={offer.change} /> : null}
      <button type="submit" disabled={pending} className={cn(className ?? cn(BUTTON, LIVE), pending && "cursor-wait opacity-70")}>
        {pending ? (offer.kind === "change" ? "Saving" : "Opening Paddle") : offer.label}
      </button>
      {state.error ? (
        <p role="alert" className={cn(NOTE, INK, "font-semibold")}>
          {state.error}
        </p>
      ) : offer.note ? (
        <p className={NOTE}>{offer.note}</p>
      ) : null}
    </form>
  );
}

function Action({ offer, period }: { offer: Offer; period: Period }) {
  // The key drops an old error when the choice changes.
  if (offer.kind !== "link" && offer.kind !== "none") return <BillingButton key={offer.label + period} offer={offer} period={period} />;
  return (
    <div>
      {offer.kind === "link" ? (
        <a href={offer.href} className={cn(BUTTON, LIVE)}>
          {offer.label}
        </a>
      ) : (
        <button type="button" disabled className={cn(BUTTON, offer.label === "Your plan" ? "bg-accent-muted text-black" : "opacity-55")}>
          {offer.label}
        </button>
      )}
      <p className={NOTE}>{offer.note}</p>
    </div>
  );
}

const { month, year } = PLANS.pro.priceUsd;
const YEARLY_HINT = `Yearly saves you $${month * 12 - year} a year.`;
const YEARLY_LINE = `That is ${(year / 12).toLocaleString("en-US", { style: "currency", currency: "USD", trailingZeroDisplay: "stripIfInteger" })} a month, plus tax where it applies.`;

type PickerProps = {
  place: "landing" | "billing";
  /** Null for a visitor. */
  owner: Owner | null;
  /** The choice shown first. */
  start?: { plan: PlanId; period: Period };
  className?: string;
};

/**
 * Sites and reports come together in a plan, so both switches always show the same plan.
 * The price and the button follow from the plan and how often it is paid.
 */
export function PricingPicker({ place, owner, start, className }: PickerProps) {
  const [plan, setPlan] = useState<PlanId>(start?.plan ?? "free");
  const [period, setPeriod] = useState<Period>(start?.period ?? "month");
  const price = PLANS[plan].priceUsd[period];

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
        <PricingSwitch<PlanId>
          title="How many sites?"
          hint="Each app you want bug reports from is one site."
          options={[
            { value: "free", label: "One site" },
            { value: "pro", label: "More than one" },
          ]}
          value={plan}
          onChange={setPlan}
        />
        <PricingSwitch<PlanId>
          title="How many reports a month?"
          hint={`On Free, report ${PLANS.free.reportsPerMonth + 1} is saved but locked until you upgrade.`}
          options={[
            { value: "free", label: `Up to ${PLANS.free.reportsPerMonth}` },
            { value: "pro", label: `Up to ${PLANS.pro.reportsPerMonth}` },
          ]}
          value={plan}
          onChange={setPlan}
        />
        <PricingSwitch<Period>
          title="How do you want to pay?"
          hint={plan === "free" ? "Free costs nothing. Pick one to see Pro." : YEARLY_HINT}
          options={[
            { value: "month", label: "Monthly" },
            { value: "year", label: "Yearly" },
          ]}
          value={plan === "free" ? null : period}
          onChange={(next) => {
            setPeriod(next);
            setPlan("pro");
          }}
        />
        <div className="js-price-item grid items-center gap-5 sm:max-md:grid-cols-2 lg:grid-cols-2">
          <div aria-live="polite" className={INK}>
            <p className="text-[15px] font-semibold">{PLANS[plan].name}</p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="text-[56px] font-semibold">
                <RollingPrice value={price} />
              </span>
              <span className={cn("text-[15px]", QUIET)}>a {plan === "free" ? "month" : period}</span>
            </p>
            <p className={cn("min-h-[18px] text-[13px] leading-[18px]", QUIET)}>{plan === "pro" ? (period === "year" ? YEARLY_LINE : "Plus tax where it applies.") : null}</p>
          </div>
          <Action offer={offerFor(place, plan, period, owner)} period={period} />
        </div>
      </div>
    </div>
  );
}

"use client";

import { Mail, Pause, ShieldAlert } from "lucide-react";
import { useActionState, useEffect, useState, useTransition } from "react";
import { billingPath } from "@/lib/billing/offer";
import { chooseSite } from "@/lib/dashboard/actions";
import { allowLastOrigin, removeOrigin, saveAddress, type AddressState } from "@/lib/widget/actions";
import { useShell } from "./shell";

const EMPTY: AddressState = { error: null, sentTo: null, saved: 0 };

/** Where the emails about new reports go. */
export function AddressForm({ siteId, current, login }: { siteId: string; current: string; login: string }) {
  const { toast } = useShell();
  const [state, action, pending] = useActionState(saveAddress.bind(null, siteId), EMPTY);
  const [value, setValue] = useState(current);
  const same = value.trim().toLowerCase() === current.toLowerCase();

  useEffect(() => {
    if (state.saved) toast("Reports go to your login email");
  }, [state.saved, toast]);

  return (
    <form action={action} noValidate className="grid max-w-[460px] gap-3">
      <div className="grid gap-1.5">
        <label htmlFor="notify-email" className="font-semibold">
          Send them to
        </label>
        <input
          id="notify-email"
          name="email"
          type="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          className="app-input"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-invalid={state.error ? true : undefined}
          aria-describedby="notify-answer"
        />
      </div>
      <p className="app-quiet text-[13px]">Answer a report email to write to the visitor, if they left an address.</p>
      <div id="notify-answer" role="status" className="[overflow-wrap:anywhere] empty:hidden">
        {state.error ? <p className="app-error">{state.error}</p> : null}
        {state.sentTo ? (
          <p className="flex items-start gap-2 rounded-[14px] bg-[var(--well)] px-3.5 py-3">
            <Mail size={16} aria-hidden="true" className="mt-0.5 flex-none" />
            <span>We sent a link to {state.sentTo}. Reports go there once it is confirmed.</span>
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="app-btn app-btn-ink" disabled={pending || same}>
          {pending ? "Saving" : "Save the address"}
        </button>
        {current.toLowerCase() !== login.toLowerCase() ? (
          <button type="submit" className="app-btn" disabled={pending} name="login" value="1">
            Use my login email
          </button>
        ) : null}
      </div>
    </form>
  );
}

/** Makes this the one site that is on while the plan is Free. */
export function ChooseSite({ id, name, label, className = "app-btn" }: { id: string; name: string; label: string; className?: string }) {
  const { toast } = useShell();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label={`${label}: ${name}`}
      className={className}
      disabled={pending}
      onClick={() => start(async () => toast((await chooseSite(id)).error ?? `You chose ${name}`))}
    >
      {pending ? "Saving" : label}
    </button>
  );
}

/** On the page of a paused site: why its button is gone, and the two ways to get it back. */
export function PausedSite({ id, name, active }: { id: string; name: string; active: string }) {
  return (
    <section aria-label="This site is paused" className="app-land app-tile app-tone-sand mb-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-4">
      <div className="flex min-w-0 flex-[1_1_320px] items-start gap-3">
        <Pause size={18} aria-hidden="true" className="mt-0.5 flex-none" />
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <p className="font-semibold">This site is paused, so its button is hidden.</p>
          <p className="app-quiet">The Free plan covers one site, and that is {active} now. Reports and settings of this site are kept.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <ChooseSite id={id} name={name} label="Use this site" />
        <a href={billingPath("pro", "month")} className="app-btn app-btn-ink">
          Upgrade to Pro
        </a>
      </div>
    </section>
  );
}

/** A visit came from an address that is not on the list. Usually the owner's own second domain. */
export function RefusedVisit({ siteId, origin }: { siteId: string; origin: string }) {
  const { toast } = useShell();
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <section aria-label="A visit was turned away" className="app-land app-tile app-tone-sand mb-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-4">
      <div className="flex min-w-0 flex-[1_1_320px] items-start gap-3">
        <ShieldAlert size={18} aria-hidden="true" className="mt-0.5 flex-none" />
        <div className="min-w-0">
          <p className="font-semibold [overflow-wrap:anywhere]">The button was opened on {origin}, and it is off there.</p>
          <p className="app-quiet">Allow it only if that address is yours too.</p>
          {problem ? <p className="app-error">{problem}</p> : null}
        </div>
      </div>
      <button
        type="button"
        className="app-btn app-btn-ink"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const { error } = await allowLastOrigin(siteId);
            setProblem(error);
            if (!error) toast("The button works there now");
          })
        }
      >
        {pending ? "Saving" : "Allow this address"}
      </button>
    </section>
  );
}

export function ExtraAddresses({ siteId, origins }: { siteId: string; origins: string[] }) {
  const [pending, start] = useTransition();
  const { toast } = useShell();
  if (origins.length === 0) return null;
  return (
    <ul aria-label="Other allowed addresses" className="mt-4 flex flex-wrap gap-2">
      {origins.map((origin) => (
        <li key={origin} className="flex max-w-full items-center gap-1 rounded-full bg-[var(--well)] pl-3.5 text-[13px]">
          <span className="truncate">{origin}</span>
          <button
            type="button"
            className="min-h-11 rounded-full px-3 font-semibold hover:bg-[var(--well)]"
            aria-label={`Remove ${origin}`}
            disabled={pending}
            onClick={() => start(async () => void toast((await removeOrigin(siteId, origin)).error ?? "Address removed"))}
          >
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}

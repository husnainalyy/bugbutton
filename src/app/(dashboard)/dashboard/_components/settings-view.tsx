"use client";

import { Bell, Check, Eye, EyeOff, Gauge, Lock, LogOut, Mail, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useState, useTransition, type ReactNode } from "react";
import { changePassword, saveEmailChoices, saveProfile, sendTestEmail } from "@/lib/account/actions";
import { emptySettings, type Preferences } from "@/lib/account/preferences";
import { signOut } from "@/lib/auth/actions";
import { useShell, type Theme } from "./shell";
import { Switch } from "./switch";
import { Pane } from "./ui";

/** `share` draws a bar under the value, from 0 to 1. */
type Fact = { label: string; value: string; share?: number };
type AccountCardProps = { initials: string; name: string; email: string; facts: Fact[] };

/** Who is logged in, and what they have. */
export function AccountCard({ initials, name, email, facts }: AccountCardProps) {
  return (
    <section aria-label="Your account" className="app-dark app-land flex min-w-0 flex-1 flex-col p-6 max-sm:p-5">
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="grid size-16 flex-none place-items-center rounded-full bg-accent-muted text-[22px] font-bold text-black">
          {initials}
        </span>
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h2 className="text-[20px] leading-tight font-semibold tracking-[-0.02em]">{name || "Your account"}</h2>
          <p className="app-quiet mt-1 text-[13px]">{email}</p>
        </div>
      </div>
      <dl className="mt-6 mb-6 grid flex-1">
        {facts.map(({ label, value, share }) => (
          <div key={label} className="flex flex-wrap content-center items-baseline justify-between gap-x-4 gap-y-2.5 border-t border-[var(--line)] py-3">
            <dt className="app-quiet text-[13px]">{label}</dt>
            <dd className="text-right font-semibold">{value}</dd>
            {share === undefined ? null : (
              <dd aria-hidden="true" className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--well)]">
                <span className="block h-full rounded-full bg-[var(--mark)]" style={{ width: `${share * 100}%` }} />
              </dd>
            )}
          </div>
        ))}
      </dl>
      <div className="mt-auto flex flex-wrap gap-2">
        <Link href="/dashboard/billing" className="app-btn app-btn-ink flex-1">
          Billing and plan
        </Link>
        <form action={signOut} className="flex-1">
          <button type="submit" className="app-btn w-full">
            <LogOut size={16} aria-hidden="true" />
            Log out
          </button>
        </form>
      </div>
    </section>
  );
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="app-faint text-[12.5px]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Says "saved" once for each save. */
function useSavedToast(saved: number, text: string) {
  const { toast } = useShell();
  useEffect(() => {
    if (saved) toast(text);
  }, [saved, text, toast]);
}

export function Profile({ email, name }: { email: string; name: string }) {
  const [state, action, pending] = useActionState(saveProfile, emptySettings);
  const [value, setValue] = useState(name);
  useSavedToast(state.saved, "Profile saved");
  return (
    <Pane i={1} title="Profile" className="sm:p-6">
      <form action={action} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="profile-name" label="Name" hint="Only you see this.">
            <input
              id="profile-name"
              name="name"
              className="app-input"
              autoComplete="name"
              placeholder="Your name"
              maxLength={60}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              aria-describedby="profile-name-hint"
            />
          </Field>
          <Field id="profile-email" label="Email" hint="You log in with this address. It cannot be changed here.">
            <div className="relative">
              <input
                id="profile-email"
                className="app-input app-quiet truncate bg-[var(--well)] pr-11 shadow-none"
                value={email}
                readOnly
                aria-describedby="profile-email-hint"
              />
              <Lock size={16} aria-hidden="true" className="app-faint absolute top-3.5 right-4" />
            </div>
          </Field>
        </div>
        <p role="alert" className="app-error empty:hidden">
          {state.error}
        </p>
        <div>
          <button type="submit" className="app-btn app-btn-ink" disabled={pending || value.trim() === name}>
            {pending ? "Saving" : "Save"}
          </button>
        </div>
      </form>
    </Pane>
  );
}

const THEMES = [
  { id: "light", label: "Light", page: "#f3f5f4", dock: "#121212", first: "#121212", second: "#fff", line: "#d9dedc" },
  { id: "dark", label: "Dark", page: "#0b0b0b", dock: "#2b2b2b", first: "#f0f0ee", second: "#2b2b2b", line: "#3a3a3a" },
] as const satisfies readonly { id: Theme; [color: string]: string }[];

/** The dashboard, very small, in the colors of that theme. */
function Miniature({ page, dock, first, second, line }: (typeof THEMES)[number]) {
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="block w-full">
      <rect width="160" height="100" fill={page} />
      <rect x="9" y="26" width="9" height="48" rx="4.5" fill={dock} />
      <rect x="27" y="11" width="42" height="7" rx="3.5" fill={first} />
      <rect x="27" y="26" width="37" height="24" rx="5" fill={first} />
      <rect x="69" y="26" width="37" height="24" rx="5" fill={second} />
      <rect x="111" y="26" width="37" height="24" rx="5" fill="var(--accent-muted)" />
      <rect x="27" y="56" width="121" height="34" rx="5" fill={second} />
      {[12, 18, 9, 22, 15, 25].map((height, i) => (
        <rect key={height} x={38 + i * 18} y={86 - height} width="8" height={height} rx="4" fill={i === 5 ? "var(--accent-muted)" : line} />
      ))}
    </svg>
  );
}

export function Appearance() {
  const { theme, setTheme } = useShell();
  return (
    <Pane i={2} title="Appearance" className="sm:p-6">
      <div role="group" aria-label="Light or dark" className="grid max-w-[420px] grid-cols-2 gap-3">
        {THEMES.map((item) => {
          const on = item.id === theme;
          return (
            <button key={item.id} type="button" aria-pressed={on} onClick={(event) => setTheme(item.id, event.currentTarget)} className="group min-w-0 rounded-[18px] text-left">
              <span
                className={`block overflow-hidden rounded-[18px] transition-shadow ${on ? "shadow-[0_0_0_2px_var(--ink)]" : "shadow-[0_0_0_1px_var(--line-strong)] group-hover:shadow-[0_0_0_2px_var(--line-strong)]"}`}
              >
                <Miniature {...item} />
              </span>
              <span className="mt-2.5 flex min-h-6 items-center justify-between gap-2 px-1 font-semibold">
                {item.label}
                {on ? (
                  <span aria-hidden="true" className="grid size-[22px] place-items-center rounded-full bg-accent-muted text-black">
                    <Check size={13} strokeWidth={3} />
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      <p className="app-faint mt-2 px-1 text-[12.5px]">Saved in this browser.</p>
    </Pane>
  );
}

function Row({ icon: Icon, title, body, children }: { icon: LucideIcon; title: string; body: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-4 border-t border-[var(--line)] py-4 first:border-t-0 first:pt-0 last:pb-0 max-sm:gap-3">
      <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-full bg-[var(--well)] max-sm:hidden">
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <p className="font-semibold">{title}</p>
        <p className="app-faint text-[13px]">{body}</p>
      </div>
      {children}
    </div>
  );
}

type Choices = Pick<Preferences, "email_new_reports" | "email_limit">;

export function Emails({ email, choices: saved }: { email: string; choices: Choices }) {
  const { toast } = useShell();
  const [choices, setChoices] = useState(saved);
  const [problem, setProblem] = useState<string | null>(null);
  const [sending, startSending] = useTransition();
  const [, startSaving] = useTransition();

  function change(next: Partial<Choices>) {
    const before = choices;
    setChoices({ ...choices, ...next });
    startSaving(async () => {
      const result = await saveEmailChoices(next);
      setProblem(result.error);
      if (result.error) setChoices(before);
      else toast("Email choices saved");
    });
  }

  function test() {
    startSending(async () => {
      const result = await sendTestEmail();
      setProblem(result.error);
      if (!result.error) toast("Test email sent");
    });
  }

  return (
    <Pane i={3} id="emails" title="Emails" className="sm:p-6">
      <div>
        <Row icon={Bell} title="New reports" body="One for each report, at most 20 an hour for a site. You choose the address on the page of each site.">
          <Switch label="New reports" on={choices.email_new_reports} onChange={(on) => change({ email_new_reports: on })} />
        </Row>
        <Row icon={Gauge} title="Monthly limit" body="When you have used all the reports in your plan.">
          <Switch label="Monthly limit" on={choices.email_limit} onChange={(on) => change({ email_limit: on })} />
        </Row>
        <Row icon={Mail} title="Check that emails arrive" body={`We send one to ${email}.`}>
          <button type="button" className="app-btn" disabled={sending} onClick={test}>
            {sending ? "Sending" : "Send a test"}
          </button>
        </Row>
      </div>
      <p role="alert" className="app-error mt-3 empty:hidden">
        {problem}
      </p>
    </Pane>
  );
}

export function Password({ hasPassword }: { hasPassword: boolean }) {
  const [state, action, pending] = useActionState(changePassword, emptySettings);
  const [shown, setShown] = useState(false);
  useSavedToast(state.saved, "Password changed");
  const type = shown ? "text" : "password";
  const Icon = shown ? EyeOff : Eye;
  return (
    <Pane
      i={4}
      title={hasPassword ? "Change your password" : "Add a password"}
      className="sm:p-6"
      action={
        <button type="button" aria-pressed={shown} onClick={() => setShown(!shown)} className="app-quiet inline-flex min-h-8 items-center gap-1.5 text-[13px] font-semibold hover:text-[var(--ink)]">
          <Icon size={16} aria-hidden="true" />
          {shown ? "Hide" : "Show"}
          <span className="sr-only">what you type</span>
        </button>
      }
    >
      <form action={action} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {hasPassword ? (
            <Field id="password-current" label="Current password">
              <input id="password-current" name="current" type={type} className="app-input" autoComplete="current-password" required />
            </Field>
          ) : null}
          <Field id="password-new" label="New password" hint="At least 8 characters.">
            <input
              id="password-new"
              name="password"
              type={type}
              className="app-input"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              aria-describedby="password-new-hint"
            />
          </Field>
        </div>
        <p role="alert" className="app-error empty:hidden">
          {state.error}
        </p>
        <div>
          <button type="submit" className="app-btn app-btn-ink" disabled={pending}>
            {pending ? "Saving" : "Save the new password"}
          </button>
        </div>
      </form>
    </Pane>
  );
}

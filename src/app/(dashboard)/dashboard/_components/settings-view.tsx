"use client";

import { Mail } from "lucide-react";
import { useActionState, useEffect, useState, useTransition, type ReactNode } from "react";
import { changePassword, saveEmailChoices, saveProfile, sendTestEmail } from "@/lib/account/actions";
import { emptySettings, type Preferences } from "@/lib/account/preferences";
import { Segmented } from "./segmented";
import { useShell, type Theme } from "./shell";
import { Switch } from "./switch";
import { Pane } from "./ui";

const TABS = [
  { id: "profile", label: "Profile" },
  { id: "appearance", label: "Appearance" },
  { id: "emails", label: "Emails" },
  { id: "password", label: "Password" },
] as const;

type TabId = (typeof TABS)[number]["id"];
type Choices = Pick<Preferences, "email_new_reports" | "email_limit" | "email_tips">;
type Props = { email: string; name: string; hasPassword: boolean; choices: Choices; startAt: TabId };

export function SettingsView({ email, name, hasPassword, choices, startAt }: Props) {
  const [tab, setTab] = useState<TabId>(startAt);
  return (
    <div className="grid max-w-[760px] gap-4">
      <div className="app-scrollless -m-1 overflow-x-auto p-1">
        <Segmented label="Settings" items={TABS} value={tab} onChange={setTab} />
      </div>
      {tab === "profile" ? <Profile email={email} name={name} /> : null}
      {tab === "appearance" ? <Appearance /> : null}
      {tab === "emails" ? <Emails email={email} choices={choices} /> : null}
      {tab === "password" ? <Password hasPassword={hasPassword} /> : null}
    </div>
  );
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children}
      {hint ? <p className="app-faint text-[12.5px]">{hint}</p> : null}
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

function Profile({ email, name }: { email: string; name: string }) {
  const [state, action, pending] = useActionState(saveProfile, emptySettings);
  const [value, setValue] = useState(name);
  useSavedToast(state.saved, "Profile saved");
  return (
    <Pane title="Your profile">
      <form action={action} className="grid max-w-[460px] gap-4">
        <Field id="profile-name" label="Name" hint="Only you see this.">
          <input
            id="profile-name"
            name="name"
            className="app-input"
            autoComplete="name"
            maxLength={60}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </Field>
        <Field id="profile-email" label="Email" hint="You log in with this address, and emails go to it.">
          <input id="profile-email" className="app-input app-quiet" value={email} readOnly />
        </Field>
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

function Row({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-[var(--line)] py-4 first:pt-0 last:border-b-0 last:pb-0">
      <div className="min-w-0 flex-[1_1_240px]">
        <p className="font-semibold">{title}</p>
        <p className="app-faint text-[13px]">{body}</p>
      </div>
      {children}
    </div>
  );
}

const THEMES: { id: Theme; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

function Appearance() {
  const { theme, setTheme } = useShell();
  return (
    <Pane title="Appearance">
      <Row title="Light or dark" body="Changes right away, in this browser.">
        <Segmented label="Light or dark" items={THEMES} value={theme} onChange={setTheme} />
      </Row>
    </Pane>
  );
}

function Emails({ email, choices: saved }: { email: string; choices: Choices }) {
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
    <Pane title="Emails">
      <Row title="New reports" body="One for each report, at most 20 an hour for a site. You choose the address on the page of each site.">
        <Switch label="New reports" on={choices.email_new_reports} onChange={(on) => change({ email_new_reports: on })} />
      </Row>
      <Row title="Monthly limit" body="When you have used all the reports in your plan.">
        <Switch label="Monthly limit" on={choices.email_limit} onChange={(on) => change({ email_limit: on })} />
      </Row>
      <Row title="Tips" body="How to get more out of BugButton, at most one in 3 days.">
        <Switch label="Tips" on={choices.email_tips} onChange={(on) => change({ email_tips: on })} />
      </Row>
      <Row title="Check that emails arrive" body={`We send one to ${email}.`}>
        <button type="button" className="app-btn" disabled={sending} onClick={test}>
          <Mail size={16} aria-hidden="true" />
          {sending ? "Sending" : "Send a test email"}
        </button>
      </Row>
      <p role="alert" className="app-error mt-3 empty:hidden">
        {problem}
      </p>
    </Pane>
  );
}

function Password({ hasPassword }: { hasPassword: boolean }) {
  const [state, action, pending] = useActionState(changePassword, emptySettings);
  useSavedToast(state.saved, "Password changed");
  return (
    <Pane title={hasPassword ? "Change your password" : "Add a password"}>
      <form action={action} className="grid max-w-[460px] gap-4">
        {hasPassword ? (
          <Field id="password-current" label="Current password">
            <input id="password-current" name="current" type="password" className="app-input" autoComplete="current-password" required />
          </Field>
        ) : null}
        <Field id="password-new" label="New password" hint="At least 8 characters.">
          <input id="password-new" name="password" type="password" className="app-input" autoComplete="new-password" minLength={8} maxLength={72} required />
        </Field>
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

"use client";

import { Check, Copy, Sparkles, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { addSite, deleteReport, deleteSite, rewritePrompt, setReportStatus, updateSite } from "@/lib/dashboard/actions";
import { emptySiteForm } from "@/lib/dashboard/site-form";
import { useShell } from "./shell";

/** Re-reads the page from the server until the thing being waited for has happened. */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  const [refreshing, start] = useTransition();

  // The next wait starts after the last answer. On a slow connection, refreshes must not pile up.
  useEffect(() => {
    if (refreshing) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") start(() => router.refresh());
    }, seconds * 1000);
    return () => window.clearInterval(timer);
  }, [refreshing, router, seconds]);
  return null;
}

export function CopyButton({
  text,
  label,
  className = "app-btn",
  onCopied,
}: {
  text: string;
  label: string;
  className?: string;
  onCopied?: () => void;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), 2400);
    return () => window.clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
      onCopied?.();
    } catch {
      setState("failed");
    }
  }

  const Icon = state === "copied" ? Check : Copy;
  return (
    <button type="button" onClick={copy} className={className}>
      <Icon size={16} aria-hidden="true" />
      <span aria-live="polite">
        {state === "copied" ? "Copied" : state === "failed" ? "Select the text and copy it" : label}
      </span>
    </button>
  );
}

export function CopyBlock({ title, text, label }: { title: string; text: string; label: string }) {
  return (
    <div className="grid content-start gap-2.5">
      <h3 className="text-[14px] font-semibold">{title}</h3>
      <p className="app-code">{text}</p>
      <div>
        <CopyButton text={text} label={label} />
      </div>
    </div>
  );
}

type SiteFormProps = {
  /** Fields side by side, for the dashboard. */
  wide?: boolean;
  /** Edit this site instead of adding one. */
  site?: { id: string; name: string; url: string };
};

export function SiteForm({ wide = false, site }: SiteFormProps) {
  const { toast } = useShell();
  const [state, action, pending] = useActionState(
    site ? updateSite.bind(null, site.id) : addSite,
    site ? { ...emptySiteForm, values: { name: site.name, url: site.url } } : emptySiteForm,
  );

  useEffect(() => {
    if (state.saved) toast("Site saved");
  }, [state.saved, toast]);

  return (
    <form
      action={action}
      noValidate
      className={wide ? "grid items-start gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]" : "grid max-w-[460px] gap-4"}
    >
      <div className="grid gap-1.5">
        <label htmlFor="site-name" className="font-semibold">
          Name
        </label>
        <input
          id="site-name"
          name="name"
          className="app-input"
          placeholder="Recipe box"
          maxLength={80}
          defaultValue={state.values.name}
          aria-invalid={state.nameError ? true : undefined}
          aria-describedby={state.nameError ? "site-name-error" : undefined}
        />
        {state.nameError ? (
          <p id="site-name-error" className="app-error">
            {state.nameError}
          </p>
        ) : null}
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="site-url" className="font-semibold">
          Address
        </label>
        <input
          id="site-url"
          name="url"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="app-input"
          placeholder="https://recipebox.lovable.app"
          defaultValue={state.values.url}
          aria-invalid={state.urlError ? true : undefined}
          aria-describedby={state.urlError ? "site-url-error" : undefined}
        />
        {state.urlError ? (
          <p id="site-url-error" className="app-error">
            {state.urlError}
          </p>
        ) : null}
      </div>
      <div className={wide ? "md:pt-[25px]" : ""}>
        <button type="submit" className="app-btn app-btn-ink min-h-11" disabled={pending}>
          {pending ? "Saving" : site ? "Save changes" : "Add site"}
        </button>
      </div>
      <div aria-live="polite" className={wide ? "md:col-span-3 empty:hidden" : "empty:hidden"}>
        {state.error ? <p className="app-error">{state.error}</p> : null}
        {state.limitReached ? (
          <p>
            The Free plan covers one site.{" "}
            <a href="/dashboard/billing" className="app-link">
              Upgrade to add another
            </a>
          </p>
        ) : null}
      </div>
    </form>
  );
}

/** The confirm and cancel buttons of a delete form. It says so while it works. */
function ConfirmDelete({ label, onKeep }: { label: string; onKeep: () => void }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap gap-2">
      <button type="submit" className="app-btn app-btn-ink" disabled={pending}>
        {pending ? "Deleting" : label}
      </button>
      <button type="button" className="app-btn" autoFocus disabled={pending} onClick={onKeep}>
        Keep it
      </button>
    </div>
  );
}

export function DeleteSite({ id, name }: { id: string; name: string }) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button type="button" className="app-btn" onClick={() => setAsking(true)}>
        Delete site
      </button>
    );
  }
  return (
    <form action={deleteSite} className="grid gap-3">
      <input type="hidden" name="id" value={id} />
      <p>Delete {name} and all its reports? This cannot be undone.</p>
      <ConfirmDelete label={`Delete ${name.length > 24 ? "it" : name}`} onKeep={() => setAsking(false)} />
    </form>
  );
}

/** Copying the prompt is what moves a new report along. */
export function CopyPrompt({ id, prompt, isNew }: { id: string; prompt: string; isNew: boolean }) {
  return (
    <CopyButton
      text={prompt}
      label="Copy fix prompt"
      className="app-btn app-btn-ink"
      onCopied={() => {
        if (isNew) void setReportStatus(id, "copied");
      }}
    />
  );
}

export function ResolveButton({ id, resolved }: { id: string; resolved: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="app-btn"
      disabled={pending}
      onClick={() => start(() => setReportStatus(id, resolved ? "new" : "resolved"))}
    >
      {resolved ? "Reopen" : "Mark resolved"}
    </button>
  );
}

export function DeleteReport({ id }: { id: string }) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button type="button" className="app-btn" onClick={() => setAsking(true)}>
        <Trash2 size={15} aria-hidden="true" />
        Delete
      </button>
    );
  }
  return (
    <form action={deleteReport} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <span className="font-semibold">Delete this report for good?</span>
      <ConfirmDelete label="Yes, delete it" onKeep={() => setAsking(false)} />
    </form>
  );
}

/** For a report whose prompt came from the template, or never came. */
export function RewritePrompt({ id }: { id: string }) {
  const { toast } = useShell();
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="grid justify-items-start gap-2">
      <button
        type="button"
        className="app-btn"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const message = await rewritePrompt(id);
            setProblem(message);
            if (!message) toast("The AI prompt is ready");
          })
        }
      >
        <Sparkles size={15} aria-hidden="true" />
        {pending ? "Writing the prompt" : "Write it with AI"}
      </button>
      <p role="status" className="app-quiet empty:hidden">
        {problem}
      </p>
    </div>
  );
}

"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

/** Text to paste somewhere else, with a button that copies it. */
export function CopyText({ text, label }: { text: string; label: string }) {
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
    } catch {
      setState("failed");
    }
  }

  const Icon = state === "copied" ? Check : Copy;
  return (
    <div className="grid justify-items-start gap-3">
      <p className="w-full rounded-[var(--radius)] border border-border bg-muted px-4 py-3.5 font-mono text-[13.5px] leading-[22px] tracking-normal [overflow-wrap:anywhere] whitespace-pre-wrap text-black">{text}</p>
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-black px-5 text-[15px] font-semibold text-white transition-colors duration-200 outline-none hover:bg-accent-muted hover:text-black focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <Icon size={16} aria-hidden="true" />
        <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Select the text and copy it" : label}</span>
      </button>
    </div>
  );
}

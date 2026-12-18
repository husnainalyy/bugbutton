"use client";

import { useState } from "react";
import { CopyButton } from "./client";
import { Segmented } from "./segmented";

const WAYS = [
  { id: "builder", label: "AI builder" },
  { id: "html", label: "HTML page" },
] as const;

type Props = { title: string; message: string; line: string };

/** One way at a time: the message for an AI builder, or the bare line. */
export function InstallPane({ title, message, line }: Props) {
  const [way, setWay] = useState<"builder" | "html">("builder");
  const builder = way === "builder";
  return (
    <section aria-label={title} className="app-dark app-land order-2 min-w-0 p-5 max-sm:p-4">
      <header className="mb-2 flex min-h-8 flex-wrap items-center justify-between gap-3">
        <h2 className="text-[16px] font-semibold tracking-[-0.01em]">{title}</h2>
        <Segmented small label="How you add it" items={WAYS} value={way} onChange={setWay} />
      </header>
      <p className="app-quiet mb-4">
        {builder ? "Paste this in the chat in Lovable, Cursor, Bolt or v0. Then open your site once." : "Paste this just before </body>. Then open your site once."}
      </p>
      <p className="app-code mb-4">{builder ? message : line}</p>
      <CopyButton key={way} text={builder ? message : line} label={builder ? "Copy the message" : "Copy the line"} className="app-btn app-btn-mint" />
    </section>
  );
}

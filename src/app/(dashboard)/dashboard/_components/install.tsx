"use client";

import { useState } from "react";
import { CopyButton } from "./client";
import { Segmented } from "./segmented";

const WAYS = [
  { id: "builder", label: "AI builder" },
  { id: "html", label: "HTML page" },
] as const;

type Props = { message: string; line: string; main?: boolean };

/** One way at a time: the message for an AI builder, or the bare line. `main` makes Copy the button of the page. */
export function InstallSteps({ message, line, main = false }: Props) {
  const [way, setWay] = useState<"builder" | "html">("builder");
  const builder = way === "builder";
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="app-quiet">
          {builder ? "Paste this in the chat in Lovable, Cursor, Bolt or v0. Then open your site once." : "Paste this just before </body>. Then open your site once."}
        </p>
        <Segmented small label="How you add it" items={WAYS} value={way} onChange={setWay} />
      </div>
      <p className="app-code mb-4">{builder ? message : line}</p>
      <CopyButton
        key={way}
        text={builder ? message : line}
        label={builder ? "Copy the message" : "Copy the line"}
        className={main ? "app-btn app-btn-ink" : "app-btn"}
      />
    </div>
  );
}

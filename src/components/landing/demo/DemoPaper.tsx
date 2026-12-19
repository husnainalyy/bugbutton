"use client";

import { Check, Copy, Lock } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { demo as copy } from "@/components/landing/content/demo";
import type { DemoReport } from "@/lib/widget/demo";

export type Received = { report: DemoReport; picture: string | null };
export type Writing = { state: "writing" | "failed" } | { state: "ready"; prompt: string; byAi: boolean; seconds: number };

const TYPING_MS = 1500;

/** Types the text out. All of it is there from the start, so nothing jumps and a screen reader reads it once. */
function Typed({ text }: { text: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const started = performance.now();
    let next = requestAnimationFrame(function type(now) {
      const part = still ? 1 : Math.min(1, (now - started) / TYPING_MS);
      setShown(Math.ceil(part * text.length));
      if (part < 1) next = requestAnimationFrame(type);
    });
    return () => cancelAnimationFrame(next);
  }, [text]);
  return (
    <>
      {text.slice(0, shown)}
      <span className="opacity-0">{text.slice(shown)}</span>
    </>
  );
}

function CopyPrompt({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), 2400);
    return () => window.clearTimeout(timer);
  }, [state]);
  const Icon = state === "copied" ? Check : Copy;
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(text).then(() => setState("copied"), () => setState("failed"))}
      className="inline-flex min-h-11 flex-none cursor-pointer items-center gap-2 rounded-full border-2 border-black px-4 text-[14px] font-semibold transition-colors duration-200 hover:bg-black hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
    >
      <Icon size={15} aria-hidden="true" />
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Select and copy it" : "Copy"}</span>
    </button>
  );
}

/** One part of the report. They come in one after the other, so each gets a look. */
function Part({ label, place, children }: { label: string; place: number; children: ReactNode }) {
  return (
    <div className="demo-say" style={{ animationDelay: `${0.15 + place * 0.3}s` }}>
      <h3 className="text-[13px] leading-none font-semibold text-[#6b6b6b]">{label}</h3>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

/** Story 4: what the owner gets. Everything on it was captured a moment ago. */
export function ReportPaper({ received: { report, picture } }: { received: Received }) {
  const error = report.errors.at(-1)?.split("\n")[0];
  const request = report.requests.at(-1);
  return (
    <div className="grid gap-5 p-5 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] sm:gap-8 sm:p-8 short:grid-cols-2 short:p-4">
      <Part label="What they saw" place={1}>
        {picture ? (
          // eslint-disable-next-line @next/next/no-img-element -- a picture that only exists in this browser
          <img src={picture} alt="The screenshot that came with the report" className="max-h-[132px] w-full rounded-[12px] border-2 border-black object-cover object-top sm:max-h-[300px] short:max-h-[130px]" />
        ) : (
          <p className="text-[17px]">They took the screenshot out.</p>
        )}
      </Part>
      <div className="grid content-start gap-5 max-sm:order-first">
        <Part label="What they said" place={0}>
          <p className="text-[26px] leading-[1.1] font-semibold tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-[32px] roomy:text-[42px] short:text-[22px]">“{report.message}”</p>
        </Part>
        <Part label="What really went wrong" place={2}>
          <p className="rounded-[12px] bg-[#ffe9e4] px-3.5 py-3 text-[16px] leading-[22px] font-medium [overflow-wrap:anywhere] roomy:text-[19px] roomy:leading-[27px]">{error ?? "The page showed no error."}</p>
          {request ? <p className="mt-2 font-mono text-[13px] text-[#545454]">{request.method} {request.path} {request.status}</p> : null}
        </Part>
      </div>
    </div>
  );
}

/** Story 5: the prompt, which is the thing people come for. */
export function PromptPaper({ writing }: { writing: Writing }) {
  return (
    <div className="p-5 sm:p-8">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <div>
          <h3 className="text-[19px] leading-tight font-semibold tracking-[-0.02em]">Fix prompt</h3>
          <p className="text-[14px] text-[#545454]">
            {writing.state === "ready" ? `Written ${writing.byAi ? "by AI " : ""}in ${Math.max(0.1, writing.seconds).toFixed(1)} seconds. For Lovable, Cursor, Bolt or v0.` : "For Lovable, Cursor, Bolt or v0."}
          </p>
        </div>
        {writing.state === "ready" ? <CopyPrompt text={writing.prompt} /> : null}
      </div>
      <div className="mt-4 text-[16px] leading-[25px] roomy:text-[18px] roomy:leading-[29px] [overflow-wrap:anywhere] whitespace-pre-wrap">
        {writing.state === "ready" ? (
          <Typed text={writing.prompt} />
        ) : writing.state === "failed" ? (
          <p role="alert">Check your connection, then press Try again.</p>
        ) : (
          <div aria-hidden="true" className="grid animate-pulse gap-4 pt-1 motion-reduce:animate-none">
            {["94%", "82%", "90%", "64%", "76%"].map((width) => (
              <span key={width} className="block h-3 rounded-full bg-black/10" style={{ width }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Story 7: the moment someone pays, and what they get for it. */
export function PricePaper({ proHref }: { proHref: string }) {
  const { pay } = copy;
  return (
    <div className="grid gap-5 p-5 sm:grid-cols-2 sm:gap-8 sm:p-8 short:grid-cols-2 short:p-4">
      <div className="grid content-start gap-4">
        <div>
          <p className="flex justify-between text-[15px] font-semibold">
            <span>{pay.used}</span>
            <span>{pay.count}</span>
          </p>
          <span aria-hidden="true" className="mt-2 block h-3 rounded-full bg-accent-muted" />
        </div>
        <div className="relative overflow-hidden rounded-[14px] border-2 border-black p-4">
          <p className="flex items-center gap-2 text-[17px] font-semibold whitespace-nowrap">
            <Lock size={17} aria-hidden="true" className="flex-none" />
            {pay.locked}
            <span className="truncate font-normal text-[#545454]">{pay.where}</span>
          </p>
          <div aria-hidden="true" className="mt-3 grid gap-2 blur-[3px] short:hidden">
            <span className="h-3 w-[92%] rounded-full bg-black/25" />
            <span className="h-3 w-[70%] rounded-full bg-black/25" />
          </div>
        </div>
        <p className="text-[16px] leading-[22px] roomy:text-[18px] roomy:leading-[26px] short:hidden">{pay.why}</p>
      </div>
      <div className="grid content-start gap-3">
        <h3 className="text-[19px] leading-tight font-semibold tracking-[-0.02em]">{pay.opens}</h3>
        <ul className="grid gap-2 text-[16px] leading-[22px] roomy:gap-3 roomy:text-[18px] roomy:leading-[26px]">
          {pay.list.map((item) => (
            <li key={item} className="flex gap-2.5">
              <Check size={18} aria-hidden="true" className="mt-0.5 flex-none" />
              {item}
            </li>
          ))}
        </ul>
        <a href={proHref} className="mt-1 inline-flex min-h-11 items-center self-start justify-self-start text-[17px] font-bold underline decoration-accent-muted decoration-[3px] underline-offset-[5px] hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black">
          {pay.pro}
        </a>
      </div>
    </div>
  );
}

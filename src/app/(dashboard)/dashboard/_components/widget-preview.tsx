"use client";

import { Bug, Check, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Segmented } from "./segmented";

type Step = "closed" | "open" | "sent";

const VIEWS = [
  { id: "drawing", label: "Drawing" },
  { id: "site", label: "Your site" },
] as const;

type Props = { name: string; url: string; badge: boolean; className?: string };

/**
 * A phone that shows where the button sits and what a visitor sees. It sends nothing.
 * Behind the button is a drawn page or the real site. Many sites refuse to be shown inside another
 * page and the browser does not tell us, so the real one only comes first where we know it works.
 */
export function WidgetPreview({ name, url, badge, className = "" }: Props) {
  const { host, hostname } = new URL(url);
  const [view, setView] = useState<"drawing" | "site">(hostname.endsWith(".lovable.app") ? "site" : "drawing");
  const [step, setStep] = useState<Step>("closed");
  const [missing, setMissing] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  function close() {
    setStep("closed");
    setMissing(false);
    requestAnimationFrame(() => button.current?.focus());
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("preview-message") ?? "");
    if (text.trim()) setStep("sent");
    else setMissing(true);
  }

  return (
    <section aria-label="Preview on a phone" className={`app-tile app-tone-stone app-land grid min-w-0 justify-items-center gap-5 p-5 max-sm:p-4 ${className}`}>
      <header className="w-full">
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em]">What visitors see</h2>
          <Segmented small label="Behind the button" items={VIEWS} value={view} onChange={setView} />
        </div>
        <p className="app-quiet mt-1">{view === "site" ? "Your site with the button on top. If it stays empty, it does not allow previews." : "A preview on a phone. Try it, nothing is sent."}
        </p>
      </header>

      <div className="w-full max-w-[292px] rounded-[44px] bg-[#121212] p-[9px] shadow-[0_28px_50px_-24px_rgb(0_0_0/55%)]">
        <div
          className="relative flex h-[560px] flex-col overflow-hidden rounded-[36px] bg-white text-black"
          onKeyDown={(event) => {
            if (event.key === "Escape" && step !== "closed") close();
          }}
        >
          <div className="px-4 pt-3 pb-2.5">
            <span aria-hidden="true" className="mx-auto mb-3 block h-[18px] w-[76px] rounded-full bg-[#121212]" />
            <p className="truncate rounded-full bg-black/[0.06] px-3 py-1.5 text-center text-[11.5px] font-medium text-black/65">{host}</p>
          </div>

          {view === "site" ? (
            <div className="relative min-h-0 flex-1 overflow-hidden border-t border-black/10">
              {/* Drawn at a real phone's width, then made smaller to fit. */}
              <iframe
                src={url}
                title={`${name}, live`}
                loading="lazy"
                referrerPolicy="no-referrer"
                sandbox="allow-scripts allow-same-origin allow-forms"
                className="absolute top-0 left-0 h-[142.4%] w-[142.4%] origin-top-left scale-[0.7023] border-0 bg-white"
              />
            </div>
          ) : (
          <div className="grid gap-3.5 px-4 pt-2">
            <p className="truncate text-[19px] font-semibold tracking-[-0.02em]">{name}</p>
            <div aria-hidden="true" className="grid gap-3.5">
              <span className="h-[104px] rounded-2xl bg-black/[0.07]" />
              <span className="h-2.5 w-4/5 rounded-full bg-black/[0.09]" />
              <span className="h-2.5 w-3/5 rounded-full bg-black/[0.09]" />
              <span className="grid grid-cols-2 gap-3">
                <span className="h-[84px] rounded-2xl bg-black/[0.07]" />
                <span className="h-[84px] rounded-2xl bg-black/[0.07]" />
              </span>
              <span className="h-2.5 w-2/3 rounded-full bg-black/[0.09]" />
            </div>
          </div>
          )}

          {step === "closed" ? (
            <button
              ref={button}
              type="button"
              onClick={() => setStep("open")}
              className="app-pop absolute right-3.5 bottom-4 inline-flex h-11 items-center gap-2 rounded-full bg-[#121212] px-4 text-[13.5px] font-semibold text-white shadow-[0_10px_24px_-8px_rgb(0_0_0/45%)]"
            >
              <Bug size={16} aria-hidden="true" className="text-accent-muted" />
              Report a bug
            </button>
          ) : (
            <div className="absolute inset-0 flex items-end bg-black/30">
              <div role="group" aria-label="Report a bug, preview" className="app-pop w-full rounded-t-[26px] bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[15px] font-semibold">{step === "sent" ? "Report sent" : "Report a bug"}</p>
                  <button type="button" aria-label="Close the preview" onClick={close} className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-black/5">
                    <X size={17} aria-hidden="true" />
                  </button>
                </div>
                {step === "sent" ? (
                  <div role="status" className="grid justify-items-center gap-3 pt-2 pb-5 text-center">
                    <span className="grid size-11 place-items-center rounded-full bg-accent-muted">
                      <Check size={20} strokeWidth={2.6} aria-hidden="true" />
                    </span>
                    <p className="text-[14px]">Thank you. {name} will take a look.</p>
                  </div>
                ) : (
                  <form onSubmit={send} noValidate className="grid gap-3">
                    <label htmlFor="preview-message" className="text-[13px] font-semibold">
                      What went wrong?
                    </label>
                    <textarea
                      id="preview-message"
                      name="preview-message"
                      rows={3}
                      maxLength={1000}
                      autoFocus
                      aria-invalid={missing || undefined}
                      aria-describedby={missing ? "preview-missing" : undefined}
                      onChange={() => setMissing(false)}
                      className="-mt-1 w-full resize-none rounded-[14px] border border-black/25 bg-white px-3 py-2.5 text-[16px] lg:text-[14px]"
                    />
                    {missing ? (
                      <p id="preview-missing" role="alert" className="-mt-1 text-[12.5px] font-medium text-[#b42318]">
                        Write what went wrong first.
                      </p>
                    ) : null}
                    <label className="flex min-h-9 items-center gap-2.5 text-[13px]">
                      <input type="checkbox" defaultChecked className="size-[18px] accent-black" />
                      Add a screenshot
                    </label>
                    <button type="submit" className="h-11 rounded-full bg-accent-muted text-[14px] font-semibold hover:bg-accent">
                      Send
                    </button>
                  </form>
                )}
                {badge ? <p className="mt-3 text-center text-[11.5px] text-black/60">Powered by BugButton</p> : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

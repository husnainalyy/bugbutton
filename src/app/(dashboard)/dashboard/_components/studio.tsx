"use client";

import { useId, useState, useTransition, type ReactNode } from "react";
import { saveWidget } from "@/lib/widget/actions";
import type { WidgetConfig } from "@/lib/widget/config";
import { CopyButton } from "./client";
import { Phone } from "./phone";
import { Segmented } from "./segmented";
import { useShell } from "./shell";
import { Switch } from "./switch";

type Look = WidgetConfig;

const PLACES: { id: Look["style"]; title: string; body: string }[] = [
  { id: "tab", title: "Side tab", body: "Hidden in the edge. Visitors pull it out." },
  { id: "button", title: "Corner button", body: "Always there, with its words." },
  { id: "embed", title: "In your page", body: "A form or a link you put where you want." },
];
const SIDES = [
  { id: "left", label: "Left" },
  { id: "right", label: "Right" },
] as const;
const THEMES = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "auto", label: "Auto" },
] as const;
const COLORS = [
  { hex: "#20e7b7", name: "Mint" },
  { hex: "#2563eb", name: "Blue" },
  { hex: "#7c3aed", name: "Purple" },
  { hex: "#e11d48", name: "Red" },
  { hex: "#ff7a1a", name: "Orange" },
  { hex: "#facc15", name: "Yellow" },
];
const WORDS = [
  { key: "label", label: "On the button", max: 24 },
  { key: "title", label: "Title of the form", max: 60 },
  { key: "thanks", label: "After sending", max: 120 },
] as const;
const PARTS = [
  { key: "screenshot", title: "Screenshot", body: "Taken by itself. Text in fields is hidden, and visitors can take it out." },
  { key: "account", title: "Who is logged in", body: "Name and email, if your app uses Supabase login. Visitors see it and can take it out." },
  { key: "contact", title: "Ask for a name and email", body: "For visitors who are not logged in. They can leave it empty." },
] as const;

const EMBED_FORM = "<div data-bugbutton-form></div>";
const EMBED_MESSAGE = `Put this where the bug report form should be, and change nothing else:\n${EMBED_FORM}\n\nOr, to open the form from a link or button I already have, add the attribute data-bugbutton-open to it.`;

/** A small drawing of a page with the button in its place. */
function PlaceDrawing({ place }: { place: Look["style"] }) {
  return (
    <svg viewBox="0 0 96 40" aria-hidden="true" className="w-full rounded-[10px] bg-[var(--well)]">
      <rect x="9" y="8" width="30" height="4" rx="2" fill="var(--line-strong)" />
      <rect x="9" y="16" width="46" height="3" rx="1.5" fill="var(--line)" />
      {place === "tab" ? <rect x="91" y="13" width="9" height="14" rx="3.5" fill="var(--ink)" /> : null}
      {place === "button" ? <rect x="64" y="27" width="26" height="8" rx="4" fill="var(--ink)" /> : null}
      {place === "embed" ? <rect x="10" y="23" width="44" height="12" rx="3.5" fill="none" stroke="var(--ink)" strokeWidth="2" /> : null}
    </svg>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 border-t border-[var(--line)] pt-5 first:border-t-0 first:pt-0">
      <h3 className="text-[14px] font-semibold">{title}</h3>
      {children}
    </div>
  );
}

type Props = { site: { id: string; name: string; url: string }; saved: Look; badge: boolean };

/** Change how the button looks and see the real one change next to it. */
export function Studio({ site, saved, badge }: Props) {
  const { toast } = useShell();
  const [look, setLook] = useState(saved);
  const [kept, setKept] = useState(saved);
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const id = useId();
  const changed = JSON.stringify(look) !== JSON.stringify(kept);

  /** `inside` shows the form in the phone, for changes that are only visible there. */
  const change = (part: Partial<Look>, inside: boolean) => {
    setLook((before) => ({ ...before, ...part }));
    setOpen(inside);
  };

  function save() {
    start(async () => {
      const result = await saveWidget(site.id, look);
      setProblem(result.error);
      if (result.error) return;
      setLook(result.look);
      setKept(result.look);
      toast("Saved. Your site shows it within five minutes");
    });
  }

  return (
    <div className="app-land mb-4 grid items-stretch gap-4 xl:grid-cols-12">
      <section aria-label="Make it yours" className="app-pane order-2 flex min-w-0 flex-col p-5 max-sm:p-4 xl:order-1 xl:col-span-8">
        <header className="mb-5 flex min-h-10 flex-wrap items-center justify-between gap-3">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em]">Make it yours</h2>
          <div className="flex flex-wrap items-center gap-2">
            {changed ? (
              <button type="button" className="app-btn" disabled={pending} onClick={() => setLook(kept)}>
                Undo
              </button>
            ) : null}
            <button type="button" className="app-btn app-btn-ink" disabled={!changed || pending} onClick={save}>
              {pending ? "Saving" : "Save the look"}
            </button>
          </div>
        </header>
        <p role="alert" className="app-error mb-4 empty:hidden">
          {problem}
        </p>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          <Group title="Where it sits">
            <div className="grid gap-2.5 sm:grid-cols-3">
              {PLACES.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  aria-pressed={look.style === place.id}
                  onClick={() => change({ style: place.id }, false)}
                  className="grid content-start gap-2 rounded-[16px] p-2.5 pb-3 text-left shadow-[inset_0_0_0_1px_var(--line-strong)] transition-shadow hover:bg-[var(--glass-2)] aria-pressed:bg-[var(--glass-3)] aria-pressed:shadow-[inset_0_0_0_2px_var(--ink)] max-sm:grid-cols-[84px_minmax(0,1fr)] max-sm:items-center"
                >
                  <PlaceDrawing place={place.id} />
                  <span className="px-1">
                    <span className="block font-semibold">{place.title}</span>
                    <span className="app-quiet block text-[12.5px]">{place.body}</span>
                  </span>
                </button>
              ))}
            </div>
            {look.style === "embed" ? (
              <div className="grid justify-items-start gap-3">
                <p className="app-quiet">Keep the install line. Then paste this in the chat of your AI builder:</p>
                <p className="app-code w-full">{EMBED_MESSAGE}</p>
                <CopyButton text={EMBED_MESSAGE} label="Copy the message" />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                <Segmented label="Side of the window" items={SIDES} value={look.side} onChange={(side) => change({ side }, false)} />
                {look.style === "tab" ? (
                  <label className="flex min-w-0 flex-[1_1_240px] items-center gap-3 text-[13px] font-semibold">
                    Height
                    <input
                      type="range"
                      min={10}
                      max={90}
                      value={look.offset}
                      onChange={(event) => change({ offset: Number(event.target.value) }, false)}
                      className="h-11 min-w-0 flex-1 cursor-pointer accent-[var(--ink)]"
                    />
                  </label>
                ) : null}
              </div>
            )}
          </Group>

          <Group title="Color">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
              <div className="-mx-1 flex flex-wrap items-center">
                {COLORS.map((color) => (
                  <button
                    key={color.hex}
                    type="button"
                    aria-label={color.name}
                    aria-pressed={look.color === color.hex}
                    onClick={() => change({ color: color.hex }, open)}
                    className="group grid size-11 place-items-center rounded-full"
                  >
                    <span
                      className="size-8 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/12%)] transition-transform group-hover:scale-110 group-aria-pressed:shadow-[0_0_0_2px_var(--page),0_0_0_4px_var(--ink)]"
                      style={{ background: color.hex }}
                    />
                  </button>
                ))}
                <label className="app-btn ml-1 cursor-pointer pl-2">
                  <input
                    type="color"
                    value={look.color}
                    onChange={(event) => change({ color: event.target.value }, open)}
                    className="size-6 cursor-pointer appearance-none overflow-hidden rounded-full border-0 bg-transparent p-0 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
                  />
                  Your own
                </label>
              </div>
              <Segmented label="Light or dark form" items={THEMES} value={look.theme} onChange={(theme) => change({ theme }, true)} />
            </div>
          </Group>

          <Group title="Words">
            <div className="grid gap-3 md:grid-cols-3">
              {WORDS.map((word) => (
                <div key={word.key} className="grid content-start gap-1.5">
                  <label htmlFor={`${id}-${word.key}`} className="app-quiet text-[13px] font-semibold">
                    {word.label}
                  </label>
                  <input
                    id={`${id}-${word.key}`}
                    className="app-input"
                    maxLength={word.max}
                    value={look[word.key]}
                    onChange={(event) => change({ [word.key]: event.target.value }, word.key !== "label")}
                  />
                </div>
              ))}
            </div>
          </Group>

          <Group title="What it collects">
            <div>
              {PARTS.map((part) => (
                <div key={part.key} className="flex items-center justify-between gap-6 border-b border-[var(--line)] py-3 first:pt-0 last:border-b-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-semibold">{part.title}</p>
                    <p className="app-quiet text-[13px]">{part.body}</p>
                  </div>
                  <Switch label={part.title} on={look[part.key]} onChange={(on) => change({ [part.key]: on }, true)} />
                </div>
              ))}
            </div>
            <p className="app-quiet text-[13px]">
              The page, errors, failed requests, last clicks, browser and device always come along. What people type in fields never does.
            </p>
          </Group>
        </div>
      </section>
      <div className="order-1 grid min-w-0 xl:order-2 xl:col-span-4">
        <Phone name={site.name} url={site.url} look={look} badge={badge} open={open} />
      </div>
    </div>
  );
}

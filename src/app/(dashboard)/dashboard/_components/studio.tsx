"use client";

import { useId, useRef, useState, useTransition } from "react";
import { saveWidget } from "@/lib/widget/actions";
import type { WidgetConfig } from "@/lib/widget/config";
import { CopyButton } from "./client";
import { Phone } from "./phone";
import { Row } from "./rows";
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
  { key: "screenshot", title: "Screenshot", body: "Text in fields is hidden. Visitors can take it out." },
  { key: "account", title: "Who is logged in", body: "Name and email from Supabase login. Visitors can take it out." },
  { key: "contact", title: "Ask for a name and email", body: "For visitors who are not logged in. Never required." },
] as const;

const EMBED_FORM = "<div data-bugbutton-form></div>";
const EMBED_MESSAGE = `Put this where the bug report form should be, and change nothing else:\n${EMBED_FORM}\n\nOr, to open the form from a link or button I already have, add the attribute data-bugbutton-open to it.`;

/** A small drawing of a page with the button in its place. */
function PlaceDrawing({ place }: { place: Look["style"] }) {
  return (
    <svg viewBox="0 0 96 40" aria-hidden="true" className="w-full">
      <rect x="9" y="8" width="30" height="4" rx="2" fill="var(--line-strong)" />
      <rect x="9" y="16" width="46" height="3" rx="1.5" fill="var(--line)" />
      {place === "tab" ? <rect x="91" y="13" width="9" height="14" rx="3.5" fill="var(--ink)" /> : null}
      {place === "button" ? <rect x="64" y="27" width="26" height="8" rx="4" fill="var(--ink)" /> : null}
      {place === "embed" ? <rect x="10" y="23" width="44" height="12" rx="3.5" fill="none" stroke="var(--ink)" strokeWidth="2" /> : null}
    </svg>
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
  const heading = useRef<HTMLHeadingElement>(null);
  const place = PLACES.find((item) => item.id === look.style) ?? PLACES[0];
  const collected = PARTS.filter((part) => look[part.key]).length;
  const changed = JSON.stringify(look) !== JSON.stringify(kept);

  /** `inside` shows the form in the phone, for changes that are only visible there. */
  const change = (part: Partial<Look>, inside: boolean) => {
    setLook((before) => ({ ...before, ...part }));
    setOpen(inside);
  };

  function undo() {
    setLook(kept);
    setProblem(null);
    heading.current?.focus();
  }

  function save() {
    start(async () => {
      const result = await saveWidget(site.id, look);
      setProblem(result.error);
      if (result.error) return;
      setLook(result.look);
      setKept(result.look);
      heading.current?.focus(); // the button that was pressed goes away
      toast("Saved. Your site shows it within five minutes");
    });
  }

  return (
    <div className="app-pane app-land mb-5 grid min-w-0 gap-2 p-2 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_400px]">
      <section aria-label="Your button" className="min-w-0 px-5 py-4 max-sm:px-2 max-sm:py-2">
        <header className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
          <h2 ref={heading} tabIndex={-1} className="text-[16px] font-semibold tracking-[-0.01em] outline-none">
            Your button
          </h2>
          {changed ? (
            <div className="flex items-center gap-2">
              <button type="button" className="app-btn" disabled={pending} onClick={undo}>
                Undo
              </button>
              <button type="button" className="app-btn app-btn-ink" disabled={pending} onClick={save}>
                {pending ? "Saving" : "Save"}
              </button>
            </div>
          ) : null}
        </header>
        <p role="alert" className="app-error mb-4 empty:hidden">
          {problem}
        </p>

        <div role="group" aria-label="Place" className="border-t border-[var(--line)] pb-6">
          <h3 className="flex min-h-[60px] items-center font-semibold">Place</h3>
          <div className="grid grid-cols-3 gap-3 max-sm:gap-2">
            {PLACES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={look.style === item.id}
                onClick={() => change({ style: item.id }, false)}
                className="group grid content-start gap-2 rounded-[14px] text-left"
              >
                <span className="block overflow-hidden rounded-[14px] bg-[var(--well)] py-2 transition-shadow group-hover:shadow-[inset_0_0_0_1px_var(--line-strong)] group-aria-pressed:shadow-[inset_0_0_0_2px_var(--ink)]">
                  <PlaceDrawing place={item.id} />
                </span>
                <span className="app-quiet px-1 text-[13px] font-semibold group-aria-pressed:text-[color:var(--ink)]">{item.title}</span>
              </button>
            ))}
          </div>
          <p className="app-quiet mt-3 px-1 text-[13px]">{place.body}</p>
          {look.style === "embed" ? (
            <div className="mt-4 grid justify-items-start gap-3">
              <p className="app-quiet">Keep the install line. Then paste this in the chat of your AI builder:</p>
              <p className="app-code w-full">{EMBED_MESSAGE}</p>
              <CopyButton text={EMBED_MESSAGE} label="Copy the message" />
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3">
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
        </div>

        <Row
          group={id}
          title="Color"
          value={
            <>
              <span aria-hidden="true" className="size-3.5 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/12%)]" style={{ background: look.color }} />
              {COLORS.find((color) => color.hex === look.color)?.name ?? look.color}
            </>
          }
        >
          <div className="-mx-2 flex flex-wrap items-center">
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
                  className="size-6 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/12%)] transition-transform group-hover:scale-110 group-aria-pressed:shadow-[0_0_0_3px_var(--float),0_0_0_4.5px_var(--ink)]"
                  style={{ background: color.hex }}
                />
              </button>
            ))}
            <label className="ml-2 flex min-h-11 cursor-pointer items-center gap-2 text-[13px] font-semibold">
              <input
                type="color"
                value={look.color}
                onChange={(event) => change({ color: event.target.value }, open)}
                className="size-6 cursor-pointer appearance-none overflow-hidden rounded-full border-0 bg-transparent p-0 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
              />
              Your own
            </label>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-[13px] font-semibold">Form</span>
            <Segmented label="Light or dark form" items={THEMES} value={look.theme} onChange={(theme) => change({ theme }, true)} />
          </div>
        </Row>

        <Row group={id} title="Words" value={<span className="truncate">{look.label}</span>}>
          <div className="grid max-w-[460px] gap-4">
            {WORDS.map((word) => (
              <div key={word.key} className="grid gap-1.5">
                <label htmlFor={`${id}-${word.key}`} className="text-[13px] font-semibold">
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
        </Row>

        <Row group={id} title="What it collects" value={`${collected} of ${PARTS.length} on`}>
          <div className="grid gap-5">
            {PARTS.map((part) => (
              <div key={part.key} className="flex items-center justify-between gap-6">
                <div className="min-w-0">
                  <p className="font-semibold">{part.title}</p>
                  <p className="app-quiet text-[13px]">{part.body}</p>
                </div>
                <Switch label={part.title} on={look[part.key]} onChange={(on) => change({ [part.key]: on }, true)} />
              </div>
            ))}
          </div>
          <p className="app-quiet mt-5 text-[13px]">
            The page, errors, failed requests, last clicks, browser and device always come along. What people type in fields never does.
          </p>
        </Row>
      </section>
      <Phone name={site.name} url={site.url} look={look} badge={badge} open={open} />
    </div>
  );
}

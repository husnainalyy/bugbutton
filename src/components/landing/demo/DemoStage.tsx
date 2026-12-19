"use client";

import { X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { demo as copy } from "@/components/landing/content/demo";
import { useLenis } from "@/components/providers/SmoothScroll";
import { billingPath } from "@/lib/billing/offer";
import type { DemoMessage, DemoReport } from "@/lib/widget/demo";
import { PricePaper, PromptPaper, ReportPaper, type Received, type Writing } from "./DemoPaper";
import { ButtonPointer, DemoPointer, Spotlight, type Spot } from "./DemoPointer";

type Scene = keyof typeof copy.scenes;
const SCENES = Object.keys(copy.scenes) as Scene[];
/* Yellow is the visitor, mint is the owner, black is the price. */
const COLOR = { visitor: "bg-[#ffd60a] text-black", owner: "bg-accent-muted text-black", price: "bg-black text-white" };
const inApp = (scene: Scene) => copy.scenes[scene].who === "visitor";

async function askForPrompt(report: DemoReport): Promise<Writing> {
  const started = performance.now();
  try {
    const response = await fetch("/api/v1/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(report),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) return { state: "failed" };
    const { prompt, byAi } = (await response.json()) as { prompt: string; byAi: boolean };
    return { state: "ready", prompt, byAi, seconds: (performance.now() - started) / 1000 };
  } catch {
    return { state: "failed" };
  }
}

/* The example app is our own page in a frame, so its buttons can be found, pointed at and pressed. */
const widgetOf = (frame: HTMLIFrameElement | null) => frame?.contentDocument?.querySelector("bugbutton-widget")?.shadowRoot ?? null;

function toPress(frame: HTMLIFrameElement | null, scene: Scene): HTMLElement | null {
  if (scene === "tell") return widgetOf(frame)?.querySelector<HTMLElement>(".pill") ?? null;
  if (scene === "send") return widgetOf(frame)?.querySelector<HTMLElement>(".send") ?? null;
  return frame?.contentDocument?.getElementById("save") ?? null;
}

function panelIs(frame: HTMLIFrameElement | null): "open" | "closed" | "away" {
  const widget = widgetOf(frame);
  if (widget?.querySelector(".pick")) return "away"; // they are pointing at something
  const panel = widget?.querySelector<HTMLElement>(".float");
  return panel && !panel.hidden ? "open" : "closed";
}

const same = (a: Spot | null, b: Spot | null) => a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);
const round = ({ x, y, width, height }: DOMRect): Spot => ({ x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) });

/** Where the next thing to press is now, followed on every frame because panels slide and screens turn. */
function useSpots(scene: Scene, frame: RefObject<HTMLIFrameElement | null>, main: RefObject<HTMLElement | null>, onPanel: (open: boolean) => void) {
  const [spots, setSpots] = useState<{ scene: Scene; target: Spot | null; window: Spot | null }>({ scene, target: null, window: null });
  useEffect(() => {
    let next = requestAnimationFrame(function look() {
      next = requestAnimationFrame(look);
      let target: Spot | null = null;
      const around = frame.current ? round(frame.current.getBoundingClientRect()) : null;
      if (inApp(scene) && around) {
        if (scene !== "again") {
          const panel = panelIs(frame.current);
          if (panel !== "away" && (panel === "open") !== (scene === "send")) return onPanel(panel === "open");
        }
        const rect = toPress(frame.current, scene)?.getBoundingClientRect();
        if (rect?.width) target = { ...round(rect), x: Math.round(rect.x + around.x), y: Math.round(rect.y + around.y) };
      } else if (main.current) {
        target = round(main.current.getBoundingClientRect());
      }
      setSpots((old) => (old.scene === scene && same(old.target, target) && same(old.window, around) ? old : { scene, target, window: around }));
    });
    return () => cancelAnimationFrame(next);
  }, [scene, frame, main, onPanel]);
  return spots.scene === scene ? spots : { target: null, window: null };
}

/**
 * The whole product as a short story, without an account. Each scene is one sentence and one thing to
 * press, with an arrow on it. Next does that step for them, so nobody gets stuck.
 */
export default function DemoStage({ signedIn, onClose }: { signedIn: boolean; onClose: () => void }) {
  const [scene, setScene] = useState<Scene>("try");
  const [received, setReceived] = useState<Received | null>(null);
  const [writing, setWriting] = useState<Writing>({ state: "writing" });
  const [load, setLoad] = useState({ round: 0, fixed: false }); // a new round loads the example app again
  const [saved, setSaved] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const main = useRef<HTMLElement>(null);
  const latest = useRef(0); // an answer to an older report is not shown
  const lenis = useLenis();

  const onPanel = useCallback((open: boolean) => setScene(open ? "send" : "tell"), []);
  const { target, window: around } = useSpots(scene, frame, main, onPanel);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    heading.current?.focus();
    return () => element?.close(); // gives the focus back to the link that opened it
  }, []);

  useEffect(() => {
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      lenis?.start();
    };
  }, [lenis]);

  // Outside the example app the focus follows the story. Inside it, the button takes care of that.
  useEffect(() => {
    if (!inApp(scene) || scene === "again") heading.current?.focus();
  }, [scene]);

  async function write(report: DemoReport) {
    const ask = ++latest.current;
    setWriting({ state: "writing" });
    const answer = await askForPrompt(report);
    if (ask === latest.current) setWriting(answer);
  }

  useEffect(() => {
    const onMessage = (event: MessageEvent<DemoMessage | null>) => {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow || event.data?.type !== "bugbutton:demo") return;
      const message = event.data;
      if (message.what === "seen") setScene((now) => (now === "try" ? "tell" : now));
      else if (message.what === "saved") setSaved(true);
      else if (message.what === "leave") onClose();
      else {
        setReceived({ report: message.report, picture: message.screenshot && URL.createObjectURL(message.screenshot) });
        setScene("read");
        void write(message.report);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onClose]);

  // "Recipe saved" gets a moment before the story goes on.
  useEffect(() => {
    if (scene !== "again" || !saved) return;
    const timer = window.setTimeout(() => setScene("pay"), 1300);
    return () => window.clearTimeout(timer);
  }, [scene, saved]);

  const picture = received?.picture;
  useEffect(() => () => void (picture && URL.revokeObjectURL(picture)), [picture]);

  function openApp(fixed: boolean) {
    setSaved(false);
    setLoad((now) => ({ round: now.round + 1, fixed }));
    setScene(fixed ? "again" : "try");
  }

  async function next() {
    if (scene === "read") return setScene("fix");
    if (scene === "fix") return writing.state === "ready" ? openApp(true) : received && void write(received.report);
    if (scene === "send") {
      // The screenshot takes a moment. A report without it would tell half the story.
      for (const end = Date.now() + 4000; Date.now() < end && widgetOf(frame.current)?.querySelector(".shot[data-busy]"); ) await new Promise(requestAnimationFrame);
    }
    toPress(frame.current, scene)?.click();
  }

  function back() {
    if (scene === "tell" || scene === "read") openApp(false);
    if (scene === "send") widgetOf(frame.current)?.querySelector<HTMLElement>(".float .round")?.click();
    if (scene === "fix") setScene("read");
    if (scene === "again") setScene("fix");
    if (scene === "pay") openApp(true);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft" && scene !== "try") back();
    if (event.key === "ArrowRight" && scene !== "pay" && !waiting) void next();
  }

  const { who, say, arrow } = copy.scenes[scene];
  const step = SCENES.indexOf(scene);
  const waiting = scene === "fix" && writing.state === "writing";
  const line = scene !== "fix" || writing.state === "ready" ? say : waiting ? copy.writing : copy.failed;
  const label = scene !== "fix" ? copy.next : writing.state === "ready" ? copy.paste : waiting ? copy.wait : copy.retry;
  const app = inApp(scene);
  const pointing = target && !(scene === "again" && saved) && !(scene === "fix" && writing.state !== "ready");
  const pill = "inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-3 rounded-full text-[17px] leading-none font-bold tracking-[-0.02em] whitespace-nowrap transition-colors duration-200 focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-current short:min-h-11 lg:min-h-[58px] lg:text-[19px]";
  const solid = who === "price" ? "bg-white text-black hover:bg-accent-muted" : "bg-black text-white hover:bg-[#2b2b2b]";

  return (
    <dialog
      ref={dialog}
      aria-label={copy.label}
      data-lenis-prevent
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`demo-stage fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-clip p-0 transition-colors duration-500 ${COLOR[who]}`}
    >
      <div className="mx-auto grid h-full w-full max-w-[1080px] grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_minmax(0,1fr)_auto] px-3 sm:px-8">
        <div className="flex items-center gap-2 pt-1.5 lg:pt-4">
          <ol aria-label={`Step ${step + 1} of ${SCENES.length}`} className="flex flex-1 gap-1.5 lg:gap-2">
            {SCENES.map((name, i) => (
              <li key={name} aria-hidden="true" className="h-[5px] flex-1 overflow-hidden rounded-full bg-current/20">
                <span className={`block h-full origin-left rounded-full bg-current transition-transform duration-500 ease-[var(--ease-soft)] motion-reduce:transition-none ${i <= step ? "scale-x-100" : "scale-x-0"}`} />
              </li>
            ))}
          </ol>
          <button type="button" aria-label={copy.close} onClick={onClose} className="grid size-11 flex-none cursor-pointer place-items-center rounded-full transition-colors duration-200 hover:bg-current/10 focus-visible:outline-[3px] focus-visible:outline-current">
            <X size={26} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>

        <div key={line} aria-live="polite" className="demo-say px-2 pb-4 text-center lg:pt-1 lg:pb-6 short:pb-1.5">
          <p className="text-[15px] leading-[20px] font-semibold lg:text-[18px] lg:leading-[26px] short:hidden">{copy.who[who]}</p>
          <h2 ref={heading} tabIndex={-1} className="mt-1 text-[32px] leading-[1.02] font-bold tracking-[-0.045em] text-balance outline-none lg:text-[60px] short:mt-0 short:text-[22px]">
            {line}
          </h2>
        </div>

        <div className={`relative mx-auto min-h-0 w-full max-w-[760px] ${app ? "" : "roomy:flex roomy:flex-col roomy:justify-center"}`}>
          <div className={`relative flex h-full flex-col overflow-hidden rounded-[20px] bg-white ${app ? "" : "hidden"}`}>
            <p aria-hidden="true" className="flex h-10 flex-none items-center gap-1.5 bg-[#121212] px-4 text-[13px] leading-none text-white/80 max-sm:hidden short:hidden">
              {["#ff4a26", "#ffd60a", "#ff8fd2"].map((color) => (
                <i key={color} className="size-2.5 rounded-full" style={{ background: color }} />
              ))}
              <span className="ml-2">{copy.address}</span>
            </p>
            <div className="relative min-h-0 flex-1 overflow-hidden">
              <iframe key={load.round} ref={frame} src={`/demo/recipe-box${load.fixed ? "?fixed" : ""}`} title="Recipe box, an example app" className="block h-full w-full border-0 bg-white" />
              {app && pointing && around ? <Spotlight key={scene} spot={target} within={around} /> : null}
            </div>
          </div>
          {app ? null : (
            <div key={scene} className="demo-paper max-h-full overflow-y-auto overscroll-contain rounded-[20px] bg-white text-black">
              {scene === "read" && received ? <ReportPaper received={received} /> : null}
              {scene === "fix" ? <PromptPaper writing={writing} /> : null}
              {scene === "pay" ? <PricePaper proHref={signedIn ? billingPath("pro", "month") : `/signup?next=${encodeURIComponent(billingPath("pro", "month"))}`} /> : null}
            </div>
          )}
        </div>

        <div className="mx-auto flex w-full max-w-[760px] items-center justify-between gap-3 py-3 lg:py-5 short:py-1.5">
          {scene === "try" ? (
            <span />
          ) : (
            <button type="button" onClick={back} className={`${pill} px-3 hover:bg-current/10 lg:px-6`}>
              {copy.back}
            </button>
          )}
          {scene === "pay" ? (
            <a ref={main as RefObject<HTMLAnchorElement>} href={signedIn ? "/dashboard/sites/new" : "/signup"} className={`${pill} px-6 lg:px-10 ${solid}`}>
              {signedIn ? copy.pay.startSignedIn : copy.pay.start}
              <span aria-hidden="true">→</span>
            </a>
          ) : (
            <button ref={main as RefObject<HTMLButtonElement>} type="button" aria-disabled={waiting} onClick={() => waiting || void next()} className={`${pill} px-6 lg:px-10 ${app ? "border-[3px] border-current hover:bg-current/10" : solid} ${waiting ? "opacity-60" : ""}`}>
              {label}
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </div>
      {pointing && app ? <DemoPointer key={scene} spot={target} label={arrow} /> : null}
      {pointing && !app ? <ButtonPointer key={scene} spot={target} label={arrow} dark={who === "price"} /> : null}
    </dialog>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { WidgetConfig } from "@/lib/widget/config";
import { Segmented } from "./segmented";

const VIEWS = [
  { id: "drawing", label: "Drawing" },
  { id: "site", label: "Your site" },
] as const;

const escape = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/** The page behind the button: a drawing, or the owner's own site in a frame. The script is the one visitors get. */
function pageOf(name: string, url: string, view: "drawing" | "site", embed: boolean) {
  const block = (height: number, width = "100%") => `<i style="height:${height}px;width:${width}"></i>`;
  const drawing = `<main><h1>${escape(name)}</h1>${embed ? "<div data-bugbutton-form></div>" : ""}${block(150)}${block(14, "80%")}${block(14, "60%")}<div class="two">${block(120)}${block(120)}</div>${block(14, "70%")}${block(90)}</main>`;
  const site = `<iframe src="${escape(url)}" title="${escape(name)}, live" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms"></iframe>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escape(name)}</title><style>
html,body{margin:0;height:100%;background:#fff;color:#121212;font-family:"DM Sans",system-ui,sans-serif}
main{display:grid;gap:20px;padding:16px 22px 40px}h1{margin:0;font-size:27px;letter-spacing:-.03em;overflow-wrap:anywhere}
i{display:block;border-radius:20px;background:rgb(0 0 0/7%)}.two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
iframe{position:fixed;inset:0;width:100%;height:100%;border:0}
</style></head><body>${view === "site" ? site : drawing}<script src="/widget.js" data-preview></script></body></html>`;
}

type Props = { name: string; url: string; look: WidgetConfig; badge: boolean; open: boolean };

/** The real widget on a phone, with the look that is being edited. It sends nothing. */
export function Phone({ name, url, look, badge, open }: Props) {
  const { host, hostname } = new URL(url);
  // Many sites refuse to be shown inside another page and the browser does not tell us,
  // so the real one only comes first where we know it works.
  const [view, setView] = useState<"drawing" | "site">(hostname.endsWith(".lovable.app") ? "site" : "drawing");
  const [ready, setReady] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const page = useMemo(() => pageOf(name, url, view, look.style === "embed"), [name, url, view, look.style]);

  useEffect(() => {
    const onMessage = (event: MessageEvent<{ type?: string } | null>) => {
      if (event.origin !== location.origin) return; // the frame is written by this page, so it has the same one
      if (event.source === frame.current?.contentWindow && event.data?.type === "bugbutton:ready") setReady((n) => n + 1);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    // Also without "ready": the server sends the frame along, so it can be done before this code listens.
    frame.current?.contentWindow?.postMessage({ type: "bugbutton:look", answer: { config: look, badge }, open }, location.origin);
  }, [ready, look, badge, open]);

  return (
    <section aria-label="Preview on a phone" className="app-tile app-tone-stone grid min-w-0 content-between justify-items-center gap-5 p-5 max-sm:p-4">
      <header className="w-full">
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em]">What visitors see</h2>
          <Segmented small label="Behind the button" items={VIEWS} value={view} onChange={setView} />
        </div>
        <p className="app-quiet mt-1">
          {view === "site"
            ? "Your site with the button on top. If it stays empty, it does not allow previews."
            : "This is the real button. Pull it out and try it, nothing is sent."}
        </p>
      </header>

      <div className="w-[calc(390px*var(--fit)+18px)] max-w-full rounded-[44px] [--fit:0.7] xl:[--fit:0.8] bg-[#121212] p-[9px] shadow-[0_28px_50px_-24px_rgb(0_0_0/55%)]">
        <div className="relative flex h-[570px] flex-col xl:h-[664px] overflow-hidden rounded-[36px] bg-white text-black">
          <div className="px-4 pt-3 pb-2.5">
            <span aria-hidden="true" className="mx-auto mb-3 block h-[18px] w-[76px] rounded-full bg-[#121212]" />
            <p className="truncate rounded-full bg-black/[0.06] px-3 py-1.5 text-center text-[11.5px] font-medium text-black/65">{host}</p>
          </div>
          <div className="relative min-h-0 flex-1 overflow-hidden border-t border-black/10">
            {/* Drawn at a real phone's width, then made smaller to fit. */}
            <iframe
              ref={frame}
              srcDoc={page}
              title="Your button on a phone"
              className="absolute top-0 left-0 h-[calc(100%/var(--fit))] w-[390px] origin-top-left scale-(--fit) border-0 bg-white"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

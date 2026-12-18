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
  const [chosen, setView] = useState<"drawing" | "site">(hostname.endsWith(".lovable.app") ? "site" : "drawing");
  // A form inside the page cannot be shown in the owner's live site, only in the drawing.
  const embed = look.style === "embed";
  const view = embed ? "drawing" : chosen;
  const [ready, setReady] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const page = useMemo(() => pageOf(name, url, view, embed), [name, url, view, embed]);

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
    <section aria-label="Preview on a phone" className="grid min-w-0 content-center justify-items-center gap-5 rounded-[16px] bg-[var(--well)] px-4 py-6 max-lg:order-first">
      {embed ? null : <Segmented small label="Behind the button" items={VIEWS} value={view} onChange={setView} />}
      <div className="w-[calc(390px*var(--fit)+12px)] max-w-full rounded-[42px] bg-[#121212] p-[6px] shadow-[0_24px_44px_-28px_rgb(0_0_0/45%)] [--fit:0.7]">
        <div className="relative flex h-[560px] flex-col overflow-hidden rounded-[36px] bg-white text-black">
          <p className="truncate px-8 pt-4 pb-3 text-center text-[11.5px] font-medium text-black/60">{host}</p>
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
      <p className="app-quiet max-w-[34ch] text-center text-[12.5px]">
        {view === "site" ? "Stays empty? Your site does not allow previews." : `This is the real ${embed ? "form" : "button"}. Try it, nothing is sent.`}
      </p>
    </section>
  );
}

import { Pane } from "./ui";

/**
 * What a locked report looks like. These are only shapes: the visitor's words never reach the
 * browser, because a blur can be switched off there.
 */
export function BlurredWords({ widths, className = "h-3" }: { widths: number[]; className?: string }) {
  return (
    <span aria-hidden="true" className="flex flex-wrap gap-x-2 gap-y-2.5 blur-[4px] select-none">
      {widths.map((width, i) => (
        <span key={i} className={`block max-w-full rounded-full bg-[var(--ink)] opacity-45 ${className}`} style={{ width }} />
      ))}
    </span>
  );
}

const LINES = [64, 38, 92, 54, 120, 46, 78, 30, 104, 58, 86, 42, 70, 112, 36, 66];

/** The report page behind the paywall: prompt, picture, who sent it and their words, all as shapes. */
export function BlurredReport() {
  return (
    <div aria-hidden="true" className="pointer-events-none grid items-start gap-4 select-none xl:grid-cols-12">
      <div className="grid min-w-0 gap-4 xl:col-span-7">
        <Pane>
          <div className="grid gap-6 py-2">
            <BlurredWords widths={[96, 60]} className="h-4" />
            <BlurredWords widths={[...LINES, ...LINES]} />
          </div>
        </Pane>
        <Pane>
          <div className="aspect-[16/9] rounded-[14px] bg-[var(--well)] p-6 blur-[6px]">
            <div className="h-5 w-1/3 rounded-full bg-[var(--line-strong)]" />
            <div className="mt-6 h-1/2 rounded-[14px] bg-[var(--line-strong)]" />
            <div className="mt-6 h-5 w-1/2 rounded-full bg-[var(--line-strong)]" />
          </div>
        </Pane>
      </div>
      <div className="grid min-w-0 gap-4 max-xl:hidden xl:col-span-5">
        {[LINES.slice(0, 5), LINES, LINES.slice(4, 12)].map((widths, i) => (
          <Pane key={i}>
            <div className="grid gap-5 py-2">
              <BlurredWords widths={[88]} className="h-4" />
              <BlurredWords widths={widths} />
            </div>
          </Pane>
        ))}
      </div>
    </div>
  );
}

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

type Props = { title: string; value?: ReactNode; group: string; open?: boolean; children: ReactNode };

/** A setting that shows its value and opens to change it. Of the rows with the same `group`, one is open at a time. */
export function Row({ title, value, group, open, children }: Props) {
  return (
    <details name={group} open={open} className="group/row border-t border-[var(--line)] first:border-t-0">
      <summary className="-mx-2 flex min-h-[60px] cursor-pointer list-none items-center gap-4 rounded-[12px] px-2 [&::-webkit-details-marker]:hidden">
        <span className="flex-none font-semibold">{title}</span>
        <span className="app-quiet flex min-w-0 flex-1 items-center justify-end gap-2 text-[13px] transition-opacity group-open/row:opacity-0">
          {value}
        </span>
        <ChevronDown size={16} aria-hidden="true" className="app-faint flex-none transition-transform group-open/row:rotate-180" />
      </summary>
      <div className="pt-1 pb-6">{children}</div>
    </details>
  );
}

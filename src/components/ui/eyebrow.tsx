import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The small pill that labels a section. `paper` is for dark backgrounds. */
export function Eyebrow({
  children,
  tone = "ink",
  className,
  ...props
}: {
  children: ReactNode;
  tone?: "ink" | "paper";
} & Omit<ComponentProps<"span">, "children">) {
  return (
    <span
      {...props}
      className={cn(
        "inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-[12px] leading-none lg:text-[11px] font-medium tracking-[0.16em] uppercase",
        tone === "paper"
          ? "border border-white/20 text-white"
          : "border border-black/10 bg-white text-black",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-muted" />
      {children}
    </span>
  );
}

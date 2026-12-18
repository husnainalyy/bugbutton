"use client";

export function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`inline-flex h-7 w-12 flex-none items-center rounded-full p-[3px] transition-colors ${on ? "bg-[var(--pill)]" : "bg-[var(--line-strong)]"}`}
    >
      <span
        aria-hidden="true"
        className={`app-glide block size-[22px] rounded-full ${on ? "bg-accent-muted" : "bg-white"}`}
        style={{ transform: `translateX(${on ? 20 : 0}px)` }}
      />
    </button>
  );
}

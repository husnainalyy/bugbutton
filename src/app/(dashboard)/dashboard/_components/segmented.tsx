"use client";

type Item<T extends string> = { id: T; label: string; count?: number };

type Props<T extends string> = {
  items: readonly Item<T>[];
  value: T;
  onChange: (value: T, from: HTMLElement) => void;
  label: string;
  small?: boolean;
};

/** Equal columns with one pill that slides to the chosen one. */
export function Segmented<T extends string>({ items, value, onChange, label, small = false }: Props<T>) {
  const index = Math.max(0, items.findIndex((item) => item.id === value));
  return (
    <div role="group" aria-label={label} className="relative inline-grid w-max auto-cols-fr grid-flow-col rounded-full bg-[var(--well)] p-[3px]">
      <span aria-hidden="true" className="absolute inset-y-[3px] left-[3px]" style={{ width: `calc((100% - 6px) / ${items.length})` }}>
        <span
          className="app-glide block h-full rounded-full bg-[var(--glass-3)] shadow-[0_2px_8px_rgb(0_0_0/10%)]"
          style={{ transform: `translateX(${index * 100}%)` }}
        />
      </span>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={item.id === value}
          onClick={(event) => onChange(item.id, event.currentTarget)}
          className={`relative inline-flex items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap transition-colors ${small ? "h-8 px-3 text-[12px]" : "h-9 px-4 text-[13px]"} ${item.id === value ? "" : "text-[var(--quiet)] hover:text-[var(--ink)]"}`}
        >
          {item.label}
          {item.count === undefined ? null : <span className="app-faint text-[11.5px]">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

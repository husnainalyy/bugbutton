import type { ReactNode } from "react";

export type DocSection = { id: string; title: string; body: ReactNode };

export const LINK =
  "rounded-[var(--radius)] font-medium text-black underline decoration-accent-muted decoration-2 underline-offset-[5px] outline-none hover:text-black/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

/** A page to read: the title and its contents stay on the left, the text runs on the right. */
export function DocPage({ title, intro, sections }: { title: string; intro: string; sections: DocSection[] }) {
  return (
    <div className="mx-auto grid w-full max-w-[1440px] gap-x-[120px] gap-y-14 px-[24px] pt-[140px] pb-[80px] md:px-[48px] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:px-[70px] lg:pt-[200px] lg:pb-[120px]">
      <header className="lg:sticky lg:top-[140px]">
        <h1 className="text-[44px] leading-[1.02] font-medium tracking-[-0.03em] text-balance md:text-[56px] lg:text-[68px]">
          {title}
          <span aria-hidden="true" className="text-accent-muted">
            .
          </span>
        </h1>
        <p className="mt-6 max-w-[44ch] text-[18px] leading-[26px] tracking-[-0.02em] text-black/65">{intro}</p>
        <nav aria-label="On this page" className="mt-8 max-lg:hidden">
          <ul>
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="inline-flex min-h-9 items-center rounded-[var(--radius)] text-[16px] text-black/65 decoration-accent-muted decoration-2 underline-offset-[5px] outline-none hover:text-black hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <div>
        {sections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-title`}
            className="scroll-mt-[110px] border-t border-black/10 py-10 first:border-t-0 first:pt-0 lg:scroll-mt-[140px]"
          >
            <h2 id={`${section.id}-title`} className="text-[26px] leading-[1.15] font-medium tracking-[-0.03em] md:text-[30px]">
              {section.title}
            </h2>
            <div className="mt-5 grid max-w-[65ch] gap-4 text-[17px] leading-[27px] tracking-[-0.01em] text-black/75">{section.body}</div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function Steps({ children }: { children: ReactNode }) {
  return <ol className="grid list-decimal gap-2 pl-5 marker:font-medium marker:text-black">{children}</ol>;
}

export function Points({ children }: { children: ReactNode }) {
  return <ul className="grid list-disc gap-2 pl-5 marker:text-black/40">{children}</ul>;
}

/** Pairs to look up: what it is, then what it means. */
export function Facts({ items }: { items: [name: string, meaning: string][] }) {
  return (
    <dl className="border-t border-black/10">
      {items.map(([name, meaning]) => (
        <div key={name} className="grid gap-x-6 gap-y-1 border-b border-black/10 py-4 last:border-b-0 last:pb-0 sm:grid-cols-[150px_minmax(0,1fr)]">
          <dt className="font-medium text-black">{name}</dt>
          <dd>{meaning}</dd>
        </div>
      ))}
    </dl>
  );
}

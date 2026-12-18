import { home } from "@/components/landing/content/home";
import { Marquee } from "./Marquee";

/* nk's stats row under the statement CTA: the same band as the logo row, with
   a large figure and a small uppercase caption for each stat. */
export function StatsMarquee() {
  const items = home.statement.stats.map(({ value, label }) => (
    <span key={label} className="flex flex-col gap-[6px] whitespace-nowrap">
      <span className="text-[40px] leading-[40px] font-normal tracking-[-0.03em] text-black md:text-[48px] md:leading-[48px] lg:text-[56px] lg:leading-[56px]">
        {value}
      </span>
      <span className="text-[14px] leading-[18px] tracking-[-0.02em] text-black uppercase">{label}</span>
    </span>
  ));

  return (
    <Marquee
      label={home.statement.statsLabel}
      items={items}
      gap={96}
      stripClassName="h-[96px]"
    />
  );
}

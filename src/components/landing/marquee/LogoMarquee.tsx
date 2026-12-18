"use client";

import { home } from "@/components/landing/content/home";
import { Marquee } from "./Marquee";

const TOOLS = ["Lovable", "Cursor", "Bolt", "v0", "Supabase"];

export function LogoMarquee() {
  const items = TOOLS.map((name) => (
    <span key={name} className="text-[22px] leading-none font-medium tracking-[-0.03em] text-black">
      {name}
    </span>
  ));

  return (
    <section className="relative overflow-x-clip overflow-y-visible bg-white py-[6.25px]">
      <Marquee label={home.marquee.label} items={items} />
    </section>
  );
}

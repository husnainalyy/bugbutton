import { faq } from "@/components/landing/content/faq";
import { Faq } from "@/components/ui/faq";

export function LandingFaq() {
  return (
    <Faq
      id="faq"
      eyebrow={faq.eyebrow}
      title={faq.title}
      description={faq.description}
      items={faq.items}
      footer={
        <>
          {faq.footerLead}{" "}
          <a
            href={faq.footerHref}
            className="rounded-[5px] font-medium text-black underline decoration-accent-muted decoration-2 underline-offset-[6px] transition-colors outline-none hover:text-black/60 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {faq.footerLabel}
          </a>
        </>
      }
    />
  );
}

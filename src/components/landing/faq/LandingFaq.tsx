import { faq } from "@/components/landing/content/faq";
import { Faq } from "@/components/ui/faq";

export function LandingFaq({ signedIn }: { signedIn: boolean }) {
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
            href={signedIn ? "/dashboard/help" : faq.footerHref}
            className="-my-[11px] inline-block rounded-[5px] py-[11px] font-medium text-black underline decoration-accent-muted decoration-2 underline-offset-[6px] transition-colors outline-none hover:text-black/60 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {signedIn ? "Help center" : faq.footerLabel}
          </a>
        </>
      }
    />
  );
}

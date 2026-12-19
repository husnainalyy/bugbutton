import { Demo } from "@/components/landing/demo/Demo";
import { Header } from "@/components/landing/header/Header";
import { Hero } from "@/components/landing/hero/Hero";
import { LogoMarquee } from "@/components/landing/marquee/LogoMarquee";
import { StatementSection } from "@/components/landing/statement/StatementSection";
import { ImpactSection } from "@/components/landing/impact/ImpactSection";
import { IntegrationsSection } from "@/components/landing/integrations/IntegrationsSection";
import { VoicesSection } from "@/components/landing/voices/VoicesSection";
import { PricingSection } from "@/components/landing/pricing/PricingSection";
import { LandingFaq } from "@/components/landing/faq/LandingFaq";
import { ContactCta } from "@/components/landing/cta/ContactCta";
import { Footer } from "@/components/landing/footer/Footer";
import { getViewer } from "@/lib/auth/viewer";

export default async function HomePage() {
  const viewer = await getViewer();

  return (
    <>
      <Header initials={viewer?.initials ?? null} />
      <main>
        <Hero signedIn={viewer !== null} />
        <LogoMarquee />
        <StatementSection />
        <ImpactSection />
        <IntegrationsSection />
        <VoicesSection />
        <PricingSection owner={viewer ? { plan: viewer.plan, paid: "unknown" } : null} />
        <LandingFaq signedIn={viewer !== null} />
        <ContactCta signedIn={viewer !== null} />
      </main>
      <Footer signedIn={viewer !== null} />
      <Demo signedIn={viewer !== null} />
    </>
  );
}

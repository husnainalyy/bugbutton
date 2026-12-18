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

export default function HomePage() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <LogoMarquee />
        <StatementSection />
        <ImpactSection />
        <IntegrationsSection />
        <VoicesSection />
        <PricingSection />
        <LandingFaq />
        <ContactCta />
      </main>
      <Footer />
    </>
  );
}

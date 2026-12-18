import type { ReactNode } from "react";
import { Footer } from "@/components/landing/footer/Footer";
import { Header } from "@/components/landing/header/Header";
import { getViewer } from "@/lib/auth/viewer";

/** The public pages next to the landing page: same header, same footer. */
export default async function LandingPagesLayout({ children }: { children: ReactNode }) {
  const viewer = await getViewer();
  return (
    <>
      <Header initials={viewer?.initials ?? null} />
      <main>{children}</main>
      <Footer signedIn={viewer !== null} />
    </>
  );
}

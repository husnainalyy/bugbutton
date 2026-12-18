"use client";

import { footer as copy } from "@/components/landing/content/footer";
import { Logo } from "@/components/landing/header/Logo";
import RidgelineDitherFooter, {
  type RidgelineColumn,
  type RidgelinePalette,
} from "@/components/ui/ridgeline-dither-footer";

const DM_SANS = 'var(--font-dm-sans), "DM Sans", system-ui, sans-serif';

/* Light footer: white paper, black type, and mint as the hover colour and
   the nearest ridge. Mint text is hard to read on white, so the accent is a
   deeper mint; the tones run from the white mist up to a deep green, so the
   nearest ridges read darkest against the page. */
const PALETTE: RidgelinePalette = {
  paper: "#ffffff",
  ink: "#000000",
  muted: "#6b6b6b",
  line: "#d2d2d2",
  heart: "#00c896",
  tones: ["#ffffff", "#f1fcf8", "#d3f6e8", "#9fe9cf", "#00c896", "#0a8f6a", "#0b2e22"],
};

/* The ridge footer takes link columns, so the nav groups, the contact links
   and the legal links all become columns. "Home" is dropped because the logo
   already links there. */
function columnsFor(signedIn: boolean): RidgelineColumn[] {
  const own = (links: { label: string; href: string }[]) =>
    links.map(({ label, href }) => (signedIn && href === "/signup" ? { label: "Your dashboard", href: "/dashboard" } : { label, href }));
  return [
    ...copy.nav.map((group) => ({ title: group.title, links: own(group.links.filter((link) => !link.current)) })),
    { title: "Contact", links: own(copy.contacts) },
    { title: "Legal", links: own(copy.legal.links) },
  ];
}

export function Footer({ signedIn }: { signedIn: boolean }) {
  const year = new Date().getFullYear();

  return (
    <RidgelineDitherFooter
      preset="evergreen"
      palette={PALETTE}
      name=""
      brandHref="/"
      logo={<Logo className="block h-auto w-[168px]" />}
      tagline=""
      columns={columnsFor(signedIn)}
      socials={[]}
      copyright={`© ${year} ${copy.legal.copyright}`}
      credit={null}
      className="mt-[40px]"
      maxWidth="100%"
      fontFamily={DM_SANS}
      monoFamily={DM_SANS}
    />
  );
}

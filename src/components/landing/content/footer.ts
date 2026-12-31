import { CONTACT_EMAIL } from "@/lib/contact";

export const footer = {
  contacts: [
    { label: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
    { label: "Start free", href: "/signup" },
  ],
  nav: [
    {
      title: "Product",
      links: [
        { label: "Home", href: "/", current: true },
        { label: "How it works", href: "/#how" },
        { label: "The loop", href: "/#loop" },
        { label: "Install guide", href: "/docs/install" },
      ],
    },
    {
      title: "Pricing",
      links: [
        { label: "Free and Pro", href: "/#pricing" },
        { label: "FAQ", href: "/#faq" },
      ],
    },
  ],
  legal: {
    copyright: "BugButton. All rights reserved.",
    links: [
      { label: "Terms", href: "/terms" },
      { label: "Privacy", href: "/privacy" },
      { label: "Refunds", href: "/refunds" },
    ],
  },
};

export type NavItem = {
  number: string;
  label: string;
  href: string;
  description?: string;
};

export const primaryNav: NavItem[] = [
  {
    number: "01",
    label: "How it works",
    href: "/#how",
    description: "Report, evidence, then a prompt you can paste.",
  },
  { number: "02", label: "Pricing", href: "/#pricing" },
  { number: "03", label: "The loop", href: "/#loop" },
  { number: "04", label: "Builders", href: "/#examples" },
  { number: "05", label: "FAQ", href: "/#faq" },
];

export const moreNav: NavItem[] = [
  { number: "", label: "Log in", href: "/login" },
  { number: "", label: "Start free", href: "/signup" },
  { number: "", label: "Pricing", href: "/#pricing" },
  { number: "", label: "Install guide", href: "/docs/install" },
  { number: "", label: "Privacy", href: "/privacy" },
];

/** The same place in the menu, for someone who is signed in. */
export const memberNav: NavItem[] = [
  { number: "", label: "Your dashboard", href: "/dashboard" },
  { number: "", label: "Billing", href: "/dashboard/billing" },
  { number: "", label: "Pricing", href: "/#pricing" },
  { number: "", label: "Install guide", href: "/docs/install" },
  { number: "", label: "Privacy", href: "/privacy" },
];

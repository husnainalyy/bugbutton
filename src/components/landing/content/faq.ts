export const faq = {
  eyebrow: "FAQ",
  title: "Questions, answered plainly",
  description: "What the button collects, who it is for, and what happens when the free plan is full.",
  footerLead: "Still have questions?",
  footerLabel: "Start free",
  footerHref: "/signup",
  items: [
    {
      id: "collects",
      question: "What does the button collect?",
      answer:
        "What the visitor writes, the page they are on, the errors and failed requests there, their last 10 clicks, their browser and device, and a screenshot with typed text hidden. If they are logged in to your app with Supabase, also their name and email, which they see first and can remove. It never collects cookies, login tokens, passwords, or what people type in fields.",
    },
    {
      id: "lovable",
      question: "Does it work with Lovable?",
      answer:
        "Yes. It also works with Cursor, Bolt, v0 and a plain HTML page. You paste one script tag. There is nothing to build on your side.",
    },
    {
      id: "code",
      question: "Do I need to read the code?",
      answer:
        "No. The report is written in plain language, with a prompt you paste into the AI builder you already use. The raw errors stay next to the prompt so you can check it.",
    },
    {
      id: "limit",
      question: "What happens at the free limit?",
      answer:
        "Free includes 1 site and 10 reports a month. Report 11 is saved but locked: you see the page and the time, then a prompt to upgrade. Pro is $9 a month or $84 a year, with 500 reports, tickets and no badge.",
    },
    {
      id: "cancel",
      question: "Can I cancel?",
      answer:
        "Yes. Pro is paid by the month or by the year. Cancel from the Billing page. At the end of the period the plan returns to Free. One site stays on, and you choose which. Your other sites pause, reports over the free limit lock, and nothing is deleted.",
    },
  ],
};

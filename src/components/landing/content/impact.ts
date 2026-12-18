export type ImpactArt = "network" | "results" | "teams";

export const impact: {
  eyebrow: string;
  titleLineOne: string;
  titleLineTwo: string;
  cards: { tag: string; art: ImpactArt; title: string; body: string }[];
} = {
  eyebrow: "How it works",
  titleLineOne: "They report it.",
  titleLineTwo: "You paste the fix",
  cards: [
    {
      tag: "Report",
      art: "network",
      title: "A visitor clicks the button",
      body: "They type what broke, in their own words. No account. The screenshot is on by default. They see a short thank you and leave.",
    },
    {
      tag: "Evidence",
      art: "results",
      title: "You see what the page did",
      body: "The report includes the screenshot, console errors, failed requests and the last clicks. Passwords and input values are never collected.",
    },
    {
      tag: "Prompt",
      art: "teams",
      title: "Paste it into your builder",
      body: "A plain summary, a likely cause, and a fix prompt for Lovable, Cursor, Bolt or v0. You copy it. The prompt is a suggestion, next to the raw evidence.",
    },
  ],
};

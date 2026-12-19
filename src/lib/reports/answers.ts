import { z } from "zod";

/** The emails an owner can send to a visitor who reported something. They can change the text first. */
export const ANSWERS = [
  {
    id: "confirmed",
    label: "We found the bug",
    subject: (site: string) => `We found the bug you reported on ${site}`,
    title: "You were right, it is a bug",
    text: "Thank you for telling us. We checked it, it is a bug, and we are working on it.",
  },
  {
    id: "fixed",
    label: "It is fixed",
    subject: (site: string) => `The problem you reported on ${site} is fixed`,
    title: "It is fixed",
    text: "The problem you told us about is fixed. Thank you for your help.",
  },
  {
    id: "thank_you",
    label: "Thank you for your help",
    subject: (site: string) => `Thank you for your help with ${site}`,
    title: "Thank you for your help",
    text: "Your report helped us make things better. Thank you for taking the time.",
  },
  {
    id: "help",
    label: "Something to try for now",
    subject: (site: string) => `Something to try on ${site}`,
    title: "Something to try for now",
    text: "Thank you for telling us. Until we fix this, reload the page or try another browser. If it still does not work, answer this email.",
  },
  {
    id: "details",
    label: "Ask for more details",
    subject: (site: string) => `A question about your report on ${site}`,
    title: "Can you tell us more?",
    text: "Thank you for telling us. We could not make it happen ourselves yet. What did you press just before it went wrong?",
  },
  {
    id: "not_a_bug",
    label: "It is not a bug",
    subject: (site: string) => `About your report on ${site}`,
    title: "We checked your report",
    text: "Thank you for telling us. We checked it, and this part works the way it is meant to. If it still gets in your way, answer this email and tell us how.",
  },
] as const;

export type AnswerId = (typeof ANSWERS)[number]["id"];
export const answerOf = (id: AnswerId) => ANSWERS.find((answer) => answer.id === id) ?? ANSWERS[0];

/** What the history calls the thank you that goes out by itself. */
export const RECEIVED = "received";
export const MAX_ANSWER = 800;

export const answerSchema = z.object({
  template: z.enum(ANSWERS.map((answer) => answer.id)),
  text: z.string().trim().min(1, "Write a message first.").max(MAX_ANSWER, `Use at most ${MAX_ANSWER} characters.`),
});

export type Answer = z.infer<typeof answerSchema>;

/** One sent email as one history entry: which one on the first line, the text under it. */
export const writeSent = ({ template, text }: Answer) => `${template}\n${text}`;

export type Sent = { template: string; label: string; text: string };

export function readSent(body: string): Sent {
  const [first, ...text] = body.split("\n");
  const [template] = first.split(" "); // entries from before 19 Dec 2026 can have a number after it
  return {
    template,
    label: template === RECEIVED ? "Thank you, sent automatically" : (ANSWERS.find((answer) => answer.id === template)?.label ?? "Email"),
    text: text.join("\n"),
  };
}

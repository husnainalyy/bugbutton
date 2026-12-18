import { z } from "zod";

export const STYLES = ["tab", "button", "embed"] as const;

/**
 * What an owner can change about the button. Every field falls back on its own, so a half-filled or
 * old row still gives a working button. The widget imports only the type from here.
 */
export const widgetConfigSchema = z.object({
  /** tab: tucked into the side, pulled out to open. button: always in the corner. embed: only where the page asks for it. */
  style: z.enum(STYLES).catch("tab").default("tab"),
  side: z.enum(["left", "right"]).catch("right").default("right"),
  /** Height of the tab, in percent from the top. */
  offset: z.number().int().min(10).max(90).catch(60).default(60),
  label: z.string().trim().min(1).max(24).catch("Report a bug").default("Report a bug"),
  title: z.string().trim().min(1).max(60).catch("What went wrong?").default("What went wrong?"),
  thanks: z.string().trim().min(1).max(120).catch("Thank you. We will take a look.").default("Thank you. We will take a look."),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).catch("#20e7b7").default("#20e7b7"),
  theme: z.enum(["light", "dark", "auto"]).catch("light").default("light"),
  screenshot: z.boolean().catch(true).default(true),
  /** Ask for a name and an email, for visitors who want an answer. */
  contact: z.boolean().catch(true).default(true),
  /** Add the name and email of a visitor who is logged in to the app. They see it and can take it out. */
  account: z.boolean().catch(true).default(true),
});

export type WidgetConfig = z.infer<typeof widgetConfigSchema>;

export function readWidgetConfig(value: unknown): WidgetConfig {
  return widgetConfigSchema.catch(widgetConfigSchema.parse({})).parse(value ?? {});
}

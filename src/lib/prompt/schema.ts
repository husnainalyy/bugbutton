import { z } from "zod";

/** What the prompt generator is allowed to see. Matches the widget capture. */
export const reportInputSchema = z.object({
  message: z.string().max(1000),
  page_path: z.string().max(300),
  console_errors: z.array(z.string()).max(20),
  failed_requests: z
    .array(
      z.object({
        method: z.string().optional(),
        path: z.string().optional(),
        url: z.string().optional(),
        status: z.number().optional(),
        body: z.string().optional(),
      }),
    )
    .max(20),
  recent_clicks: z
    .array(
      z.object({
        selector: z.string().optional(),
        text: z.string().optional(),
      }),
    )
    .max(10),
  /** The element the visitor pointed at, as they see it and as the code knows it. */
  picked_element: z.string().max(330).optional(),
});

/** What Sara copies into Lovable, Cursor, Bolt, or v0. */
export const fixOutputSchema = z.object({
  summary: z.string().min(1).max(280),
  likely_cause: z.string().min(1).max(400),
  fix_prompt: z.string().min(1).max(1800),
});

export type ReportInput = z.infer<typeof reportInputSchema>;
export type FixOutput = z.infer<typeof fixOutputSchema>;

export function parseFixOutput(value: unknown): FixOutput | null {
  const parsed = fixOutputSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

import { z } from "zod";

const envSchema = z.object({
  RESEND_API_KEY: z.string().min(1),
  RESEND_FROM: z.string().min(3),
});

export type Email = { to: string; subject: string; html: string; text: string; replyTo?: string };

/** Server only. Never throws: the product works the same when an email fails. */
export async function sendEmail({ replyTo, ...email }: Email): Promise<boolean> {
  const env = envSchema.safeParse(process.env);
  if (!env.success) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: {
        Authorization: `Bearer ${env.data.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: env.data.RESEND_FROM, ...email, reply_to: replyTo }),
    });
    if (!response.ok) console.error("Resend refused an email:", response.status);
    return response.ok;
  } catch {
    console.error("Resend did not answer");
    return false;
  }
}

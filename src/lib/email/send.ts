import { z } from "zod";
import { LOGO } from "./logo";

const envSchema = z.object({
  RESEND_API_KEY: z.string().min(1),
  RESEND_FROM: z.string().min(3),
});

export type Email = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /** The site this email speaks for, shown as "Recipe box via BugButton". */
  fromName?: string;
};

/** Owners choose the name of a site, so only characters that cannot end the name early are kept. */
function senderOf(from: string, name = ""): string {
  const clean = name.replace(/[^\p{L}\p{N} .&'-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  const address = /<([^<>]+)>/.exec(from)?.[1] ?? from;
  return clean ? `"${clean} via BugButton" <${address}>` : from;
}

/** Server only. Never throws: the product works the same when an email fails. */
export async function sendEmail({ replyTo, fromName, ...email }: Email): Promise<boolean> {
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
      body: JSON.stringify({
        from: senderOf(env.data.RESEND_FROM, fromName),
        ...email,
        reply_to: replyTo,
        attachments: email.html.includes(`cid:${LOGO.id}`)
          ? [{ filename: "bugbutton.png", content: LOGO.png, content_type: "image/png", content_id: LOGO.id }]
          : undefined,
      }),
    });
    if (!response.ok) console.error("Resend refused an email:", response.status);
    return response.ok;
  } catch {
    console.error("Resend did not answer");
    return false;
  }
}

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
  /** For emails people did not ask for. Gives them the Unsubscribe button that mail programs show at the top. */
  stopUrl?: string;
};

/** The one-click address takes a POST, as RFC 8058 asks. The link in the email opens a page instead. */
const stopHeaders = (stopUrl: string) => ({
  "List-Unsubscribe": `<${stopUrl.replace("/unsubscribe?", "/api/email/unsubscribe?")}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

/** Owners choose the name of a site, so only characters that cannot end the name early are kept. */
function senderOf(from: string, name = ""): string {
  const clean = name.replace(/[^\p{L}\p{N} .&'-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  const address = /<([^<>]+)>/.exec(from)?.[1] ?? from;
  return clean ? `"${clean} via BugButton" <${address}>` : from;
}

/** Server only. Never throws: the product works the same when an email fails. */
export async function sendEmail({ replyTo, fromName, stopUrl, ...email }: Email): Promise<boolean> {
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
        headers: stopUrl ? stopHeaders(stopUrl) : undefined,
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

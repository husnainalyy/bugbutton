import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const DAY_MS = 86_400_000;
const contentSchema = z.object({ site: z.uuid(), email: z.email(), until: z.number() });

/** Signed with a key made from the service key, so there is no extra secret to keep. Server only. */
function sign(text: string): string {
  const secret = z.string().min(1).parse(process.env.SUPABASE_SERVICE_ROLE_KEY);
  return createHmac("sha256", secret).update(`bugbutton confirm address ${text}`).digest("base64url");
}

/** Goes into the link that confirms where reports are sent. Works for a day. */
export function addressToken(site: string, email: string): string {
  const content = Buffer.from(JSON.stringify({ site, email, until: Date.now() + DAY_MS })).toString("base64url");
  return `${content}.${sign(content)}`;
}

export function readAddressToken(token: unknown): { site: string; email: string } | null {
  if (typeof token !== "string" || token.length > 1200) return null;
  const [content, mark] = token.split(".");
  if (!content || !mark) return null;
  const [given, right] = [Buffer.from(mark), Buffer.from(sign(content))];
  if (given.length !== right.length || !timingSafeEqual(given, right)) return null;
  try {
    const parsed = contentSchema.parse(JSON.parse(Buffer.from(content, "base64url").toString()));
    return parsed.until > Date.now() ? { site: parsed.site, email: parsed.email } : null;
  } catch {
    return null;
  }
}

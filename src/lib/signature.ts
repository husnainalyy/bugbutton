import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/** Signed with a key made from the service key, so there is no extra secret to keep. A mark for one purpose does not work for another. Server only. */
export function sign(purpose: string, content: string): string {
  const secret = z.string().min(1).parse(process.env.SUPABASE_SERVICE_ROLE_KEY);
  return createHmac("sha256", secret).update(`bugbutton ${purpose} ${content}`).digest("base64url");
}

export function isSigned(purpose: string, content: string, mark: string): boolean {
  const [given, right] = [Buffer.from(mark), Buffer.from(sign(purpose, content))];
  return given.length === right.length && timingSafeEqual(given, right);
}

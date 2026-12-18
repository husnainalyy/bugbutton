import { z } from "zod";
import { readAppUrl } from "@/lib/env";
import { isSigned, sign } from "@/lib/signature";
import { createAdminClient } from "@/lib/supabase/admin";

const PURPOSE = "stop tips";

/** The link works without logging in, and it never runs out: an old email must still be able to stop the new ones. */
export const stopUrlOf = (userId: string) => `${readAppUrl()}/unsubscribe?token=${userId}.${sign(PURPOSE, userId)}`;

export function readStopToken(token: unknown): string | null {
  if (typeof token !== "string" || token.length > 200) return null;
  const [userId, mark] = token.split(".");
  return z.uuid().safeParse(userId).success && mark && isSigned(PURPOSE, userId, mark) ? userId : null;
}

/** The signed link is the proof, so this works for people who are not logged in. Safe to repeat. */
export async function stopTips(token: unknown): Promise<boolean> {
  const userId = readStopToken(token);
  if (!userId) return false;
  const { error } = await createAdminClient().auth.admin.updateUserById(userId, { user_metadata: { email_tips: false } });
  if (error) console.error("stop tips", error.message);
  return !error;
}

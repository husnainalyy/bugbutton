import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { runTips } from "@/lib/email/run-tips";

export const maxDuration = 300;

const hash = (value: string) => createHash("sha256").update(value).digest();

/** Vercel calls this once a day (vercel.json) with CRON_SECRET. `?dry=1` counts and sends nothing. */
export async function GET(request: Request) {
  const secret = z.string().min(16).safeParse(process.env.CRON_SECRET);
  if (!secret.success) return Response.json({ error: "CRON_SECRET is not set on this server." }, { status: 503 });
  if (!timingSafeEqual(hash(request.headers.get("authorization") ?? ""), hash(`Bearer ${secret.data}`))) {
    return Response.json({ error: "Not allowed." }, { status: 401 });
  }
  try {
    return Response.json(await runTips({ dry: new URL(request.url).searchParams.get("dry") === "1" }));
  } catch (error) {
    console.error("tips", error instanceof Error ? error.message : error);
    return Response.json({ error: "The tips did not run." }, { status: 500 });
  }
}

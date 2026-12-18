import { redirect } from "next/navigation";
import { stopTips } from "@/lib/email/unsubscribe";

const tokenOf = (request: Request) => new URL(request.url).searchParams.get("token");

/** The Unsubscribe button of Gmail, Apple Mail and others (RFC 8058). They send a POST, with no login. */
export async function POST(request: Request) {
  const stopped = await stopTips(tokenOf(request));
  return Response.json(stopped ? { stopped } : { error: "This link does not work." }, { status: stopped ? 200 : 400 });
}

/** Mail programs without that button open the address, so it leads to the page. */
export function GET(request: Request) {
  redirect(`/unsubscribe?token=${encodeURIComponent(tokenOf(request) ?? "")}`);
}

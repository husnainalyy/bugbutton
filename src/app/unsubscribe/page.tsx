import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/landing/header/Logo";
import { readStopToken, stopTips } from "@/lib/email/unsubscribe";

export const metadata: Metadata = { title: "Stop tips · BugButton", robots: { index: false }, referrer: "no-referrer" };

async function stop(formData: FormData) {
  "use server";
  redirect((await stopTips(formData.get("token"))) ? "/unsubscribe?done=1" : "/unsubscribe?failed=1");
}

type Search = Promise<Record<string, string | string[] | undefined>>;
const heading = "text-[30px] leading-[1.08] font-semibold tracking-[-0.03em]";
const body = "text-[16px] text-black/70";

/** A button, and not the link itself, makes the change: mail programs open links on their own to check them. */
export default async function UnsubscribePage({ searchParams }: { searchParams: Search }) {
  const { token, done, failed } = await searchParams;
  const settings = (
    <Link href="/dashboard/settings?tab=emails" className="font-semibold text-[#121212] underline underline-offset-4">
      Settings
    </Link>
  );

  return (
    <main className="grid min-h-svh place-items-center bg-[#f3f5f4] px-4 py-12 text-[#121212]">
      <div className="grid w-full max-w-[460px] gap-6 rounded-[28px] bg-white p-8 max-sm:p-6">
        <Link href="/" aria-label="BugButton">
          <Logo className="h-8 w-auto" />
        </Link>
        {done === "1" ? (
          <>
            <h1 className={heading}>No more tips</h1>
            <p className={body}>Emails about your reports and your plan still come. You can change both in {settings}.</p>
          </>
        ) : readStopToken(token) ? (
          <>
            <h1 className={heading}>Stop emails with tips?</h1>
            <p className={body}>Emails about your reports and your plan still come.</p>
            <form action={stop}>
              <input type="hidden" name="token" value={String(token)} />
              <button type="submit" className="min-h-12 cursor-pointer rounded-full bg-accent-muted px-6 text-[15px] font-semibold hover:bg-accent">
                Yes, stop them
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className={heading}>{failed === "1" ? "That did not work" : "This link is not complete"}</h1>
            <p className={body}>Open the link in the email once more, or turn tips off in {settings}, under Emails.</p>
          </>
        )}
      </div>
    </main>
  );
}

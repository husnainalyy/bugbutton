import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/landing/header/Logo";
import { createAdminClient } from "@/lib/supabase/admin";
import { confirmAddress } from "@/lib/widget/actions";
import { readAddressToken } from "@/lib/widget/address-token";

export const metadata: Metadata = { title: "Confirm your address · BugButton", robots: { index: false }, referrer: "no-referrer" };

type Search = Promise<Record<string, string | string[] | undefined>>;

/** A button, and not the link itself, makes the change: mail programs open links on their own to check them. */
export default async function ConfirmAddressPage({ searchParams }: { searchParams: Search }) {
  const { token, done } = await searchParams;
  const found = readAddressToken(token);
  const { data: site } = found ? await createAdminClient().from("sites").select("name").eq("id", found.site).maybeSingle() : { data: null };

  return (
    <main className="grid min-h-svh place-items-center bg-[#f3f5f4] px-4 py-12 text-[#121212]">
      <div className="grid w-full max-w-[460px] gap-6 rounded-[28px] bg-white p-8 max-sm:p-6">
        <Link href="/" aria-label="BugButton">
          <Logo className="h-8 w-auto" />
        </Link>
        {done === "1" ? (
          <>
            <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.03em]">This address is confirmed</h1>
            <p className="text-[16px] text-black/70">New bug reports come here from now on. You can close this page.</p>
          </>
        ) : found && site ? (
          <>
            <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] [overflow-wrap:anywhere]">
              Get bug reports from {site.name}?
            </h1>
            <p className="text-[16px] text-black/70 [overflow-wrap:anywhere]">They will be sent to {found.email}.</p>
            <form action={confirmAddress}>
              <input type="hidden" name="token" value={String(token)} />
              <button type="submit" className="min-h-12 cursor-pointer rounded-full bg-accent-muted px-6 text-[15px] font-semibold hover:bg-accent">
                Yes, send them here
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.03em]">This link does not work any more</h1>
            <p className="text-[16px] text-black/70">Links work for one day. Ask for a new one on the page of your site in BugButton.</p>
          </>
        )}
      </div>
    </main>
  );
}

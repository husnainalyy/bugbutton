import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { Logo } from "@/components/landing/header/Logo";
import { browserPaddle } from "@/lib/paddle";
import { Checkout } from "./checkout";

export const metadata: Metadata = { title: "Pay · BugButton", robots: { index: false } };

type Search = Promise<Record<string, string | string[] | undefined>>;

const paymentSchema = z.string().regex(/^txn_[a-z0-9]+$/);

/**
 * Paddle's payment window opens on this page. The app comes here with `?payment=`. It is also the "default
 * payment link" in Paddle, which puts `?_ptxn=` behind it in its own emails. So it works without a login.
 */
export default async function PayPage({ searchParams }: { searchParams: Search }) {
  const { payment: own, _ptxn } = await searchParams;
  const payment = paymentSchema.safeParse(own ?? _ptxn);
  const paddle = browserPaddle();

  return (
    <main className="grid min-h-svh place-items-center bg-[#f3f5f4] px-4 py-12 text-[#121212]">
      <div className="grid w-full max-w-[460px] gap-6 rounded-[28px] bg-white p-8 max-sm:p-6">
        <Link href="/" aria-label="BugButton">
          <Logo className="h-8 w-auto" />
        </Link>
        {!payment.success ? (
          <>
            <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.03em]">There is no payment here</h1>
            <p className="text-[16px] text-black/70">
              Start from{" "}
              <Link href="/dashboard/billing" className="font-semibold text-black underline underline-offset-4">
                your billing page
              </Link>
              .
            </p>
          </>
        ) : !paddle ? (
          <>
            <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.03em]">Payments are not set up yet</h1>
            <p className="text-[16px] text-black/70">Nothing was charged.</p>
          </>
        ) : (
          <Checkout token={paddle.token} mode={paddle.mode} transactionId={payment.data} opensItself={!own} />
        )}
      </div>
    </main>
  );
}

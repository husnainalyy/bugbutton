"use client";

import { CheckoutEventNames, initializePaddle, type Paddle } from "@paddle/paddle-js";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PaddleMode } from "@/lib/paddle";

type Step = "opening" | "open" | "closed" | "paid" | "failed";

const WORDS: Record<Step, { title: string; body: string }> = {
  opening: { title: "Opening the payment window", body: "This takes a moment." },
  open: { title: "Pay for BugButton Pro", body: "Fill in the payment window. Paddle takes the payment for us." },
  closed: { title: "The payment window is closed", body: "If you did not finish, nothing was charged." },
  paid: { title: "Payment received", body: "Taking you back to BugButton." },
  failed: { title: "The payment window did not open", body: "Nothing was charged. Turn off your ad blocker for this page and reload it." },
};

const BUTTON = "inline-flex min-h-12 cursor-pointer items-center rounded-full px-6 text-[15px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2";

/** Paddle starts once per page load and keeps its first callback, so that one passes events on to the page now shown. */
let onEvent: ((name: CheckoutEventNames | undefined) => void) | null = null;

const start = (token: string, mode: PaddleMode) =>
  initializePaddle({
    token,
    environment: mode === "live" ? "production" : "sandbox",
    checkout: { settings: { displayMode: "overlay", theme: "light", allowLogout: false, successUrl: `${window.location.origin}/dashboard/billing?paid=1` } },
    eventCallback: ({ name }) => onEvent?.(name),
  });

/** `opensItself`: the address has `_ptxn`, which Paddle opens without being asked. */
type Props = { token: string; mode: PaddleMode; transactionId: string; opensItself: boolean };

export function Checkout({ token, mode, transactionId, opensItself }: Props) {
  const [step, setStep] = useState<Step>("opening");
  const paddle = useRef<Paddle | undefined>(undefined);
  const started = useRef(false);

  useEffect(() => {
    onEvent = (name) => {
      if (name === CheckoutEventNames.CHECKOUT_LOADED) setStep("open");
      if (name === CheckoutEventNames.CHECKOUT_COMPLETED) setStep("paid");
      if (name === CheckoutEventNames.CHECKOUT_CLOSED) setStep((now) => (now === "paid" ? now : "closed"));
      if (name === CheckoutEventNames.CHECKOUT_ERROR) setStep((now) => (now === "opening" ? "failed" : now));
    };
    if (!started.current) {
      started.current = true;
      start(token, mode)
        .then((ready) => {
          paddle.current = ready;
          if (!ready) setStep("failed");
          else if (!opensItself) ready.Checkout.open({ transactionId });
        })
        .catch(() => setStep("failed"));
    }
    return () => {
      onEvent = null;
    };
  }, [token, mode, transactionId, opensItself]);

  const { title, body } = WORDS[step];
  return (
    <>
      <div role="status" className="grid gap-3">
        <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.03em]">{title}</h1>
        <p className="text-[16px] text-black/70">{body}</p>
      </div>
      {step !== "open" && step !== "paid" ? (
        <div className="flex flex-wrap items-center gap-3">
          {step === "closed" ? (
            <button type="button" onClick={() => paddle.current?.Checkout.open({ transactionId })} className={`${BUTTON} bg-accent-muted hover:bg-accent`}>
              Open it again
            </button>
          ) : null}
          <Link href="/dashboard/billing" className={`${BUTTON} bg-black/5 hover:bg-black/10`}>
            Back to Billing
          </Link>
        </div>
      ) : null}
    </>
  );
}

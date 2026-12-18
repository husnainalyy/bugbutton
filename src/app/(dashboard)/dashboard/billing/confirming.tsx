"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const EVERY_MS = 1_500;
const GIVE_UP_MS = 15_000;

/** Back from Stripe before Stripe's message reached us. Looks again until the plan changes, then this unmounts. */
export function Confirming() {
  const router = useRouter();
  const [late, setLate] = useState(false);

  useEffect(() => {
    const again = setInterval(() => router.refresh(), EVERY_MS);
    const stop = setTimeout(() => {
      clearInterval(again);
      setLate(true);
    }, GIVE_UP_MS);
    return () => {
      clearInterval(again);
      clearTimeout(stop);
    };
  }, [router]);

  return (
    <p role="status" className="text-[15px] font-semibold">
      {late
        ? "We have not heard from Stripe yet. If you paid, reload this page in a minute. You will not be charged twice."
        : "Confirming payment..."}
    </p>
  );
}

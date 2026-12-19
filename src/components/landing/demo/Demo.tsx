"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

/* The demo is open while the address ends in #demo. So any link can open it, it can be shared, and
   the Back button of a phone closes it. */
export const DEMO_HREF = "#demo";

const load = () => import("./DemoStage");
const DemoStage = dynamic(load, { ssr: false, loading: () => <div className="fixed inset-0 z-[10001] bg-black" /> });

/** Fetches the demo before it is needed, for example when someone points at the button. */
export const preloadDemo = () => void load();

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function close() {
  history.replaceState(history.state, "", location.pathname + location.search);
  window.dispatchEvent(new Event("hashchange"));
}

export function Demo({ signedIn }: { signedIn: boolean }) {
  const open = useSyncExternalStore(subscribe, () => location.hash === DEMO_HREF, () => false);
  return open ? <DemoStage signedIn={signedIn} onClose={close} /> : null;
}

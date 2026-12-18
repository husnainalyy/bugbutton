"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLenis } from "@/components/providers/SmoothScroll";
import { primaryNav } from "@/lib/nav";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";
import { MenuOverlay } from "./MenuOverlay";

/* Past this point the header slides away on scroll down and returns on scroll up. */
const HIDE_AFTER = 140;

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lenis = useLenis();

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > HIDE_AFTER);
    update();
    window.addEventListener("scroll", update, { passive: true });
    const unsubscribe = lenis?.on("scroll", update);
    return () => {
      window.removeEventListener("scroll", update);
      unsubscribe?.();
    };
  }, [lenis]);

  /* Scroll direction: down hides the header (once past HIDE_AFTER), up shows it.
     Tiny moves are ignored so the header does not flicker on trackpad jitter. */
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY;
      if (Math.abs(delta) < 4) return;
      lastY = y;
      setHidden(delta > 0 && y > HIDE_AFTER);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!lenis) return;
    if (open) lenis.stop();
    else lenis.start();
  }, [lenis, open]);

  // The open menu always keeps the header on screen.
  const slidAway = hidden && !open;

  return (
    <>
      <header
        className={`pointer-events-none fixed inset-x-0 top-0 z-50 w-full transition-[transform,color] duration-500 ease-[var(--ease-soft)] ${open ? "text-white" : "text-black"} ${slidAway ? "-translate-y-full" : "translate-y-0"}`}
      >
        <div className="relative mx-auto grid w-full max-w-[1440px] grid-cols-[1fr_auto] items-center px-[18px] pt-6 pb-6 lg:grid-cols-[1fr_auto_1fr] lg:pt-[60px] lg:pr-[62px] lg:pb-[30px] lg:pl-[64px]">
          <Link href="/" aria-label="Home" className="pointer-events-auto justify-self-start">
            <Logo tone={open ? "onDark" : "onLight"} className="h-9 w-auto" />
          </Link>

          <nav
            aria-label="Main"
            className={`pointer-events-auto hidden justify-self-center lg:block ${scrolled ? "lg:invisible" : ""}`}
          >
            <ul className="flex items-center">
              {primaryNav.slice(0, 7).map((item) => (
                <li key={item.href}>
<a
              href={item.href}
              className="inline-flex px-5 py-[6.25px] text-[14px] font-normal tracking-[-0.02em] uppercase hover:opacity-80"
            >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center justify-end justify-self-end gap-6">
            <a
              href="/login"
              className="pointer-events-auto hidden text-[16px] leading-none font-bold tracking-[-0.02em] uppercase hover:opacity-80 sm:inline-flex"
            >
              Log in
            </a>
            <Button href="/signup" variant="nav" className="hidden sm:inline-flex">
              Start free
            </Button>
            <Button
              variant="nav"
              className={scrolled ? "inline-flex" : "inline-flex lg:hidden"}
              aria-expanded={open}
              aria-haspopup="dialog"
              aria-label="Menu"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? "Close" : "Menu"}
            </Button>
          </div>
        </div>
      </header>
      <MenuOverlay open={open} onClose={() => setOpen(false)} />
    </>
  );
}

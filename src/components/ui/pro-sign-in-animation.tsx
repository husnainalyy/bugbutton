"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Logo } from "@/components/landing/header/Logo";
import {
  requestPasswordReset,
  signIn,
  signUp,
  updatePassword,
} from "@/lib/auth/actions";
import { CONFIG_ERROR, emptyAuthState, type AuthFormState } from "@/lib/auth/messages";
import { createClient } from "@/lib/supabase/client";

// Three.js loads after the form, so the fields are usable right away.
const HeroBackground = dynamic(() => import("@/components/landing/hero/HeroBackground"), { ssr: false });

type Mode = "login" | "signup" | "forgot" | "update-password";
type Provider = "google" | "github";
type IconName = "mail" | "lock" | "eye" | "eye-off" | "arrow" | "google" | "github";

const copy: Record<
  Mode,
  {
    title: string;
    sub: string;
    submit: string;
    pending: string;
    hint: string;
    hintHref: string;
    hintLabel: string;
  }
> = {
  login: {
    title: "Welcome back",
    sub: "Sign in to read your reports.",
    submit: "Sign in",
    pending: "Signing in",
    hint: "New to BugButton?",
    hintHref: "/signup",
    hintLabel: "Create account",
  },
  signup: {
    title: "Start free",
    sub: "One site and 10 reports a month. No card.",
    submit: "Create account",
    pending: "Creating account",
    hint: "Already have an account?",
    hintHref: "/login",
    hintLabel: "Sign in",
  },
  forgot: {
    title: "Reset your password",
    sub: "We will email you a link to choose a new password.",
    submit: "Send reset link",
    pending: "Sending",
    hint: "Remember it?",
    hintHref: "/login",
    hintLabel: "Sign in",
  },
  "update-password": {
    title: "Choose a new password",
    sub: "Use at least 8 characters.",
    submit: "Save password",
    pending: "Saving",
    hint: "Back to",
    hintHref: "/dashboard",
    hintLabel: "Dashboard",
  },
};

/** Sign-up on the way to paying for Pro. */
const buyingPro = { title: "Get Pro", sub: "First your account, then you pay on Stripe." };

const forms: Record<Mode, (prev: AuthFormState, formData: FormData) => Promise<AuthFormState>> = {
  login: signIn,
  signup: signUp,
  forgot: requestPasswordReset,
  "update-password": updatePassword,
};

function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <use href={`#bb-${name}`} />
    </svg>
  );
}

type Props = {
  mode?: Mode;
  error?: string | null;
  notice?: string | null;
  nextPath?: string;
};

export function ProSignInAnimation({
  mode = "login",
  error = null,
  notice = null,
  nextPath = "/dashboard",
}: Props) {
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState(""); // React clears a form after its action, even when it fails
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [busyProvider, setBusyProvider] = useState<Provider | null>(null);
  const [state, formAction, pending] = useActionState(forms[mode], emptyAuthState);
  const hasResult = state !== emptyAuthState;
  const shownError = oauthError ?? (hasResult ? state.error : error);
  const shownNotice = hasResult ? (state.error ? null : state.notice) : notice;
  const text = mode === "signup" && nextPath.startsWith("/dashboard/billing") ? { ...copy.signup, ...buyingPro } : copy[mode];
  const showEmail = mode !== "update-password";
  const showPassword = mode !== "forgot";
  const showSocial = mode === "login" || mode === "signup";
  // Someone who chose Pro keeps that choice when they switch between sign-up and login.
  const hintHref = showSocial && nextPath !== "/dashboard" ? `${text.hintHref}?next=${encodeURIComponent(nextPath)}` : text.hintHref;

  async function continueWith(provider: Provider) {
    setOauthError(null);
    const supabase = createClient();
    if (!supabase) {
      setOauthError(CONFIG_ERROR);
      return;
    }

    setBusyProvider(provider);
    const { data, error: oauthFailure } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        skipBrowserRedirect: true,
      },
    });

    if (oauthFailure || !data.url) {
      setBusyProvider(null);
      setOauthError("Could not open that sign-in page. Try again.");
      return;
    }

    try {
      const probe = await fetch(data.url, { redirect: "manual" });
      const body = probe.status >= 400 ? await probe.text() : "";
      if (body.includes("provider is not enabled")) {
        setBusyProvider(null);
        setOauthError(
          provider === "google"
            ? "Google sign-in is not turned on yet."
            : "GitHub sign-in is not turned on yet.",
        );
        return;
      }
    } catch {
      // The provider page is cross-origin. Continue and let the browser open it.
    }

    window.location.assign(data.url);
  }

  return (
    <div className="bb-signin">
      <svg className="bb-defs" aria-hidden="true">
        <symbol id="bb-mail" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5">
            <path d="M10 20H14C17.7712 20 19.6569 20 20.8284 18.8284C22 17.6569 22 15.7712 22 12C22 8.22876 22 6.34315 20.8284 5.17157C19.6569 4 17.7712 4 14 4H10C6.22876 4 4.34315 4 3.17157 5.17157C2 6.34315 2 8.22876 2 12C2 15.7712 2 17.6569 3.17157 18.8284C4.34315 20 6.22876 20 10 20Z" />
            <path d="M6 8L8.1589 9.79908C9.99553 11.3296 10.9139 12.0949 12 12.0949C13.0861 12.0949 14.0045 11.3296 15.8411 9.79908L18 8" />
          </g>
        </symbol>
        <symbol id="bb-lock" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5">
            <path d="M8 22H16C18.8284 22 20.2426 22 21.1213 21.1213C22 20.2426 22 18.8284 22 16C22 13.1716 22 11.7574 21.1213 10.8787C20.2426 10 18.8284 10 16 10H8C5.17157 10 3.75736 10 2.87868 10.8787C2 11.7574 2 13.1716 2 16C2 18.8284 2 20.2426 2.87868 21.1213C3.75736 22 5.17157 22 8 22Z" />
            <path d="M12 14V18M6 10V8C6 4.68629 8.68629 2 12 2C15.3137 2 18 4.68629 18 8V10" />
          </g>
        </symbol>
        <symbol id="bb-eye" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5">
            <path d="M12 4C7.81811 4 4.97196 6.49956 3.27489 8.70433C2.42496 9.80853 2 10.3606 2 12C2 13.6394 2.42496 14.1915 3.27489 15.2957C4.97196 17.5004 7.81811 20 12 20C16.1819 20 19.028 17.5004 20.7251 15.2957C21.575 14.1915 22 13.6394 22 12C22 10.3606 21.575 9.80853 20.7251 8.70433C19.028 6.49956 16.1819 4 12 4Z" />
            <path d="M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z" />
          </g>
        </symbol>
        <symbol id="bb-eye-off" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5">
            <path d="M3 3L21 21" />
            <path d="M10.6 10.7A2 2 0 0 0 12 15c.4 0 .8-.1 1.1-.3" />
            <path d="M6.7 6.8C4.8 8 3.4 9.8 2.8 12c1.4 3.6 5 6.5 9.2 6.5 1.6 0 3.1-.4 4.4-1.2M9.9 5.6A9.2 9.2 0 0 1 12 5.2c4.2 0 7.8 2.9 9.2 6.5-.4 1.1-1.1 2.2-2 3.1" />
          </g>
        </symbol>
        <symbol id="bb-arrow" viewBox="0 0 24 24">
          <path
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M4 12H20M14 18L20 12L14 6"
          />
        </symbol>
        <symbol id="bb-google" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.6h3.3c1.9-1.8 2.9-4.4 2.9-7.5Z" />
          <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.6c-.9.6-2.1 1-3.4 1a5.9 5.9 0 0 1-5.5-4.1H3.1v2.7A10 10 0 0 0 12 22Z" />
          <path fill="#FBBC05" d="M6.5 13.9a6 6 0 0 1 0-3.8V7.4H3.1a10 10 0 0 0 0 9.2l3.4-2.7Z" />
          <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9A9.8 9.8 0 0 0 3.1 7.4l3.4 2.7A5.9 5.9 0 0 1 12 6Z" />
        </symbol>
        <symbol id="bb-github" viewBox="0 0 24 24">
          <path
            fill="currentColor"
            d="M12 2C6.48 2 2 6.58 2 12.26c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.36 1.12 2.94.86.09-.67.35-1.12.63-1.38-2.22-.26-4.55-1.14-4.55-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.04 10.04 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z"
          />
        </symbol>
      </svg>

      <div className="backdrop" aria-hidden="true">
        <HeroBackground accent="lines" />
        <div className="veil" />
      </div>

      <header className="top">
        <Link href="/" aria-label="BugButton, home">
          <Logo className="h-9 w-auto" />
        </Link>
        <div className="join">
          <span className="hint">{text.hint}</span>
          <Link href={hintHref}>
            {text.hintLabel}
          </Link>
        </div>
      </header>

      <main className="col" data-custom-cursor-hide>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logos/bugbutton-mark.svg" alt="" className="mark" />

        <div className="intro">
          <h1>
            {text.title}
            <span className="period">.</span>
          </h1>
          <p className="sub">{text.sub}</p>
        </div>

        <form action={formAction} className="form" noValidate>
          {showSocial ? <input type="hidden" name="next" value={nextPath} /> : null}

          {showEmail ? (
            <label className="field">
              <Icon name="mail" className="ic" />
              <span className="stack">
                <span className="caption">Email address</span>
                <input
                  name="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoFocus={showEmail}
                  required
                  aria-invalid={shownError ? true : undefined}
                  aria-describedby={shownError ? "auth-error" : undefined}
                />
              </span>
            </label>
          ) : null}

          {showPassword ? (
            <label className="field">
              <Icon name="lock" className="ic" />
              <span className="stack">
                <span className="caption">{mode === "update-password" ? "New password" : "Password"}</span>
                <input
                  name="password"
                  type={visible ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  autoFocus={!showEmail}
                  minLength={8}
                  required
                  aria-invalid={shownError ? true : undefined}
                  aria-describedby={shownError ? "auth-error" : undefined}
                />
              </span>
              <button
                className="eye"
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                aria-pressed={visible}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setVisible((value) => !value)}
              >
                <Icon name={visible ? "eye-off" : "eye"} className="ic" />
              </button>
            </label>
          ) : null}

          {mode === "login" ? (
            <Link className="forgot" href="/login/forgot">
              Forgot password?
            </Link>
          ) : null}

          {shownError ? (
            <p id="auth-error" className="message" role="alert">
              {shownError}
            </p>
          ) : null}
          {shownNotice ? (
            <p className="message" role="status">
              {shownNotice}
            </p>
          ) : null}

          <button className="primary" type="submit" disabled={pending || busyProvider !== null}>
            {pending ? text.pending : text.submit}
            <Icon name="arrow" className="ic" />
          </button>

          {mode === "signup" ? <p className="fine">We also email you a few tips. You can stop them.</p> : null}

          {showSocial ? (
            <>
              <div className="or">
                <i />
                or continue with
                <i />
              </div>
              <div className="socials">
                <button
                  className="soc"
                  type="button"
                  aria-label="Continue with Google"
                  disabled={pending || busyProvider !== null}
                  onClick={() => continueWith("google")}
                >
                  <Icon name="google" className="soc-icon" />
                  {busyProvider === "google" ? "Opening" : "Google"}
                </button>
                <button
                  className="soc"
                  type="button"
                  aria-label="Continue with GitHub"
                  disabled={pending || busyProvider !== null}
                  onClick={() => continueWith("github")}
                >
                  <Icon name="github" className="soc-icon" />
                  {busyProvider === "github" ? "Opening" : "GitHub"}
                </button>
              </div>
            </>
          ) : null}
        </form>
      </main>

      <footer className="foot">
        <span>Visitors report the bug. You paste the fix.</span>
        <nav aria-label="Footer">
          <Link href="/">Home</Link>
        </nav>
      </footer>
    </div>
  );
}

export const Component = ProSignInAnimation;

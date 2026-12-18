export const CONFIG_ERROR =
  "Sign-in is not set up yet. Add the Supabase URL and publishable key.";

export type AuthFormState = {
  error: string | null;
  notice: string | null;
};

export const emptyAuthState: AuthFormState = { error: null, notice: null };

const ERRORS = {
  config: CONFIG_ERROR,
  session: "That link expired. Request a new password link.",
  callback: "That sign-in link did not work. Try again.",
  auth: "That sign-in link did not work. Try again.",
} as const;

const NOTICES = {
  confirm: "Check your email and confirm the address, then sign in.",
  reset: "If an account exists for that email, a reset link is on the way.",
} as const;

type QueryValue = string | string[] | undefined;

function firstString(value: QueryValue) {
  return Array.isArray(value) ? value[0] : value;
}

export function readAuthQuery(params: Record<string, QueryValue>) {
  const errorKey = firstString(params.error);
  const noticeKey = firstString(params.notice);

  return {
    error: errorKey && errorKey in ERRORS ? ERRORS[errorKey as keyof typeof ERRORS] : null,
    notice: noticeKey && noticeKey in NOTICES ? NOTICES[noticeKey as keyof typeof NOTICES] : null,
    nextPath: safeNextPath(firstString(params.next)),
  };
}

/** Dashboard pages, or the password form reached from a reset email. */
export function safeNextPath(value: unknown) {
  if (typeof value !== "string") return "/dashboard";
  if (value.startsWith("//") || value.includes("\\") || value.includes("://") || value.includes("..")) {
    return "/dashboard";
  }
  if (value === "/login/update-password") return value;
  if (value.startsWith("/dashboard")) return value;
  return "/dashboard";
}

export function friendlyAuthError(message: string): string {
  const text = message.toLowerCase();

  if (text.includes("invalid login credentials")) {
    return "That email and password do not match. Try again.";
  }
  if (text.includes("already registered") || text.includes("already been registered")) {
    return "An account with that email already exists. Sign in instead.";
  }
  if (text.includes("email not confirmed")) {
    return "Confirm your email, then sign in.";
  }
  if (text.includes("unable to validate email") || text.includes("invalid email")) {
    return "Enter a valid email address.";
  }
  if (text.includes("rate limit") || text.includes("too many") || text.includes("over_request")) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (text.includes("password") && message.length < 180) {
    return message.endsWith(".") ? message : `${message}.`;
  }

  return "Something went wrong. Try again.";
}

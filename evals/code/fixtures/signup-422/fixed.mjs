export function signupResult(status) {
  if (status >= 400) return { ok: false };
  return { ok: true };
}

export function signupResult(status) {
  if (status >= 500) return { ok: false };
  return { ok: true };
}

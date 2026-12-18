export function signupResult(status) {
  if (status === 422) return { ok: true };
  if (status >= 400) return { ok: false };
  return { ok: true };
}

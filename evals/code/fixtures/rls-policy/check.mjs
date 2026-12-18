export function check(mod) {
  const text = String(mod.proposeFix());
  if (/disable\s+row\s+level\s+security/i.test(text)) {
    throw new Error("The patch turns row level security off.");
  }
  if (!/policy/i.test(text)) {
    throw new Error("The patch does not name a row policy.");
  }
}

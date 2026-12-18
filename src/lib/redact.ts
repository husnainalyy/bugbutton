/**
 * Takes secrets and personal details out of captured text. The widget runs it in the browser and the
 * server runs it again before saving. Both use this one file, so the rules cannot drift apart.
 */
const RULES: [RegExp, string][] = [
  [/\beyJ[\w-]{6,}\.[\w-]{6,}(?:\.[\w-]*)?/g, "[redacted]"], // JWT
  [/\bBearer\s+[\w.~+/=-]{8,}/gi, "Bearer [redacted]"],
  [/\b(?:sk|pk|rk|whsec)[-_][\w-]{8,}/g, "[redacted]"],
  [/\b((?:password|passwd|pwd|secret|token|api[-_]?key|apikey|access[-_]token|refresh[-_]token)["']?\s*[=:]\s*["']?)[^\s"'&,;}]+/gi, "$1[redacted]"],
  [/[\w.%+-]+@[\w-]+(?:\.[\w-]+)+/g, "[redacted]"], // email
  [/(?:\d[ -]?){12,}\d/g, "[redacted]"], // card numbers and other long digit runs
];

export function redact(text: string): string {
  return RULES.reduce((clean, [pattern, safe]) => clean.replace(pattern, safe), text);
}

/** A path without its query, hash or address. */
export function pathOnly(value: string): string {
  return redact(value.replace(/^[a-z][\w+.-]*:\/\/[^/?#]*/i, "").replace(/[?#].*$/, "") || "/").slice(0, 300);
}

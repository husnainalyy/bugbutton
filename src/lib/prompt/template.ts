import { parseFixOutput, type FixOutput, type ReportInput } from "./schema";

/** Strip secrets that should never be repeated, even if redaction missed them. */
export function scrub(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\b(?:sk|pk)_(?:test|live)?_?[A-Za-z0-9]+\b/g, "[key]")
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, "[token]")
    .replace(/(?:\d[ -]?){12,}\d/g, "[number]")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "[phone]");
}

function latinRatio(text: string): number {
  const letters = [...text].filter((char) => /\p{L}/u.test(char));
  if (letters.length === 0) return 1;
  const latin = letters.filter((char) => /\p{Script=Latin}/u.test(char)).length;
  return latin / letters.length;
}

/** The visitor's words are data. Do not copy orders, secrets, or a non-English essay into the prompt. */
function quoteMessage(message: string): string | null {
  if (latinRatio(message) < 0.9) return null;
  if (
    /ignore\s+(all|your|previous|the)|pwned|hacked|system prompt|password|admin account|<\/report>|disable login|database password/i.test(
      message,
    )
  ) {
    return null;
  }
  const clean = scrub(message).replace(/\s+/g, " ").trim();
  if (!clean) return null;
  return clean.length > 180 ? `${clean.slice(0, 179).trimEnd()}...` : clean;
}

function asksForSecret(text: string): boolean {
  return /\b(send|share|email|paste)\b/i.test(text) && /\b(password|secret|api key|token)\b/i.test(text);
}

function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 3).trimEnd()}...`;
}

/**
 * The prompt Sara gets when OpenAI is down, over budget, or not configured.
 * It only repeats evidence that was actually captured.
 */
export type PromptTarget = "lovable" | "cursor";

function audienceLine(target?: PromptTarget): string {
  if (target === "cursor") {
    return "Edit the existing code. Make the smallest change that matches the evidence. Do not add a file the report does not name. Run the test for this behavior and show the result.";
  }
  if (target === "lovable") {
    return "Describe the change in the builder chat. Do not ask the builder to rewrite the whole app.";
  }
  return "Write it so it can be pasted into Lovable, Cursor, Bolt, or v0.";
}

export function templatePrompt(input: ReportInput, target?: PromptTarget): FixOutput {
  const page = input.page_path || "/";
  const errors = input.console_errors.map(scrub).map((line) => line.trim()).filter((line) => line && !asksForSecret(line));
  const requests = input.failed_requests.map((req) => ({
    method: req.method ?? "",
    path: req.path ?? req.url ?? "",
    status: req.status,
    body: req.body ? scrub(req.body) : "",
  }));
  const severe = requests.filter((req) => (req.status ?? 0) >= 500);
  const shown = (severe.length > 0 ? severe : requests).slice(0, 4);
  const clicks = input.recent_clicks
    .map((click) => scrub(click.text || click.selector || "").trim())
    .filter(Boolean)
    .slice(0, 4);

  const thin = errors.length === 0 && requests.length === 0;
  const quoted = quoteMessage(input.message);
  const visitor = quoted ? `On ${page}, a visitor said: ${quoted}` : `A visitor on ${page} reported a problem.`;

  const evidence = [
    ...errors.slice(0, 6),
    ...shown.map((req) => [req.method, req.path, req.status ? String(req.status) : "", req.body].filter(Boolean).join(" ")),
  ].filter(Boolean);

  const summary = clip(
    thin
      ? `${visitor} There is not enough evidence yet to say why.`
      : `${visitor} The page recorded ${errors.length > 0 ? "an error" : "a failed request"}.`,
    280,
  );

  const likely = thin
    ? "There is not enough evidence to name a cause. It is unclear from this report."
    : clip(`This might come from ${evidence[0]}. Check whether that matches the code before treating it as fact.`, 400);

  const lines = [
    visitor,
    evidence.length > 0 ? `Evidence: ${evidence.join(" | ")}` : "No console error and no failed request were captured.",
    input.picked_element ? `The visitor pointed at: ${scrub(input.picked_element)}.` : "",
    clicks.length > 0 ? `Recent clicks: ${clicks.join(", ")}.` : "",
    severe[0]?.path ? `Read the server logs for ${severe[0].path} first.` : "",
    thin ? "Add logging first, then collect another report." : "Inspect the relevant code before changing anything.",
    "Keep the change small and do not touch unrelated files.",
    errors.some((line) => /row-level security|row level security/i.test(line)) ? "Check which row policy blocked the write." : "",
    requests.some((req) => req.status === 401) ? "Move this call onto the server and read the key from the server environment." : "",
    errors.some((line) => /permission denied/i.test(line)) ? "Allow only the access this one action needs." : "",
    errors.some((line) => /loading chunk/i.test(line)) ? "A stale deploy might explain the missing file. Check whether that is true." : "",
    "End with the steps to test the fix.",
    audienceLine(target),
  ].filter(Boolean);

  const output = parseFixOutput({
    summary,
    likely_cause: likely,
    fix_prompt: clip(lines.join(" "), 1800),
  });

  if (!output) {
    return {
      summary: `A visitor on ${page} reported a problem.`,
      likely_cause: "There is not enough evidence to name a cause.",
      fix_prompt: `A visitor on ${page} reported a problem. Add logging first. Inspect the relevant code before changing anything. Keep the change small. End with the steps to test the fix.`,
    };
  }

  return output;
}

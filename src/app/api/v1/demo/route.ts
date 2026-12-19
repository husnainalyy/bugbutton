import { writeFixPrompt } from "@/lib/prompt/build";
import { payloadSchema, type Payload } from "@/lib/reports/payload";
import { createAdminClient } from "@/lib/supabase/admin";
import { visitorOf, withinLimit } from "@/lib/widget/site";

export const maxDuration = 30;

const MAX_BODY = 40_000; // the demo sends no pictures
const PER_VISITOR = 8;
const HOUR = 3600;
const DAY = 86_400;
const MODEL_MS = 10_000; // someone is watching, so the template takes over sooner than for a saved report

const answer = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const dailyCap = () => {
  const cap = Number(process.env.DEMO_DAILY_CAP || 300);
  return Number.isFinite(cap) ? cap : 300;
};

/** Only our own page may ask. A script can pretend to be it, and for that there are the limits. */
function fromOurPage(request: Request): boolean {
  try {
    return new URL(request.headers.get("origin") ?? "").host === request.headers.get("host");
  } catch {
    return false;
  }
}

/** Anyone can press this button, so the model is asked a limited number of times. After that the template writes. */
async function mayAskModel(request: Request): Promise<boolean> {
  if (!process.env.OPENAI_API_KEY) return false;
  try {
    const admin = createAdminClient();
    return (
      (await withinLimit(admin, `demo:${visitorOf(request)}`, PER_VISITOR, HOUR, false)) &&
      (await withinLimit(admin, "demo", dailyCap(), DAY, false))
    );
  } catch {
    return false;
  }
}

const inputOf = ({ message, page, errors, requests, clicks, picked }: Payload) => ({
  message,
  page_path: page,
  console_errors: errors,
  failed_requests: requests,
  recent_clicks: clicks,
  ...(picked ? { picked_element: [picked.text && `"${picked.text}"`, picked.selector].filter(Boolean).join(", ") } : {}),
});

/**
 * The demo on the landing page. The same checks, cleaning and prompt as a real report, but nothing is
 * saved and nobody is emailed. The answer goes straight back.
 */
export async function POST(request: Request) {
  if (!fromOurPage(request)) return answer(403, { error: "The demo only works on our own page." });
  const text = await request.text();
  if (text.length > MAX_BODY) return answer(413, { error: "This report is too long for the demo." });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return answer(400, { error: "This report could not be read." });
  }
  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) return answer(400, { error: parsed.error.issues[0]?.message ?? "This report could not be read." });

  const { output, source } = await writeFixPrompt(inputOf(parsed.data), { templateOnly: !(await mayAskModel(request)), timeoutMs: MODEL_MS });
  return answer(200, { cause: output.likely_cause, prompt: output.fix_prompt, byAi: source === "model" });
}

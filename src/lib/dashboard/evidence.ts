import { z } from "zod";
import type { Report } from "@/lib/dashboard/data";
import { reportInputSchema } from "@/lib/prompt/schema";

const { console_errors, failed_requests, recent_clicks } = reportInputSchema.shape;
const viewport = z.object({ width: z.number(), height: z.number() });
const picked = z.object({ selector: z.string(), text: z.string().optional() });
const account = z.object({ id: z.string().optional(), email: z.string().optional(), name: z.string().optional() });
const text = z.string().optional().catch(undefined);
const count = z.number().optional().catch(undefined);
const context = z.object({
  title: text,
  from: text,
  trail: z.array(z.string()).catch([]).default([]),
  language: text,
  timezone: text,
  screen: text,
  network: text,
  theme: text,
  online: z.boolean().optional().catch(undefined),
  touch: z.boolean().optional().catch(undefined),
  loadMs: count,
  secondsOnPage: count,
  scroll: count,
});

/** The JSON columns, checked. Anything with the wrong shape is left out instead of breaking the page. */
export function readEvidence(report: Report) {
  const size = viewport.safeParse(report.viewport);
  return {
    errors: console_errors.safeParse(report.console_errors).data ?? [],
    requests: failed_requests.safeParse(report.failed_requests).data ?? [],
    clicks: recent_clicks.safeParse(report.recent_clicks).data ?? [],
    picked: picked.safeParse(report.picked_element).data ?? null,
    account: account.safeParse(report.account).data ?? null,
    context: context.safeParse(report.context).data ?? context.parse({}),
    viewport: size.success ? `${size.data.width} × ${size.data.height}` : null,
  };
}

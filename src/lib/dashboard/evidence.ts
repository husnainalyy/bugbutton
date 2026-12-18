import { z } from "zod";
import type { Report } from "@/lib/dashboard/data";
import { reportInputSchema } from "@/lib/prompt/schema";

const { console_errors, failed_requests, recent_clicks } = reportInputSchema.shape;
const viewport = z.object({ width: z.number(), height: z.number() });

/** The JSON columns, checked. Anything with the wrong shape is left out instead of breaking the page. */
export function readEvidence(report: Report) {
  const size = viewport.safeParse(report.viewport);
  return {
    errors: console_errors.safeParse(report.console_errors).data ?? [],
    requests: failed_requests.safeParse(report.failed_requests).data ?? [],
    clicks: recent_clicks.safeParse(report.recent_clicks).data ?? [],
    viewport: size.success ? `${size.data.width} × ${size.data.height}` : null,
  };
}

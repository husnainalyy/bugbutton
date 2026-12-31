import { z } from "zod";
import { requireClaims } from "@/lib/auth/session";
import { getInvoiceUrl } from "@/lib/billing/data";

const idSchema = z.string().regex(/^txn_[a-z0-9]{26}$/);

/** Opens the PDF of one of the owner's own invoices. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireClaims();
  const id = idSchema.safeParse((await params).id);
  const url = id.success
    ? await getInvoiceUrl(id.data).catch((error) => {
        console.error("paddle invoice", error instanceof Error ? error.message : error);
        return null;
      })
    : null;
  if (!url) return new Response("This invoice could not be opened. Go back to Billing and try again in a minute.", { status: 404 });
  return new Response(null, { status: 302, headers: { location: url, "cache-control": "private, no-store" } });
}

import type Stripe from "stripe";
import { money, onDay } from "@/lib/dashboard/format";

export type InvoiceStatus = "paid" | "credit" | "unpaid" | "cancelled";

/** One row of the billing history, ready to show. */
export type InvoiceRow = {
  id: string;
  number: string | null;
  date: string;
  about: string;
  amount: string;
  status: InvoiceStatus;
  /** Stripe's page for this invoice. An unpaid one can be paid there. */
  pageUrl: string | null;
  pdfUrl: string | null;
};

const LONGER_THAN_A_MONTH_S = 40 * 86_400;

/** What the money was for, in our words. A switch has two lines: the unused time given back, then the new time. */
function aboutOf(invoice: Stripe.Invoice): string {
  const line = invoice.lines.data.findLast((item) => item.amount > 0) ?? invoice.lines.data.at(-1);
  if (!line) return "BugButton";
  const every = line.period.end - line.period.start > LONGER_THAN_A_MONTH_S ? "yearly" : "monthly";
  switch (invoice.billing_reason) {
    case "subscription_create":
    case "subscription_cycle":
      return `Pro, paid ${every}`;
    case "subscription_update":
      return `Switch to paying ${every}`;
    default:
      return line.description ?? "BugButton";
  }
}

/** What left the card, or still has to. Less than zero is money Stripe keeps for the next payment. */
function amountOf(invoice: Stripe.Invoice): string {
  if (invoice.total < 0) return money(-invoice.total, invoice.currency);
  if (invoice.status === "paid") return money(invoice.amount_paid, invoice.currency);
  return money(invoice.status === "void" ? invoice.total : invoice.amount_remaining, invoice.currency);
}

function statusOf({ status, total }: Stripe.Invoice): InvoiceStatus {
  if (status === "paid") return total < 0 ? "credit" : "paid";
  return status === "void" ? "cancelled" : "unpaid";
}

/** Drafts are left out: Stripe can still change them. */
export function toRows(invoices: Stripe.Invoice[]): InvoiceRow[] {
  return invoices
    .filter((invoice) => invoice.status !== "draft")
    .map((invoice) => ({
      id: invoice.id,
      number: invoice.number,
      date: onDay(invoice.created),
      about: aboutOf(invoice),
      amount: amountOf(invoice),
      status: statusOf(invoice),
      pageUrl: invoice.hosted_invoice_url ?? null,
      pdfUrl: invoice.invoice_pdf ?? null,
    }));
}

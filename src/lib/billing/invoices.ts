import type { Transaction } from "@paddle/paddle-node-sdk";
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
  /** Our own address for the PDF. Paddle's links work for an hour, so one is made on each click. */
  pdfUrl: string | null;
};

const LONGER_THAN_A_MONTH_MS = 40 * 86_400_000;

/** What the money was for, in our words. */
function aboutOf({ billingPeriod, origin }: Transaction): string {
  if (!billingPeriod) return "BugButton";
  const every = Date.parse(billingPeriod.endsAt) - Date.parse(billingPeriod.startsAt) > LONGER_THAN_A_MONTH_MS ? "yearly" : "monthly";
  return origin === "subscription_update" ? `Switch to paying ${every}` : `Pro, paid ${every}`;
}

/** A switch to a cheaper period gives money back as credit, which Paddle keeps for the next payments. */
const creditOf = ({ details }: Transaction) => (Number(details?.totals?.grandTotal ?? 0) > 0 ? 0 : Number(details?.totals?.creditToBalance ?? 0));

function statusOf(transaction: Transaction): InvoiceStatus {
  if (transaction.status === "canceled") return "cancelled";
  if (transaction.status !== "paid" && transaction.status !== "completed") return "unpaid";
  return creditOf(transaction) > 0 ? "credit" : "paid";
}

/** Payment pages that were only opened, and changes of the card, are not payments. */
const counts = ({ billedAt, origin }: Transaction) => Boolean(billedAt) && origin !== "subscription_payment_method_change";

export function toRows(transactions: Transaction[]): InvoiceRow[] {
  return transactions.filter(counts).map((transaction) => ({
    id: transaction.id,
    number: transaction.invoiceNumber,
    date: onDay(transaction.billedAt ?? transaction.createdAt),
    about: aboutOf(transaction),
    amount: money(creditOf(transaction) || (transaction.details?.totals?.grandTotal ?? 0), transaction.currencyCode),
    status: statusOf(transaction),
    pdfUrl: transaction.invoiceNumber ? `/dashboard/billing/invoice/${transaction.id}` : null,
  }));
}

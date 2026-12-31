import { Check, CircleAlert, Minus, Plus } from "lucide-react";
import { BillingButton } from "@/components/ui/pricing-section-1";
import type { History } from "@/lib/billing/data";
import type { InvoiceRow, InvoiceStatus } from "@/lib/billing/invoices";
import type { Period } from "@/lib/plans";
import { EmptyState, Pane } from "../_components/ui";

const STATUS: Record<InvoiceStatus, { label: string; Icon: typeof Check }> = {
  paid: { label: "Paid", Icon: Check },
  credit: { label: "Added as credit", Icon: Plus },
  unpaid: { label: "Not paid", Icon: CircleAlert },
  cancelled: { label: "Cancelled", Icon: Minus },
};

function Status({ status }: { status: InvoiceStatus }) {
  const { label, Icon } = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 align-middle text-[13px] font-medium whitespace-nowrap ${status === "unpaid" ? "app-error" : ""}`}>
      <Icon size={14} strokeWidth={2.5} aria-hidden="true" />
      {label}
    </span>
  );
}

function FileLink({ href, label, invoice }: { href: string; label: string; invoice: InvoiceRow }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="app-link inline-flex min-h-11 items-center">
      {label}
      <span className="sr-only">
        {" "}
        invoice {invoice.number ?? ""} from {invoice.date}, opens in a new tab
      </span>
    </a>
  );
}

function Row({ invoice, period }: { invoice: InvoiceRow; period: Period }) {
  const { date, about, number, amount, status, pdfUrl } = invoice;
  return (
    <tr className="border-t border-[var(--line)] [&>td]:py-2">
      <td className="pr-4 pl-5 max-sm:pl-4">
        <span className="font-semibold sm:whitespace-nowrap">{date}</span>
        <span className="app-quiet block text-[13px] md:hidden">{about}</span>
      </td>
      <td className="pr-4 max-md:hidden">
        {about}
        {number ? <span className="app-faint block text-[12.5px]">{number}</span> : null}
      </td>
      <td className="pr-4 text-right font-semibold sm:whitespace-nowrap">
        {amount}
        <span className="block sm:hidden">
          <Status status={status} />
        </span>
      </td>
      <td className="pr-4 pl-4 max-sm:hidden">
        <Status status={status} />
      </td>
      <td className="pr-5 max-sm:pr-4">
        <span className="flex justify-end gap-4">
          {status === "unpaid" ? (
            <BillingButton offer={{ kind: "portal", intent: "card", label: "Pay", note: "" }} period={period} className="app-link min-h-11 cursor-pointer" />
          ) : null}
          {pdfUrl ? <FileLink href={pdfUrl} label="PDF" invoice={invoice} /> : null}
        </span>
      </td>
    </tr>
  );
}

/** Every payment so far, newest first, with Paddle's invoice for each. */
export function HistoryPane({ history, period }: { history: History | null; period: Period }) {
  return (
    <Pane
      i={2}
      title="Billing history"
      className="px-0 pb-2 max-sm:px-0 lg:col-span-4 [&>header]:px-5 max-sm:[&>header]:px-4"
      action={
        history?.more ? (
          <BillingButton offer={{ kind: "portal", intent: "manage", label: "See all on Paddle", note: "" }} period={period} className="app-btn min-h-11" />
        ) : null
      }
    >
      {!history ? (
        <EmptyState title="Your invoices could not be loaded">Paddle did not answer. Reload this page in a minute.</EmptyState>
      ) : history.rows.length === 0 ? (
        <EmptyState title="No payments yet">Your invoices show up here after your first payment.</EmptyState>
      ) : (
        <table className="w-full text-left text-[14.5px]">
          <thead className="app-quiet bg-[var(--glass-2)] text-[12px] max-sm:sr-only">
            <tr className="border-t border-[var(--line)] [&>th]:py-2.5 [&>th]:font-semibold">
              <th scope="col" className="pr-4 pl-5">
                Date
              </th>
              <th scope="col" className="pr-4 max-md:hidden">
                For
              </th>
              <th scope="col" className="pr-4 text-right">
                Amount
              </th>
              <th scope="col" className="pr-4 pl-4">
                Status
              </th>
              <th scope="col" className="pr-5 text-right">
                Invoice
              </th>
            </tr>
          </thead>
          <tbody>
            {history.rows.map((invoice) => (
              <Row key={invoice.id} invoice={invoice} period={period} />
            ))}
          </tbody>
        </table>
      )}
    </Pane>
  );
}

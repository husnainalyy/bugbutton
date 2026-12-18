import { requireClaims } from "@/lib/auth/session";
import { getAccount } from "@/lib/dashboard/data";

/** A cell that starts with one of these runs as a formula in Excel and Sheets, and visitors write these cells. */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  await requireClaims();
  const { reports } = await getAccount();
  const rows = [
    ["Ticket", "Sent", "Site", "Page", "Status", "Kind", "Priority", "Name or email", "Browser", "Report"],
    ...reports.map((report) =>
      report.locked
        ? ["", report.createdAt, report.siteName, report.page, "locked", "", "", "", "", ""]
        : [
            String(report.ticket),
            report.createdAt,
            report.siteName,
            report.page,
            report.status,
            report.kind,
            report.priority,
            report.from ?? "",
            report.browser ?? "",
            report.message,
          ],
    ),
  ];
  // The mark at the start makes Excel read the file as UTF-8.
  return new Response(`\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bugbutton-reports-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}

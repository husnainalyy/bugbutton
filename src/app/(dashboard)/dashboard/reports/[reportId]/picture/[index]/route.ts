import { getReport } from "@/lib/dashboard/data";
import { pictureLinks } from "@/lib/reports/pictures";

type Params = { params: Promise<{ reportId: string; index: string }> };

/** 0 is the screenshot, then the pictures a visitor added. The session decides who may see them. */
export async function GET(_request: Request, { params }: Params) {
  const { reportId, index } = await params;
  const report = await getReport(reportId);
  const path = index === "0" ? report?.screenshot_path : report?.attachment_paths[Number(index) - 1];
  const [link] = path ? await pictureLinks([path]) : [];
  if (!link) return new Response("Not found", { status: 404 });
  return new Response(null, { status: 302, headers: { Location: link, "Cache-Control": "private, max-age=30" } });
}

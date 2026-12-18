import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccount } from "@/lib/dashboard/data";
import { AutoRefresh, DeleteSite, SiteForm } from "../../_components/client";
import { InstallSteps } from "../../_components/install";
import { ReportsTable } from "../../_components/reports-table";
import { EmptyState, PageTitle, Pane, SiteStatus } from "../../_components/ui";

export const metadata: Metadata = { title: "Site · BugButton" };

export default async function SitePage({ params }: { params: Promise<{ siteId: string }> }) {
  const [{ siteId }, { sites, reports }] = await Promise.all([params, getAccount()]);
  const site = sites.find((item) => item.id === siteId);
  if (!site) notFound();

  const own = reports.filter((report) => report.siteId === site.id);

  return (
    <>
      {site.last_seen_at ? null : <AutoRefresh seconds={5} />}
      <PageTitle action={<SiteStatus site={site} />}>{site.name}</PageTitle>
      <div className="grid gap-4">
        <Pane title={site.last_seen_at ? "Install line" : "Add one line to your app"}>
          <InstallSteps publicKey={site.public_key} />
        </Pane>
        <Pane
          i={1}
          title="Reports"
          className="overflow-hidden px-0 pb-0 max-sm:px-0 max-sm:pb-0 [&>header]:px-5 max-sm:[&>header]:px-4"
          action={
            own.length > 6 ? (
              <Link href={`/dashboard/reports?site=${site.id}`} className="app-link">
                See all {own.length}
              </Link>
            ) : null
          }
        >
          {own.length > 0 ? (
            <ReportsTable reports={own.slice(0, 6)} />
          ) : (
            <EmptyState title="No reports yet">
              {site.last_seen_at
                ? "The site is connected. Reports show up here when a visitor sends one."
                : "Add the line above and publish. Then open your site once."}
            </EmptyState>
          )}
        </Pane>
        <Pane i={2} title="Name and address">
          <SiteForm site={{ id: site.id, name: site.name, url: site.url }} />
          <p className="app-quiet mt-4">The button only sends reports from this address.</p>
        </Pane>
        <Pane i={3} title="Delete this site">
          <p className="app-quiet mb-4">Its reports go too, and the button stops working on {site.url}.</p>
          <DeleteSite id={site.id} name={site.name} />
        </Pane>
      </div>
    </>
  );
}

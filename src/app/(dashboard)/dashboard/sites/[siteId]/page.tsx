import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccount } from "@/lib/dashboard/data";
import { relativeTime } from "@/lib/dashboard/format";
import { scriptTag, tellYourBuilder } from "@/lib/dashboard/install";
import { readWidgetConfig } from "@/lib/widget/config";
import { AutoRefresh, DeleteSite, SiteForm } from "../../_components/client";
import { InstallPane } from "../../_components/install";
import { ReportsTable } from "../../_components/reports-table";
import { AddressForm, ExtraAddresses, RefusedVisit } from "../../_components/site-panes";
import { Studio } from "../../_components/studio";
import { BackLink, EmptyState, FigureTiles, PageTitle, Pane, SiteStatus } from "../../_components/ui";

export const metadata: Metadata = { title: "Site · BugButton" };

export default async function SitePage({ params }: { params: Promise<{ siteId: string }> }) {
  const [{ siteId }, { sites, reports, limits, email }] = await Promise.all([params, getAccount()]);
  const site = sites.find((item) => item.id === siteId);
  if (!site) notFound();

  const own = reports.filter((report) => report.siteId === site.id);
  const count = (status: string) => own.filter((report) => !report.locked && report.status === status).length;
  const locked = own.filter((report) => report.locked).length;
  const connected = Boolean(site.last_seen_at);
  const refused = site.last_rejected_origin;

  const install = (
    <InstallPane
      title={connected ? "Install line" : "Add one line to your app"}
      message={tellYourBuilder(site.public_key)}
      line={scriptTag(site.public_key)}
    />
  );
  const reportList = (
    <Pane
      i={1}
      title="Reports"
      className="order-2 overflow-hidden px-0 pb-0 max-sm:px-0 max-sm:pb-0 [&>header]:px-5 max-sm:[&>header]:px-4"
      action={
        own.length > 6 ? (
          <Link href={`/dashboard/reports?site=${site.id}`} className="app-link">
            See all {own.length}
          </Link>
        ) : null
      }
    >
      {own.length > 0 ? (
        <ReportsTable oneSite reports={own.slice(0, 6)} />
      ) : (
        <EmptyState title="No reports yet">
          {connected
            ? "The site is connected. Reports show up here when a visitor sends one."
            : "Add the line above and publish. Then open your site once."}
        </EmptyState>
      )}
    </Pane>
  );
  const details = (
    <Pane i={2} title="Name and address" className="order-3 xl:col-span-full">
      <SiteForm wide={connected} site={{ id: site.id, name: site.name, url: site.url }} />
      <p className="app-quiet mt-4">The button only works on this address{site.allowed_origins.length > 1 ? " and on:" : "."}</p>
      <ExtraAddresses siteId={site.id} origins={site.allowed_origins.slice(1)} />
    </Pane>
  );

  return (
    <>
      {connected ? null : <AutoRefresh seconds={5} />}
      <BackLink href="/dashboard/sites">All sites</BackLink>
      <PageTitle
        action={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <SiteStatus site={site} />
            <a href={site.url} target="_blank" rel="noopener noreferrer" className="app-btn">
              Open site
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        }
      >
        {site.name}
      </PageTitle>

      <FigureTiles
        label="Site figures"
        figures={[
          { label: "Reports", value: own.length, note: own[0] ? `Last one ${relativeTime(own[0].createdAt)}` : "None yet" },
          { label: "New", value: count("new"), note: "Waiting for you" },
          { label: "Resolved", value: count("resolved"), note: "Marked as fixed" },
          { label: "Locked", value: locked, note: locked > 0 ? "Upgrade to read" : "Nothing locked" },
        ]}
      />

      {refused && !site.allowed_origins.includes(refused) ? <RefusedVisit siteId={site.id} origin={refused} /> : null}
      {connected ? null : <div className="mb-4">{install}</div>}
      <Studio key={site.id} site={{ id: site.id, name: site.name, url: site.url }} saved={readWidgetConfig(site.widget)} badge={limits.badge} />

      {/* Two columns on wide screens. Below that the wrappers disappear and `order` puts Delete last. */}
      <div className="grid items-start gap-4 xl:grid-cols-12">
        <div className="contents min-w-0 gap-4 xl:col-span-8 xl:grid">
          {reportList}
          {connected ? install : details}
        </div>
        <div className="contents min-w-0 gap-4 xl:col-span-4 xl:grid">
          <Pane i={2} title="Emails about reports" className="order-2">
            <AddressForm key={site.notify_email ?? email} siteId={site.id} current={site.notify_email ?? email} login={email} />
          </Pane>
          <Pane i={3} title="Delete this site" className="order-4">
            <p className="app-quiet mb-4 [overflow-wrap:anywhere]">Its reports go too, and the button stops working on {site.url}.</p>
            <DeleteSite id={site.id} name={site.name} />
          </Pane>
        </div>
        {connected ? details : null}
      </div>
    </>
  );
}

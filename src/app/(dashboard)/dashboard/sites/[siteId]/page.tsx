import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccount } from "@/lib/dashboard/data";
import { scriptTag, tellYourBuilder } from "@/lib/dashboard/install";
import { readWidgetConfig } from "@/lib/widget/config";
import { AutoRefresh, DeleteSite, SiteForm } from "../../_components/client";
import { InstallSteps } from "../../_components/install";
import { ReportsTable } from "../../_components/reports-table";
import { Row } from "../../_components/rows";
import { AddressForm, ExtraAddresses, PausedSite, RefusedVisit } from "../../_components/site-panes";
import { Studio } from "../../_components/studio";
import { BackLink, EmptyState, PageTitle, Pane, SiteStatus } from "../../_components/ui";

export const metadata: Metadata = { title: "Site · BugButton" };

/** Rows before "See all". */
const SHOWN = 5;

export default async function SitePage({ params }: { params: Promise<{ siteId: string }> }) {
  const [{ siteId }, { sites, reports, limits, email, freeSite }] = await Promise.all([params, getAccount()]);
  const site = sites.find((item) => item.id === siteId);
  if (!site) notFound();

  const own = reports.filter((report) => report.siteId === site.id);
  const count = (status: string) => own.filter((report) => !report.locked && report.status === status).length;
  const locked = own.filter((report) => report.locked).length;
  const connected = Boolean(site.last_seen_at);
  const refused = site.last_rejected_origin;

  const figures = [`${count("new")} new`, `${count("resolved")} resolved`, ...(locked > 0 ? [`${locked} locked`] : [])];
  const install = <InstallSteps main={!connected} message={tellYourBuilder(site.public_key)} line={scriptTag(site.public_key)} />;
  const notify = site.notify_email ?? email;

  return (
    <>
      {connected || site.paused ? null : <AutoRefresh seconds={5} />}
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

      {site.paused && freeSite ? <PausedSite id={site.id} name={site.name} active={freeSite.name} /> : null}

      {refused && !site.allowed_origins.includes(refused) ? <RefusedVisit siteId={site.id} origin={refused} /> : null}

      {connected || site.paused ? null : (
        <Pane title="Add one line to your app" className="mb-5 sm:p-7">
          {install}
        </Pane>
      )}

      <Studio key={site.id} site={{ id: site.id, name: site.name, url: site.url }} saved={readWidgetConfig(site.widget)} badge={limits.badge} />

      <Pane i={1} title="Settings" className="mb-5 sm:px-7 sm:pt-6 sm:pb-2">
        <Row group="site-settings" title="Name and address" value={<span className="truncate">{new URL(site.url).host}</span>}>
          <SiteForm wide site={{ id: site.id, name: site.name, url: site.url }} />
          <p className="app-quiet mt-4 text-[13px]">The button only works on this address{site.allowed_origins.length > 1 ? " and on:" : "."}</p>
          <ExtraAddresses siteId={site.id} origins={site.allowed_origins.slice(1)} />
        </Row>
        <Row group="site-settings" title="Report emails" value={<span className="truncate">{notify}</span>}>
          <AddressForm key={notify} siteId={site.id} current={notify} login={email} />
        </Row>
        {connected ? (
          <Row group="site-settings" title="Install line" value="Added">
            {install}
          </Row>
        ) : null}
        <Row group="site-settings" title="Delete this site">
          <p className="app-quiet mb-4 [overflow-wrap:anywhere]">Its reports go too, and the button stops working on {site.url}.</p>
          <DeleteSite id={site.id} name={site.name} />
        </Row>
      </Pane>

      <Pane
        i={2}
        title="Reports"
        className="overflow-hidden px-0 pb-0 max-sm:px-0 max-sm:pb-0 sm:pt-6 [&>header]:px-7 max-sm:[&>header]:px-4"
        action={
          own.length > 0 ? (
            <div className="app-quiet flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
              <span>{figures.join(" · ")}</span>
              {own.length > SHOWN ? (
                <Link href={`/dashboard/reports?site=${site.id}`} className="app-link text-[color:var(--ink)]">
                  See all {own.length}
                </Link>
              ) : null}
            </div>
          ) : null
        }
      >
        {own.length > 0 ? (
          <ReportsTable oneSite reports={own.slice(0, SHOWN)} />
        ) : (
          <EmptyState title="No reports yet">
            {connected
              ? "Reports show up here when a visitor sends one."
              : site.paused
                ? "This site was not connected yet. Choose it for Free, or go back to Pro, to use it."
                : "Add the line at the top of this page and publish. Then open your site once."}
          </EmptyState>
        )}
      </Pane>
    </>
  );
}

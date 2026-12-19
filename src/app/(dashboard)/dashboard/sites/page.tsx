import type { Metadata } from "next";
import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { billingPath } from "@/lib/billing/offer";
import { getAccount, type Site } from "@/lib/dashboard/data";
import { SiteForm } from "../_components/client";
import { ChooseSite } from "../_components/site-panes";
import { PageTitle, Pane, SiteStatus } from "../_components/ui";

export const metadata: Metadata = { title: "Sites · BugButton" };

type Account = Awaited<ReturnType<typeof getAccount>>;

/** Shown when Free covers fewer sites than they have, or will when Pro ends. */
function OneSiteOnFree({ count, active, endsOn }: { count: number; active: string; endsOn: string | null }) {
  const others = count === 2 ? "your other site" : `your other ${count - 1} sites`;
  return (
    <section aria-label="Sites on the Free plan" className="app-dark app-land mb-5 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 p-6">
      <div className="max-w-[62ch] min-w-0 [overflow-wrap:anywhere]">
        <h2 className="text-[20px] leading-[1.3] font-semibold tracking-[-0.02em]">
          {endsOn ? `Pro ends on ${endsOn}. Then ${active} stays on.` : `${active} is on. Free covers one site.`}
        </h2>
        <p className="mt-1.5">
          {endsOn
            ? `The button will be hidden on ${others}. You can choose another site to stay on. Nothing is deleted.`
            : `The button is hidden on ${others}. You can switch to another site at any time. Nothing is deleted, and with Pro they are all on again.`}
        </p>
      </div>
      <Link href={endsOn ? "/dashboard/billing" : billingPath("pro", "month")} className="app-btn app-btn-ink">
        {endsOn ? "Keep Pro" : "Upgrade to Pro"}
      </Link>
    </section>
  );
}

function SiteCard({ site, reports, choice }: { site: Site; reports: number; choice: "none" | "chosen" | "open" }) {
  return (
    <li className="app-pane app-land relative grid h-full content-between gap-8 p-5 transition-transform duration-300 hover:-translate-y-0.5">
      <span className="flex items-start justify-between gap-4">
        <span className="min-w-0">
          {/* The link covers the whole card. The button below lies on top of it. */}
          <Link href={`/dashboard/sites/${site.id}`} className="block truncate text-[20px] font-medium tracking-[-0.02em] after:absolute after:inset-0 after:rounded-[inherit]">
            {site.name}
          </Link>
          <span className="app-quiet block truncate">{site.url.replace(/^https?:\/\//, "")}</span>
        </span>
        <ArrowRight size={18} aria-hidden="true" className="mt-1 flex-none" />
      </span>
      <span className="grid gap-4">
        <span className="flex flex-wrap items-center justify-between gap-3">
          <SiteStatus site={site} />
          <span className="app-quiet">{reports === 1 ? "1 report" : `${reports} reports`}</span>
        </span>
        {choice === "none" ? null : (
          <span className="flex min-h-[60px] items-center border-t border-[var(--line)] pt-4">
            {choice === "chosen" ? (
              <span className="text-[13px] font-semibold">Your site on Free</span>
            ) : (
              <ChooseSite id={site.id} name={site.name} label="Use this site on Free" className="app-btn relative z-[1]" />
            )}
          </span>
        )}
      </span>
    </li>
  );
}

const choiceOf = (site: Site, { plan, proEndsOn, freeSite }: Account) =>
  !freeSite || (plan === "pro" && !proEndsOn) ? "none" : site.id === freeSite.id ? "chosen" : "open";

export default async function SitesPage() {
  const account = await getAccount();
  const { sites, reports, plan, proEndsOn, freeSite } = account;

  return (
    <>
      <PageTitle
        action={
          sites.length > 0 ? (
            <Link href="/dashboard/sites/new" className="app-btn app-btn-mint">
              <Plus size={16} aria-hidden="true" />
              Add site
            </Link>
          ) : null
        }
      >
        Sites
      </PageTitle>
      {freeSite && (plan === "free" || proEndsOn) ? <OneSiteOnFree count={sites.length} active={freeSite.name} endsOn={proEndsOn} /> : null}
      {sites.length === 0 ? (
        <Pane className="p-6">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Add the app you want bug reports from</h2>
          <p className="app-quiet mt-1 mb-5">Next you get one line to paste into it.</p>
          <SiteForm wide />
        </Pane>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sites.map((site) => (
            <SiteCard key={site.id} site={site} reports={reports.filter((report) => report.siteId === site.id).length} choice={choiceOf(site, account)} />
          ))}
        </ul>
      )}
    </>
  );
}

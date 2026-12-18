import type { Metadata } from "next";
import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { getAccount } from "@/lib/dashboard/data";
import { SiteForm } from "../_components/client";
import { PageTitle, Pane, SiteStatus } from "../_components/ui";

export const metadata: Metadata = { title: "Sites · BugButton" };

export default async function SitesPage() {
  const { sites, reports } = await getAccount();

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
      {sites.length === 0 ? (
        <Pane className="p-6">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Add the app you want bug reports from</h2>
          <p className="app-quiet mt-1 mb-5">Next you get one line to paste into it.</p>
          <SiteForm wide />
        </Pane>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sites.map((site) => {
            const count = reports.filter((report) => report.siteId === site.id).length;
            return (
              <li key={site.id}>
                <Link
                  href={`/dashboard/sites/${site.id}`}
                  className="app-pane app-land grid h-full content-between gap-8 p-5 transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <span className="flex items-start justify-between gap-4">
                    <span className="min-w-0">
                      <span className="block truncate text-[20px] font-medium tracking-[-0.02em]">{site.name}</span>
                      <span className="app-quiet block truncate">{site.url.replace(/^https?:\/\//, "")}</span>
                    </span>
                    <ArrowRight size={18} aria-hidden="true" className="mt-1 flex-none" />
                  </span>
                  <span className="flex flex-wrap items-center justify-between gap-3">
                    <SiteStatus site={site} />
                    <span className="app-quiet">{count === 1 ? "1 report" : `${count} reports`}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

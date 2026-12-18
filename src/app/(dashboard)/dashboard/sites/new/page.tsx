import type { Metadata } from "next";
import { getAccount } from "@/lib/dashboard/data";
import { SiteForm } from "../../_components/client";
import { PageTitle, Pane, Paywall } from "../../_components/ui";

export const metadata: Metadata = { title: "Add a site · BugButton" };

export default async function NewSitePage() {
  const { sites, limits } = await getAccount();

  return (
    <>
      <PageTitle>Add a site</PageTitle>
      {sites.length >= limits.sites ? (
        <Paywall reason={`The ${limits.name} plan covers one site, and you have ${sites.length === 1 ? sites[0].name : sites.length}. Upgrade to add more.`} />
      ) : (
        <Pane className="p-6">
          <SiteForm />
        </Pane>
      )}
    </>
  );
}

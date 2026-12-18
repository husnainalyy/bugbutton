import type { Metadata } from "next";
import { HelpView } from "../_components/help-view";
import { PageTitle } from "../_components/ui";

export const metadata: Metadata = { title: "Help center · BugButton" };

export default function HelpPage() {
  return (
    <>
      <PageTitle>Help center</PageTitle>
      <HelpView />
    </>
  );
}

import { SiteForm } from "./client";
import { Pane } from "./ui";

/** Where an account without a site starts. */
export function FirstSite({ className = "" }: { className?: string }) {
  return (
    <Pane className={`p-6 ${className}`}>
      <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Add the app you want bug reports from</h2>
      <p className="app-quiet mt-1 mb-5">Next you get one line to paste into it.</p>
      <SiteForm wide />
    </Pane>
  );
}

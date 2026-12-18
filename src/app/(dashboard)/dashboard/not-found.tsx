import Link from "next/link";

export default function DashboardNotFound() {
  return (
    <div className="app-pane grid justify-items-start gap-4 p-6">
      <h1 className="text-[28px] font-medium tracking-[-0.03em]">Nothing here</h1>
      <p>It may have been deleted, or the link is wrong.</p>
      <Link href="/dashboard" className="app-btn app-btn-ink">
        Go to overview
      </Link>
    </div>
  );
}

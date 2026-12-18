"use client";

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="app-pane grid justify-items-start gap-4 p-6">
      <h1 className="text-[28px] font-medium tracking-[-0.03em]">This page did not load</h1>
      <p>Your reports are safe. Check your connection, then try again.</p>
      <button type="button" className="app-btn app-btn-ink" onClick={reset}>
        Try again
      </button>
    </div>
  );
}

import { BarChart3 } from "lucide-react";

export function ReportsPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <BarChart3 className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">HQ Reports</h1>
      </div>
      <p className="text-muted-foreground">
        Sales analytics, shift summaries, Z-reports, and inventory valuation across all branches.
      </p>
      <div className="rounded-xl border border-border bg-card p-8 text-center shadow-card">
        <p className="text-sm text-muted-foreground">Reporting dashboard coming soon.</p>
      </div>
    </div>
  );
}

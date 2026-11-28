import { Building2 } from "lucide-react";

export function BranchesPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Building2 className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">Branches</h1>
      </div>
      <p className="text-muted-foreground">
        Manage retail branches, tokens, and connectivity status.
      </p>
      <div className="rounded-xl border border-border bg-card p-8 text-center shadow-card">
        <p className="text-sm text-muted-foreground">Branch management coming soon.</p>
      </div>
    </div>
  );
}

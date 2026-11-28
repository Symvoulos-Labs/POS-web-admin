import { Package } from "lucide-react";

export function InventoryPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Package className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">HQ Inventory</h1>
      </div>
      <p className="text-muted-foreground">
        View and adjust stock levels across all branches. Approve inter-branch transfers (IBTs).
      </p>
      <div className="rounded-xl border border-border bg-card p-8 text-center shadow-card">
        <p className="text-sm text-muted-foreground">Inventory management coming soon.</p>
      </div>
    </div>
  );
}

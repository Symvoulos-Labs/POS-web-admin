import { LayoutDashboard } from "lucide-react";

export function CatalogPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <LayoutDashboard className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">HQ Catalog</h1>
      </div>
      <p className="text-muted-foreground">
        Manage the global product catalog — categories, products, pricing, and images.
      </p>
      <div className="rounded-xl border border-border bg-card p-8 text-center shadow-card">
        <p className="text-sm text-muted-foreground">Catalog management coming soon.</p>
      </div>
    </div>
  );
}

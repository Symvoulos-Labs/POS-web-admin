import { ShoppingBag } from "lucide-react";

export function FulfillmentPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <ShoppingBag className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">Order Fulfillment</h1>
      </div>
      <p className="text-muted-foreground">
        Manage e-commerce order dispatch, track store-counter pickups, and confirm delivery.
      </p>
      <div className="rounded-xl border border-border bg-card p-8 text-center shadow-card">
        <p className="text-sm text-muted-foreground">Order fulfillment coming soon.</p>
      </div>
    </div>
  );
}

import { FileText } from "lucide-react";

export function SlipsPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <FileText className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">Payment Slips</h1>
      </div>
      <p className="text-muted-foreground">
        Review and approve bank transfer payment slips uploaded by customers for e-commerce orders.
      </p>
      <div className="rounded-xl border border-border bg-card p-8 text-center shadow-card">
        <p className="text-sm text-muted-foreground">Slip review coming soon.</p>
      </div>
    </div>
  );
}

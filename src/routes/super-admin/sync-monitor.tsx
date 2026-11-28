import { Radio } from "lucide-react";

export function SyncMonitorPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Radio className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">Sync Monitor</h1>
      </div>
      <p className="text-muted-foreground">
        Live branch heartbeats, last-seen timestamps, and outbox sync health.
      </p>
      <div className="rounded-xl border border-border bg-card p-8 text-center shadow-card">
        <p className="text-sm text-muted-foreground">Sync monitor coming soon.</p>
      </div>
    </div>
  );
}

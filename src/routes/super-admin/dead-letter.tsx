import { TriangleAlert } from "lucide-react";

export function DeadLetterPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <TriangleAlert className="size-6 text-destructive" />
        <h1 className="text-2xl font-bold">Dead-Letter Queue</h1>
      </div>
      <p className="text-muted-foreground">
        Inspect and replay failed sync payloads from branch outboxes.
      </p>
      <div className="rounded-xl border border-border bg-card p-8 text-center shadow-card">
        <p className="text-sm text-muted-foreground">Dead-letter inspector coming soon.</p>
      </div>
    </div>
  );
}

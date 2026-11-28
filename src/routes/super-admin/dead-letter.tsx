import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { TriangleAlert, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import * as Dialog from "@radix-ui/react-dialog";
import { queryClient } from "@/router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchDeadLetterEvents, replayEvent, type DeadLetterEvent } from "@/lib/api/sync";

function InspectorPanel({
  event,
  onClose,
}: {
  event: DeadLetterEvent;
  onClose: () => void;
}) {
  const [payload, setPayload] = useState(event.payload);

  const replay = useMutation({
    mutationFn: () => replayEvent(event.id, { payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dead-letter"] });
      toast.success("Event replayed successfully");
      onClose();
    },
    onError: (e: Error) => toast.error(`Replay failed: ${e.message}`),
  });

  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed right-4 top-4 bottom-4 z-50 flex w-[480px] flex-col rounded-xl border border-border bg-card shadow-xl">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <Dialog.Title className="font-semibold">Event Inspector</Dialog.Title>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
              <X className="size-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-4 p-5">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Event Type</p>
                <p className="font-medium">{event.eventType}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Branch</p>
                <p className="font-medium">{event.branchName ?? event.branchId}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Failed At</p>
                <p className="font-medium">{new Date(event.failedAt).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Retry Count</p>
                <p className="font-medium">{event.retryCount}</p>
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs text-muted-foreground">Error Message</p>
              <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm font-mono text-destructive">
                {event.errorMessage}
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs text-muted-foreground">Payload (editable)</p>
              <textarea
                className="w-full rounded-md border border-border bg-muted p-3 font-mono text-xs outline-none focus:ring-2 focus:ring-primary/50"
                rows={10}
                value={payload}
                onChange={(e) => setPayload(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={() => replay.mutate()} disabled={replay.isPending}>
              <RefreshCw className="size-3.5" />
              {replay.isPending ? "Replaying…" : "Replay Event"}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SkeletonRow() {
  return (
    <tr className="border-b border-border">
      {Array.from({ length: 5 }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 w-full animate-pulse rounded bg-muted" />
        </td>
      ))}
    </tr>
  );
}

export function DeadLetterPage() {
  const [inspecting, setInspecting] = useState<DeadLetterEvent | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["dead-letter"],
    queryFn: fetchDeadLetterEvents,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <TriangleAlert className="size-6 text-destructive" />
        <h1 className="text-2xl font-bold">Dead-Letter Queue</h1>
      </div>
      <p className="text-muted-foreground">
        Inspect and replay failed sync payloads from branch outboxes.
      </p>
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
        Dead-letter queue inspection and replay APIs are documented in{" "}
        <code className="font-mono text-xs">research/todo/missing-backend-endpoints.md</code> and await backend implementation.
      </div>

      {isError && (
        <div className="rounded-xl border border-destructive bg-destructive/10 p-4">
          <p className="text-sm text-destructive">Failed to load dead-letter events.</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-semibold">Branch</th>
              <th className="px-4 py-3 text-left font-semibold">Event Type</th>
              <th className="px-4 py-3 text-left font-semibold">Failed At</th>
              <th className="px-4 py-3 text-left font-semibold">Retries</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)}
            {data?.map((evt) => (
              <tr
                key={evt.id}
                className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/30"
                onClick={() => setInspecting(evt)}
              >
                <td className="px-4 py-3 font-medium">{evt.branchName ?? evt.branchId}</td>
                <td className="px-4 py-3">
                  <Badge variant="outline">{evt.eventType}</Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {new Date(evt.failedAt).toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  {evt.retryCount > 0 ? (
                    <span className="font-semibold text-warning-foreground">{evt.retryCount}</span>
                  ) : (
                    <span className="text-muted-foreground">0</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspecting(evt);
                      }}
                    >
                      Inspect
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {!isLoading && !isError && data?.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No dead-letter events. Queue is clear! 🎉
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {inspecting && (
        <InspectorPanel event={inspecting} onClose={() => setInspecting(null)} />
      )}
    </div>
  );
}

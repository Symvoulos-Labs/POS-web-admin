import { useQuery } from "@tanstack/react-query";
import { Radio, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchSyncStatus, type BranchSyncStatus } from "@/lib/api/sync";

function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function minutesOffline(isoString: string): number {
  return Math.floor((Date.now() - new Date(isoString).getTime()) / 60_000);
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

function StatusBadge({ status }: { status: BranchSyncStatus["status"] }) {
  if (status === "ONLINE") return <Badge variant="success">ONLINE</Badge>;
  return <Badge variant="destructive">OFFLINE</Badge>;
}

export function SyncMonitorPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["sync-status"],
    queryFn: fetchSyncStatus,
    refetchInterval: 30_000,
  });

  const offlineOver30m = data?.filter(
    (b) => b.status === "OFFLINE" && minutesOffline(b.lastHeartbeat) > 30,
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Radio className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">Sync Monitor</h1>
      </div>
      <p className="text-muted-foreground">
        Live branch heartbeats, last-seen timestamps, and outbox sync health.
      </p>

      {offlineOver30m && offlineOver30m.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-warning bg-warning-soft p-4">
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning-foreground" />
          <div>
            <p className="font-semibold text-warning-foreground">Branch Connectivity Alert</p>
            <p className="text-sm text-warning-foreground">
              {offlineOver30m.map((b) => b.branchName).join(", ")}{" "}
              {offlineOver30m.length === 1 ? "has" : "have"} been offline for over 30 minutes.
            </p>
          </div>
        </div>
      )}

      {isError && (
        <div className="rounded-xl border border-destructive bg-destructive/10 p-4">
          <p className="text-sm text-destructive">Failed to load sync status.</p>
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
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-left font-semibold">Last Heartbeat</th>
              <th className="px-4 py-3 text-left font-semibold">Offline Duration</th>
              <th className="px-4 py-3 text-left font-semibold">Pending Outbox</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />)}
            {data?.map((b) => {
              const mins = b.status === "OFFLINE" ? minutesOffline(b.lastHeartbeat) : 0;
              const isAlert = b.status === "OFFLINE" && mins > 30;
              return (
                <tr
                  key={b.branchId}
                  className={`border-b border-border last:border-0 ${
                    isAlert
                      ? "bg-warning-soft"
                      : b.status === "OFFLINE"
                        ? "bg-destructive/5"
                        : "hover:bg-muted/30"
                  }`}
                >
                  <td className="px-4 py-3 font-medium">{b.branchName}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatRelativeTime(b.lastHeartbeat)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {b.status === "OFFLINE" ? `${mins}m` : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {b.pendingOutboxCount > 0 ? (
                      <span className="font-semibold text-warning-foreground">
                        {b.pendingOutboxCount}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {!isLoading && !isError && data?.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No branches connected yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">Auto-refreshes every 30 seconds.</p>
    </div>
  );
}

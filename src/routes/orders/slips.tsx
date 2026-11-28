import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { FileText, ZoomIn, ZoomOut, RotateCw } from "lucide-react";
import { toast } from "sonner";
import * as Dialog from "@radix-ui/react-dialog";
import { queryClient } from "@/router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchPendingSlips, approveSlip, rejectSlip, fetchOrder, type Slip } from "@/lib/api/orders";

function RejectModal({
  open,
  onClose,
  slip,
}: {
  open: boolean;
  onClose: () => void;
  slip: Slip;
}) {
  const [reason, setReason] = useState("");

  const mut = useMutation({
    mutationFn: () => rejectSlip(slip.id, { reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pending-slips"] });
      toast.success("Slip rejected");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
          <Dialog.Title className="mb-2 text-lg font-semibold text-destructive">
            Reject Slip
          </Dialog.Title>
          <p className="mb-4 text-sm text-muted-foreground">
            Please provide a mandatory reason for rejection.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              mut.mutate();
            }}
            className="space-y-3"
          >
            <textarea
              className="w-full rounded-md border border-border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-destructive/50"
              rows={4}
              placeholder="Reason for rejection…"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={!reason.trim() || mut.isPending}
              >
                {mut.isPending ? "Rejecting…" : "Reject Slip"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SlipViewer({ slip, onApprove, onReject }: {
  slip: Slip;
  onApprove: () => void;
  onReject: () => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const resolvedSlipUrl = slip.filePath
    ? `/api/v1/uploads/${encodeURIComponent(slip.filePath.replace(/^.*[\\/]/, ""))}`
    : (slip.slipUrl ?? "");
  const isPdf = resolvedSlipUrl.toLowerCase().endsWith(".pdf");
  const resolvedOrderId = slip.orderId ?? slip.order?.id ?? "";

  const { data: order } = useQuery({
    queryKey: ["order", resolvedOrderId],
    queryFn: () => fetchOrder(resolvedOrderId),
    enabled: !!resolvedOrderId,
  });

  const approveMut = useMutation({
    mutationFn: () => approveSlip(slip.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pending-slips"] });
      toast.success("Slip approved");
      onApprove();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Image/PDF viewer */}
      <div className="relative overflow-hidden rounded-xl border border-border bg-muted">
        {isPdf ? (
          <div className="flex flex-col items-center gap-2 p-4">
            <iframe
              src={resolvedSlipUrl}
              title="Payment Slip"
              className="h-96 w-full rounded border-0"
            />
            <a
              href={resolvedSlipUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-primary hover:underline"
            >
              Open PDF in new tab
            </a>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setZoom((z) => Math.max(0.5, z - 0.5))}
              >
                <ZoomOut className="size-3.5" />
              </Button>
              <span className="text-xs">{(zoom * 100).toFixed(0)}%</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setZoom((z) => Math.min(3, z + 0.5))}
              >
                <ZoomIn className="size-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setRotation((r) => (r + 90) % 360)}
              >
                <RotateCw className="size-3.5" />
              </Button>
            </div>
            <div className="flex justify-center overflow-auto p-4" style={{ maxHeight: "320px" }}>
              <img
                src={resolvedSlipUrl}
                alt="Payment slip"
                style={{
                  transform: `scale(${zoom}) rotate(${rotation}deg)`,
                  transformOrigin: "center",
                  maxWidth: "100%",
                  transition: "transform 0.2s",
                }}
              />
            </div>
          </>
        )}
      </div>

      {/* Order details */}
      {order && (
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Order ID</p>
              <p className="font-mono font-medium">{order.id}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Customer</p>
              <p className="font-medium">{order.customerName}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="font-semibold">{order.total.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Slip Amount</p>
              <p className="font-semibold">{(slip.amount ?? slip.order?.total ?? 0).toFixed(2)}</p>
            </div>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                <th className="py-1 text-left font-semibold">Item</th>
                <th className="py-1 text-right font-semibold">Qty</th>
                <th className="py-1 text-right font-semibold">Price</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.productId} className="border-b border-border last:border-0">
                  <td className="py-1">{item.productTitle}</td>
                  <td className="py-1 text-right">{item.quantity}</td>
                  <td className="py-1 text-right">{(item.unitPrice * item.quantity).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2">
        <Button
          className="flex-1 bg-success text-white hover:bg-success/90"
          onClick={() => approveMut.mutate()}
          disabled={approveMut.isPending}
        >
          {approveMut.isPending ? "Approving…" : "✓ Approve"}
        </Button>
        <Button variant="destructive" className="flex-1" onClick={onReject}>
          ✕ Reject
        </Button>
      </div>
    </div>
  );
}

export function SlipsPage() {
  const [selectedSlip, setSelectedSlip] = useState<Slip | null>(null);
  const [rejectingSlip, setRejectingSlip] = useState<Slip | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["pending-slips"],
    queryFn: fetchPendingSlips,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <FileText className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">Payment Slips</h1>
      </div>

      {isError && (
        <div className="rounded-xl border border-destructive bg-destructive/10 p-4">
          <p className="text-sm text-destructive">Failed to load pending slips.</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: Pending slips list */}
        <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="font-semibold">Pending Queue</h2>
          </div>
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse rounded bg-muted" />
              ))}
            </div>
          ) : data?.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <FileText className="mx-auto mb-2 size-8 opacity-30" />
              <p className="text-sm">No pending slips. Queue is empty! 🎉</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data?.map((slip) => (
                <button
                  key={slip.id}
                  onClick={() => setSelectedSlip(slip)}
                  className={`w-full px-4 py-3 text-left transition-colors hover:bg-muted/30 ${
                    selectedSlip?.id === slip.id ? "bg-muted/50" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">{slip.orderId ?? slip.order?.id ?? slip.id}</p>
                      <p className="text-xs text-muted-foreground">
                        {slip.customerName ?? slip.order?.customerName ?? "—"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">
                        {(slip.amount ?? slip.order?.total ?? 0).toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(slip.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Slip viewer */}
        <div className="rounded-xl border border-border bg-card shadow-card p-4">
          {selectedSlip ? (
            <SlipViewer
              slip={selectedSlip}
              onApprove={() => setSelectedSlip(null)}
              onReject={() => setRejectingSlip(selectedSlip)}
            />
          ) : (
            <div className="flex h-full min-h-48 items-center justify-center text-muted-foreground">
              <p className="text-sm">Select a slip to review</p>
            </div>
          )}
        </div>
      </div>

      {rejectingSlip && (
        <RejectModal
          open
          onClose={() => setRejectingSlip(null)}
          slip={rejectingSlip}
        />
      )}
    </div>
  );
}

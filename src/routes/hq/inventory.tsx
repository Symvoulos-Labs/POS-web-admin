import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Package, Plus } from "lucide-react";
import { toast } from "sonner";
import * as Dialog from "@radix-ui/react-dialog";
import { queryClient } from "@/router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchBranches } from "@/lib/api/branches";
import {
  fetchInventory,
  adjustStock,
  fetchTransfers,
  createTransfer,
  markTransferLost,
  type StockEntry,
  type Transfer,
} from "@/lib/api/inventory";
import { fetchProducts } from "@/lib/api/catalog";

export function isLowStock(stock: number, threshold?: number): boolean {
  if (threshold == null) return false;
  return stock <= threshold;
}

function AdjustModal({
  open,
  onClose,
  entry,
}: {
  open: boolean;
  onClose: () => void;
  entry: StockEntry;
}) {
  const [delta, setDelta] = useState(0);
  const [reasonCode, setReasonCode] = useState("STOCKTAKE_VARIANCE");
  const [referenceId, setReferenceId] = useState("");

  const mut = useMutation({
    mutationFn: () =>
      adjustStock({
        branchId: entry.branchId,
        productId: entry.productId,
        changeQty: delta,
        reasonCode,
        referenceId: referenceId.trim() || `ADJ-${Date.now()}`,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast.success("Stock adjusted");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
          <Dialog.Title className="mb-2 text-lg font-semibold">Adjust Stock</Dialog.Title>
          <p className="mb-4 text-sm text-muted-foreground">
            {entry.productTitle} — current stock: <strong>{entry.quantity}</strong>
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              mut.mutate();
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label htmlFor="delta">Quantity Delta (use − for reduction)</Label>
              <Input
                id="delta"
                type="number"
                value={delta}
                onChange={(e) => setDelta(parseInt(e.target.value, 10) || 0)}
                required
              />
              <p className="text-xs text-muted-foreground">
                New stock: {entry.quantity + delta}
              </p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="reasonCode">Reason Code</Label>
              <select
                id="reasonCode"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value)}
                required
              >
                <option value="GRN_PURCHASE">GRN_PURCHASE (Restock)</option>
                <option value="DAMAGED_WRITE_OFF">DAMAGED_WRITE_OFF</option>
                <option value="STOCKTAKE_VARIANCE">STOCKTAKE_VARIANCE</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="referenceId">Reference ID</Label>
              <Input
                id="referenceId"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="e.g. GRN-2026-001"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={mut.isPending}>
                {mut.isPending ? "Adjusting…" : "Confirm"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function TransferModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { data: branches } = useQuery({ queryKey: ["branches"], queryFn: fetchBranches });
  const { data: products } = useQuery({ queryKey: ["products"], queryFn: fetchProducts });

  const [sourceBranchId, setSourceBranchId] = useState("");
  const [destBranchId, setDestBranchId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(1);

  const mut = useMutation({
    mutationFn: () =>
      createTransfer({ sourceBranchId, destinationBranchId: destBranchId, productId, quantity }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transfers"] });
      toast.success("Transfer created");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
          <Dialog.Title className="mb-4 text-lg font-semibold">Create IBT Transfer</Dialog.Title>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              mut.mutate();
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label>Source Branch</Label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={sourceBranchId}
                onChange={(e) => setSourceBranchId(e.target.value)}
                required
              >
                <option value="">Select…</option>
                {branches?.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Destination Branch</Label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={destBranchId}
                onChange={(e) => setDestBranchId(e.target.value)}
                required
              >
                <option value="">Select…</option>
                {branches?.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Product & Quantity</Label>
              <div className="flex gap-2">
                <select
                  className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  required
                >
                  <option value="">Product…</option>
                  {products?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <Input
                  type="number"
                  min="1"
                  className="w-20"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={mut.isPending}>
                {mut.isPending ? "Creating…" : "Create Transfer"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function transferStatusVariant(status: Transfer["status"]) {
  if (status === "PENDING") return "warning" as const;
  if (status === "IN_TRANSIT") return "secondary" as const;
  return "success" as const;
}

export function InventoryPage() {
  const [selectedBranch, setSelectedBranch] = useState("");
  const [adjustEntry, setAdjustEntry] = useState<StockEntry | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);

  const { data: branches } = useQuery({ queryKey: ["branches"], queryFn: fetchBranches });

  const { data: inventory, isLoading: invLoading } = useQuery({
    queryKey: ["inventory", selectedBranch],
    queryFn: () => fetchInventory(selectedBranch || undefined),
  });

  const { data: transfers, isLoading: trLoading } = useQuery({
    queryKey: ["transfers"],
    queryFn: fetchTransfers,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Package className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">HQ Inventory</h1>
      </div>

      {/* Branch selector */}
      <div className="flex items-center gap-3">
        <label htmlFor="inv-branch" className="text-sm font-medium">
          Branch:
        </label>
        <select
          id="inv-branch"
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
        >
          <option value="">All Branches</option>
          {branches?.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {/* Stock table */}
      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-semibold">Product</th>
              <th className="px-4 py-3 text-left font-semibold">SKU</th>
              <th className="px-4 py-3 text-left font-semibold">Stock</th>
              <th className="px-4 py-3 text-left font-semibold">Low Stock Threshold</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {invLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-border">
                  {Array.from({ length: 6 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-4 animate-pulse rounded bg-muted" />
                    </td>
                  ))}
                </tr>
              ))}
            {inventory?.map((entry) => {
              const lowStock = isLowStock(entry.quantity, entry.lowStockThreshold);
              return (
                <tr
                  key={`${entry.branchId}-${entry.productId}`}
                  className={`border-b border-border last:border-0 ${
                    lowStock ? "bg-warning-soft" : "hover:bg-muted/30"
                  }`}
                >
                  <td className="px-4 py-3 font-medium">{entry.productTitle}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {entry.sku}
                  </td>
                  <td className="px-4 py-3 font-semibold">{entry.quantity}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {entry.lowStockThreshold ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    {lowStock ? (
                      <Badge variant="warning">Low Stock</Badge>
                    ) : (
                      <Badge variant="success">OK</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setAdjustEntry(entry)}
                      >
                        Adjust Stock
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!invLoading && inventory?.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No inventory data.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Transfers section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Inter-Branch Transfers (IBT)</h2>
          <Button onClick={() => setTransferOpen(true)}>
            <Plus className="size-4" />
            Create Transfer
          </Button>
        </div>
        <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-4 py-3 text-left font-semibold">Transfer ID</th>
                <th className="px-4 py-3 text-left font-semibold">From</th>
                <th className="px-4 py-3 text-left font-semibold">To</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-left font-semibold">Items &amp; Units</th>
                <th className="px-4 py-3 text-left font-semibold">Created</th>
                <th className="px-4 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {trLoading &&
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 animate-pulse rounded bg-muted" />
                      </td>
                    ))}
                  </tr>
                ))}
              {transfers?.map((t) => (
                <tr
                  key={t.id}
                  className="border-b border-border last:border-0 hover:bg-muted/30"
                >
                  <td className="px-4 py-3 font-mono text-xs">{t.id}</td>
                  <td className="px-4 py-3">{t.sourceBranchName ?? t.sourceBranchId}</td>
                  <td className="px-4 py-3">
                    {t.destinationBranchName ?? t.destinationBranchId}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={transferStatusVariant(t.status)}>{t.status}</Badge>
                    {t.dispatchedBy && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        By {t.dispatchedBy}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    <div>
                      {t.items
                        ? `${t.items.length} items`
                        : `${t.productName ?? t.productId ?? "Item"} (×${t.receivedQuantity != null ? `${t.receivedQuantity}/${t.quantity ?? 1}` : (t.quantity ?? 1)})`}
                    </div>
                    {t.units && t.units.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {t.units.map((u) => (
                          <span
                            key={u.id}
                            className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${
                              u.status === "LOST_IN_TRANSIT"
                                ? "bg-destructive/15 text-destructive"
                                : u.status === "IN_TRANSIT"
                                  ? "bg-amber-500/15 text-amber-700"
                                  : "bg-muted text-foreground"
                            }`}
                          >
                            {u.unitBarcode}
                            {u.serialNumber ? ` (${u.serialNumber})` : ""} · {u.status}
                          </span>
                        ))}
                      </div>
                    )}
                    {t.discrepancyNotes && (
                      <p className="mt-1 text-xs text-destructive">{t.discrepancyNotes}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(t.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    {t.status === "IN_TRANSIT" && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={async () => {
                          const notes = window.prompt("Reason / notes for marking shipment lost in transit:", "Missing in transit");
                          if (notes === null) return;
                          try {
                            await markTransferLost(t.id, notes);
                            queryClient.invalidateQueries({ queryKey: ["transfers"] });
                            toast.success("Transfer marked as LOST");
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Failed to mark lost");
                          }
                        }}
                      >
                        Mark Lost
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {!trLoading && transfers?.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    No transfers yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {adjustEntry && (
        <AdjustModal open onClose={() => setAdjustEntry(null)} entry={adjustEntry} />
      )}
      {transferOpen && <TransferModal open onClose={() => setTransferOpen(false)} />}
    </div>
  );
}

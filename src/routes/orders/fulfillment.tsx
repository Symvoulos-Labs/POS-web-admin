import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ShoppingBag, Search } from "lucide-react";
import { toast } from "sonner";
import * as Dialog from "@radix-ui/react-dialog";
import { queryClient } from "@/router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fetchOrders,
  dispatchOrder,
  updateDeliveryStatus,
  cancelOrder,
  type Order,
} from "@/lib/api/orders";

function orderStatusVariant(status: string) {
  if (status === "PACKING") return "warning" as const;
  if (status === "OUT_FOR_DELIVERY") return "secondary" as const;
  if (status === "READY_FOR_PICKUP") return "default" as const;
  if (status === "COMPLETED" || status === "DELIVERED") return "success" as const;
  if (status === "CANCELLED") return "destructive" as const;
  return "outline" as const;
}

function DispatchModal({
  open,
  onClose,
  order,
}: {
  open: boolean;
  onClose: () => void;
  order: Order;
}) {
  const [courierName, setCourierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");

  const mut = useMutation({
    mutationFn: () => dispatchOrder(order.id, { courierName, trackingNumber }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success("Order dispatched");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
          <Dialog.Title className="mb-4 text-lg font-semibold">Assign & Dispatch</Dialog.Title>
          <p className="mb-4 text-sm text-muted-foreground">
            Order <strong>{order.id}</strong> — {order.customerName}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              mut.mutate();
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label htmlFor="courierName">Courier Name</Label>
              <Input
                id="courierName"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                placeholder="e.g. DHL Express"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tracking">Tracking Number</Label>
              <Input
                id="tracking"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="e.g. TRK-123456"
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={mut.isPending}>
                {mut.isPending ? "Dispatching…" : "Dispatch"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SkeletonRow() {
  return (
    <tr className="border-b border-border">
      {Array.from({ length: 7 }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 animate-pulse rounded bg-muted" />
        </td>
      ))}
    </tr>
  );
}

export function FulfillmentPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");
  const [dispatchOrder_, setDispatchOrder] = useState<Order | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["orders", statusFilter, typeFilter],
    queryFn: () =>
      fetchOrders({
        status: statusFilter || undefined,
        type: typeFilter || undefined,
      }),
  });

  const markReadyForPickup = useMutation({
    mutationFn: (orderId: string) =>
      updateDeliveryStatus(orderId, { status: "READY_FOR_PICKUP" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success("Marked as Ready for Pickup");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const markDelivered = useMutation({
    mutationFn: (orderId: string) =>
      updateDeliveryStatus(orderId, { status: "DELIVERED" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success("Marked as Delivered");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancel = useMutation({
    mutationFn: (orderId: string) => cancelOrder(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success("Order cancelled");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = data?.filter(
    (o) =>
      !search ||
      o.id.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <ShoppingBag className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">Order Fulfillment</h1>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by order ID or customer…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="PACKING">PACKING</option>
          <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
          <option value="READY_FOR_PICKUP">READY_FOR_PICKUP</option>
          <option value="COMPLETED">COMPLETED</option>
        </select>
        <select
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">All Types</option>
          <option value="HOME_DELIVERY">HOME_DELIVERY</option>
          <option value="STORE_PICKUP">STORE_PICKUP</option>
        </select>
      </div>

      {isError && (
        <div className="rounded-xl border border-destructive bg-destructive/10 p-4">
          <p className="text-sm text-destructive">Failed to load orders.</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-semibold">Order ID</th>
              <th className="px-4 py-3 text-left font-semibold">Customer</th>
              <th className="px-4 py-3 text-left font-semibold">Type</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-left font-semibold">Branch</th>
              <th className="px-4 py-3 text-left font-semibold">Created At</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
            {filtered?.map((order) => (
              <tr
                key={order.id}
                className="border-b border-border last:border-0 hover:bg-muted/30"
              >
                <td className="px-4 py-3 font-mono text-xs font-medium">{order.id}</td>
                <td className="px-4 py-3">{order.customerName}</td>
                <td className="px-4 py-3">
                  <Badge variant="outline">{order.type}</Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={orderStatusVariant(order.status)}>{order.status}</Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {order.branchName ?? order.branchId ?? "—"}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {new Date(order.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    {order.status === "PACKING" && order.type === "HOME_DELIVERY" && (
                      <Button
                        size="sm"
                        onClick={() => setDispatchOrder(order)}
                      >
                        Dispatch
                      </Button>
                    )}
                    {order.status === "PACKING" && order.type === "STORE_PICKUP" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markReadyForPickup.mutate(order.id)}
                        disabled={markReadyForPickup.isPending}
                      >
                        Mark Ready
                      </Button>
                    )}
                    {order.status === "OUT_FOR_DELIVERY" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markDelivered.mutate(order.id)}
                        disabled={markDelivered.isPending}
                      >
                        Mark Delivered
                      </Button>
                    )}
                    {order.status === "PACKING" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        onClick={() => cancel.mutate(order.id)}
                        disabled={cancel.isPending}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!isLoading && !isError && filtered?.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  No orders found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {dispatchOrder_ && (
        <DispatchModal
          open
          onClose={() => setDispatchOrder(null)}
          order={dispatchOrder_}
        />
      )}
    </div>
  );
}

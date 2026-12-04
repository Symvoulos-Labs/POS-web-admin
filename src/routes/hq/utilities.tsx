import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Droplets,
  Edit3,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Zap,
} from "lucide-react";
import { fetchBranches } from "@/lib/api/branches";
import {
  editUtilityBill,
  fetchUtilityBills,
  fetchUtilityBillSummary,
  revertUtilityBill,
  settleUtilityBill,
  softDeleteUtilityBill,
  type UtilityBillPayment,
} from "@/lib/api/utilities";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const lkr = (amount: number) =>
  `Rs ${Number(amount || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-LK", { dateStyle: "medium", timeStyle: "short" }) : "—";

export function UtilitiesPage() {
  const qc = useQueryClient();

  const [branchId, setBranchId] = useState("");
  const [utilityType, setUtilityType] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [includeDeleted, setIncludeDeleted] = useState(false);

  const [settleTarget, setSettleTarget] = useState<UtilityBillPayment | null>(null);
  const [extRef, setExtRef] = useState("");
  const [settleNotes, setSettleNotes] = useState("");

  const [editTarget, setEditTarget] = useState<UtilityBillPayment | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editRef, setEditRef] = useState("");
  const [editProvider, setEditProvider] = useState("");
  const [editCustName, setEditCustName] = useState("");
  const [editCustPhone, setEditCustPhone] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<UtilityBillPayment | null>(null);
  const [deleteReason, setDeleteReason] = useState("");

  const fromInstant = fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : undefined;
  const toInstant = toDate ? new Date(`${toDate}T23:59:59`).toISOString() : undefined;

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: fetchBranches,
  });

  const summaryQuery = useQuery({
    queryKey: ["utility-bills-summary", branchId, fromInstant, toInstant],
    queryFn: () => fetchUtilityBillSummary({ branchId: branchId || undefined, fromInstant, toInstant }),
  });

  const billsQuery = useQuery({
    queryKey: ["utility-bills", branchId, utilityType, status, q, fromInstant, toInstant, includeDeleted],
    queryFn: () =>
      fetchUtilityBills({
        branchId: branchId || undefined,
        utilityType: utilityType || undefined,
        status: status || undefined,
        q: q.trim() || undefined,
        fromInstant,
        toInstant,
        includeDeleted,
        size: 100,
      }),
  });

  const refreshAll = () => {
    void qc.invalidateQueries({ queryKey: ["utility-bills"] });
    void qc.invalidateQueries({ queryKey: ["utility-bills-summary"] });
  };

  const settleMut = useMutation({
    mutationFn: ({ id, externalReference, settlementNotes }: { id: string; externalReference?: string; settlementNotes?: string }) =>
      settleUtilityBill(id, { externalReference, settlementNotes }),
    onSuccess: () => {
      setSettleTarget(null);
      setExtRef("");
      setSettleNotes("");
      refreshAll();
    },
  });

  const revertMut = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes?: string }) => revertUtilityBill(id, { notes }),
    onSuccess: refreshAll,
  });

  const editMut = useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: { amount?: number; accountReference?: string; providerName?: string; customerName?: string; customerPhone?: string };
    }) => editUtilityBill(id, body),
    onSuccess: () => {
      setEditTarget(null);
      refreshAll();
    },
  });

  const deleteMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => softDeleteUtilityBill(id, { deleteReason: reason }),
    onSuccess: () => {
      setDeleteTarget(null);
      setDeleteReason("");
      refreshAll();
    },
  });

  const openEdit = (row: UtilityBillPayment) => {
    setEditTarget(row);
    setEditAmount(String(row.amount));
    setEditRef(row.accountReference);
    setEditProvider(row.providerName ?? "");
    setEditCustName(row.customerName ?? "");
    setEditCustPhone(row.customerPhone ?? "");
  };

  const summary = summaryQuery.data;
  const rows = billsQuery.data?.content ?? [];
  const branches = branchesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Utility Bills Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Monitor branch Water &amp; Electricity collections, settle external payments, and audit corrections.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={refreshAll}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-amber-600">Pending Settlement</p>
          <p className="mt-1 text-2xl font-bold">{lkr(summary?.pendingAmount ?? 0)}</p>
          <p className="text-xs text-muted-foreground">{summary?.pendingCount ?? 0} bill(s) awaiting payment</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-emerald-600">Paid / Settled</p>
          <p className="mt-1 text-2xl font-bold">{lkr(summary?.paidAmount ?? 0)}</p>
          <p className="text-xs text-muted-foreground">{summary?.paidCount ?? 0} bill(s) settled</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-cyan-700">Water Bills</p>
          <p className="mt-1 text-2xl font-bold">{lkr(summary?.waterAmount ?? 0)}</p>
          <p className="text-xs text-muted-foreground">{summary?.waterCount ?? 0} collection(s)</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-amber-700">Electricity Bills</p>
          <p className="mt-1 text-2xl font-bold">{lkr(summary?.electricityAmount ?? 0)}</p>
          <p className="text-xs text-muted-foreground">{summary?.electricityCount ?? 0} collection(s)</p>
        </div>
      </div>

      {/* Branch Breakdown */}
      {summary && summary.branches.length > 0 && (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold">Branch Breakdown</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Branch</th>
                  <th className="py-2 pr-4">Pending</th>
                  <th className="py-2 pr-4">Paid</th>
                  <th className="py-2 text-right">Total Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {summary.branches.map((b) => (
                  <tr key={b.branchId}>
                    <td className="py-2 pr-4 font-medium">{b.branchName}</td>
                    <td className="py-2 pr-4 text-amber-700">
                      {lkr(b.pendingAmount)} ({b.pendingCount})
                    </td>
                    <td className="py-2 pr-4 text-emerald-700">
                      {lkr(b.paidAmount)} ({b.paidCount})
                    </td>
                    <td className="py-2 text-right font-semibold">{lkr(b.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search account ref, order #, customer, phone..."
            className="h-9 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          value={branchId}
          onChange={(e) => setBranchId(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">All branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select
          value={utilityType}
          onChange={(e) => setUtilityType(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">All types</option>
          <option value="WATER">Water</option>
          <option value="ELECTRICITY">Electricity</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="PAID">Paid</option>
        </select>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="h-9 rounded-md border bg-background px-2.5 text-sm"
        />
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="h-9 rounded-md border bg-background px-2.5 text-sm"
        />
        <label className="flex items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={includeDeleted}
            onChange={(e) => setIncludeDeleted(e.target.checked)}
          />
          Include deleted
        </label>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Branch &amp; Order</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Account Ref</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status &amp; Settlement</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {!billsQuery.isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  No utility bill payments found.
                </td>
              </tr>
            )}
            {rows.map((row) => {
              const isWater = row.utilityType === "WATER";
              const isPaid = row.settlementStatus === "PAID";
              return (
                <tr key={row.id} className={row.deleted ? "bg-muted/40 opacity-70" : "hover:bg-muted/30"}>
                  <td className="px-4 py-3">
                    <div className="font-medium">{row.branchName || row.branchId}</div>
                    <div className="font-mono text-xs text-muted-foreground">{row.orderNumber || row.orderId}</div>
                    <div className="text-xs text-muted-foreground">{fmtDate(row.collectedAt)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary" className="gap-1">
                      {isWater ? <Droplets className="h-3 w-3 text-cyan-600" /> : <Zap className="h-3 w-3 text-amber-600" />}
                      {row.utilityType}
                    </Badge>
                    {row.providerName && <div className="mt-1 text-xs text-muted-foreground">{row.providerName}</div>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{row.accountReference}</td>
                  <td className="px-4 py-3">
                    <div>{row.customerName || "Walk-in"}</div>
                    <div className="text-xs text-muted-foreground">{row.customerPhone || "—"}</div>
                  </td>
                  <td className="px-4 py-3 font-semibold whitespace-nowrap">
                    {lkr(row.amount)}
                    <div className="text-[11px] font-normal text-muted-foreground">{row.paymentMethod}</div>
                  </td>
                  <td className="px-4 py-3">
                    {row.deleted ? (
                      <div>
                        <Badge variant="destructive">VOIDED</Badge>
                        {row.deleteReason && <div className="mt-1 text-xs text-destructive">{row.deleteReason}</div>}
                        {row.deletedBy && <div className="text-[11px] text-muted-foreground">By {row.deletedBy}</div>}
                      </div>
                    ) : isPaid ? (
                      <div>
                        <Badge className="bg-emerald-600 text-white">PAID</Badge>
                        {row.externalReference && (
                          <div className="mt-1 text-xs">Ref: {row.externalReference}</div>
                        )}
                        <div className="text-[11px] text-muted-foreground">
                          {fmtDate(row.settledAt)} · {row.settledByName || row.settledBy || "—"}
                        </div>
                      </div>
                    ) : (
                      <Badge variant="outline" className="border-amber-400 text-amber-700">
                        PENDING
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {!row.deleted && (
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {!isPaid ? (
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => {
                              setSettleTarget(row);
                              setExtRef("");
                              setSettleNotes("");
                            }}
                          >
                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Mark Paid
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const notes = window.prompt("Reason for reverting back to PENDING (optional):") ?? null;
                              if (notes === null) return;
                              revertMut.mutate({ id: row.id, notes: notes.trim() || undefined });
                            }}
                          >
                            <RotateCcw className="mr-1 h-3.5 w-3.5" /> Revert
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
                          <Edit3 className="mr-1 h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            setDeleteTarget(row);
                            setDeleteReason("");
                          }}
                        >
                          <Trash2 className="mr-1 h-3.5 w-3.5" /> Void
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mark Paid Modal */}
      {settleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              settleMut.mutate({
                id: settleTarget.id,
                externalReference: extRef.trim() || undefined,
                settlementNotes: settleNotes.trim() || undefined,
              });
            }}
            className="w-full max-w-md space-y-4 rounded-xl bg-background p-5 shadow-xl"
          >
            <h2 className="text-lg font-semibold">Mark Utility Bill Paid</h2>
            <p className="text-sm text-muted-foreground">
              {settleTarget.utilityType} · {settleTarget.accountReference} · {lkr(settleTarget.amount)}
            </p>
            <div>
              <label className="mb-1 block text-xs font-medium">External Payment Reference</label>
              <input
                value={extRef}
                onChange={(e) => setExtRef(e.target.value)}
                placeholder="Portal / bank receipt number"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Notes</label>
              <textarea
                rows={2}
                value={settleNotes}
                onChange={(e) => setSettleNotes(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setSettleTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={settleMut.isPending}>
                {settleMut.isPending ? "Saving..." : "Confirm Paid"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number(editAmount);
              if (!Number.isFinite(parsed) || parsed <= 0 || !editRef.trim()) return;
              editMut.mutate({
                id: editTarget.id,
                body: {
                  amount: parsed,
                  accountReference: editRef.trim(),
                  providerName: editProvider.trim(),
                  customerName: editCustName.trim(),
                  customerPhone: editCustPhone.trim(),
                },
              });
            }}
            className="w-full max-w-md space-y-3.5 rounded-xl bg-background p-5 shadow-xl"
          >
            <h2 className="text-lg font-semibold">Edit Utility Bill</h2>
            <div>
              <label className="mb-1 block text-xs font-medium">Amount (Rs) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Account Reference *</label>
              <input
                required
                value={editRef}
                onChange={(e) => setEditRef(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Provider / Biller</label>
              <input
                value={editProvider}
                onChange={(e) => setEditProvider(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium">Customer Name</label>
                <input
                  value={editCustName}
                  onChange={(e) => setEditCustName(e.target.value)}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Customer Phone</label>
                <input
                  value={editCustPhone}
                  onChange={(e) => setEditCustPhone(e.target.value)}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={editMut.isPending}>
                {editMut.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Void / Soft-Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              deleteMut.mutate({ id: deleteTarget.id, reason: deleteReason.trim() || undefined });
            }}
            className="w-full max-w-md space-y-4 rounded-xl bg-background p-5 shadow-xl"
          >
            <h2 className="text-lg font-semibold text-destructive">Void Utility Bill</h2>
            <p className="text-sm text-muted-foreground">
              Voiding <strong>{deleteTarget.accountReference}</strong> ({lkr(deleteTarget.amount)}) excludes it from active totals while preserving it for audit.
            </p>
            <div>
              <label className="mb-1 block text-xs font-medium">Reason for voiding</label>
              <input
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="e.g. Invalid account / duplicate entry"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={deleteMut.isPending}>
                {deleteMut.isPending ? "Voiding..." : "Confirm Void"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

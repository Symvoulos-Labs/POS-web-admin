import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CalendarClock, CircleDollarSign, ShieldAlert, ShieldCheck } from "lucide-react";
import {
  blockCustomerCredit,
  fetchCreditBlockHistory,
  fetchInstallments,
  fetchInstallmentStats,
  unblockCustomerCredit,
  type InstallmentAccount,
} from "@/lib/api/installments";
import { fetchBranches } from "@/lib/api/branches";
import { unwrapPage } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function lkr(amount: number) {
  return `Rs ${Number(amount || 0).toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function InstallmentsPage() {
  const queryClient = useQueryClient();
  const [branchId, setBranchId] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const [overdueOnly, setOverdueOnly] = useState<boolean>(false);
  const [selectedAccount, setSelectedAccount] = useState<InstallmentAccount | null>(null);
  const [historyCustomerId, setHistoryCustomerId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => fetchBranches(),
  });

  const statsQuery = useQuery({
    queryKey: ["installment-stats", branchId],
    queryFn: () => fetchInstallmentStats(branchId || undefined),
  });

  const installmentsQuery = useQuery({
    queryKey: ["installments", branchId, status, overdueOnly],
    queryFn: () =>
      fetchInstallments({
        branchId: branchId || undefined,
        status: status || undefined,
        overdueOnly: overdueOnly || undefined,
      }),
  });

  const historyQuery = useQuery({
    queryKey: ["credit-block-history", historyCustomerId],
    queryFn: () => fetchCreditBlockHistory(historyCustomerId!),
    enabled: Boolean(historyCustomerId),
  });

  const blockMutation = useMutation({
    mutationFn: ({ customerId, reason }: { customerId: string; reason: string }) =>
      blockCustomerCredit(customerId, reason),
    onSuccess: () => {
      setFeedback("Customer credit blocked.");
      queryClient.invalidateQueries({ queryKey: ["installments"] });
      queryClient.invalidateQueries({ queryKey: ["credit-block-history"] });
    },
    onError: (err: Error) => setFeedback(err.message),
  });

  const unblockMutation = useMutation({
    mutationFn: (customerId: string) => unblockCustomerCredit(customerId),
    onSuccess: () => {
      setFeedback("Customer credit unblocked.");
      queryClient.invalidateQueries({ queryKey: ["installments"] });
      queryClient.invalidateQueries({ queryKey: ["credit-block-history"] });
    },
    onError: (err: Error) => setFeedback(err.message),
  });

  const branches = unwrapPage(branchesQuery.data ?? []);
  const accounts = unwrapPage(installmentsQuery.data ?? []);
  const stats = statsQuery.data;

  const handleBlock = (account: InstallmentAccount) => {
    if (!account.customerId) return;
    const reason = window.prompt(
      `Enter reason to block credit for ${account.customerName}:`,
      "Overdue installment payments",
    );
    if (!reason?.trim()) return;
    blockMutation.mutate({ customerId: account.customerId, reason: reason.trim() });
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Installment Plans</h1>
          <p className="text-sm text-muted-foreground">
            Monitor branch credit accounts, overdue schedules, and customer credit blocks.
          </p>
        </div>
        {feedback && (
          <div className="rounded-md border bg-muted px-3 py-1.5 text-sm">{feedback}</div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Active Accounts</span>
            <CalendarClock className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold">{stats?.activeAccountsCount ?? "—"}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Total Outstanding</span>
            <CircleDollarSign className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {stats ? lkr(stats.totalOutstandingBalance) : "—"}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Overdue Accounts</span>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </div>
          <p className="mt-2 text-2xl font-bold text-destructive">
            {stats?.overdueAccountsCount ?? "—"}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Monthly Expected</span>
            <CircleDollarSign className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {stats ? lkr(stats.monthlyExpectedRecovery) : "—"}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
        <select
          value={branchId}
          onChange={(e) => setBranchId(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">All Branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="SETTLED">SETTLED</option>
          <option value="DEFAULTED">DEFAULTED</option>
        </select>

        <Button
          variant={overdueOnly ? "destructive" : "outline"}
          size="sm"
          onClick={() => setOverdueOnly((v) => !v)}
        >
          {overdueOnly ? "Showing Overdue Only" : "Overdue Only"}
        </Button>
      </div>

      {/* Accounts Table */}
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Branch</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Total Payable</th>
              <th className="px-4 py-3">Balance</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {installmentsQuery.isLoading && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                  Loading installment accounts...
                </td>
              </tr>
            )}
            {!installmentsQuery.isLoading && accounts.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                  No installment accounts match the current filters.
                </td>
              </tr>
            )}
            {accounts.map((acc) => (
              <tr key={acc.id} className="hover:bg-muted/30">
                <td className="px-4 py-3">
                  <p className="font-medium">{acc.customerName}</p>
                  <p className="text-xs text-muted-foreground">
                    {acc.customerIdNumber || "No ID"} · {acc.customerPhone || "No phone"}
                  </p>
                </td>
                <td className="px-4 py-3">{acc.branchName}</td>
                <td className="px-4 py-3">
                  {acc.months} mo · {acc.interestRate}%
                </td>
                <td className="px-4 py-3">{lkr(acc.totalPayable)}</td>
                <td className="px-4 py-3 font-semibold">{lkr(acc.balance)}</td>
                <td className="px-4 py-3">
                  <Badge variant={acc.status === "SETTLED" ? "secondary" : "default"}>
                    {acc.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedAccount(acc)}
                    >
                      Schedule ({acc.dues?.length ?? 0})
                    </Button>
                    {acc.customerId && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleBlock(acc)}
                        >
                          <ShieldAlert className="mr-1 h-3.5 w-3.5 text-destructive" />
                          Block
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => unblockMutation.mutate(acc.customerId!)}
                        >
                          <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                          Unblock
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setHistoryCustomerId(acc.customerId!)}
                        >
                          History
                        </Button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Schedule Modal */}
      {selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-xl border bg-background p-6 shadow-lg">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-semibold">
                  Repayment Schedule · {selectedAccount.customerName}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {selectedAccount.branchName} · Balance {lkr(selectedAccount.balance)}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSelectedAccount(null)}>
                Close
              </Button>
            </div>
            <table className="mt-4 w-full text-left text-sm">
              <thead className="border-b text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2">#</th>
                  <th className="py-2">Due Date</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Paid</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {selectedAccount.dues?.map((due) => (
                  <tr key={due.id}>
                    <td className="py-2">{due.sequence}</td>
                    <td className="py-2">{new Date(due.dueAt).toLocaleDateString()}</td>
                    <td className="py-2">{lkr(due.amount)}</td>
                    <td className="py-2">{lkr(due.paidAmount)}</td>
                    <td className="py-2">
                      <Badge variant={due.status === "PAID" ? "secondary" : "outline"}>
                        {due.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Credit Block History Modal */}
      {historyCustomerId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[80vh] w-full max-w-xl overflow-y-auto rounded-xl border bg-background p-6 shadow-lg">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold">Credit Block History</h2>
              <Button variant="ghost" size="sm" onClick={() => setHistoryCustomerId(null)}>
                Close
              </Button>
            </div>
            <div className="mt-4 space-y-3">
              {historyQuery.isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
              {!historyQuery.isLoading && (historyQuery.data?.length ?? 0) === 0 && (
                <p className="text-sm text-muted-foreground">No credit block history recorded.</p>
              )}
              {historyQuery.data?.map((entry) => (
                <div key={entry.id} className="rounded-lg border p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <Badge variant={entry.action === "BLOCK" ? "destructive" : "secondary"}>
                      {entry.action}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(entry.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {entry.reason && <p className="mt-1 text-xs">{entry.reason}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">
                    By {entry.actorRole} ({entry.actorId})
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

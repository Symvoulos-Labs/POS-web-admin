import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Building2, Plus, RefreshCw, Edit, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import * as Dialog from "@radix-ui/react-dialog";
import { queryClient } from "@/router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fetchBranches,
  createBranch,
  updateBranch,
  refreshBranchToken,
  type Branch,
  type CreateBranchRequest,
  type UpdateBranchRequest,
} from "@/lib/api/branches";

function isBranchActive(branch: Pick<Branch, "active" | "status">): boolean {
  if (typeof branch.active === "boolean") return branch.active;
  return branch.status === "ACTIVE";
}

function StatusBadge({ branch }: { branch: Pick<Branch, "active" | "status"> }) {
  if (branch.status === "MAINTENANCE") return <Badge variant="warning">MAINTENANCE</Badge>;
  if (isBranchActive(branch)) return <Badge variant="success">ACTIVE</Badge>;
  return <Badge variant="outline">INACTIVE</Badge>;
}

function SkeletonRow() {
  return (
    <tr className="border-b border-border">
      {Array.from({ length: 7 }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 w-full animate-pulse rounded bg-muted" />
        </td>
      ))}
    </tr>
  );
}

function BranchFormModal({
  open,
  onClose,
  branch,
}: {
  open: boolean;
  onClose: () => void;
  branch?: Branch;
}) {
  const [form, setForm] = useState<CreateBranchRequest>({
    id: branch?.id ?? "",
    name: branch?.name ?? "",
    address: branch?.address ?? "",
    phone: branch?.phone ?? "",
  });

  const createMut = useMutation({
    mutationFn: (data: CreateBranchRequest) => createBranch(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branches"] });
      toast.success("Branch created");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMut = useMutation({
    mutationFn: (data: UpdateBranchRequest) => updateBranch(branch!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branches"] });
      toast.success("Branch updated");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const isPending = createMut.isPending || updateMut.isPending;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (branch) {
      updateMut.mutate(form);
    } else {
      createMut.mutate(form);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
          <Dialog.Title className="mb-4 text-lg font-semibold">
            {branch ? "Edit Branch" : "Add Branch"}
          </Dialog.Title>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!branch && (
              <div className="space-y-1">
                <Label htmlFor="branchId">Branch ID</Label>
                <Input
                  id="branchId"
                  value={form.id}
                  onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                  placeholder="e.g. BRANCH-002"
                  required
                />
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving…" : "Save"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function TokenModal({
  open,
  onClose,
  token,
  isLoading,
}: {
  open: boolean;
  onClose: () => void;
  token: string | null;
  isLoading?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    if (!token) return;
    navigator.clipboard.writeText(token);
    setCopied(true);
    toast.success("Token copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && !isLoading && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
          <Dialog.Title className="mb-2 text-lg font-semibold">Branch Token</Dialog.Title>
          {isLoading || !token ? (
            <div className="flex items-center gap-3 py-6 text-sm text-muted-foreground">
              <RefreshCw className="size-4 animate-spin text-primary" />
              <span>Generating new branch token…</span>
            </div>
          ) : (
            <>
              <div className="mb-3 rounded-md border border-warning bg-warning-soft p-3 text-sm text-warning-foreground">
                ⚠ This token will not be shown again. Copy it now.
              </div>
              <div className="mb-4 flex items-center gap-2 rounded-md border border-border bg-muted p-3">
                <code className="flex-1 break-all font-mono text-xs">{token}</code>
                <button
                  onClick={handleCopy}
                  className="shrink-0 text-muted-foreground hover:text-foreground"
                >
                  {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
                </button>
              </div>
            </>
          )}
          <div className="flex justify-end">
            <Button onClick={onClose} disabled={isLoading}>
              Done
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function BranchesPage() {
  const [addOpen, setAddOpen] = useState(false);
  const [editBranch, setEditBranch] = useState<Branch | null>(null);
  const [tokenModal, setTokenModal] = useState<string | null>(null);
  const [tokenModalOpen, setTokenModalOpen] = useState(false);

  const { data: branches, isLoading, isError, refetch } = useQuery({
    queryKey: ["branches"],
    queryFn: fetchBranches,
  });

// Optimistically update branch status in cache for instant UI feedback
  const toggleStatus = useMutation({
    mutationFn: (branch: Branch) => {
      const nextActive = !isBranchActive(branch);
      return updateBranch(branch.id, {
        active: nextActive,
        status: nextActive ? "ACTIVE" : "INACTIVE",
      });
    },
    // Optimistic update
    onMutate: async (branch: Branch) => {
      await queryClient.cancelQueries({ queryKey: ["branches"] });
      const previous = queryClient.getQueryData<Branch[]>(["branches"]);
      const nextActive = !isBranchActive(branch);
      if (previous) {
        queryClient.setQueryData<Branch[]>(["branches"], previous.map((b) =>
          b.id === branch.id
            ? { ...b, active: nextActive, status: nextActive ? "ACTIVE" : "INACTIVE" }
            : b,
        ));
      }
      return { previous };
    },
    onError: (err, _branch, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["branches"], context.previous);
      }
      toast.error((err as Error).message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branches"] });
    },
  });

  const refreshToken = useMutation({
    mutationFn: (id: string) => refreshBranchToken(id),
    onSuccess: (data) => {
      const token = data.token ?? data.branchToken;
      if (token) {
        setTokenModal(token);
      } else {
        setTokenModalOpen(false);
        toast.error("No token returned from server");
      }
    },
    onError: (e: Error) => {
      setTokenModalOpen(false);
      toast.error(e.message);
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Building2 className="size-6 text-primary" />
          <h1 className="text-2xl font-bold">Branches</h1>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="size-4" />
          Add Branch
        </Button>
      </div>

      {isError && (
        <div className="rounded-xl border border-destructive bg-destructive/10 p-4">
          <p className="text-sm text-destructive">Failed to load branches.</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-semibold">Branch ID</th>
              <th className="px-4 py-3 text-left font-semibold">Name</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-left font-semibold">Address</th>
              <th className="px-4 py-3 text-left font-semibold">Phone</th>
              <th className="px-4 py-3 text-left font-semibold">Created At</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)}
            {branches?.map((b) => (
              <tr key={b.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3 font-mono text-xs">{b.id}</td>
                <td className="px-4 py-3 font-medium">{b.name}</td>
                <td className="px-4 py-3">
                  <StatusBadge branch={b} />
                </td>
                <td className="px-4 py-3 text-muted-foreground">{b.address}</td>
                <td className="px-4 py-3 text-muted-foreground">{b.phone}</td>
                <td className="px-4 py-3 text-muted-foreground">{new Date(b.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditBranch(b)}
                      title="Edit"
                    >
                      <Edit className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleStatus.mutate(b)}
                      title={isBranchActive(b) ? "Deactivate" : "Activate"}
                    >
                      {isBranchActive(b) ? "⏸" : "▶"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setTokenModal(null);
                        setTokenModalOpen(true);
                        refreshToken.mutate(b.id);
                      }}
                      title="Refresh Token"
                    >
                      <RefreshCw className="size-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {!isLoading && !isError && branches?.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  No branches found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <BranchFormModal open={addOpen} onClose={() => setAddOpen(false)} />
      {editBranch && (
        <BranchFormModal
          open
          onClose={() => setEditBranch(null)}
          branch={editBranch}
        />
      )}
      <TokenModal
        open={tokenModalOpen}
        token={tokenModal}
        isLoading={refreshToken.isPending}
        onClose={() => {
          setTokenModal(null);
          setTokenModalOpen(false);
        }}
      />
    </div>
  );
}

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Users, Plus, Search, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import * as Dialog from "@radix-ui/react-dialog";
import { queryClient } from "@/router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fetchUsers,
  createUser,
  updateUser,
  deleteUser,
  resetPassword,
  setPin,
  type AdminUser,
  type CreateUserRequest,
  type UserRole,
} from "@/lib/api/users";
import { fetchBranches } from "@/lib/api/branches";

const BRANCH_ROLES: UserRole[] = ["BRANCH_MANAGER", "STORE_KEEPER", "CASHIER"];
const ALL_ROLES: UserRole[] = ["SUPER_ADMIN", "HQ_ADMIN", "BRANCH_MANAGER", "STORE_KEEPER", "CASHIER"];

function PasswordInput(props: React.ComponentProps<"input">) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        className="pr-10"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function roleBadgeVariant(role: UserRole) {
  if (role === "SUPER_ADMIN") return "default" as const;
  if (role === "HQ_ADMIN") return "secondary" as const;
  if (role === "BRANCH_MANAGER") return "warning" as const;
  return "outline" as const;
}

function UserFormModal({
  open,
  onClose,
  user,
}: {
  open: boolean;
  onClose: () => void;
  user?: AdminUser;
}) {
  const [form, setForm] = useState<CreateUserRequest>({
    username: user?.username ?? "",
    password: "",
    fullName: user?.fullName ?? "",
    role: user?.role ?? "CASHIER",
    branchId: user?.branchId ?? undefined,
    pin: "",
  });

  const { data: branches } = useQuery({
    queryKey: ["branches"],
    queryFn: fetchBranches,
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("User deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const needsBranch = BRANCH_ROLES.includes(form.role);

  const createMut = useMutation({
    mutationFn: (data: CreateUserRequest) => createUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("User created");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMut = useMutation({
    mutationFn: () =>
      updateUser(user!.id, {
        fullName: form.fullName,
        role: form.role,
        branchId: needsBranch ? (form.branchId ?? null) : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("User updated");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const isPending = createMut.isPending || updateMut.isPending;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (user) updateMut.mutate();
    else
      createMut.mutate({
        ...form,
        pin: form.pin?.trim() ? form.pin.trim() : undefined,
      });
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
          <Dialog.Title className="mb-4 text-lg font-semibold">
            {user ? "Edit User" : "Add User"}
          </Dialog.Title>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!user && (
              <div className="space-y-1">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={form.username}
                  onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                  required
                />
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                required
              />
            </div>
            {!user && (
              <div className="space-y-1">
                <Label htmlFor="password">Password</Label>
                <PasswordInput
                  id="password"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  required
                />
              </div>
            )}
            {!user && (
              <div className="space-y-1">
                <Label htmlFor="pin">PIN (optional, 4–6 characters)</Label>
                <Input
                  id="pin"
                  type="password"
                  inputMode="numeric"
                  minLength={4}
                  maxLength={6}
                  placeholder="4–6 digits"
                  value={form.pin ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, pin: e.target.value }))}
                />
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="role">Role</Label>
              <select
                id="role"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.role}
                onChange={(e) =>
                  setForm((f) => ({ ...f, role: e.target.value as UserRole, branchId: undefined }))
                }
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            {needsBranch && (
              <div className="space-y-1">
                <Label htmlFor="branchId">Branch</Label>
                <select
                  id="branchId"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={form.branchId ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, branchId: e.target.value }))}
                  required
                >
                  <option value="">Select branch…</option>
                  {branches?.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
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

function ResetPasswordModal({
  open,
  onClose,
  user,
}: {
  open: boolean;
  onClose: () => void;
  user: AdminUser;
}) {
  const [newPassword, setNewPassword] = useState("");

  const mut = useMutation({
    mutationFn: () => resetPassword(user.id, { newPassword }),
    onSuccess: () => {
      toast.success("Password reset successfully");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
          <Dialog.Title className="mb-4 text-lg font-semibold">Reset Password</Dialog.Title>
          <p className="mb-4 text-sm text-muted-foreground">
            Reset password for <strong>{user.fullName}</strong>.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              mut.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-1">
              <Label htmlFor="newPassword">New Password</Label>
              <PasswordInput
                id="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={mut.isPending}>
                {mut.isPending ? "Resetting…" : "Reset Password"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SetPinModal({
  open,
  onClose,
  user,
}: {
  open: boolean;
  onClose: () => void;
  user: AdminUser;
}) {
  const [pin, setPinValue] = useState("");
  const [confirm, setConfirm] = useState("");

  const mut = useMutation({
    mutationFn: () => setPin(user.id, { pin }),
    onSuccess: () => {
      toast.success(`PIN set for ${user.fullName}`);
      setPinValue("");
      setConfirm("");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const mismatch = confirm.length > 0 && pin !== confirm;
  const invalid = pin.length > 0 && !/^\d{4,6}$/.test(pin);

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
          <Dialog.Title className="mb-1 text-lg font-semibold">Set PIN</Dialog.Title>
          <p className="mb-4 text-sm text-muted-foreground">
            Set a numeric PIN for <strong>{user.fullName}</strong>. 4–6 digits.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!mismatch && !invalid) mut.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-1">
              <Label htmlFor="setPinNew">New PIN</Label>
              <Input
                id="setPinNew"
                type="password"
                inputMode="numeric"
                minLength={4}
                maxLength={6}
                placeholder="4–6 digits"
                value={pin}
                onChange={(e) => setPinValue(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
              />
              {invalid && <p className="text-xs text-destructive">PIN must be 4–6 digits.</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="setPinConfirm">Confirm PIN</Label>
              <Input
                id="setPinConfirm"
                type="password"
                inputMode="numeric"
                minLength={4}
                maxLength={6}
                placeholder="Re-enter PIN"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
              />
              {mismatch && <p className="text-xs text-destructive">PINs do not match.</p>}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={mut.isPending || mismatch || invalid || pin.length < 4}>
                {mut.isPending ? "Saving…" : "Set PIN"}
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
      {Array.from({ length: 6 }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 w-full animate-pulse rounded bg-muted" />
        </td>
      ))}
    </tr>
  );
}

export function UsersPage() {
  const [addOpen, setAddOpen] = useState(false);
  const [editUser, setEditUser] = useState<AdminUser | null>(null);
  const [resetUser, setResetUser] = useState<AdminUser | null>(null);
  const [pinUser, setPinUser] = useState<AdminUser | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["users"],
    queryFn: fetchUsers,
  });

  const { data: branches } = useQuery({
    queryKey: ["branches"],
    queryFn: fetchBranches,
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("User deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Optimistically update user active status in cache for immediate UI feedback
  const toggleActive = useMutation({
    mutationFn: (u: AdminUser) => updateUser(u.id, { active: !u.active }),
    // Optimistic update
    onMutate: async (u: AdminUser) => {
      await queryClient.cancelQueries({ queryKey: ["users"] });
      const previous = queryClient.getQueryData<AdminUser[]>(["users"]);
      if (previous) {
        queryClient.setQueryData<AdminUser[]>(["users"],
          previous.map((user) =>
            user.id === u.id ? { ...user, active: !u.active } : user,
          ),
        );
      }
      return { previous };
    },
    onError: (err, _u, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["users"], context.previous);
      }
      toast.error((err as Error).message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });

  const branchMap = Object.fromEntries(branches?.map((b) => [b.id, b.name]) ?? []);

  const filtered = data?.filter((u) => {
    const matchSearch =
      !search ||
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase());
    const matchRole = !roleFilter || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Users className="size-6 text-primary" />
          <h1 className="text-2xl font-bold">Staff & Users</h1>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="size-4" />
          Add User
        </Button>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by name or username…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as UserRole | "")}
        >
          <option value="">All Roles</option>
          {ALL_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {isError && (
        <div className="rounded-xl border border-destructive bg-destructive/10 p-4">
          <p className="text-sm text-destructive">Failed to load users.</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-semibold">Full Name</th>
              <th className="px-4 py-3 text-left font-semibold">Username</th>
              <th className="px-4 py-3 text-left font-semibold">Role</th>
              <th className="px-4 py-3 text-left font-semibold">Branch</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)}
            {filtered?.map((u) => (
              <tr key={u.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3 font-medium">{u.fullName}</td>
                <td className="px-4 py-3 text-muted-foreground">{u.username}</td>
                <td className="px-4 py-3">
                  <Badge variant={roleBadgeVariant(u.role)}>{u.role}</Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {u.branchId ? (branchMap[u.branchId] ?? u.branchId) : "HQ"}
                </td>
                <td className="px-4 py-3">
                  {u.active ? (
                    <Badge variant="success">Active</Badge>
                  ) : (
                    <Badge variant="outline">Inactive</Badge>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditUser(u)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleActive.mutate(u)}
                    >
                      {u.active ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setResetUser(u)}
                    >
                      Reset Pwd
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setPinUser(u)}
                    >
                      Set PIN
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      disabled={deleteMut.isPending}
                      onClick={() => {
                        if (window.confirm(`Delete user "${u.username}"?`)) {
                          deleteMut.mutate(u.id);
                        }
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {!isLoading && !isError && filtered?.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {addOpen && <UserFormModal open onClose={() => setAddOpen(false)} />}
      {editUser && (
        <UserFormModal open onClose={() => setEditUser(null)} user={editUser} />
      )}
      {resetUser && (
        <ResetPasswordModal open onClose={() => setResetUser(null)} user={resetUser} />
      )}
      {pinUser && (
        <SetPinModal open onClose={() => setPinUser(null)} user={pinUser} />
      )}
    </div>
  );
}

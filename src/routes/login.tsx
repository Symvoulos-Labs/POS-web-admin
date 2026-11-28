import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, Shield } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/api";
import { saveAuth, extractRoles, normalizeAdminRole } from "@/lib/auth";

export function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await login({ username, password });
      const tokenRoles = extractRoles(res.token);
      const fallbackRole = res.role ? normalizeAdminRole(res.role) : null;
      const roles =
        tokenRoles.length > 0
          ? tokenRoles
          : fallbackRole
            ? [fallbackRole]
            : [];
      if (roles.length === 0) {
        toast.error("Access denied. This portal is for HQ & Super Admin staff only.");
        return;
      }
      saveAuth({
        id: res.userId,
        username: res.username,
        fullName: res.fullName,
        roles,
        token: res.token,
      });
      await navigate({ to: "/" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-5 rounded-2xl border border-border bg-card p-8 shadow-card"
      >
        <div className="flex items-center gap-3">
          <Shield className="size-8 text-primary" />
          <div>
            <h1 className="text-xl font-bold leading-tight">Admin Portal</h1>
            <p className="text-xs text-muted-foreground">KIT Electronics HQ</p>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Restricted to <span className="font-medium text-foreground">Super Admin</span> and{" "}
          <span className="font-medium text-foreground">HQ Admin</span> staff.
        </p>

        <div className="space-y-1.5">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            type="text"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <Button type="submit" className="w-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />}
          Sign in
        </Button>
      </form>
    </div>
  );
}

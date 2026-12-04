import { useState } from "react";
import { Link, Outlet, useMatchRoute } from "@tanstack/react-router";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  FileText,
  LayoutDashboard,
  LogOut,
  Package,
  PackageSearch,
  Radio,
  Settings,
  ShoppingBag,
  Tag,
  TriangleAlert,
  BarChart3,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getAuth, clearAuth, isSuperAdmin, type AdminRole } from "@/lib/auth";

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  requiredRole?: AdminRole;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Super Admin",
    items: [
      { label: "Branches", to: "/super-admin/branches", icon: <Building2 />, requiredRole: "ROLE_SUPER_ADMIN" },
      { label: "Sync Monitor", to: "/super-admin/sync-monitor", icon: <Radio />, requiredRole: "ROLE_SUPER_ADMIN" },
    ],
  },
  {
    title: "HQ",
    items: [
      { label: "Catalog", to: "/hq/catalog", icon: <LayoutDashboard /> },
      { label: "Inventory", to: "/hq/inventory", icon: <Package /> },
      { label: "Pricing", to: "/hq/pricing", icon: <Tag /> },
      { label: "Installments", to: "/hq/installments", icon: <BarChart3 /> },
      { label: "Utility Bills", to: "/hq/utilities", icon: <Droplets /> },
      { label: "Staff & Users", to: "/hq/users", icon: <Users /> },
    ],
  },
  {
    title: "Orders",
    items: [
      { label: "Payment Slips", to: "/orders/slips", icon: <FileText /> },
      { label: "Fulfillment", to: "/orders/fulfillment", icon: <ShoppingBag /> },
    ],
  },
];

function roleBadgeVariant(role: AdminRole) {
  return role === "ROLE_SUPER_ADMIN" ? "default" : "secondary";
}

function roleBadgeLabel(role: AdminRole) {
  return role === "ROLE_SUPER_ADMIN" ? "Super Admin" : "HQ Admin";
}

export function AdminShell() {
  const auth = getAuth();
  const matchRoute = useMatchRoute();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    clearAuth();
    window.location.href = "/login";
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside
        className={cn(
          "flex flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-200",
          collapsed ? "w-14" : "w-56",
        )}
      >
        {/* Logo / collapse toggle */}
        <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-3">
          {!collapsed && (
            <span className="truncate text-sm font-semibold text-sidebar-primary">
              KIT Electronics
            </span>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="ml-auto rounded-md p-1 text-sidebar-foreground hover:bg-sidebar-accent"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter(
              (item) =>
                !item.requiredRole ||
                (auth?.roles ?? []).includes(item.requiredRole),
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title} className="mb-4">
                {!collapsed && (
                  <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.title}
                  </p>
                )}
                {visibleItems.map((item) => {
                  const active = !!matchRoute({ to: item.to, fuzzy: true });
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        active
                          ? "bg-sidebar-accent text-sidebar-primary"
                          : "text-sidebar-foreground",
                        collapsed && "justify-center",
                      )}
                      title={collapsed ? item.label : undefined}
                    >
                      <span className="size-4 shrink-0">{item.icon}</span>
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <Separator className="bg-sidebar-border" />

        {/* User info + logout */}
        <div className="p-3">
          {!collapsed && auth && (
            <div className="mb-2 space-y-1">
              <p className="truncate text-xs font-semibold">{auth.fullName}</p>
              <div className="flex flex-wrap gap-1">
                {auth.roles.map((r) => (
                  <Badge key={r} variant={roleBadgeVariant(r)} className="text-[10px] px-1.5 py-0">
                    {roleBadgeLabel(r)}
                  </Badge>
                ))}
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            size={collapsed ? "icon" : "sm"}
            className={cn(
              "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              !collapsed && "w-full justify-start",
            )}
            onClick={handleLogout}
            title="Logout"
          >
            <LogOut className="size-4" />
            {!collapsed && "Logout"}
          </Button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top navigation bar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-6">
          <div className="flex items-center gap-2">
            <PackageSearch className="size-5 text-primary" />
            <span className="text-sm font-semibold">Admin Portal</span>
          </div>
          {auth && !isSuperAdmin(auth) && (
            <Badge variant="secondary" className="text-xs">
              HQ Admin
            </Badge>
          )}
          {auth && isSuperAdmin(auth) && (
            <Badge variant="default" className="text-xs">
              Super Admin
            </Badge>
          )}
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

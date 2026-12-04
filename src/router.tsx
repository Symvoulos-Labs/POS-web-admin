import { createRouter, createRootRoute, createRoute, redirect, Outlet } from "@tanstack/react-router";
import { QueryClient } from "@tanstack/react-query";
import { getAuth, isSuperAdmin, hasRole } from "./lib/auth";
import { LoginPage } from "./routes/login";
import { AdminShell } from "./components/layout/AdminShell";
import { BranchesPage } from "./routes/super-admin/branches";
import { SyncMonitorPage } from "./routes/super-admin/sync-monitor";
import { DeadLetterPage } from "./routes/super-admin/dead-letter";
import { SettingsPage } from "./routes/super-admin/settings";
import { CatalogPage } from "./routes/hq/catalog";
import { InventoryPage } from "./routes/hq/inventory";
import { ReportsPage } from "./routes/hq/reports";
import { UsersPage } from "./routes/hq/users";
import { PricingPage } from "./routes/hq/pricing";
import { InstallmentsPage } from "./routes/hq/installments";
import { UtilitiesPage } from "./routes/hq/utilities";
import { SlipsPage } from "./routes/orders/slips";
import { FulfillmentPage } from "./routes/orders/fulfillment";

/** Root route — no layout of its own, children render directly. */
const rootRoute = createRootRoute({
  component: Outlet,
});

/** /login — public, redirect to / if already logged in. */
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  beforeLoad: () => {
    const auth = getAuth();
    if (auth) throw redirect({ to: "/" });
  },
  component: LoginPage,
});

/** / — redirect to the first accessible dashboard. */
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    if (!getAuth()) throw redirect({ to: "/login" });
    const auth = getAuth();
    if (isSuperAdmin(auth)) throw redirect({ to: "/super-admin/branches" });
    throw redirect({ to: "/hq/catalog" });
  },
  component: () => null,
});

/** Authenticated shell — wraps all protected routes. */
const authenticatedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "authenticated",
  beforeLoad: () => {
    if (!getAuth()) throw redirect({ to: "/login" });
  },
  component: AdminShell,
});

/** ---- Super-Admin routes (/super-admin/**) — ROLE_SUPER_ADMIN only ---- */
const superAdminRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: "/super-admin",
  beforeLoad: () => {
    if (!isSuperAdmin(getAuth())) throw redirect({ to: "/hq/catalog" });
  },
  component: Outlet,
});

const branchesRoute = createRoute({
  getParentRoute: () => superAdminRoute,
  path: "/branches",
  component: BranchesPage,
});

const syncMonitorRoute = createRoute({
  getParentRoute: () => superAdminRoute,
  path: "/sync-monitor",
  component: SyncMonitorPage,
});

const deadLetterRoute = createRoute({
  getParentRoute: () => superAdminRoute,
  path: "/dead-letter",
  component: DeadLetterPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => superAdminRoute,
  path: "/settings",
  component: SettingsPage,
});

/** ---- HQ routes (/hq/**) — ROLE_SUPER_ADMIN | ROLE_HQ_ADMIN ---- */
const hqRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: "/hq",
  beforeLoad: () => {
    const auth = getAuth();
    if (!hasRole(auth, "ROLE_SUPER_ADMIN", "ROLE_HQ_ADMIN"))
      throw redirect({ to: "/login" });
  },
  component: Outlet,
});

const catalogRoute = createRoute({
  getParentRoute: () => hqRoute,
  path: "/catalog",
  component: CatalogPage,
});

const inventoryRoute = createRoute({
  getParentRoute: () => hqRoute,
  path: "/inventory",
  component: InventoryPage,
});

const reportsRoute = createRoute({
  getParentRoute: () => hqRoute,
  path: "/reports",
  component: ReportsPage,
});

const usersRoute = createRoute({
  getParentRoute: () => hqRoute,
  path: "/users",
  component: UsersPage,
});

const pricingRoute = createRoute({
  getParentRoute: () => hqRoute,
  path: "/pricing",
  component: PricingPage,
});

const installmentsRoute = createRoute({
  getParentRoute: () => hqRoute,
  path: "/installments",
  component: InstallmentsPage,
});

const utilitiesRoute = createRoute({
  getParentRoute: () => hqRoute,
  path: "/utilities",
  component: UtilitiesPage,
});

/** ---- Orders routes (/orders/**) — ROLE_SUPER_ADMIN | ROLE_HQ_ADMIN ---- */
const ordersRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: "/orders",
  beforeLoad: () => {
    const auth = getAuth();
    if (!hasRole(auth, "ROLE_SUPER_ADMIN", "ROLE_HQ_ADMIN"))
      throw redirect({ to: "/login" });
  },
  component: Outlet,
});

const slipsRoute = createRoute({
  getParentRoute: () => ordersRoute,
  path: "/slips",
  component: SlipsPage,
});

const fulfillmentRoute = createRoute({
  getParentRoute: () => ordersRoute,
  path: "/fulfillment",
  component: FulfillmentPage,
});

/** Assembled route tree */
const routeTree = rootRoute.addChildren([
  loginRoute,
  indexRoute,
  authenticatedRoute.addChildren([
    superAdminRoute.addChildren([
      branchesRoute,
      syncMonitorRoute,
      deadLetterRoute,
      settingsRoute,
    ]),
    hqRoute.addChildren([
      catalogRoute,
      inventoryRoute,
      reportsRoute,
      usersRoute,
      pricingRoute,
      installmentsRoute,
      utilitiesRoute,
    ]),
    ordersRoute.addChildren([slipsRoute, fulfillmentRoute]),
  ]),
]);

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

export const router = createRouter({
  routeTree,
  basepath: import.meta.env.BASE_URL,
  context: {},
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

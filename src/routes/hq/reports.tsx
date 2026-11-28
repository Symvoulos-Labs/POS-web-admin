import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Download } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fetchBranchSalesSummary,
  fetchPnLReport,
  fetchAbcAnalysis,
  fetchVatSummary,
  type AbcItem,
} from "@/lib/api/reports";

function defaultDateRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function exportCsv(headers: string[], rows: (string | number)[][], filename: string) {
  const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function abcBadge(tier: AbcItem["tier"]) {
  if (tier === "A") return <Badge variant="success">A</Badge>;
  if (tier === "B") return <Badge variant="warning">B</Badge>;
  return <Badge variant="outline">C</Badge>;
}

export function ReportsPage() {
  const [range, setRange] = useState(defaultDateRange);

  const salesQuery = useQuery({
    queryKey: ["reports-sales", range],
    queryFn: () => fetchBranchSalesSummary(range),
  });

  const pnlQuery = useQuery({
    queryKey: ["reports-pnl", range],
    queryFn: () => fetchPnLReport(range),
  });

  const abcQuery = useQuery({
    queryKey: ["reports-abc", range],
    queryFn: () => fetchAbcAnalysis(range),
  });

  const vatQuery = useQuery({
    queryKey: ["reports-vat", range],
    queryFn: () => fetchVatSummary(range),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <BarChart3 className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">HQ Reports</h1>
      </div>
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
        Aggregated P&L, ABC analysis, and VAT summary endpoints are slated for backend implementation in{" "}
        <code className="font-mono text-xs">research/todo/missing-backend-endpoints.md</code>.
      </div>

      {/* Date range picker */}
      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-border bg-card p-4 shadow-card">
        <div className="space-y-1">
          <Label htmlFor="from">From</Label>
          <Input
            id="from"
            type="date"
            value={range.from}
            onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to">To</Label>
          <Input
            id="to"
            type="date"
            value={range.to}
            onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
          />
        </div>
      </div>

      {/* 1. Multi-Branch Benchmark */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Multi-Branch Revenue Benchmark</h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              exportCsv(
                ["Branch", "Revenue", "Orders", "Avg Order"],
                salesQuery.data?.map((r) => [r.branchName, r.totalRevenue, r.orderCount, r.avgOrderValue]) ?? [],
                "branch-sales.csv",
              )
            }
          >
            <Download className="size-3.5" />
            Export CSV
          </Button>
        </div>
        {salesQuery.isLoading ? (
          <div className="h-48 animate-pulse rounded bg-muted" />
        ) : salesQuery.data?.length ? (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={salesQuery.data} margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="branchName" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="totalRevenue" name="Revenue" fill="hsl(var(--primary))" radius={4} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">No data for this period.</p>
        )}
      </div>

      {/* 2. Enterprise P&L */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Enterprise P&L</h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              exportCsv(
                ["Period", "Revenue", "COGS", "Gross Profit", "Margin %"],
                pnlQuery.data?.map((r) => [r.period, r.revenue, r.cogs, r.grossProfit, r.grossMarginPct]) ?? [],
                "pnl.csv",
              )
            }
          >
            <Download className="size-3.5" />
            Export CSV
          </Button>
        </div>
        {pnlQuery.isLoading ? (
          <div className="h-24 animate-pulse rounded bg-muted" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="py-2 text-left font-semibold">Period</th>
                <th className="py-2 text-right font-semibold">Revenue</th>
                <th className="py-2 text-right font-semibold">COGS</th>
                <th className="py-2 text-right font-semibold">Gross Profit</th>
                <th className="py-2 text-right font-semibold">Margin %</th>
              </tr>
            </thead>
            <tbody>
              {pnlQuery.data?.map((r) => (
                <tr key={r.period} className="border-b border-border last:border-0">
                  <td className="py-2">{r.period}</td>
                  <td className="py-2 text-right">{r.revenue.toFixed(2)}</td>
                  <td className="py-2 text-right">{r.cogs.toFixed(2)}</td>
                  <td className="py-2 text-right font-semibold">{r.grossProfit.toFixed(2)}</td>
                  <td className="py-2 text-right">
                    <Badge variant={r.grossMarginPct >= 20 ? "success" : "warning"}>
                      {r.grossMarginPct.toFixed(1)}%
                    </Badge>
                  </td>
                </tr>
              ))}
              {!pnlQuery.isLoading && !pnlQuery.data?.length && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-muted-foreground">
                    No P&L data for this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* 3. ABC Analysis */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">ABC Analysis</h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              exportCsv(
                ["Product", "Revenue Contribution", "Cumulative %", "Tier"],
                abcQuery.data?.map((r) => [r.title, r.revenueContribution, r.cumulativePct, r.tier]) ?? [],
                "abc-analysis.csv",
              )
            }
          >
            <Download className="size-3.5" />
            Export CSV
          </Button>
        </div>
        {abcQuery.isLoading ? (
          <div className="h-32 animate-pulse rounded bg-muted" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="py-2 text-left font-semibold">Product</th>
                <th className="py-2 text-right font-semibold">Revenue</th>
                <th className="py-2 text-right font-semibold">Cumulative %</th>
                <th className="py-2 text-center font-semibold">Tier</th>
              </tr>
            </thead>
            <tbody>
              {abcQuery.data?.map((item) => (
                <tr key={item.productId} className="border-b border-border last:border-0">
                  <td className="py-2">{item.title}</td>
                  <td className="py-2 text-right">{item.revenueContribution.toFixed(2)}</td>
                  <td className="py-2 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-2 rounded-full bg-primary"
                          style={{ width: `${Math.min(item.cumulativePct, 100)}%` }}
                        />
                      </div>
                      <span className="text-xs">{item.cumulativePct.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className="py-2 text-center">{abcBadge(item.tier)}</td>
                </tr>
              ))}
              {!abcQuery.isLoading && !abcQuery.data?.length && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-muted-foreground">
                    No ABC data.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* 4. VAT Summary */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">VAT Summary</h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              exportCsv(
                ["Period", "Gross Sales", "VAT Collected", "VAT Rate"],
                vatQuery.data?.map((r) => [r.period, r.grossSales, r.vatCollected, r.vatRate]) ?? [],
                "vat-summary.csv",
              )
            }
          >
            <Download className="size-3.5" />
            Export CSV
          </Button>
        </div>
        {vatQuery.isLoading ? (
          <div className="h-24 animate-pulse rounded bg-muted" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="py-2 text-left font-semibold">Period</th>
                <th className="py-2 text-right font-semibold">Gross Sales</th>
                <th className="py-2 text-right font-semibold">VAT Collected</th>
                <th className="py-2 text-right font-semibold">VAT Rate</th>
              </tr>
            </thead>
            <tbody>
              {vatQuery.data?.map((r) => (
                <tr key={r.period} className="border-b border-border last:border-0">
                  <td className="py-2">{r.period}</td>
                  <td className="py-2 text-right">{r.grossSales.toFixed(2)}</td>
                  <td className="py-2 text-right font-semibold">{r.vatCollected.toFixed(2)}</td>
                  <td className="py-2 text-right">{r.vatRate}%</td>
                </tr>
              ))}
              {!vatQuery.isLoading && !vatQuery.data?.length && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-muted-foreground">
                    No VAT data.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

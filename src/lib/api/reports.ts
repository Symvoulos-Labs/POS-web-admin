import { adminGet } from "../api";

export interface BranchSalesSummary {
  branchId: string;
  branchName: string;
  totalRevenue: number;
  orderCount: number;
  avgOrderValue: number;
}

export interface PnLReport {
  period: string;
  revenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPct: number;
}

export interface AbcItem {
  productId: string;
  title: string;
  revenueContribution: number;
  cumulativePct: number;
  tier: "A" | "B" | "C";
}

export interface VatSummary {
  period: string;
  grossSales: number;
  vatCollected: number;
  vatRate: number;
}

export interface ReportParams {
  from: string;
  to: string;
}

function buildQuery(params: ReportParams): string {
  return `?from=${params.from}&to=${params.to}`;
}

export function fetchBranchSalesSummary(params: ReportParams): Promise<BranchSalesSummary[]> {
  return adminGet<BranchSalesSummary[]>(`reports/branch-sales${buildQuery(params)}`);
}

export function fetchPnLReport(params: ReportParams): Promise<PnLReport[]> {
  return adminGet<PnLReport[]>(`reports/pnl${buildQuery(params)}`);
}

export function fetchAbcAnalysis(params: ReportParams): Promise<AbcItem[]> {
  return adminGet<AbcItem[]>(`reports/abc${buildQuery(params)}`);
}

export function fetchVatSummary(params: ReportParams): Promise<VatSummary[]> {
  return adminGet<VatSummary[]>(`reports/vat${buildQuery(params)}`);
}

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Tag } from "lucide-react";
import { queryClient } from "@/router";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { fetchBranches } from "@/lib/api/branches";
import {
  fetchBranchPricing,
  updateBranchProductPricing,
  type BranchProductPricing,
} from "@/lib/api/pricing";

function PricingRow({ branchId, item }: { branchId: string; item: BranchProductPricing }) {
  const [editing, setEditing] = useState(false);
  const [inputVal, setInputVal] = useState(
    item.priceOverride != null ? String(item.priceOverride) : "",
  );
  const [editingDiscount, setEditingDiscount] = useState(false);
  const [discountVal, setDiscountVal] = useState(String(item.discountPct ?? 0));
  const [saved, setSaved] = useState(true);

  const mut = useMutation({
    mutationFn: (body: { priceOverride?: number | null; discountPct?: number; active?: boolean }) =>
      updateBranchProductPricing(branchId, item.productId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branch-pricing", branchId] });
      setSaved(true);
      setEditing(false);
      setEditingDiscount(false);
    },
  });

  function handlePriceBlur() {
    const val = inputVal.trim() === "" ? null : Number(inputVal);
    if (val !== item.priceOverride) {
      mut.mutate({ priceOverride: val });
    } else {
      setEditing(false);
    }
  }

  function handleDiscountBlur() {
    const val = discountVal.trim() === "" ? 0 : Math.min(100, Math.max(0, Number(discountVal)));
    if (val !== item.discountPct) {
      mut.mutate({ discountPct: val });
    } else {
      setEditingDiscount(false);
    }
  }

  function handleActiveToggle() {
    mut.mutate({ active: !item.branchActive });
  }

  return (
    <tr className="border-b border-border last:border-0 hover:bg-muted/30">
      <td className="px-4 py-3 font-medium">{item.productName}</td>
      <td className="px-4 py-3 text-muted-foreground">{item.sku}</td>
      <td className="px-4 py-3 text-muted-foreground">{item.basePrice.toFixed(2)}</td>
      <td className="px-4 py-3">
        {editing ? (
          <Input
            autoFocus
            className="h-7 w-32 py-1 text-sm"
            value={inputVal}
            onChange={(e) => {
              setInputVal(e.target.value);
              setSaved(false);
            }}
            onBlur={handlePriceBlur}
            onKeyDown={(e) => {
              if (e.key === "Enter") handlePriceBlur();
              if (e.key === "Escape") setEditing(false);
            }}
            type="number"
            step="0.01"
            min="0"
          />
        ) : (
          <button
            className="rounded px-1 text-sm hover:bg-muted"
            onClick={() => {
              setEditing(true);
              setSaved(false);
            }}
          >
            {item.priceOverride != null ? (
              <span className="font-semibold text-primary">{item.priceOverride.toFixed(2)}</span>
            ) : (
              <span className="text-muted-foreground italic">— (base price)</span>
            )}
          </button>
        )}
      </td>
      <td className="px-4 py-3">
        {editingDiscount ? (
          <Input
            autoFocus
            className="h-7 w-24 py-1 text-sm"
            value={discountVal}
            onChange={(e) => {
              setDiscountVal(e.target.value);
              setSaved(false);
            }}
            onBlur={handleDiscountBlur}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleDiscountBlur();
              if (e.key === "Escape") setEditingDiscount(false);
            }}
            type="number"
            step="0.1"
            min="0"
            max="100"
          />
        ) : (
          <button
            className="rounded px-1 text-sm hover:bg-muted"
            onClick={() => {
              setEditingDiscount(true);
              setSaved(false);
            }}
          >
            {item.discountPct > 0 ? (
              <span className="font-semibold text-primary">{item.discountPct}%</span>
            ) : (
              <span className="text-muted-foreground">0%</span>
            )}
          </button>
        )}
      </td>
      <td className="px-4 py-3">
        {saved ? (
          <span className="text-xs text-success">Saved</span>
        ) : (
          <span className="text-xs text-warning-foreground">Unsaved</span>
        )}
      </td>
      <td className="px-4 py-3">
        <button onClick={handleActiveToggle} disabled={mut.isPending}>
          {item.branchActive ? (
            <Badge variant="success">Active</Badge>
          ) : (
            <Badge variant="outline">Inactive</Badge>
          )}
        </button>
      </td>
    </tr>
  );
}

export function PricingPage() {
  const [selectedBranch, setSelectedBranch] = useState<string>("");

  const { data: branches, isLoading: branchesLoading } = useQuery({
    queryKey: ["branches"],
    queryFn: fetchBranches,
  });

  const { data: pricing, isLoading: pricingLoading, isError } = useQuery({
    queryKey: ["branch-pricing", selectedBranch],
    queryFn: () => fetchBranchPricing(selectedBranch),
    enabled: !!selectedBranch,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Tag className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">Branch Price Overrides</h1>
      </div>
      <p className="text-muted-foreground">
        Set per-branch price overrides for products. Click a price cell to edit inline.
      </p>

      <div className="flex items-center gap-3">
        <label htmlFor="branch-select" className="text-sm font-medium">
          Branch:
        </label>
        {branchesLoading ? (
          <div className="h-9 w-48 animate-pulse rounded-md bg-muted" />
        ) : (
          <select
            id="branch-select"
            className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
          >
            <option value="">Select branch…</option>
            {branches?.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {!selectedBranch && (
        <div className="rounded-xl border border-border bg-card p-8 text-center shadow-card">
          <p className="text-muted-foreground">Select a branch to view and edit pricing.</p>
        </div>
      )}

      {selectedBranch && (
        <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-4 py-3 text-left font-semibold">Product</th>
                <th className="px-4 py-3 text-left font-semibold">SKU</th>
                <th className="px-4 py-3 text-left font-semibold">Base Price</th>
                <th className="px-4 py-3 text-left font-semibold">Override Price</th>
                <th className="px-4 py-3 text-left font-semibold">Discount %</th>
                <th className="px-4 py-3 text-left font-semibold">Save State</th>
                <th className="px-4 py-3 text-left font-semibold">Active</th>
              </tr>
            </thead>
            <tbody>
              {pricingLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 animate-pulse rounded bg-muted" />
                      </td>
                    ))}
                  </tr>
                ))}
              {isError && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-sm text-destructive"
                  >
                    Failed to load pricing data.
                  </td>
                </tr>
              )}
              {pricing?.map((item) => (
                <PricingRow key={item.productId} branchId={selectedBranch} item={item} />
              ))}
              {!pricingLoading && !isError && pricing?.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No products assigned to this branch.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

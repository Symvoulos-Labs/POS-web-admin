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
    item.overridePrice != null ? String(item.overridePrice) : "",
  );
  const [saved, setSaved] = useState(true);

  const mut = useMutation({
    mutationFn: (body: { overridePrice?: number | null; active?: boolean }) =>
      updateBranchProductPricing(branchId, item.productId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branch-pricing", branchId] });
      setSaved(true);
      setEditing(false);
    },
  });

  function handlePriceBlur() {
    const val = inputVal.trim() === "" ? null : Number(inputVal);
    if (val !== item.overridePrice) {
      mut.mutate({ overridePrice: val });
    } else {
      setEditing(false);
    }
  }

  function handleActiveToggle() {
    mut.mutate({ active: !item.active });
  }

  return (
    <tr className="border-b border-border last:border-0 hover:bg-muted/30">
      <td className="px-4 py-3 font-medium">{item.productTitle}</td>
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
            {item.overridePrice != null ? (
              <span className="font-semibold text-primary">{item.overridePrice.toFixed(2)}</span>
            ) : (
              <span className="text-muted-foreground italic">— (base price)</span>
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
          {item.active ? (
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
                <th className="px-4 py-3 text-left font-semibold">Save State</th>
                <th className="px-4 py-3 text-left font-semibold">Active</th>
              </tr>
            </thead>
            <tbody>
              {pricingLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 animate-pulse rounded bg-muted" />
                      </td>
                    ))}
                  </tr>
                ))}
              {isError && (
                <tr>
                  <td
                    colSpan={6}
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
                    colSpan={6}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No products found for this branch.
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

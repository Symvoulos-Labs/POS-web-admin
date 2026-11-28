import { useState } from "react";
import { Settings } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type EnterpriseSettings } from "@/lib/api/settings";

const STORAGE_KEY = "pos_enterprise_settings";

function loadLocalSettings(): EnterpriseSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as EnterpriseSettings;
  } catch {
    /* ignore */
  }
  return {
    legalName: "VoltMart Electronics Pvt Ltd",
    taxRegistrationNumber: "VAT-10023948",
    hqAddress: "123 Galle Road, Colombo 03",
    currencySymbol: "Rs.",
  };
}

export function SettingsPage() {
  const [data, setData] = useState<EnterpriseSettings>(loadLocalSettings);
  const [form, setForm] = useState<Partial<EnterpriseSettings>>({});
  const isDirty = Object.keys(form).length > 0;
  const isLoading = false;

  const save = {
    isPending: false,
    mutate: () => {
      const next = { ...data, ...form };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setData(next);
      setForm({});
      toast.success("Settings saved locally");
    },
  };

  function field(key: keyof EnterpriseSettings): {
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  } {
    return {
      value: (form[key] ?? data?.[key] ?? "") as string,
      onChange: (e) => setForm((f) => ({ ...f, [key]: e.target.value })),
    };
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Settings className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">Enterprise Settings</h1>
        <Badge variant="outline">Local Storage</Badge>
      </div>
      <p className="text-muted-foreground">
        Global configuration for the retail enterprise. Persisted locally in browser storage pending central backend persistence.
      </p>

      <div className="max-w-lg rounded-xl border border-border bg-card p-6 shadow-card">
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1">
                <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                <div className="h-9 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-1">
              <Label htmlFor="legalName">Legal Name</Label>
              <Input id="legalName" {...field("legalName")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="taxRegistrationNumber">Tax / VAT Registration Number</Label>
              <Input id="taxRegistrationNumber" {...field("taxRegistrationNumber")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="hqAddress">HQ Address</Label>
              <Input id="hqAddress" {...field("hqAddress")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="currencySymbol">Currency Symbol</Label>
              <Input id="currencySymbol" {...field("currencySymbol")} />
            </div>
            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={!isDirty || save.isPending}>
                {save.isPending ? "Saving…" : "Save Settings"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

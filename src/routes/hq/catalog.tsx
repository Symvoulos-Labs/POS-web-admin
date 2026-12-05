import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { LayoutDashboard, Plus, Search, Trash2, ImagePlus, Package } from "lucide-react";
import { toast } from "sonner";
import * as Dialog from "@radix-ui/react-dialog";
import { queryClient } from "@/router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fetchProductsPage,
  fetchCategories,
  createProduct,
  updateProduct,
  setProductStatus,
  createCategory,
  updateCategory,
  deleteCategory,
  addBarcode,
  deleteBarcode,
  uploadProductImage,
  resolveAdminImageUrl,
  type Product,
  type Category,
  type CreateProductRequest,
} from "@/lib/api/catalog";
import { fetchBranches } from "@/lib/api/branches";

function ProductThumbnail({ imageUrl, name }: { imageUrl?: string | null; name: string }) {
  const [errored, setErrored] = useState(false);
  const src = resolveAdminImageUrl(imageUrl);

  if (!src || errored) {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
        <Package className="size-4" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setErrored(true)}
      className="size-10 shrink-0 rounded-md border border-border bg-white object-contain p-0.5"
    />
  );
}

function SkeletonRow({ cols }: { cols: number }) {
  return (
    <tr className="border-b border-border">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 animate-pulse rounded bg-muted" />
        </td>
      ))}
    </tr>
  );
}

function ProductModal({
  open,
  onClose,
  product,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  product?: Product;
  categories: Category[];
}) {
  const [form, setForm] = useState<CreateProductRequest & { active: boolean }>({
    sku: product?.sku ?? "",
    name: product?.name ?? "",
    description: product?.description ?? "",
    imageUrl: product?.imageUrl ?? "",
    categoryId: product?.categoryId ?? (categories[0]?.id ?? ""),
    price: product?.price ?? 0,
    specs: product?.specs ?? "",
    warranty: product?.warranty ?? "",
    barcodes: product?.barcodes ?? [],
    branchIds: product?.assignedBranchIds ?? [],
    active: product?.active ?? true,
    trackSerial: product?.trackSerial ?? true,
  });
  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: fetchBranches,
    enabled: open,
  });
  const [newBarcode, setNewBarcode] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadMut = useMutation({
    mutationFn: ({ productId, file }: { productId: string; file: File }) =>
      uploadProductImage(productId, file),
    onSuccess: (updated) => {
      setForm((f) => ({ ...f, imageUrl: updated.imageUrl ?? "" }));
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product photo uploaded");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createMut = useMutation({
    mutationFn: async () => {
      const created = await createProduct({
        categoryId: form.categoryId,
        name: form.name,
        description: form.description,
        price: form.price,
        sku: form.sku,
        imageUrl: form.imageUrl,
        specs: form.specs,
        warranty: form.warranty,
        barcodes: form.barcodes,
        branchIds: form.branchIds,
        trackSerial: form.trackSerial ?? true,
      });
      if (pendingFile && created?.id) {
        try {
          await uploadProductImage(created.id, pendingFile);
        } catch (err) {
          queryClient.invalidateQueries({ queryKey: ["products"] });
          const msg = err instanceof Error ? err.message : "Image upload failed";
          throw new Error(`Product created, but image upload failed: ${msg}`);
        }
      }
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product created");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMut = useMutation({
    mutationFn: () =>
      updateProduct(product!.id, {
        categoryId: form.categoryId ?? "",
        name: form.name,
        description: form.description,
        price: form.price,
        imageUrl: form.imageUrl,
        specs: form.specs,
        warranty: form.warranty,
        active: form.active,
        branchIds: form.branchIds,
        trackSerial: form.trackSerial ?? true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product updated");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addBarcodeMut = useMutation({
    mutationFn: () => addBarcode(product!.id, newBarcode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setNewBarcode("");
      toast.success("Barcode added");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteBarcodeMut = useMutation({
    mutationFn: (barcodeId: string) => deleteBarcode(product!.id, barcodeId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
      toast.error("Please select a JPEG, PNG, or WebP image (max 10 MB).");
      return;
    }
    if (product) {
      uploadMut.mutate({ productId: product.id, file });
    } else {
      setPendingFile(file);
      setLocalPreview(URL.createObjectURL(file));
    }
    e.target.value = "";
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (product) updateMut.mutate();
    else createMut.mutate();
  }

  const isPending = createMut.isPending || updateMut.isPending || uploadMut.isPending;
  const previewSrc = localPreview || resolveAdminImageUrl(form.imageUrl);

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl">
          <Dialog.Title className="mb-4 text-lg font-semibold">
            {product ? "Edit Product" : "Add Product"}
          </Dialog.Title>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="sku">SKU</Label>
                <Input
                  id="sku"
                  value={form.sku}
                  onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                  required
                  disabled={!!product}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="price">Price</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.price}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, price: parseFloat(e.target.value) || 0 }))
                  }
                  required
                />
              </div>
            </div>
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
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={form.description ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="space-y-2 rounded-md border border-border p-3">
              <Label>Product Photo</Label>
              <div className="flex items-center gap-3">
                {previewSrc ? (
                  <img
                    src={previewSrc}
                    alt={form.name || "Product preview"}
                    className="size-16 shrink-0 rounded-lg border border-border bg-white object-contain p-1"
                  />
                ) : (
                  <div className="flex size-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-border bg-muted text-muted-foreground">
                    <Package className="size-6" />
                  </div>
                )}
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={uploadMut.isPending}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <ImagePlus className="size-4" />
                      {uploadMut.isPending
                        ? "Uploading…"
                        : previewSrc
                          ? "Replace Photo"
                          : "Upload Photo"}
                    </Button>
                    {(form.imageUrl || localPreview) && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setPendingFile(null);
                          setLocalPreview("");
                          setForm((f) => ({ ...f, imageUrl: "" }));
                        }}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <Input
                    id="imageUrl"
                    placeholder="Or paste external image URL (https://…)"
                    value={form.imageUrl?.startsWith("/uploads/") ? "" : (form.imageUrl ?? "")}
                    onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                    className="h-8 text-xs"
                  />
                </div>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="categoryId">Category</Label>
              <select
                id="categoryId"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.categoryId}
                onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                required
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="specs">Specs</Label>
                <Input
                  id="specs"
                  value={form.specs ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, specs: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="warranty">Warranty</Label>
                <Input
                  id="warranty"
                  value={form.warranty ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, warranty: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5 rounded-md border border-border p-3">
              <Label>Assign to Branches (initial stock = 0)</Label>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {branches.map((b) => {
                  const checked = (form.branchIds ?? []).includes(b.id);
                  return (
                    <label key={b.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...(form.branchIds ?? []), b.id]
                            : (form.branchIds ?? []).filter((id) => id !== b.id);
                          setForm((f) => ({ ...f, branchIds: next }));
                        }}
                      />
                      <span>{b.name}</span>
                    </label>
                  );
                })}
                {branches.length === 0 && (
                  <p className="col-span-2 text-xs text-muted-foreground">No branches available.</p>
                )}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.trackSerial ?? true}
                onChange={(e) => setForm((f) => ({ ...f, trackSerial: e.target.checked }))}
              />
              <span>Track Serial / IMEI per unit</span>
            </label>
            {product && (
              <div className="flex gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                  />
                  Active
                </label>
              </div>
            )}

            <div className="space-y-2 rounded-md border border-border p-3">
              <p className="text-xs font-semibold text-muted-foreground">Barcodes</p>
              <div className="space-y-1">
                {(product ? product.barcodes : form.barcodes)?.map((b) => (
                  <div key={b} className="flex items-center justify-between">
                    <code className="text-xs">{b}</code>
                    <button
                      type="button"
                      onClick={() => {
                        if (product) {
                          deleteBarcodeMut.mutate(b);
                        } else {
                          setForm((f) => ({
                            ...f,
                            barcodes: (f.barcodes ?? []).filter((code) => code !== b),
                          }));
                        }
                      }}
                      className="text-destructive hover:opacity-70"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newBarcode}
                  onChange={(e) => setNewBarcode(e.target.value)}
                  placeholder="Add barcode…"
                  className="h-7 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (product) {
                      addBarcodeMut.mutate();
                    } else if (newBarcode.trim()) {
                      const code = newBarcode.trim();
                      setForm((f) => ({
                        ...f,
                        barcodes: f.barcodes?.includes(code) ? f.barcodes : [...(f.barcodes ?? []), code],
                      }));
                      setNewBarcode("");
                    }
                  }}
                  disabled={!newBarcode.trim() || (product ? addBarcodeMut.isPending : false)}
                >
                  Add
                </Button>
              </div>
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

function CategoryModal({
  open,
  onClose,
  category,
}: {
  open: boolean;
  onClose: () => void;
  category?: Category;
}) {
  const [form, setForm] = useState({ name: category?.name ?? "", description: category?.description ?? "" });

  const createMut = useMutation({
    mutationFn: () => createCategory(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success("Category created");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMut = useMutation({
    mutationFn: () => updateCategory(category!.id, form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success("Category updated");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: () => deleteCategory(category!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success("Category deleted");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (category) updateMut.mutate();
    else createMut.mutate();
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
          <Dialog.Title className="mb-4 text-lg font-semibold">
            {category ? "Edit Category" : "Add Category"}
          </Dialog.Title>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="catName">Name</Label>
              <Input
                id="catName"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="catDesc">Description</Label>
              <Input
                id="catDesc"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="flex justify-between pt-2">
              {category && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => deleteMut.mutate()}
                  disabled={deleteMut.isPending}
                >
                  Delete
                </Button>
              )}
              <div className="ml-auto flex gap-2">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMut.isPending || updateMut.isPending}>
                  Save
                </Button>
              </div>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function CatalogPage() {
  const PAGE_SIZE = 20;
  const [tab, setTab] = useState<"products" | "categories">("products");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [addCategoryOpen, setAddCategoryOpen] = useState(false);
  const [editCategory, setEditCategory] = useState<Category | null>(null);

  const { data: productsPage, isLoading: prodLoading } = useQuery({
    queryKey: ["products", "page", page, PAGE_SIZE, search],
    queryFn: () =>
      fetchProductsPage({
        page,
        size: PAGE_SIZE,
        search: search.trim() || undefined,
      }),
  });

  const { data: categories, isLoading: catLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });

  const products = productsPage?.content;
  const totalPages = Math.max(1, productsPage?.totalPages ?? 1);
  const totalElements = productsPage?.totalElements ?? 0;

  const statusMut = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      setProductStatus(id, active),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success(updated.active ? "Product activated" : "Product deactivated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <LayoutDashboard className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">HQ Catalog</h1>
      </div>

      <div className="flex gap-1 border-b border-border">
        {(["products", "categories"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium capitalize transition-colors ${
              tab === t
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "products" && (
        <>
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search by name or SKU…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
              />
            </div>
            <Button onClick={() => setAddProductOpen(true)}>
              <Plus className="size-4" />
              Add Product
            </Button>
          </div>
          {totalElements > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                Page {page + 1} of {totalPages} · {totalElements} products
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 0 || prodLoading}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page + 1 >= totalPages || prodLoading}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left font-semibold">Name</th>
                  <th className="px-4 py-3 text-left font-semibold">SKU</th>
                  <th className="px-4 py-3 text-left font-semibold">Category</th>
                  <th className="px-4 py-3 text-left font-semibold">Price</th>
                  <th className="px-4 py-3 text-left font-semibold">Tax %</th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {prodLoading && Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} cols={7} />)}
                {products?.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-border last:border-0 hover:bg-muted/30"
                  >
                    <td className="px-4 py-3 font-medium">
                      <div className="flex items-center gap-3">
                        <ProductThumbnail imageUrl={p.imageUrl} name={p.name} />
                        <span>{p.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{p.sku}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {p.categoryName ?? p.categoryId}
                    </td>
                    <td className="px-4 py-3">{p.price.toFixed(2)}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {p.taxRate != null ? `${p.taxRate}%` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {p.active ? (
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
                          disabled={statusMut.isPending}
                          onClick={() =>
                            statusMut.mutate({ id: p.id, active: !p.active })
                          }
                        >
                          {p.active ? "Deactivate" : "Activate"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditProduct(p)}
                        >
                          Edit
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!prodLoading && products?.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                      No products found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {addProductOpen && (
            <ProductModal
              open
              onClose={() => setAddProductOpen(false)}
              categories={categories ?? []}
            />
          )}
          {editProduct && (
            <ProductModal
              open
              onClose={() => setEditProduct(null)}
              product={editProduct}
              categories={categories ?? []}
            />
          )}
        </>
      )}

      {tab === "categories" && (
        <>
          <div className="flex justify-end">
            <Button onClick={() => setAddCategoryOpen(true)}>
              <Plus className="size-4" />
              Add Category
            </Button>
          </div>
          {totalElements > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                Page {page + 1} of {totalPages} · {totalElements} products
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 0 || prodLoading}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page + 1 >= totalPages || prodLoading}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left font-semibold">Name</th>
                  <th className="px-4 py-3 text-left font-semibold">Slug</th>
                  <th className="px-4 py-3 text-left font-semibold">Products</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {catLoading && Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} cols={4} />)}
                {categories?.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b border-border last:border-0 hover:bg-muted/30"
                  >
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {c.description ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {c.productCount ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditCategory(c)}
                        >
                          Edit
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!catLoading && categories?.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                      No categories yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {addCategoryOpen && (
            <CategoryModal open onClose={() => setAddCategoryOpen(false)} />
          )}
          {editCategory && (
            <CategoryModal
              open
              onClose={() => setEditCategory(null)}
              category={editCategory}
            />
          )}
        </>
      )}
    </div>
  );
}

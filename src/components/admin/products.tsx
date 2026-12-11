"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Boxes, ExternalLink, ImageIcon, Pencil, Plus, Star, Sparkles, Trash2, Upload, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { ProductImage } from "@/components/product-image";
import { formatPrice } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { cn } from "@/lib/utils";
import {
  ConfirmButton,
  EmptyState,
  FieldLabel,
  FilterTabs,
  SearchInput,
  StatusPill,
  Toggle,
  fetchJson,
  inputCls,
  send,
  uploadImage,
  type Category,
  type Collection,
  type Product,
} from "./shared";

const AVAILABLE_COLORS = [
  { name: "Black", hex: "#000000" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Ivory", hex: "#F5F0E8" },
  { name: "Champagne", hex: "#E8D5C4" },
  { name: "Blush", hex: "#E8B4BC" },
  { name: "Plum", hex: "#6B1B3C" },
  { name: "Navy", hex: "#1B2A4A" },
  { name: "Charcoal", hex: "#3A3A3A" },
  { name: "Cognac", hex: "#8B5A2B" },
  { name: "Sage", hex: "#9CAF88" },
];
const SIZE_OPTIONS = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "One size"];

type FormState = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  compareAt: string;
  stock: string;
  categoryId: string;
  collectionIds: string[];
  image: string;
  images: string[]; // [main, hover, ...extras]
  sizes: string[];
  colors: { name: string; hex: string }[];
  material: string;
  care: string;
  fit: string;
  status: string;
  featured: boolean;
  newArrival: boolean;
};

const EMPTY: FormState = {
  name: "",
  slug: "",
  description: "",
  price: "",
  compareAt: "",
  stock: "20",
  categoryId: "",
  collectionIds: [],
  image: "",
  images: [],
  sizes: ["XS", "S", "M", "L", "XL"],
  colors: [{ name: "Black", hex: "#000000" }],
  material: "",
  care: "",
  fit: "",
  status: "draft",
  featured: false,
  newArrival: false,
};

function parseJson<T>(value: string, fallback: T): T {
  try {
    const v = JSON.parse(value);
    return Array.isArray(v) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

function toForm(p: Product): FormState {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: String(p.price),
    compareAt: p.compareAt ? String(p.compareAt) : "",
    stock: String(p.stock),
    categoryId: p.categoryId,
    collectionIds: p.collections.map((c) => c.collectionId),
    image: p.image,
    images: parseJson<string[]>(p.images, [p.image]),
    sizes: parseJson<string[]>(p.sizes, []),
    colors: parseJson<{ name: string; hex: string }[]>(p.colors, []),
    material: p.material ?? "",
    care: p.care ?? "",
    fit: p.fit ?? "",
    status: p.status,
    featured: p.featured,
    newArrival: p.newArrival,
  };
}

export function useProducts() {
  return useQuery({ queryKey: ["admin-products"], queryFn: () => fetchJson<{ products: Product[] }>("/api/admin/products") });
}
export function useCategories() {
  return useQuery({ queryKey: ["categories"], queryFn: () => fetchJson<{ categories: Category[] }>("/api/categories") });
}
export function useCollections() {
  return useQuery({ queryKey: ["collections"], queryFn: () => fetchJson<{ collections: Collection[] }>("/api/collections") });
}

export function ProductsSection({ editor }: { editor: ReturnType<typeof useProductEditor> }) {
  const qc = useQueryClient();
  const products = useProducts();
  const categories = useCategories();
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [status, setStatus] = React.useState<"all" | "active" | "draft" | "archived" | "low">("all");

  const list = products.data?.products ?? [];
  const counts = {
    all: list.length,
    active: list.filter((p) => p.status === "active").length,
    draft: list.filter((p) => p.status === "draft").length,
    archived: list.filter((p) => p.status === "archived").length,
    low: list.filter((p) => p.stock <= 5 && p.status !== "archived").length,
  };
  const filtered = list.filter((p) => {
    const q = query.toLowerCase();
    const matchesQuery = !q || [p.name, p.slug, p.category?.name].join(" ").toLowerCase().includes(q);
    const matchesCategory = category === "all" || p.categoryId === category;
    const matchesStatus = status === "all" ? true : status === "low" ? p.stock <= 5 && p.status !== "archived" : p.status === status;
    return matchesQuery && matchesCategory && matchesStatus;
  });

  const quickUpdate = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Record<string, unknown> }) => send(`/api/admin/products/${id}`, "PATCH", patch),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-products"] });
      void qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => send(`/api/admin/products/${id}`, "DELETE"),
    onSuccess: () => {
      toast.success("Product deleted");
      void qc.invalidateQueries({ queryKey: ["admin-products"] });
      void qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "All", count: counts.all },
            { value: "active", label: "Active", count: counts.active },
            { value: "draft", label: "Draft", count: counts.draft },
            { value: "archived", label: "Archived", count: counts.archived },
            { value: "low", label: "Low stock", count: counts.low },
          ]}
        />
        <div className="flex gap-2">
          <SearchInput value={query} onChange={setQuery} placeholder="Search products" className="w-full lg:w-64" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={cn(inputCls, "h-9 w-auto")} aria-label="Filter by category">
            <option value="all">All categories</option>
            {categories.data?.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
        {products.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-lg bg-secondary/60" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title={list.length ? "No products match" : "No products yet"}
            body={list.length ? "Try another search or filter." : "Add your first piece to start selling."}
            action={
              <button onClick={() => editor.open()} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
                <Plus className="h-4 w-4" /> Add product
              </button>
            }
          />
        ) : (
          <>
          {/* Phones: cards */}
          <ul className="divide-y divide-border/60 md:hidden">
            {filtered.map((p) => (
              <li key={p.id} className="flex gap-3 px-4 py-3.5">
                <button onClick={() => editor.open(p)} className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-muted" aria-label={`Edit ${p.name}`}>
                  <ProductImage src={p.image} alt="" fill sizes="64px" className="object-cover" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <button onClick={() => editor.open(p)} className="min-w-0 text-left">
                      <span className="line-clamp-2 text-sm font-medium">{p.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {formatPrice(p.price)} · {p.category?.name ?? "No category"}
                      </span>
                    </button>
                    <StatusPill status={p.status} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      Stock
                      <input
                        type="number"
                        min={0}
                        inputMode="numeric"
                        defaultValue={p.stock}
                        key={`m-${p.id}-${p.stock}`}
                        onBlur={(e) => {
                          const v = Number(e.target.value);
                          if (v !== p.stock && v >= 0) quickUpdate.mutate({ id: p.id, patch: { stock: v } });
                        }}
                        className={cn(
                          "h-9 w-16 rounded-lg border bg-background px-2 text-sm tabular-nums outline-none focus:border-primary",
                          p.stock === 0 ? "border-red-400/60 text-red-600" : p.stock <= 5 ? "border-amber-400/60" : "border-border"
                        )}
                      />
                    </label>
                    <BadgeToggle active={p.featured} icon={Star} label="Featured" onClick={() => quickUpdate.mutate({ id: p.id, patch: { featured: !p.featured } })} />
                    <BadgeToggle active={p.newArrival} icon={Sparkles} label="New" onClick={() => quickUpdate.mutate({ id: p.id, patch: { newArrival: !p.newArrival } })} />
                    <button onClick={() => editor.open(p)} className="ml-auto rounded-lg p-2 text-muted-foreground hover:bg-secondary" aria-label="Edit">
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-secondary/30 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3">Product</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3 text-right">Price</th>
                  <th className="px-3 py-3">Stock</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Badges</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((p) => (
                  <tr key={p.id} className="group transition-colors hover:bg-secondary/20">
                    <td className="px-5 py-3">
                      <button onClick={() => editor.open(p)} className="flex items-center gap-3 text-left">
                        <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                          <ProductImage src={p.image} alt="" fill sizes="40px" className="object-cover" />
                        </span>
                        <span className="min-w-0">
                          <span className="block max-w-[220px] truncate font-medium group-hover:text-primary">{p.name}</span>
                          <span className="block max-w-[220px] truncate text-xs text-muted-foreground">/{p.slug}</span>
                        </span>
                      </button>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{p.category?.name ?? "—"}</td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      <span className="font-medium">{formatPrice(p.price)}</span>
                      {p.compareAt ? <span className="block text-xs text-muted-foreground line-through">{formatPrice(p.compareAt)}</span> : null}
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        min={0}
                        defaultValue={p.stock}
                        key={`${p.id}-${p.stock}`}
                        aria-label={`Stock for ${p.name}`}
                        onBlur={(e) => {
                          const v = Number(e.target.value);
                          if (v !== p.stock && v >= 0) quickUpdate.mutate({ id: p.id, patch: { stock: v } });
                        }}
                        className={cn(
                          "h-8 w-20 rounded-lg border bg-background px-2 text-sm tabular-nums outline-none focus:border-primary",
                          p.stock === 0 ? "border-red-400/60 text-red-600" : p.stock <= 5 ? "border-amber-400/60" : "border-border"
                        )}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <select
                        value={p.status}
                        onChange={(e) => quickUpdate.mutate({ id: p.id, patch: { status: e.target.value } })}
                        aria-label={`Status for ${p.name}`}
                        className="h-8 rounded-lg border border-border bg-background px-2 text-xs capitalize outline-none focus:border-primary"
                      >
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="archived">Archived</option>
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        <BadgeToggle
                          active={p.featured}
                          icon={Star}
                          label="Featured"
                          onClick={() => quickUpdate.mutate({ id: p.id, patch: { featured: !p.featured } })}
                        />
                        <BadgeToggle
                          active={p.newArrival}
                          icon={Sparkles}
                          label="New"
                          onClick={() => quickUpdate.mutate({ id: p.id, patch: { newArrival: !p.newArrival } })}
                        />
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/product/${p.slug}`}
                          target="_blank"
                          className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
                          aria-label="View on store"
                          title="View on store"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => editor.open(p)}
                          className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
                          aria-label="Edit"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <ConfirmButton onConfirm={() => remove.mutate(p.id)} confirmLabel="Delete?">
                          <Trash2 className="h-4 w-4" />
                        </ConfirmButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Showing {filtered.length} of {list.length}. Stock saves when you leave the box. Products that appear in past orders can be archived but not deleted.
      </p>
    </div>
  );
}

function BadgeToggle({ active, icon: Icon, label, onClick }: { active: boolean; icon: React.ElementType; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      title={active ? `Remove "${label}"` : `Mark as ${label}`}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition",
        active ? "border-primary bg-primary text-primary-foreground" : "border-dashed border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
      )}
    >
      <Icon className="h-3 w-3" /> {label}
    </button>
  );
}

/* ─────────────────────────── Product editor (slide-over) ─────────────────────────── */

export function useProductEditor() {
  const [state, setState] = React.useState<{ open: boolean; product?: Product }>({ open: false });
  return {
    ...state,
    open: (product?: Product) => setState({ open: true, product }),
    close: () => setState((s) => ({ ...s, open: false })),
    isOpen: state.open,
  };
}

export function ProductEditor({ editor }: { editor: ReturnType<typeof useProductEditor> }) {
  return (
    <Sheet open={editor.isOpen} onOpenChange={(o) => !o && editor.close()}>
      <SheetContent hideClose className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl">
        {editor.isOpen && <ProductForm key={editor.product?.id ?? "new"} product={editor.product} onDone={editor.close} />}
      </SheetContent>
    </Sheet>
  );
}

function ProductForm({ product, onDone }: { product?: Product; onDone: () => void }) {
  const qc = useQueryClient();
  const categories = useCategories();
  const collections = useCollections();
  const [form, setForm] = React.useState<FormState>(() => (product ? toForm(product) : EMPTY));
  const [slugTouched, setSlugTouched] = React.useState(Boolean(product));
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        ...form,
        price: Number(form.price),
        compareAt: form.compareAt ? Number(form.compareAt) : null,
        stock: Number(form.stock || 0),
        image: form.images[0] ?? "",
        images: form.images.filter(Boolean),
      };
      return form.id ? send(`/api/admin/products/${form.id}`, "PATCH", payload) : send("/api/admin/products", "POST", payload);
    },
    onSuccess: () => {
      toast.success(form.id ? "Product saved" : "Product added");
      void qc.invalidateQueries({ queryKey: ["admin-products"] });
      void qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      void qc.invalidateQueries({ queryKey: ["categories"] });
      onDone();
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const missing = [
    !form.name.trim() && "name",
    !form.slug.trim() && "slug",
    !form.description.trim() && "description",
    !(Number(form.price) > 0) && "price",
    !form.categoryId && "category",
  ].filter(Boolean) as string[];

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (missing.length) {
      toast.error(`Please add: ${missing.join(", ")}`);
      return;
    }
    save.mutate();
  };

  return (
    <form onSubmit={onSubmit} className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-border/60 px-6 py-4">
        <div>
          <SheetTitle className="text-lg font-semibold">{form.id ? "Edit product" : "Add product"}</SheetTitle>
          <SheetDescription className="text-xs">{form.id ? form.name : "Fill in the details — you can save it as a draft first."}</SheetDescription>
        </div>
        <button type="button" onClick={onDone} className="rounded-lg p-2 text-muted-foreground hover:bg-secondary" aria-label="Close">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
        <FormSection title="Basics">
          <FieldLabel label="Name *">
            <input
              className={inputCls}
              value={form.name}
              onChange={(e) => {
                set("name", e.target.value);
                if (!slugTouched) set("slug", slugify(e.target.value));
              }}
              placeholder="e.g. The Aurora Silk Slip"
            />
          </FieldLabel>
          <FieldLabel label="URL slug *" hint={`Shown as yourcloset.com/product/${form.slug || "…"}`}>
            <input
              className={inputCls}
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", slugify(e.target.value));
              }}
            />
          </FieldLabel>
          <FieldLabel label="Description *">
            <textarea
              className={cn(inputCls, "h-28 resize-y py-2")}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="What makes this piece special?"
            />
          </FieldLabel>
        </FormSection>

        <FormSection title="Photos" description="1 · garment on its own (shown first) · 2 · worn by a model (shown on hover) · more angles for the product page.">
          <PhotoGrid images={form.images} onChange={(images) => set("images", images)} />
        </FormSection>

        <FormSection title="Pricing & stock">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FieldLabel label="Price (TZS) *">
              <input type="number" min={0} className={inputCls} value={form.price} onChange={(e) => set("price", e.target.value)} />
            </FieldLabel>
            <FieldLabel label="Compare-at price" hint="Shows as a sale">
              <input type="number" min={0} className={inputCls} value={form.compareAt} onChange={(e) => set("compareAt", e.target.value)} />
            </FieldLabel>
            <FieldLabel label="Stock">
              <input type="number" min={0} className={inputCls} value={form.stock} onChange={(e) => set("stock", e.target.value)} />
            </FieldLabel>
          </div>
        </FormSection>

        <FormSection title="Organisation">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldLabel label="Category *">
              <select className={inputCls} value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
                <option value="">Choose a category</option>
                {categories.data?.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FieldLabel>
            <FieldLabel label="Status">
              <select className={inputCls} value={form.status} onChange={(e) => set("status", e.target.value)}>
                <option value="draft">Draft — hidden from the store</option>
                <option value="active">Active — visible to shoppers</option>
                <option value="archived">Archived</option>
              </select>
            </FieldLabel>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium text-foreground/80">Collections</p>
            <div className="flex flex-wrap gap-2">
              {collections.data?.collections.map((c) => {
                const on = form.collectionIds.includes(c.id);
                return (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => set("collectionIds", on ? form.collectionIds.filter((id) => id !== c.id) : [...form.collectionIds, c.id])}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                      on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/50"
                    )}
                  >
                    {c.name}
                  </button>
                );
              })}
              {collections.data?.collections.length === 0 && <span className="text-xs text-muted-foreground">No collections yet.</span>}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SwitchRow label="Featured" hint="Shown in “Featured pieces” on the home page" checked={form.featured} onChange={(v) => set("featured", v)} />
            <SwitchRow label="New arrival" hint="Gets a “New” badge and appears in New arrivals" checked={form.newArrival} onChange={(v) => set("newArrival", v)} />
          </div>
        </FormSection>

        <FormSection title="Variants">
          <div>
            <p className="mb-2 text-xs font-medium text-foreground/80">Sizes</p>
            <div className="flex flex-wrap gap-2">
              {SIZE_OPTIONS.map((size) => {
                const on = form.sizes.includes(size);
                return (
                  <button
                    type="button"
                    key={size}
                    onClick={() =>
                      set(
                        "sizes",
                        on ? form.sizes.filter((s) => s !== size) : SIZE_OPTIONS.filter((s) => s === size || form.sizes.includes(s))
                      )
                    }
                    className={cn(
                      "h-9 min-w-11 rounded-lg border px-3 text-xs font-medium transition",
                      on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/50"
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium text-foreground/80">Colours</p>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_COLORS.map((c) => {
                const on = form.colors.some((x) => x.name === c.name);
                return (
                  <button
                    type="button"
                    key={c.name}
                    onClick={() => set("colors", on ? form.colors.filter((x) => x.name !== c.name) : [...form.colors, c])}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs font-medium transition",
                      on ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                    )}
                  >
                    <span className="h-5 w-5 rounded-full ring-1 ring-black/10" style={{ backgroundColor: c.hex }} />
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        </FormSection>

        <FormSection title="Details" description="Optional — shown on the product page.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FieldLabel label="Material">
              <input className={inputCls} value={form.material} onChange={(e) => set("material", e.target.value)} placeholder="100% mulberry silk" />
            </FieldLabel>
            <FieldLabel label="Care">
              <input className={inputCls} value={form.care} onChange={(e) => set("care", e.target.value)} placeholder="Dry clean only" />
            </FieldLabel>
            <FieldLabel label="Fit">
              <input className={inputCls} value={form.fit} onChange={(e) => set("fit", e.target.value)} placeholder="True to size" />
            </FieldLabel>
          </div>
        </FormSection>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border/60 bg-background px-6 py-4">
        <span className="text-xs text-muted-foreground">{missing.length ? `Still needed: ${missing.join(", ")}` : "Ready to save"}</span>
        <div className="flex gap-2">
          <button type="button" onClick={onDone} className="h-10 rounded-lg border border-border px-4 text-sm font-medium hover:bg-secondary">
            Cancel
          </button>
          <button
            type="submit"
            disabled={save.isPending}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-70"
          >
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {form.id ? "Save changes" : "Add product"}
          </button>
        </div>
      </div>
    </form>
  );
}

function FormSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="text-sm font-semibold">{title}</h3>
      {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function SwitchRow({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-border/70 p-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-[11px] text-muted-foreground">{hint}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

const SLOT_LABELS = ["Main · garment", "Hover · on model"];

function PhotoGrid({ images, onChange }: { images: string[]; onChange: (images: string[]) => void }) {
  const slots = Math.max(3, images.length + 1);
  const setAt = (i: number, url: string) => {
    const next = [...images];
    next[i] = url;
    onChange(next.filter(Boolean));
  };
  const removeAt = (i: number) => onChange(images.filter((_, idx) => idx !== i));
  const makeMain = (i: number) => onChange([images[i], ...images.filter((_, idx) => idx !== i)]);

  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
      {Array.from({ length: Math.min(slots, 8) }).map((_, i) => (
        <PhotoSlot
          key={i}
          label={SLOT_LABELS[i] ?? `Extra ${i - 1}`}
          value={images[i]}
          disabled={i > images.length}
          onUpload={(url) => setAt(Math.min(i, images.length), url)}
          onRemove={() => removeAt(i)}
          onMakeMain={i > 0 && images[i] ? () => makeMain(i) : undefined}
        />
      ))}
    </div>
  );
}

function PhotoSlot({
  label,
  value,
  disabled,
  onUpload,
  onRemove,
  onMakeMain,
}: {
  label: string;
  value?: string;
  disabled?: boolean;
  onUpload: (url: string) => void;
  onRemove: () => void;
  onMakeMain?: () => void;
}) {
  const id = React.useId();
  const [busy, setBusy] = React.useState(false);
  return (
    <div className={cn("space-y-1.5", disabled && "pointer-events-none opacity-40")}>
      <div className="group relative aspect-[3/4] overflow-hidden rounded-xl border border-dashed border-border bg-secondary/30">
        {value ? (
          <>
            <ProductImage src={value} alt={label} fill sizes="160px" className="object-cover" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/45 opacity-0 transition group-hover:opacity-100">
              <label htmlFor={id} className="cursor-pointer rounded-full bg-white px-3 py-1 text-[11px] font-medium text-black">
                Replace
              </label>
              {onMakeMain && (
                <button type="button" onClick={onMakeMain} className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-black">
                  Make main
                </button>
              )}
              <button type="button" onClick={onRemove} className="rounded-full bg-red-500 px-3 py-1 text-[11px] font-medium text-white">
                Remove
              </button>
            </div>
          </>
        ) : (
          <label htmlFor={id} className="flex h-full cursor-pointer flex-col items-center justify-center gap-1.5 text-muted-foreground transition hover:bg-secondary/60 hover:text-foreground">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : value === undefined ? <Upload className="h-5 w-5" /> : <ImageIcon className="h-5 w-5" />}
            <span className="text-[11px] font-medium">{busy ? "Uploading…" : "Upload"}</span>
          </label>
        )}
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.currentTarget.value = "";
            if (!file) return;
            setBusy(true);
            try {
              onUpload((await uploadImage(file)).url);
            } catch (err) {
              toast.error((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        />
      </div>
      <p className="truncate text-center text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

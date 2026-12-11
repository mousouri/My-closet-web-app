"use client";

import * as React from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ProductCard, type ProductCardData } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SlidersHorizontal, X, Search, Check, RotateCcw, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/format";

type Category = { id: string; name: string; slug: string; count: number };
type ShopProduct = ProductCardData & { colors?: { name: string; hex: string }[] };

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL"];

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

export default function ShopPage() {
  return (
    <React.Suspense fallback={<ShopFallback />}>
      <ShopContent />
    </React.Suspense>
  );
}

function ShopFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Skeleton className="mb-2 h-4 w-24" />
      <Skeleton className="mb-8 h-10 w-48" />
      <ProductGridSkeleton />
    </div>
  );
}

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="rounded-[1.75rem] bg-card p-2 ring-1 ring-border/60">
          <Skeleton className="aspect-[3/4] w-full rounded-[1.35rem]" />
          <Skeleton className="mx-2 mt-3 h-4 w-3/4" />
          <Skeleton className="mx-2 mb-2 mt-2 h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: products, isLoading, isFetching } = useProductsQuery();
  const facets = useFacets();
  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await fetch("/api/categories");
      const data = await res.json();
      return data.categories as Category[];
    },
  });

  const activeCategory = searchParams.get("category") ?? "all";
  const q = searchParams.get("q") ?? "";
  const sort = searchParams.get("sort") ?? "featured";
  const priceMax = facets.maxPrice;
  const minPrice = Number(searchParams.get("minPrice") ?? "0");
  const maxPrice = Number(searchParams.get("maxPrice") ?? String(priceMax));
  const activeSize = searchParams.get("size") ?? "";
  const activeColor = searchParams.get("color") ?? "";
  const priceActive = searchParams.has("minPrice") || searchParams.has("maxPrice");

  const setParams = React.useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "" || value === "all") params.delete(key);
        else params.set(key, value);
      }
      const qs = params.toString();
      router.push(qs ? `/shop?${qs}` : "/shop", { scroll: false });
    },
    [router, searchParams]
  );
  const updateParam = (key: string, value: string | null) => setParams({ [key]: value });

  // Search: debounce typing into the URL; follow the URL when it changes elsewhere.
  const [search, setSearch] = React.useState(q);
  const [syncedQ, setSyncedQ] = React.useState(q);
  if (q !== syncedQ) {
    setSyncedQ(q);
    setSearch(q);
  }
  React.useEffect(() => {
    if (search.trim() === q) return;
    const t = window.setTimeout(() => setParams({ q: search.trim() || null }), 350);
    return () => window.clearTimeout(t);
  }, [search, q, setParams]);

  // Price: drag locally, commit to the URL when released.
  const urlPrice = `${minPrice}:${Math.min(maxPrice, priceMax)}`;
  const [price, setPrice] = React.useState<[number, number]>([minPrice, Math.min(maxPrice, priceMax)]);
  const [syncedPrice, setSyncedPrice] = React.useState(urlPrice);
  if (urlPrice !== syncedPrice) {
    setSyncedPrice(urlPrice);
    setPrice([minPrice, Math.min(maxPrice, priceMax)]);
  }
  const commitPrice = (v: number[]) =>
    setParams({
      minPrice: v[0] > 0 ? String(v[0]) : null,
      maxPrice: v[1] < priceMax ? String(v[1]) : null,
    });

  const activeName = categories?.find((c) => c.slug === activeCategory)?.name;
  const totalCount = categories?.reduce((n, c) => n + c.count, 0);
  const filterCount = [activeSize, activeColor, priceActive ? "price" : ""].filter(Boolean).length;
  const anyActive = activeCategory !== "all" || Boolean(q) || filterCount > 0;

  const FiltersContent = (
    <div className="space-y-7">
      <FilterSection title="Price">
        <Slider
          min={0}
          max={priceMax}
          step={facets.priceStep}
          value={price}
          onValueChange={(v) => setPrice([v[0], v[1]])}
          onValueCommit={commitPrice}
          className="my-4"
        />
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-border bg-background px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Min</p>
            <p className="text-sm font-medium">{formatPrice(price[0])}</p>
          </div>
          <div className="rounded-xl border border-border bg-background px-3 py-2 text-right">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Max</p>
            <p className="text-sm font-medium">{formatPrice(price[1])}</p>
          </div>
        </div>
      </FilterSection>

      {facets.sizes.length > 0 && (
        <FilterSection title="Size">
          <div className="grid grid-cols-5 gap-2">
            {facets.sizes.map((size) => (
              <button
                key={size}
                onClick={() => updateParam("size", activeSize === size ? null : size)}
                aria-pressed={activeSize === size}
                className={cn(
                  "h-10 rounded-xl border text-xs font-medium transition-all",
                  activeSize === size
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-background hover:border-primary/50 hover:text-primary"
                )}
              >
                {size}
              </button>
            ))}
          </div>
        </FilterSection>
      )}

      {facets.colors.length > 0 && (
        <FilterSection title="Colour" hint={activeColor || undefined}>
          <div className="flex flex-wrap gap-2.5">
            {facets.colors.map((c) => {
              const active = activeColor === c.name;
              return (
                <button
                  key={c.name}
                  onClick={() => updateParam("color", active ? null : c.name)}
                  title={c.name}
                  aria-label={c.name}
                  aria-pressed={active}
                  className={cn(
                    "relative flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-black/10 transition-all hover:scale-110",
                    active && "ring-2 ring-primary ring-offset-2 ring-offset-background"
                  )}
                  style={{ backgroundColor: c.hex }}
                >
                  {active && <Check className={cn("h-4 w-4", isLight(c.hex) ? "text-black" : "text-white")} />}
                </button>
              );
            })}
          </div>
        </FilterSection>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      {/* Heading */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">The edit</p>
          <h1 className="mt-2 font-serif text-4xl leading-none sm:text-5xl">
            {activeCategory === "all" ? "Shop all" : activeName ?? "Shop"}
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">
          {isLoading ? "Loading…" : `${products?.length ?? 0} ${products?.length === 1 ? "piece" : "pieces"}`}
          {q ? <> for &ldquo;{q}&rdquo;</> : null}
        </p>
      </div>

      {/* Category pills */}
      <div className="-mx-4 mb-5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        <div className="flex w-max gap-2">
          <CategoryPill label="All" count={totalCount} active={activeCategory === "all"} onClick={() => updateParam("category", null)} />
          {categories?.map((c) => (
            <CategoryPill
              key={c.id}
              label={c.name}
              count={c.count}
              active={activeCategory === c.slug}
              onClick={() => updateParam("category", c.slug)}
            />
          ))}
        </div>
      </div>

      {/* Toolbar */}
      <div className="sticky top-[65px] z-20 -mx-4 sm:top-20 mb-6 border-y border-border/60 bg-background/85 px-4 py-3 backdrop-blur-md sm:mx-0 sm:rounded-full sm:border sm:px-3 sm:py-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pieces…"
              aria-label="Search pieces"
              className="h-10 w-full rounded-full bg-secondary/60 pl-10 pr-9 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:bg-secondary"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Sheet>
            <SheetTrigger asChild>
              <button className="relative inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-medium transition-colors hover:border-primary/50 hover:text-primary lg:hidden">
                <SlidersHorizontal className="h-4 w-4" />
                <span className="hidden sm:inline">Filters</span>
                {filterCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">
                    {filterCount}
                  </span>
                )}
              </button>
            </SheetTrigger>
            <SheetContent side="left" hideClose className="flex w-[320px] flex-col gap-0 p-0">
              <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
                <div>
                  <SheetTitle className="font-serif text-xl font-normal">Filters</SheetTitle>
                  <SheetDescription className="text-xs">Refine by price, size and colour</SheetDescription>
                </div>
                <SheetClose className="flex h-9 w-9 items-center justify-center rounded-full border border-border/70 transition-all hover:rotate-90 hover:bg-secondary hover:text-primary" aria-label="Close filters">
                  <X className="h-4 w-4" />
                </SheetClose>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-6">{FiltersContent}</div>
              <div className="grid grid-cols-2 gap-2 border-t border-border/60 p-4">
                <Button variant="outline" className="rounded-full" onClick={() => setParams({ size: null, color: null, minPrice: null, maxPrice: null })}>
                  Reset
                </Button>
                <SheetClose asChild>
                  <Button className="rounded-full">Show {products?.length ?? 0}</Button>
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>

          <Select value={sort} onValueChange={(v) => updateParam("sort", v === "featured" ? null : v)}>
            <SelectTrigger
              className="h-10 w-10 shrink-0 justify-center rounded-full data-[size=default]:h-10 border-border bg-background px-0 sm:w-[190px] sm:justify-between sm:px-4 [&>svg:last-child]:hidden sm:[&>svg:last-child]:block"
              aria-label="Sort products"
            >
              <ArrowUpDown className="h-4 w-4 sm:hidden" />
              <span className="hidden sm:inline">
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent align="end" className="rounded-2xl">
              {SORTS.map((s) => (
                <SelectItem key={s.value} value={s.value} className="rounded-xl">
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex gap-8">
        {/* Desktop filters */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-40 rounded-[1.75rem] bg-card p-5 ring-1 ring-border/60">
            <div className="mb-5 flex items-center justify-between">
              <p className="font-serif text-xl">Filters</p>
              {filterCount > 0 && (
                <button
                  onClick={() => setParams({ size: null, color: null, minPrice: null, maxPrice: null })}
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              )}
            </div>
            {FiltersContent}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {anyActive && (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {activeCategory !== "all" && <Chip onClear={() => updateParam("category", null)}>{activeName}</Chip>}
              {q && <Chip onClear={() => setSearch("")}>&ldquo;{q}&rdquo;</Chip>}
              {activeSize && <Chip onClear={() => updateParam("size", null)}>Size {activeSize}</Chip>}
              {activeColor && <Chip onClear={() => updateParam("color", null)}>{activeColor}</Chip>}
              {priceActive && (
                <Chip onClear={() => setParams({ minPrice: null, maxPrice: null })}>
                  {formatPrice(minPrice)} – {formatPrice(Math.min(maxPrice, priceMax))}
                </Chip>
              )}
              <button
                onClick={() => {
                  setSearch("");
                  router.push("/shop", { scroll: false });
                }}
                className="ml-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
              >
                Clear all
              </button>
            </div>
          )}

          {isLoading ? (
            <ProductGridSkeleton />
          ) : products && products.length > 0 ? (
            <div
              className={cn(
                "grid grid-cols-2 gap-3 transition-opacity sm:gap-5 md:grid-cols-3",
                isFetching && "opacity-60"
              )}
            >
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i % 3} />
              ))}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center rounded-[2rem] bg-secondary/40 px-6 py-20 text-center"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-background text-primary">
                <Search className="h-6 w-6" />
              </div>
              <p className="mt-5 font-serif text-2xl">No pieces match</p>
              <p className="mt-2 max-w-xs text-sm text-muted-foreground">
                Try removing a filter or searching for something else.
              </p>
              <Button
                className="mt-6 rounded-full px-6"
                onClick={() => {
                  setSearch("");
                  router.push("/shop", { scroll: false });
                }}
              >
                <RotateCcw className="mr-1.5 h-4 w-4" /> Clear filters
              </Button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

function useProductsQuery() {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  return useQuery({
    queryKey: ["products", queryString],
    queryFn: async () => {
      const res = await fetch(`/api/products?${queryString}`);
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      return data.products as ShopProduct[];
    },
    placeholderData: (prev) => prev,
  });
}

/** Filter options (sizes, colours, price range) derived from the full catalogue. */
function useFacets() {
  const { data } = useQuery({
    queryKey: ["products", ""],
    queryFn: async () => {
      const res = await fetch(`/api/products`);
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      return data.products as ShopProduct[];
    },
  });
  return React.useMemo(() => {
    const all = data ?? [];
    const sizes = Array.from(new Set(all.flatMap((p) => p.sizes ?? []))).sort(
      (a, b) => (SIZE_ORDER.indexOf(a) + 1 || 99) - (SIZE_ORDER.indexOf(b) + 1 || 99)
    );
    const colorMap = new Map<string, string>();
    all.forEach((p) => p.colors?.forEach((c) => colorMap.has(c.name) || colorMap.set(c.name, c.hex)));
    const colors = Array.from(colorMap, ([name, hex]) => ({ name, hex }));
    const top = Math.max(0, ...all.map((p) => p.price));
    const priceStep = top > 10_000 ? 1_000 : top > 1_000 ? 100 : 5;
    const maxPrice = Math.max(priceStep, Math.ceil(top / priceStep) * priceStep);
    return { sizes, colors, maxPrice, priceStep };
  }, [data]);
}

function isLight(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
}

function FilterSection({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{title}</p>
        {hint && <p className="text-xs text-primary">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function CategoryPill({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count?: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm transition-all",
        active
          ? "border-primary bg-primary text-primary-foreground shadow-[0_8px_20px_-10px_rgba(107,27,60,0.6)]"
          : "border-border bg-background text-foreground/80 hover:border-primary/40 hover:text-primary"
      )}
    >
      {label}
      {typeof count === "number" && (
        <span
          className={cn(
            "rounded-full px-1.5 text-[10px] font-medium",
            active ? "bg-primary-foreground/20" : "bg-secondary text-muted-foreground"
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function Chip({ children, onClear }: { children: React.ReactNode; onClear: () => void }) {
  return (
    <span className="inline-flex h-8 items-center gap-1 rounded-full bg-secondary pl-3 pr-1 text-xs font-medium">
      {children}
      <button
        onClick={onClear}
        className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
        aria-label="Remove filter"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

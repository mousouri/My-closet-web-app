"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/* ─────────── Types (shapes returned by /api/admin/*) ─────────── */

export type Category = { id: string; name: string; slug: string; description?: string | null; image?: string | null; count?: number };
export type Collection = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  season?: string | null;
  productCount?: number;
};
export type Product = {
  id: string;
  name: string;
  slug: string;
  image: string;
  images: string;
  description: string;
  price: number;
  compareAt: number | null;
  categoryId: string;
  sizes: string;
  colors: string;
  material: string | null;
  care: string | null;
  fit: string | null;
  stock: number;
  status: string;
  featured: boolean;
  newArrival: boolean;
  category: Category | null;
  updatedAt: string;
  collections: { collectionId: string; collection: Collection }[];
};
export type OrderItem = {
  id: string;
  productId: string;
  name: string;
  slug: string;
  image: string;
  quantity: number;
  price: number;
  size?: string | null;
  color?: string | null;
};
export type Order = {
  id: string;
  number: string;
  email: string;
  status: string;
  paymentStatus: string;
  paymentProvider?: string | null;
  paymentReference?: string | null;
  total: number;
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  createdAt: string;
  shippingName: string;
  shippingLine1: string;
  shippingLine2?: string | null;
  shippingCity: string;
  shippingState?: string | null;
  shippingPostal: string;
  shippingCountry: string;
  shippingPhone?: string | null;
  user?: { id: string; name: string | null; email: string } | null;
  items: OrderItem[];
};
export type Customer = {
  id: string;
  email: string;
  name: string;
  role: string;
  source: string;
  orderCount: number;
  wishlistCount: number;
  reviewCount: number;
  totalSpent: number;
  lastOrderAt: string;
};
export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  topic: string;
  orderRef: string | null;
  message: string;
  status: "new" | "read" | "replied";
  createdAt: string;
};
export type Subscriber = { id: string; email: string; createdAt: string };

export const ORDER_STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"] as const;
export const PAYMENT_STATUSES = ["unpaid", "pending", "paid", "refunded", "failed"] as const;

/* ─────────── Fetch helpers ─────────── */

export async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data as T;
}

export async function send<T = unknown>(url: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data as T;
}

export async function uploadImage(file: File): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch("/api/admin/uploads/product-image", { method: "POST", body: formData });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Could not upload image");
  return data as { url: string };
}

/* ─────────── Formatting ─────────── */

export function dateLabel(value: string) {
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function timeAgo(value: string) {
  const diff = Date.now() - new Date(value).getTime();
  const m = Math.round(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return dateLabel(value);
}

export function titleCase(value: string) {
  return value.replace(/^\w/, (m) => m.toUpperCase());
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}

/* ─────────── UI primitives ─────────── */

export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("rounded-2xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

const STATUS_TONES: Record<string, string> = {
  // order
  pending: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  paid: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
  shipped: "bg-violet-500/12 text-violet-700 dark:text-violet-300",
  delivered: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  cancelled: "bg-muted text-muted-foreground",
  // payment
  unpaid: "bg-muted text-muted-foreground",
  refunded: "bg-orange-500/12 text-orange-700 dark:text-orange-300",
  failed: "bg-red-500/12 text-red-700 dark:text-red-300",
  // product
  active: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  draft: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  archived: "bg-muted text-muted-foreground",
  // message
  new: "bg-primary/12 text-primary",
  read: "bg-muted text-muted-foreground",
  replied: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
};

export function StatusPill({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize",
        STATUS_TONES[status] ?? "bg-muted text-muted-foreground",
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {status}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: React.ElementType; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-4 text-sm font-medium">{title}</p>
      {body && <p className="mt-1 max-w-xs text-xs text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </div>
  );
}

/** Pill tabs used for status filters. */
export function FilterTabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
}) {
  return (
    <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-secondary/60 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors",
            value === o.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {o.label}
          {typeof o.count === "number" && (
            <span className={cn("rounded-full px-1.5 text-[10px]", value === o.value ? "bg-primary text-primary-foreground" : "bg-background/70")}>
              {o.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function FieldLabel({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="text-xs font-medium text-foreground/80">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/15";

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors", checked ? "bg-primary" : "bg-border")}
    >
      <span className={cn("inline-block h-4 w-4 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
    </button>
  );
}

/** Small "type DELETE to confirm"-free confirm: click once to arm, again to run. */
export function ConfirmButton({
  onConfirm,
  children,
  confirmLabel = "Click to confirm",
  className,
  disabled,
}: {
  onConfirm: () => void;
  children: React.ReactNode;
  confirmLabel?: string;
  className?: string;
  disabled?: boolean;
}) {
  const [armed, setArmed] = React.useState(false);
  React.useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), 3000);
    return () => window.clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
        armed ? "bg-destructive text-white" : "text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
        className
      )}
    >
      {armed ? confirmLabel : children}
    </button>
  );
}

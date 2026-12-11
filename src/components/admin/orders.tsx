"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckSquare, ClipboardList, Copy, Download, Loader2, Mail, MapPin, Square, Trash2, Truck, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { canDeleteOrder } from "@/lib/order-rules";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { ProductImage } from "@/components/product-image";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  EmptyState,
  FilterTabs,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  SearchInput,
  StatusPill,
  dateLabel,
  downloadCsv,
  fetchJson,
  inputCls,
  send,
  timeAgo,
  titleCase,
  type Order,
} from "./shared";

export function useOrders() {
  return useQuery({ queryKey: ["admin-orders"], queryFn: () => fetchJson<{ orders: Order[] }>("/api/admin/orders") });
}

type Filter = "all" | (typeof ORDER_STATUSES)[number];

export function OrdersSection() {
  const { data, isLoading } = useOrders();
  const [filter, setFilter] = React.useState<Filter>("all");
  const [query, setQuery] = React.useState("");
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [confirmIds, setConfirmIds] = React.useState<string[] | null>(null);
  const qc = useQueryClient();

  const orders = data?.orders ?? [];
  const count = (s: Filter) => (s === "all" ? orders.length : orders.filter((o) => o.status === s).length);
  const filtered = orders.filter((o) => {
    const q = query.toLowerCase();
    const matches = !q || [o.number, o.email, o.shippingName, o.shippingCity].join(" ").toLowerCase().includes(q);
    return matches && (filter === "all" || o.status === filter);
  });
  const open = orders.find((o) => o.id === openId) ?? null;
  const deletable = filtered.filter(canDeleteOrder);
  const selectedIds = [...selected].filter((id) => orders.some((o) => o.id === id));
  const allSelected = deletable.length > 0 && deletable.every((o) => selected.has(o.id));
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(deletable.map((o) => o.id)));

  const removeOrders = useMutation({
    mutationFn: (ids: string[]) =>
      ids.length === 1 ? send<{ ok: true }>(`/api/admin/orders/${ids[0]}`, "DELETE").then(() => ({ deleted: 1, skipped: 0 })) : send<{ deleted: number; skipped: number }>("/api/admin/orders/bulk-delete", "POST", { ids }),
    onSuccess: (r, ids) => {
      toast.success(`${r.deleted} order${r.deleted === 1 ? "" : "s"} deleted${r.skipped ? ` · ${r.skipped} skipped (still in progress)` : ""}`);
      setSelected((s) => {
        const n = new Set(s);
        ids.forEach((id) => n.delete(id));
        return n;
      });
      if (openId && ids.includes(openId)) setOpenId(null);
      setConfirmIds(null);
      void qc.invalidateQueries({ queryKey: ["admin-orders"] });
      void qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      void qc.invalidateQueries({ queryKey: ["admin-customers"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const exportCsv = () =>
    downloadCsv(`orders-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Order", "Date", "Customer", "Email", "City", "Country", "Items", "Total", "Status", "Payment"],
      ...filtered.map((o) => [
        o.number,
        dateLabel(o.createdAt),
        o.shippingName,
        o.email,
        o.shippingCity,
        o.shippingCountry,
        o.items.reduce((n, i) => n + i.quantity, 0),
        o.total,
        o.status,
        o.paymentStatus,
      ]),
    ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          value={filter}
          onChange={setFilter}
          options={[{ value: "all" as Filter, label: "All", count: count("all") }, ...ORDER_STATUSES.map((s) => ({ value: s as Filter, label: titleCase(s), count: count(s) }))]}
        />
        <div className="flex gap-2">
          <SearchInput value={query} onChange={setQuery} placeholder="Search order, name or email" className="w-full lg:w-72" />
          <button
            onClick={exportCsv}
            disabled={!filtered.length}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium hover:bg-secondary disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> Export
          </button>
        </div>
      </div>

      {deletable.length > 0 && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors",
            selectedIds.length ? "border-primary/30 bg-primary/[0.04]" : "border-dashed border-border"
          )}
        >
          <button onClick={toggleAll} className="inline-flex h-9 items-center gap-2 rounded-lg px-2 font-medium hover:bg-secondary">
            {allSelected ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4" />}
            {allSelected ? "Clear selection" : `Select finished (${deletable.length})`}
          </button>
          <span className="text-xs text-muted-foreground">Delivered, paid or cancelled orders can be deleted.</span>
          {selectedIds.length > 0 && (
            <button
              onClick={() => setConfirmIds(selectedIds)}
              className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-destructive px-3 text-sm font-medium text-white hover:bg-destructive/90"
            >
              <Trash2 className="h-4 w-4" /> Delete {selectedIds.length}
            </button>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-lg bg-secondary/60" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={ClipboardList} title={orders.length ? "No orders match" : "No orders yet"} body={orders.length ? "Try another filter or search." : "Orders appear here as soon as customers check out."} />
        ) : (
          <>
          {/* Phones: cards */}
          <ul className="divide-y divide-border/60 md:hidden">
            {filtered.map((o) => (
              <li key={o.id} className={cn("flex items-stretch", selected.has(o.id) && "bg-primary/[0.04]")}>
                {canDeleteOrder(o) && (
                  <SelectBox checked={selected.has(o.id)} onChange={() => toggle(o.id)} label={`Select ${o.number}`} className="pl-3" />
                )}
                <button onClick={() => setOpenId(o.id)} className={cn("flex min-w-0 flex-1 items-start gap-3 py-3.5 pr-4 text-left active:bg-secondary/40", canDeleteOrder(o) ? "pl-1" : "pl-4")}>
                  <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {o.items[0] && <ProductImage src={o.items[0].image} alt="" fill sizes="44px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="truncate text-sm font-medium">{o.shippingName}</span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">{formatPrice(o.total)}</span>
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {o.number} · {timeAgo(o.createdAt)} · {o.items.reduce((n, i) => n + i.quantity, 0)} item(s)
                    </span>
                    <span className="mt-1.5 flex flex-wrap gap-1.5">
                      <StatusPill status={o.status} />
                      <StatusPill status={o.paymentStatus} />
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-secondary/30 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="w-10 py-3 pl-4">
                    {deletable.length > 0 && <SelectBox checked={allSelected} onChange={toggleAll} label="Select all finished orders" />}
                  </th>
                  <th className="px-3 py-3">Order</th>
                  <th className="px-3 py-3">Customer</th>
                  <th className="px-3 py-3">Items</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Payment</th>
                  <th className="px-5 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((o) => (
                  <tr key={o.id} onClick={() => setOpenId(o.id)} className={cn("cursor-pointer transition-colors hover:bg-secondary/20", selected.has(o.id) && "bg-primary/[0.04]")}>
                    <td className="w-10 py-3 pl-4" onClick={(e) => e.stopPropagation()}>
                      {canDeleteOrder(o) && <SelectBox checked={selected.has(o.id)} onChange={() => toggle(o.id)} label={`Select ${o.number}`} />}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium">{o.number}</p>
                      <p className="text-xs text-muted-foreground" title={new Date(o.createdAt).toLocaleString()}>
                        {timeAgo(o.createdAt)}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="max-w-[200px] truncate">{o.shippingName}</p>
                      <p className="max-w-[200px] truncate text-xs text-muted-foreground">{o.email}</p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex -space-x-2">
                          {o.items.slice(0, 3).map((it) => (
                            <span key={it.id} className="relative h-9 w-7 overflow-hidden rounded-md bg-muted ring-2 ring-card">
                              <ProductImage src={it.image} alt="" fill sizes="28px" className="object-cover" />
                            </span>
                          ))}
                        </div>
                        <span className="text-xs text-muted-foreground">{o.items.reduce((n, i) => n + i.quantity, 0)}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill status={o.status} />
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill status={o.paymentStatus} />
                    </td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatPrice(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent hideClose className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
          {open && <OrderDetail order={open} onClose={() => setOpenId(null)} onDelete={() => setConfirmIds([open.id])} />}
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!confirmIds} onOpenChange={(v) => !v && !removeOrders.isPending && setConfirmIds(null)}>
        <AlertDialogContent className="max-w-sm rounded-2xl">
          <AlertDialogHeader className="items-center text-center sm:text-center">
            <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Trash2 className="h-5 w-5" />
            </span>
            <AlertDialogTitle>
              Delete {confirmIds?.length === 1 ? "this order" : `${confirmIds?.length ?? 0} orders`}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmIds?.length === 1
                ? `Order ${orders.find((o) => o.id === confirmIds?.[0])?.number ?? ""} and its items will be removed permanently. This can't be undone.`
                : "These orders and their items will be removed permanently. This can't be undone."}{" "}
              It will also disappear from the customer&apos;s order history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-center">
            <AlertDialogCancel disabled={removeOrders.isPending} className="rounded-lg">
              Keep
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={removeOrders.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (confirmIds) removeOrders.mutate(confirmIds);
              }}
              className="rounded-lg bg-destructive text-white hover:bg-destructive/90"
            >
              {removeOrders.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Deleting…
                </>
              ) : (
                "Delete permanently"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SelectBox({ checked, onChange, label, className }: { checked: boolean; onChange: () => void; label: string; className?: string }) {
  return (
    <span className={cn("flex items-center", className)}>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={label}
        onClick={(e) => {
          e.stopPropagation();
          onChange();
        }}
        className={cn(
          "flex h-6 w-6 items-center justify-center rounded-md border-2 transition-colors",
          checked ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary/60"
        )}
      >
        {checked && (
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
            <path d="M3 8.5 6.5 12 13 4.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
    </span>
  );
}

const STEPS = ["pending", "paid", "shipped", "delivered"] as const;

function OrderDetail({ order, onClose, onDelete }: { order: Order; onClose: () => void; onDelete: () => void }) {
  const qc = useQueryClient();
  const [reference, setReference] = React.useState(order.paymentReference ?? "");
  const update = useMutation({
    mutationFn: (patch: Record<string, unknown>) => send(`/api/admin/orders/${order.id}`, "PATCH", patch),
    onSuccess: () => {
      toast.success("Order updated");
      void qc.invalidateQueries({ queryKey: ["admin-orders"] });
      void qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      void qc.invalidateQueries({ queryKey: ["admin-customers"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const stepIndex = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  const nextStep = stepIndex >= 0 && stepIndex < STEPS.length - 1 ? STEPS[stepIndex + 1] : null;
  const address = [order.shippingLine1, order.shippingLine2, `${order.shippingCity}${order.shippingState ? `, ${order.shippingState}` : ""} ${order.shippingPostal}`, order.shippingCountry]
    .filter(Boolean)
    .join("\n");

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-border/60 px-6 py-4">
        <div>
          <SheetTitle className="text-lg font-semibold">{order.number}</SheetTitle>
          <SheetDescription className="text-xs">Placed {new Date(order.createdAt).toLocaleString()}</SheetDescription>
        </div>
        <button onClick={onClose} className="rounded-lg p-2 text-muted-foreground hover:bg-secondary" aria-label="Close">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
        {/* Progress */}
        {order.status === "cancelled" ? (
          <div className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">This order was cancelled.</div>
        ) : (
          <div>
            <ol className="flex items-center">
              {STEPS.map((s, i) => (
                <li key={s} className="flex flex-1 items-center last:flex-none">
                  <span
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold",
                      i <= stepIndex ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                    )}
                    title={titleCase(s)}
                  >
                    {i + 1}
                  </span>
                  {i < STEPS.length - 1 && <span className={cn("mx-1 h-0.5 flex-1 rounded", i < stepIndex ? "bg-primary" : "bg-border")} />}
                </li>
              ))}
            </ol>
            <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
              {STEPS.map((s) => (
                <span key={s} className="capitalize">
                  {s}
                </span>
              ))}
            </div>
            {nextStep && (
              <button
                onClick={() => update.mutate({ status: nextStep, ...(nextStep === "paid" && { paymentStatus: "paid" }) })}
                disabled={update.isPending}
                className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-70"
              >
                <Truck className="h-4 w-4" /> Mark as {nextStep}
              </button>
            )}
          </div>
        )}

        {/* Controls */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-foreground/80">Order status</span>
            <select className={cn(inputCls, "mt-1.5 capitalize")} value={order.status} onChange={(e) => update.mutate({ status: e.target.value })}>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {titleCase(s)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-foreground/80">Payment{order.paymentProvider ? ` · ${order.paymentProvider}` : ""}</span>
            <select className={cn(inputCls, "mt-1.5 capitalize")} value={order.paymentStatus} onChange={(e) => update.mutate({ paymentStatus: e.target.value })}>
              {PAYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {titleCase(s)}
                </option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="text-xs font-medium text-foreground/80">Payment reference</span>
            <div className="mt-1.5 flex gap-2">
              <input className={inputCls} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. M-Pesa or bank transaction ID" />
              <button
                type="button"
                onClick={() => update.mutate({ paymentReference: reference.trim() || null })}
                disabled={reference === (order.paymentReference ?? "")}
                className="h-10 shrink-0 rounded-lg border border-border px-3 text-sm font-medium hover:bg-secondary disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </label>
        </div>

        {/* Items */}
        <div>
          <h3 className="mb-3 text-sm font-semibold">Items</h3>
          <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
            {order.items.map((it) => (
              <li key={it.id} className="flex items-center gap-3 p-3">
                <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                  <ProductImage src={it.image} alt="" fill sizes="44px" className="object-cover" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{it.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {[it.size && `Size ${it.size}`, it.color].filter(Boolean).join(" · ") || "—"} · {formatPrice(it.price)} × {it.quantity}
                  </p>
                </div>
                <span className="text-sm font-medium tabular-nums">{formatPrice(it.price * it.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1.5 text-sm">
            <Row label="Subtotal" value={formatPrice(order.subtotal)} />
            {order.discount > 0 && <Row label="Discount" value={`−${formatPrice(order.discount)}`} />}
            <Row label="Shipping" value={order.shipping ? formatPrice(order.shipping) : "Free"} />
            <Row label="Tax" value={formatPrice(order.tax)} />
            <div className="flex justify-between border-t border-border/60 pt-2 font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatPrice(order.total)}</dd>
            </div>
          </dl>
        </div>

        {/* Customer */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customer</p>
            <p className="mt-2 text-sm font-medium">{order.shippingName}</p>
            <p className="text-xs text-muted-foreground">{order.email}</p>
            {order.shippingPhone && (
              <a href={`tel:${order.shippingPhone.replace(/\s/g, "")}`} className="text-xs text-muted-foreground hover:text-primary">
                {order.shippingPhone}
              </a>
            )}
            <p className="mt-1 text-[11px] text-muted-foreground">{order.user ? "Has an account" : "Guest checkout"}</p>
            <a
              href={`mailto:${order.email}?subject=${encodeURIComponent(`Your order ${order.number}`)}`}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              <Mail className="h-3.5 w-3.5" /> Email customer
            </a>
          </div>
          <div className="rounded-xl border border-border/70 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" /> Ship to
            </p>
            <p className="mt-2 whitespace-pre-line text-sm">{address}</p>
            <button
              onClick={() => {
                void navigator.clipboard.writeText(`${order.shippingName}\n${address}`);
                toast.success("Address copied");
              }}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              <Copy className="h-3.5 w-3.5" /> Copy address
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-border/60 px-6 py-4">
        {canDeleteOrder(order) ? (
          <button
            onClick={onDelete}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-destructive/30 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" /> Delete order
          </button>
        ) : (
          <p className="text-center text-xs text-muted-foreground">
            Orders can be deleted once they&apos;re delivered, paid or cancelled.
          </p>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-muted-foreground">
      <dt>{label}</dt>
      <dd className="tabular-nums text-foreground">{value}</dd>
    </div>
  );
}

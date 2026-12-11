"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Ban,
  Check,
  CircleDollarSign,
  ClipboardCheck,
  HelpCircle,
  Link2,
  Loader2,
  MapPin,
  Package,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { ProductImage } from "@/components/product-image";
import { useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export type AccountOrder = {
  id: string;
  number: string;
  status: string;
  paymentStatus: string;
  paymentProvider: string | null;
  total: number;
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  shippingName: string;
  shippingLine1: string;
  shippingLine2: string | null;
  shippingCity: string;
  shippingState: string | null;
  shippingCountry: string;
  items: { id: string; productId: string; name: string; slug: string; image: string; quantity: number; price: number; size?: string | null; color?: string | null }[];
};

type Tab = "active" | "delivered" | "cancelled";

const STATUS_LABEL: Record<string, string> = {
  pending: "Order placed",
  paid: "Payment confirmed",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
const STATUS_TONE: Record<string, string> = {
  pending: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  paid: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
  shipped: "bg-violet-500/12 text-violet-700 dark:text-violet-300",
  delivered: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  cancelled: "bg-muted text-muted-foreground",
};

const fmtDate = (d: string | null | undefined, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) =>
  d ? new Date(d).toLocaleDateString("en-US", opts) : null;

const itemCount = (o: AccountOrder) => o.items.reduce((n, i) => n + i.quantity, 0);

export function OrderHistory({ orders, meKey }: { orders: AccountOrder[]; meKey: readonly unknown[] }) {
  const active = orders.filter((o) => ["pending", "paid", "shipped"].includes(o.status));
  const delivered = orders.filter((o) => o.status === "delivered");
  const cancelled = orders.filter((o) => o.status === "cancelled");
  const [tab, setTab] = React.useState<Tab>(active.length || !delivered.length ? "active" : "delivered");
  const [openId, setOpenId] = React.useState<string | null>(null);
  const list = tab === "active" ? active : tab === "delivered" ? delivered : cancelled;
  const open = orders.find((o) => o.id === openId) ?? null;

  const tabs: { id: Tab; label: string; count: number; icon: React.ElementType }[] = [
    { id: "active", label: "In progress", count: active.length, icon: Truck },
    { id: "delivered", label: "Delivered", count: delivered.length, icon: PackageCheck },
    ...(cancelled.length ? [{ id: "cancelled" as Tab, label: "Cancelled", count: cancelled.length, icon: Ban }] : []),
  ];

  return (
    <section id="orders" className="scroll-mt-28 rounded-[1.75rem] bg-card p-4 ring-1 ring-border/60 sm:rounded-[2rem] sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl">My orders</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Track deliveries and see everything you&apos;ve bought.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex gap-1 overflow-x-auto rounded-full bg-secondary/60 p-1" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "relative inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors",
              tab === t.id ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab === t.id && (
              <motion.span layoutId="orders-tab" className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
            )}
            <t.icon className="relative h-4 w-4" />
            <span className="relative">{t.label}</span>
            <span className={cn("relative rounded-full px-1.5 text-[11px]", tab === t.id ? "bg-primary-foreground/20" : "bg-background")}>{t.count}</span>
          </button>
        ))}
      </div>

      {/* List */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="mt-5">
          {list.length === 0 ? (
            <EmptyTab tab={tab} hasAny={orders.length > 0} />
          ) : (
            <ul className="space-y-3">
              {list.map((o) => (
                <OrderCard key={o.id} order={o} onOpen={() => setOpenId(o.id)} />
              ))}
            </ul>
          )}
        </motion.div>
      </AnimatePresence>

      <ClaimOrder meKey={meKey} />

      <Sheet open={!!open} onOpenChange={(v) => !v && setOpenId(null)}>
        <SheetContent hideClose className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
          {open && <OrderDetail order={open} onClose={() => setOpenId(null)} />}
        </SheetContent>
      </Sheet>
    </section>
  );
}

function EmptyTab({ tab, hasAny }: { tab: Tab; hasAny: boolean }) {
  const copy =
    tab === "active"
      ? { icon: Truck, title: hasAny ? "Nothing on the way" : "No orders yet", body: hasAny ? "All your orders have arrived." : "When you place an order, you can track it here." }
      : tab === "delivered"
        ? { icon: PackageCheck, title: "No deliveries yet", body: "Orders that reach you will be listed here." }
        : { icon: Ban, title: "No cancelled orders", body: "" };
  return (
    <div className="flex flex-col items-center rounded-[1.5rem] bg-secondary/40 px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-background text-primary">
        <copy.icon className="h-6 w-6" />
      </span>
      <p className="mt-4 font-serif text-xl">{copy.title}</p>
      {copy.body && <p className="mt-1 max-w-xs text-sm text-muted-foreground">{copy.body}</p>}
      {!hasAny && (
        <Link href="/shop" className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground">
          Start shopping <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

function OrderCard({ order, onOpen }: { order: AccountOrder; onOpen: () => void }) {
  const delivered = order.status === "delivered";
  return (
    <li>
      <button
        onClick={onOpen}
        className="group w-full rounded-[1.5rem] border border-border/60 p-4 text-left transition-all hover:border-primary/30 hover:shadow-[0_18px_36px_-26px_rgba(107,27,60,0.5)] sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", STATUS_TONE[order.status] ?? STATUS_TONE.pending)}>
              {delivered ? <Check className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
              {STATUS_LABEL[order.status] ?? order.status}
            </span>
            <p className="mt-2 text-sm font-semibold">
              {delivered && order.deliveredAt
                ? `Delivered ${fmtDate(order.deliveredAt, { weekday: "short", month: "short", day: "numeric" })}`
                : order.status === "shipped"
                  ? "Your order is on its way"
                  : order.status === "cancelled"
                    ? `Cancelled ${fmtDate(order.cancelledAt) ?? ""}`
                    : order.paymentStatus === "paid"
                      ? "Being prepared for delivery"
                      : order.paymentProvider === "Cash on delivery"
                        ? "Being prepared · pay on delivery"
                        : "Waiting for payment confirmation"}
            </p>
            <p className="text-xs text-muted-foreground">
              {order.number} · Ordered {fmtDate(order.createdAt)} · {itemCount(order)} item{itemCount(order) === 1 ? "" : "s"}
            </p>
          </div>
          <span className="text-base font-semibold tabular-nums">{formatPrice(order.total)}</span>
        </div>

        {order.status !== "cancelled" && <MiniTracker order={order} />}

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex -space-x-2">
            {order.items.slice(0, 4).map((it) => (
              <span key={it.id} className="relative h-14 w-11 overflow-hidden rounded-lg bg-muted ring-2 ring-card">
                <ProductImage src={it.image} alt={it.name} fill sizes="44px" className="object-cover" />
              </span>
            ))}
            {order.items.length > 4 && (
              <span className="flex h-14 w-11 items-center justify-center rounded-lg bg-secondary text-xs font-medium ring-2 ring-card">+{order.items.length - 4}</span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
            Details <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </button>
    </li>
  );
}

const STEPS = ["pending", "paid", "shipped", "delivered"] as const;

function stepIndex(o: AccountOrder) {
  if (o.status === "delivered") return 3;
  if (o.status === "shipped") return 2;
  if (o.status === "paid" || o.paymentStatus === "paid") return 1;
  return 0;
}

function MiniTracker({ order }: { order: AccountOrder }) {
  const idx = stepIndex(order);
  return (
    <div className="mt-4 flex items-center gap-1.5" aria-label={`Progress: ${STATUS_LABEL[STEPS[idx]]}`}>
      {STEPS.map((s, i) => (
        <span key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
          <motion.span
            className="block h-full rounded-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: i <= idx ? "100%" : "0%" }}
            transition={{ duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
          />
        </span>
      ))}
    </div>
  );
}

function OrderDetail({ order, onClose }: { order: AccountOrder; onClose: () => void }) {
  const add = useCart((s) => s.add);
  const setCartOpen = useCart((s) => s.setOpen);
  const idx = stepIndex(order);
  const cancelled = order.status === "cancelled";

  const timeline = [
    { label: "Order placed", icon: ClipboardCheck, date: order.createdAt, done: true },
    {
      label: order.paymentProvider === "Cash on delivery" ? "Pay on delivery" : "Payment confirmed",
      icon: CircleDollarSign,
      date: order.paidAt,
      done: idx >= 1 || order.paymentStatus === "paid",
      note: order.paymentStatus !== "paid" && !cancelled ? (order.paymentProvider === "Cash on delivery" ? "Pay when it arrives" : "Waiting for your payment") : undefined,
    },
    { label: "Shipped", icon: Truck, date: order.shippedAt, done: idx >= 2 },
    { label: "Delivered", icon: PackageCheck, date: order.deliveredAt, done: idx >= 3 },
  ];

  const buyAgain = () => {
    order.items.forEach((it) =>
      add({ id: it.productId, slug: it.slug, name: it.name, image: it.image, price: it.price, size: it.size ?? undefined, color: it.color ?? undefined }, it.quantity, { open: false })
    );
    toast.success("Added to your bag", { description: "Prices are updated at checkout." });
    onClose();
    setCartOpen(true);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-border/60 px-6 py-5">
        <div>
          <SheetTitle className="font-serif text-2xl font-normal">Order {order.number}</SheetTitle>
          <SheetDescription className="text-xs">Placed {fmtDate(order.createdAt, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</SheetDescription>
        </div>
        <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full border border-border/70 transition hover:rotate-90 hover:bg-secondary" aria-label="Close">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
        {/* Timeline */}
        {cancelled ? (
          <div className="flex items-center gap-3 rounded-2xl bg-muted px-4 py-3 text-sm">
            <Ban className="h-4 w-4 text-muted-foreground" /> This order was cancelled{order.cancelledAt ? ` on ${fmtDate(order.cancelledAt)}` : ""}.
          </div>
        ) : (
          <ol className="relative space-y-5">
            {timeline.map((t, i) => (
              <li key={t.label} className="relative flex gap-4">
                {i < timeline.length - 1 && (
                  <span className={cn("absolute left-[17px] top-9 h-[calc(100%-4px)] w-0.5 rounded", timeline[i + 1].done ? "bg-primary" : "bg-border")} />
                )}
                <span
                  className={cn(
                    "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                    t.done ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                  )}
                >
                  {t.done ? <Check className="h-4 w-4" /> : <t.icon className="h-4 w-4" />}
                </span>
                <div className="pt-1.5">
                  <p className={cn("text-sm font-medium", !t.done && "text-muted-foreground")}>{t.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.done && t.date ? fmtDate(t.date, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : t.note ?? (t.done ? "" : "Not yet")}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}

        {/* Items */}
        <div>
          <h3 className="text-sm font-semibold">Items</h3>
          <ul className="mt-3 space-y-3">
            {order.items.map((it) => (
              <li key={it.id} className="flex gap-3">
                <Link href={`/product/${it.slug}`} className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                  <ProductImage src={it.image} alt={it.name} fill sizes="64px" className="object-cover" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col py-0.5">
                  <Link href={`/product/${it.slug}`} className="line-clamp-1 font-serif text-base hover:text-primary">
                    {it.name}
                  </Link>
                  <span className="text-xs text-muted-foreground">
                    {[it.size && `Size ${it.size}`, it.color, `Qty ${it.quantity}`].filter(Boolean).join(" · ")}
                  </span>
                  <span className="mt-auto text-sm font-medium tabular-nums">{formatPrice(it.price * it.quantity)}</span>
                </div>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t border-border/60 pt-4 text-sm">
            <Row label="Subtotal" value={formatPrice(order.subtotal)} />
            {order.discount > 0 && <Row label="Discount" value={`−${formatPrice(order.discount)}`} />}
            <Row label="Delivery" value={order.shipping ? formatPrice(order.shipping) : "Free"} />
            {order.tax > 0 && <Row label="Tax" value={formatPrice(order.tax)} />}
            <div className="flex justify-between border-t border-border/60 pt-2 text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatPrice(order.total)}</dd>
            </div>
          </dl>
        </div>

        {/* Delivery + payment */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-border/70 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" /> Delivery to
            </p>
            <p className="mt-2 text-sm">
              {order.shippingName}
              <br />
              {order.shippingLine1}
              {order.shippingLine2 && (
                <>
                  <br />
                  {order.shippingLine2}
                </>
              )}
              <br />
              {[order.shippingCity, order.shippingState].filter(Boolean).join(", ")}
              <br />
              {order.shippingCountry}
            </p>
          </div>
          <div className="rounded-2xl border border-border/70 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <CircleDollarSign className="h-3.5 w-3.5" /> Payment
            </p>
            <p className="mt-2 text-sm">{order.paymentProvider ?? "—"}</p>
            <p className="text-xs capitalize text-muted-foreground">{order.paymentStatus === "paid" ? `Paid ${fmtDate(order.paidAt) ?? ""}` : order.paymentStatus}</p>
            {order.paymentStatus !== "paid" && !cancelled && order.paymentProvider !== "Cash on delivery" && (
              <Link href={`/order/success?number=${order.number}`} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                How to pay <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-border/60 px-6 py-4">
        <Link
          href={`/contact?order=${encodeURIComponent(order.number)}`}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border text-sm font-medium transition hover:border-primary/40 hover:bg-secondary"
        >
          <HelpCircle className="h-4 w-4" /> Get help
        </Link>
        <button onClick={buyAgain} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium text-primary-foreground transition hover:bg-primary/90">
          <RotateCcw className="h-4 w-4" /> Buy again
        </button>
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

function ClaimOrder({ meKey }: { meKey: readonly unknown[] }) {
  const qc = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [number, setNumber] = React.useState("");
  const claim = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/account/orders/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not add that order");
      return data as { already?: boolean };
    },
    onSuccess: (d) => {
      toast.success(d.already ? "That order is already in your account" : "Order added to your account");
      setNumber("");
      setOpen(false);
      void qc.invalidateQueries({ queryKey: meKey });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <div className="mt-6 rounded-[1.5rem] border border-dashed border-border p-4">
      {!open ? (
        <button onClick={() => setOpen(true)} className="flex w-full items-center gap-3 text-left text-sm">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-primary">
            <Link2 className="h-4 w-4" />
          </span>
          <span className="flex-1">
            <span className="block font-medium">Missing an order?</span>
            <span className="block text-xs text-muted-foreground">Add an order you placed without signing in.</span>
          </span>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (number.trim()) claim.mutate();
          }}
        >
          <p className="text-sm font-medium">Add a guest order</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Enter the order number from your confirmation. It must have been placed with this account&apos;s email.</p>
          <div className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <Package className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                autoFocus
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="YC-XXXXXXXX-123"
                aria-label="Order number"
                className="h-11 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm uppercase outline-none placeholder:normal-case focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
            <button
              type="submit"
              disabled={!number.trim() || claim.isPending}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60"
            >
              {claim.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />} Add
            </button>
            <button type="button" onClick={() => setOpen(false)} className="h-11 rounded-xl px-3 text-sm text-muted-foreground hover:bg-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

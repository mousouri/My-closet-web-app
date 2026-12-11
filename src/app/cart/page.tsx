"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Lock, Minus, Plus, RefreshCw, ShieldCheck, ShoppingBag, Tag, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import { ProductImage } from "@/components/product-image";
import { useCart, cartSubtotal } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { useStoreSettings } from "@/hooks/use-store-settings";
import { computeTotals } from "@/lib/settings-shared";

export default function CartPage() {
  const items = useCart((s) => s.items);
  const add = useCart((s) => s.add);
  const updateQty = useCart((s) => s.updateQty);
  const remove = useCart((s) => s.remove);
  const clearCart = useCart((s) => s.clear);
  const settings = useStoreSettings();
  // Promo codes are applied at checkout, so totals here are before any discount.
  const { subtotal, shipping, tax, total } = computeTotals(cartSubtotal(items), 0, settings);
  const count = items.reduce((n, i) => n + i.quantity, 0);
  const remaining = settings.freeShippingThreshold > 0 ? Math.max(0, settings.freeShippingThreshold - subtotal) : 0;
  const progress = settings.freeShippingThreshold > 0 ? Math.min(100, (subtotal / settings.freeShippingThreshold) * 100) : 100;

  const onClear = () => {
    const snapshot = items;
    clearCart();
    toast("Your bag was cleared", {
      action: { label: "Undo", onClick: () => snapshot.forEach(({ quantity, ...item }) => add(item, quantity, { open: false })) },
    });
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 py-16 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-secondary text-primary">
          <ShoppingBag className="h-8 w-8" />
        </span>
        <h1 className="mt-6 font-serif text-4xl">Your bag is empty</h1>
        <p className="mt-2 text-sm text-muted-foreground">Once you add a piece, it&apos;ll show up here.</p>
        <Link href="/shop" className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground">
          Shop the edit <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-32 pt-6 sm:px-6 sm:pt-10 lg:px-8 lg:pb-16">
      <Link href="/shop" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Continue shopping
      </Link>
      <div className="mt-3 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl sm:text-5xl">Your bag</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {count} item{count === 1 ? "" : "s"}
          </p>
        </div>
        <button
          onClick={onClear}
          className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" /> <span className="hidden min-[360px]:inline">Clear all</span>
        </button>
      </div>

      {/* Free delivery progress */}
      {settings.freeShippingThreshold > 0 && (
        <div className="mt-6 rounded-2xl bg-secondary/60 px-4 py-3">
          <p className="flex items-center gap-2 text-sm">
            <Truck className="h-4 w-4 shrink-0 text-primary" />
            {remaining > 0 ? (
              <span className="text-muted-foreground">
                Add <span className="font-semibold text-primary">{formatPrice(remaining)}</span> more for free delivery
              </span>
            ) : (
              <span className="font-medium text-primary">You&apos;ve unlocked free delivery</span>
            )}
          </p>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-background">
            <motion.div className="h-full rounded-full bg-primary" initial={false} animate={{ width: `${progress}%` }} transition={{ duration: 0.6 }} />
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Items */}
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <motion.li
                key={`${item.id}-${item.size ?? ""}-${item.color ?? ""}`}
                layout
                exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                className="flex gap-3 rounded-[1.5rem] border border-border/60 bg-card p-3 sm:gap-4 sm:p-4"
              >
                <Link href={`/product/${item.slug}`} className="relative h-28 w-[5.5rem] shrink-0 overflow-hidden rounded-xl bg-muted sm:h-36 sm:w-28">
                  <ProductImage src={item.image} alt={item.name} fill sizes="112px" className="object-cover" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/product/${item.slug}`} className="line-clamp-2 font-serif text-base leading-snug hover:text-primary sm:text-lg">
                        {item.name}
                      </Link>
                      {(item.size || item.color) && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {item.size && <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">Size {item.size}</span>}
                          {item.color && <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">{item.color}</span>}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => remove(item.id, item.size, item.color)}
                      className="-mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
                    <div className="flex items-center rounded-full bg-secondary/70 p-1">
                      <button
                        className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-background hover:text-primary"
                        onClick={() => updateQty(item.id, item.size, item.color, item.quantity - 1)}
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                      <button
                        className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-background hover:text-primary"
                        onClick={() => updateQty(item.id, item.size, item.color, item.quantity + 1)}
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-semibold tabular-nums">{formatPrice(item.price * item.quantity)}</p>
                      {item.quantity > 1 && <p className="text-[11px] text-muted-foreground">{formatPrice(item.price)} each</p>}
                    </div>
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        {/* Summary */}
        <aside>
          <div className="rounded-[1.75rem] border border-border/70 bg-card p-6 lg:sticky lg:top-28">
            <h2 className="font-serif text-2xl">Summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <Row label={`Subtotal (${count} item${count === 1 ? "" : "s"})`} value={formatPrice(subtotal)} />
              <Row label="Delivery" value={shipping === 0 ? "Free" : formatPrice(shipping)} />
              {tax > 0 && <Row label="Estimated tax" value={formatPrice(tax)} />}
            </dl>
            <div className="mt-4 flex items-baseline justify-between border-t border-border/60 pt-4">
              <span className="text-sm font-medium">Estimated total</span>
              <span className="font-serif text-3xl tabular-nums">{formatPrice(total)}</span>
            </div>
            <p className="mt-3 flex items-center gap-2 rounded-xl bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
              <Tag className="h-3.5 w-3.5 shrink-0 text-primary" /> Have a promo code? Add it at checkout.
            </p>
            <Link
              href="/checkout"
              className="group mt-5 hidden h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium text-primary-foreground shadow-[0_14px_30px_-14px_rgba(107,27,60,0.7)] transition hover:bg-primary/90 lg:flex"
            >
              <Lock className="h-4 w-4" /> Checkout <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <ul className="mt-5 grid grid-cols-3 gap-2 border-t border-border/60 pt-4 text-center text-[11px] text-muted-foreground">
              <li className="flex flex-col items-center gap-1">
                <ShieldCheck className="h-4 w-4 text-primary" /> Secure
              </li>
              <li className="flex flex-col items-center gap-1">
                <RefreshCw className="h-4 w-4 text-primary" /> 30-day returns
              </li>
              <li className="flex flex-col items-center gap-1">
                <Truck className="h-4 w-4 text-primary" /> Tracked delivery
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {/* Phone checkout bar */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-4 pt-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-muted-foreground">Estimated total</p>
            <p className="text-lg font-semibold tabular-nums">{formatPrice(total)}</p>
          </div>
          <Link href="/checkout" className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground">
            Checkout <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-muted-foreground">
      <dt>{label}</dt>
      <dd className="tabular-nums text-foreground">{value}</dd>
    </div>
  );
}

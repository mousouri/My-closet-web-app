"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/product-image";
import { useCart, cartSubtotal, cartCount } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { ShoppingBag, Trash2, Plus, Minus, X, Truck, ArrowRight, Lock } from "lucide-react";
import { toast } from "sonner";
import { useStoreSettings } from "@/hooks/use-store-settings";

export function CartSheet() {
  const isOpen = useCart((s) => s.isOpen);
  const setOpen = useCart((s) => s.setOpen);
  const items = useCart((s) => s.items);
  const add = useCart((s) => s.add);
  const updateQty = useCart((s) => s.updateQty);
  const remove = useCart((s) => s.remove);
  const clearCart = useCart((s) => s.clear);
  const subtotal = cartSubtotal(items);
  const count = cartCount(items);
  const { freeShippingThreshold } = useStoreSettings();
  const remaining = Math.max(0, freeShippingThreshold - subtotal);
  const progress = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  // Clearing is instant but undoable, so nobody loses their bag by accident.
  const onClear = () => {
    const snapshot = items;
    clearCart();
    toast("Your bag was cleared", {
      action: {
        label: "Undo",
        onClick: () => snapshot.forEach(({ quantity, ...item }) => add(item, quantity, { open: false })),
      },
    });
  };

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent hideClose className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        {/* Header: title on the left, actions grouped on the right */}
        <div className="flex items-center justify-between gap-3 border-b border-border/60 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
              <ShoppingBag className="h-[18px] w-[18px]" />
            </div>
            <div>
              <SheetTitle className="font-serif text-xl font-normal leading-none">Your bag</SheetTitle>
              <SheetDescription className="mt-1 text-xs">
                {count === 0 ? "No items yet" : `${count} ${count === 1 ? "item" : "items"}`}
              </SheetDescription>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear all
              </button>
            )}
            <SheetClose
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border/70 text-foreground/70 transition-all hover:rotate-90 hover:border-primary/40 hover:bg-secondary hover:text-primary"
              aria-label="Close bag"
            >
              <X className="h-4 w-4" />
            </SheetClose>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-12 text-center">
            <motion.div
              className="flex h-20 w-20 items-center justify-center rounded-full bg-secondary"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <ShoppingBag className="h-8 w-8 text-primary/60" />
            </motion.div>
            <div>
              <p className="font-serif text-2xl">Your bag is empty</p>
              <p className="mt-1 text-sm text-muted-foreground">Find something effortlessly elegant.</p>
            </div>
            <Button asChild className="rounded-full px-7" onClick={() => setOpen(false)}>
              <Link href="/shop">
                Start shopping <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        ) : (
          <>
            {/* Free shipping progress */}
            <div className="px-5 pt-4">
              <div className="rounded-2xl bg-secondary/60 px-4 py-3">
                <p className="flex items-center gap-2 text-xs">
                  <Truck className="h-4 w-4 shrink-0 text-primary" />
                  {remaining > 0 ? (
                    <span className="text-muted-foreground">
                      Add <span className="font-semibold text-primary">{formatPrice(remaining)}</span> more for free shipping
                    </span>
                  ) : (
                    <span className="font-medium text-primary">You&apos;ve unlocked free shipping</span>
                  )}
                </p>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-background">
                  <motion.div
                    className="h-full rounded-full bg-primary"
                    initial={false}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="sc-elegant flex-1 overflow-y-auto px-5 py-4">
              <ul className="space-y-3">
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <motion.li
                      key={`${item.id}-${item.size ?? ""}-${item.color ?? ""}`}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                      className="flex gap-3 rounded-2xl border border-border/60 bg-card p-2.5"
                    >
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={() => setOpen(false)}
                        className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-muted"
                      >
                        <ProductImage src={item.image} alt={item.name} fill className="object-cover" sizes="80px" />
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col py-0.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              href={`/product/${item.slug}`}
                              onClick={() => setOpen(false)}
                              className="line-clamp-1 font-serif text-base leading-snug hover:text-primary"
                            >
                              {item.name}
                            </Link>
                            {(item.size || item.color) && (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {item.size && (
                                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                    Size {item.size}
                                  </span>
                                )}
                                {item.color && (
                                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                    {item.color}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                          <button
                            onClick={() => remove(item.id, item.size, item.color)}
                            className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="mt-auto flex items-center justify-between pt-2">
                          <div className="flex items-center rounded-full bg-secondary/70 p-0.5">
                            <button
                              className="flex h-7 w-7 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-background hover:text-primary"
                              onClick={() => updateQty(item.id, item.size, item.color, item.quantity - 1)}
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-7 text-center text-xs font-semibold tabular-nums">{item.quantity}</span>
                            <button
                              className="flex h-7 w-7 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-background hover:text-primary"
                              onClick={() => updateQty(item.id, item.size, item.color, item.quantity + 1)}
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold">{formatPrice(item.price * item.quantity)}</span>
                        </div>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </div>

            {/* Summary */}
            <div className="border-t border-border/60 bg-background px-5 pb-5 pt-4 shadow-[0_-12px_24px_-16px_rgba(107,27,60,0.18)]">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">Subtotal</span>
                <span className="font-serif text-2xl">{formatPrice(subtotal)}</span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">Shipping & taxes calculated at checkout.</p>
              <div className="mt-4 flex flex-col gap-2">
                <Button asChild size="lg" className="h-12 w-full rounded-full text-sm" onClick={() => setOpen(false)}>
                  <Link href="/checkout">
                    <Lock className="mr-1.5 h-3.5 w-3.5" /> Checkout · {formatPrice(subtotal)}
                  </Link>
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="outline" className="rounded-full" onClick={() => setOpen(false)}>
                    <Link href="/cart">View bag</Link>
                  </Button>
                  <Button variant="ghost" className="rounded-full" onClick={() => setOpen(false)}>
                    Keep shopping
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

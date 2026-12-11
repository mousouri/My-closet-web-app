import Link from "next/link";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { DressMark } from "@/components/brand-logo";
import { Check, Package, Mail, ArrowRight, Smartphone, Building2, Banknote } from "lucide-react";
import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

async function getOrder(number: string) {
  return db.order.findUnique({
    where: { number },
    include: { items: true },
  });
}

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ number?: string }>;
}) {
  const { number } = await searchParams;
  if (!number) notFound();
  const [order, settings] = await Promise.all([getOrder(number), getSettings()]);
  if (!order) notFound();
  const awaitingPayment = order.paymentStatus !== "paid" && order.status !== "cancelled";

  const estimatedDelivery = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000);
  const fmt = estimatedDelivery.toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric",
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
          <Check className="h-8 w-8 text-primary" />
        </div>
        <DressMark className="mx-auto mt-6 h-8 w-8 text-primary" />
        <p className="mt-3 text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">Thank you</p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl">{awaitingPayment ? "Order received" : "Your order is confirmed"}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Order <span className="font-medium text-foreground">{order.number}</span> · keep this number for reference
        </p>
      </div>

      {awaitingPayment && order.paymentProvider && (
        <div className="mt-10 rounded-[1.75rem] border border-primary/25 bg-primary/[0.04] p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              {order.paymentProvider === "Mobile money" ? (
                <Smartphone className="h-5 w-5" />
              ) : order.paymentProvider === "Bank transfer" ? (
                <Building2 className="h-5 w-5" />
              ) : (
                <Banknote className="h-5 w-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">How to pay · {order.paymentProvider}</p>
              {order.paymentProvider === "Cash on delivery" ? (
                <p className="mt-2 text-sm leading-relaxed">
                  Please have <span className="font-semibold">{formatPrice(order.total)}</span> ready when your order arrives. You can pay in cash or by mobile money.
                </p>
              ) : order.paymentProvider === "Mobile money" ? (
                settings.mobileMoneyNumber ? (
                  <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-muted-foreground">Send</dt>
                      <dd className="font-semibold">{formatPrice(order.total)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">To number</dt>
                      <dd className="font-semibold">
                        {settings.mobileMoneyNumber}
                        {settings.mobileMoneyName && <span className="block text-xs font-normal text-muted-foreground">{settings.mobileMoneyName}</span>}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Reference</dt>
                      <dd className="font-mono font-semibold">{order.number}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-2 text-sm leading-relaxed">We&apos;ll contact you shortly with the mobile money number to pay {formatPrice(order.total)} to.</p>
                )
              ) : settings.bankDetails ? (
                <div className="mt-3 text-sm">
                  <p className="whitespace-pre-line rounded-xl bg-background px-4 py-3 font-medium">{settings.bankDetails}</p>
                  <p className="mt-2 text-muted-foreground">
                    Amount <span className="font-semibold text-foreground">{formatPrice(order.total)}</span> · Reference{" "}
                    <span className="font-mono font-semibold text-foreground">{order.number}</span>
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-sm leading-relaxed">We&apos;ll contact you shortly with our bank details.</p>
              )}
              <p className="mt-4 text-xs text-muted-foreground">
                We&apos;ll confirm your payment and prepare your order. Questions? <Link href="/contact" className="font-medium text-primary hover:underline">Contact us</Link>.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <div className="rounded-sm border border-border/60 p-5 text-center">
          <Package className="mx-auto h-5 w-5 text-primary" />
          <p className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">Estimated delivery</p>
          <p className="mt-1 text-sm font-medium">{fmt}</p>
        </div>
        <div className="rounded-sm border border-border/60 p-5 text-center">
          <Mail className="mx-auto h-5 w-5 text-primary" />
          <p className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">Updates to</p>
          <p className="mt-1 truncate text-sm font-medium">{order.email}</p>
        </div>
        <div className="rounded-sm border border-border/60 p-5 text-center">
          <DressMark className="mx-auto h-5 w-5 text-primary" />
          <p className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">Order total</p>
          <p className="mt-1 text-sm font-medium">{formatPrice(order.total)}</p>
        </div>
      </div>

      <div className="mt-8 rounded-sm border border-border/60">
        <div className="border-b border-border/60 px-6 py-4">
          <h2 className="font-serif text-xl">Order details</h2>
        </div>
        <ul className="divide-y divide-border/60">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 px-6 py-4">
              <div>
                <p className="text-sm font-medium">{item.name}</p>
                <p className="text-xs text-muted-foreground">
                  {[item.size && `Size ${item.size}`, item.color, `Qty ${item.quantity}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <p className="text-sm font-medium">{formatPrice(item.price * item.quantity)}</p>
            </li>
          ))}
        </ul>
        <div className="space-y-2 border-t border-border/60 px-6 py-4 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Shipping</span><span>{order.shipping === 0 ? "Complimentary" : formatPrice(order.shipping)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>{formatPrice(order.tax)}</span></div>
          {order.discount > 0 && (
            <div className="flex justify-between text-primary"><span>Discount</span><span>−{formatPrice(order.discount)}</span></div>
          )}
          <div className="flex justify-between border-t border-border/60 pt-2 text-base font-medium">
            <span>Total</span><span>{formatPrice(order.total)}</span>
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-sm border border-border/60 p-6">
        <h3 className="font-serif text-lg">Shipping to</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          {order.shippingName}<br />
          {order.shippingLine1}{order.shippingLine2 ? <><br />{order.shippingLine2}</> : null}<br />
          {order.shippingCity}{order.shippingState ? `, ${order.shippingState}` : null} {order.shippingPostal}<br />
          {order.shippingCountry}
        </p>
      </div>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Button asChild className="rounded-full">
          <Link href="/shop">Continue shopping <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/account">View order history</Link>
        </Button>
      </div>
    </div>
  );
}

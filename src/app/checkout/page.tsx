"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  Check,
  ChevronUp,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tag,
  Truck,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ProductImage } from "@/components/product-image";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useCart, cartSubtotal } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/hooks/use-store-settings";
import { PAYMENT_METHODS, computeTotals, enabledPaymentMethods, type PaymentMethod } from "@/lib/settings-shared";

const COUNTRIES = [
  "Tanzania",
  "Kenya",
  "Uganda",
  "Rwanda",
  "Burundi",
  "Zambia",
  "Malawi",
  "Mozambique",
  "South Africa",
  "United Arab Emirates",
  "Oman",
  "United Kingdom",
  "United States",
  "Canada",
];

const PAYMENT_ICONS: Record<PaymentMethod, React.ElementType> = {
  mobile_money: Smartphone,
  bank: Building2,
  cod: Banknote,
};

type Step = 1 | 2 | 3;
const STEPS: { n: Step; label: string }[] = [
  { n: 1, label: "Contact" },
  { n: 2, label: "Delivery" },
  { n: 3, label: "Payment" },
];

type Info = {
  email: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};
const EMPTY_INFO: Info = { email: "", fullName: "", phone: "", line1: "", line2: "", city: "", state: "", postalCode: "", country: "Tanzania" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCart((s) => s.items);
  const clear = useCart((s) => s.clear);
  const settings = useStoreSettings();
  const methods = enabledPaymentMethods(settings);

  const [step, setStep] = React.useState<Step>(1);
  const [done, setDone] = React.useState<Set<Step>>(new Set());
  const [info, setInfo] = React.useState<Info>(EMPTY_INFO);
  const [errors, setErrors] = React.useState<Partial<Record<keyof Info, string>>>({});
  const [payment, setPayment] = React.useState<PaymentMethod | null>(null);
  const [promo, setPromo] = React.useState("");
  const [promoBusy, setPromoBusy] = React.useState(false);
  const [appliedPromo, setAppliedPromo] = React.useState<{ code: string; percent: number } | null>(null);
  const [pending, setPending] = React.useState(false);
  const [summaryOpen, setSummaryOpen] = React.useState(false);

  const { subtotal, discount, shipping, tax, total } = computeTotals(cartSubtotal(items), appliedPromo?.percent ?? 0, settings);
  const itemCount = items.reduce((n, i) => n + i.quantity, 0);
  const selectedPayment = payment && methods.includes(payment) ? payment : methods[0] ?? null;

  // Pre-fill contact details for signed-in customers.
  const { data: me } = useQuery({
    queryKey: ["account-me"],
    queryFn: async () => (await (await fetch("/api/account/me")).json()) as { user: { email: string; name: string | null } | null },
  });
  const [prefilled, setPrefilled] = React.useState(false);
  if (me?.user && !prefilled) {
    setPrefilled(true);
    setInfo((i) => ({ ...i, email: i.email || me.user!.email, fullName: i.fullName || me.user!.name || "" }));
  }

  const set = (key: keyof Info) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setInfo((i) => ({ ...i, [key]: e.target.value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const validate = (s: Step) => {
    const e: Partial<Record<keyof Info, string>> = {};
    if (s === 1) {
      if (!info.email.trim()) e.email = "Email is required";
      else if (!EMAIL_RE.test(info.email.trim())) e.email = "Enter a valid email";
      if (!info.fullName.trim()) e.fullName = "Full name is required";
      if (info.phone && info.phone.replace(/\D/g, "").length < 9) e.phone = "Enter a valid phone number";
    }
    if (s === 2) {
      if (!info.line1.trim()) e.line1 = "Street address is required";
      if (!info.city.trim()) e.city = "City is required";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = (from: Step) => {
    if (!validate(from)) return;
    setDone((d) => new Set(d).add(from));
    setStep((from + 1) as Step);
  };

  const goTo = (s: Step) => {
    if (s === 1 || done.has((s - 1) as Step)) setStep(s);
  };

  const applyPromo = async () => {
    const code = promo.trim();
    if (!code) return;
    setPromoBusy(true);
    const res = await fetch("/api/promo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setPromoBusy(false);
    if (res?.ok) {
      setAppliedPromo({ code: data.code, percent: data.percent });
      setPromo("");
      toast.success(`${data.percent}% off applied`);
    } else {
      toast.error(data.error ?? "That code isn't valid");
    }
  };

  const placeOrder = async () => {
    if (!validate(1)) return setStep(1);
    if (!validate(2)) return setStep(2);
    if (!selectedPayment) return toast.error("Please choose a payment method");
    setPending(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ ...i, productId: i.id })),
          email: info.email.trim(),
          shipping: { ...info, fullName: info.fullName.trim() },
          paymentMethod: selectedPayment,
          // Totals are recalculated on the server; the promo code is re-validated there.
          promoCode: appliedPromo?.code ?? null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Something went wrong. Please try again.");
        setPending(false);
        return;
      }
      clear();
      router.push(`/order/success?number=${data.order.number}`);
    } catch {
      toast.error("We couldn't reach the server. Please try again.");
      setPending(false);
    }
  };

  /* ── Empty bag ── */
  if (items.length === 0 && !pending) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-secondary text-primary">
          <ShoppingBag className="h-8 w-8" />
        </span>
        <h1 className="mt-6 font-serif text-4xl">Your bag is empty</h1>
        <p className="mt-2 text-sm text-muted-foreground">Add a piece you love, then come back to check out.</p>
        <Link href="/shop" className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground">
          Shop the edit <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const summary = (
    <OrderSummary
      items={items}
      itemCount={itemCount}
      totals={{ subtotal, discount, shipping, tax, total }}
      freeShippingThreshold={settings.freeShippingThreshold}
      promo={promo}
      setPromo={setPromo}
      promoBusy={promoBusy}
      appliedPromo={appliedPromo}
      onApply={applyPromo}
      onRemovePromo={() => setAppliedPromo(null)}
    />
  );

  return (
    <div className="bg-gradient-to-b from-secondary/40 to-background">
      <div className="mx-auto max-w-6xl px-4 pb-32 pt-8 sm:px-6 lg:px-8 lg:pb-16">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link href="/cart" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary">
              <ArrowLeft className="h-4 w-4" /> Back to bag
            </Link>
            <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Checkout</h1>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5" /> Secure checkout
          </p>
        </div>

        {/* Progress */}
        <ol className="mt-8 grid grid-cols-3 gap-2" aria-label="Checkout steps">
          {STEPS.map((s) => {
            const active = step === s.n;
            const complete = done.has(s.n) && !active;
            const reachable = s.n === 1 || done.has((s.n - 1) as Step);
            return (
              <li key={s.n}>
                <button
                  type="button"
                  onClick={() => goTo(s.n)}
                  disabled={!reachable}
                  aria-current={active ? "step" : undefined}
                  className="group w-full text-left disabled:cursor-not-allowed"
                >
                  <span className="block h-1.5 overflow-hidden rounded-full bg-border">
                    <motion.span
                      className="block h-full rounded-full bg-primary"
                      initial={false}
                      animate={{ width: complete || active ? "100%" : "0%" }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </span>
                  <span className={cn("mt-2 flex items-center gap-1.5 text-xs font-medium", active || complete ? "text-foreground" : "text-muted-foreground")}>
                    {complete ? (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    ) : (
                      <span className={cn("flex h-4 w-4 items-center justify-center rounded-full text-[10px]", active ? "bg-primary text-primary-foreground" : "bg-border")}>{s.n}</span>
                    )}
                    {s.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-6 grid grid-cols-1 gap-8 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_400px]">
          {/* Steps */}
          <div className="min-w-0 space-y-4">
            {/* 1 · Contact */}
            <StepCard
              n={1}
              title="Contact details"
              icon={User}
              active={step === 1}
              complete={done.has(1)}
              onEdit={() => goTo(1)}
              summary={
                <>
                  {info.fullName} · {info.email}
                  {info.phone && ` · ${info.phone}`}
                </>
              }
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email" icon={Mail} error={errors.email} className="sm:col-span-2">
                  <input type="email" autoComplete="email" value={info.email} onChange={set("email")} placeholder="you@example.com" />
                </Field>
                <Field label="Full name" icon={User} error={errors.fullName}>
                  <input autoComplete="name" value={info.fullName} onChange={set("fullName")} placeholder="Amina Hassan" />
                </Field>
                <Field label="Phone" icon={Phone} error={errors.phone} hint="For delivery updates">
                  <input type="tel" autoComplete="tel" value={info.phone} onChange={set("phone")} placeholder="+255 7XX XXX XXX" />
                </Field>
              </div>
              {!me?.user && (
                <p className="mt-4 text-xs text-muted-foreground">
                  Have an account?{" "}
                  <Link href="/account" className="font-medium text-primary hover:underline">
                    Sign in
                  </Link>{" "}
                  to save this order to your history.
                </p>
              )}
              <ContinueButton onClick={() => next(1)}>Continue to delivery</ContinueButton>
            </StepCard>

            {/* 2 · Delivery */}
            <StepCard
              n={2}
              title="Delivery address"
              icon={MapPin}
              active={step === 2}
              complete={done.has(2)}
              locked={!done.has(1)}
              onEdit={() => goTo(2)}
              summary={
                <>
                  {[info.line1, info.line2, info.city, info.state, info.country].filter(Boolean).join(", ")}
                </>
              }
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Street address" icon={MapPin} error={errors.line1} className="sm:col-span-2">
                  <input autoComplete="address-line1" value={info.line1} onChange={set("line1")} placeholder="House number and street" />
                </Field>
                <Field label="Apartment, area or landmark (optional)" className="sm:col-span-2">
                  <input autoComplete="address-line2" value={info.line2} onChange={set("line2")} placeholder="e.g. Near Mlimani City" />
                </Field>
                <Field label="City / Town" error={errors.city}>
                  <input autoComplete="address-level2" value={info.city} onChange={set("city")} placeholder="Dar es Salaam" />
                </Field>
                <Field label="Region (optional)">
                  <input autoComplete="address-level1" value={info.state} onChange={set("state")} placeholder="Kinondoni" />
                </Field>
                <Field label="Postal code (optional)">
                  <input autoComplete="postal-code" value={info.postalCode} onChange={set("postalCode")} />
                </Field>
                <Field label="Country">
                  <select autoComplete="country-name" value={info.country} onChange={set("country")}>
                    {COUNTRIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="mt-5 flex items-center gap-3 rounded-xl bg-secondary/50 px-4 py-3 text-sm">
                <Truck className="h-4 w-4 shrink-0 text-primary" />
                <span>
                  {shipping === 0 ? (
                    <>
                      <span className="font-medium">Free delivery</span> on this order
                    </>
                  ) : (
                    <>
                      Delivery <span className="font-medium">{formatPrice(shipping)}</span>
                      {settings.freeShippingThreshold > 0 && (
                        <span className="text-muted-foreground"> · free over {formatPrice(settings.freeShippingThreshold)}</span>
                      )}
                    </>
                  )}
                </span>
              </div>
              <ContinueButton onClick={() => next(2)}>Continue to payment</ContinueButton>
            </StepCard>

            {/* 3 · Payment */}
            <StepCard n={3} title="Payment" icon={Lock} active={step === 3} complete={false} locked={!done.has(2)} onEdit={() => goTo(3)}>
              {methods.length === 0 ? (
                <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  Checkout is temporarily unavailable. Please contact us to place your order.
                </p>
              ) : (
                <div className="space-y-3" role="radiogroup" aria-label="Payment method">
                  {methods.map((m) => {
                    const Icon = PAYMENT_ICONS[m];
                    const on = selectedPayment === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setPayment(m)}
                        className={cn(
                          "flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-all",
                          on ? "border-primary bg-primary/[0.04] ring-2 ring-primary/20" : "border-border hover:border-primary/40"
                        )}
                      >
                        <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", on ? "bg-primary text-primary-foreground" : "bg-secondary text-primary")}>
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">{PAYMENT_METHODS[m].label}</span>
                          <span className="block text-xs text-muted-foreground">{PAYMENT_METHODS[m].short}</span>
                          <AnimatePresence initial={false}>
                            {on && (
                              <motion.span
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                className="block overflow-hidden"
                              >
                                <span className="mt-2 block text-xs leading-relaxed text-foreground/80">
                                  {m === "mobile_money" &&
                                    (settings.mobileMoneyNumber
                                      ? `After you place your order, send ${formatPrice(total)} to ${settings.mobileMoneyNumber}${settings.mobileMoneyName ? ` (${settings.mobileMoneyName})` : ""} using your order number as the reference.`
                                      : "After you place your order, we'll send you the mobile money number to pay to.")}
                                  {m === "bank" && "After you place your order, you'll see our bank details. Use your order number as the payment reference."}
                                  {m === "cod" && "Pay in cash or by mobile money when your order is delivered."}
                                </span>
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </span>
                        <span className={cn("mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2", on ? "border-primary" : "border-border")}>
                          {on && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={placeOrder}
                disabled={pending || !selectedPayment}
                className="group mt-6 hidden h-14 w-full items-center justify-center gap-2 rounded-full bg-primary text-base font-medium text-primary-foreground shadow-[0_16px_32px_-16px_rgba(107,27,60,0.8)] transition hover:bg-primary/90 disabled:opacity-60 lg:flex"
              >
                {pending ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> Placing your order…
                  </>
                ) : (
                  <>
                    Place order · {formatPrice(total)} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
              <p className="mt-3 text-center text-[11px] text-muted-foreground">
                By placing your order you agree to our terms. You&apos;ll get a confirmation with your order number.
              </p>
            </StepCard>
          </div>

          {/* Summary (desktop) */}
          <aside className="hidden lg:block">
            <div className="sticky top-28">{summary}</div>
          </aside>
        </div>
      </div>

      {/* Mobile bottom bar */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-4 pt-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setSummaryOpen(true)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
            <span className="min-w-0">
              <span className="block text-[11px] text-muted-foreground">
                {itemCount} item{itemCount === 1 ? "" : "s"} · Total
              </span>
              <span className="block text-lg font-semibold tabular-nums">{formatPrice(total)}</span>
            </span>
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          </button>
          {step === 3 ? (
            <button
              type="button"
              onClick={placeOrder}
              disabled={pending || !selectedPayment}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground disabled:opacity-60"
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Place order"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => next(step)}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <Sheet open={summaryOpen} onOpenChange={setSummaryOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] gap-0 overflow-y-auto rounded-t-[1.75rem] p-4 pb-8">
          <SheetTitle className="sr-only">Order summary</SheetTitle>
          <SheetDescription className="sr-only">Items and totals in your order</SheetDescription>
          {summary}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/* ─────────────────────────── Pieces ─────────────────────────── */

function StepCard({
  n,
  title,
  icon: Icon,
  active,
  complete,
  locked,
  summary,
  onEdit,
  children,
}: {
  n: Step;
  title: string;
  icon: React.ElementType;
  active: boolean;
  complete: boolean;
  locked?: boolean;
  summary?: React.ReactNode;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-[1.75rem] border bg-card transition-all duration-300",
        active ? "border-primary/30 shadow-[0_24px_50px_-30px_rgba(107,27,60,0.45)]" : "border-border/70",
        locked && !active && "opacity-60"
      )}
    >
      <header className="flex items-center gap-3 p-4 sm:gap-4 sm:p-6">
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
            complete && !active ? "bg-primary text-primary-foreground" : active ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"
          )}
        >
          {complete && !active ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">Step {n}</p>
          <h2 className="font-serif text-xl sm:text-2xl">{title}</h2>
          {complete && !active && summary && <p className="mt-0.5 line-clamp-2 break-words text-sm text-muted-foreground [overflow-wrap:anywhere]">{summary}</p>}
        </div>
        {complete && !active && (
          <button type="button" onClick={onEdit} className="shrink-0 rounded-full px-3 py-2 text-xs font-medium text-primary hover:bg-secondary">
            Edit
          </button>
        )}
      </header>
      <AnimatePresence initial={false}>
        {active && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-border/60 p-4 sm:p-6">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function Field({
  label,
  icon: Icon,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  icon?: React.ElementType;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactElement<React.InputHTMLAttributes<HTMLInputElement>>;
}) {
  const id = React.useId();
  const control = React.cloneElement(children, {
    id,
    "aria-invalid": Boolean(error),
    className: cn(
      "h-12 w-full rounded-xl border bg-background text-sm outline-none transition placeholder:text-muted-foreground/60 focus:border-primary focus:ring-4 focus:ring-primary/10",
      Icon ? "pl-11 pr-4" : "px-4",
      error ? "border-destructive" : "border-border"
    ),
  } as React.InputHTMLAttributes<HTMLInputElement>);
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-sm font-medium">
        {label}
        {hint && <span className="text-[11px] font-normal text-muted-foreground">{hint}</span>}
      </label>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />}
        {control}
      </div>
      <AnimatePresence>
        {error && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-1.5 text-xs text-destructive">
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function ContinueButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group mt-6 hidden h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 lg:inline-flex"
    >
      {children} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}

function OrderSummary({
  items,
  itemCount,
  totals,
  freeShippingThreshold,
  promo,
  setPromo,
  promoBusy,
  appliedPromo,
  onApply,
  onRemovePromo,
}: {
  items: ReturnType<typeof useCart.getState>["items"];
  itemCount: number;
  totals: { subtotal: number; discount: number; shipping: number; tax: number; total: number };
  freeShippingThreshold: number;
  promo: string;
  setPromo: (v: string) => void;
  promoBusy: boolean;
  appliedPromo: { code: string; percent: number } | null;
  onApply: () => void;
  onRemovePromo: () => void;
}) {
  const remaining = freeShippingThreshold > 0 ? Math.max(0, freeShippingThreshold - (totals.subtotal - totals.discount)) : 0;
  return (
    <div className="rounded-[1.75rem] border border-border/70 bg-card p-6 shadow-[0_24px_50px_-36px_rgba(107,27,60,0.45)]">
      <div className="flex items-baseline justify-between">
        <h2 className="font-serif text-2xl">Your order</h2>
        <Link href="/cart" className="text-xs font-medium text-primary hover:underline">
          Edit bag
        </Link>
      </div>
      <p className="text-xs text-muted-foreground">
        {itemCount} item{itemCount === 1 ? "" : "s"}
      </p>

      <ul className="sc-elegant mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
        {items.map((item) => (
          <li key={`${item.id}-${item.size ?? ""}-${item.color ?? ""}`} className="flex gap-3">
            <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
              <ProductImage src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
              <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                {item.quantity}
              </span>
            </span>
            <span className="flex min-w-0 flex-1 flex-col py-0.5">
              <span className="line-clamp-1 font-serif text-base">{item.name}</span>
              <span className="text-xs text-muted-foreground">{[item.size && `Size ${item.size}`, item.color].filter(Boolean).join(" · ")}</span>
              <span className="mt-auto text-sm font-medium tabular-nums">{formatPrice(item.price * item.quantity)}</span>
            </span>
          </li>
        ))}
      </ul>

      {/* Promo */}
      <div className="mt-5">
        {appliedPromo ? (
          <div className="flex items-center justify-between rounded-xl border border-dashed border-primary/40 bg-primary/[0.04] px-3 py-2.5">
            <span className="flex items-center gap-2 text-sm">
              <Tag className="h-4 w-4 text-primary" />
              <span className="font-mono font-semibold text-primary">{appliedPromo.code}</span>
              <span className="text-muted-foreground">−{appliedPromo.percent}%</span>
            </span>
            <button type="button" onClick={onRemovePromo} className="rounded-full p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label="Remove promo code">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={promo}
                onChange={(e) => setPromo(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), onApply())}
                placeholder="Promo code"
                aria-label="Promo code"
                className="h-11 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm uppercase outline-none placeholder:normal-case focus:border-primary"
              />
            </div>
            <button
              type="button"
              onClick={onApply}
              disabled={!promo.trim() || promoBusy}
              className="h-11 rounded-xl border border-border px-4 text-sm font-medium transition hover:border-primary hover:text-primary disabled:opacity-50"
            >
              {promoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}
            </button>
          </div>
        )}
      </div>

      <dl className="mt-5 space-y-2 border-t border-border/60 pt-4 text-sm">
        <SummaryRow label="Subtotal" value={formatPrice(totals.subtotal)} />
        {totals.discount > 0 && <SummaryRow label="Discount" value={`−${formatPrice(totals.discount)}`} accent />}
        <SummaryRow label="Delivery" value={totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)} />
        {totals.tax > 0 && <SummaryRow label="Tax" value={formatPrice(totals.tax)} />}
      </dl>
      {remaining > 0 && (
        <p className="mt-3 rounded-lg bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
          Add <span className="font-medium text-primary">{formatPrice(remaining)}</span> more for free delivery.
        </p>
      )}
      <div className="mt-4 flex items-baseline justify-between border-t border-border/60 pt-4">
        <span className="text-sm font-medium">Total</span>
        <span className="font-serif text-3xl tabular-nums">{formatPrice(totals.total)}</span>
      </div>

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
  );
}

function SummaryRow({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={cn("flex justify-between", accent ? "text-primary" : "text-muted-foreground")}>
      <dt>{label}</dt>
      <dd className={cn("tabular-nums", !accent && "text-foreground")}>{value}</dd>
    </div>
  );
}

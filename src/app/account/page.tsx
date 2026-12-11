"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductImage } from "@/components/product-image";
import { DressMark } from "@/components/brand-logo";
import { useWishlist } from "@/lib/wishlist-store";
import { useCart, cartCount } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Package,
  LogOut,
  ArrowRight,
  Heart,
  ShoppingBag,
  Loader2,
  Check,
  MessageCircle,
  Truck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { OrderHistory, type AccountOrder } from "@/components/account/order-history";

type Order = AccountOrder;
type Customer = { id: string; email: string; name: string | null; createdAt: string };
type Me = { user: Customer | null; orders: Order[] };

const ME_KEY = ["account-me"];

export default function AccountPage() {
  const { data, isLoading } = useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      const res = await fetch("/api/account/me");
      return (await res.json()) as Me;
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="mt-8 h-48 w-full rounded-[2rem]" />
      </div>
    );
  }

  return data?.user ? <Dashboard user={data.user} orders={data.orders} /> : <AuthScreen />;
}

/* ─────────────────────────── Sign in / Create account ─────────────────────────── */

const AUTH_SCENES = {
  signin: {
    image: "/images/brand/shopping-bags-street.jpg",
    alt: "Woman in a red coat carrying shopping bags",
    eyebrow: "Welcome back",
    caption: ["Your closet,", "beautifully kept."],
  },
  register: {
    image: "/images/brand/plum-evening-dress.jpg",
    alt: "Model in a plum evening dress",
    eyebrow: "New here?",
    caption: ["Join us &", "get 10% off."],
  },
} as const;

const OAUTH_ERRORS: Record<string, string> = {
  google_not_configured: "Google sign-in isn't set up yet — please use your email for now.",
  apple_not_configured: "Apple sign-in isn't set up yet — please use your email for now.",
  email_unverified: "That account's email isn't verified. Please try another way to sign in.",
  oauth_failed: "Sign-in was cancelled or didn't complete. Please try again.",
};

function AuthScreen() {
  const [mode, setMode] = React.useState<"signin" | "register">("signin");
  const scene = AUTH_SCENES[mode];
  const { data: available } = useQuery({
    queryKey: ["auth-providers"],
    queryFn: async () => (await (await fetch("/api/account/providers")).json()) as { google: boolean; apple: boolean },
  });

  // Surface errors from the Google/Apple redirect, then tidy the URL.
  React.useEffect(() => {
    const error = new URLSearchParams(window.location.search).get("error");
    if (!error) return;
    toast.error(OAUTH_ERRORS[error] ?? OAUTH_ERRORS.oauth_failed);
    window.history.replaceState(null, "", "/account");
  }, []);

  const socialSignIn = (provider: "google" | "apple") => {
    if (!available?.[provider]) {
      toast.info(OAUTH_ERRORS[`${provider}_not_configured`]);
      return;
    }
    window.location.href = `/api/account/oauth/${provider}`;
  };

  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <section className="relative flex min-h-[calc(100vh-5rem)] items-center justify-center overflow-hidden bg-gradient-to-br from-secondary via-background to-secondary/60 px-3 py-6 sm:px-6 lg:py-10">
      <div aria-hidden className="pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-primary/15 blur-[120px]" />
      <div aria-hidden className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-[#C9A66B]/20 blur-[110px]" />

      {/* Frame */}
      <div className="relative w-full max-w-6xl rounded-[2.5rem] bg-white/40 p-2.5 shadow-[0_50px_100px_-50px_rgba(107,27,60,0.55)] ring-1 ring-white/70 backdrop-blur-sm dark:bg-white/5 dark:ring-white/10 sm:p-3">
        <div className="relative flex flex-col overflow-hidden rounded-[2rem] bg-primary lg:min-h-[660px]">
          {/* Window dots */}
          <div className="absolute left-5 top-5 z-30 flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-2.5 w-2.5 rounded-full bg-white/70" />
            ))}
          </div>

          {/* Photo (crossfades between scenes) */}
          <div className="relative h-56 sm:h-72 lg:absolute lg:inset-0 lg:h-auto">
            <AnimatePresence initial={false}>
              <motion.div
                key={scene.image}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease }}
              >
                <ProductImage src={scene.image} alt={scene.alt} fill priority sizes="(max-width: 1024px) 100vw, 70vw" className="object-cover" />
              </motion.div>
            </AnimatePresence>
            <div
              className={cn(
                "absolute inset-0 bg-gradient-to-t from-[#3a0d20]/80 via-[#3a0d20]/20 to-transparent transition-all duration-700 lg:bg-gradient-to-r",
                mode === "signin" ? "lg:from-[#3a0d20]/70 lg:via-[#3a0d20]/10" : "lg:bg-gradient-to-l lg:from-[#3a0d20]/70 lg:via-[#3a0d20]/10"
              )}
            />

            {/* Caption on the photo side, opposite the form */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.5, ease, delay: 0.15 }}
                className={cn(
                  "absolute bottom-6 max-w-xs text-white sm:bottom-8 lg:bottom-12",
                  mode === "signin" ? "left-6 sm:left-10 lg:left-12" : "left-6 sm:left-10 lg:left-auto lg:right-12 lg:text-right"
                )}
              >
                <DressMark className={cn("h-9 w-9", mode === "register" && "lg:ml-auto")} />
                <p className="mt-3 text-[11px] uppercase tracking-[0.3em] text-white/75">{scene.eyebrow}</p>
                <p className="mt-1 font-serif text-3xl leading-tight sm:text-4xl lg:text-5xl">
                  {scene.caption[0]}
                  <br />
                  <span className="italic">{scene.caption[1]}</span>
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Form card: glides to the other side when switching */}
          <div
            className={cn(
              "relative z-20 flex bg-background p-3 sm:p-4 lg:absolute lg:inset-0 lg:bg-transparent lg:p-5",
              mode === "signin" ? "lg:justify-end" : "lg:justify-start"
            )}
          >
            <motion.div
              layout
              transition={{ type: "spring", stiffness: 140, damping: 22, mass: 0.9 }}
              className="w-full rounded-[1.75rem] bg-background/95 p-6 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.45)] ring-1 ring-white/60 backdrop-blur-xl dark:ring-white/10 sm:p-9 lg:w-[460px]"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, x: mode === "signin" ? 24 : -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: mode === "signin" ? -24 : 24 }}
                  transition={{ duration: 0.3, ease }}
                >
                  <div className="text-center">
                    <h1 className="font-serif text-3xl sm:text-4xl">{mode === "signin" ? "Sign in" : "Create your account"}</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {mode === "signin"
                        ? "Use Google, Apple or your email and password."
                        : "Sign up with Google, Apple or your own email."}
                    </p>
                  </div>

                  {/* Social sign-in */}
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <SocialButton label="Google" onClick={() => socialSignIn("google")}>
                      <GoogleLogo />
                    </SocialButton>
                    <SocialButton label="Apple" onClick={() => socialSignIn("apple")}>
                      <AppleLogo />
                    </SocialButton>
                  </div>

                  <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />
                    or with your email
                    <span className="h-px flex-1 bg-border" />
                  </div>

                  <AuthForm mode={mode} onSwitch={() => setMode(mode === "signin" ? "register" : "signin")} />
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SocialButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Continue with ${label}`}
      className="group flex h-12 items-center justify-center gap-2.5 rounded-full border border-border bg-background text-sm font-medium transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_12px_24px_-14px_rgba(107,27,60,0.45)] active:translate-y-0"
    >
      <span className="transition-transform group-hover:scale-110">{children}</span>
      {label}
    </button>
  );
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.81z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.92l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4.01-3.1z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.97 11.97 0 0 0 12 0 12 12 0 0 0 1.28 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77z" />
    </svg>
  );
}

function AppleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
      <path d="M16.37 12.62c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.97.9-3.76 2.28-1.6 2.78-.41 6.9 1.15 9.16.77 1.1 1.68 2.34 2.87 2.3 1.15-.05 1.59-.75 2.98-.75 1.39 0 1.78.75 3 .72 1.24-.02 2.02-1.12 2.78-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.43-3.68zM14.1 5.86c.63-.77 1.06-1.83.94-2.89-.91.04-2.02.61-2.67 1.37-.58.67-1.1 1.76-.96 2.8 1.02.08 2.06-.52 2.69-1.28z" />
    </svg>
  );
}

function AuthForm({ mode, onSwitch }: { mode: "signin" | "register"; onSwitch: () => void }) {
  const qc = useQueryClient();
  const [pending, setPending] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [password, setPassword] = React.useState("");

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget).entries());
    setPending(true);
    setErrors({});
    try {
      const res = await fetch(mode === "signin" ? "/api/account/login" : "/api/account/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(data.fieldErrors ?? { form: data.error ?? "Something went wrong. Please try again." });
        return;
      }
      toast.success(mode === "signin" ? "Welcome back" : `Welcome to Your Closet, ${data.user?.name?.split(" ")[0] ?? ""}`);
      await qc.invalidateQueries({ queryKey: ME_KEY });
    } catch {
      setErrors({ form: "We couldn't reach the server. Check your connection and try again." });
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {mode === "register" && (
        <AuthField icon={User} label="Full name" name="name" autoComplete="name" placeholder="Amina Hassan" error={errors.name} />
      )}
      <AuthField icon={Mail} label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} />
      <PasswordField
        label="Password"
        autoComplete={mode === "signin" ? "current-password" : "new-password"}
        value={password}
        onChange={setPassword}
        error={errors.password}
        showStrength={mode === "register"}
        trailing={
          mode === "signin" ? (
            <Link href="/contact" className="text-xs font-medium text-primary hover:underline">
              Forgot password?
            </Link>
          ) : null
        }
      />

      {errors.form && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errors.form}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending} className="group h-12 w-full rounded-full text-sm">
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            {mode === "signin" ? "Sign in" : "Create account"}
            <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </>
        )}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        {mode === "signin" ? "New to Your Closet? " : "Already have an account? "}
        <button type="button" onClick={onSwitch} className="font-medium text-primary hover:underline">
          {mode === "signin" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </form>
  );
}

const inputBase =
  "h-12 w-full rounded-xl border bg-background pl-11 pr-4 text-sm outline-none transition-all placeholder:text-muted-foreground/60 focus:border-primary focus:ring-4 focus:ring-primary/10";

function AuthField({
  icon: Icon,
  label,
  name,
  error,
  ...props
}: { icon: React.ElementType; label: string; name: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `auth-${name}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          id={id}
          name={name}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(inputBase, error ? "border-destructive" : "border-border")}
          {...props}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  error,
  autoComplete,
  showStrength,
  trailing,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  autoComplete: string;
  showStrength?: boolean;
  trailing?: React.ReactNode;
}) {
  const [visible, setVisible] = React.useState(false);
  const score = passwordScore(value);
  const strength = ["Too short", "Weak", "Fair", "Good", "Strong"][score];

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor="auth-password" className="text-sm font-medium">
          {label}
        </label>
        {trailing}
      </div>
      <div className="relative">
        <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          id="auth-password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={showStrength ? "At least 8 characters" : "Your password"}
          aria-invalid={Boolean(error)}
          className={cn(inputBase, "pr-12", error ? "border-destructive" : "border-border")}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {showStrength && value && (
        <div className="mt-2 flex items-center gap-3">
          <div className="grid flex-1 grid-cols-4 gap-1">
            {[1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className={cn(
                  "h-1 rounded-full transition-colors",
                  i <= score ? (score <= 1 ? "bg-destructive" : score === 2 ? "bg-amber-500" : "bg-emerald-500") : "bg-border"
                )}
              />
            ))}
          </div>
          <span className="w-16 text-right text-xs text-muted-foreground">{strength}</span>
        </div>
      )}
      {error && <p className="mt-1.5 text-xs text-destructive">{error}</p>}
    </div>
  );
}

function passwordScore(pw: string) {
  if (pw.length < 8) return 0;
  let score = 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score++;
  return Math.min(score, 4);
}

/* ─────────────────────────── Signed-in dashboard ─────────────────────────── */

function Dashboard({ user, orders }: { user: Customer; orders: Order[] }) {
  const qc = useQueryClient();
  const wishlistCount = useWishlist((s) => s.items.length);
  const bagCount = cartCount(useCart((s) => s.items));
  const setCartOpen = useCart((s) => s.setOpen);
  const firstName = (user.name ?? user.email.split("@")[0]).split(" ")[0];
  const memberSince = new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  React.useEffect(() => {
    if (new URLSearchParams(window.location.search).get("welcome")) {
      toast.success(`Welcome, ${firstName}`);
      window.history.replaceState(null, "", "/account");
    }
  }, [firstName]);

  const onSignOut = async () => {
    await fetch("/api/account/logout", { method: "POST" });
    await qc.invalidateQueries({ queryKey: ME_KEY });
    toast("Signed out");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      {/* Greeting */}
      <div className="relative overflow-hidden rounded-[2rem] bg-primary px-5 py-8 text-primary-foreground sm:rounded-[2.5rem] sm:px-10 sm:py-10">
        <DressMark className="pointer-events-none absolute -bottom-10 right-6 h-56 w-56 opacity-[0.08]" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-foreground font-serif text-2xl text-primary sm:h-16 sm:w-16 sm:text-3xl">
              {firstName.charAt(0).toUpperCase()}
            </span>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] opacity-70">My account</p>
              <h1 className="mt-1 font-serif text-3xl sm:text-4xl">Hello, {firstName}</h1>
              <p className="mt-1 text-sm opacity-80">
                {user.email} · Member since {memberSince}
              </p>
            </div>
          </div>
          <button
            onClick={onSignOut}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-primary-foreground/30 px-5 text-sm font-medium transition-colors hover:bg-primary-foreground/10"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </div>

      {/* Quick stats */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={Truck} label="On the way" value={orders.filter((o) => ["pending", "paid", "shipped"].includes(o.status)).length} href="#orders" />
        <StatCard icon={Package} label="Delivered" value={orders.filter((o) => o.status === "delivered").length} href="#orders" />
        <StatCard icon={Heart} label="Saved pieces" value={wishlistCount} href="/closet" />
        <StatCard icon={ShoppingBag} label="In your bag" value={bagCount} onClick={() => setCartOpen(true)} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        {/* Orders */}
        <OrderHistory orders={orders} meKey={ME_KEY} />

        {/* Shortcuts */}
        <aside className="space-y-4">
          <div className="rounded-[2rem] bg-card p-6 ring-1 ring-border/60">
            <h2 className="font-serif text-xl">Shortcuts</h2>
            <nav className="mt-3 space-y-1">
              {[
                { icon: Heart, label: "My closet", href: "/closet" },
                { icon: Sparkles, label: "New arrivals", href: "/shop?sort=newest" },
                { icon: Truck, label: "Shipping & returns", href: "/faq" },
                { icon: MessageCircle, label: "Contact us", href: "/contact" },
              ].map(({ icon: Icon, label, href }) => (
                <Link
                  key={href}
                  href={href}
                  className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-secondary"
                >
                  <Icon className="h-4 w-4 text-primary" />
                  <span className="flex-1">{label}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </nav>
          </div>
          <div className="rounded-[2rem] bg-secondary/50 p-6">
            <Check className="h-5 w-5 text-primary" />
            <p className="mt-3 text-sm font-medium">Orders you place while signed in are saved here automatically.</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Spent with us so far: <span className="font-semibold text-foreground">{formatPrice(orders.filter((o) => o.status !== "cancelled").reduce((n, o) => n + o.total, 0))}</span>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  href,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  href?: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:h-11 sm:w-11">
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
      </span>
      <span className="min-w-0">
        <span className="block font-serif text-2xl leading-none sm:text-3xl">{value}</span>
        <span className="mt-1 block truncate text-[11px] text-muted-foreground sm:text-xs">{label}</span>
      </span>
    </>
  );
  const cls =
    "group flex items-center gap-3 rounded-[1.5rem] bg-card p-3.5 text-left ring-1 ring-border/60 sm:gap-4 sm:rounded-[1.75rem] sm:p-5 transition-all hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-26px_rgba(107,27,60,0.5)]";
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

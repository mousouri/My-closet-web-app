"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  ClipboardList,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  ShieldCheck,
  Users,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo, DressMark } from "@/components/brand-logo";
import { ProductImage } from "@/components/product-image";
import { cn } from "@/lib/utils";

const FEATURES = [
  { icon: Boxes, title: "Products", body: "Photos, prices, stock & collections" },
  { icon: ClipboardList, title: "Orders", body: "Fulfilment and payment status" },
  { icon: Users, title: "Customers", body: "Accounts and guest buyers" },
  { icon: MessageSquare, title: "Messages", body: "Questions from the contact page" },
];

export default function AdminLoginPage() {
  return (
    <React.Suspense fallback={<LoginShell />}>
      <AdminLoginContent />
    </React.Suspense>
  );
}

function AdminLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [capsLock, setCapsLock] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [shake, setShake] = React.useState(0);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your admin email and password.");
      setShake((n) => n + 1);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not sign in. Please try again.");
        setShake((n) => n + 1);
        setPassword("");
        return;
      }
      toast.success("Welcome back to the studio");
      router.replace(searchParams.get("next") || "/admin");
      router.refresh();
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => setCapsLock(e.getModifierState?.("CapsLock") ?? false);

  return (
    <LoginShell>
      <motion.div
        key={shake}
        initial={shake ? { x: 0 } : { opacity: 0, y: 16 }}
        animate={shake ? { x: [0, -10, 10, -6, 6, 0] } : { opacity: 1, y: 0 }}
        transition={{ duration: shake ? 0.4 : 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[420px]"
      >
        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
            <ShieldCheck className="h-3.5 w-3.5" /> Admin studio
          </span>
          <h1 className="mt-4 font-serif text-4xl sm:text-5xl">Welcome back</h1>
          <p className="mt-2 text-sm text-muted-foreground">Sign in to manage the Your Closet store.</p>
        </div>

        <form onSubmit={onSubmit} noValidate className="space-y-5">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-sm font-medium">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                placeholder="admin@yourcloset.com"
                autoComplete="username"
                autoFocus
                className={cn(inputCls, error && "border-destructive/60")}
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                onKeyDown={onKey}
                onKeyUp={onKey}
                placeholder="Your password"
                autoComplete="current-password"
                className={cn(inputCls, "pr-12", error && "border-destructive/60")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <AnimatePresence>
              {capsLock && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-1.5 text-xs font-medium text-amber-600 dark:text-amber-400"
                >
                  Caps Lock is on
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <AnimatePresence>
            {error && (
              <motion.p
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-start gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          <button
            type="submit"
            disabled={loading}
            className="group flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium text-primary-foreground shadow-[0_14px_30px_-14px_rgba(107,27,60,0.7)] transition-all hover:bg-primary/90 hover:shadow-[0_18px_36px_-14px_rgba(107,27,60,0.8)] disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
              </>
            ) : (
              <>
                Sign in to dashboard <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 flex items-center justify-between gap-4 border-t border-border/60 pt-6 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" /> Authorised staff only
          </span>
          <Link href="/" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to store
          </Link>
        </div>
      </motion.div>
    </LoginShell>
  );
}

const inputCls =
  "h-12 w-full rounded-xl border border-border bg-background pl-11 pr-4 text-sm outline-none transition-all placeholder:text-muted-foreground/60 focus:border-primary focus:ring-4 focus:ring-primary/10";

function LoginShell({ children }: { children?: React.ReactNode }) {
  return (
    // The store header and footer are hidden on /admin, so this fills the whole screen.
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-primary text-primary-foreground lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <ProductImage
          src="/images/brand/atelier-knitwear-rail.jpg"
          alt=""
          fill
          priority
          sizes="50vw"
          className="object-cover opacity-25 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#4a1229]/95 via-primary/85 to-[#2b0a18]/95" />
        <DressMark className="pointer-events-none absolute -bottom-16 -right-10 h-[26rem] w-[26rem] opacity-[0.06]" />

        <div className="relative flex items-center gap-3">
          <DressMark className="h-10 w-10" />
          <div className="leading-none">
            <p className="font-script text-2xl">your closet</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.3em] opacity-70">Admin studio</p>
          </div>
        </div>

        <div className="relative max-w-md">
          <p className="font-serif text-5xl leading-[1.1] xl:text-6xl">
            Run the store,
            <br />
            <span className="italic opacity-90">beautifully.</span>
          </p>
          <p className="mt-4 text-sm leading-relaxed opacity-75">
            Everything you need to keep Your Closet running, in one calm place.
          </p>
          <ul className="mt-10 grid grid-cols-2 gap-3">
            {FEATURES.map(({ icon: Icon, title, body }, i) => (
              <motion.li
                key={title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10 backdrop-blur"
              >
                <Icon className="h-5 w-5 opacity-90" />
                <p className="mt-3 text-sm font-medium">{title}</p>
                <p className="mt-0.5 text-xs opacity-65">{body}</p>
              </motion.li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs opacity-60">© {new Date().getFullYear()} Your Closet · Effortlessly elegant</p>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-col px-5 py-8 sm:px-10">
        <div className="lg:hidden">
          <BrandLogo />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          {children ?? <div className="h-96 w-full max-w-[420px] animate-pulse rounded-[2rem] bg-secondary/50" />}
        </div>
      </main>
    </div>
  );
}

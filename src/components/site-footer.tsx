"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo, DressMark } from "@/components/brand-logo";
import { Instagram, Mail, Check, ArrowRight, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const FOOTER = [
  {
    title: "Shop",
    links: [
      { label: "Slip Dresses", href: "/shop?category=slip-dresses" },
      { label: "Midi & Maxi", href: "/shop?category=midi-maxi" },
      { label: "Evening", href: "/shop?category=evening" },
      { label: "The Basics", href: "/shop?category=basics" },
      { label: "Accessories", href: "/shop?category=accessories" },
    ],
  },
  {
    title: "Closet",
    links: [
      { label: "Collections", href: "/collections" },
      { label: "My Wishlist", href: "/closet" },
      { label: "Account", href: "/account" },
      { label: "Cart", href: "/cart" },
    ],
  },
  {
    title: "House",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Shipping & Returns", href: "/faq" },
      { label: "FAQ", href: "/faq" },
    ],
  },
];

function PinterestIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
      <path d="M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.993 3.995-.282 1.193.599 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.084.345-.091.375-.293 1.199-.334 1.363-.053.225-.177.271-.407.163-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 00-.79-.05A6.34 6.34 0 003.15 15.2a6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.34-6.34V8.73a8.19 8.19 0 004.76 1.52V6.79a4.84 4.84 0 01-1-.1z" />
    </svg>
  );
}

export function SiteFooter() {
  const pathname = usePathname();
  const [email, setEmail] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [subscribed, setSubscribed] = React.useState<null | "new" | "existing">(null);

  // Show the thank-you for a moment, then return to the empty form.
  React.useEffect(() => {
    if (!subscribed) return;
    const t = window.setTimeout(() => setSubscribed(null), 4500);
    return () => window.clearTimeout(t);
  }, [subscribed]);
  const [error, setError] = React.useState<string | null>(null);

  const onSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setSubscribed(data.alreadySubscribed ? "existing" : "new");
      setEmail("");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  // Admin has its own chrome; shop, account, checkout and order confirmation are focused views.
  if (["/admin", "/shop", "/account", "/cart", "/checkout", "/order"].some((p) => pathname.startsWith(p))) return null;

  return (
    <footer className="mt-auto border-t border-border/60 bg-secondary/30">
      {/* Newsletter */}
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-primary px-5 py-8 text-primary-foreground sm:rounded-[2rem] sm:px-10 sm:py-10 lg:px-14">
          <DressMark className="pointer-events-none absolute -bottom-12 right-6 h-64 w-64 opacity-[0.07]" />
          <div aria-hidden className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
          <div className="relative grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-[1fr_1.1fr]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.3em] opacity-70">The list</p>
              <h2 className="mt-2 font-serif text-[1.7rem] leading-tight sm:text-4xl">
                Join us &amp; get <span className="italic">10% off</span>
              </h2>
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm opacity-85">
                {["Early access to new drops", "Private edits", "Style notes, never spam"].map((perk) => (
                  <li key={perk} className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5" /> {perk}
                  </li>
                ))}
              </ul>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {subscribed ? (
                <motion.div
                  key="done"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-4 rounded-2xl bg-primary-foreground/10 p-5 ring-1 ring-primary-foreground/20"
                >
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 18 }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-foreground text-primary"
                  >
                    <Check className="h-5 w-5" strokeWidth={2.5} />
                  </motion.span>
                  <div>
                    <p className="font-medium">
                      {subscribed === "existing" ? "You're already on the list" : "You're in — welcome!"}
                    </p>
                    <p className="text-sm opacity-80">
                      {subscribed === "existing" ? "Thanks for being with us." : "Check your inbox for your 10% welcome code."}
                    </p>
                  </div>
                </motion.div>
              ) : (
                <motion.form key="form" onSubmit={onSubscribe} exit={{ opacity: 0 }} className="w-full min-w-0" noValidate>
                  <div className="flex items-center gap-2 rounded-full bg-primary-foreground p-1.5 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.5)] ring-4 ring-primary-foreground/15 transition-shadow focus-within:ring-primary-foreground/30">
                    <Mail className="ml-2 hidden h-4 w-4 shrink-0 text-primary/60 min-[360px]:block sm:ml-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError(null);
                      }}
                      placeholder="Enter your email"
                      aria-label="Email address"
                      aria-invalid={Boolean(error)}
                      className="h-10 min-w-0 flex-1 bg-transparent pl-2 text-base text-foreground outline-none placeholder:text-muted-foreground min-[360px]:pl-0 sm:text-sm"
                    />
                    <button
                      type="submit"
                      disabled={pending}
                      className="group inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-70"
                    >
                      {pending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <span className="hidden sm:inline">Subscribe</span>
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </>
                      )}
                    </button>
                  </div>
                  <p className={cn("mt-2.5 px-4 text-xs", error ? "font-medium text-primary-foreground" : "opacity-70")}>
                    {error ?? "Unsubscribe anytime. We respect your inbox."}
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-5 lg:px-8">
        <div className="lg:col-span-2">
          <BrandLogo />
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            Curated women&apos;s fashion. Silk slips, considered evening wear, and quietly
            perfect basics — designed to be lived in.
          </p>
          <div className="mt-4 flex items-center gap-3">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              aria-label="Instagram"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <a
              href="https://pinterest.com"
              target="_blank"
              rel="noreferrer"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              aria-label="Pinterest"
            >
              <PinterestIcon />
            </a>
            <a
              href="https://tiktok.com"
              target="_blank"
              rel="noreferrer"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              aria-label="TikTok"
            >
              <TikTokIcon />
            </a>
            <a
              href="mailto:hello@yourcloset.com"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              aria-label="Email"
            >
              <Mail className="h-4 w-4" />
            </a>
          </div>
        </div>
        {FOOTER.map((col) => (
          <div key={col.title}>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              {col.title}
            </p>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={`${col.title}-${l.label}`}>
                  <Link
                    href={l.href}
                    className="footer-link text-sm text-foreground/80 transition-colors hover:text-primary"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Bottom */}
      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} YOUR CLOSET. Effortlessly elegant.</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="footer-link hover:text-primary">Privacy</Link>
            <Link href="/terms" className="footer-link hover:text-primary">Terms</Link>
            <span className="flex items-center gap-1.5">
              <DressMark className="h-3.5 w-3.5 text-primary" /> Made with care
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

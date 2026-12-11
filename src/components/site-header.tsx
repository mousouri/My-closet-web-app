"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useAnimationControls } from "framer-motion";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { Input } from "@/components/ui/input";
import { Menu, Search, Heart, ShoppingBag, Sun, Moon, User, ArrowRight, Package } from "lucide-react";
import Image from "next/image";
import { images } from "@/lib/images";
import { BrandLogo } from "@/components/brand-logo";
import { useCart } from "@/lib/cart-store";
import { useWishlist } from "@/lib/wishlist-store";
import { CartSheet } from "@/components/cart-sheet";
import { useThemeRipple } from "@/hooks/use-theme-ripple";
import { CART_BUMP_EVENT } from "@/components/bag-flight";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const NAV = [
  { label: "Shop", href: "/shop" },
  { label: "Collections", href: "/collections" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const SHOP_CATEGORIES = [
  { label: "Slip Dresses", href: "/shop?category=slip-dresses", desc: "Liquid silk & satin", image: "/images/brand/blue-slip-dress.jpg" },
  { label: "Midi & Maxi", href: "/shop?category=midi-maxi", desc: "Day to evening", image: "/images/brand/plum-midi-dress.jpg" },
  { label: "Evening", href: "/shop?category=evening", desc: "Gowns & occasion", image: "/images/brand/red-gown-twirl.jpg" },
  { label: "The Basics", href: "/shop?category=basics", desc: "Foundation pieces", image: "/images/brand/white-shirt-dress.jpg" },
  { label: "Skirts & Trousers", href: "/shop?category=bottoms", desc: "Soft tailoring", image: "/images/brand/pleated-skirt.jpg" },
  { label: "Accessories", href: "/shop?category=accessories", desc: "The finishing touch", image: "/images/brand/rose-gold-bracelet.jpg" },
];

const SHOP_QUICK = [
  { label: "All pieces", href: "/shop" },
  { label: "New in", href: "/shop?sort=newest" },
  { label: "Top rated", href: "/shop?sort=rating" },
  { label: "Price: low to high", href: "/shop?sort=price-asc" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const cartItems = useCart((s) => s.items);
  const setCartOpen = useCart((s) => s.setOpen);
  const wishlist = useWishlist((s) => s.items);
  const { theme, toggleTheme } = useThemeRipple();
  const [mounted, setMounted] = React.useState(false);
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => setMounted(true), []);
  const bagControls = useAnimationControls();
  React.useEffect(() => {
    const bump = () =>
      bagControls.start({
        scale: [1, 1.35, 0.9, 1.08, 1],
        rotate: [0, -14, 10, -4, 0],
        transition: { duration: 0.6, ease: "easeOut" },
      });
    window.addEventListener(CART_BUMP_EVENT, bump);
    return () => window.removeEventListener(CART_BUMP_EVENT, bump);
  }, [bagControls]);

  const cartCount = cartItems.reduce((n, i) => n + i.quantity, 0);
  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href));

  const isHome = pathname === "/";

  if (pathname.startsWith("/admin")) return null;

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = searchInputRef.current?.value;
    if (q?.trim()) {
      window.location.href = `/shop?q=${encodeURIComponent(q.trim())}`;
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full">
      <div
        className={cn(
          "border-b border-border/60 transition-colors duration-300",
          isHome
            ? "bg-background/85 backdrop-blur-md"
            : "bg-background"
        )}
      >
        {/* ── Main nav bar: Logo LEFT | Links CENTER | Actions RIGHT ── */}
        <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-1 px-3 py-2 sm:min-h-20 sm:gap-3 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:px-8">

          {/* LEFT — Logo */}
          <div className="flex min-w-0 items-center gap-0.5 sm:gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full lg:hidden" aria-label="Open menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex w-[86vw] max-w-[320px] flex-col gap-0 overflow-y-auto p-0 pb-[env(safe-area-inset-bottom)]">
                <SheetHeader className="border-b border-border/60 px-5 py-4">
                  <SheetTitle className="text-left">
                    <BrandLogo />
                  </SheetTitle>
                </SheetHeader>
                <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
                  {NAV.map((n) => (
                    <Link
                      key={n.href}
                      href={n.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex min-h-12 items-center justify-between rounded-xl px-4 font-serif text-xl transition-colors hover:bg-secondary",
                        isActive(n.href) && "bg-primary text-primary-foreground hover:bg-primary"
                      )}
                    >
                      {n.label}
                      <ArrowRight className="h-4 w-4 opacity-60" />
                    </Link>
                  ))}
                  <div className="my-3 h-px bg-border" />
                  {[
                    { href: "/closet", label: "My closet", icon: Heart, badge: wishlist.length },
                    { href: "/account", label: "My account & orders", icon: User },
                    { href: "/faq", label: "Shipping & returns", icon: Package },
                  ].map(({ href, label, icon: Icon, badge }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-medium transition-colors hover:bg-secondary"
                    >
                      <Icon className="h-4 w-4 text-primary" />
                      <span className="flex-1">{label}</span>
                      {badge ? (
                        <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] text-primary-foreground">{badge}</span>
                      ) : null}
                    </Link>
                  ))}
                </nav>
                <div className="border-t border-border/60 p-3">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-sm font-medium transition-colors hover:bg-secondary"
                  >
                    <Moon className="h-4 w-4 text-primary dark:hidden" />
                    <Sun className="hidden h-4 w-4 text-primary dark:block" />
                    <span className="flex-1 text-left">
                      <span className="dark:hidden">Dark mode</span>
                      <span className="hidden dark:inline">Light mode</span>
                    </span>
                  </button>
                </div>
              </SheetContent>
            </Sheet>
            <BrandLogo compact />
          </div>

          {/* CENTER — Desktop nav: a soft pill bar with a sliding active indicator */}
          <nav className="hidden items-center justify-center lg:flex" aria-label="Main">
            <NavigationMenu>
              <NavigationMenuList className="gap-0.5 rounded-full bg-secondary/60 p-1 ring-1 ring-border/60 backdrop-blur">
                <NavigationMenuItem className="relative">
                  {isActive("/shop") && <ActivePill />}
                  <NavigationMenuTrigger
                    className={cn(
                      "relative z-10 h-9 rounded-full bg-transparent px-4 text-sm font-medium transition-colors hover:bg-background/70 focus:bg-background/70 data-[state=open]:bg-background/80 data-[state=open]:hover:bg-background/80",
                      isActive("/shop") && "text-primary-foreground hover:bg-transparent hover:text-primary-foreground focus:bg-transparent focus:text-primary-foreground data-[state=open]:bg-transparent data-[state=open]:text-primary-foreground data-[state=open]:hover:bg-transparent"
                    )}
                  >
                    Shop
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <div className="w-[760px] p-3">
                      <div className="grid grid-cols-[1fr_250px] gap-3">
                        {/* Categories with photo thumbnails */}
                        <div className="rounded-[1.35rem] bg-secondary/40 p-3">
                          <p className="mb-2 px-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                            Shop by category
                          </p>
                          <ul className="grid grid-cols-2 gap-1">
                            {SHOP_CATEGORIES.map((c) => (
                              <li key={c.href}>
                                <NavigationMenuLink asChild>
                                  <Link
                                    href={c.href}
                                    className="group/link flex items-center gap-3 rounded-2xl p-2 transition-all hover:bg-background hover:shadow-[0_10px_24px_-14px_rgba(107,27,60,0.45)]"
                                  >
                                    <span className="relative h-14 w-12 shrink-0 overflow-hidden rounded-t-full rounded-b-xl bg-muted">
                                      <Image
                                        src={c.image}
                                        alt=""
                                        fill
                                        sizes="48px"
                                        className="object-cover transition-transform duration-500 group-hover/link:scale-110"
                                      />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <span className="block truncate text-sm font-medium text-foreground transition-colors group-hover/link:text-primary">
                                        {c.label}
                                      </span>
                                      <span className="block truncate text-xs text-muted-foreground">{c.desc}</span>
                                    </span>
                                    <ArrowRight className="h-3.5 w-3.5 shrink-0 -translate-x-1 text-primary opacity-0 transition-all group-hover/link:translate-x-0 group-hover/link:opacity-100" />
                                  </Link>
                                </NavigationMenuLink>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Promo: arched new-arrivals card */}
                        <NavigationMenuLink asChild>
                          <Link
                            href="/shop?sort=newest"
                            className="group/promo relative flex min-h-[300px] flex-col justify-end overflow-hidden rounded-t-[999px] rounded-b-[1.35rem] bg-muted p-5"
                          >
                            <Image
                              src={images.hero[0]}
                              alt=""
                              fill
                              sizes="250px"
                              className="object-cover transition-transform duration-700 group-hover/promo:scale-105"
                            />
                            <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                            <span className="relative text-white">
                              <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.2em] backdrop-blur">
                                Just landed
                              </span>
                              <span className="mt-2 block font-serif text-2xl leading-tight">New arrivals</span>
                              <span className="mt-1 inline-flex items-center gap-1 text-xs text-white/85">
                                Discover the drop <ArrowRight className="h-3 w-3 transition-transform group-hover/promo:translate-x-1" />
                              </span>
                            </span>
                          </Link>
                        </NavigationMenuLink>
                      </div>

                      {/* Quick filters */}
                      <div className="mt-3 flex items-center justify-between gap-3 px-2 pb-1">
                        <div className="flex flex-wrap gap-1.5">
                          {SHOP_QUICK.map((q) => (
                            <NavigationMenuLink asChild key={q.href}>
                              <Link
                                href={q.href}
                                className="rounded-full border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
                              >
                                {q.label}
                              </Link>
                            </NavigationMenuLink>
                          ))}
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground">Free returns · 30 days</span>
                      </div>
                    </div>
                  </NavigationMenuContent>
                </NavigationMenuItem>
                {NAV.slice(1).map((n) => (
                  <NavigationMenuItem key={n.href} className="relative">
                    {isActive(n.href) && <ActivePill />}
                    <NavigationMenuLink
                      asChild
                      className={cn(
                        "relative z-10 inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition-colors",
                        isActive(n.href)
                          ? "text-primary-foreground"
                          : "text-foreground/80 hover:bg-background/70 hover:text-foreground"
                      )}
                    >
                      <Link href={n.href} aria-current={isActive(n.href) ? "page" : undefined}>
                        {n.label}
                      </Link>
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                ))}
              </NavigationMenuList>
            </NavigationMenu>
          </nav>

          {/* RIGHT — Action icons */}
          <div className="ml-auto flex shrink-0 items-center justify-end gap-0 sm:gap-0.5">
            <motion.div
              whileTap={{ scale: 0.9 }}
            >
              <Button
                variant="ghost"
                size="icon"
                aria-label="Search"
                onClick={() => setSearchOpen((v) => !v)}
                className="h-10 w-10 rounded-full"
              >
                <Search className="h-[18px] w-[18px]" />
              </Button>
            </motion.div>
            <Link href="/closet" className="hidden sm:block" aria-label="My Closet">
              <motion.div whileTap={{ scale: 0.9 }}>
                <Button variant="ghost" size="icon" className="relative rounded-full">
                  <Heart className="h-[18px] w-[18px]" />
                  {wishlist.length > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium text-primary-foreground"
                    >
                      {wishlist.length}
                    </motion.span>
                  )}
                </Button>
              </motion.div>
            </Link>
            <Link href="/account" className="hidden sm:block" aria-label="Account">
              <motion.div whileTap={{ scale: 0.9 }}>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <User className="h-[18px] w-[18px]" />
                </Button>
              </motion.div>
            </Link>
            <motion.div whileTap={{ scale: 0.9 }}>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Toggle theme"
                onClick={toggleTheme}
                className="hidden h-10 w-10 rounded-full min-[360px]:inline-flex"
              >
                {mounted && theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
              </Button>
            </motion.div>
            <motion.div whileTap={{ scale: 0.9 }}>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Open cart"
                className="relative h-10 w-10 rounded-full"
                onClick={() => setCartOpen(true)}
                data-cart-target
              >
                <motion.span animate={bagControls} className="inline-flex">
                  <ShoppingBag className="h-[18px] w-[18px]" />
                </motion.span>
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0 }}
                    animate={{ scale: [0, 1.4, 1] }}
                    className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium text-primary-foreground"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </Button>
            </motion.div>
          </div>
        </div>

        {/* Search bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-border/60 bg-background"
            >
              <form
                onSubmit={handleSearchSubmit}
                className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4"
              >
                <Search className="h-5 w-5 text-muted-foreground" />
                <Input
                  ref={searchInputRef}
                  autoFocus
                  placeholder="Search for slips, silk, evening…"
                  className="border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
                />
                <Button type="submit" variant="ghost" size="sm" onClick={() => setSearchOpen(false)}>
                  Search
                </Button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <CartSheet />
    </header>
  );
}

/* Plum pill that glides between nav items as the active page changes. */
function ActivePill() {
  return (
    <motion.span
      layoutId="nav-active-pill"
      className="absolute inset-0 rounded-full bg-primary shadow-[0_6px_16px_-6px_rgba(107,27,60,0.6)]"
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
    />
  );
}

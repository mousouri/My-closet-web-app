"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2, LogOut, Menu, Moon, Plus, Sun } from "lucide-react";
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
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { DressMark } from "@/components/brand-logo";
import { useThemeRipple } from "@/hooks/use-theme-ripple";
import { cn } from "@/lib/utils";
import { ALL_SECTIONS, NAV_GROUPS, type AdminSection } from "@/components/admin/nav";
import { fetchJson } from "@/components/admin/shared";
import { OverviewSection, useDashboard } from "@/components/admin/overview";
import { ProductEditor, ProductsSection, useProductEditor } from "@/components/admin/products";
import { OrdersSection } from "@/components/admin/orders";
import { CustomersSection, MessagesSection, SubscribersSection } from "@/components/admin/people";
import { CatalogSection } from "@/components/admin/catalog";
import { SettingsSection } from "@/components/admin/settings";

function readSection(): AdminSection {
  if (typeof window === "undefined") return "overview";
  const tab = new URLSearchParams(window.location.search).get("tab");
  return (ALL_SECTIONS.find((s) => s.id === tab)?.id ?? "overview") as AdminSection;
}

export default function AdminPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [section, setSection] = React.useState<AdminSection>("overview");
  const [mobileNav, setMobileNav] = React.useState(false);
  const [confirmLogout, setConfirmLogout] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const editor = useProductEditor();

  const auth = useQuery({
    queryKey: ["admin-auth"],
    queryFn: () => fetchJson<{ authenticated: boolean; admin: { email: string } | null }>("/api/admin/auth/me"),
    retry: false,
  });
  const isAuthed = auth.data?.authenticated === true;

  React.useEffect(() => {
    if (auth.data && !auth.data.authenticated) router.replace("/admin/login");
  }, [auth.data, router]);

  // Restore the section from ?tab= and keep it in sync with back/forward.
  React.useEffect(() => {
    const sync = () => setSection(readSection());
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const go = React.useCallback((s: AdminSection) => {
    setSection(s);
    setMobileNav(false);
    const url = s === "overview" ? "/admin" : `/admin?tab=${s}`;
    window.history.pushState(null, "", url);
    window.scrollTo({ top: 0 });
  }, []);

  const askLogout = () => {
    setMobileNav(false);
    setConfirmLogout(true);
  };

  async function logout() {
    setSigningOut(true);
    await fetch("/api/admin/auth/logout", { method: "POST" });
    qc.clear();
    router.replace("/admin/login");
    router.refresh();
  }

  if (auth.isLoading || !isAuthed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-border border-t-primary" />
          <p className="mt-4 text-sm text-muted-foreground">Checking admin session…</p>
        </div>
      </div>
    );
  }

  const current = ALL_SECTIONS.find((s) => s.id === section)!;
  const showAdd = section === "overview" || section === "products";

  return (
    <div className="min-h-screen bg-muted/30 lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-border/70 bg-card lg:flex">
        <Sidebar section={section} go={go} email={auth.data?.admin?.email} onLogout={askLogout} />
      </aside>

      {/* Sidebar (mobile) */}
      <Sheet open={mobileNav} onOpenChange={setMobileNav}>
        <SheetContent side="left" hideClose className="flex w-[280px] flex-col gap-0 p-0">
          <SheetTitle className="sr-only">Admin navigation</SheetTitle>
          <Sidebar section={section} go={go} email={auth.data?.admin?.email} onLogout={askLogout} />
        </SheetContent>
      </Sheet>

      <div className="min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button onClick={() => setMobileNav(true)} className="rounded-lg p-2 hover:bg-secondary lg:hidden" aria-label="Open navigation">
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-semibold leading-tight">{current.label}</h1>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">{current.description}</p>
            </div>
            <TopActions />
            {showAdd && (
              <button
                onClick={() => editor.open()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 sm:px-4"
              >
                <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add product</span>
              </button>
            )}
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {section === "overview" && <OverviewSection go={go} onAddProduct={() => editor.open()} />}
          {section === "orders" && <OrdersSection />}
          {section === "products" && <ProductsSection editor={editor} />}
          {section === "catalog" && <CatalogSection />}
          {section === "customers" && <CustomersSection />}
          {section === "messages" && <MessagesSection />}
          {section === "subscribers" && <SubscribersSection />}
          {section === "settings" && <SettingsSection />}
        </main>
      </div>

      <ProductEditor editor={editor} />

      {/* Sign-out confirmation */}
      <AlertDialog open={confirmLogout} onOpenChange={(o) => !signingOut && setConfirmLogout(o)}>
        <AlertDialogContent className="max-w-sm rounded-2xl">
          <AlertDialogHeader className="items-center text-center sm:text-center">
            <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <LogOut className="h-5 w-5" />
            </span>
            <AlertDialogTitle>Sign out of the admin studio?</AlertDialogTitle>
            <AlertDialogDescription>
              You&apos;ll need your email and password to sign back in. Any unsaved changes will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-center">
            <AlertDialogCancel disabled={signingOut} className="rounded-lg">
              Stay signed in
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={signingOut}
              onClick={(e) => {
                e.preventDefault(); // keep the dialog open while signing out
                void logout();
              }}
              className="rounded-lg bg-destructive text-white hover:bg-destructive/90"
            >
              {signingOut ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Signing out…
                </>
              ) : (
                "Sign out"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Sidebar({
  section,
  go,
  email,
  onLogout,
}: {
  section: AdminSection;
  go: (s: AdminSection) => void;
  email?: string;
  onLogout: () => void;
}) {
  const { data } = useDashboard();
  const badges: Partial<Record<AdminSection, number>> = {
    orders: data?.stats.pendingOrders,
    messages: data?.stats.newMessages,
  };

  return (
    <>
      <div className="flex h-16 items-center gap-2.5 border-b border-border/70 px-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <DressMark className="h-5 w-5" />
        </span>
        <div className="leading-none">
          <p className="font-script text-xl text-primary">your closet</p>
          <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">Admin studio</p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Admin">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = section === item.id;
                const badge = badges[item.id];
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => go(item.id)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        active ? "bg-primary text-primary-foreground shadow-sm" : "text-foreground/75 hover:bg-secondary hover:text-foreground"
                      )}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1 truncate text-left">{item.label}</span>
                      {badge ? (
                        <span
                          className={cn(
                            "min-w-5 rounded-full px-1.5 text-center text-[10px] font-semibold leading-5",
                            active ? "bg-primary-foreground/20" : "bg-primary text-primary-foreground"
                          )}
                        >
                          {badge}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-1 border-t border-border/70 p-3">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-foreground/75 hover:bg-secondary hover:text-foreground">
          <ExternalLink className="h-4 w-4" /> View store
        </Link>
        <div className="flex items-center gap-3 rounded-lg px-3 py-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">
            {(email ?? "A").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium">{email}</p>
            <p className="text-[10px] text-muted-foreground">Administrator</p>
          </div>
          <button onClick={onLogout} className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label="Sign out" title="Sign out">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );
}

function TopActions() {
  const { toggleTheme } = useThemeRipple();
  // Icons switch via the `dark` class, so there's no hydration flash to guard against.
  return (
    <button
      onClick={toggleTheme}
      className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
      aria-label="Toggle theme"
      title="Toggle theme"
    >
      <Moon className="h-[18px] w-[18px] dark:hidden" />
      <Sun className="hidden h-[18px] w-[18px] dark:block" />
    </button>
  );
}

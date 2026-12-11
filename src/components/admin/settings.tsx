"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Loader2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/format";
import { computeTotals, type PromoCode, type StoreSettings } from "@/lib/settings-shared";
import { cn } from "@/lib/utils";
import { FieldLabel, Panel, Toggle, fetchJson, inputCls, send } from "./shared";

type SettingsResponse = { settings: StoreSettings; admin: { email: string; customPassword: boolean } };

const TABS = [
  { id: "store", label: "Store & contact" },
  { id: "payments", label: "Payments" },
  { id: "shipping", label: "Shipping & tax" },
  { id: "promos", label: "Promo codes" },
  { id: "storefront", label: "Storefront" },
  { id: "security", label: "Security" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export function SettingsSection() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-settings"], queryFn: () => fetchJson<SettingsResponse>("/api/admin/settings") });
  const [tab, setTab] = React.useState<Tab>("store");
  const [draft, setDraft] = React.useState<StoreSettings | null>(null);
  const [synced, setSynced] = React.useState<StoreSettings | null>(null);

  // Load server values into the draft (and refresh after saving).
  if (data && data.settings !== synced) {
    setSynced(data.settings);
    setDraft(data.settings);
  }

  const dirty = Boolean(draft && synced && JSON.stringify(draft) !== JSON.stringify(synced));
  const set = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  const save = useMutation({
    mutationFn: () => send<{ settings: StoreSettings }>("/api/admin/settings", "PUT", draft),
    onSuccess: () => {
      toast.success("Settings saved — the store is updated");
      void qc.invalidateQueries({ queryKey: ["admin-settings"] });
      void qc.invalidateQueries({ queryKey: ["store-settings"] });
      void qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  if (isLoading || !draft) return <div className="h-96 animate-pulse rounded-2xl bg-secondary/50" />;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Settings sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors",
              tab === t.id ? "bg-card text-foreground shadow-sm ring-1 ring-border/70" : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            )}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="min-w-0 space-y-6 pb-20">
        {tab === "store" && (
          <>
            <Panel title="Store details">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldLabel label="Store name">
                  <input className={inputCls} value={draft.storeName} onChange={(e) => set("storeName", e.target.value)} />
                </FieldLabel>
                <FieldLabel label="Tagline">
                  <input className={inputCls} value={draft.tagline} onChange={(e) => set("tagline", e.target.value)} />
                </FieldLabel>
              </div>
            </Panel>
            <Panel title="Contact details" description="Shown on the Contact page.">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldLabel label="Email">
                  <input type="email" className={inputCls} value={draft.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} />
                </FieldLabel>
                <FieldLabel label="Phone">
                  <input className={inputCls} value={draft.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+255 7XX XXX XXX" />
                </FieldLabel>
                <FieldLabel label="WhatsApp" hint="Adds a WhatsApp button to the Contact page. Include the country code.">
                  <input className={inputCls} value={draft.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="+255 7XX XXX XXX" />
                </FieldLabel>
                <FieldLabel label="Instagram handle">
                  <input className={inputCls} value={draft.instagram} onChange={(e) => set("instagram", e.target.value.replace(/^@/, ""))} placeholder="yourcloset" />
                </FieldLabel>
                <FieldLabel label="Address" className="sm:col-span-2">
                  <input className={inputCls} value={draft.address} onChange={(e) => set("address", e.target.value)} />
                </FieldLabel>
                <FieldLabel label="Opening hours" hint="One line per row, e.g. “Mon–Fri 9am – 6pm”">
                  <textarea className={cn(inputCls, "h-24 resize-y py-2")} value={draft.hours} onChange={(e) => set("hours", e.target.value)} />
                </FieldLabel>
                <FieldLabel label="Reply time" hint="Shown as “Our team replies …”">
                  <input className={inputCls} value={draft.replyTime} onChange={(e) => set("replyTime", e.target.value)} />
                </FieldLabel>
              </div>
            </Panel>
          </>
        )}

        {tab === "payments" && <PaymentsPanel draft={draft} set={set} />}

        {tab === "shipping" && <ShippingPanel draft={draft} set={set} />}

        {tab === "promos" && <PromoPanel codes={draft.promoCodes} onChange={(c) => set("promoCodes", c)} />}

        {tab === "storefront" && (
          <>
            <Panel title="Announcement bar" description="A slim message across the top of every store page.">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3">
                  <div>
                    <p className="text-sm font-medium">Show announcement</p>
                    <p className="text-xs text-muted-foreground">Turn off to hide it without losing the text.</p>
                  </div>
                  <Toggle checked={draft.announcementEnabled} onChange={(v) => set("announcementEnabled", v)} label="Show announcement" />
                </div>
                <FieldLabel label="Message" hint={`${draft.announcement.length}/160`}>
                  <input className={inputCls} maxLength={160} value={draft.announcement} onChange={(e) => set("announcement", e.target.value)} />
                </FieldLabel>
                <div className="overflow-hidden rounded-xl border border-border/70">
                  <p className="border-b border-border/60 px-3 py-1.5 text-[11px] text-muted-foreground">Preview</p>
                  {draft.announcementEnabled && draft.announcement.trim() ? (
                    <div className="bg-primary px-4 py-2 text-center text-xs font-medium text-primary-foreground">{draft.announcement}</div>
                  ) : (
                    <p className="px-4 py-2 text-center text-xs text-muted-foreground">Hidden</p>
                  )}
                </div>
              </div>
            </Panel>
            <Panel title="Inventory" description="When a product counts as “low stock” on the dashboard.">
              <FieldLabel label="Low-stock threshold" hint="Products with this many or fewer left are flagged.">
                <input type="number" min={0} className={cn(inputCls, "max-w-[160px]")} value={draft.lowStockThreshold} onChange={(e) => set("lowStockThreshold", Number(e.target.value))} />
              </FieldLabel>
            </Panel>
          </>
        )}

        {tab === "security" && <SecurityPanel admin={data!.admin} />}

        {/* Save bar */}
        {tab !== "security" && (
          <div
            className={cn(
              "sticky bottom-4 z-10 flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/95 px-5 py-3 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.35)] backdrop-blur transition",
              dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
            )}
          >
            <span className="text-sm">You have unsaved changes</span>
            <div className="flex gap-2">
              <button onClick={() => setDraft(synced)} className="h-9 rounded-lg border border-border px-4 text-sm font-medium hover:bg-secondary">
                Discard
              </button>
              <button
                onClick={() => save.mutate()}
                disabled={save.isPending}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-70"
              >
                {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PaymentsPanel({ draft, set }: { draft: StoreSettings; set: <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => void }) {
  const none = !draft.mobileMoneyEnabled && !draft.bankEnabled && !draft.codEnabled;
  return (
    <>
      <Panel title="Payment methods" description="What customers can choose at checkout. Orders start as Pending — confirm payment in Orders and add the transaction reference.">
        {none && <p className="mb-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">Turn on at least one method — customers can’t check out right now.</p>}
        <div className="space-y-4">
          <MethodCard
            title="Mobile money"
            hint="M-Pesa, Tigo Pesa, Airtel Money. Customers see this number after ordering."
            enabled={draft.mobileMoneyEnabled}
            onToggle={(v) => set("mobileMoneyEnabled", v)}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldLabel label="Number to pay to">
                <input className={inputCls} value={draft.mobileMoneyNumber} onChange={(e) => set("mobileMoneyNumber", e.target.value)} placeholder="e.g. 0754 000 000 or Lipa number" />
              </FieldLabel>
              <FieldLabel label="Registered name" hint="So customers know it’s really you">
                <input className={inputCls} value={draft.mobileMoneyName} onChange={(e) => set("mobileMoneyName", e.target.value)} placeholder="YOUR CLOSET LTD" />
              </FieldLabel>
            </div>
          </MethodCard>
          <MethodCard
            title="Bank transfer"
            hint="Customers see these details after ordering."
            enabled={draft.bankEnabled}
            onToggle={(v) => set("bankEnabled", v)}
          >
            <FieldLabel label="Bank details" hint="Bank, account name, account number, branch">
              <textarea className={cn(inputCls, "h-24 resize-y py-2")} value={draft.bankDetails} onChange={(e) => set("bankDetails", e.target.value)} placeholder={"CRDB Bank\nAccount name: Your Closet Ltd\nAccount no: 0150 0000 00000"} />
            </FieldLabel>
          </MethodCard>
          <MethodCard title="Cash on delivery" hint="Customers pay when the order arrives." enabled={draft.codEnabled} onToggle={(v) => set("codEnabled", v)} />
        </div>
      </Panel>
    </>
  );
}

function MethodCard({
  title,
  hint,
  enabled,
  onToggle,
  children,
}: {
  title: string;
  hint: string;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("rounded-xl border p-4 transition", enabled ? "border-primary/30 bg-primary/[0.03]" : "border-border/70")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        <Toggle checked={enabled} onChange={onToggle} label={`${title} enabled`} />
      </div>
      {enabled && children && <div className="mt-4">{children}</div>}
    </div>
  );
}

function ShippingPanel({ draft, set }: { draft: StoreSettings; set: <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => void }) {
  const [sample, setSample] = React.useState(100);
  const t = computeTotals(sample, 0, draft);
  return (
    <>
      <Panel title="Shipping" description="Used in the bag, cart and checkout — and recalculated on the server for every order.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FieldLabel label="Free shipping from (TZS)" hint="Orders at or above this get free shipping. 0 = always free.">
            <input type="number" min={0} className={inputCls} value={draft.freeShippingThreshold} onChange={(e) => set("freeShippingThreshold", Number(e.target.value))} />
          </FieldLabel>
          <FieldLabel label="Flat shipping rate (TZS)" hint="Charged below the free-shipping amount.">
            <input type="number" min={0} className={inputCls} value={draft.flatShippingRate} onChange={(e) => set("flatShippingRate", Number(e.target.value))} />
          </FieldLabel>
        </div>
      </Panel>
      <Panel title="Tax">
        <FieldLabel label="Tax rate (%)" hint="Applied to the order after discounts. 0 to turn off.">
          <input type="number" min={0} max={100} step="0.1" className={cn(inputCls, "max-w-[160px]")} value={draft.taxRate} onChange={(e) => set("taxRate", Number(e.target.value))} />
        </FieldLabel>
      </Panel>
      <Panel title="Try it" description="See what a customer pays with these settings.">
        <div className="flex flex-wrap items-end gap-6">
          <FieldLabel label="Bag subtotal (TZS)">
            <input type="number" min={0} className={cn(inputCls, "w-40")} value={sample} onChange={(e) => setSample(Number(e.target.value))} />
          </FieldLabel>
          <dl className="grid grid-cols-4 gap-6 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Shipping</dt>
              <dd className="font-medium tabular-nums">{t.shipping ? formatPrice(t.shipping) : "Free"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Tax</dt>
              <dd className="font-medium tabular-nums">{formatPrice(t.tax)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-muted-foreground">Customer pays</dt>
              <dd className="font-semibold tabular-nums">{formatPrice(t.total)}</dd>
            </div>
          </dl>
        </div>
      </Panel>
    </>
  );
}

function PromoPanel({ codes, onChange }: { codes: PromoCode[]; onChange: (c: PromoCode[]) => void }) {
  const [code, setCode] = React.useState("");
  const [percent, setPercent] = React.useState(10);
  const add = () => {
    const c = code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,24}$/.test(c)) return toast.error("Use 3–24 letters, numbers, - or _");
    if (codes.some((x) => x.code === c)) return toast.error("That code already exists");
    if (!(percent >= 1 && percent <= 90)) return toast.error("Discount must be 1–90%");
    onChange([...codes, { code: c, percent, active: true }]);
    setCode("");
  };
  const update = (i: number, patch: Partial<PromoCode>) => onChange(codes.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));

  return (
    <Panel title="Promo codes" description="Customers enter these in the bag or at checkout. Codes are checked on the server.">
      <div className="flex flex-wrap items-end gap-2">
        <FieldLabel label="Code">
          <input className={cn(inputCls, "w-44 uppercase")} value={code} onChange={(e) => setCode(e.target.value)} placeholder="SUMMER20" onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} />
        </FieldLabel>
        <FieldLabel label="% off">
          <input type="number" min={1} max={90} className={cn(inputCls, "w-24")} value={percent} onChange={(e) => setPercent(Number(e.target.value))} />
        </FieldLabel>
        <button onClick={add} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
          <Plus className="h-4 w-4" /> Add code
        </button>
      </div>
      <ul className="mt-5 divide-y divide-border/60 rounded-xl border border-border/70">
        {codes.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">No promo codes.</li>}
        {codes.map((c, i) => (
          <li key={c.code} className="flex items-center gap-4 px-4 py-3">
            <span className={cn("rounded-md border border-dashed px-2.5 py-1 font-mono text-sm font-semibold", c.active ? "border-primary/50 text-primary" : "border-border text-muted-foreground line-through")}>
              {c.code}
            </span>
            <div className="flex items-center gap-1 text-sm">
              <input
                type="number"
                min={1}
                max={90}
                value={c.percent}
                onChange={(e) => update(i, { percent: Number(e.target.value) })}
                className="h-8 w-16 rounded-lg border border-border bg-background px-2 text-sm tabular-nums outline-none focus:border-primary"
                aria-label={`${c.code} discount`}
              />
              % off
            </div>
            <span className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
              {c.active ? "Active" : "Paused"}
              <Toggle checked={c.active} onChange={(v) => update(i, { active: v })} label={`${c.code} active`} />
            </span>
            <button onClick={() => onChange(codes.filter((_, idx) => idx !== i))} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label={`Delete ${c.code}`}>
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function SecurityPanel({ admin }: { admin: SettingsResponse["admin"] }) {
  const qc = useQueryClient();
  const [current, setCurrent] = React.useState("");
  const [next, setNext] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [show, setShow] = React.useState(false);
  const change = useMutation({
    mutationFn: () => send("/api/admin/settings/password", "PUT", { current, next }),
    onSuccess: () => {
      toast.success("Admin password changed");
      setCurrent("");
      setNext("");
      setConfirm("");
      void qc.invalidateQueries({ queryKey: ["admin-settings"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const mismatch = confirm.length > 0 && confirm !== next;

  return (
    <>
      <Panel title="Admin account">
        <div className="flex items-center gap-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/12 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-medium">{admin.email}</p>
            <p className="text-xs text-muted-foreground">
              {admin.customPassword ? "Using a password set from this dashboard." : "Still using the default password — please change it."}
            </p>
          </div>
        </div>
      </Panel>
      <Panel title="Change password" description="At least 10 characters. You stay signed in on this device.">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (mismatch) return;
            change.mutate();
          }}
          className="max-w-md space-y-4"
        >
          <FieldLabel label="Current password">
            <input type={show ? "text" : "password"} autoComplete="current-password" className={inputCls} value={current} onChange={(e) => setCurrent(e.target.value)} />
          </FieldLabel>
          <FieldLabel label="New password">
            <div className="relative">
              <input type={show ? "text" : "password"} autoComplete="new-password" className={cn(inputCls, "pr-10")} value={next} onChange={(e) => setNext(e.target.value)} />
              <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-secondary" aria-label={show ? "Hide passwords" : "Show passwords"}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </FieldLabel>
          <FieldLabel label="Confirm new password">
            <input type={show ? "text" : "password"} autoComplete="new-password" className={cn(inputCls, mismatch && "border-destructive")} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            {mismatch && <span className="mt-1 block text-xs text-destructive">Passwords don’t match</span>}
          </FieldLabel>
          <button
            type="submit"
            disabled={change.isPending || !current || next.length < 10 || mismatch}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {change.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Update password
          </button>
        </form>
      </Panel>
    </>
  );
}

"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  ClipboardList,
  Mail,
  MessageSquare,
  PackagePlus,
  Receipt,
  Users,
  Wallet,
} from "lucide-react";
import { ProductImage } from "@/components/product-image";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EmptyState, Panel, StatusPill, fetchJson, timeAgo, type Order } from "./shared";
import type { AdminSection } from "./nav";

type Dashboard = {
  stats: {
    revenue30: number;
    revenuePrev30: number;
    orders30: number;
    ordersPrev30: number;
    avgOrder30: number;
    revenueAllTime: number;
    orderCount: number;
    customerCount: number;
    accountCount: number;
    productCount: number;
    activeProductCount: number;
    draftProductCount: number;
    lowStockCount: number;
    outOfStock: number;
    newMessages: number;
    subscriberCount: number;
    pendingOrders: number;
  };
  daily: { date: string; revenue: number; orders: number }[];
  statusBreakdown: { status: string; count: number }[];
  topProducts: { productId: string; name: string; image: string; sold: number }[];
  lowStock: { id: string; name: string; stock: number; status: string; image: string }[];
  recentOrders: Order[];
};

export function useDashboard() {
  return useQuery({ queryKey: ["admin-dashboard"], queryFn: () => fetchJson<Dashboard>("/api/admin/dashboard") });
}

export function OverviewSection({ go, onAddProduct }: { go: (s: AdminSection) => void; onAddProduct: () => void }) {
  const { data, isLoading } = useDashboard();
  const s = data?.stats;

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard
          icon={Wallet}
          label="Revenue · 30 days"
          value={s ? formatPrice(s.revenue30) : undefined}
          delta={s ? change(s.revenue30, s.revenuePrev30) : undefined}
          footnote={s ? `${formatPrice(s.revenueAllTime)} all time` : undefined}
        />
        <KpiCard
          icon={Receipt}
          label="Orders · 30 days"
          value={s ? String(s.orders30) : undefined}
          delta={s ? change(s.orders30, s.ordersPrev30) : undefined}
          footnote={s ? `${s.orderCount} all time` : undefined}
          onClick={() => go("orders")}
        />
        <KpiCard
          icon={ClipboardList}
          label="Avg. order value"
          value={s ? formatPrice(s.avgOrder30) : undefined}
          footnote="Last 30 days"
        />
        <KpiCard
          icon={Users}
          label="Customers"
          value={s ? String(s.customerCount) : undefined}
          footnote={s ? `${s.accountCount} with an account` : undefined}
          onClick={() => go("customers")}
        />
      </div>

      {/* Attention strip */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MiniStat icon={ClipboardList} label="Orders to fulfil" value={s?.pendingOrders} tone={s?.pendingOrders ? "warn" : undefined} onClick={() => go("orders")} />
        <MiniStat icon={AlertTriangle} label="Low / out of stock" value={s ? `${s.lowStockCount} / ${s.outOfStock}` : undefined} tone={s && s.lowStockCount + s.outOfStock > 0 ? "warn" : undefined} onClick={() => go("products")} />
        <MiniStat icon={MessageSquare} label="New messages" value={s?.newMessages} tone={s?.newMessages ? "info" : undefined} onClick={() => go("messages")} />
        <MiniStat icon={Mail} label="Subscribers" value={s?.subscriberCount} onClick={() => go("subscribers")} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel
          title="Revenue"
          description="Daily revenue from non-cancelled orders, last 30 days"
          bodyClassName="px-2 pb-3 pt-4 sm:px-4"
        >
          <RevenueChart data={data?.daily ?? []} loading={isLoading} />
        </Panel>

        <Panel title="Orders by status" description="All time">
          {(data?.statusBreakdown.length ?? 0) === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No orders yet.</p>
          ) : (
            <StatusBars rows={data!.statusBreakdown} />
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Panel
          title="Recent orders"
          className="xl:col-span-2"
          action={
            <button onClick={() => go("orders")} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              View all <ArrowRight className="h-3 w-3" />
            </button>
          }
          bodyClassName="p-0"
        >
          {(data?.recentOrders.length ?? 0) === 0 ? (
            <EmptyState icon={Receipt} title="No orders yet" body="New orders will show up here." />
          ) : (
            <ul className="divide-y divide-border/60">
              {data!.recentOrders.map((o) => (
                <li key={o.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="flex -space-x-2">
                    {o.items.slice(0, 2).map((it) => (
                      <span key={it.id} className="relative h-10 w-8 overflow-hidden rounded-md bg-muted ring-2 ring-card">
                        <ProductImage src={it.image} alt="" fill sizes="32px" className="object-cover" />
                      </span>
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{o.shippingName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {o.number} · {timeAgo(o.createdAt)}
                    </p>
                  </div>
                  <StatusPill status={o.status} className="hidden sm:inline-flex" />
                  <span className="w-24 text-right text-sm font-semibold tabular-nums">{formatPrice(o.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Top sellers" description="By units sold" bodyClassName="p-0">
            {(data?.topProducts.length ?? 0) === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">Sales will appear here.</p>
            ) : (
              <ol className="divide-y divide-border/60">
                {data!.topProducts.map((p, i) => (
                  <li key={p.productId} className="flex items-center gap-3 px-5 py-2.5">
                    <span className="w-4 text-xs font-semibold text-muted-foreground">{i + 1}</span>
                    <span className="relative h-9 w-9 overflow-hidden rounded-lg bg-muted">
                      <ProductImage src={p.image} alt="" fill sizes="36px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">{p.sold} sold</span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <Panel
            title="Low stock"
            action={
              <button onClick={() => go("products")} className="text-xs font-medium text-primary hover:underline">
                Manage
              </button>
            }
            bodyClassName="p-0"
          >
            {(data?.lowStock.length ?? 0) === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">Everything is well stocked.</p>
            ) : (
              <ul className="divide-y divide-border/60">
                {data!.lowStock.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-5 py-2.5">
                    <span className="relative h-9 w-9 overflow-hidden rounded-lg bg-muted">
                      <ProductImage src={p.image} alt="" fill sizes="36px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                    <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                      {p.stock} left
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {/* Quick actions */}
      <Panel title="Quick actions">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <QuickAction icon={PackagePlus} label="Add a product" onClick={onAddProduct} />
          <QuickAction icon={ClipboardList} label="Fulfil orders" onClick={() => go("orders")} />
          <QuickAction icon={Boxes} label="Edit categories" onClick={() => go("catalog")} />
          <QuickAction icon={Wallet} label="Shipping & promos" onClick={() => go("settings")} />
        </div>
      </Panel>
    </div>
  );
}

function change(current: number, previous: number) {
  if (previous === 0) return current > 0 ? null : 0; // null = "new"
  return ((current - previous) / previous) * 100;
}

function KpiCard({
  icon: Icon,
  label,
  value,
  delta,
  footnote,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  value?: string;
  delta?: number | null;
  footnote?: string;
  onClick?: () => void;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      className={cn(
        "group min-w-0 rounded-2xl border border-border/70 bg-card p-3.5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition sm:p-5",
        onClick && "hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_16px_30px_-22px_rgba(107,27,60,0.5)]"
      )}
    >
      <div className="flex items-center justify-between">
        <p className="min-w-0 text-[11px] font-medium leading-tight text-muted-foreground sm:text-xs">{label}</p>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary sm:h-8 sm:w-8">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      {value === undefined ? (
        <div className="mt-3 h-8 w-28 animate-pulse rounded-md bg-secondary" />
      ) : (
        <p className="mt-2 truncate text-lg font-semibold tracking-tight tabular-nums sm:text-2xl">{value}</p>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:mt-2 sm:text-xs">
        {delta !== undefined && <Delta value={delta} />}
        {footnote && <span className="text-muted-foreground">{footnote}</span>}
      </div>
    </Comp>
  );
}

function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="rounded-full bg-emerald-500/12 px-1.5 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">New</span>;
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium",
        up ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" : "bg-red-500/12 text-red-700 dark:text-red-300"
      )}
      title="vs previous 30 days"
    >
      <Icon className="h-3 w-3" />
      {Math.abs(value).toFixed(0)}%
    </span>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
  tone,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  value?: number | string;
  tone?: "warn" | "info";
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex min-w-0 items-center gap-2.5 rounded-xl border border-border/70 bg-card px-3 py-3 text-left transition hover:border-primary/30 sm:gap-3 sm:px-4"
    >
      <span
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9",
          tone === "warn" ? "bg-amber-500/12 text-amber-700 dark:text-amber-300" : tone === "info" ? "bg-primary/12 text-primary" : "bg-secondary text-muted-foreground"
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11px] text-muted-foreground sm:text-xs">{label}</span>
        <span className="block text-base font-semibold tabular-nums">{value ?? "–"}</span>
      </span>
      <ArrowRight className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground min-[400px]:block" />
    </button>
  );
}

function RevenueChart({ data, loading }: { data: Dashboard["daily"]; loading: boolean }) {
  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-secondary/60" />;
  const hasData = data.some((d) => d.revenue > 0);
  return (
    <div className="relative h-64">
      {!hasData && (
        <p className="absolute inset-0 z-10 flex items-center justify-center text-sm text-muted-foreground">
          No revenue in the last 30 days yet.
        </p>
      )}
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="rev-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.7} />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            minTickGap={28}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            tickFormatter={(d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={64}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
          />
          <Tooltip
            cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3", strokeOpacity: 0.6 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as Dashboard["daily"][number];
              return (
                <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-lg">
                  <p className="font-medium">{new Date(p.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p>
                  <p className="mt-1 tabular-nums">{formatPrice(p.revenue)}</p>
                  <p className="text-muted-foreground">{p.orders} order{p.orders === 1 ? "" : "s"}</p>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="var(--primary)"
            strokeWidth={2}
            fill="url(#rev-fill)"
            activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--card)", fill: "var(--primary)" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function StatusBars({ rows }: { rows: { status: string; count: number }[] }) {
  const order = ["pending", "paid", "shipped", "delivered", "cancelled"];
  const sorted = [...rows].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  const max = Math.max(...sorted.map((r) => r.count), 1);
  const total = sorted.reduce((n, r) => n + r.count, 0);
  return (
    <ul className="space-y-3.5">
      {sorted.map((r) => (
        <li key={r.status} title={`${r.count} ${r.status} (${Math.round((r.count / total) * 100)}%)`}>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium capitalize">{r.status}</span>
            <span className="tabular-nums text-muted-foreground">
              {r.count} · {Math.round((r.count / total) * 100)}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(r.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function QuickAction({ icon: Icon, label, onClick }: { icon: React.ElementType; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group flex items-center gap-3 rounded-xl border border-dashed border-border px-4 py-3 text-left text-sm font-medium transition hover:border-primary/50 hover:bg-secondary/40"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon className="h-4 w-4" />
      </span>
      {label}
      <ArrowRight className="ml-auto h-3.5 w-3.5 text-muted-foreground transition group-hover:translate-x-0.5" />
    </button>
  );
}

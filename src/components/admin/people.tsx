"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Download, Inbox, Mail, MessageSquare, Phone, Reply, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  ConfirmButton,
  EmptyState,
  FilterTabs,
  SearchInput,
  StatusPill,
  dateLabel,
  downloadCsv,
  fetchJson,
  send,
  timeAgo,
  type ContactMessage,
  type Customer,
  type Subscriber,
} from "./shared";

/* ─────────────────────────── Customers ─────────────────────────── */

export function CustomersSection() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-customers"],
    queryFn: () => fetchJson<{ customers: Customer[] }>("/api/admin/customers"),
  });
  const [query, setQuery] = React.useState("");
  const [source, setSource] = React.useState<"all" | "account" | "order">("all");
  const customers = (data?.customers ?? []).filter((c) => c.role !== "admin");
  const filtered = customers
    .filter((c) => source === "all" || c.source === source)
    .filter((c) => !query || `${c.name} ${c.email}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          value={source}
          onChange={setSource}
          options={[
            { value: "all", label: "All", count: customers.length },
            { value: "account", label: "With account", count: customers.filter((c) => c.source === "account").length },
            { value: "order", label: "Guest buyers", count: customers.filter((c) => c.source === "order").length },
          ]}
        />
        <div className="flex gap-2">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name or email" className="w-full lg:w-72" />
          <button
            onClick={() =>
              downloadCsv("customers.csv", [
                ["Name", "Email", "Type", "Orders", "Total spent"],
                ...filtered.map((c) => [c.name, c.email, c.source === "account" ? "Account" : "Guest", c.orderCount, c.totalSpent]),
              ])
            }
            disabled={!filtered.length}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium hover:bg-secondary disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> Export
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-secondary/60" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Users} title="No customers yet" body="People who create an account or place an order appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-secondary/30 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-3 py-3">Type</th>
                  <th className="px-3 py-3 text-right">Orders</th>
                  <th className="px-3 py-3 text-right">Spent</th>
                  <th className="px-5 py-3 text-right">Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-secondary/20">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-primary">
                          {(c.name || c.email).charAt(0).toUpperCase()}
                        </span>
                        <span className="min-w-0">
                          <span className="block max-w-[240px] truncate font-medium">{c.name}</span>
                          <span className="block max-w-[240px] truncate text-xs text-muted-foreground">{c.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-medium", c.source === "account" ? "bg-primary/12 text-primary" : "bg-muted text-muted-foreground")}>
                        {c.source === "account" ? "Account" : "Guest"}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">{c.orderCount}</td>
                    <td className="px-3 py-3 text-right font-medium tabular-nums">{formatPrice(c.totalSpent)}</td>
                    <td className="px-5 py-3 text-right">
                      <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-primary hover:bg-secondary">
                        <Mail className="h-3.5 w-3.5" /> Email
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────── Messages (inbox) ─────────────────────────── */

export function useMessages() {
  return useQuery({ queryKey: ["admin-messages"], queryFn: () => fetchJson<{ messages: ContactMessage[] }>("/api/admin/messages") });
}

export function MessagesSection() {
  const qc = useQueryClient();
  const { data, isLoading } = useMessages();
  const [filter, setFilter] = React.useState<"all" | "new" | "read" | "replied">("all");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const messages = data?.messages ?? [];
  const filtered = messages.filter((m) => filter === "all" || m.status === filter);
  const selected = messages.find((m) => m.id === selectedId) ?? null;

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ContactMessage["status"] }) => send("/api/admin/messages", "PATCH", { id, status }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-messages"] });
      void qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => send("/api/admin/messages", "DELETE", { id }),
    onSuccess: () => {
      setSelectedId(null);
      toast.success("Message deleted");
      void qc.invalidateQueries({ queryKey: ["admin-messages"] });
      void qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
  });

  const openMessage = (m: ContactMessage) => {
    setSelectedId(m.id);
    if (m.status === "new") setStatus.mutate({ id: m.id, status: "read" });
  };

  return (
    <div className="space-y-4">
      <FilterTabs
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All", count: messages.length },
          { value: "new", label: "New", count: messages.filter((m) => m.status === "new").length },
          { value: "read", label: "Read", count: messages.filter((m) => m.status === "read").length },
          { value: "replied", label: "Replied", count: messages.filter((m) => m.status === "replied").length },
        ]}
      />
      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border/70 bg-card lg:h-[620px] lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* List */}
        <div className={cn("overflow-y-auto border-border/60 lg:border-r", selected && "hidden lg:block")}>
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-lg bg-secondary/60" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState icon={Inbox} title="Inbox zero" body="Messages from the Contact page will appear here." />
          ) : (
            <ul className="divide-y divide-border/60">
              {filtered.map((m) => (
                <li key={m.id}>
                  <button
                    onClick={() => openMessage(m)}
                    className={cn("w-full px-4 py-3 text-left transition-colors hover:bg-secondary/30", selectedId === m.id && "bg-secondary/50")}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn("truncate text-sm", m.status === "new" ? "font-semibold" : "font-medium")}>
                        {m.status === "new" && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-primary align-middle" />}
                        {m.name}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(m.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 text-xs capitalize text-primary">{m.topic}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{m.message}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Reader */}
        <div className={cn("overflow-y-auto", !selected && "hidden lg:block")}>
          {!selected ? (
            <EmptyState icon={MessageSquare} title="Select a message" body="Choose a message on the left to read it." />
          ) : (
            <article className="p-6">
              <button onClick={() => setSelectedId(null)} className="mb-4 text-xs font-medium text-primary lg:hidden">
                ← Back to inbox
              </button>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold">{selected.name}</h3>
                  <p className="text-sm text-muted-foreground">{selected.email}</p>
                  {selected.phone && (
                    <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
                      <Phone className="h-3.5 w-3.5" /> {selected.phone}
                    </p>
                  )}
                </div>
                <StatusPill status={selected.status} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-secondary px-2.5 py-1 capitalize">{selected.topic}</span>
                {selected.orderRef && <span className="rounded-full bg-secondary px-2.5 py-1">Order {selected.orderRef}</span>}
                <span className="rounded-full bg-secondary px-2.5 py-1">{new Date(selected.createdAt).toLocaleString()}</span>
              </div>
              <p className="mt-6 whitespace-pre-wrap rounded-xl bg-secondary/30 p-5 text-sm leading-relaxed">{selected.message}</p>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent("Re: your message to Your Closet")}`}
                  onClick={() => setStatus.mutate({ id: selected.id, status: "replied" })}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Reply className="h-4 w-4" /> Reply by email
                </a>
                <select
                  value={selected.status}
                  onChange={(e) => setStatus.mutate({ id: selected.id, status: e.target.value as ContactMessage["status"] })}
                  className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                  aria-label="Message status"
                >
                  <option value="new">Mark as new</option>
                  <option value="read">Mark as read</option>
                  <option value="replied">Mark as replied</option>
                </select>
                <ConfirmButton onConfirm={() => remove.mutate(selected.id)} confirmLabel="Delete message?" className="ml-auto h-10 px-3">
                  <Trash2 className="h-4 w-4" /> Delete
                </ConfirmButton>
              </div>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── Subscribers ─────────────────────────── */

export function SubscribersSection() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-subscribers"],
    queryFn: () => fetchJson<{ subscribers: Subscriber[] }>("/api/admin/subscribers"),
  });
  const [query, setQuery] = React.useState("");
  const subs = data?.subscribers ?? [];
  const filtered = subs.filter((s) => s.email.includes(query.toLowerCase()));
  const remove = useMutation({
    mutationFn: (id: string) => send("/api/admin/subscribers", "DELETE", { id }),
    onSuccess: () => {
      toast.success("Subscriber removed");
      void qc.invalidateQueries({ queryKey: ["admin-subscribers"] });
      void qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
  });
  const thisMonth = subs.filter((s) => new Date(s.createdAt) > new Date(Date.now() - 30 * 864e5)).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Total subscribers" value={subs.length} />
        <Stat label="Joined in the last 30 days" value={thisMonth} />
        <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-card p-4">
          <button
            onClick={() => {
              void navigator.clipboard.writeText(subs.map((s) => s.email).join(", "));
              toast.success(`${subs.length} emails copied`);
            }}
            disabled={!subs.length}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-medium hover:bg-secondary disabled:opacity-50"
          >
            <Copy className="h-4 w-4" /> Copy all
          </button>
          <button
            onClick={() => downloadCsv("subscribers.csv", [["Email", "Subscribed"], ...subs.map((s) => [s.email, dateLabel(s.createdAt)])])}
            disabled={!subs.length}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> CSV
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
        <div className="border-b border-border/60 p-3">
          <SearchInput value={query} onChange={setQuery} placeholder="Search emails" className="max-w-sm" />
        </div>
        {isLoading ? (
          <div className="h-40 animate-pulse bg-secondary/30" />
        ) : filtered.length === 0 ? (
          <EmptyState icon={Mail} title="No subscribers yet" body="Sign-ups from the “Join the list” form appear here." />
        ) : (
          <ul className="divide-y divide-border/60">
            {filtered.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{s.email}</p>
                  <p className="text-xs text-muted-foreground">Joined {dateLabel(s.createdAt)}</p>
                </div>
                <ConfirmButton onConfirm={() => remove.mutate(s.id)} confirmLabel="Remove?">
                  <Trash2 className="h-4 w-4" />
                </ConfirmButton>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border/70 bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

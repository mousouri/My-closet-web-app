"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImageIcon, Layers, Loader2, Pencil, Plus, Shapes, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ProductImage } from "@/components/product-image";
import { slugify } from "@/lib/slug";
import { cn } from "@/lib/utils";
import { useCategories, useCollections } from "./products";
import { ConfirmButton, EmptyState, FieldLabel, Panel, inputCls, send, uploadImage } from "./shared";

type Kind = "category" | "collection";
type Draft = { id?: string; name: string; slug: string; description: string; image: string; season: string };
const EMPTY: Draft = { name: "", slug: "", description: "", image: "", season: "" };

export function CatalogSection() {
  const categories = useCategories();
  const collections = useCollections();
  const [editing, setEditing] = React.useState<{ kind: Kind; draft: Draft } | null>(null);
  const qc = useQueryClient();

  const remove = useMutation({
    mutationFn: ({ kind, id }: { kind: Kind; id: string }) => send(`/api/admin/${kind === "category" ? "categories" : "collections"}/${id}`, "DELETE"),
    onSuccess: (_d, v) => {
      toast.success(v.kind === "category" ? "Category deleted" : "Collection deleted");
      void qc.invalidateQueries({ queryKey: [v.kind === "category" ? "categories" : "collections"] });
      void qc.invalidateQueries({ queryKey: ["admin-products"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Panel
        title="Categories"
        description="The main ways shoppers browse — every product belongs to one."
        action={
          <button
            onClick={() => setEditing({ kind: "category", draft: EMPTY })}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground"
          >
            <Plus className="h-3.5 w-3.5" /> Add category
          </button>
        }
        bodyClassName="p-0"
      >
        {(categories.data?.categories.length ?? 0) === 0 ? (
          <EmptyState icon={Shapes} title="No categories yet" />
        ) : (
          <ul className="divide-y divide-border/60">
            {categories.data!.categories.map((c) => (
              <CatalogRow
                key={c.id}
                image={c.image}
                title={c.name}
                meta={`/${c.slug} · ${c.count ?? 0} product${c.count === 1 ? "" : "s"}`}
                onEdit={() =>
                  setEditing({ kind: "category", draft: { id: c.id, name: c.name, slug: c.slug, description: c.description ?? "", image: c.image ?? "", season: "" } })
                }
                onDelete={() => remove.mutate({ kind: "category", id: c.id })}
                deleteHint={c.count ? "Has products" : undefined}
              />
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title="Collections"
        description="Curated edits — a product can be in several."
        action={
          <button
            onClick={() => setEditing({ kind: "collection", draft: EMPTY })}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground"
          >
            <Plus className="h-3.5 w-3.5" /> Add collection
          </button>
        }
        bodyClassName="p-0"
      >
        {(collections.data?.collections.length ?? 0) === 0 ? (
          <EmptyState icon={Layers} title="No collections yet" />
        ) : (
          <ul className="divide-y divide-border/60">
            {collections.data!.collections.map((c) => (
              <CatalogRow
                key={c.id}
                image={c.image}
                title={c.name}
                meta={`${c.season ? `${c.season} · ` : ""}${c.productCount ?? 0} product${c.productCount === 1 ? "" : "s"}`}
                onEdit={() =>
                  setEditing({
                    kind: "collection",
                    draft: { id: c.id, name: c.name, slug: c.slug, description: c.description ?? "", image: c.image ?? "", season: c.season ?? "" },
                  })
                }
                onDelete={() => remove.mutate({ kind: "collection", id: c.id })}
              />
            ))}
          </ul>
        )}
      </Panel>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          {editing && <CatalogForm key={editing.draft.id ?? "new"} kind={editing.kind} initial={editing.draft} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CatalogRow({
  image,
  title,
  meta,
  onEdit,
  onDelete,
  deleteHint,
}: {
  image?: string | null;
  title: string;
  meta: string;
  onEdit: () => void;
  onDelete: () => void;
  deleteHint?: string;
}) {
  return (
    <li className="flex items-center gap-4 px-5 py-3">
      <span className="relative h-14 w-12 shrink-0 overflow-hidden rounded-t-full rounded-b-lg bg-muted">
        {image ? <ProductImage src={image} alt="" fill sizes="48px" className="object-cover" /> : <ImageIcon className="m-auto mt-4 h-5 w-5 text-muted-foreground" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        <p className="truncate text-xs text-muted-foreground">{meta}</p>
      </div>
      <button onClick={onEdit} className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label={`Edit ${title}`}>
        <Pencil className="h-4 w-4" />
      </button>
      <span title={deleteHint}>
        <ConfirmButton onConfirm={onDelete} confirmLabel="Delete?">
          <Trash2 className="h-4 w-4" />
        </ConfirmButton>
      </span>
    </li>
  );
}

function CatalogForm({ kind, initial, onDone }: { kind: Kind; initial: Draft; onDone: () => void }) {
  const qc = useQueryClient();
  const [d, setD] = React.useState(initial);
  const [slugTouched, setSlugTouched] = React.useState(Boolean(initial.id));
  const [uploading, setUploading] = React.useState(false);
  const base = kind === "category" ? "/api/admin/categories" : "/api/admin/collections";

  const save = useMutation({
    mutationFn: () => {
      const body = { name: d.name, slug: d.slug, description: d.description, image: d.image, ...(kind === "collection" && { season: d.season }) };
      return d.id ? send(`${base}/${d.id}`, "PATCH", body) : send(base, "POST", body);
    },
    onSuccess: () => {
      toast.success(`${kind === "category" ? "Category" : "Collection"} saved`);
      void qc.invalidateQueries({ queryKey: [kind === "category" ? "categories" : "collections"] });
      void qc.invalidateQueries({ queryKey: ["admin-products"] });
      onDone();
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.name.trim()) return toast.error("Please add a name");
        save.mutate();
      }}
      className="space-y-4"
    >
      <div>
        <DialogTitle className="text-lg font-semibold">
          {d.id ? "Edit" : "New"} {kind}
        </DialogTitle>
        <DialogDescription className="text-xs">
          {kind === "category" ? "Shown in the shop filters and the home page." : "Shown on the Collections page."}
        </DialogDescription>
      </div>

      <div className="flex gap-4">
        <div className="w-28 shrink-0">
          <label className="group relative block aspect-[3/4] cursor-pointer overflow-hidden rounded-t-full rounded-b-xl border border-dashed border-border bg-secondary/40">
            {d.image ? (
              <ProductImage src={d.image} alt="" fill sizes="112px" className="object-cover" />
            ) : (
              <span className="flex h-full flex-col items-center justify-center gap-1 text-muted-foreground">
                {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
                <span className="text-[11px]">{uploading ? "Uploading" : "Photo"}</span>
              </span>
            )}
            {d.image && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-[11px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                Replace
              </span>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.currentTarget.value = "";
                if (!file) return;
                setUploading(true);
                try {
                  const { url } = await uploadImage(file);
                  setD((x) => ({ ...x, image: url }));
                } catch (err) {
                  toast.error((err as Error).message);
                } finally {
                  setUploading(false);
                }
              }}
            />
          </label>
          {d.image && (
            <button type="button" onClick={() => setD((x) => ({ ...x, image: "" }))} className="mt-1 w-full text-center text-[11px] text-muted-foreground hover:text-destructive">
              Remove photo
            </button>
          )}
        </div>
        <div className="flex-1 space-y-3">
          <FieldLabel label="Name *">
            <input
              className={inputCls}
              value={d.name}
              onChange={(e) => setD((x) => ({ ...x, name: e.target.value, slug: slugTouched ? x.slug : slugify(e.target.value) }))}
            />
          </FieldLabel>
          <FieldLabel label="URL slug">
            <input
              className={inputCls}
              value={d.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setD((x) => ({ ...x, slug: slugify(e.target.value) }));
              }}
            />
          </FieldLabel>
          {kind === "collection" && (
            <FieldLabel label="Season" hint="e.g. SS25, AW25, All season">
              <input className={inputCls} value={d.season} onChange={(e) => setD((x) => ({ ...x, season: e.target.value }))} />
            </FieldLabel>
          )}
        </div>
      </div>
      <FieldLabel label="Description">
        <textarea className={cn(inputCls, "h-20 resize-y py-2")} value={d.description} onChange={(e) => setD((x) => ({ ...x, description: e.target.value }))} />
      </FieldLabel>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onDone} className="h-10 rounded-lg border border-border px-4 text-sm font-medium hover:bg-secondary">
          Cancel
        </button>
        <button
          type="submit"
          disabled={save.isPending || uploading}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-70"
        >
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save
        </button>
      </div>
    </form>
  );
}

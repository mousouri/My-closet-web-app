import Link from "next/link";
import { db } from "@/lib/db";
import { images } from "@/lib/images";
import { ProductImage } from "@/components/product-image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  const collections = await db.collection.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { products: true } },
      products: { take: 3, include: { product: { select: { id: true, name: true, image: true } } } },
    },
  });

  const [featured, ...rest] = collections;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 lg:px-8">
      {/* Heading */}
      <header className="mx-auto mb-12 max-w-2xl text-center">
        <p className="text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">The edits</p>
        <h1 className="mt-3 font-serif text-5xl leading-none sm:text-6xl">Collections</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Small, considered drops. Each collection is a mood, a moment, a way of dressing —
          designed to layer into the rest of your closet.
        </p>
        {collections.length > 0 && (
          <nav aria-label="Jump to collection" className="mt-6 flex flex-wrap justify-center gap-2">
            {collections.map((c) => (
              <Link
                key={c.id}
                href={`/collections/${c.slug}`}
                className="rounded-full border border-border bg-background px-4 py-1.5 text-xs font-medium transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                {c.name}
              </Link>
            ))}
          </nav>
        )}
      </header>

      {collections.length === 0 && (
        <p className="py-20 text-center text-muted-foreground">New collections are on their way.</p>
      )}

      {/* Featured collection: split editorial card */}
      {featured && (
        <Link
          href={`/collections/${featured.slug}`}
          className="group grid overflow-hidden rounded-[2rem] bg-card ring-1 ring-border/60 transition-shadow duration-500 hover:shadow-[0_40px_70px_-40px_rgba(107,27,60,0.5)] md:grid-cols-[1.15fr_1fr]"
        >
          <div className="relative aspect-[4/3] overflow-hidden bg-muted md:aspect-auto md:min-h-[460px]">
            <ProductImage
              src={featured.image ?? images.lookbook[0]}
              alt={featured.name}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 55vw"
              className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
            />
            <span className="absolute left-5 top-5 rounded-full bg-background/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-primary backdrop-blur">
              Latest drop
            </span>
          </div>
          <div className="flex flex-col justify-center gap-5 p-7 sm:p-10 lg:p-14">
            {featured.season && (
              <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-muted-foreground">{featured.season}</p>
            )}
            <h2 className="font-serif text-4xl leading-tight transition-colors group-hover:text-primary sm:text-5xl">
              {featured.name}
            </h2>
            {featured.description && (
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">{featured.description}</p>
            )}
            {featured.products.length > 0 && (
              <div className="flex items-center gap-3">
                <div className="flex -space-x-3">
                  {featured.products.map(({ product }) => (
                    <div
                      key={product.id}
                      className="relative h-12 w-12 overflow-hidden rounded-full bg-muted ring-2 ring-card"
                    >
                      <ProductImage src={product.image} alt={product.name} fill sizes="48px" className="object-cover" />
                    </div>
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">{featured._count.products} pieces inside</span>
              </div>
            )}
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-all group-hover:gap-3 group-hover:bg-primary/90">
              Explore the collection <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>
      )}

      {/* Remaining collections */}
      {rest.length > 0 && (
        <div
          className={cn(
            "mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2",
            rest.length % 3 === 0 && "lg:grid-cols-3"
          )}
        >
          {rest.map((c) => (
            <Link key={c.id} href={`/collections/${c.slug}`} className="group flex flex-col">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-muted ring-1 ring-border/60 transition-shadow duration-500 group-hover:shadow-[0_30px_60px_-34px_rgba(107,27,60,0.55)]">
                <ProductImage
                  src={c.image ?? images.lookbook[1]}
                  alt={c.name}
                  fill
                  sizes="(max-width: 640px) 100vw, 50vw"
                  className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                />
                <span className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-background/85 text-foreground backdrop-blur transition-all duration-500 group-hover:rotate-45 group-hover:bg-primary group-hover:text-primary-foreground">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
                <span className="absolute bottom-4 left-4 rounded-full bg-background/85 px-3 py-1 text-[11px] font-medium backdrop-blur">
                  {c._count.products} pieces
                </span>
              </div>
              <div className="px-1 pt-4">
                {c.season && (
                  <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-muted-foreground">{c.season}</p>
                )}
                <h3 className="mt-1 font-serif text-3xl transition-colors group-hover:text-primary">{c.name}</h3>
                {c.description && (
                  <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* CTA strip */}
      <div className="mt-20 overflow-hidden rounded-[2rem] bg-primary text-primary-foreground">
        <div className="grid items-center md:grid-cols-2">
          <div className="p-8 sm:p-12">
            <p className="text-xs font-medium uppercase tracking-[0.3em] opacity-70">The full closet</p>
            <h2 className="mt-3 font-serif text-4xl">Browse every piece</h2>
            <p className="mt-3 max-w-sm text-sm opacity-80">
              All slips, dresses, evening wear and basics — in one place.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary-foreground px-6 py-3 text-sm font-medium text-primary transition-all hover:gap-3"
            >
              Shop all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="relative aspect-[16/10] md:aspect-auto md:h-full md:min-h-[320px]">
            <ProductImage src={images.lookbook[2]} alt="Lookbook" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
          </div>
        </div>
      </div>
    </div>
  );
}

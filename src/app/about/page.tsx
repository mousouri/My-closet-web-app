import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DressMark } from "@/components/brand-logo";
import { ProductImage } from "@/components/product-image";
import { ScrollReveal } from "@/components/scroll-reveal";
import { images } from "@/lib/images";
import { Sparkles, Leaf, Heart, Gem, ArrowRight, PenTool, Scissors, Shirt } from "lucide-react";

export const dynamic = "force-dynamic";

const STATS = [
  { value: "12", label: "pieces per drop" },
  { value: "2", label: "family-owned ateliers" },
  { value: "30", label: "day free returns" },
  { value: "∞", label: "free repairs, for life" },
];

const VALUES = [
  { icon: Gem, title: "Considered design", body: "Small drops, designed to layer. We make twelve pieces a season — not a hundred." },
  { icon: Leaf, title: "Natural fibres", body: "Silk, cashmere, organic cotton, recycled weaves. Nothing plastic disguised as luxury." },
  { icon: Heart, title: "Honest make", body: "Family-owned ateliers in Portugal and Italy. Fair wages, small runs, real craft." },
  { icon: Sparkles, title: "Built to keep", body: "Every piece is designed to outlast the season. Repair, rewear, pass it on." },
];

const PROCESS = [
  { icon: PenTool, step: "01", title: "Designed slowly", body: "Each piece starts as a single sketch and is refined over months — cut, drape and weight until it falls just so." },
  { icon: Scissors, step: "02", title: "Made in small runs", body: "Our ateliers in Portugal and Italy cut and sew in small batches, so nothing is made to be thrown away." },
  { icon: Shirt, step: "03", title: "Worn for years", body: "Pieces arrive ready to be lived in — and when they need care, we repair them for free." },
];

export default function AboutPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-secondary/40">
        <div aria-hidden className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-primary/15 blur-[110px]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <ScrollReveal>
            <DressMark className="h-12 w-12 text-primary" />
            <p className="mt-6 text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">Our story</p>
            <h1 className="mt-3 font-serif text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
              We make clothes
              <br />
              <span className="italic text-primary">you keep.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">
              Natural fibres, honest construction and small, considered drops — a quietly growing
              wardrobe designed to be lived in.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full px-7">
                <Link href="/shop">
                  Shop the edit <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-7">
                <a href="#story">Read our story</a>
              </Button>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.15} className="relative mx-auto w-full max-w-md">
            <div aria-hidden className="absolute inset-0 translate-x-4 translate-y-4 rounded-t-[999px] rounded-b-[2.5rem] border border-primary/30" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-[2.5rem] bg-muted shadow-[0_40px_80px_-40px_rgba(107,27,60,0.55)]">
              <ProductImage src={images.lifestyle[0]} alt="The YOUR CLOSET atelier" fill priority sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
              <div className="pointer-events-none absolute inset-3 rounded-t-[999px] rounded-b-[2rem] border border-white/40" />
            </div>
            <div className="absolute -left-6 bottom-10 rounded-2xl border border-white/40 bg-background/80 px-5 py-4 shadow-xl backdrop-blur-xl">
              <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Since</p>
              <p className="font-serif text-3xl text-primary">2024</p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-border/60">
        <div className="mx-auto grid max-w-7xl grid-cols-2 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {STATS.map((s, i) => (
            <ScrollReveal
              key={s.label}
              delay={i * 0.08}
              className="border-border/60 px-2 py-8 text-center [&:nth-child(odd)]:border-r max-lg:[&:nth-child(-n+2)]:border-b lg:border-r lg:last:border-r-0"
            >
              <p className="font-serif text-4xl text-primary sm:text-5xl">{s.value}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.2em] text-muted-foreground">{s.label}</p>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Story */}
      <section id="story" className="mx-auto grid max-w-7xl scroll-mt-28 gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:px-8">
        <ScrollReveal className="lg:sticky lg:top-32 lg:self-start">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">How it began</p>
          <h2 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">
            It started with a single slip dress.
          </h2>
          <div className="relative mt-8 hidden aspect-[4/3] overflow-hidden rounded-[2rem] bg-muted lg:block">
            <ProductImage src={images.editorial[0]} alt="A bias-cut silk slip" fill sizes="40vw" className="object-cover" />
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.1} className="space-y-6 text-base leading-relaxed text-foreground/80 sm:text-lg">
          <p className="first-letter:float-left first-letter:mr-3 first-letter:font-serif first-letter:text-7xl first-letter:leading-[0.8] first-letter:text-primary">
            Our founder had spent a decade in fashion — chasing trends, attending the shows, watching
            clothes designed to be worn once and forgotten. She wanted the opposite: a small, considered
            wardrobe of pieces designed to be lived in. So she made one. A bias-cut silk slip in plum,
            cut to move, weighted to fall just so.
          </p>
          <p>
            She wore it to dinner, to galleries, to a wedding, to the office. Then she made a few more.
          </p>
          <blockquote className="my-10 rounded-[2rem] bg-secondary/50 px-8 py-8 font-serif text-2xl leading-snug text-foreground sm:text-3xl">
            &ldquo;The best clothes are the ones you reach for without thinking.&rdquo;
            <footer className="mt-4 font-sans text-xs uppercase tracking-[0.25em] text-muted-foreground">
              — Our founder
            </footer>
          </blockquote>
          <p>
            Today, YOUR CLOSET is a small, independent house designing in twelve-piece drops. We work in
            silk, cashmere, organic cotton and recycled fibres. We manufacture in small runs at
            family-owned ateliers in Portugal and Italy. And we design everything to outlast the season
            it was made in.
          </p>
          <p>
            That&apos;s what effortlessly elegant means to us. Not loud, not complicated, not chasing the
            next thing. Just quietly, perfectly right.
          </p>
        </ScrollReveal>
      </section>

      {/* Values */}
      <section className="bg-secondary/40">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <ScrollReveal className="mb-12 text-center">
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">What we stand for</p>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl">Our promises</h2>
          </ScrollReveal>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v, i) => (
              <ScrollReveal key={v.title} delay={i * 0.08} className="h-full">
                <div className="group h-full rounded-[2rem] bg-card p-7 ring-1 ring-border/60 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_30px_50px_-30px_rgba(107,27,60,0.5)]">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                    <v.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-6 font-serif text-2xl">{v.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{v.body}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <ScrollReveal className="mb-12 max-w-xl">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">From sketch to closet</p>
          <h2 className="mt-3 font-serif text-4xl sm:text-5xl">How a piece is made</h2>
        </ScrollReveal>
        <div className="grid gap-10 md:grid-cols-3 md:gap-6">
          {PROCESS.map((p, i) => (
            <ScrollReveal key={p.step} delay={i * 0.1} className="relative">
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-full border border-primary/30 text-primary">
                  <p.icon className="h-5 w-5" />
                </span>
                <span className="font-serif text-5xl text-primary/20">{p.step}</span>
                {i < PROCESS.length - 1 && (
                  <span aria-hidden className="ml-2 hidden h-px flex-1 bg-gradient-to-r from-primary/30 to-transparent md:block" />
                )}
              </div>
              <h3 className="mt-6 font-serif text-2xl">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Image strip: staggered arches */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-3 items-end gap-3 sm:gap-6">
          {[
            { src: images.lookbook[0], alt: "Floral wrap dress", className: "aspect-[3/4]" },
            { src: images.lookbook[2], alt: "Blush ruffle dress", className: "aspect-[3/5]" },
            { src: images.lookbook[1], alt: "The atelier rail", className: "aspect-[3/4]" },
          ].map((img, i) => (
            <ScrollReveal key={i} delay={i * 0.1}>
              <div className={`group relative overflow-hidden rounded-t-[999px] rounded-b-[1.5rem] bg-muted sm:rounded-b-[2rem] ${img.className}`}>
                <ProductImage
                  src={img.src}
                  alt={img.alt}
                  fill
                  sizes="33vw"
                  className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                />
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="relative overflow-hidden rounded-[2.5rem] bg-primary px-6 py-16 text-center text-primary-foreground sm:px-12">
            <DressMark className="absolute -bottom-10 -right-6 h-56 w-56 opacity-10" />
            <DressMark className="absolute -left-8 -top-12 h-40 w-40 rotate-12 opacity-10" />
            <p className="text-xs font-medium uppercase tracking-[0.3em] opacity-70">The current edit is live</p>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl">Come and see</h2>
            <p className="mx-auto mt-3 max-w-md text-sm opacity-80">
              Twelve pieces, made to be lived in. Questions? We&apos;re always happy to help.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/shop"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-primary-foreground px-7 text-sm font-medium text-primary transition-all hover:gap-3"
              >
                Shop the edit <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-12 items-center rounded-full border border-primary-foreground/40 px-7 text-sm font-medium transition-colors hover:bg-primary-foreground/10"
              >
                Contact us
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </>
  );
}

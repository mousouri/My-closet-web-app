"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/lib/cart-store";
import { useWishlist } from "@/lib/wishlist-store";
import { formatPrice } from "@/lib/format";
import { Heart, Star, Eye, ShoppingBag, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useQuickView } from "@/components/quick-view-provider";
import { flyToBag } from "@/components/bag-flight";
import { ProductImage } from "@/components/product-image";

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAt?: number | null;
  image: string;
  images?: string[];
  sizes?: string[];
  rating?: number;
  reviewCount?: number;
  newArrival?: boolean;
  stock?: number;
};

export function ProductCard({ product, index = 0 }: { product: ProductCardData; index?: number }) {
  const add = useCart((s) => s.add);
  const setCartOpen = useCart((s) => s.setOpen);
  const wishlist = useWishlist();
  const quickView = useQuickView();
  const liked = wishlist.items.some((i) => i.id === product.id);
  const [justAdded, setJustAdded] = React.useState(false);
  const imageRef = React.useRef<HTMLDivElement>(null);
  // Main photo shows the garment; hover reveals the on-model photo, if the
  // product has one (the first gallery image that isn't the main photo).
  const secondImage = product.images?.find((src) => src && src !== product.image) ?? product.image;

  const onQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const size = (product.sizes?.[1] ?? product.sizes?.[0] ?? undefined) as string | undefined;
    const animated = imageRef.current ? flyToBag({ image: product.image, from: imageRef.current }) : false;
    add(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        image: product.image,
        price: product.price,
        size,
      },
      1,
      // Let the flight play out instead of covering it with the cart sheet.
      { open: !animated }
    );
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
    toast.success(`${product.name} added to your bag`, {
      action: { label: "View bag", onClick: () => setCartOpen(true) },
    });
  };

  const onToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    wishlist.toggle({
      id: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      price: product.price,
    });
    toast(liked ? "Removed from your closet" : "Saved to your closet");
  };

  const lowStock = typeof product.stock === "number" && product.stock > 0 && product.stock <= 5;
  const soldOut = typeof product.stock === "number" && product.stock === 0;
  const discount =
    product.compareAt && product.compareAt > product.price
      ? Math.round((1 - product.price / product.compareAt) * 100)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{
        duration: 0.6,
        delay: index * 0.1,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="h-full"
    >
      <Link
        href={`/product/${product.slug}`}
        className="group flex h-full flex-col rounded-[1.5rem] bg-card p-1.5 sm:rounded-[1.75rem] sm:p-2 shadow-[0_2px_10px_-4px_rgba(107,27,60,0.12)] ring-1 ring-border/60 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:shadow-[0_28px_50px_-24px_rgba(107,27,60,0.45)] hover:ring-primary/25"
      >
        <div ref={imageRef} className="relative aspect-[3/4] overflow-hidden rounded-[1.15rem] bg-muted sm:rounded-[1.35rem]">
          <ProductImage
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className={cn(
              "object-cover transition-all duration-700 ease-out group-hover:scale-[1.06]",
              secondImage !== product.image && "group-hover:opacity-0"
            )}
          />
          {secondImage !== product.image && (
            <ProductImage
              src={secondImage}
              alt=""
              aria-hidden
              fill
              sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
              className="object-cover opacity-0 transition-all duration-700 ease-out group-hover:scale-[1.06] group-hover:opacity-100"
            />
          )}

          {/* soft fade so the hover controls stay readable */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100 [@media(hover:none)]:opacity-100" />

          {/* badges */}
          <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
            {product.newArrival && (
              <Badge className="rounded-full bg-primary px-2.5 text-[10px] uppercase tracking-wider text-primary-foreground shadow-sm hover:bg-primary">
                New
              </Badge>
            )}
            {discount > 0 && (
              <Badge variant="secondary" className="rounded-full bg-background/85 px-2.5 text-[10px] uppercase tracking-wider text-primary backdrop-blur">
                −{discount}%
              </Badge>
            )}
            {lowStock && !soldOut && (
              <Badge variant="outline" className="rounded-full border-transparent bg-background/85 px-2.5 text-[10px] text-primary backdrop-blur">
                Only {product.stock} left
              </Badge>
            )}
            {soldOut && (
              <Badge variant="secondary" className="rounded-full bg-foreground px-2.5 text-[10px] uppercase tracking-wider text-background">
                Sold out
              </Badge>
            )}
          </div>

          {/* wishlist */}
          <motion.button
            onClick={onToggleWishlist}
            aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
            className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-background/80 shadow-sm backdrop-blur transition-colors hover:bg-background"
            whileTap={{ scale: 0.85 }}
          >
            <motion.div
              animate={liked ? { scale: [1, 1.3, 1] } : {}}
              transition={{ duration: 0.3 }}
            >
              <Heart className={cn("h-4 w-4", liked && "fill-primary text-primary")} />
            </motion.div>
          </motion.button>

          {!soldOut && (
            <>
              {/* quick view */}
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); quickView.open(product); }}
                aria-label="Quick view"
                className="absolute bottom-3 left-3 flex h-10 w-10 translate-y-3 items-center justify-center rounded-full bg-background/85 opacity-0 shadow-md backdrop-blur-md transition-all delay-75 duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-background focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 [@media(hover:none)]:hidden"
              >
                <Eye className="h-4 w-4" />
              </button>

              {/* add to bag: a bag that pops up and wiggles on hover, always visible on touch */}
              <button
                onClick={onQuickAdd}
                aria-label={`Add ${product.name} to bag`}
                className={cn(
                  "absolute bottom-3 right-3 flex h-10 items-center gap-0 overflow-hidden rounded-full px-3 shadow-lg backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-90",
                  "translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-hover:gap-2 focus-visible:translate-y-0 focus-visible:opacity-100",
                  "[@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100",
                  justAdded
                    ? "bg-primary text-primary-foreground"
                    : "bg-background/90 text-foreground hover:bg-primary hover:text-primary-foreground"
                )}
              >
                {justAdded ? (
                  <Check className="h-4 w-4 shrink-0" />
                ) : (
                  <ShoppingBag className="bag-wiggle h-4 w-4 shrink-0" />
                )}
                <span className="max-w-0 whitespace-nowrap text-xs font-medium opacity-0 transition-all duration-500 group-hover:max-w-[5.5rem] group-hover:opacity-100">
                  {justAdded ? "Added" : "Add to bag"}
                </span>
              </button>
            </>
          )}
        </div>

        <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-2.5 sm:px-2 sm:pb-2 sm:pt-3">
          <h3 className="line-clamp-2 font-serif text-[15px] leading-snug transition-colors group-hover:text-primary sm:text-[17px]">
            {product.name}
          </h3>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pt-1">
            <span className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="text-sm font-semibold text-primary">{formatPrice(product.price)}</span>
              {product.compareAt ? (
                <span className="text-[11px] text-muted-foreground line-through sm:text-xs">{formatPrice(product.compareAt)}</span>
              ) : null}
            </span>
            {product.rating ? (
              <span className="flex items-center gap-0.5 text-[11px] text-muted-foreground sm:text-xs">
                <Star className="h-3 w-3 fill-primary text-primary" aria-hidden="true" />
                <span aria-label={`Rating ${product.rating.toFixed(1)} out of 5`}>{product.rating.toFixed(1)}</span>
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

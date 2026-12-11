"use client";

import * as React from "react";
import Image, { type ImageProps } from "next/image";
import { DressMark } from "@/components/brand-logo";
import { cn } from "@/lib/utils";

/**
 * next/image with a branded fallback: if the source fails to load (e.g. a
 * dead CDN link) we show the dress mark on a blush tile instead of alt text.
 */
export function ProductImage({ className, alt, ...props }: ImageProps) {
  const [failed, setFailed] = React.useState(false);
  const src = typeof props.src === "string" ? props.src : undefined;

  // Reset when the source changes.
  const [lastSrc, setLastSrc] = React.useState(src);
  if (src !== lastSrc) {
    setLastSrc(src);
    setFailed(false);
  }

  if (failed || !props.src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-gradient-to-br from-secondary to-muted text-primary/35",
          className
        )}
      >
        <DressMark className="h-1/3 max-h-16 w-1/3 max-w-16" />
      </div>
    );
  }

  return <Image {...props} alt={alt} className={className} onError={() => setFailed(true)} />;
}

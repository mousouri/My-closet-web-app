import Link from "next/link";
import { cn } from "@/lib/utils";

// Stylised slip-dress silhouette (matches the brand mark from the brief)
export function DressMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 96"
      className={cn("h-10 w-10", className)}
      fill="currentColor"
      aria-hidden="true"
    >
      {/* thin straps */}
      <rect x="24" y="2" width="2.4" height="20" rx="1.2" />
      <rect x="37.6" y="2" width="2.4" height="20" rx="1.2" />
      {/* bodice V */}
      <path d="M22 22 L31 36 L42 22 L46 26 C40 30 38 34 38 40 L26 40 C26 34 24 30 18 26 Z" />
      {/* flared skirt */}
      <path d="M26 40 L38 40 L48 86 C49 90 47 93 43 93 L21 93 C17 93 15 90 16 86 Z" />
    </svg>
  );
}

export function BrandLogo({
  className,
  withText = true,
  href = "/",
  compact = false,
}: {
  className?: string;
  withText?: boolean;
  href?: string;
  /** Smaller on phones; the tagline hides on very narrow screens. */
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex min-w-0 items-center gap-2 text-primary transition-opacity hover:opacity-80 sm:gap-2.5",
        className
      )}
      aria-label="YOUR CLOSET — home"
    >
      <DressMark
        className={cn(
          "shrink-0 transition-transform group-hover:-translate-y-0.5",
          compact ? "h-7 w-7 sm:h-9 sm:w-9" : "h-9 w-9"
        )}
      />
      {withText && (
        <span className="flex min-w-0 flex-col leading-none">
          <span
            className={cn(
              "whitespace-nowrap font-script font-semibold tracking-tight",
              compact ? "text-xl sm:text-2xl" : "text-2xl"
            )}
          >
            your closet
          </span>
          <span
            className={cn(
              "whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.32em] text-muted-foreground",
              compact && "hidden text-[8px] tracking-[0.25em] min-[360px]:block sm:text-[9px] sm:tracking-[0.32em]"
            )}
          >
            effortlessly elegant
          </span>
        </span>
      )}
    </Link>
  );
}

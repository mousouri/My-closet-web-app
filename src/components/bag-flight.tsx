"use client";

import * as React from "react";
import { create } from "zustand";
import { useAnimate } from "framer-motion";
import { DressMark } from "@/components/brand-logo";

/**
 * "Add to bag" flight: the product image arcs into a branded YOUR CLOSET
 * shopping bag, the bag bounces, then shrinks into the header cart icon.
 *
 * Trigger from anywhere with `flyToBag({ image, from })`. The header cart
 * button is located via `[data-cart-target]` and receives a `yc:cart-bump`
 * event when the bag arrives.
 */

type Flight = { id: number; image: string; from: DOMRect };

type FlightState = {
  flights: Flight[];
  push: (f: Omit<Flight, "id">) => void;
  done: (id: number) => void;
};

let nextId = 0;

const useFlights = create<FlightState>((set) => ({
  flights: [],
  push: (f) => set((s) => ({ flights: [...s.flights, { ...f, id: nextId++ }] })),
  done: (id) => set((s) => ({ flights: s.flights.filter((f) => f.id !== id) })),
}));

export const CART_BUMP_EVENT = "yc:cart-bump";

/** Returns false when motion is reduced, so callers can fall back. */
export function flyToBag({ image, from }: { image: string; from: Element }) {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.dispatchEvent(new Event(CART_BUMP_EVENT));
    return false;
  }
  useFlights.getState().push({ image, from: from.getBoundingClientRect() });
  return true;
}

export function BagFlightLayer() {
  const flights = useFlights((s) => s.flights);
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100]">
      {flights.map((f) => (
        <FlightRun key={f.id} flight={f} />
      ))}
    </div>
  );
}

const BAG_W = 124;
const BAG_H = 144;
const EASE = [0.22, 1, 0.36, 1] as const;
const SPARKS = 5;

function FlightRun({ flight }: { flight: Flight }) {
  const [scope, animate] = useAnimate();

  // Geometry is fixed at launch time.
  const geo = React.useMemo(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const bagLeft = vw / 2 - BAG_W / 2;
    const bagTop = vh - BAG_H - Math.max(32, vh * 0.1);

    // Ghost image: keep the card's proportions but cap its size.
    const scale = Math.min(1, 220 / flight.from.width);
    const w = flight.from.width * scale;
    const h = flight.from.height * scale;
    const startX = flight.from.left + flight.from.width / 2;
    const startY = flight.from.top + flight.from.height / 2;
    const mouthX = vw / 2;
    const mouthY = bagTop + 52;

    const target = document.querySelector("[data-cart-target]")?.getBoundingClientRect();
    const cartX = target ? target.left + target.width / 2 : vw - 40;
    const cartY = target ? target.top + target.height / 2 : 32;

    return {
      bagLeft,
      bagTop,
      ghost: { w, h, left: startX - w / 2, top: startY - h / 2 },
      dx: mouthX - startX,
      dy: mouthY - startY,
      toCartX: cartX - vw / 2,
      toCartY: cartY - (bagTop + BAG_H / 2),
    };
  }, [flight]);

  React.useEffect(() => {
    let cancelled = false;
    const run = async () => {
      // 1. Bag pops up while the product lifts off the card.
      animate("[data-bag]", { y: [80, 0], scale: [0.4, 1], opacity: [0, 1] }, { duration: 0.45, ease: EASE });

      // 2. Product arcs into the bag mouth, shrinking as it goes.
      const arcPeak = Math.min(0, geo.dy) - 90;
      await animate(
        "[data-ghost]",
        {
          x: [0, geo.dx * 0.45, geo.dx],
          y: [0, arcPeak, geo.dy],
          scale: [1, 0.55, 0.16],
          rotate: [0, -10, 8],
          borderRadius: ["24px", "40px", "60px"],
        },
        { duration: 0.85, ease: "easeInOut", times: [0, 0.45, 1], delay: 0.1 },
      );
      if (cancelled) return;
      animate("[data-ghost]", { opacity: 0 }, { duration: 0.12 });

      // 3. Bag catches it: squash, sparkles and a +1.
      animate("[data-bag]", { scaleY: [1, 0.86, 1.06, 1], scaleX: [1, 1.1, 0.96, 1] }, { duration: 0.45, ease: "easeOut" });
      for (let i = 0; i < SPARKS; i++) {
        animate(
          `[data-spark="${i}"]`,
          { opacity: [0, 1, 0], scale: [0.2, 1, 0.6], x: [0, (i - 2) * 26], y: [0, -40 - (i % 2) * 22] },
          { duration: 0.6, ease: "easeOut" },
        );
      }
      await animate("[data-plus]", { opacity: [0, 1, 0], y: [0, -46] }, { duration: 0.7, ease: "easeOut" });
      if (cancelled) return;

      // 4. Bag shrinks into the header cart icon.
      await animate(
        "[data-bag]",
        { x: geo.toCartX, y: geo.toCartY, scale: 0.14, opacity: [1, 1, 0] },
        { duration: 0.6, ease: [0.55, 0, 0.3, 1] },
      );
      if (cancelled) return;
      window.dispatchEvent(new Event(CART_BUMP_EVENT));
      useFlights.getState().done(flight.id);
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [animate, geo, flight.id]);

  const bagStyle: React.CSSProperties = {
    left: geo.bagLeft,
    top: geo.bagTop,
    width: BAG_W,
    height: BAG_H,
    opacity: 0,
  };

  return (
    <div ref={scope}>
      {/* Bag back: handles + dark opening (behind the product) */}
      <div data-bag className="fixed origin-bottom" style={bagStyle}>
        <svg viewBox="0 0 124 144" className="h-full w-full overflow-visible">
          <path d="M40 46 C40 14 84 14 84 46" fill="none" stroke="var(--primary)" strokeWidth="6" strokeLinecap="round" />
          <path d="M40 46 C40 14 84 14 84 46" fill="none" stroke="white" strokeOpacity="0.25" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 42 H108 L104 56 H20 Z" fill="var(--primary)" />
          <path d="M16 42 H108 L104 56 H20 Z" fill="black" fillOpacity="0.35" />
        </svg>
      </div>

      {/* Flying product */}
      <div
        data-ghost
        className="fixed overflow-hidden shadow-2xl ring-2 ring-white/70"
        style={{
          left: geo.ghost.left,
          top: geo.ghost.top,
          width: geo.ghost.w,
          height: geo.ghost.h,
          borderRadius: 24,
          backgroundImage: `url(${flight.image})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      {/* Bag front: branded panel (in front of the product) */}
      <div data-bag className="fixed origin-bottom" style={bagStyle}>
        <svg viewBox="0 0 124 144" className="h-full w-full overflow-visible drop-shadow-[0_18px_28px_rgba(107,27,60,0.35)]">
          <defs>
            <linearGradient id="yc-bag-shine" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="white" stopOpacity="0.22" />
              <stop offset="0.5" stopColor="white" stopOpacity="0" />
              <stop offset="1" stopColor="black" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          <path d="M12 52 H112 L120 132 C120.6 138 116 142 110 142 H14 C8 142 3.4 138 4 132 Z" fill="var(--primary)" />
          <path d="M12 52 H112 L120 132 C120.6 138 116 142 110 142 H14 C8 142 3.4 138 4 132 Z" fill="url(#yc-bag-shine)" />
          <path d="M12 52 H112 L113 60 H11 Z" fill="black" fillOpacity="0.18" />
        </svg>
        <div className="absolute inset-x-0 top-[44%] flex flex-col items-center text-primary-foreground">
          <DressMark className="h-8 w-8" />
          <span className="mt-0.5 font-script text-base leading-none">your closet</span>
        </div>
      </div>

      {/* Sparkles + "+1" around the bag mouth */}
      {Array.from({ length: SPARKS }).map((_, i) => (
        <span
          key={i}
          data-spark={i}
          className="fixed h-2 w-2 rounded-full bg-primary"
          style={{ left: geo.bagLeft + BAG_W / 2 - 4, top: geo.bagTop + 40, opacity: 0 }}
        />
      ))}
      <span
        data-plus
        className="fixed rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold text-primary shadow-md"
        style={{ left: geo.bagLeft + BAG_W - 14, top: geo.bagTop + 30, opacity: 0 }}
      >
        +1
      </span>
    </div>
  );
}

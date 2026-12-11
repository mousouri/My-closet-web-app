import type { CSSProperties } from "react";

/**
 * Order-confirmed tick: the circle pops in, the check draws itself, a ring
 * ripples out and sparkles burst, twinkle briefly and fade away.
 *
 * Pure CSS animation (see `.sc-*` in globals.css) so it starts on first paint,
 * without waiting for JavaScript, on every device. Reduced-motion users see the
 * finished tick, still.
 */

// Sparkles around the circle: angle (deg), distance (px), size (px), delay (s), gold?
const SPARKLES = [
  { a: -90, d: 62, s: 14, t: 0.55 },
  { a: -35, d: 70, s: 10, t: 0.65, gold: true },
  { a: 15, d: 64, s: 16, t: 0.6 },
  { a: 60, d: 72, s: 9, t: 0.72 },
  { a: 120, d: 66, s: 13, t: 0.58, gold: true },
  { a: 165, d: 72, s: 10, t: 0.7 },
  { a: 210, d: 62, s: 15, t: 0.62 },
  { a: 250, d: 74, s: 8, t: 0.75, gold: true },
];

// Confetti dots that fly out once
const DOTS = Array.from({ length: 10 }, (_, i) => ({ a: i * 36 + 18, d: 54 + (i % 3) * 10, t: 0.5 + (i % 4) * 0.04, gold: i % 2 === 0 }));

const polar = (deg: number, dist: number) => {
  const r = (deg * Math.PI) / 180;
  return { x: Math.round(Math.cos(r) * dist), y: Math.round(Math.sin(r) * dist) };
};

type Vars = CSSProperties & Record<`--${string}`, string>;

export function SuccessCheck() {
  return (
    <div className="sc-root relative mx-auto h-40 w-40" role="img" aria-label="Order confirmed">
      <span className="sc-glow absolute inset-6 rounded-full bg-primary/20 blur-2xl" />

      <span className="sc-ring absolute inset-[34px] rounded-full border-2 border-primary/40" />
      <span className="sc-ring sc-ring-2 absolute inset-[34px] rounded-full border-2 border-primary/30" />

      {DOTS.map((dot, i) => {
        const { x, y } = polar(dot.a, dot.d);
        return (
          <span
            key={`d${i}`}
            className={`sc-dot absolute left-1/2 top-1/2 -ml-[3px] -mt-[3px] h-1.5 w-1.5 rounded-full ${dot.gold ? "bg-[#C9A66B]" : "bg-primary"}`}
            style={{ "--x": `${x}px`, "--y": `${y}px`, "--d": `${dot.t}s` } as Vars}
          />
        );
      })}

      {SPARKLES.map((sp, i) => {
        const { x, y } = polar(sp.a, sp.d);
        return (
          <span
            key={`s${i}`}
            className={`sc-spark absolute left-1/2 top-1/2 ${sp.gold ? "text-[#C9A66B]" : "text-primary"}`}
            style={
              {
                width: sp.s,
                height: sp.s,
                marginLeft: -sp.s / 2,
                marginTop: -sp.s / 2,
                "--x": `${x}px`,
                "--y": `${y}px`,
                "--d": `${sp.t}s`,
              } as Vars
            }
          >
            <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden="true">
              <path d="M12 0c.9 6.2 5.8 11.1 12 12-6.2.9-11.1 5.8-12 12-.9-6.2-5.8-11.1-12-12C6.2 11.1 11.1 6.2 12 0z" fill="currentColor" />
            </svg>
          </span>
        );
      })}

      <span className="sc-circle absolute inset-[34px] flex items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_18px_40px_-14px_rgba(107,27,60,0.7)]">
        <svg viewBox="0 0 52 52" className="sc-check h-12 w-12" aria-hidden="true">
          <path d="M14 27.5 L22.5 36 L39 18" fill="none" stroke="currentColor" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </div>
  );
}

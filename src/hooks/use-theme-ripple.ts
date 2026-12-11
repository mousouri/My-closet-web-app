"use client";

import { useCallback } from "react";
import { useTheme } from "next-themes";

const RIPPLE_DURATION = 600;

/**
 * Toggles light/dark mode with a circular ripple that expands from the
 * clicked element, using the View Transitions API. Falls back to an instant
 * switch when the API is unavailable or the user prefers reduced motion.
 */
export function useThemeRipple() {
  const { resolvedTheme, setTheme } = useTheme();

  const toggleTheme = useCallback(
    (event?: React.MouseEvent<HTMLElement>) => {
      const next = resolvedTheme === "dark" ? "light" : "dark";
      const root = document.documentElement;

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || reduceMotion) {
        setTheme(next);
        return;
      }

      // Ripple origin: centre of the clicked button, or the viewport centre.
      let x = window.innerWidth / 2;
      let y = window.innerHeight / 2;
      if (event?.currentTarget) {
        const rect = event.currentTarget.getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      }
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

      const transition = document.startViewTransition(() => {
        // Apply the class synchronously so the new snapshot captures it;
        // next-themes then persists the choice and syncs its state.
        root.classList.remove("light", "dark");
        root.classList.add(next);
        root.style.colorScheme = next;
        setTheme(next);
      });

      transition.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          {
            duration: RIPPLE_DURATION,
            easing: "cubic-bezier(0.4, 0, 0.2, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      });
    },
    [resolvedTheme, setTheme],
  );

  return { theme: resolvedTheme, toggleTheme };
}

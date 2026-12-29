"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Reveals its .step children one after another when they come into view. */
export function Steps({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const [armed, setArmed] = useState(false);

  // Hide only if still below the screen, so nothing already seen disappears.
  useEffect(() => {
    const box = ref.current?.getBoundingClientRect();
    if (box && box.top > window.innerHeight) setArmed(true);
  }, []);

  const state = !armed || reduced ? undefined : inView ? "shown" : "waiting";
  return (
    <div ref={ref} data-steps={state} className={className}>
      {children}
    </div>
  );
}

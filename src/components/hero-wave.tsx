"use client";

import { useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useRef } from "react";

const spring = { stiffness: 90, damping: 14, mass: 0.6 };

/** One thin line that swells and leans a little towards the pointer. Transform only. */
export function HeroWave({ d }: { d: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();
  const scaleY = useMotionValue(1);
  const x = useMotionValue(0);
  const smoothScale = useSpring(scaleY, spring);
  const smoothX = useSpring(x, spring);

  useEffect(() => {
    const line = ref.current;
    const area = line?.closest("section");
    if (!line || !area || reduced) return;
    // Written to the element directly: springs alone are far smaller than Motion's components.
    const draw = () => {
      if (svg.current) svg.current.style.transform = `translateX(${smoothX.get()}px) scaleY(${smoothScale.get()})`;
    };
    const stops = [smoothScale.on("change", draw), smoothX.on("change", draw)];
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = line.getBoundingClientRect();
      const distance = Math.abs(event.clientY - (box.top + box.height / 2)) / window.innerHeight;
      scaleY.set(1 + 0.9 * Math.max(0, 1 - distance * 2));
      x.set((event.clientX / window.innerWidth - 0.5) * 36);
    };
    const rest = () => {
      scaleY.set(1);
      x.set(0);
    };
    area.addEventListener("pointermove", move, { passive: true });
    area.addEventListener("pointerleave", rest);
    return () => {
      stops.forEach((stop) => stop());
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", rest);
    };
  }, [reduced, scaleY, smoothScale, smoothX, x]);

  return (
    <div ref={ref} aria-hidden="true" className="wave-in pointer-events-none flex h-full justify-end">
      <svg
        ref={svg}
        viewBox="0 0 2880 1200"
        preserveAspectRatio="none"
        className="-mr-[2%] block h-full w-[230%] max-w-none shrink-0 overflow-visible md:w-[104%]"
      >
        <path d={d} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

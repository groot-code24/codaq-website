import { edgePath } from "@/lib/wave";

/** The curved edge between two colours. Set the text colour to the colour of the lower area. */
export function WaveEdge({ className = "", phase = 0 }: { className?: string; phase?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 1000"
      preserveAspectRatio="none"
      className={`pointer-events-none block h-[clamp(2.5rem,7vw,6.5rem)] w-full ${className}`}
    >
      <path d={edgePath(1440, 1000, phase)} fill="currentColor" />
    </svg>
  );
}

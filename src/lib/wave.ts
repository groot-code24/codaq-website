import shiba from "@/data/shiba_wave.json";

/** Everything wave-shaped on the site comes from this file. */

// Whole numbers keep the page small. Callers use a grid fine enough for that not to show.
const round = Math.round;

/** A smooth line through points, using midpoints as curve ends. */
function smooth(points: readonly (readonly [number, number])[]): string {
  const [first] = points;
  if (!first) return "";
  let d = `M${round(first[0])} ${round(first[1])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]!;
    const [nx, ny] = points[i + 1]!;
    d += `Q${round(x)} ${round(y)} ${round((x + nx) / 2)} ${round((y + ny) / 2)}`;
  }
  const last = points[points.length - 1]!;
  return `${d}L${round(last[0])} ${round(last[1])}`;
}

/** Loudness of the Shiba recording in equal slices, 0 to 1, quiet parts lifted to be seen. */
export function loudness(slices: number): number[] {
  const { peaks } = shiba;
  const max = Math.max(...peaks);
  return Array.from({ length: slices }, (_, i) => {
    const from = Math.floor((i / slices) * peaks.length);
    const to = Math.max(from + 1, Math.floor(((i + 1) / slices) * peaks.length));
    return Math.max(...peaks.slice(from, to), 0) / max;
  }).map((v) => Math.min(1, Math.pow(v, 0.42)));
}

/** The hero line: the loudness of a real dog's recording, drawn as one thin line. */
export function recordingLine(width: number, height: number, slices = 300): string {
  const levels = loudness(slices);
  return smooth(
    levels.map((v, i) => [
      (i / (slices - 1)) * width,
      height / 2 + (i % 2 ? 1 : -1) * Math.max(0.02, v * (0.62 + 0.38 * Math.abs(Math.sin(i * 1.7)))) * height * 0.5,
    ]),
  );
}

/** The curved edge between two coloured areas. */
export function edgePath(width: number, height: number, phase = 0): string {
  const points = Array.from({ length: 49 }, (_, i) => {
    const t = i / 48;
    const y =
      0.5 + 0.36 * Math.sin(t * Math.PI * 2.3 + phase) + 0.1 * Math.sin(t * Math.PI * 5.2 + phase * 1.6 + 1);
    return [t * width, y * height] as const;
  });
  return `${smooth(points)}V${height}H0Z`;
}

/** How it works: a slow look, then a busy sound, then one settled line. */
export function threePartLine(length: number, height: number): string {
  const call = loudness(64);
  const points: [number, number][] = [];
  const n = 260;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let offset: number;
    if (t < 1 / 3) {
      const u = t * 3;
      offset = Math.sin(u * Math.PI * 4) * 0.32 * Math.sin(Math.PI * u);
    } else if (t < 2 / 3) {
      const u = (t - 1 / 3) * 3;
      const level = call[Math.min(63, Math.floor((0.3 + u * 0.7) * 64))] ?? 0;
      offset = (i % 2 ? 1 : -1) * level * 0.48 * Math.min(1, u * 6, (1 - u) * 8);
    } else {
      const u = (t - 2 / 3) * 3;
      offset = -Math.sin(u * Math.PI) * 0.3;
    }
    points.push([t * length, height / 2 + offset * height]);
  }
  return smooth(points);
}

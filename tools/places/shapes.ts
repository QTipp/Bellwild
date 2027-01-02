// Shapes the regions are laid out with.
import type { Floor } from '../../src/sim/level.ts';
/** A number that always goes with the same place in a list. */
const wob = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) - 0.5; };
/** A stream through the points given: it bends from one to the next, wanders a little, and is now wider, now narrower. Where it goes under a plank it keeps to its point. */
export function brook(width: number, seed: number, ...pts: [number, number][]): Floor[] {
  const line: [number, number][] = [], out: Floor[] = []; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)], n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 3)); for (let k = 0; k < n; k++) { const t = k / n, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3), w = k ? 1.1 : 0; line.push([f(0) + wob(seed, i * 9 + k) * w, f(1) + wob(seed + 50, i * 9 + k) * w]); } } line.push(pts.at(-1)!);
  for (let i = 0; i + 1 < line.length; i++) out.push({ p: [line[i][0], line[i][1], line[i + 1][0], line[i + 1][1], width * (1 + wob(seed + 90, i) * 0.5)].map(v => Math.round(v * 100) / 100) as [number, number, number, number, number] }); return out;
}
/** Rounded ends along a river or a shore, at `z` and about `r` across. */
export const bank = (t: string, z: number, r: number, ...xs: number[]): Floor[] => xs.map((x, i) => ({ c: [x, z + [0, 1.2, -0.7, 0.6, -1.1][i % 5], r + [0, 0.7, -0.6, 0.4][i % 4]], t }) as Floor);

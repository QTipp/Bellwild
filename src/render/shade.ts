// Ambient occlusion: how much open sky each spot of floor can see past the walls and scenery around it.
// It is worked out once, when a room opens, so it costs the phone one extra look-up per pixel and nothing else.
import { clamp } from '../core/util.ts';

/** Something that stands on the floor and keeps light off the ground beside it: a box, or a circle when r is given. */
export interface Blocker { x0: number; z0: number; x1: number; z1: number; /** radius, for round things */ r?: number; h: number; /** how wide it looks from beside it, in metres */ w: number; id?: string }
export interface Shade { d: Uint8Array; w: number; h: number; x: number; z: number; by: Blocker[] }
/** Spots per metre, and how dark a crease can get. */
export const SPOTS = 8, DEEP = 1.3, DARKEST = 0.33;

/** The share of sky hidden by an upright thing of height h and width w, seen from the floor d metres away: half of it right against a long wall, less as you step back. */
export const hidden = (d: number, h: number, w: number) => 0.5 * (1 - d / Math.hypot(d, h)) * (w > 50 ? 1 : 0.6366 * Math.atan(w / (2 * d + 1e-4)));
const away = (b: Blocker, x: number, z: number) => b.r !== undefined ? Math.max(0, Math.hypot(x - b.x0, z - b.z0) - b.r) : Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1));
const reach = (b: Blocker) => Math.min(5, b.h * 1.6 + 0.5);
const box = (r: number, x: number, z: number) => ({ x0: x - r, z0: z - r, x1: x + r, z1: z + r });

/** Works the shading out inside one rectangle of the map, from everything that can reach it. */
function fill(s: Shade, i0: number, j0: number, i1: number, j1: number) {
  const W = i1 - i0 + 1, H = j1 - j0 + 1; if (W <= 0 || H <= 0) return; const f = new Float32Array(W * H).fill(1);
  for (const b of s.by) { const R = reach(b), q = b.r !== undefined ? box(b.r, b.x0, b.z0) : b, a0 = Math.max(i0, Math.floor((q.x0 - R - s.x) * SPOTS)), a1 = Math.min(i1, Math.ceil((q.x1 + R - s.x) * SPOTS)), b0 = Math.max(j0, Math.floor((q.z0 - R - s.z) * SPOTS)), b1 = Math.min(j1, Math.ceil((q.z1 + R - s.z) * SPOTS));
    for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const d = away(b, s.x + (i + 0.5) / SPOTS, s.z + (j + 0.5) / SPOTS); if (d < R) f[(j - j0) * W + i - i0] *= 1 - DEEP * hidden(d, b.h, b.w) * clamp((R - d) / (R * 0.5)); } }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) s.d[(j + j0) * s.w + i + i0] = Math.round(255 * Math.max(DARKEST, f[j * W + i]));
}
export function shadeMap(by: Blocker[], x: number, z: number, w: number, h: number): Shade { const s: Shade = { d: new Uint8Array(Math.ceil(w * SPOTS) * Math.ceil(h * SPOTS)), w: Math.ceil(w * SPOTS), h: Math.ceil(h * SPOTS), x, z, by }; fill(s, 0, 0, s.w - 1, s.h - 1); return s; }
/** Takes something away, or leaves something lower in its place, and lets the light back in. */
export function clearShade(s: Shade, id: string, left?: Blocker) { const b = s.by.find(q => q.id === id); if (!b) return; s.by = s.by.filter(q => q !== b); if (left) s.by.push(left); const R = reach(b) + 0.3, q = b.r !== undefined ? box(b.r, b.x0, b.z0) : b; fill(s, Math.max(0, Math.floor((q.x0 - R - s.x) * SPOTS)), Math.max(0, Math.floor((q.z0 - R - s.z) * SPOTS)), Math.min(s.w - 1, Math.ceil((q.x1 + R - s.x) * SPOTS)), Math.min(s.h - 1, Math.ceil((q.z1 + R - s.z) * SPOTS))); }
/** 1 in the open, less in a corner. Smoothed between spots, for tinting people by where they stand. */
export function shadeAt(s: Shade, x: number, z: number): number { const u = clamp((x - s.x) * SPOTS - 0.5, 0, s.w - 1.001), v = clamp((z - s.z) * SPOTS - 0.5, 0, s.h - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * s.w + i; return ((s.d[k] * (1 - f) + s.d[k + 1] * f) * (1 - g) + (s.d[k + s.w] * (1 - f) + s.d[k + s.w + 1] * f) * g) / 255; }

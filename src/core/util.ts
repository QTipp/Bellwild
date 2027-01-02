// Seeded randomness, angles and the attack shapes used by both warnings and damage.
export class Rng {
  s: number;
  constructor(seed: number) { this.s = seed >>> 0; }
  next(): number { this.s = (this.s + 0x6d2b79f5) >>> 0; let t = this.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  int(n: number) { return Math.floor(this.next() * n); }
  pick<T>(a: T[]): T { return a[this.int(a.length)]; }
  range(a: number, b: number) { return a + (b - a) * this.next(); }
}
export const hashStr = (s: string, h = 2166136261) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const TAU = Math.PI * 2;
export const RAD = Math.PI / 180;
export const wrap = (a: number) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const turn = (from: number, to: number, max: number) => { const d = wrap(to - from); return Math.abs(d) <= max ? to : from + Math.sign(d) * max; };
export const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);

export type Shape =
  | { k: 'arc'; x: number; z: number; a: number; r: number; half: number; /** a hollow middle: nearer than this is safe. With `half` all the way round it is a band */ r0?: number }
  | { k: 'circle'; x: number; z: number; r: number }
  | { k: 'lane'; x: number; z: number; a: number; len: number; w: number }
  | { k: 'ring'; x: number; z: number; r: number; w: number; gaps: { a: number; half: number }[] };

/** The single source of truth for "am I in it?". `pad` grows the target, not the drawing. */
export function inShape(s: Shape, px: number, pz: number, pad = 0): boolean {
  const dx = px - s.x, dz = pz - s.z, d = Math.hypot(dx, dz);
  if (s.k === 'circle') return d <= s.r + pad;
  if (s.k === 'arc') { if (d > s.r + pad) return false; if (s.r0) { if (d < s.r0 - pad) return false; } else if (d <= Math.max(0.35, pad)) return true; if (s.half >= Math.PI) return true; return Math.abs(wrap(Math.atan2(dz, dx) - s.a)) <= s.half + (pad ? Math.asin(Math.min(1, pad / d)) : 0); }
  if (s.k === 'lane') { const c = Math.cos(s.a), n = Math.sin(s.a), u = dx * c + dz * n, v = -dx * n + dz * c; return u >= -pad && u <= s.len + pad && Math.abs(v) <= s.w / 2 + pad; }
  if (Math.abs(d - s.r) > s.w / 2 + pad) return false; const a = Math.atan2(dz, dx); return !s.gaps.some(g => Math.abs(wrap(a - g.a)) <= g.half);
}
export const round = (x: number) => Math.max(1, Math.round(x));

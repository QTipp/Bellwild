// The supplied effects: fire, roots, ink, bells and the rest. They only show what the fight has already decided. Where a blow lands, how far it reaches
// and when it strikes all come from the simulation, and the drawings are fitted to that. Nothing here can cause a hit.
import type { Atlas } from './assets.ts';
import { depth, isoX, isoY, type Batch, type RGB } from './gl.ts';
import { LEVEL, view } from '../core/view.ts';
import { clamp, type Shape } from '../core/util.ts';

/** How one drawing sits in the world. */
export interface Sit {
  /** how far off the ground, in metres */ y?: number; /** whole-number size: one drawn pixel to this many */ k?: number; tint?: RGB; a?: number; /** how much of it glows rather than covers */ glow?: number;
  /** rows up from the ground point that lie flat: a ring round somebody's feet goes behind them and in front of them */ base?: number; /** how far in front of its own spot it is drawn */ D?: number; flip?: boolean; /** only what stands above those flat rows */ above?: boolean;
}
export interface Show extends Sit { n: string; x: number; z: number; /** milliseconds so far, less than nothing while it waits */ t: number; ms: number; from: number; to: number; /** keeps to the hero's feet */ her: boolean; /** goes round until its time is up */ loop: number }
interface Wave { n: string; x: number; z: number; r: number; t: number; life: number; tint: RGB; glow: number; /** how far the ring has gone at a given part of its life */ ease: boolean }
/** Pixels across the screen for a metre of ground along any line on it. */
const PX = 62.2254;
/** How wide the drawn ring is in each drawing of a wave, out from the middle, and in the two rings that don't grow. */
const REACH: Record<string, (i: number) => number> = { 'level-wave': i => 14 + Math.round(i * 6.55), 'bell-wave': i => 14 + Math.round(i * 6.55), 'pack-ring': () => 66, 'warning-ring': () => 82 };

export class Effects {
  atlas: Atlas | null = null; shows: Show[] = []; private waves: Wave[] = []; private gnd: Batch; private air: Batch;
  constructor(gnd: Batch, air: Batch) { this.gnd = gnd; this.air = air; }
  clear() { this.shows = []; this.waves = []; }
  /** Where the ground point of one drawing is on the sheet. */
  at(n: string, i: number): [number, number] { const f = this.atlas?.frames[`${n}/${i}`]; return f ? [f[0] + f[4], f[1] + f[5]] : [0, 0]; }
  clip(n: string) { return this.atlas?.clips?.[n]; }
  /** Which drawing of a looping effect shows now. */
  loop(n: string, t: number, off = 0) { const c = this.clip(n); return c ? Math.floor(((t * 1000 / c.ms + off) % 1 + 1) % 1 * c.n) : 0; }
  /** What the ground shader needs to lay a supplied warning over a live shape: where the drawing is, and where its inner line runs. */
  warn(n: 'disc' | 'lane' | 'cone', q: number): [number, number, number] { const i = Math.min(11, Math.floor(clamp(q) * 12)), c = this.clip(`warning-${n}`); return c ? [...this.at(`warning-${n}`, i), c.line![i]] : [0, 0, 0]; }

  /** Sets an effect going. It plays once at the pack's own pace unless told otherwise. */
  play(n: string, x: number, z: number, o: Partial<Show> = {}) { const c = this.clip(n); if (!c || this.shows.length > 80) return; this.shows.push({ n, x, z, t: 0, ms: c.ms, from: 0, to: c.n - 1, her: false, loop: 0, ...o }); }
  /** Whether the same effect is already playing close by, so that a run of blows doesn't bury the ground in it. */
  near(n: string, x: number, z: number, d: number, ms = 300) { return this.shows.some(s => s.n === n && s.t < ms && Math.hypot(s.x - x, s.z - z) < d); }
  /** A ring of light that runs out to the true reach of something. */
  wave(n: 'level-wave' | 'bell-wave', x: number, z: number, r: number, life: number, o: { tint?: RGB; glow?: number; ease?: boolean } = {}) { this.waves.push({ n, x, z, r, t: 0, life, tint: o.tint ?? [1, 1, 1], glow: o.glow ?? 0.45, ease: o.ease ?? true }); }

  /** One drawing, standing where it belongs. */
  pic(n: string, i: number, x: number, z: number, o: Sit = {}) {
    const f = this.atlas?.frames[`${n}/${i}`]; if (!f) return; const [u, v, w, h, px, py] = f, k = o.k ?? 1, X = Math.round(isoX(x, z)), Y = Math.round(isoY(x, z, o.y ?? 0)), low = view.my / LEVEL, D = depth(x, z), slope = 0.6124 / view.my, [r, g, b] = o.tint ?? [1, 1, 1], a = o.a ?? 1, glow = o.glow ?? 0, W = w * k;
    const up = o.base === undefined ? h : Math.max(0, Math.min(h, py - o.base)), cx = X + (o.flip ? px - w : -px) * k + W / 2, U = o.flip ? -w : w, top = o.base === undefined ? Y - py * k : Y - o.base * k * low - (py - o.base) * k;
    if (up > 0) this.air.add(cx, top + up * k / 2, o.base === undefined ? D + (o.D ?? 0.9) : D - o.base * k * low * slope + 0.02, 0, W, up * k, 15, glow, r, g, b, a, u, v, U, up);
    if (up < h && !o.above) { const H = (h - up) * k * low, mid = Y + (up - py) * k * low + H / 2; this.air.add(cx, mid, D + (mid - Y) * slope + 0.06, 0, W, H, 16, glow, r, g, b, a, u, v + up, U, h - up); }
  }
  /** One drawing lying on the ground, seen at the room's own angle. */
  flat(n: string, i: number, x: number, z: number, o: { k?: number; tint?: RGB; a?: number; glow?: number; y?: number } = {}) {
    const f = this.atlas?.frames[`${n}/${i}`]; if (!f) return; const k = (o.k ?? 1) / PX; this.gnd.add(x, z, o.y ?? 0.013, -Math.PI / 4, -f[4] * k, (f[2] - f[4]) * k, -f[5] * k * 2, (f[3] - f[5]) * k * 2, ...(o.tint ?? [1, 1, 1] as RGB), o.a ?? 1, 21, o.k ?? 1, o.glow ?? 0, 0, f[0] + f[4], f[1] + f[5], 0, 0);
  }
  /** Ink spilt as wide as a blow reached. `left` runs from 1 to 0 as it dries. */
  ink(x: number, z: number, r: number, left: number, t: number, off = 0) {
    const [ox, oy] = this.at('ink', 11); if (!ox || left <= 0) return; this.gnd.add(x, z, 0.011, -Math.PI / 4, -r, r, -r, r, 1, 1, 1, 1, 23, r, clamp(left), 0, ox + 8, oy - 8, 0, 0); this.pic('ink', this.loop('ink', t, off), x, z, { base: 30, above: true, a: clamp(left) });
  }
  /** The tower's hand, as long as it really reaches, at the angle it really has. */
  hand(x: number, z: number, a: number, len: number, way: number, s: number) { const [ox, oy] = this.at('clock-hand', 0); if (!ox) return; this.gnd.add(x, z, 0.0145, a, -0.3, len, -0.34, 0.34, 1, 1, 1, s, 24, len, way * 0.62, 0, ox, oy, 0, 0); }

  /** Draws everything that is going on, and lets go of what is over. */
  step(dt: number, X: number, Z: number) {
    for (const s of this.shows) { s.t += dt * 1000; if (s.t < 0) continue; if (s.her) { s.x = X; s.z = Z; } const n = s.to - s.from + 1, i = s.loop ? this.loop(s.n, s.t / 1000, s.loop) : s.from + Math.min(n - 1, Math.floor(s.t / s.ms * n)); if (s.t < s.ms) this.pic(s.n, i, s.x, s.z, s.loop ? { ...s, a: (s.a ?? 1) * clamp((s.ms - s.t) / 160) } : s); } this.shows = this.shows.filter(s => s.t < s.ms);
    for (const w of this.waves) { w.t += dt; const u = clamp(w.t / w.life), c = this.clip(w.n); if (u >= 1 || !c) continue; const r = Math.max(0.1, w.r * (w.ease ? 1 - (1 - u) * (1 - u) : u)), i = Math.min(c.n - 1, Math.floor(u * c.n)), R = r + 12 / PX, [ox, oy] = this.at(w.n, i); this.gnd.add(w.x, w.z, 0.018, -Math.PI / 4, -R, R, -R, R, ...w.tint, 1, 22, r, 0, w.glow, ox, oy, REACH[w.n](i), 0); } this.waves = this.waves.filter(w => w.t < w.life);
  }
}
/** Spots along a struck shape, a stride apart, for things that stand on it. */
export function spread(s: Shape, gap: number, inset = 0.5): [number, number][] {
  const out: [number, number][] = []; if (s.k === 'lane') { const n = Math.max(1, Math.floor((s.len - inset * 2) / gap) + 1), a = (s.len - (n - 1) * gap) / 2; for (let i = 0; i < n; i++) out.push([s.x + Math.cos(s.a) * (a + i * gap), s.z + Math.sin(s.a) * (a + i * gap)]); }
  else if (s.k === 'arc') for (let d = Math.max(inset, s.r0 ?? 0) + gap * 0.4; d < s.r - inset * 0.6; d += gap) { const n = Math.max(1, Math.round(s.half * 2 * d / gap)); for (let i = 0; i < n; i++) { const a = s.a + ((i + 0.5) / n * 2 - 1) * s.half * 0.8; out.push([s.x + Math.cos(a) * d, s.z + Math.sin(a) * d]); } }
  else if (s.k === 'circle') { out.push([s.x, s.z]); if (s.r > 1.35) for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 0.5; out.push([s.x + Math.cos(a) * s.r * 0.58, s.z + Math.sin(a) * s.r * 0.58]); } } return out;
}

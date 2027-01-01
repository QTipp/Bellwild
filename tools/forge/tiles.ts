// Ground tiles, painted on the 2:1 grid so one texel is one screen pixel.
// A floor tile covers a 4 m x 4 m patch and repeats without seams.
import { Img, hash2, vnoise, fbm, mix, clamp, smooth, hex, mixc, rampAt, scalec } from './core.ts';

export const MX = 44, MY = 22, MH = 54; // pixels per metre: ground x, ground y, height
export const FW = 352, FH = 176, PER = 4;
const ramp = (s: string) => s.split(' ').map(hex);
export const R = {
  cobble: ramp('1a1416 2b2123 3d3031 51413f 66534d 7c665b 937b6a ad947c'), cobbleCool: ramp('14171d 20252d 2f363f 414a52 555f65 6b767a 848e8e a2a9a2'),
  moss: ramp('151a10 232c17 36421f 4c5a29 667236 838a4a'), grout: ramp('0b0a0c 141113 1e191a'), pave: ramp('231b22 382c33 4f3f43 685550 836d5f a08671 bca183 d8bd97'),
  court: ramp('10161d 1b242c 29353d 3a4850 4d5c62 62737544 7a8b89 97a59c'.replace('62737544', '627375')), wood: ramp('1b100c 301d14 482d1d 643f28 805435 9d6b45 b98659'), slate: ramp('0f1119 191d2a 262c3d 363e53 48526a 5d6882 77829a'),
  brass: ramp('1a1310 2d211a 433226 5b4633 745b42 8e7252 a98b66'), archive: ramp('0d0c18 171528 23203b 322d52 433d6b 574f86 6f67a0'), tower: ramp('1d1a22 322c37 4b434d 685e65 877b7c a69a93 c5b8a9 e2d6c1'), gold: ramp('4a2c0e 7a4d18 aa7426 d49f3c f0c868'), carpet: ramp('22080c 3f0e14 65171d 8f2527 b63a34 d65e48'), crimson: ramp('190606 3a0d0f 551315 6b1a1b 7d2220 93302a a94a35'), braid: ramp('23150f 472b1c 653d23 a66329 c27a2c d18d2f dc9c35 ebb44c'),
  wall: ramp('16161c 24252d 353840 494d53 5f6466 777c78 93968b b2b29e'), wallWarm: ramp('1d1618 31272a 493b3c 635150 7f6a62 9b8475 b8a08a d2bd9f'), brick: ramp('1c0d0c 35170f 542617 743920 94502c b06a3c'), iron: ramp('0c0e12 181c22 272d34 39424a 4f5a61 6b777b'), plaster: ramp('3a2a2a 5c463f 80675a a38873 c2a78a dcc6a2 efdfbc'),
};
export type Px = { r: number[]; t: number };
const per = (i: number, n: number) => ((i % n) + n) % n;

/** Irregular flagstones: nearest two jittered seeds on a repeating grid. */
function stones(x: number, z: number, cell: number, jit: number, seed: number) {
  const n = Math.round(PER / cell), gx = x / cell, gz = z / cell, ix = Math.floor(gx), iz = Math.floor(gz); let d1 = 9, d2 = 9, id = 0, ex = 0, ez = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = per(ix + i, n), b = per(iz + j, n), px = ix + i + 0.5 + (hash2(a, b, seed) - 0.5) * jit, pz = iz + j + 0.5 + (hash2(a, b, seed + 1) - 0.5) * jit, dx = gx - px, dz = gz - pz, d = Math.hypot(dx, dz); if (d < d1) { d2 = d1; d1 = d; id = b * n + a + 1; ex = dx; ez = dz; } else if (d < d2) d2 = d; }
  return { e: (d2 - d1) * cell, id, ex, ez, d: d1 };
}
/** Square pavers laid along the grid, with an optional running bond. */
function pavers(x: number, z: number, w: number, h: number, bond: number) { const r = Math.floor(z / h), ox = x + (per(r, 2) ? w * bond : 0), c = Math.floor(ox / w), fx = ox / w - c, fz = z / h - r; return { e: Math.min(Math.min(fx, 1 - fx) * w, Math.min(fz, 1 - fz) * h), id: per(c, Math.round(PER / w)) * 31 + per(r, Math.round(PER / h)) * 7 + 1, fx, fz }; }
const nz = (x: number, z: number, f: number, s: number, o = 3) => fbm(x * f, z * f, s, o, PER * f);

type Fn = (x: number, z: number, i: number, j: number) => Px;
function floorTile(f: Fn, dith = 0.5): Img {
  const im = new Img(FW, FH); for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const X = i + 0.5, Y = j + 0.5, x = per((X / MX + Y / MY) / 2, PER), z = per((Y / MY - X / MX) / 2, PER); const p = f(x, z, i, j); const n = p.r.length, d = ((i + j) & 1 ? 0.25 : -0.25) / n * dith; im.set(i, j, rampAt(p.r, clamp(p.t + d, 0, 0.999))); } return im;
}
const cobble = (rp: number[], cell: number, jit: number, seed: number, mossy: number, gap = 0.028): Fn => (x, z, i, j) => {
  const s = stones(x, z, cell, jit, seed), h = hash2(s.id, seed, 5), sp = hash2(i, j, seed), q = nz(x, z, 4, seed + 3); const grout = gap + 0.012 * nz(x, z, 6, seed + 9); const mz = nz(x, z, 1, seed + 21, 3);
  if (s.e < grout) { if (mossy && mz + sp * 0.12 > 0.62 - mossy * 0.3) return { r: R.moss, t: 0.12 + sp * 0.4 }; return { r: R.grout, t: 0.3 + sp * 0.5 }; }
  let t = 0.34 + (h - 0.5) * 0.24 + (q - 0.5) * 0.34; const b = 1 - smooth(grout, grout + 0.06, s.e); t += b * ((-s.ex * 0.7 - s.ez * 0.1) * 0.55 - 0.12); // light from the left, worn edges
  const cr = Math.abs(nz(x + 7, z, 2, seed + 40, 3) - 0.5); if (cr < 0.012 && h > 0.45) t -= 0.18; if (sp > 0.93) t += 0.09; else if (sp < 0.06) t -= 0.08; if (mossy && mz > 0.72 - mossy * 0.22 && s.e < 0.12 + mossy * 0.1 && sp > 0.25) return { r: R.moss, t: 0.25 + sp * 0.5 + b * 0.1 }; return { r: rp, t };
};
export function floorTiles(): Record<string, Img> {
  const o: Record<string, Img> = {};
  o.cobble = floorTile(cobble(R.cobble, 0.5, 0.78, 3, 0.2)); o.cobblemoss = floorTile(cobble(R.cobble, 0.5, 0.78, 3, 0.95)); o.court = floorTile(cobble(R.court, 0.5, 0.5, 11, 0.3, 0.022));
  o.pave = floorTile((x, z, i, j) => { const s = stones(x, z, 0.5, 0.62, 17), h = hash2(s.id, 2, 5), sp = hash2(i, j, 2); if (s.e < 0.022) return { r: R.grout, t: 0.55 + sp * 0.4 }; let t = 0.38 + (h - 0.5) * 0.2 + (nz(x, z, 4, 31) - 0.5) * 0.26 + (1 - smooth(0.022, 0.08, s.e)) * (-s.ex * 0.5 - 0.08); if (sp > 0.95) t += 0.08; return { r: R.pave, t }; });
  o.planks = floorTile((x, z, i, j) => { const w = 0.25, c = Math.floor(z / w), f = z / w - c, off = hash2(per(c, 16), 4) * 4, l = per(x + off, 2) / 2, sp = hash2(i, j, 6); if (f < 0.09) return { r: R.grout, t: 0.4 }; if (l < 0.012) return { r: R.grout, t: 0.5 }; let t = 0.42 + (hash2(per(c, 16), 9) - 0.5) * 0.3 + (fbm(x * 1.5, per(c, 16) * 3 + f * 2, 12, 3, 6) - 0.5) * 0.5; if (f < 0.24) t += 0.12; if (f > 0.86) t -= 0.12; if (l < 0.03 && Math.abs(f - 0.5) < 0.16) t -= 0.3; return { r: R.wood, t: t + (sp - 0.5) * 0.06 }; });
  o.foundry = floorTile((x, z, i, j) => { const p = pavers(x, z, 0.5, 0.5, 0), h = hash2(p.id, 3, 1), sp = hash2(i, j, 8), m = nz(x, z, 1, 60); if (p.e < 0.02) return m + sp * 0.2 > 0.66 ? { r: R.moss, t: 0.3 + sp * 0.5 } : { r: R.grout, t: 0.3 + sp * 0.5 }; let t = 0.36 + (h - 0.5) * 0.18 + (nz(x, z, 4, 61) - 0.5) * 0.34; if (p.fx < 0.1 || p.fz < 0.06) t += 0.08; if (p.fx > 0.92 || p.fz > 0.94) t -= 0.1; if (m > 0.72 && sp > 0.35) return { r: R.moss, t: 0.3 + sp * 0.45 }; return { r: R.brass, t }; });
  o.grate = floorTile((x, z, i, j) => { const a = per(x, 0.25) / 0.25, b = per(z, 0.25) / 0.25, sp = hash2(i, j, 7); if (a > 0.3 && b > 0.3) return { r: R.grout, t: 0.05 }; return { r: R.iron, t: 0.45 + (a < 0.12 || b < 0.12 ? 0.2 : 0) + (sp - 0.5) * 0.2 }; });
  o.archive = floorTile((x, z, i, j) => { const p = pavers(x, z, 1, 1, 0), h = hash2(p.id, 5, 1), sp = hash2(i, j, 12); if (p.e < 0.018) return { r: R.grout, t: 0.3 }; let t = 0.34 + (h - 0.5) * 0.18 + (nz(x, z, 2, 71) - 0.5) * 0.4; const d = Math.abs(p.fx - 0.5) + Math.abs(p.fz - 0.5); if (Math.abs(d - 0.36) < 0.018) t += 0.14; if (p.fx < 0.05 || p.fz < 0.04) t += 0.14; if (p.fx > 0.96 || p.fz > 0.97) t -= 0.1; return { r: R.archive, t: t + (sp - 0.5) * 0.05 }; });
  o.tower = floorTile((x, z, i, j) => { const p = pavers(x, z, 1, 1, 0), h = hash2(p.id, 8, 1), sp = hash2(i, j, 13); if (p.e < 0.016) return { r: R.grout, t: 0.6 }; let t = 0.42 + (h - 0.5) * 0.16 + (nz(x, z, 3, 81) - 0.5) * 0.36; const c = Math.hypot(p.fx - 0.5, p.fz - 0.5); if (Math.abs(c - 0.16) < 0.022) return { r: R.gold, t: 0.35 + (nz(x, z, 4, 82) - 0.5) * 0.8 }; if (Math.abs(nz(x + 3, z, 2, 83) - 0.5) < 0.014) t -= 0.16; if (p.fx < 0.05 || p.fz < 0.05) t += 0.1; return { r: R.tower, t: t + (sp - 0.5) * 0.05 }; });
  // woven crimson with a quiet quatrefoil, one to a metre, every other row shifted; the gold border is laid by the room itself
  o.carpet = floorTile((x, z, i, j) => { const row = Math.floor(z), a = per(x + (per(row, 2) ? 0.5 : 0), 1) - 0.5, b = per(z, 1) - 0.5, sp = hash2(i, j, 14), four = Math.min(Math.hypot(Math.abs(a) - 0.13, b), Math.hypot(a, Math.abs(b) - 0.13)), leaf = Math.min(Math.hypot(Math.abs(a) - 0.5, (Math.abs(b) - 0.5) * 1.6), Math.hypot((Math.abs(a) - 0.5) * 1.6, Math.abs(b) - 0.5)), d = Math.abs(a) + Math.abs(b), t = 0.42 + (sp - 0.5) * 0.12 + (nz(x, z, 4, 84) - 0.5) * 0.24 + (((i >> 1) + j) & 1 ? 0.03 : -0.03); if (d < 0.045) return { r: R.braid, t: 0.5 + sp * 0.2 }; if (Math.abs(four - 0.15) < 0.018) return { r: R.crimson, t: t + 0.26 }; if (four < 0.15) return { r: R.crimson, t: t + 0.07 }; if (leaf < 0.13) return { r: R.crimson, t: t - 0.13 }; return { r: R.crimson, t }; });
  o.gilt = floorTile((x, z, i, j) => ({ r: R.braid, t: 0.46 + (hash2(i, j, 24) - 0.5) * 0.2 + (Math.sin((x + z) * 40) > 0 ? 0.12 : -0.08) + (nz(x, z, 5, 94) - 0.5) * 0.3 }));
  o.grass = floorTile((x, z, i, j) => { const sp = hash2(i, j, 15), sp2 = hash2(i, j + 1, 15), q = nz(x, z, 2, 90), t = 0.3 + (q - 0.5) * 0.6 + (sp > 0.8 ? 0.2 : 0) + (sp2 > 0.8 ? -0.12 : 0); return { r: R.moss, t }; });
  o.loam = floorTile((x, z, i, j) => { const sp = hash2(i, j, 16), q = nz(x, z, 2, 92); if (nz(x, z, 1, 94) + sp * 0.15 > 0.66) return { r: R.moss, t: 0.25 + sp * 0.5 }; return { r: R.wood, t: 0.2 + (q - 0.5) * 0.45 + (sp - 0.5) * 0.14 }; });
  return o;
}
/** Round paving for the Root Court and the quay plaza, drawn once at full size and laid on the floor. */
export function rosette(r: number, rp: number[], rings: number[], seed: number, flower: boolean, trimR: number[] | null, grout = R.grout): Img {
  const W = Math.ceil(r * MX * Math.SQRT2 * 2) + 4, H = Math.ceil(W / 2), im = new Img(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const X = i + 0.5 - W / 2, Y = j + 0.5 - H / 2, x = (X / MX + Y / MY) / 2, z = (Y / MY - X / MX) / 2, d = Math.hypot(x, z); const edge = r + (vnoise(Math.atan2(z, x) * 9 + 40, 3, seed) - 0.5) * 0.35; if (d > edge) continue; const a = Math.atan2(z, x), sp = hash2(i, j, seed); let k = 0; while (k < rings.length && d > rings[k]) k++; const r0 = k ? rings[k - 1] : 0, r1 = rings[k] ?? r + 1, n = Math.max(6, Math.round((r0 + r1) / 2 * 6.283 / (0.75 + hash2(k, seed) * 0.35))), u = (a / 6.2832 + 0.5) * n + hash2(k, seed, 2), c = Math.floor(u), f = u - c, w = 6.283 * d / n, e = Math.min(Math.min(f, 1 - f) * w, d - r0, r1 - d), h = hash2(per(c, n), k, seed);
    let R0 = rp, t = 0.36 + (h - 0.5) * 0.24 + (fbm(x * 3, z * 3, seed, 3) - 0.5) * 0.36; if (e < 0.022) { R0 = grout; t = 0.35 + sp * 0.4; if (fbm(x * 0.8, z * 0.8, seed + 5, 3) + sp * 0.12 > 0.62) { R0 = R.moss; t = 0.2 + sp * 0.4; } } else { if (e < 0.07) t += (Math.cos(a - 2.6) * (d - r0 < r1 - d ? 1 : -1)) * 0.06 - 0.05; if (sp > 0.95) t += 0.08; }
    if (flower && d < rings[1] * 0.98) { const p = 8, q = Math.abs(Math.cos(a * p / 2)), pet = rings[1] * (0.42 + 0.5 * Math.pow(q, 0.7)), pet2 = rings[1] * (0.22 + 0.3 * Math.pow(Math.abs(Math.sin(a * p / 2)), 0.7)); if (Math.abs(d - pet) < 0.05 || Math.abs(d - pet2) < 0.045 || Math.abs(d - 0.34) < 0.05) { R0 = trimR ?? R.gold; t = 0.3 + (fbm(x * 4, z * 4, 5, 2) - 0.5) * 0.7; } else if (d < pet) t += 0.12 * (1 - d / pet) + (d < pet2 ? 0.08 : 0); }
    if (trimR && rings.some((g, q) => q > 0 && q % 2 === 0 && Math.abs(d - g) < 0.05)) { R0 = trimR; t = 0.3 + (fbm(x * 4, z * 4, 9, 2) - 0.5) * 0.6; }
    im.set(i, j, rampAt(R0, clamp(t + ((i + j) & 1 ? 0.02 : -0.02), 0, 0.999))); }
  return im;
}

// ---------------------------------------------------------------- walls: u in px along (44/m), v in px up (54/m)
export const WW = 528, WH = 270;
export class Paint {
  im: Img; seed: number;
  constructor(w = WW, h = WH, seed = 1) { this.im = new Img(w, h); this.seed = seed; }
  put(x: number, y: number, r: number[], t: number) { const n = r.length; this.im.set(x, y, rampAt(r, clamp(t + ((x + y) & 1 ? 0.2 : -0.2) / n * 0.5, 0, 0.999))); }
  /** Coursed stone in the rectangle. */
  ashlar(x0: number, y0: number, w: number, h: number, r: number[], o: { ch?: number; bw?: number; moss?: number; lit?: number; mask?: (x: number, y: number) => boolean } = {}) {
    const ch = o.ch ?? 20, bw = o.bw ?? 34; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { if (o.mask && !o.mask(x, y)) continue; const row = Math.floor(y / ch), vy = y - row * ch; let c = Math.floor((x + hash2(row, 7, this.seed) * bw) / bw), l = c * bw - hash2(row, 7, this.seed) * bw; const cut = (k: number) => k * bw - hash2(row, 7, this.seed) * bw + (hash2(k, row, this.seed + 2) - 0.5) * bw * 0.6; if (x < cut(c)) c--; else if (x >= cut(c + 1)) c++; l = cut(c); const rr = cut(c + 1), sp = hash2(x, y, this.seed), hh = hash2(c, row, this.seed + 3); let t = 0.36 + (hh - 0.5) * 0.24 + (fbm(x * 0.09, y * 0.09, this.seed + 5, 3) - 0.5) * 0.34 + (o.lit ?? 0); if (vy === 0 || x < l + 1.4) t = 0.05 + sp * 0.1; else if (vy === 1 || x < l + 2.6) t += 0.12; else if (vy === ch - 1 || x > rr - 2) t -= 0.12; if (sp > 0.95) t += 0.09; const m = o.moss ? fbm(x * 0.035, y * 0.05, this.seed + 8, 3) + (1 - (y - y0) / h) * 0.0 + sp * 0.12 : 0; if (o.moss && m > 1 - o.moss) this.put(x, y, R.moss, 0.2 + sp * 0.5); else this.put(x, y, r, t); }
    return this;
  }
  fill(x0: number, y0: number, w: number, h: number, f: (u: number, v: number, x: number, y: number) => Px | null) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const p = f((x - x0) / w, (y - y0) / h, x, y); if (p) this.put(x, y, p.r, p.t); } return this; }
  beam(x0: number, y0: number, w: number, h: number, r = R.wood, lit = 0) { const vert = h > w; return this.fill(x0, y0, w, h, (u, v, x, y) => { const e = vert ? u : v, g = vert ? fbm(x * 0.5, y * 0.05, 4, 3) : fbm(x * 0.05, y * 0.5, 4, 3); return { r, t: 0.42 + (g - 0.5) * 0.5 + (e < 0.16 ? 0.16 : e > 0.84 ? -0.2 : 0) + lit }; }); }
  /** A pointed window with warm light and tracery. */
  gothic(cx: number, y0: number, w: number, h: number, lit = 1, frame = R.wall) { const hw = w / 2, spring = y0 + w * 0.85; const inside = (x: number, y: number, g = 0) => { if (y > y0 + h - g) return false; const dx = Math.abs(x + 0.5 - cx); if (y >= spring) return dx < hw - g; const R0 = w * 0.98 - g; return Math.hypot(dx + hw * 0.96, (y - spring)) < R0 && y > y0 - 2; }; for (let y = y0 - 5; y < y0 + h + 5; y++) for (let x = Math.floor(cx - hw - 6); x <= cx + hw + 6; x++) { if (inside(x, y, 0)) { const dx = x + 0.5 - cx, bar = Math.abs(dx) < 1.2 || (y > spring && Math.abs(((y - spring) % 15)) < 1.4) || Math.abs(Math.hypot(dx, y - (y0 + w * 0.62)) - w * 0.2) < 1.3 || (y > spring && Math.abs(Math.abs(dx) - hw * 0.5) < 0.9); const e = !inside(x, y, 2.4); if (e) this.put(x, y, R.wood, 0.12); else if (bar) this.put(x, y, R.wood, lit ? 0.3 : 0.2); else if (lit) { const g = 1 - Math.hypot(dx / hw, (y - (y0 + h * 0.62)) / h) * 0.75; this.im.set(x, y, rampAt(GLOW, clamp(0.25 + g * 0.62 + (hash2(x >> 2, y >> 2, 3) - 0.5) * 0.16, 0, 0.99))); } else this.put(x, y, R.slate, 0.12 + 0.3 * hash2(x >> 2, y >> 3, 3)); } else if (inside(x, y, -5)) this.put(x, y, frame, 0.62 + (hash2(x >> 2, y >> 2, 8) - 0.5) * 0.2 - (x > cx ? 0.12 : 0)); } return this; }
  shade(x0: number, y0: number, w: number, h: number, k: (u: number, v: number) => number, c = 0x0a0c12) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.im.blend(x, y, c, clamp(k((x - x0) / w, (y - y0) / h))); return this; }
  ivy(x0: number, y0: number, w: number, h: number, seed: number, dens = 0.5) { for (let k = 0; k < w * h * 0.02 * dens; k++) { const a = hash2(k, 1, seed), b = hash2(k, 2, seed), x = x0 + a * w, y = y0 + b * b * h; if (fbm(x * 0.05, y * 0.03, seed, 3) < 0.44 + b * 0.16) continue; const t = 0.25 + hash2(k, 3, seed) * 0.55 - b * 0.12; for (const [dx, dy, dt] of [[0, 0, 0.1], [1, 0, 0], [-1, 0, 0.08], [0, 1, -0.12], [1, 1, -0.18], [2, 0, -0.1], [0, -1, 0.14]]) if (this.im.a(Math.round(x + dx), Math.round(y + dy))) this.put(Math.round(x + dx), Math.round(y + dy), IVY, t + dt); } return this; }
}
export const GLOW = ramp('7a3a10 b8601a e8922e ffbe56 ffdf8e fff3c8'); export const IVY = ramp('0e1a10 1a2f17 2b4a1f 42682a 618a37 88ab4c b4c96e');
void mixc; void scalec; void mix;

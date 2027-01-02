// Ground tiles, painted on the 2:1 grid so one texel is one screen pixel.
// A floor tile covers a 4 m x 4 m patch and repeats without seams.
import { Img, hash2, fbm, mix, clamp, hex, mixc, rampAt, scalec } from './core.ts';

export const MX = 44, MY = 22, MH = 54; // pixels per metre: ground x, ground y, height
export const FW = 352, FH = 176, PER = 4; // a tile is 8 m across the screen and 8 m up it: 176 lines at 22 pixels a metre, 144 at 18
const ramp = (s: string) => s.split(' ').map(hex);
export const R = {
  cobble: ramp('1a1416 2b2123 3d3031 51413f 66534d 7c665b 937b6a ad947c'), cobbleCool: ramp('14171d 20252d 2f363f 414a52 555f65 6b767a 848e8e a2a9a2'),
  moss: ramp('151a10 232c17 36421f 4c5a29 667236 838a4a'), grout: ramp('0b0a0c 141113 1e191a'), pave: ramp('231b22 382c33 4f3f43 685550 836d5f a08671 bca183 d8bd97'),
  court: ramp('10161d 1b242c 29353d 3a4850 4d5c62 62737544 7a8b89 97a59c'.replace('62737544', '627375')), wood: ramp('1b100c 301d14 482d1d 643f28 805435 9d6b45 b98659'), slate: ramp('0f1119 191d2a 262c3d 363e53 48526a 5d6882 77829a'),
  brass: ramp('1a1310 2d211a 433226 5b4633 745b42 8e7252 a98b66'), archive: ramp('0d0c18 171528 23203b 322d52 433d6b 574f86 6f67a0'), tower: ramp('1d1a22 322c37 4b434d 685e65 877b7c a69a93 c5b8a9 e2d6c1'), gold: ramp('4a2c0e 7a4d18 aa7426 d49f3c f0c868'), carpet: ramp('22080c 3f0e14 65171d 8f2527 b63a34 d65e48'), crimson: ramp('190606 3a0d0f 551315 6b1a1b 7d2220 93302a a94a35'), braid: ramp('23150f 472b1c 653d23 a66329 c27a2c d18d2f dc9c35 ebb44c'),
  wall: ramp('16161c 24252d 353840 494d53 5f6466 777c78 93968b b2b29e'), wallWarm: ramp('1d1618 31272a 493b3c 635150 7f6a62 9b8475 b8a08a d2bd9f'), brick: ramp('1c0d0c 35170f 542617 743920 94502c b06a3c'), iron: ramp('0c0e12 181c22 272d34 39424a 4f5a61 6b777b'), plaster: ramp('3a2a2a 5c463f 80675a a38873 c2a78a dcc6a2 efdfbc'),
};
export type Px = { r: number[]; t: number };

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

// ---------------------------------------------------------------- ground that nobody paved
/** Noise that meets itself at the edges of a tile, `n` squares across and `m` down. */
const wrapped = (u: number, v: number, n: number, m: number, seed: number) => { const x = u * n, y = v * m, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, e = (t: number) => t * t * (3 - 2 * t), h = (a: number, b: number) => hash2(((a % n) + n) % n, ((b % m) + m) % m, seed); return mix(mix(h(i, j), h(i + 1, j), e(f)), mix(h(i, j + 1), h(i + 1, j + 1), e(f)), e(g)); };
const layered = (u: number, v: number, n: number, m: number, seed: number) => wrapped(u, v, n, m, seed) * 0.5 + wrapped(u, v, n * 2, m * 2, seed + 1) * 0.28 + wrapped(u, v, n * 4, m * 4, seed + 2) * 0.15 + wrapped(u, v, n * 9, m * 9, seed + 3) * 0.07;
/** Two tiles that had no drawing: the shore, damp and ribbed, with shells and grit; and the cinder ground outside the works. */
export function wildTiles(h = FH): Record<string, Img> {
  const SAND = ramp('3a2c26 5a4636 7c634a 9c8060 b99b76 d3b88f e8d4ae'), ASH = ramp('0c0b0e 17151a 25222a 36323a 4a444c 5f585e 776e70'), out: Record<string, Img> = {};
  for (const [name, r, seed, base, rib] of [['sand', SAND, 71, 0.5, 0.1], ['ash', ASH, 83, 0.4, 0.04]] as [string, number[], number, number, number][]) {
    const im = new Img(FW, h); for (let y = 0; y < h; y++) for (let x = 0; x < FW; x++) { const u = x / FW, v = y / h, big = layered(u, v, 5, 5, seed), fine = hash2(x, y, seed), t = base + (big - 0.5) * 0.75 + Math.sin((v * 22 + layered(u, v, 4, 4, seed + 9) * 5) * Math.PI * 2) * rib * (big > 0.45 ? 1 : 0.2) + (fine > 0.94 ? 0.12 : fine < 0.05 ? -0.14 : 0); im.set(x, y, rampAt(r, clamp(t + ((x + y) & 1 ? 0.014 : -0.014), 0, 0.999))); }
    const put = (x: number, y: number, c: number) => im.set(((x % FW) + FW) % FW, ((y % h) + h) % h, c); for (let k = 0; k < 130; k++) { const x = Math.floor(hash2(k, 1, seed) * FW), y = Math.floor(hash2(k, 2, seed) * h), big = hash2(k, 3, seed), w = 1 + Math.floor(big * 3), pale = name === 'sand' ? big > 0.55 : big > 0.9, c0 = rampAt(r, pale ? 0.95 : 0.3), c1 = rampAt(r, 0.06); for (let i = 0; i <= w; i++) { put(x + i, y + 1, c1); put(x + i, y, c0); if (w > 1 && i > 0 && i < w) put(x + i, y - 1, rampAt(r, pale ? 0.99 : 0.44)); } } out[name] = im; }
  return out;
}
/** A mown lawn: the same grass, brighter and cut short, rolled in stripes a metre wide. */
export function lawnTile(grass: Img): Img {
  const LAWN = ramp('12261a 1c3c22 2a562a 3d7234 568e40 7aac50 a8cc70'), im = new Img(grass.w, grass.h); let lo = 1e9, hi = 0; const lum = (c: number) => ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11), L: number[] = []; for (let y = 0; y < grass.h; y++) for (let x = 0; x < grass.w; x++) { const v = lum(grass.get(x, y)); L.push(v); } const S = L.slice().sort((a, b) => a - b); lo = S[Math.floor(S.length * 0.02)]; hi = S[Math.floor(S.length * 0.985)];
  for (let y = 0; y < grass.h; y++) for (let x = 0; x < grass.w; x++) { const u = (x + 0.5) / grass.w, v = (y + 0.5) / grass.h, z = ((v - u) * 4 + 8) % 2, t = clamp((L[y * grass.w + x] - lo) / (hi - lo)); im.set(x, y, rampAt(LAWN, clamp(0.24 + t * 0.46 + (z < 1 ? 0.05 : -0.05) + (hash2(x, y, 61) - 0.5) * 0.08, 0, 0.99))); } return im;
}

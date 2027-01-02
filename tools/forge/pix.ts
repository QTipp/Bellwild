// A drawing table for small pictures: 96 by 96 pixels, one dark line round everything, a handful of tones to a colour and the light from the top left. A picture is built up
// shape by shape, as it would be on paper: each is given as how far a spot lies outside its edge, filled in a stuff with a grain of its own, lit along its upper edges, and
// throws a little shade on whatever it lies on. Nothing is modelled and nothing is smoothed, so what comes out is flat pixel art.
import { Img, hex, hash2, fbm } from './core.ts';

/** How far a spot lies outside something: less than nothing is inside it. */
export type F = (x: number, y: number) => number;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v), R = Math.PI / 180;
// ---------------------------------------------------------------- shapes
export const ell = (cx: number, cy: number, rx: number, ry = rx, a = 0): F => { const c = Math.cos(a * R), s = Math.sin(a * R); return (x, y) => { const u = (x - cx) * c + (y - cy) * s, v = -(x - cx) * s + (y - cy) * c, k0 = Math.hypot(u / rx, v / ry), k1 = Math.hypot(u / rx / rx, v / ry / ry) || 1e-6; return k0 < 1e-4 ? -Math.min(rx, ry) : k0 * (k0 - 1) / k1; }; };
/** A rectangle from its top left corner, with rounded corners, turned about its own middle. */
export const box = (x0: number, y0: number, w: number, h: number, r = 0, a = 0): F => { const cx = x0 + w / 2, cy = y0 + h / 2, c = Math.cos(a * R), s = Math.sin(a * R); return (x, y) => { const u = Math.abs((x - cx) * c + (y - cy) * s) - w / 2 + r, v = Math.abs(-(x - cx) * s + (y - cy) * c) - h / 2 + r; return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r; }; };
/** Straight-sided: corner after corner. */
export const poly = (...p: number[]): F => { const n = p.length / 2; return (x, y) => { let d = Infinity, s = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = p[i * 2], ay = p[i * 2 + 1], bx = p[j * 2], by = p[j * 2 + 1], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1), dx = wx - ex * t, dy = wy - ey * t; d = Math.min(d, dx * dx + dy * dy); if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) s = -s; } return s * Math.sqrt(d); }; };
/** More points along a bend through the ones given. */
export const bend = (p: number[], closed = false, n = 7): number[] => { const m = p.length / 2, at = (i: number, k: 0 | 1) => p[(closed ? (i + m) % m : clamp(i, 0, m - 1)) * 2 + k], out: number[] = []; for (let i = 0; i < (closed ? m : m - 1); i++) for (let q = 0; q < n; q++) { const t = q / n, f = (k: 0 | 1) => { const a = at(i - 1, k), b = at(i, k), c = at(i + 1, k), d = at(i + 2, k); return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); }; out.push(f(0), f(1)); } if (!closed) out.push(p[p.length - 2], p[p.length - 1]); return out; };
/** Round-edged: a bend through the corners and back to the first. */
export const blob = (...p: number[]): F => poly(...bend(p, true));
/** A stroke `w` thick, or from one thickness to another. */
export const line = (p: number[], w: number, w1 = w): F => { const n = p.length / 2; return (x, y) => { let d = Infinity; for (let i = 0; i + 1 < n; i++) { const ax = p[i * 2], ay = p[i * 2 + 1], ex = p[i * 2 + 2] - ax, ey = p[i * 2 + 3] - ay, t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1), u = (i + t) / (n - 1); d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t) - (w + (w1 - w) * u) / 2); } return d; }; };
export const curve = (p: number[], w: number, w1 = w): F => line(bend(p), w, w1);
export const or = (...f: F[]): F => (x, y) => Math.min(...f.map(g => g(x, y))), and = (...f: F[]): F => (x, y) => Math.max(...f.map(g => g(x, y))), less = (a: F, ...b: F[]): F => (x, y) => Math.max(a(x, y), ...b.map(g => -g(x, y))), grow = (f: F, d: number): F => (x, y) => f(x, y) - d, ring = (f: F, w: number): F => (x, y) => Math.abs(f(x, y)) - w / 2;
export const move = (f: F, dx: number, dy: number): F => (x, y) => f(x - dx, y - dy), turn = (f: F, cx: number, cy: number, a: number): F => { const c = Math.cos(a * R), s = Math.sin(a * R); return (x, y) => f(cx + (x - cx) * c + (y - cy) * s, cy - (x - cx) * s + (y - cy) * c); }, flip = (f: F, cx = 48): F => (x, y) => f(2 * cx - x, y), above = (y0: number): F => (_x, y) => y - y0, below = (y0: number): F => (_x, y) => y0 - y;

// ---------------------------------------------------------------- stuffs
const ramp = (s: string) => s.split(' ').map(hex), noise = (x: number, y: number, s: number, k: number) => fbm(x * k, y * k, s, 3) - 0.5, speck = (x: number, y: number, s: number) => hash2(Math.floor(x), Math.floor(y), s);
/** Each has seven tones, dark to light, and a grain. */
export const STUFF = {
  brass: [ramp('3a1b0c 6a3812 99591b c48428 e4b047 f8da7c fff5c8'), (x: number, y: number) => noise(x, y, 3, 0.11) * 1.1 + (speck(x, y, 5) > 0.985 ? 0.8 : 0)],
  gold: [ramp('4a2406 804610 b97418 e2a22e f7cb52 ffe68c fffbdc'), (x: number, y: number) => noise(x, y, 4, 0.1) * 0.8],
  wood: [ramp('24120c 43230f 683a18 8f5626 b57b3c d5a15e efcb90'), (x: number, y: number) => grain(x, y, 7)], dark: [ramp('190d0c 2f1912 4a291b 683e28 89593a aa7753 cd9f78'), (x: number, y: number) => grain(x, y, 9)],
  straw: [ramp('4a2b10 75491a a36f26 cb983a e8bf5e f8de90 fff5cc'), (x: number, y: number) => noise(x, y, 6, 0.3) * 1.3], bread: [ramp('4a1e0c 7b3914 aa5d20 d08b3a e9b364 f7d698 fff1d0'), (x: number, y: number) => noise(x, y, 8, 0.12) * 1.2 + (speck(x, y, 2) > 0.95 ? 0.9 : speck(x, y, 3) > 0.965 ? -1 : 0)], dough: [ramp('8a6848 b08d66 d0b28a e7d1ac f4e6c9 fcf5e4 ffffff'), (x: number, y: number) => noise(x, y, 9, 0.12) * 0.9 + (speck(x, y, 7) > 0.975 ? 0.8 : 0)],
  iron: [ramp('12141c 242835 3b4253 5c667b 8591a5 b4c0cd e8f0f4'), (x: number, y: number) => noise(x, y, 11, 0.16) * 1.1 + (speck(x, y, 9) > 0.98 ? 0.9 : 0)], stone: [ramp('211f29 383641 53515d 72707d 94929d b8b7be dedddc'), (x: number, y: number) => noise(x, y, 13, 0.1) * 1.9 + (speck(x, y, 4) > 0.94 ? -0.9 : speck(x, y, 6) > 0.96 ? 0.8 : 0)],
  moss: [ramp('12221a 213a22 36562c 517838 769b48 a3c066 d3e298'), (x: number, y: number) => noise(x, y, 15, 0.35) * 2.4], leaf: [ramp('0e281a 1a4324 2b6430 458740 6dad54 a0cf76 d9f1b0'), (x: number, y: number) => noise(x, y, 16, 0.14) * 1.1], water: [ramp('061d2c 0d384b 185a6d 2d8292 54abb5 92d5d2 e0f9f0'), (x: number, y: number) => noise(x, y * 2.4, 17, 0.13) * 1.8],
  red: [ramp('2c060e 560c18 881a22 b82f2c dc563f f28e6a ffcca8'), (x: number, y: number) => noise(x, y, 18, 0.12) * 0.9], rose: [ramp('3a1126 65213f 97395c c75f7e e78da0 f8bfc6 fff0ec'), (x: number, y: number) => noise(x, y, 19, 0.12) * 0.9], blue: [ramp('0c1434 182857 27468a 3c6fb4 6099d0 98c6e8 dff2fb'), (x: number, y: number) => noise(x, y, 20, 0.12) * 0.9], teal: [ramp('062426 0e4044 1a6264 2c8a86 54b2a6 94d8c6 e0f8ea'), (x: number, y: number) => noise(x, y, 21, 0.12) * 0.9], violet: [ramp('1c1036 34205c 543a8a 7a5cb4 a386d2 ceb8ea f4ebfb'), (x: number, y: number) => noise(x, y, 22, 0.12) * 0.9],
  white: [ramp('4e4a5c 78748a a29fb0 c8c5cf e5e2e4 f8f5f0 ffffff'), (x: number, y: number) => noise(x, y, 23, 0.1) * 0.7], paper: [ramp('5c3c1e 8a6436 b58e58 d8b984 eed7a8 faecc8 fffbe8'), (x: number, y: number) => noise(x, y, 24, 0.09) * 1.1 + (speck(x, y, 8) > 0.965 ? -0.7 : 0)], ink: [ramp('08090f 10131d 1b202e 2a3143 414a5f 626d84 929db2'), (x: number, y: number) => noise(x, y, 25, 0.12) * 0.8],
  skin: [ramp('4a2014 7a3c26 a8603c d08c62 ebb48a f9d7b4 fff0dc'), () => 0], ember: [ramp('3a0804 7a1a08 bc3c0c ec7018 ffac34 ffdc70 fffbd0'), (x: number, y: number) => noise(x, y, 26, 0.16) * 1.6], coral: [ramp('481224 7c2536 b0434c dc6e64 f39a84 fdc8b0 fff0e2'), (x: number, y: number) => noise(x, y, 27, 0.2) * 1.2], pearl: [ramp('5a5670 8480a0 aeaac4 d2cfde ece9ee fbf9f6 ffffff'), (x: number, y: number) => noise(x, y, 28, 0.09) * 0.9],
  copper: [ramp('34100c 622414 96421f c66a34 e6965a f8c692 fff0d4'), (x: number, y: number) => noise(x, y, 29, 0.14) * 1.1 + (speck(x, y, 9) > 0.98 ? 0.8 : 0)], glass: [ramp('0a2230 153d4e 27627a 4492a8 7cc2cc b8e6e4 f4fffb'), (x: number, y: number) => noise(x, y, 30, 0.07) * 0.9], sand: [ramp('5a3f22 866238 b08a54 d0ad78 e6c99a f5e2be fff6e0'), (x: number, y: number) => noise(x, y, 31, 0.16) * 1.1 + (speck(x, y, 3) > 0.93 ? -0.9 : speck(x, y, 5) > 0.95 ? 0.9 : 0)], slate: [ramp('0b1418 16252b 243a42 35525b 4f727a 789a9e b4cccb'), (x: number, y: number) => noise(x, y, 35, 0.1) * 1.5 + (speck(x, y, 11) > 0.95 ? 0.7 : 0)], night: [ramp('050812 0a1024 121c3c 1e2e58 2f4678 4b689c 7f9cc4'), (x: number, y: number) => noise(x, y, 32, 0.1) * 0.9], grass: [ramp('10201a 1b3522 2c4f2a 426d34 618c42 8cb05a bcd488'), (x: number, y: number) => noise(x, y * 0.5, 33, 0.3) * 2], wax: [ramp('4a260e 7c4a1a ae7828 d8a640 f0cb6a fbe6a4 fffae0'), (x: number, y: number) => noise(x, y, 34, 0.1) * 0.8],
} as const;
export type Stuff = keyof typeof STUFF; const NAMES = Object.keys(STUFF) as Stuff[];
/** Long lines that waver, and now and then a knot. */
function grain(x: number, y: number, s: number) { const n = fbm(x * 0.03, y * 0.16, s, 3), l = (y * 0.34 + n * 5.5) % 1; return (l < 0.2 ? -0.9 : l > 0.84 ? 0.5 : 0) + (fbm(x * 0.05, y * 0.5, s + 1, 2) - 0.5) * 1.1; }
export const INK = 0x160b0a;

// ---------------------------------------------------------------- the table
export interface Fill { /** its plain tone, from 0 to 6 */ t?: number; /** how wide its lit edge is, and how much lighter and darker that gets */ bev?: number; k?: number; /** how much lighter its upper left is than its lower right */ g?: number; /** how much of its stuff's grain shows */ n?: number; /** more or less light, spot by spot */ tex?: (x: number, y: number) => number; /** 0: no dark line where it lies over something else */ line?: 0; /** how much shade it throws on what it lies on */ sh?: number; /** the grain runs this way, in degrees */ a?: number }
export class Pix {
  readonly w: number; readonly h: number; private s: Int8Array; private t: Float32Array; private id: Int16Array; private soft = new Set<number>(); private n = 0;
  constructor(w = 96, h = w) { this.w = w; this.h = h; this.s = new Int8Array(w * h).fill(-1); this.t = new Float32Array(w * h); this.id = new Int16Array(w * h); }
  /** Goes over the whole sheet, on a large one only where the shape can be: its distance says how much can be passed over. */
  private scan(f: F, more: number, on: (x: number, y: number, i: number, d: number) => void, off?: (i: number) => void) { const { w, h } = this, C = w * h > 20000 ? 16 : Math.max(w, h); for (let b = 0; b < h; b += C) for (let a = 0; a < w; a += C) { const X = Math.min(w, a + C), Y = Math.min(h, b + C), far = C < w && f(a + C / 2, b + C / 2) > C * 1.1 + more; for (let y = b; y < Y; y++) for (let x = a; x < X; x++) { const i = y * w + x; if (far) off?.(i); else on(x, y, i, f(x + 0.5, y + 0.5)); } } }
  /** Something laid down on whatever is already there. */
  add(f: F, of: Stuff, o: Fill = {}): this {
    const { w, h } = this, id = ++this.n, bev = o.bev ?? 4, k = o.k ?? 1.5, sh = o.sh ?? 1.1, tone = o.t ?? 3.2, [, grainOf] = STUFF[of], si = NAMES.indexOf(of), c = Math.cos((o.a ?? 0) * R), s = Math.sin((o.a ?? 0) * R); if (o.line === 0) this.soft.add(id); let x0 = w, x1 = 0, y0 = h, y1 = 0; const D = new Float32Array(w * h); this.scan(f, 5, (x, y, i, d) => { D[i] = d; if (d <= 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }, i => { D[i] = 99; });
    if (sh) for (let y = Math.max(0, y0 - 1); y < Math.min(h, y1 + 6); y++) for (let x = Math.max(0, x0 - 1); x < Math.min(w, x1 + 6); x++) { const i = y * w + x; if (this.s[i] < 0 || D[i] <= 0) continue; const q = f(x - 2, y - 2.6); if (q < 0) this.t[i] -= sh; else if (q < 1.4) this.t[i] -= sh * 0.5; }
    const W = Math.max(1, x1 - x0), H = Math.max(1, y1 - y0), g = o.g ?? 0.9; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * w + x, d = D[i]; if (d > 0) continue; let v = tone - ((x - x0) / W * 0.45 + (y - y0) / H * 0.55 - 0.5) * 2 * g; if (bev && -d < bev) { const gx = f(x + 1.5, y + 0.5) - f(x - 0.5, y + 0.5), gy = f(x + 0.5, y + 1.5) - f(x + 0.5, y - 0.5), l = Math.hypot(gx, gy) || 1; v += (gx / l * -0.6 + gy / l * -0.8) * k * (1 + d / bev); } v += grainOf((x - 48) * c + (y - 48) * s, -(x - 48) * s + (y - 48) * c) * (o.n ?? 1) + (o.tex?.(x, y) ?? 0); this.s[i] = si; this.t[i] = v; this.id[i] = id; }
    return this;
  }
  /** Something painted on what is there, without an edge of its own: a stripe, a stain, a letter. */
  on(f: F, of: Stuff | null, t: number, o: { rel?: boolean; n?: number } = {}): this { const si = of ? NAMES.indexOf(of) : -1, G = of ? STUFF[of][1] : null; this.scan(f, 0, (x, y, i, d) => { if (this.s[i] < 0 || d > 0) return; if (si >= 0) this.s[i] = si; this.t[i] = (o.rel || !of ? this.t[i] + t : t) + (G ? G(x - 48, y - 48) * (o.n ?? 0.5) : 0); }); return this; }
  /** A line cut into it: dark, with a lit lip below. */
  cut(p: number[], w = 1.3, deep = 2, lip = 1): this { const f = line(p, w); this.on(move(f, 0.9, 1.1), null, lip); return this.on(f, null, -deep); }
  cutBend(p: number[], w = 1.3, deep = 2, lip = 1): this { return this.cut(bend(p), w, deep, lip); }
  /** Single pixels. */
  dots(of: Stuff, t: number, ...p: number[]): this { const si = NAMES.indexOf(of); for (let i = 0; i < p.length; i += 2) { const k = Math.round(p[i + 1]) * this.w + Math.round(p[i]); if (this.s[k] >= 0) { this.s[k] = si; this.t[k] = t; } } return this; }
  /** A glint: a bright little stroke. */
  glint(...p: number[]): this { return this.on(line(p, 1.6), null, 2.4); }
  /** Takes away whatever is inside. */
  out(f: F): this { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (f(x + 0.5, y + 0.5) <= 0) this.s[y * this.w + x] = -1; return this; }
  /** Everything inside gets darker or lighter. */
  shade(f: F, t: number): this { return this.on(f, null, t); }
  /** Something longer, in the middle of a sentence. */
  with(f: (p: this) => unknown): this { f(this); return this; }
  /** Keeps only what is inside. */
  keep(f: F): this { return this.out((x, y) => -f(x, y)); }
  done(o: { /** how thick the line round it is */ line?: number } = {}): Img {
    const { w, h } = this, im = new Img(w, h), on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && this.s[y * w + x] >= 0, col = (i: number) => STUFF[NAMES[this.s[i]]][0][clamp(Math.round(this.t[i]), 0, 6)], mix = (a: number, b: number, t: number) => { const f = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (f(16) << 16) | (f(8) << 8) | f(0); }, L = o.line ?? 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!on(x, y)) { if (!L) continue; const near = on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1); if (near) im.set(x, y, INK); else if (L > 1 && (on(x - 1, y - 1) || on(x + 1, y - 1) || on(x - 1, y + 1) || on(x + 1, y + 1) || on(x, y - 2) || on(x - 2, y))) im.set(x, y, INK); continue; }
      /* whatever lies over it has a line of its own */ const k = this.id[i], e = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { if (!on(x + a, y + b)) return false; const j = this.id[(y + b) * w + x + a]; return j > k && !this.soft.has(j); }); im.set(x, y, e ? mix(STUFF[NAMES[this.s[i]]][0][0], INK, 0.55) : col(i)); } return im;
  }
}

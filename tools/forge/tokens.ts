// A small drawing table for the oddments the quests leave about in the world (trinkets.ts): a few plain shapes, five tones to a colour, with the light from the top left and one
// dark line round everything. The pictures in the riddles and the journal are drawn on a finer one, in pix.ts and pictures.ts.
import { Img, hex } from './core.ts';

const ramp = (s: string) => s.split(' ').map(hex), INK = 0x1a110d;
/** Five tones each, dark to light. */
export const C = {
  wood: ramp('3c2314 5f3a1e 8a582b b47b3e d8a65c'), bark: ramp('2c1d17 46302a 66483b 8a6650 ab8a6c'), straw: ramp('6a4517 976a22 c8963a e6bd5c f8de93'), bread: ramp('6b3413 9a5620 c98439 e6b060 f8d892'), crust: ramp('5a2a10 86461a b06a2a d3904a eebb78'), dough: ramp('a8865a c9a877 e2c99c f1e0bd fbf2dc'),
  brass: ramp('573510 86561a bd8529 e3b24a fbdf8e'), iron: ramp('20232c 373d4a 565f70 8290a2 b9c5d0'), stone: ramp('3c3a44 5a5862 7e7b84 a5a2a6 cbc8c6'), moss: ramp('1e3320 32512c 4d7438 74994a a5bf6c'), leaf: ramp('16381f 27572b 3f7d38 65a64a 9ccb68'), water: ramp('0f2c44 1a4a66 2b7288 4ea3ad 93d6d2'),
  copper: ramp('4a1e10 7c3a1c b0602c d8904a f4c68a'), red: ramp('4a1015 761a1e a72b27 d0493a ee8060'), rose: ramp('5b1f38 8c3657 bf5a7d e28da5 f8c8cf'), blue: ramp('152447 24407a 3966a8 6393c9 a5c6e6'), teal: ramp('0c3236 155055 20777a 44a49f 8fd3c6'), violet: ramp('2a1c4a 46317a 6b51a6 9a82cc cdbde9'), white: ramp('6d6a78 9a97a3 c5c1c6 e6e1de fffaf0'), paper: ramp('7a5c38 a98a5c d3b988 ead9b0 faf0d2'),
  ink: ramp('0c0d14 171a26 262b3b 3d4457 5f687c'), skin: ramp('6e3a26 9b5a3a c8855a e6b084 f7d5b0'), gold: ramp('6a3f08 a46a12 d99b24 f6c94c ffef9e'), ember: ramp('5a1206 9c2c0c dc5a14 fb9b2f ffe08a'), coral: ramp('6a1f2c 9c3840 d06058 ee9078 fcc8a8'), pearl: ramp('6c6a80 9793a8 c4bfcc e7e2e6 ffffff'),
};
export type Hue = keyof typeof C;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

const HUES = Object.keys(C) as Hue[], noise = (x: number, y: number, s: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
/** How far down the screen a metre of ground goes outdoors, and how far across. */
const MX = 44, MY = 16;
export class Token {
  readonly w: number; readonly h: number; private hue: Int8Array; private tone: Float32Array; private id: Int16Array; private shape = 0; private held: string | null = null; constructor(w = 48, h = w) { this.w = w; this.h = h; this.hue = new Int8Array(w * h).fill(-1); this.tone = new Float32Array(w * h); this.id = new Int16Array(w * h); }
  private put(x: number, y: number, c: Hue, t: number) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; this.hue[i] = HUES.indexOf(c); this.tone[i] = t; this.id[i] = this.shape; }
  /** Everything a shape covers, shaded by `tone`. */
  private over(x0: number, y0: number, x1: number, y1: number, c: Hue, inside: (x: number, y: number) => boolean, tone: (x: number, y: number) => number) { if (!this.held) this.shape++; for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) if (inside(x, y)) this.put(x, y, c, tone(x, y)); return this; }
  /** Draws several shapes as one, with no lines between them. */
  one(f: (k: Token) => unknown) { this.shape++; this.held = 'one'; f(this); this.held = null; return this; }
  /** An ellipse, turned by `a` degrees. `flat` takes the roundness out of it. */
  e(cx: number, cy: number, rx: number, ry: number, c: Hue, o: { a?: number; flat?: number; t?: number } = {}) { const a = (o.a ?? 0) * Math.PI / 180, k = Math.cos(a), s = Math.sin(a), R = Math.max(rx, ry) + 1, u = (x: number, y: number) => [((x - cx) * k + (y - cy) * s) / rx, (-(x - cx) * s + (y - cy) * k) / ry], f = o.flat; return this.over(cx - R, cy - R, cx + R, cy + R, c, (x, y) => { const [p, q] = u(x, y); return p * p + q * q <= 1; }, (x, y) => (f !== undefined ? f : (o.t ?? 2.1) - ((x - cx) / Math.max(rx, ry) + (y - cy) / Math.max(rx, ry) * 1.25) * 1.5)); }
  /** A box with its top and left edges lit and the others in shade. */
  r(x: number, y: number, w: number, h: number, c: Hue, o: { t?: number; flat?: boolean } = {}) { const t = o.t ?? 2; return this.over(x, y, x + w - 1, y + h - 1, c, () => true, (X, Y) => (o.flat ? t : X === x || Y === y ? t + 1.4 : X === x + w - 1 || Y === y + h - 1 ? t - 1.2 : t - (Y - y) / h * 0.9 + 0.3)); }
  /** A round bar from one point to another. */
  l(x0: number, y0: number, x1: number, y1: number, w: number, c: Hue, o: { t?: number } = {}) { const L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L; return this.over(Math.min(x0, x1) - w, Math.min(y0, y1) - w, Math.max(x0, x1) + w, Math.max(y0, y1) + w, c, (x, y) => { const d = clamp((x - x0) * ux + (y - y0) * uy, 0, L); return Math.hypot(x - x0 - ux * d, y - y0 - uy * d) <= w / 2 + 0.15; }, (x, y) => { const s = (x - x0) * -uy + (y - y0) * ux, n = (-uy * -0.6 + ux * -0.8) > 0 ? 1 : -1; return (o.t ?? 2) + s * n / Math.max(1, w / 2) * 1.3; }); }
  /** Any straight-sided shape: points one after another. */
  p(q: number[], c: Hue, o: { t?: number; down?: number; side?: number } = {}) { const n = q.length / 2, X = (i: number) => q[(i % n) * 2], Y = (i: number) => q[(i % n) * 2 + 1], xs = Array.from({ length: n }, (_, i) => X(i)), ys = Array.from({ length: n }, (_, i) => Y(i)), y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs); return this.over(x0, y0, x1, y1, c, (x, y) => { let s = false; for (let i = 0, j = n - 1; i < n; j = i++) if (Y(i) > y !== Y(j) > y && x < (X(j) - X(i)) * (y - Y(i)) / (Y(j) - Y(i)) + X(i)) s = !s; return s; }, (x, y) => (o.t ?? 2.4) - ((y - y0) / Math.max(1, y1 - y0) * (o.down ?? 1.1) + (x - x0) / Math.max(1, x1 - x0) * (o.side ?? 0.7) - 0.6)); }
  /** A block on the ground, as the game sees one: its near corner at x, y, `a` metres long to the right and `b` to the left, `h` pixels tall. */
  box(x: number, y: number, a: number, b: number, h: number, c: Hue, o: { t?: number; top?: Hue } = {}) { const t = o.t ?? 2, A = [a * MX, -a * MY], B = [-b * MX, -b * MY]; this.p([x, y, x + B[0], y + B[1], x + B[0], y + B[1] - h, x, y - h], c, { t: t - 0.5, down: 0.8, side: 0 }); this.p([x, y, x + A[0], y + A[1], x + A[0], y + A[1] - h, x, y - h], c, { t: t + 0.35, down: 0.8, side: 0 }); return this.p([x, y - h, x + B[0], y + B[1] - h, x + A[0] + B[0], y + A[1] + B[1] - h, x + A[0], y + A[1] - h], o.top ?? c, { t: t + 1.3, down: 0.3, side: 0.3 }); }
  /** Single pixels, for a glint, a grain or a crumb. */
  d(c: Hue, t: number, ...q: number[]) { for (let i = 0; i < q.length; i += 2) { const k = q[i + 1] * this.w + q[i]; if (this.hue[k] >= 0) { this.hue[k] = HUES.indexOf(c); this.tone[k] = t; } } return this; }
  /** A dark stroke drawn on top: a crack, a seam, a smile. */
  cut(...q: number[]) { return this.pen('ink', 0, ...q); }
  /** A stroke one pixel wide, in any colour, wherever something is already drawn. */
  pen(c: Hue, t: number, ...q: number[]) { for (let i = 0; i + 3 < q.length; i += 2) { const L = Math.ceil(Math.max(Math.abs(q[i + 2] - q[i]), Math.abs(q[i + 3] - q[i + 1]), 1)); for (let k = 0; k <= L; k++) { const x = Math.round(q[i] + (q[i + 2] - q[i]) * k / L), y = Math.round(q[i + 1] + (q[i + 3] - q[i + 1]) * k / L), j = y * this.w + x; if (x >= 0 && x < this.w && y >= 0 && y < this.h && this.hue[j] >= 0) { this.hue[j] = HUES.indexOf(c); this.tone[j] = t; } } } return this; }
  /** Only the top half, or only the bottom half, with a torn edge. */
  cutaway(top: boolean) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const e = 24 + Math.round(Math.sin(x * 1.3) * 1.5); if (top ? y > e : y < e) this.hue[y * this.w + x] = -1; } return this; }
  /** Takes a hole out of whatever is there. */
  hole(cx: number, cy: number, rx: number, ry = rx) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.hue[y * this.w + x] = -1; return this; }
  /** Everything drawn so far gets darker towards the foot, as things do that have stood outside for years. */
  done(o: { grain?: number; line?: number } = {}): Img {
    const { w, h } = this, im = new Img(w, h), on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && this.hue[y * w + x] >= 0, ids = (x: number, y: number) => (on(x, y) ? this.id[y * w + x] : 0), col = (x: number, y: number) => { const i = y * w + x, r = C[HUES[this.hue[i]]], t = this.tone[i] + (o.grain ? (noise(x >> 1, y, 3) * 0.6 + noise(x, y, 9) * 0.4 - 0.5) * o.grain : 0); return r[clamp(Math.round(t), 0, 4)]; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!on(x, y)) { if (o.line !== 0 && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) im.set(x, y, INK); continue; } /* one shape in front of another has a line of its own, softer than the one round the outside */ const i = ids(x, y), edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => ids(x + a, y + b) > i); im.set(x, y, edge ? mixed(col(x, y), INK, 0.66) : col(x, y)); } return im;
  }
}
const mixed = (a: number, b: number, t: number) => { const f = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (f(16) << 16) | (f(8) << 8) | f(0); };

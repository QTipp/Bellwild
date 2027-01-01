// Sprite forge core. Bellwild's sprites are modelled from simple solids, posed on a rig,
// then ray-cast at true sprite resolution with hand-picked colour ramps, inked edges and a
// warm rim light. Nothing here is loaded from outside: every pixel comes from this folder.

export type V = [number, number, number];
export type M = [V, V, V]; // basis columns: local x, y, z axes

export const v = (x: number, y: number, z: number): V => [x, y, z];
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const I: M = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const rx = (a: number): M => [[1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)]];
export const ry = (a: number): M => [[Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]];
export const rz = (a: number): M => [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
export const app = (m: M, p: V): V => [
  m[0][0] * p[0] + m[1][0] * p[1] + m[2][0] * p[2],
  m[0][1] * p[0] + m[1][1] * p[1] + m[2][1] * p[2],
  m[0][2] * p[0] + m[1][2] * p[1] + m[2][2] * p[2]];
export const mm = (a: M, b: M): M => [app(a, b[0]), app(a, b[1]), app(a, b[2])];
/** Basis whose local Y runs from a to b, with local X kept near `side`. */
export const along = (a: V, b: V, side: V = [1, 0, 0]): M => {
  const y = norm(sub(b, a)); let z = cross(side, y); if (len(z) < 1e-4) z = cross([0, 0, 1], y); z = norm(z);
  return [norm(cross(y, z)), y, z];
};

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function hash2(x: number, y: number, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise; `per` makes it tile. */
export function vnoise(x: number, y: number, s = 0, per = 0) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const w = (i: number) => per ? ((i % per) + per) % per : i;
  const u = fx * fx * (3 - 2 * fx), q = fy * fy * (3 - 2 * fy);
  return mix(mix(hash2(w(x0), w(y0), s), hash2(w(x0 + 1), w(y0), s), u), mix(hash2(w(x0), w(y0 + 1), s), hash2(w(x0 + 1), w(y0 + 1), s), u), q);
}
export function fbm(x: number, y: number, s = 0, oct = 4, per = 0) {
  let a = 0.5, t = 0, n = 0; for (let i = 0; i < oct; i++) { t += a * vnoise(x, y, s + i * 17, per); n += a; a *= 0.5; x *= 2; y *= 2; per *= 2; } return t / n;
}

// ---------------------------------------------------------------- materials
export interface Mat { ramp: number[]; emis: boolean; metal: number; w: number; lo: number; hi: number }
export const mats: Mat[] = [];
const matIndex = new Map<string, number>();
export const hex = (h: string) => parseInt(h.replace('#', ''), 16);
export function defMat(name: string, ramp: string, o: Partial<Mat> = {}) {
  const m: Mat = { ramp: ramp.trim().split(/\s+/).map(hex), emis: false, metal: 0, w: 1, lo: 0, hi: 1, ...o };
  if (matIndex.has(name)) mats[matIndex.get(name)!] = m; else { matIndex.set(name, mats.length); mats.push(m); }
}
export const mat = (n: string) => { const i = matIndex.get(n); if (i === undefined) throw new Error('unknown material ' + n); return i; };

// ---------------------------------------------------------------- images
export class Img {
  w: number; h: number; d: Uint8ClampedArray;
  constructor(w: number, h: number, d?: Uint8ClampedArray) { this.w = w; this.h = h; this.d = d ?? new Uint8ClampedArray(w * h * 4); }
  set(x: number, y: number, c: number, a = 255) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4; this.d[i] = c >> 16; this.d[i + 1] = (c >> 8) & 255; this.d[i + 2] = c & 255; this.d[i + 3] = a; }
  get(x: number, y: number) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return -1; const i = (y * this.w + x) * 4; return this.d[i + 3] ? (this.d[i] << 16) | (this.d[i + 1] << 8) | this.d[i + 2] : -1; }
  a(x: number, y: number) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[(y * this.w + x) * 4 + 3]; }
  blend(x: number, y: number, c: number, t: number) { const g = this.get(x | 0, y | 0); if (g < 0) return; this.set(x, y, mixc(g, c, t)); }
  blit(o: Img, dx: number, dy: number, flip = false) {
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const i = (y * o.w + (flip ? o.w - 1 - x : x)) * 4; const a = o.d[i + 3]; if (!a) continue; const X = dx + x, Y = dy + y; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; const j = (Y * this.w + X) * 4;
      if (a === 255 || !this.d[j + 3]) { this.d[j] = o.d[i]; this.d[j + 1] = o.d[i + 1]; this.d[j + 2] = o.d[i + 2]; this.d[j + 3] = Math.max(a, this.d[j + 3]); }
      else { const t = a / 255; for (let k = 0; k < 3; k++) this.d[j + k] = this.d[j + k] * (1 - t) + o.d[i + k] * t; this.d[j + 3] = 255; } }
  }
  scale(n: number) { const o = new Img(this.w * n, this.h * n); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const i = (((y / n) | 0) * this.w + ((x / n) | 0)) * 4, j = (y * o.w + x) * 4; for (let k = 0; k < 4; k++) o.d[j + k] = this.d[i + k]; } return o; }
  fill(c: number) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.set(x, y, c); return this; }
  crop(x0: number, y0: number, w: number, h: number) { const o = new Img(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + x0, Y = y + y0; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; const i = (Y * this.w + X) * 4, j = (y * w + x) * 4; for (let k = 0; k < 4; k++) o.d[j + k] = this.d[i + k]; } return o; }
  bounds() { let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.d[(y * this.w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? { x: 0, y: 0, w: 1, h: 1 } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; }
}
export const mixc = (a: number, b: number, t: number) => { const r = mix(a >> 16, b >> 16, t), g = mix((a >> 8) & 255, (b >> 8) & 255, t), l = mix(a & 255, b & 255, t); return (Math.round(clamp(r, 0, 255)) << 16) | (Math.round(clamp(g, 0, 255)) << 8) | Math.round(clamp(l, 0, 255)); };
export const scalec = (a: number, s: number) => mixc(0, a, s);
export const rampAt = (r: number[], t: number) => r[clamp(Math.floor(t * r.length), 0, r.length - 1)];

// ---------------------------------------------------------------- the renderer
/** Pattern hook: u,v,w are local coordinates in -1..1 on the solid. Return a tone shift and/or a material swap. */
export type Pat = (u: number, v: number, w: number) => { t?: number; m?: number } | null;
export interface Opt { R?: M; round?: number; pat?: Pat; w?: number; part?: number; t?: number; flat?: number; noShadow?: boolean; lit?: boolean }
interface Prim { k: number; m: number; part: number; a: V; b: V; ra: number; rb: number; R: M; h: V; round: number; c: V; br: number; pat?: Pat; w: number; t: number; flat: number; ns: boolean; lit: boolean }

const LIGHT = norm([-0.55, 0.75, 0.62]);
const HALF = norm(add(LIGHT, [0, 0, 1]));

function sdf(p: Prim, x: number, y: number, z: number): number {
  if (p.k === 0) { // tapered capsule
    const a = p.a, b = p.b, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
    const bb = bx * bx + by * by + bz * bz, t = bb < 1e-6 ? 0 : clamp((px * bx + py * by + pz * bz) / bb);
    return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (p.ra + (p.rb - p.ra) * t);
  }
  const dx = x - p.c[0], dy = y - p.c[1], dz = z - p.c[2], R = p.R;
  const lx = dx * R[0][0] + dy * R[0][1] + dz * R[0][2], ly = dx * R[1][0] + dy * R[1][1] + dz * R[1][2], lz = dx * R[2][0] + dy * R[2][1] + dz * R[2][2];
  if (p.k === 1) { // ellipsoid
    const h = p.h, ax = lx / h[0], ay = ly / h[1], az = lz / h[2], k0 = Math.hypot(ax, ay, az), k1 = Math.hypot(ax / h[0], ay / h[1], az / h[2]);
    return k1 < 1e-6 ? -Math.min(h[0], h[1], h[2]) : k0 * (k0 - 1) / k1;
  }
  if (p.k === 2) { // rounded box; ra/rb taper x along y
    const s = p.ra === p.rb ? 1 : mix(p.ra, p.rb, clamp((ly / p.h[1] + 1) / 2));
    const qx = Math.abs(lx) - p.h[0] * s + p.round, qy = Math.abs(ly) - p.h[1] + p.round, qz = Math.abs(lz) - p.h[2] + p.round;
    return (Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - p.round) * (s === 1 ? 1 : 0.8);
  }
  if (p.k === 3) { // cylinder / cone frustum, axis local y
    const s = mix(p.ra, p.rb, clamp((ly / p.h[1] + 1) / 2));
    const qx = Math.hypot(lx / 1, lz * (p.h[0] / p.h[2])) - p.h[0] * s + p.round, qy = Math.abs(ly) - p.h[1] + p.round;
    return (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - p.round) * (p.ra === p.rb ? 1 : 0.8);
  }
  // torus, axis local y
  const q = Math.hypot(lx, lz) - p.h[0]; return Math.hypot(q, ly) - p.ra;
}

export interface RenderOpt { outline?: number | null; rim?: number; rimMix?: number; ss?: number; shadow?: boolean; ink?: boolean; cover?: number; grain?: number; inkZ?: number }

export class Frame {
  W: number; H: number; ox: number; oy: number; S: number; view: M; prims: Prim[] = []; part = 0;
  stack: { R: M; t: V }[] = [{ R: I, t: [0, 0, 0] }];
  /** ox, oy: pivot pixel. dir: 0..7, 0 faces the viewer and 2 faces screen right. pitch: camera tilt in radians. */
  constructor(W: number, H: number, ox: number, oy: number, dir = 0, pitch = 0.42, S = 1) {
    this.W = W; this.H = H; this.ox = ox; this.oy = oy; this.S = S;
    this.view = mm(rx(pitch), ry(dir * Math.PI / 4));
  }
  push(t: V, R: M = I) { const c = this.stack[this.stack.length - 1]; this.stack.push({ R: mm(c.R, R), t: add(c.t, app(c.R, t)) }); return this; }
  pop() { this.stack.pop(); return this; }
  group(t: V, R: M, f: () => void) { this.push(t, R); f(); this.pop(); }
  headAt: V | null = null; headK = 1; private hk() { return this.headAt && (this.part === 2 || this.part === 12) ? this.headK : 1; }
  pt(p: V): V { const k = this.hk(); if (k !== 1) p = add(this.headAt!, mul(sub(p, this.headAt!), k)); const c = this.stack[this.stack.length - 1]; return mul(app(this.view, add(c.t, app(c.R, p))), this.S); }
  basis(R: M): M { const c = this.stack[this.stack.length - 1]; return mm(this.view, mm(c.R, R)); }
  private put(k: number, m: string | number, c: V, br: number, o: Opt, e: Partial<Prim>) {
    this.prims.push({ k, m: typeof m === 'string' ? mat(m) : m, part: o.part ?? this.part, a: c, b: c, ra: 1, rb: 1, R: I, h: [1, 1, 1], round: (o.round ?? 0) * this.S, c, br, pat: o.pat, w: o.w ?? 1, t: o.t ?? 0, flat: o.flat ?? 0, ns: !!o.noShadow, lit: !!o.lit, ...e });
  }
  cap(a: V, b: V, ra: number, rb: number, m: string, o: Opt = {}) {
    const A = this.pt(a), B = this.pt(b), s = this.S * this.hk(); ra *= s; rb *= s;
    this.put(0, m, mix3(A, B, 0.5), len(sub(A, B)) / 2 + Math.max(ra, rb), o, { a: A, b: B, ra, rb, R: along(A, B) });
  }
  ball(c: V, r: number, m: string, o: Opt = {}) { this.ell(c, [r, r, r], m, o); }
  ell(c: V, r: V, m: string, o: Opt = {}) { const h = mul(r, this.S * this.hk()); this.put(1, m, this.pt(c), Math.max(h[0], h[1], h[2]), o, { h, R: this.basis(o.R ?? I) }); }
  box(c: V, h: V, m: string, o: Opt & { taper?: [number, number] } = {}) { const H = mul(h, this.S * this.hk()), t = o.taper ?? [1, 1]; this.put(2, m, this.pt(c), Math.hypot(H[0] * Math.max(t[0], t[1]), H[1], H[2]), o, { h: H, R: this.basis(o.R ?? I), ra: t[0], rb: t[1] }); }
  /** Cylinder or cone. Axis is local Y. h = [radius x, half height, radius z]. */
  cyl(c: V, h: V, m: string, o: Opt & { taper?: [number, number] } = {}) { const H = mul(h, this.S * this.hk()), t = o.taper ?? [1, 1]; this.put(3, m, this.pt(c), Math.hypot(Math.max(H[0], H[2]) * Math.max(t[0], t[1]), H[1]), o, { h: H, R: this.basis(o.R ?? I), ra: t[0], rb: t[1] }); }
  tor(c: V, R0: number, r: number, m: string, o: Opt = {}) { this.put(4, m, this.pt(c), (R0 + r) * this.S * this.hk(), o, { h: [R0 * this.S * this.hk(), 0, 0], ra: r * this.S * this.hk(), R: this.basis(o.R ?? I) }); }
  /** Flat cloth panel from a to b. */
  rib(a: V, b: V, side: V, wa: number, wb: number, th: number, m: string, o: Opt = {}) {
    const R = along(a, b, side), l = len(sub(b, a)) / 2 + th * 0.5, w = Math.max(wa, wb);
    this.box(mix3(a, b, 0.5), [w, l, th], m, { round: th * 0.8, ...o, R, taper: [wa / w, wb / w] });
  }
  chain(pts: V[], r0: number, r1: number, m: string, o: Opt = {}) { for (let i = 0; i < pts.length - 1; i++) { const n = pts.length - 1; this.cap(pts[i], pts[i + 1], mix(r0, r1, i / n), mix(r0, r1, (i + 1) / n), m, o); } }

  render(o: RenderOpt = {}): Img {
    const ss = o.ss ?? 3, W = this.W * ss, H = this.H * ss, P = this.prims;
    const zb = new Float32Array(W * H).fill(-1e9), id = new Int16Array(W * H).fill(-1);
    for (let pi = 0; pi < P.length; pi++) {
      const p = P[pi], x0 = Math.max(0, Math.floor((p.c[0] - p.br + this.ox) * ss)), x1 = Math.min(W - 1, Math.ceil((p.c[0] + p.br + this.ox) * ss));
      const y0 = Math.max(0, Math.floor((this.oy - p.c[1] - p.br) * ss)), y1 = Math.min(H - 1, Math.ceil((this.oy - p.c[1] + p.br) * ss));
      const zn = p.c[2] - p.br, zf = p.c[2] + p.br, br2 = p.br * p.br;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = (x + 0.5) / ss - this.ox, Y = this.oy - (y + 0.5) / ss, qx = X - p.c[0], qy = Y - p.c[1], q = br2 - qx * qx - qy * qy; if (q < 0) continue;
        const i = y * W + x, cur = zb[i]; let z = p.c[2] + Math.sqrt(q) + 0.01; if (z < cur) continue; if (z > zf + 0.02) z = zf;
        for (let s = 0; s < 26; s++) { const d = sdf(p, X, Y, z); if (d < 0.03) { if (z > cur) { zb[i] = z; id[i] = pi; } break; } z -= Math.max(d, 0.05); if (z < cur || z < zn) break; }
      }
    }
    return this.shade(zb, id, ss, o);
  }

  private shade(zb: Float32Array, id: Int16Array, ss: number, o: RenderOpt): Img {
    const { W, H, prims: P } = this, SW = W * ss, out = new Img(W, H), n2 = ss * ss, need = Math.max(1, Math.round(n2 * (o.cover ?? 0.42)));
    const M = new Int16Array(W * H).fill(-1), T = new Float32Array(W * H), Z = new Float32Array(W * H).fill(-1e9), PT = new Int16Array(W * H).fill(-1);
    const tone = new Float32Array(n2), mt = new Int16Array(n2), wt = new Float32Array(n2);
    const e = 0.12;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let cnt = 0, big = 0;
      for (let k = 0; k < n2; k++) {
        const sx = x * ss + (k % ss), sy = y * ss + ((k / ss) | 0), i = sy * SW + sx, pi = id[i]; mt[k] = -1; if (pi < 0) continue;
        const p = P[pi], X = (sx + 0.5) / ss - this.ox, Y = this.oy - (sy + 0.5) / ss, z = zb[i]; cnt++; if (p.w > 1) big = Math.max(big, p.w);
        let nx = sdf(p, X + e, Y, z) - sdf(p, X - e, Y, z), ny = sdf(p, X, Y + e, z) - sdf(p, X, Y - e, z), nz = sdf(p, X, Y, z + e) - sdf(p, X, Y, z - e);
        const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        let m = p.m, t = 0; const md = mats[m];
        if (md.emis) t = 0.12 + 0.72 * nz * nz; else {
          const nl = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
          t = 0.2 + 0.62 * nl + 0.1 * ny; if (md.metal) { const h = Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]); t = mix(t, t * 0.8 - 0.05, md.metal) + md.metal * 0.62 * Math.pow(h, 14); }
          t = mix(t, 0.5, p.flat);
        }
        t += p.t;
        if (p.pat) { const dx = X - p.c[0], dy = Y - p.c[1], dz = z - p.c[2], R = p.R; const h: V = p.k === 0 ? [Math.max(p.ra, p.rb), p.br, Math.max(p.ra, p.rb)] : p.h;
          const r = p.pat((dx * R[0][0] + dy * R[0][1] + dz * R[0][2]) / h[0], (dx * R[1][0] + dy * R[1][1] + dz * R[1][2]) / h[1], (dx * R[2][0] + dy * R[2][1] + dz * R[2][2]) / h[2]);
          if (r) { if (r.t) t += r.t; if (r.m !== undefined && r.m >= 0) m = r.m; } }
        mt[k] = m; tone[k] = t; wt[k] = p.w * mats[m].w;
      }
      if (cnt < need && !(big > 1 && cnt >= Math.max(1, Math.round(n2 * 0.2)))) continue;
      let bm = -1, bw = 0; for (let k = 0; k < n2; k++) if (mt[k] >= 0) { let w = 0; for (let j = 0; j < n2; j++) if (mt[j] === mt[k]) w += wt[j]; if (w > bw) { bw = w; bm = mt[k]; } }
      let t = 0, c = 0, z = -1e9, pp = -1; for (let k = 0; k < n2; k++) if (mt[k] === bm) { const i = (y * ss + ((k / ss) | 0)) * SW + x * ss + (k % ss); t += tone[k]; c++; if (zb[i] > z) { z = zb[i]; pp = id[i]; } }
      const i = y * W + x; M[i] = bm; T[i] = t / c; Z[i] = z; PT[i] = pp;
    }
    // self shadow: march each pixel toward the light through every solid's bounds
    if (o.shadow !== false) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (M[i] < 0 || mats[M[i]].emis || P[PT[i]].lit) continue; const X = x + 0.5 - this.ox, Y = this.oy - y - 0.5, Z0 = Z[i], self = P[PT[i]].part; let hit = false;
      for (let q = 0; q < P.length && !hit; q++) { const p = P[q]; if (p.part === self || p.ns || mats[p.m].emis) continue; const dx = p.c[0] - X, dy = p.c[1] - Y, dz = p.c[2] - Z0, b = dx * LIGHT[0] + dy * LIGHT[1] + dz * LIGHT[2]; if (b < 0) continue; const d2 = dx * dx + dy * dy + dz * dz - b * b; if (d2 > p.br * p.br) continue;
        const hc = Math.sqrt(p.br * p.br - d2); let t = Math.max(0.8, b - hc); const end = b + hc; for (let s = 0; s < 12 && t < end; s++) { const d = sdf(p, X + LIGHT[0] * t, Y + LIGHT[1] * t, Z0 + LIGHT[2] * t); if (d < 0.05) { hit = true; break; } t += Math.max(d, 0.2); } }
      if (hit) T[i] = T[i] * 0.66;
    }
    const S = this.S, inkZ = o.inkZ ?? 1.5 * S, at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x);
    const rimC = o.rim ?? 0xffb765, rimK = o.rimMix ?? 0.34;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (M[i] < 0) continue; const m = mats[M[i]]; let t = m.lo + clamp(T[i], 0, 0.999) * (m.hi - m.lo), lvl = clamp(Math.floor(t * m.ramp.length), 0, m.ramp.length - 1);
      if (o.ink !== false && !m.emis) { // interior ink where one part passes in front of another
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = at(x + dx, y + dy); if (j >= 0 && M[j] >= 0 && Z[j] - Z[i] > inkZ && P[PT[j]].part !== P[PT[i]].part) { lvl = Math.max(0, lvl - (dy < 0 ? 2 : 1)); break; } }
      }
      let c = m.ramp[lvl]; if (o.grain && !m.emis) c = scalec(c, 1 + (hash2(x, y, 9) - 0.5) * o.grain);
      if (!m.emis && rimK > 0) { const L = at(x - 1, y), U = at(x, y - 1), Rr = at(x + 1, y); const open = (j: number) => j < 0 || M[j] < 0; if (open(U) || (open(L) && !open(at(x - 1, y + 1)))) c = mixc(c, rimC, rimK); else if (open(Rr)) c = mixc(c, rimC, rimK * 0.35); }
      out.set(x, y, c);
    }
    const ol = o.outline === undefined ? 0x0a1014 : o.outline;
    if (ol !== null) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (M[y * W + x] >= 0) continue; let near = -1; for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const j = at(x + dx, y + dy); if (j >= 0 && M[j] >= 0) { near = M[j]; if (!mats[near].emis) break; } } if (near >= 0) { const m = mats[near]; out.set(x, y, m.emis ? mixc(m.ramp[0], ol, 0.4) : mixc(m.ramp[0], ol, 0.72)); } }
    return out;
  }
}

/** Two-bone reach. Returns the middle joint and the clamped end. */
export function reach(a: V, target: V, l1: number, l2: number, pole: V): { mid: V; end: V } {
  let d = sub(target, a), L = len(d); const mx = l1 + l2 - 0.05, mn = Math.abs(l1 - l2) + 0.05; if (L < 1e-3) { d = [0, -1, 0]; L = 1; }
  const u = mul(d, 1 / L); L = clamp(L, mn, mx); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let p = sub(pole, mul(u, dot(pole, u))); p = len(p) < 1e-4 ? norm(cross(u, [1, 0, 0])) : norm(p);
  return { mid: add(add(a, mul(u, x)), mul(p, h)), end: add(a, mul(u, L)) };
}

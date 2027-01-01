// Animates figures lifted from the brief's paintings. Each figure is a handful of parts with joints; a pose turns
// and shifts them, then the result is averaged down to game size, so edges stay clean without smearing the drawing.
import { readFileSync } from 'node:fs';
import { Img } from './core.ts';
import { loadPNG } from './png.ts';

export interface PartP { a?: number; x?: number; y?: number; sx?: number; sy?: number; hide?: boolean }
export interface Pose { a?: number; x?: number; y?: number; sx?: number; sy?: number; at?: [number, number]; p?: Record<string, PartP> }
export interface Part { n: string; img: Img; x: number; y: number; px: number; py: number; a0?: number; s0?: number }
export interface Fig { parts: Part[]; foot: [number, number]; faces: 1 | -1 } // faces: 1 looks right on screen, -1 looks left
export interface Shot { img: Img; px: number; py: number }
type RGB3 = [number, number, number];

const DIR = 'art/cutouts/'; let RIGS: Record<string, { parts: { n: string; x: number; y: number; px: number | null; py: number | null }[]; foot: [number, number] }> | null = null; const cache = new Map<string, Fig>();
export function fig(name: string, faces: 1 | -1): Fig { const k = `${name}:${faces}`; let f = cache.get(k); if (!f) { RIGS ??= JSON.parse(readFileSync(`${DIR}rigs.json`, 'utf8')); const r = RIGS![name]; f = { faces, foot: r.foot, parts: r.parts.map(p => ({ n: p.n, img: loadPNG(`${DIR}parts/${name}-${p.n}.png`), x: p.x, y: p.y, px: p.px ?? r.foot[0], py: p.py ?? r.foot[1] })) }; cache.set(k, f); } return f; }
/** Copies a figure with every pixel passed through `f`. */
export function recolour(g: Fig, f: (c: RGB3, x: number, y: number, part: string) => RGB3 | null, only?: string[]): Fig { return { ...g, parts: g.parts.map(p => { if (only && !only.includes(p.n)) return p; const im = new Img(p.img.w, p.img.h); im.d.set(p.img.d); for (let i = 0; i < im.w * im.h; i++) { const j = i * 4; if (!im.d[j + 3]) continue; const o = f([im.d[j], im.d[j + 1], im.d[j + 2]], i % im.w + p.x, Math.floor(i / im.w) + p.y, p.n); if (!o) im.d[j + 3] = 0; else for (let c = 0; c < 3; c++) im.d[j + c] = Math.max(0, Math.min(255, o[c])); } return { ...p, img: im }; }) }; }
export const lum = (c: RGB3) => (Math.max(...c) * 0.6 + (c[0] + c[1] + c[2]) / 3 * 0.4) / 255;
export const ramp = (stops: RGB3[], t: number): RGB3 => { const u = Math.max(0, Math.min(0.9999, t)) * (stops.length - 1), i = Math.floor(u), k = u - i; return [0, 1, 2].map(c => stops[i][c] + (stops[i + 1][c] - stops[i][c]) * k) as RGB3; };
/** Adds a part (often borrowed from another figure) at a native-pixel position, with its own turn and size. */
export function attach(g: Fig, n: string, img: Img, x: number, y: number, o: { px?: number; py?: number; before?: string; a0?: number; s0?: number } = {}): Fig { const p: Part = { n, img, x, y, px: o.px ?? x + img.w / 2, py: o.py ?? y + img.h / 2, a0: o.a0, s0: o.s0 }, i = o.before ? g.parts.findIndex(q => q.n === o.before) : g.parts.length; const parts = g.parts.slice(); parts.splice(i < 0 ? parts.length : i, 0, p); return { ...g, parts }; }
export const without = (g: Fig, ...n: string[]): Fig => ({ ...g, parts: g.parts.filter(p => !n.includes(p.n)) }); export const partOf = (g: Fig, n: string) => g.parts.find(p => p.n === n)!;
export function crop(im: Img, x: number, y: number, w: number, h: number) { return im.crop(x, y, w, h); }
export function blank(w: number, h: number, f: (x: number, y: number) => [number, number, number, number] | null) { const im = new Img(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y); if (c) im.d.set(c, (y * w + x) * 4); } return im; }

interface Mx { a: number; b: number; c: number; d: number; e: number; f: number } // x' = a x + c y + e, y' = b x + d y + f
const mul = (m: Mx, n: Mx): Mx => ({ a: m.a * n.a + m.c * n.b, b: m.b * n.a + m.d * n.b, c: m.a * n.c + m.c * n.d, d: m.b * n.c + m.d * n.d, e: m.a * n.e + m.c * n.f + m.e, f: m.b * n.e + m.d * n.f + m.f });
const about = (px: number, py: number, deg: number, sx: number, sy: number, x: number, y: number): Mx => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return { a: c * sx, b: s * sx, c: -s * sy, d: c * sy, e: px + x - (c * sx * px - s * sy * py), f: py + y - (s * sx * px + c * sy * py) }; };
const inv = (m: Mx): Mx => { const k = m.a * m.d - m.b * m.c; return { a: m.d / k, b: -m.b / k, c: -m.c / k, d: m.a / k, e: (m.c * m.f - m.d * m.e) / k, f: (m.b * m.e - m.a * m.f) / k }; };
/** Draws one pose. `scale` is output pixels per painted pixel; `side` 1 faces right, -1 faces left. */
export function render(g: Fig, P: Pose = {}, scale = 0.62, side: 1 | -1 = 1, sharp = 0.55): Shot {
  const W = about(P.at?.[0] ?? g.foot[0], P.at?.[1] ?? g.foot[1], P.a ?? 0, P.sx ?? 1, P.sy ?? 1, P.x ?? 0, P.y ?? 0), flip = side !== g.faces ? -1 : 1, V: Mx = { a: scale * flip, b: 0, c: 0, d: scale, e: -g.foot[0] * scale * flip, f: -g.foot[1] * scale };
  const L: { m: Mx; p: Part }[] = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of g.parts) { const q = P.p?.[p.n] ?? {}; if (q.hide) continue; const s0 = p.s0 ?? 1, M = mul(V, mul(W, about(p.px, p.py, (q.a ?? 0) + (p.a0 ?? 0), (q.sx ?? 1) * s0, (q.sy ?? 1) * s0, q.x ?? 0, q.y ?? 0))); for (const [cx, cy] of [[p.x, p.y], [p.x + p.img.w, p.y], [p.x, p.y + p.img.h], [p.x + p.img.w, p.y + p.img.h]]) { const X = M.a * cx + M.c * cy + M.e, Y = M.b * cx + M.d * cy + M.f; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } L.push({ m: inv(M), p }); }
  x0 = Math.floor(x0) - 1; y0 = Math.floor(y0) - 1; const w = Math.ceil(x1) + 1 - x0, h = Math.ceil(y1) + 1 - y0, im = new Img(w, h), Q = scale > 0.9 ? 3 : 4, col = new Float32Array(w * h * 3), cov = new Float32Array(w * h); L.reverse();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 0, gg = 0, b = 0, n = 0; for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const X = x + x0 + (i + 0.5) / Q, Y = y + y0 + (j + 0.5) / Q; for (const { m, p } of L) { const u = Math.floor(m.a * X + m.c * Y + m.e) - p.x, v = Math.floor(m.b * X + m.d * Y + m.f) - p.y; if (u < 0 || v < 0 || u >= p.img.w || v >= p.img.h) continue; const k = (v * p.img.w + u) * 4; if (p.img.d[k + 3] < 128) continue; r += p.img.d[k]; gg += p.img.d[k + 1]; b += p.img.d[k + 2]; n++; break; } } const o = y * w + x; cov[o] = n / (Q * Q); if (n) { col[o * 3] = r / n; col[o * 3 + 1] = gg / n; col[o * 3 + 2] = b / n; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * w + x; if (cov[o] < 0.5) continue; for (let c = 0; c < 3; c++) { let s = 0, n = 0; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const q = o + dx + dy * w; if (x + dx < 0 || y + dy < 0 || x + dx >= w || y + dy >= h || cov[q] < 0.5) continue; s += col[q * 3 + c]; n++; } const v = col[o * 3 + c]; im.d[o * 4 + c] = Math.max(0, Math.min(255, n ? v + (v - s / n) * sharp : v)); } im.d[o * 4 + 3] = 255; }
  return { img: im, px: -x0, py: -y0 };
}
/** The classic idle: everything above the waist settles by a pixel. Nothing is resampled. */
export function breathe(s: Shot, waist: number, d: number): Shot { if (!d) return s; const { img, px, py } = s, cut = Math.round(py - waist), o = new Img(img.w, img.h + 1); for (let y = 0; y < img.h; y++) { const t = y < cut ? y + d : y; if (y < cut && t >= cut) continue; for (let x = 0; x < img.w; x++) { const i = (y * img.w + x) * 4; if (img.d[i + 3]) o.d.set(img.d.subarray(i, i + 4), (t * img.w + x) * 4); } } return { img: o, px, py }; }

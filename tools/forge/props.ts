// Scenery sprites. Modelled in metres on the world axes (x runs down-right on screen, z down-left)
// and rendered at the game's 2:1 view, so they sit flush with floors and walls.
import { Frame, Img, type V, add, mul, sub, norm, along, rng, hash2, mix, len, fbm } from './core.ts';
import { stamp, FLOWER, LEAVES, PETAL, finish, apple } from './flora.ts';

export const SM = 62.225; const PITCH = Math.PI / 6; export const PPM_UP = 53.9;
export interface PropCel { img: Img; px: number; py: number }
type Draw = (f: Frame) => void;
/** turn 0: faces +z (down-left). turn 1: faces +x (down-right). */
export function make(w: number, h: number, draw: Draw, turn = 0, o: { below?: number; rim?: number; grain?: number; ink?: number; ss?: number; /** pixels up the screen per metre of ground */ my?: number } = {}): PropCel {
  const W = Math.ceil(w * SM) + 12, H = Math.ceil((h + 0.5 + w * 0.22) * SM) + 12, oy = H - Math.ceil((o.below ?? 0.5) * SM) - 4, f = new Frame(W, H, W >> 1, oy, 7 + turn * 2, o.my ? Math.asin(o.my / 44) : PITCH, SM); draw(f);
  return { img: f.render({ inkZ: o.ink ?? 5, rimMix: o.rim ?? 0.24, grain: o.grain ?? 0.1, ss: o.ss ?? 2, cover: 0.5 }), px: W >> 1, py: oy };
}
const noise = (k: number, a: number, s = 1) => (u: number, v: number, w: number) => ({ t: (fbm(u * k + 9 * s, v * k + w * k * 0.7 + 5, s, 3) - 0.5) * a });
const T: any = { noShadow: true };
const rope = (f: Frame, a: V, b: V, sag: number, r = 0.035, n = 9) => { let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q: V = [mix(a[0], b[0], t), mix(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, mix(a[2], b[2], t)]; f.cap(p, q, r, r, 'rope', { w: 2, t: i % 2 ? 0.1 : -0.06, ...T }); p = q; } };
const tassel = (f: Frame, p: V, s = 1) => { f.ball(p, 0.05 * s, 'gold', { w: 2, ...T }); f.cap(add(p, [0, -0.05 * s, 0]), add(p, [0, -0.22 * s, 0]), 0.045 * s, 0.075 * s, 'rope', { w: 2, ...T }); };
/** Flowers pinned onto a finished sprite, for vines and window boxes. */
export function flowers(c: PropCel, pts: [number, number, number][], kind: keyof typeof PETAL, seed = 1, leaf = 0.5): PropCel { const im = new Img(c.img.w, c.img.h, c.img.d.slice()), r = rng(seed); const L = [0x0b1710, 0x14281a, 0x223f21, 0x37592a, 0x547a34, 0x7a9f45]; for (const pass of [0, 1]) for (const [x, y, s] of pts) for (let i = 0; i < s * (pass ? 0.5 : 1); i++) { const a = r() * 6.283, d = Math.sqrt(r()) * Math.sqrt(s) * 2.1, X = c.px + x * SM + Math.cos(a) * d * 1.2, Y = c.py - y * SM + Math.sin(a) * d * 0.8, l = 0.55 - Math.cos(a) * 0.12 - Math.sin(a) * 0.2; if (!pass) stamp(im, LEAVES[(r() * LEAVES.length) | 0], X, Y, L, l * 0.8 * leaf * 2); else stamp(im, FLOWER[(r() * 3) | 0], X - 2, Y - 2, PETAL[kind], l + 0.12); } return { ...c, img: finish(im, 0, 0, 0x0b0c10, 0).img }; }

/** Two metres of red cord along either axis, hung between posts on a floor seen at a given angle. */
void apple; void norm; void along; void mul; void sub; void len; void hash2;

/** Things a boss fight leans on: the Index's mirrors and the bell's red cords. Stored beside the boss so they load together. */
export function bossProps(act: number): { name: string; img: Img; px: number; py: number }[] {
  const out: { name: string; img: Img; px: number; py: number }[] = [], add2 = (name: string, c: PropCel) => out.push({ name, ...c });
  if (act === 3) {
    const frame = (f: Frame) => { f.box([0, 0.08, 0], [0.62, 0.08, 0.26], 'gold', { round: 0.04, pat: noise(4, 0.2) }); for (const s of [-1, 1]) { f.cap([s * 0.56, 0.14, 0], [s * 0.56, 1.62, 0], 0.07, 0.06, 'gold'); f.ball([s * 0.56, 1.7, 0], 0.1, 'gold'); f.cap([s * 0.56, 0.2, 0], [s * 0.34, 0.12, 0.2], 0.05, 0.04, 'gold'); } for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; f.ball([Math.cos(a) * 0.54, 1.6 + Math.sin(a) * 0.52, 0], 0.085, 'gold', { t: i % 2 ? 0.08 : 0 }); } f.ball([0, 2.2, 0], 0.13, 'rope', { w: 2 }); };
    add2('mirror/stand/S/0', make(1.7, 2.3, f => { frame(f); f.box([0, 0.86, 0], [0.5, 0.7, 0.03], 'glass', { w: 2, noShadow: true, pat: (u: number, v: number) => ({ t: 0.16 * Math.sin(u * 5 - v * 7) + (Math.abs(u * 1.2 - v * 0.8 + 0.3) < 0.14 ? 0.3 : 0) }) }); f.ell([0, 1.56, 0], [0.5, 0.5, 0.03], 'glass', { w: 2, noShadow: true, pat: (u: number, v: number) => ({ t: 0.14 * Math.sin(u * 5 - v * 6) + 0.05 }) }); }));
    add2('mirror/dead/S/0', make(1.9, 2.3, f => { frame(f); const r = rng(5); for (let i = 0; i < 11; i++) { const x = (r() - 0.5) * 1.5, z = (r() - 0.2) * 0.9; f.box([x, 0.03, z], [0.05 + r() * 0.08, 0.02, 0.04 + r() * 0.07], 'glass', { w: 2, t: r() * 0.2, noShadow: true }); } for (const [x, y] of [[-0.42, 0.4], [0.44, 0.7], [-0.4, 1.3], [0.36, 0.3]]) f.box([x, y, 0], [0.09, 0.16, 0.02], 'glass', { w: 2, noShadow: true }); }));
  }
  if (act === 4) {
    const ring = (f: Frame) => { f.box([0, 0.05, 0], [0.3, 0.05, 0.3], 'iron', { round: 0.03 }); f.tor?.([0, 0.2, 0], 0.16, 0.045, 'iron'); f.ball([0, 0.16, 0], 0.13, 'gold'); };
    const strand = (f: Frame, h: number) => { for (let k = 0; k < 2; k++) { let p: V | null = null; const n = Math.ceil(h * 12); for (let i = 0; i <= n; i++) { const a = i * 0.62 + k * Math.PI, q: V = [Math.cos(a) * 0.055, 0.2 + i / n * h, Math.sin(a) * 0.055]; if (p) f.cap(p, q, 0.075, 0.075, 'rope', { t: k ? 0.06 : -0.02 }); p = q; } } };
    add2('cord/stand/S/0', make(1.1, 4.4, f => { ring(f); strand(f, 4.2); for (const y of [0.9, 2.3]) { f.ball([0, y, 0], 0.17, 'rope', { t: 0.05 }); f.cyl([0, y + 0.15, 0], [0.12, 0.03, 0.12], 'gold'); tassel(f, [0.16, y - 0.06, 0.1], 1.5); } }));
    add2('cord/dead/S/0', make(1.4, 1.4, f => { ring(f); strand(f, 0.6); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; f.cap([0, 0.76, 0], [Math.cos(a) * 0.22, 0.86 + (i % 2) * 0.12, Math.sin(a) * 0.22], 0.03, 0.012, 'rope'); } rope(f, [0.3, 0.06, 0.2], [0.62, 0.05, 0.4], 0, 0.07, 5); }));
  }
  return out;
}

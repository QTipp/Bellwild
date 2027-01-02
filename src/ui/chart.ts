// The chart of a zone, drawn at the game's own angle: up on the chart is up on the screen. The round one in the corner and the big one in the book are the same drawing.
import MARKS from '../../assets/ui/marks.json' with { type: 'json' };
import FLOOR from '../../assets/sprites/floor.json' with { type: 'json' };
import { h } from './dom.ts';
import { image } from '../render/assets.ts';
import { MX, tiltOf } from '../core/view.ts';
import { Rng, clamp, hashStr } from '../core/util.ts';
import { floorIn, type Floor, type RoomDef } from '../sim/level.ts';
import { BUILDS, PIECES } from '../sim/pieces.ts';

/** Chart pixels for one metre across the screen. */
const PX = 4, EDGE = 8, INK = '#24150d';
type P = [number, number]; export type Mark = keyof typeof MARKS.frames;
/** What each ground looks like on the chart: the floor's own colour, lifted. tools/art.ts takes both from the drawing. */
const TONES = FLOOR.tones as unknown as Record<string, [string, string]>;
/** The two slopes of each kind of roof: the far one, and the near one that catches the light. */
const ROOFS: Record<string, [string, string]> = { roofteal: ['#35606a', '#548b95'], roofrust: ['#85402e', '#b96247'], roofslate: ['#45486e', '#686c9a'], roofthatch: ['#94713a', '#c79f58'], roofiron: ['#51495a', '#766c7c'], roofgreen: ['#466350', '#6b8d73'], rooflead: ['#6c6a79', '#9592a4'] };
const ring = (f: Floor): P[] => { if ('r' in f) return [[f.r[0], f.r[1]], [f.r[2], f.r[1]], [f.r[2], f.r[3]], [f.r[0], f.r[3]]]; if ('c' in f) return Array.from({ length: 40 }, (_, i) => [f.c[0] + Math.cos(i / 20 * Math.PI) * f.c[2], f.c[1] + Math.sin(i / 20 * Math.PI) * f.c[2]] as P); const [x0, z0, x1, z1, w] = f.p, a = Math.atan2(z1 - z0, x1 - x0), r = w / 2; return Array.from({ length: 24 }, (_, i) => { const far = i < 12, t = a + (far ? -1 : 1) * Math.PI / 2 + i % 12 / 11 * Math.PI; return [(far ? x1 : x0) + Math.cos(t) * r, (far ? z1 : z0) + Math.sin(t) * r] as P; }); };
let sheet: HTMLImageElement | null = null; export const loadMarks = () => image('ui/marks.png').then(i => { sheet = i; });
/** The same marks for a page, where a tap or a finger may move them about. */
export const mk = (n: Mark, cls = '') => { const f = MARKS.frames[n]; return h('i', { cls: `mk ${cls}`, style: `width:${f[2] / 2}px;height:${f[3] / 2}px;background:var(--k-marks) ${-f[0] / 2}px ${-f[1] / 2}px/${MARKS.w / 2}px ${MARKS.h / 2}px no-repeat` }); };
/** Sets one mark down with its middle at a point. */
export function mark(g: CanvasRenderingContext2D, n: Mark, x: number, y: number, k = 1, turn = 0, a = 1) { const f = MARKS.frames[n]; if (!sheet || !f) return; g.save(); g.globalAlpha *= a; g.translate(Math.round(x), Math.round(y)); if (turn) g.rotate(turn); g.scale(k, k); g.drawImage(sheet, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]); g.restore(); }

export class Chart {
  def: RoomDef; cv: HTMLCanvasElement; /** its size in its own pixels. The canvas has `k` of its own to each, so that it can be looked at close to */ w: number; h: number; k: number; private sy: number; private ox: number; key = '';
  constructor(def: RoomDef, k = 1) { this.k = k; this.def = def; const [a, b] = def.size; this.sy = PX * tiltOf(def.biome) / MX; this.ox = b * PX + EDGE; this.w = Math.ceil((a + b) * PX + EDGE * 2); this.h = Math.ceil((a + b) * this.sy + EDGE * 2); this.cv = document.createElement('canvas'); this.cv.width = Math.round(this.w * k); this.cv.height = Math.round(this.h * k); }
  /** How much flatter a metre up the chart is than one across it. */
  get tilt() { return this.sy / PX; }
  /** Where a spot on the ground falls on the chart. */
  at(x: number, z: number): P { return [(x - z) * PX + this.ox, (x + z) * this.sy + EDGE]; }
  /** Draws it again when somewhere new has been seen. Ground she hasn't reached is only an outline. */
  update(seen: (area: string) => boolean) {
    const d = this.def, parts = [...(d.areas ?? [d]), ...(d.ways ?? [])], known = (p: RoomDef) => p.id.split('>').some(seen), key = parts.map(p => (known(p) ? 1 : 0)).join(''); if (key === this.key) return; this.key = key;
    const g = this.cv.getContext('2d')!, W = this.w, H = this.h, layer = () => { const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height; const q = c.getContext('2d')!; q.scale(this.k, this.k); return q; }, over = (to: CanvasRenderingContext2D, c: HTMLCanvasElement, x = 0, y = 0) => to.drawImage(c, x, y, W, H), path = (q: CanvasRenderingContext2D, f: Floor) => { q.beginPath(); ring(f).forEach(([x, z], i) => { const [X, Y] = this.at(x, z); if (i) q.lineTo(X, Y); else q.moveTo(X, Y); }); q.closePath(); }; const land = layer(), q = layer();
    /* lawns nobody walks on, where they fill the ground between two gardens */ for (const p of parts) if (known(p)) for (const s of (p.dress?.plinths ?? []) as (number | string)[][]) { if (s[5] !== 'lawn' && s[5] !== 'loam') continue; const f = { r: s.slice(0, 4) } as unknown as Floor; path(land, f); land.fillStyle = '#4c7a4a'; land.fill(); land.save(); land.clip(); this.grain(land, f, '#3b6340', 'grass'); land.restore(); }
    for (const p of parts) { const on = known(p); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); if (on) this.roofs(q, p); for (const f of p.floor) { if (f.g) continue; path(q, f); const t = f.t ?? 'pave'; const tone = TONES[t] ?? TONES.pave; q.fillStyle = on ? tone[0] : '#4c5a63'; q.fill(); if (!on) continue; q.save(); q.clip(); this.grain(q, f, tone[1], t); q.restore(); } q.globalCompositeOperation = 'destination-out'; for (const c of p.cut ?? []) { path(q, c); q.fill(); } q.globalCompositeOperation = 'source-over'; if (on) this.furnish(q, p); over(land, q.canvas); }
    /* one dark line round the whole of it, and a lip of shadow on the near side */ const line = q; line.globalCompositeOperation = 'source-over'; line.clearRect(0, 0, W, H); over(line, land.canvas); line.globalCompositeOperation = 'source-in'; line.fillStyle = INK; line.fillRect(0, 0, W, H); g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, W, H); g.globalAlpha = 0.55; for (let i = 3; i <= 6; i++) over(g, line.canvas, 0, i); g.globalAlpha = 1; for (const [x, y] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1]]) over(g, line.canvas, x, y); over(g, land.canvas);
  }
  /** Flecks that say what the ground is: tufts, planks, slabs or weave. */
  private grain(q: CanvasRenderingContext2D, f: Floor, c: string, t: string) {
    const P = ring(f).map(p => this.at(...p)), x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1])), r = new Rng(hashStr(`${x0}:${y0}:${t}`)); q.fillStyle = c; if (t === 'planks') { q.globalAlpha = 0.8; for (let y = Math.floor(y0); y < y1; y += 3) q.fillRect(x0, y, x1 - x0, 1); q.globalAlpha = 1; return; }
    const n = (x1 - x0) * (y1 - y0) / (t === 'grass' ? 22 : 34); for (let i = 0; i < n; i++) { const x = Math.floor(r.range(x0, x1)), y = Math.floor(r.range(y0, y1)); q.fillRect(x, y, t === 'grass' ? 1 : 3, t === 'grass' ? 2 : 1); }
  }
  /** The houses that stand along the way, seen from above: both slopes of the roof, and the ridge between them. */
  private roofs(q: CanvasRenderingContext2D, p: RoomDef) {
    const all: { r: number[]; ridge: string; rt: string }[] = [...((p.dress?.buildings ?? []) as Record<string, any>[]).filter(b => b.r && !b.dip && !b.blur).map(b => ({ r: b.r as number[], ridge: b.ridge as string, rt: b.rt as string })), ...p.props.filter(b => BUILDS[b[0]]).map(([k, x, z]) => { const B = BUILDS[k], r = B.r; return { r: [r[0] + x, r[1] + z, r[2] + x, r[3] + z], ridge: B.roofs?.[0]?.ridge ?? 'x', rt: B.roofs?.[0]?.rt ?? 'rooflead' }; })];
    for (const { r: [x0, z0, x1, z1], ridge, rt } of all.sort((a, b) => a.r[2] + a.r[3] - b.r[2] - b.r[3])) { if (floorIn(p, clamp((x0 + x1) / 2, x1 - 1, x1), clamp((z0 + z1) / 2, z1 - 1, z1)) < -6) continue; const [dark, lit] = ROOFS[rt] ?? ROOFS.rooflead, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, face = (c: string, ...P: P[]) => { q.fillStyle = c; q.beginPath(); P.forEach((a, i) => { const [X, Y] = this.at(...a); if (i) q.lineTo(X, Y); else q.moveTo(X, Y); }); q.closePath(); q.fill(); }, line = (a: P, b: P) => { const [X, Y] = this.at(...a), [U, V] = this.at(...b); q.strokeStyle = INK; q.lineWidth = 1; q.beginPath(); q.moveTo(X, Y); q.lineTo(U, V); q.stroke(); };
      if (ridge === 'x') { face(dark, [x0, z0], [x1, z0], [x1, zm], [x0, zm]); face(lit, [x0, zm], [x1, zm], [x1, z1], [x0, z1]); line([x0, zm], [x1, zm]); } else { face(dark, [x0, z0], [xm, z0], [xm, z1], [x0, z1]); face(lit, [xm, z0], [x1, z0], [x1, z1], [xm, z1]); line([xm, z0], [xm, z1]); } line([x0, z0], [x1, z0]); line([x1, z0], [x1, z1]); line([x1, z1], [x0, z1]); line([x0, z1], [x0, z0]); }
  }
  /** Walls, trees and the larger furniture, as little strokes. */
  private furnish(q: CanvasRenderingContext2D, p: RoomDef) {
    const D = p.dress ?? {}, line = (a: P, b: P, w: number, c: string, up = 0) => { const [x0, y0] = this.at(...a), [x1, y1] = this.at(...b); q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.moveTo(x0, y0 - up); q.lineTo(x1, y1 - up); q.stroke(); };
    for (const b of (D.backs ?? []) as any[]) { const a: P = b[0] === 'x' ? [b[1], b[2]] : [b[2], b[1]], c: P = b[0] === 'x' ? [b[1], b[3]] : [b[3], b[1]]; line(a, c, 7, INK, 2); line(a, c, 4, '#6a5a4c', 3); line(a, c, 1, '#a08c70', 5); } for (const w of p.walls ?? []) { line([w.l[0], w.l[1]], [w.l[2], w.l[3]], 4, INK); line([w.l[0], w.l[1]], [w.l[2], w.l[3]], 2, '#8d7c68', 1); }
    const box = (X: number, Y: number, w: number, h: number, c: string) => { q.fillStyle = INK; q.fillRect(X - w / 2 - 1, Y - h, w + 2, h + 1); q.fillStyle = c; q.fillRect(X - w / 2, Y - h, w, h - 1); }, blob = (X: number, Y: number, r: number, c: string, lit: string) => { q.fillStyle = INK; q.beginPath(); q.ellipse(X, Y - r, r + 1.4, r + 0.6, 0, 0, 7); q.fill(); q.fillStyle = c; q.beginPath(); q.ellipse(X, Y - r, r, r * 0.9, 0, 0, 7); q.fill(); q.fillStyle = lit; q.fillRect(Math.round(X - r * 0.5), Math.round(Y - r * 1.6), 2, 2); };
    /* only what helps her find her way: trees, pillars, shelves and lamps, where they stand beside a path. Everything smaller is left off, so that the marks are easy to see */
    for (const [k, x, z] of p.props.slice().sort((a, b) => a[1] + a[2] - b[1] - b[2])) {
      if (BUILDS[k] || PIECES[k] && PIECES[k].h < 1.5 || floorIn(p, x, z) < -3) continue; const [X, Y] = this.at(x, z).map(Math.round);
      if (/maple/.test(k)) blob(X, Y, 5, '#c2413a', '#f08a6a'); else if (/pear-tree|laurel/.test(k)) blob(X, Y, 5, '#cf9a35', '#f6d478'); else if (/cherry/.test(k)) blob(X, Y, 5, '#e3a3ae', '#fbdcdc'); else if (/apple-?tree|blossom-tree/.test(k)) blob(X, Y, 5, '#e9dfc8', '#fff'); else if (/pine|copse|coppice|willow|cypress|oak|tree$/.test(k) && !/dead/.test(k)) blob(X, Y, 4.4, '#4f7a4a', '#a9cf7c'); else if (/deadtree/.test(k)) box(X, Y, 1, 5, '#6b4a33'); else if (/shelf/.test(k)) box(X, Y, 6, 5, '#7c4a2c');
      else if (/lantern|lamp|candel|candles|brazier/.test(k)) { box(X, Y, 1, 4, '#8a6a3c'); q.fillStyle = '#ffd36a'; q.fillRect(X - 1, Y - 6, 3, 3); } else if (/pillar|column|statue|angel|furnace|crane|globe|arch/.test(k)) box(X, Y, 4, 5, /furnace|crane|globe/.test(k) ? '#b98d4c' : '#a8a29a');
    }
  }
}

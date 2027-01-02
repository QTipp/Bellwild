// Brings in the redrawn set from art/redraw: icons, interface pieces, map marks, drops, scenery, animals, floors, arenas and effects.
// Nothing in art/ is ever written to. A sheet the game can read as it is gets copied byte for byte, and only its lookup names are ours,
// so the next rebuild always gives the supplied drawings back.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { Img } from './forge/core.ts';
import { loadPNG, pack, savePNG, type Cel } from './forge/png.ts';
import type { PropCel } from './forge/props.ts';

export const RD = 'art/redraw/';
export type Rect = [number, number, number, number, number, number];
interface Atlas { w: number; h: number; frames: Record<string, Rect> }
const read = <T>(f: string) => JSON.parse(readFileSync(RD + f, 'utf8')) as T;
const same = (from: string, to: string) => { mkdirSync(to.slice(0, to.lastIndexOf('/')), { recursive: true }); copyFileSync(RD + from, to); };
const note = (to: string, j: unknown) => writeFileSync(to, JSON.stringify(j));

// ---------------------------------------------------------------- the interface
/** The pictures, in the supplied order. The game's own names for them are in src/ui/icons.json, one for one. */
export const ICONS = () => Object.entries(read<{ frames: Record<string, { name: string; group: string; index: number }> }>('ui/icons.json').frames).sort((a, b) => a[1].index - b[1].index).map(([id, q]) => ({ id, ...q }));
/** Pictures put right since they came, each under the game's own name for it. */
export const FIXED = 'art/redraw-fixes/', FIXES = () => (existsSync(FIXED) ? readdirSync(FIXED).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4)) : []);
export interface Piece { w: number; h: number; mode: 'fixed' | 'nine-slice' | 'stretch-x' | 'tile'; insetPx?: number }
export const KIT = () => read<{ items: Record<string, Piece> }>('ui/kit.json').items;
/** What the game calls each mark, and what the pack does. */
export const MARKS: Record<string, string> = { boat: 'landing', bell: 'way-bell', chest: 'chest', opened: 'opened-chest', boss: 'boss', goal: 'next-place', ring: 'ring', arrow: 'the-gold-arrow', hero: 'you', foe: 'enemy', lead: 'pack-leader', gate: 'shut-gate', open: 'open-gate', talk: 'somebody-to-see', use: 'something-to-turn', find: 'a-find-left-behind' };
const named = (a: Atlas, names: Record<string, string>) => ({ w: a.w, h: a.h, frames: Object.fromEntries(Object.entries(names).map(([ours, theirs]) => { if (!a.frames[theirs]) throw new Error(`art/redraw has no ${theirs}`); return [ours, a.frames[theirs]]; })) });
export function ui() {
  const ours = JSON.parse(readFileSync('src/ui/icons.json', 'utf8')) as { cols: number; rows: number; size: number; names: string[] }, n = ICONS().length; if (n !== ours.names.length || ours.cols * ours.rows !== n) throw new Error(`${n} icons supplied, ${ours.names.length} named`);
  const put = FIXES(); if (!put.length) same('ui/icons.png', 'assets/ui/icons.png'); else { const im = loadPNG(`${RD}ui/icons.png`), C = ours.size; for (const k of put) { const i = ours.names.indexOf(k), q = loadPNG(`${FIXED}${k}.png`); if (i < 0 || q.w !== C || q.h !== C) throw new Error(`${k} is no icon of this size`); for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const a = (y * C + x) * 4, b = ((Math.floor(i / ours.cols) * C + y) * im.w + i % ours.cols * C + x) * 4; for (let n = 0; n < 4; n++) im.d[b + n] = q.d[a + n]; } } savePNG('assets/ui/icons.png', im); } for (const k of Object.keys(KIT())) same(`ui/kit/${k}.png`, `assets/ui/kit/${k}.png`);
  same('ui/marks.png', 'assets/ui/marks.png'); note('assets/ui/marks.json', named(read<Atlas>('ui/marks.json'), MARKS)); return `${n} icons, ${Object.keys(KIT()).length} pieces, ${Object.keys(MARKS).length} marks`;
}

// ---------------------------------------------------------------- what enemies leave behind
/** The small copies of finds and keepsakes follow the order of the large pictures, so one list names both. */
export function DROPS(): Record<string, string> {
  const ours = (JSON.parse(readFileSync('src/ui/icons.json', 'utf8')) as { names: string[] }).names, out: Record<string, string> = {}; for (let i = 0; i < 6; i++) out[`crown${i}`] = `crown/${i}`; for (let i = 0; i < 4; i++) out[`heart${i}`] = `heart/${i}`; for (let i = 0; i < 3; i++) out[`brass${i}`] = `bell-brass/${i}`; out.roll = 'bread-roll/0';
  for (const q of ICONS()) if (q.group === 'finds' || q.group === 'keepsakes') out[`${q.group === 'finds' ? 'find' : 'keep'}/${ours[q.index]}`] = `${q.group}/${q.id}`; return out;
}
export function bits() { same('sprites/bits.png', 'assets/sprites/bits.png'); const n = DROPS(); note('assets/sprites/bits.json', named(read<Atlas>('sprites/bits.json'), n)); return `${Object.keys(n).length} drops`; }

// ---------------------------------------------------------------- scenery, animals, floors
export function scene() { same('legacy/scene.png', 'assets/sprites/scene.png'); const a = read<Atlas>('legacy/scene.json'); note('assets/sprites/scene.json', a); return `${Object.keys(a.frames).length} pieces`; }
export function animals() { same('legacy/animals.png', 'assets/sprites/animals.png'); const a = read<Atlas>('legacy/animals.json'); note('assets/sprites/animals.json', a); return `${Object.keys(a.frames).length} drawings`; }
/** The layers that were ours to begin with. The other three in the strip (foundry, archive, tower) already come from the supplied scenery pack, which its walls and props match. */
export const FLOORS = ['cobble', 'cobblemoss', 'court', 'pave', 'planks', 'grate', 'carpet', 'gilt', 'grass', 'loam'] as const;
export function floors(): Record<string, Img> { const j = read<{ w: number; h: number; names: string[] }>('legacy/floor.json'), im = loadPNG(`${RD}legacy/floor.png`); return Object.fromEntries(FLOORS.map(k => [k, im.crop(0, j.names.indexOf(k) * j.h, j.w, j.h)])); }
/** The same drawing seen from lower down: fewer rows, each pixel one the artist drew. Of the pixels that fall on a spot, the one nearest their average stays, so no colour is invented and thin joints don't vanish. */
export function lower(t: Img, rows: number): Img {
  const o = new Img(t.w, rows), k = t.h / rows; for (let y = 0; y < rows; y++) for (let x = 0; x < t.w; x++) {
    const a = y * k, b = a + k, P: [number, number][] = []; for (let r = Math.floor(a); r < Math.min(t.h, Math.ceil(b)); r++) P.push([r, Math.min(r + 1, b) - Math.max(r, a)]);
    const m = [0, 0, 0, 0], all = P.reduce((s, p) => s + p[1], 0); for (const [r, w] of P) for (let c = 0; c < 4; c++) m[c] += t.d[(r * t.w + x) * 4 + c] * w / all; let best = P[0][0], d = 1e9; for (const [r, w] of P) { const i = (r * t.w + x) * 4; let e = 0; for (let c = 0; c < 4; c++) e += (t.d[i + c] - m[c]) ** 2; e /= 0.35 + w; if (e < d) { d = e; best = r; } } for (let c = 0; c < 4; c++) o.d[(y * t.w + x) * 4 + c] = t.d[(best * t.w + x) * 4 + c];
  } return o;
}
/** A floor's own hue for the map, lifted until marks and names read on it: the ground, and the flecks on the ground. */
export function tone(t: Img): [string, string] {
  const m = [0, 0, 0], n = t.w * t.h; for (let i = 0; i < n * 4; i += 4) for (let c = 0; c < 3; c++) m[c] += t.d[i + c] / 255 / n; const hi = Math.max(...m), lo = Math.min(...m), L = (hi + lo) / 2, d = hi - lo, S = d / (1 - Math.abs(2 * L - 1)), H = d ? (hi === m[0] ? ((m[1] - m[2]) / d + 6) % 6 : hi === m[1] ? (m[2] - m[0]) / d + 2 : (m[0] - m[1]) / d + 4) : 0;
  const hex = (l: number, s: number) => { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(H % 2 - 1)), o = l - c / 2, [r, g, b] = H < 1 ? [c, x, 0] : H < 2 ? [x, c, 0] : H < 3 ? [0, c, x] : H < 4 ? [0, x, c] : H < 5 ? [x, 0, c] : [c, 0, x]; return `#${[r, g, b].map(v => Math.round((v + o) * 255).toString(16).padStart(2, '0')).join('')}`; }, l = 0.26 + L * 0.84, s = Math.min(0.4, S + 0.02); return [hex(l, s), hex(l + 0.1, s)];
}
/** The round inlays, one for each boss's floor. `k` is how much lower the region is seen from. */
export function arena(name: 'orchard' | 'foundry' | 'archive' | 'tower', k = 1): PropCel { const a = read<Atlas>('legacy/arenas.json'), [x, y, w, h, px, py] = a.frames[name], im = loadPNG(`${RD}legacy/arenas.png`).crop(x, y, w, h); return k === 1 ? { img: im, px, py } : { img: lower(im, Math.round(h * k)), px, py: Math.round(py * k) }; }

// ---------------------------------------------------------------- effects
export interface Clip { file: string; cell: [number, number]; columns: number; count: number; pivot: [number, number]; loop: boolean; durationMs: number; mode: string }
export const FX = () => read<Record<string, Clip>>('fx/clips.json');
/** Rings the game bends to the true size of a blow are read a little past their own edge. */
const RINGS = ['warning-ring', 'pack-ring', 'level-wave', 'bell-wave'];
/** Every drawing of every effect on one sheet, trimmed, under "fire/0" to "fire/11". The ground point stays where the pack put it. */
export function fx(): { cels: Cel[]; clips: Record<string, { n: number; ms: number; loop: boolean; line?: number[] }> } {
  const cels: Cel[] = [], clips: ReturnType<typeof fx>['clips'] = {}; for (const [name, c] of Object.entries(FX())) {
    const im = loadPNG(`${RD}${c.file.replace(/^assets\//, '')}`), [w, h] = c.cell; if (im.w !== w * c.columns || im.h !== h * Math.ceil(c.count / c.columns)) throw new Error(`${c.file} is ${im.w} x ${im.h}`);
    const all = Array.from({ length: c.count }, (_, i) => im.crop((i % c.columns) * w, Math.floor(i / c.columns) * h, w, h)); all.forEach((img, i) => cels.push({ name: `${name}/${i}`, img, px: c.pivot[0], py: c.pivot[1] })); clips[name] = { n: c.count, ms: c.durationMs, loop: c.loop };
    /* a warning's inner line, out from the middle: the first solid pixel on the way to its edge. The game moves that line with the true timing */ if (/^warning-(disc|lane|cone)$/.test(name)) clips[name].line = all.map(q => { for (let x = c.pivot[0]; x < w; x++) if (q.a(x, c.pivot[1]) > 239) return x - c.pivot[0] + (x === c.pivot[0] ? 1e3 : 0); throw new Error(`${name} has no inner line`); });
  } return { cels, clips };
}
export function effects() { const { cels, clips } = fx(), { img, frames } = pack(cels, 2048, n => (RINGS.includes(n.split('/')[0]) ? 12 : 0)); savePNG('assets/sprites/fx.png', img); note('assets/sprites/fx.json', { w: img.w, h: img.h, clips, frames: Object.fromEntries(Object.entries(frames).map(([k, f]) => [k, [f.x, f.y, f.w, f.h, f.px, f.py]])) }); return `${cels.length} drawings, ${img.w}x${img.h}`; }

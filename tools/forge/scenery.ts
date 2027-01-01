// Brings in the supplied scenery pack. Everything is read from its own manifest.json and frames.json:
// rectangles, ground points and linked states. Artwork is copied cell for cell, never scaled, turned or mirrored,
// and nothing in art/ is ever written to. The JPEG previews are not used.
//   Foundry, archive and tower pieces replace the stand-ins, name for name.
//   Orchard and quay pieces are registered under their own names ("orchard/ivy-arch", "quay/gondola") as extras.
//   A frame that is missing keeps the stand-in. Single objects can still be dropped in art/scenery-extra/<name>.png.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { Img } from './core.ts';
import { loadPNG } from './png.ts';
import type { PropCel } from './props.ts';
import { FH, FW, MX, MY, PER, WH, WW } from './tiles.ts';

export const PACK = 'art/scenery/', EXTRA = 'art/scenery-extra/';
export interface Region { act: number; folder: string; name: string; floor?: string; wall?: string; names?: Record<string, string>; kit?: string }
export const REGIONS: Region[] = [
  { act: 2, folder: 'foundry', name: 'Foundry', floor: 'foundry', wall: 'foundry', names: { 'valve-shut': 'valve', 'valve-open': 'valve_on', 'coal-heap': 'coal', 'coal-brazier': 'brazier', 'quench-barrel': 'quench', 'brass-ingots': 'ingots', 'small-pallet-bell': 'bell_small', 'large-pallet-bell': 'bell_large', 'buried-gear': 'gear_flat', 'mounted-gear': 'gear_up', 'rope-bollard': 'bollard', 'tool-rack': 'toolrack', 'casting-crate': 'castings', 'iron-lantern': 'lantern_iron', 'broken-bell': 'bell_broken', 'red-banner': 'banner_red', 'furnace-blazing': 'furnace', 'furnace-cold': 'furnace_cold', 'crucible-crane': 'crane', 'great-bell-mould': 'mould' } },
  { act: 3, folder: 'archive', name: 'Archive', floor: 'archive', wall: 'archive', names: { 'desk-unlit': 'desk', 'desk-lit': 'desk_on', 'short-book-stack': 'books', 'tall-book-stack': 'books_tall', 'armillary-sphere': 'globe', 'candle-stand': 'candles_tall', 'scroll-rack': 'scrolls', 'register-lectern': 'lectern', 'purple-coral': 'coral_v', 'pink-coral': 'coral_p', 'broken-column': 'column_broken', 'loose-pages': 'pages_pile', 'mirror-whole': 'mirror/stand/S/0', 'mirror-shattered': 'mirror/dead/S/0', 'brass-lamp-post': 'lamp_brass', 'brass-bound-chest': 'chest_brass', 'bookcase-down-left': 'shelf_z', 'bookcase-down-right': 'shelf_x', 'crowned-reader': 'statue_reader', 'diving-bell': 'divingbell' } },
  { act: 4, folder: 'crown-tower', name: 'Crown Tower', floor: 'tower', wall: 'tower', names: { 'winch-slack': 'winch', 'winch-tight': 'winch_on', 'red-cord-taut': 'cord/stand/S/0', 'red-cord-cut': 'cord/dead/S/0', 'handbell-rack': 'handbells', 'golden-brazier': 'brazier_gold', candelabra: 'candelabra', 'stone-angel': 'angel', 'bell-shard': 'bellshard', 'red-rope-coil': 'ropecoil', 'prayer-bench': 'kneeler', 'tassel-lantern': 'lantern_tassel', 'gothic-pillar': 'pillar_gothic', 'pillar-stump': 'pillar_gothic_stump', 'bell-dial': 'dial13', 'green-banner': 'banner_green', 'gothic-arch': 'arch_gothic', 'tower-clockwork': 'clockwork', 'hatch-shut': 'hatch', 'hatch-open': 'hatch_open' } },
  { act: 1, folder: 'orchard', name: 'Orchard', kit: 'orchard' },
  { act: 1, folder: 'hearth-quay', name: 'Hearth Quay', kit: 'quay' },
];
interface Frame { label: string; x: number; y: number; w: number; h: number; pivot: [number, number]; bounds: { x: number; y: number; w: number; h: number }; alternate?: string }
interface Sheet { file: string; width: number; height: number; frames: Record<string, Frame> }
interface Surface { file: string; width: number; height: number; metres: [number, number] }
export interface Sheets { small: Sheet; large: Sheet; textures: { floor: Surface; wall: Surface } }
export const frames = (r: Region): Sheets | null => { const f = `${PACK}${r.folder}/frames.json`; return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) as Sheets : null; };
/** A pixel is either there or not, like the characters. The pack already is; this only guards later drops. */
const hard = (im: Img) => { let n = 0; for (let i = 3; i < im.d.length; i += 4) if (im.d[i] >= 128) { im.d[i] = 255; n++; } else im.d[i] = im.d[i - 1] = im.d[i - 2] = im.d[i - 3] = 0; return n > 40 ? im : null; };
const file = (n: string) => n.replace(/\/S\/0$/, '').replace('/', '-');

/** Every cell of a region, under the name the game uses for it. */
export function cells(r: Region): { key: string; name: string; cel: PropCel; frame: Frame; sheet: string }[] {
  const j = frames(r); if (!j) return []; const out: ReturnType<typeof cells> = [];
  for (const s of [j.small, j.large]) { const f = `${PACK}${r.folder}/${s.file}`; if (!existsSync(f)) continue; const im = loadPNG(f); if (im.w !== s.width || im.h !== s.height) throw new Error(`${f} is ${im.w} x ${im.h}, but its frames.json says ${s.width} x ${s.height}`); for (const [key, q] of Object.entries(s.frames)) { const name = r.kit ? `${r.kit}/${key}` : r.names![key]; if (!name) continue; const img = hard(im.crop(q.x, q.y, q.w, q.h)); if (img) out.push({ key, name, cel: { img, px: q.pivot[0], py: q.pivot[1] }, frame: q, sheet: f }); } }
  return out;
}
/** The taut cord runs on up out of sight. Its own top rows repeat at the strands' own spacing, then thin out. The supplied part is untouched. */
export function climb(c: PropCel, up: number, fade = 56): PropCel {
  const { img } = c, w = img.w, on = (y: number) => { for (let x = 0; x < w; x++) if (img.d[(y * w + x) * 4 + 3]) return true; return false; }; let top = 0; while (top < img.h && !on(top)) top++;
  let P = 8, best = 1e12; for (let p = 6; p <= 22; p++) { let e = 0; for (let y = top; y < top + 26; y++) for (let x = 0; x < w * 4; x++) e += Math.abs(img.d[y * w * 4 + x] - img.d[(y + p) * w * 4 + x]); if (e < best) { best = e; P = p; } }
  const o = new Img(w, img.h + up); o.d.set(img.d, up * w * 4); for (let y = up + top - 1; y >= 0; y--) o.d.copyWithin(y * w * 4, (y + P) * w * 4, (y + P + 1) * w * 4);
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let y = 0; y < fade; y++) for (let x = 0; x < w; x++) if ((B[(y & 3) * 4 + (x & 3)] + 0.5) / 16 > y / fade) for (let k = 0; k < 4; k++) o.d[(y * w + x) * 4 + k] = 0;
  return { img: o, px: c.px, py: c.py + up };
}
export function supplied(act: number): { props: Record<string, PropCel>; boss: Record<string, PropCel>; from: string[] } {
  const props: Record<string, PropCel> = {}, boss: Record<string, PropCel> = {}, from: string[] = [], mine = REGIONS.filter(r => r.act === act && r.names), all = mine.flatMap(r => Object.values(r.names!)), put = (n: string, cel: PropCel, src: string) => { (n.includes('/') ? boss : props)[n] = cel; from.push(`${n} (${src})`); };
  for (const r of mine) for (const c of cells(r)) put(c.name, c.key === 'red-cord-taut' ? climb(c.cel, 100) : c.cel, `${r.folder}/${c.key}`);
  if (existsSync(EXTRA)) for (const f of readdirSync(EXTRA).filter(f => f.endsWith('.png'))) { const full = all.find(k => k === f.slice(0, -4) || file(k) === f.slice(0, -4)); if (!full) continue; const im = loadPNG(EXTRA + f); if (im.w !== im.h || (im.w !== 256 && im.w !== 512)) throw new Error(`${EXTRA}${f} must be a 256 or 512 px square`); const h = hard(im); if (h) put(full, { img: h, px: im.w / 2, py: im.w === 512 ? 440 : 216 }, EXTRA + f); }
  return { props, boss, from };
}
/** Orchard and quay pieces, registered as extras. A room uses one by its full name, such as "quay/gondola". */
export const kits = () => REGIONS.filter(r => r.kit).map(r => ({ kit: r.kit!, cels: cells(r).map(c => ({ name: c.name, ...c.cel })) }));

/** The supplied pixel closest to the average of a patch, so laying a texture on the grid never invents a colour. */
function pick(im: Img, xs: number[], ys: number[]) { const w = (v: number, n: number) => ((Math.floor(v) % n) + n) % n, P: number[][] = [], m = [0, 0, 0]; for (let i = 0; i < xs.length; i++) { const k = (w(ys[i], im.h) * im.w + w(xs[i], im.w)) * 4, p = [im.d[k], im.d[k + 1], im.d[k + 2]]; P.push(p); for (let c = 0; c < 3; c++) m[c] += p[c] / xs.length; } let best = P[0], d = 1e9; for (const p of P) { const e = (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2 + (p[2] - m[2]) ** 2; if (e < d) { d = e; best = p; } } return best; }
const paint = (w: number, h: number, f: (i: number, j: number) => number[]) => { const o = new Img(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = f(i, j), k = (j * w + i) * 4; o.d[k] = c[0]; o.d[k + 1] = c[1]; o.d[k + 2] = c[2]; o.d[k + 3] = 255; } return o; };
/** A top-down texture, 4 m across, laid on the 2:1 ground grid. */
export const lay = (t: Img) => paint(FW, FH, (i, j) => { const xs: number[] = [], ys: number[] = []; for (const a of [0.25, 0.75]) for (const b of [0.17, 0.5, 0.83]) { const X = (i + a) / MX, Y = (j + b) / MY; xs.push((X + Y) / 2 / PER * t.w); ys.push((Y - X) / 2 / PER * t.h); } return pick(t, xs, ys); });
/** A front-view texture, 12 m by 5 m, at the game's own wall scale. */
export const hang = (t: Img) => paint(WW, WH, (i, j) => { const xs: number[] = [], ys: number[] = []; for (const a of [0.25, 0.75]) for (const b of [0.25, 0.75]) { xs.push((i + a) / WW * t.w); ys.push((j + b) / WH * t.h); } return pick(t, xs, ys); });
export function surfaces(): { floor: Record<string, Img>; wall: Record<string, Img>; from: string[] } {
  const floor: Record<string, Img> = {}, wall: Record<string, Img> = {}, from: string[] = [], add = (kind: 'floor' | 'wall', layer: string, f: string) => { if (!existsSync(f)) return; const im = loadPNG(f), [w, h] = kind === 'floor' ? [512, 512] : [1024, 512]; if (im.w !== w || im.h !== h) throw new Error(`${f} should be ${w} x ${h}, not ${im.w} x ${im.h}`); if (kind === 'floor') floor[layer] = lay(im); else wall[layer] = hang(im); from.push(`${kind} ${layer} (${f})`); };
  for (const r of REGIONS) { const j = frames(r); if (!j) continue; if (r.floor) add('floor', r.floor, `${PACK}${r.folder}/${j.textures.floor.file}`); if (r.wall) add('wall', r.wall, `${PACK}${r.folder}/${j.textures.wall.file}`); }
  if (existsSync(EXTRA)) for (const f of readdirSync(EXTRA)) { const m = f.match(/^(floor|wall)-(\w+)\.png$/); if (m) add(m[1] as 'floor' | 'wall', m[2], EXTRA + f); }
  return { floor, wall, from };
}
/** Eight shades from a region's supplied floor, dark to light, with its middle tone fourth. */
export function shades(act: number): number[] | undefined { const r = REGIONS.find(q => q.act === act && q.floor), j = r && frames(r); if (!r || !j) return undefined; const im = loadPNG(`${PACK}${r.folder}/${j.textures.floor.file}`), px: number[][] = []; for (let i = 0; i < im.d.length; i += 4) px.push([im.d[i], im.d[i + 1], im.d[i + 2]]); const l = (p: number[]) => p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11; px.sort((a, b) => l(a) - l(b)); const mean = (q: number) => { const k = Math.min(px.length - 1, Math.floor(px.length * q)), a = Math.max(0, k - 900), b = Math.min(px.length, k + 900), m = [0, 0, 0]; for (let i = a; i < b; i++) for (let c = 0; c < 3; c++) m[c] += px[i][c] / (b - a); return m; }, mid = mean(0.5), up = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  // spread the shades a little, so neighbouring stones stay apart at arena size
  return [0.02, 0.1, 0.28, 0.5, 0.72, 0.87, 0.95, 0.99].map((q, i) => { const m = mean(q), k = i > 1 ? 1.7 : 1, c = m.map((v, n) => up(mid[n] + (v - mid[n]) * k)); return (c[0] << 16) | (c[1] << 8) | c[2]; }); }

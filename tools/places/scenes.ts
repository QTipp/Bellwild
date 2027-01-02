// Small scenes to come across on the wider ground, and the helpers that ground is laid out with. A scene is a handful of pieces that belong together, counted from its middle.
import type { Floor } from '../../src/sim/level.ts';
import type { Opts, Place, Put, Wood } from './types.ts';

type Bit = [name: string, dx: number, dz: number, o?: Opts];
export type Scene = Bit[];
const r2 = (v: number) => Math.round(v * 100) / 100, wob = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) - 0.5; };
/** A scene set down somewhere. `swap` turns its plan over, so that the same scene twice isn't the same picture twice. */
export const at = (s: Scene, x: number, z: number, swap = false): Put[] => s.map(([n, dx, dz, o], i) => [n, r2(x + (swap ? dz : dx) + wob(x + i, z) * 0.3), r2(z + (swap ? dx : dz) + wob(z + i, x) * 0.3), { near: 1, ...o }]);
/** Natural ground with an edge that wanders: rounded patches round a plain middle. */
export function glade(t: string, x0: number, z0: number, x1: number, z1: number, r = 5, seed = 1): Floor[] {
  const out: Floor[] = [{ r: [x0 + r, z0 + r, x1 - r, z1 - r].map(r2) as [number, number, number, number], t }], w = x1 - x0, h = z1 - z0, round = (n: number, f: (k: number) => [number, number]) => { for (let i = 0; i < n; i++) { const [x, z] = f(i / n), q = r * (1 + wob(seed + i, x0) * 0.5); out.push({ c: [r2(x + wob(seed, i) * 1.6), r2(z + wob(i, seed) * 1.6), r2(q)], t }); } };
  round(Math.max(2, Math.round(w / r / 1.1)), k => [x0 + r + (w - 2 * r) * k, z0 + r]); round(Math.max(2, Math.round(w / r / 1.1)), k => [x1 - r - (w - 2 * r) * k, z1 - r]); round(Math.max(2, Math.round(h / r / 1.1)), k => [x1 - r, z0 + r + (h - 2 * r) * k]); round(Math.max(2, Math.round(h / r / 1.1)), k => [x0 + r, z1 - r - (h - 2 * r) * k]); return out;
}
/** The same ground going on past where anybody walks, `out` metres of it, so that no wide ground ends in open water. */
export const fringe = (t: string, x0: number, z0: number, x1: number, z1: number, out = 20, seed = 5): Floor[] => glade(t, x0 - out * 0.8, z0 - out * 0.8, x1 + out, z1 + out, Math.min(11, out * 0.6), seed);
/** A way from point to point, rounded at every bend. */
export const way = (t: string, w: number, ...pts: [number, number][]): Floor[] => pts.slice(1).flatMap((b, i) => { const a = pts[i]; return [{ p: [a[0], a[1], b[0], b[1], w] as [number, number, number, number, number], t }, ...(i + 2 < pts.length ? [{ c: [b[0], b[1], r2(w / 2)] as [number, number, number], t }] : [])]; });
/** Built ground that nobody has looked after: along its edges some of the paving has gone and some has spread. Planks and gratings keep their line. */
export function ragged(list: Floor[], seed = 1, much = 0.6): Floor[] {
  const out: Floor[] = []; for (const [n, f] of list.entries()) { if (f.t === 'planks' || f.t === 'grate') continue; const edge: [number, number][] = [], gap = 1.5; if ('c' in f) { const [x, z, r] = f.c, m = Math.ceil(r * 6.28 / gap); for (let i = 0; i < m; i++) edge.push([x + Math.cos(i / m * 6.283) * (r - 0.3), z + Math.sin(i / m * 6.283) * (r - 0.3)]); } else if ('r' in f) { const [x0, z0, x1, z1] = f.r; for (let x = x0 + 0.5; x < x1; x += gap) edge.push([x, z0 + 0.25], [x, z1 - 0.25]); for (let z = z0 + 0.5; z < z1; z += gap) edge.push([x0 + 0.25, z], [x1 - 0.25, z]); } else { const [x0, z0, x1, z1, w] = f.p, l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l, nz = (x1 - x0) / l; for (let d = 0.8; d < l; d += gap) for (const s of [1, -1]) edge.push([x0 + (x1 - x0) * d / l + nx * (w / 2 - 0.25) * s, z0 + (z1 - z0) * d / l + nz * (w / 2 - 0.25) * s]); }
    for (const [i, [x, z]] of edge.entries()) { if (wob(seed + n * 7, i) + 0.5 > much) continue; /* whole slabs, as the paving is laid */ const a = 0.5 + (wob(i, seed + n) + 0.5) * 0.9, b = 0.5 + (wob(seed + n, i + 31) + 0.5) * 0.9, X = Math.round(x * 2) / 2, Z = Math.round(z * 2) / 2; out.push({ r: [X - a, Z - b, X + a, Z + b].map(r2) as [number, number, number, number], t: f.t }); } } return [...list, ...out];
}
/** Panels of fence side by side: towards more x. */
export const rail = (x: number, z: number, n: number): Put[] => Array.from({ length: n }, (_, i) => ['orchard/split-rail-fence', r2(x + i * 2.02), z, { near: 1 }] as Put);
/** Things to break, in a small heap. */
export const heap = (x: number, z: number, ...k: string[]): [string, number, number][] => k.map((n, i) => [n, r2(x + (i ? Math.cos(i * 2.2 + x) * 0.95 : 0)), r2(z + (i ? Math.sin(i * 2.2 + x) * 0.95 : 0))]);
/** Trees that stand on ground she can walk on, in stands with open ground between. She shows through them when she is behind one. */
export const grove = (x0: number, z0: number, x1: number, z1: number, per: number, apart: number, much: number, ...of: string[]): Wood => ({ on: { r: [x0, z0, x1, z1] }, per, of, apart, off: 1.5, front: 1, drift: [15, much] });
/** An orchard: trees in rows, as they were planted. */
export const rowsOf = (x0: number, z0: number, x1: number, z1: number, gap: number, much: number, ...of: string[]): Wood => ({ on: { r: [x0, z0, x1, z1] }, rows: [gap, gap], per: much, of, apart: gap * 0.6, off: 1.3, front: 1 });
/** A sown field: its soil, and a crop in rows on it. */
export const sown = (crop: string, x0: number, z0: number, x1: number, z1: number, gap: [number, number] = [1.5, 1.3]): { soil: Floor; crop: Wood } => ({ soil: { r: [x0, z0, x1, z1], t: 'loam' }, crop: { on: { r: [x0 + 0.5, z0 + 0.5, x1 - 0.5, z1 - 0.5] }, rows: gap, per: 0.94, of: [crop], apart: 1, off: 0.5 } });
/** A hedgerow from one point to another: thorn and rose, with room to push through the thin places. */
export const hedgerow = (x0: number, z0: number, x1: number, z1: number, ...of: string[]): Put[] => { const k = of.length ? of : ['orchard/thorn-hedge', 'w/bramble-patch', 'orchard/rose-brake', 'orchard/thorn-hedge'], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.75)); return Array.from({ length: n + 1 }, (_, i) => [k[i % k.length], r2(x0 + (x1 - x0) * i / n + wob(i, x0) * 0.4), r2(z0 + (z1 - z0) * i / n + wob(z0, i) * 0.4), { near: 1 }] as Put); };
/** What is added to a region in one go. */
export interface Wider { ground?: Place['ground']; houses?: Place['houses']; hedges?: Place['hedges']; packs?: Place['packs']; woods?: Wood[]; put?: Put[]; breaks?: Place['breaks']; spots?: Place['spots']; quiet?: Place['quiet']; open?: Place['open'] }
/** All of it counted to one area, whichever lies nearest, but for what says otherwise. */
export const belong = (area: string, w: Wider): Wider => { const of = <T extends object>(l?: T[]) => l?.map(q => ({ of: area, ...q })); return { ...w, ground: { ...w.ground, ...(w.ground?.land ? { land: of(w.ground.land) } : {}), ...(w.ground?.under ? { under: of(w.ground.under) } : {}), ...(w.ground?.floor ? { floor: of(w.ground.floor) } : {}) }, packs: w.packs?.map(p => ({ in: area, ...p })) }; };
/** A region with more added to it, list by list. */
export function widen(p: Place, ...more: Wider[]): Place {
  const out: Place = { ...p, ground: { ...p.ground }, put: [...p.put] }; for (const m of more) { for (const [k, v] of Object.entries(m.ground ?? {})) (out.ground as Record<string, unknown[]>)[k] = [...((out.ground as Record<string, unknown[]>)[k] ?? []), ...(v as unknown[])]; for (const k of ['houses', 'hedges', 'packs', 'woods', 'put', 'breaks', 'spots', 'quiet', 'open'] as const) if (m[k]) (out as unknown as Record<string, unknown[]>)[k] = [...((out as unknown as Record<string, unknown[]>)[k] ?? []), ...(m[k] as unknown[])]; } return out;
}

// ---------------------------------------------------------------- farms, woods and water
const soft: Opts = { soft: 1 };
export const CAMP: Scene = [['w/campfire', 0, 0, soft], ['w/stump-shelf', -1.9, 0.5], ['w/stump-shelf', 0.6, -2], ['orchard/woodpile', -2.1, -2.3], ['orchard/straw-bales', 2.5, -0.9], ['orchard/honey-jars', 1.4, 1.5], ['w/trail-ribbons', -3.4, -0.8], ['w/worn-path', 0.4, 2.4]];
export const BONFIRE: Scene = [['orchard/bonfire', 0, 0, soft], ['orchard/straw-bales', -2.3, -1], ['orchard/straw-bales', 1.3, -2.5], ['orchard/orchard-panniers', 2.6, 0.9], ['orchard/harvest-scythes', -2.9, 1.7], ['orchard/scattered-apples', 0.7, 1.8], ['orchard/flattened-straw', -1, 2.3]];
export const HIVES: Scene = [['orchard/hive-stack', -1.8, -1.4], ['orchard/hive-stack', 1.3, -2.1], ['orchard/pollen-hive', 2.8, 0.2], ['orchard/beekeeper-bench', -2.8, 1.2], ['orchard/honey-jars', -0.9, 2.1], ['orchard/pollen-dust', 0.4, 0.5], ['orchard/red-poppies', 2, 1.9], ['orchard/red-poppies', -3.9, -0.7], ['w/lupins', 0, -3.3]];
export const PATCH: Scene = [['orchard/scarecrow', 0, -0.5], ['orchard/pumpkin-patch', -2.4, -1.3], ['orchard/pumpkin-patch', 0.2, -2.8], ['orchard/pumpkin-patch', 2.6, -1.1], ['orchard/pumpkin-patch', -2, 1.6], ['orchard/pumpkin-patch', 2.2, 1.7], ['orchard/flattened-straw', 0.2, 1.4], ['w/barley-clump', -4, 0.4], ['w/barley-clump', 4.1, 0.3]];
export const PLOUGH: Scene = [['orchard/broken-plough', 0, 0], ['orchard/flattened-straw', -1.6, 1.2], ['orchard/broken-cart-trail', 2.1, 1], ['orchard/seedling-tray', -2, -0.9], ['orchard/root-stile', 2.7, -1.7], ['w/thistles', -0.6, -2], ['w/barley-clump', 3.6, 0.6]];
export const PICKING: Scene = [['=orchard/apple-tree', 0, -1.5], ['orchard/apple-ladder', 1.9, -0.3], ['orchard/quince-buckets', -1.9, 0.5], ['orchard/orchard-panniers', 0.2, 1.7], ['orchard/scattered-apples', -0.9, 1.3], ['orchard/apple-fall', 2.3, -1.9], ['orchard/pruning-tools', -2.9, -1.1]];
export const PEAR: Scene = [['orchard/pear-tree', 0, 0], ['orchard/quince-buckets', 1.9, 1.3], ['w/autumn-leaves', -1.3, 1.5], ['orchard/wild-strawberries', -2.2, -0.5], ['w/drifting-leaves', 1.4, -1.2], ['orchard/apple-ladder', -1.6, -1.9]];
export const CAIRN: Scene = [['w/cairn', 0, 0], ['w/boundary-stones', -2.4, -1], ['w/boundary-stones', 2.3, -1.4], ['orchard/bellflowers', -1.3, 1.3], ['w/bluebells', 1.5, 1.3], ['w/moss-patch', 0.2, 1.9], ['w/night-moths', 0.3, -1.3]];
export const STONES: Scene = [['w/moss-boulder', -3.6, -1.2], ['w/boundary-stones', -2.4, -3.1], ['w/moss-boulder', 0.2, -4], ['w/boundary-stones', 2.9, -2.9], ['w/moss-boulder', 3.9, -0.4], ['w/boundary-stones', 3, 2.3], ['w/boundary-stones', -3.3, 1.8], ['w/glowcaps', 0, -1.9], ['w/moss-patch', 0.3, 0.4], ['w/fern-bank', 1.5, 3.7]];
export const SPRING: Scene = [['w/spring', 0, -0.7], ['w/puddle', 1, 1.1], ['w/marsh-iris', -1.7, 0.2], ['w/marsh-iris', 2.5, 0.1], ['w/moss-boulder', -2.3, -1.9], ['w/bluebells', -0.9, 1.9], ['w/fern-bank', 2, -2]];
export const FALLEN: Scene = [['w/old-roots', 0, 0], ['w/red-toadstools', 1.5, 0.9], ['w/pale-mushrooms', -1.6, 1], ['w/stump-shelf', -2.1, -1], ['w/fern-bank', 1.9, -1.2], ['w/drifting-leaves', 0.5, -2.2], ['orchard/acorn-fall', -0.4, 1.9], ['orchard/chanterelles', 2.9, 0]];
export const ARBOUR: Scene = [['orchard/rose-trellis', -1.7, -1.4], ['orchard/rose-trellis', 1.6, -1.9], ['orchard/white-petals', 0, 0.4], ['orchard/bellflowers', -2.6, 0.9], ['orchard/bellflowers', 2.4, 0.7], ['orchard/rose-brake', 0.1, -3.3], ['orchard/painted-butterflies', 0.9, 1.4]];
export const RICKS: Scene = [['orchard/straw-bales', -1.5, -1], ['orchard/straw-bales', 0.7, -1.9], ['orchard/straw-bales', 2.5, -0.2], ['orchard/harvest-scythes', -3, 0.8], ['orchard/flattened-straw', 0.3, 0.9], ['orchard/flattened-straw', -1.4, 1.9], ['w/barley-clump', 3.4, 1.6], ['w/barley-clump', -3.9, -0.9]];
export const BRAMBLES: Scene = [['orchard/rose-brake', -0.4, -1.6], ['w/bramble-patch', -2.6, -0.3], ['w/bramble-patch', 1.9, -0.9], ['orchard/blackberries', -1.2, 1], ['orchard/blackberries', 2.7, 0.9], ['w/thistles', 0.6, 1.9], ['orchard/nettles', -3.2, 1.5]];
export const MAPLE: Scene = [['w/crimson-maple', 0, 0], ['orchard/crimson-leaves', 1.5, 1.4], ['orchard/crimson-leaves', -1.9, 1.2], ['w/drifting-leaves', 2, -1.1], ['orchard/chanterelles', -2.1, -0.7], ['w/stump-shelf', 2.5, 0.5]];
export const ROCKS: Scene = [['w/cave-mouth', 0, -0.9], ['w/cliff-shelf', -2.5, -2.2], ['w/cliff-shelf', 2.3, -2.5], ['w/scree', -1, 1], ['w/small-boulder', 1.7, 1.1], ['w/glowcaps', -2.4, 0.4], ['w/fern-bank', 3, -0.3]];
export const STILE: Scene = [['orchard/windsock', 0, -1.2], ['orchard/root-stile', 1.5, 0.3], ['w/grass-wind', -1.6, 0], ['w/grass-wind', 2.9, -0.9], ['w/meadow-daisies', -0.5, 1.4], ['w/dandelion-seeds', 1, 1.8]];
export const OLDCART: Scene = [['orchard/orchard-panniers', -0.7, -0.5], ['orchard/broken-cart-trail', 1.5, 0.4], ['orchard/broken-cart-trail', 3.2, 1.3], ['orchard/scattered-apples', 0.8, 1.6], ['orchard/quince-buckets', -2.3, 0.3]];
export const TOMB: Scene = [['w/cairn', 0, -0.3], ['orchard/white-petals', 0.9, 0.9], ['orchard/bellflowers', -1.5, 0.3], ['orchard/bellflowers', 1.9, -0.7], ['orchard/fireflies', -0.4, -1.5], ['w/old-roots', -2.3, -1.3], ['orchard/hoofprints', -1, 1.9]];
export const REEDS: Scene = [['w/marsh-iris', -1.5, -0.7], ['w/marsh-iris', 1.6, -1], ['w/puddle', 0, 0.5], ['w/log-over-stream', 0.2, -2.3], ['w/grass-wind', -2.8, 0.6], ['w/grass-wind', 2.8, 0.7], ['orchard/nettles', 1.2, 1.9]];

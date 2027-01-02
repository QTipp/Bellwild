// Room geometry for the simulation: walkable ground as a distance field, plus solids that stop shots.
import { clamp } from '../core/util.ts';
import { PIECES } from './pieces.ts';

export type Floor = ({ r: [number, number, number, number] } | { c: [number, number, number] } | { p: [number, number, number, number, number] }) & { t?: string; /** natural ground: it slopes down to the water instead of ending at a wall */ n?: 1; /** a court or lawn laid under the older paths; a lawn has a kerb round it */ u?: 1; /** holes in this piece alone, for a map joined from several areas */ cut?: Floor[]; /** not drawn: a ladder or a gangway lies on it, once there is one */ g?: 1 };
export interface Wall { l: [number, number, number, number]; h: number; s?: string }
export type Prop = [string, number, number, Record<string, any>?];
export interface Spawn { k: string; at: [number, number]; w?: number; name?: string; /** one of a wandering pack: the way on doesn't wait for it */ free?: boolean; /** which pack, and whether it leads it */ pack?: number; lead?: string }
export interface Exit { id?: string; to: string; at: [number, number]; r?: number; spawn?: [number, number]; label: string; need?: 'clear' | string; quiet?: boolean }
export interface Act { id: string; at: [number, number]; r?: number; label: string; kind: string; need?: string; /** the area a way bell brings her back to */ area?: string }
export interface RoomDef {
  id: string; act: number; name: string; biome: string; safe?: boolean; town?: boolean; size: [number, number]; floor: Floor[]; cut?: Floor[]; walls?: Wall[]; props: Prop[]; spawns?: Spawn[]; exits: Exit[]; acts?: Act[]; start: [number, number];
  arena?: [number, number, number]; pillars?: [number, number][]; boss?: string; /** which of its looks a kind of enemy has here */ looks?: Record<string, string>; music?: string; vents?: [number, number, number][]; hard?: [number, number, number][]; stations?: Station[]; /** the walk into town: what it teaches, in order */ lessons?: LessonDef[]; lights?: [number, number, number, string, number?][]; title?: string; hint?: string; dress?: Record<string, any>;
  /** Where this area's own corner lies on the joined map. */ at?: [number, number];
  /** A joined map: the areas it is made of, in order, and the passages between them. Each is a whole definition, already in map coordinates. */ areas?: RoomDef[]; ways?: RoomDef[]; gates?: GateDef[]; /** what has happened so far, for the pieces that come and go with it */ facts?: Set<string>;
  /** Spots kept clear of rubble because a passage starts there. */ doors?: [number, number][];
  /** Things that break when struck, chests among them. */ breaks?: [string, number, number][];
}
export type LessonId = 'walk' | 'attack' | 'fight' | 'dodge' | 'tech' | 'fin' | 'town';
/** One lesson on the lane into town: where it is taught, the gate that opens once it's done, and who turns up for it. */
export interface LessonDef { id: LessonId; at: [number, number]; r?: number; gate?: string; wave?: number }
/** A barrier across a passage. A `way` stays shut until the area before it is clear. A `ring` shuts behind her while a boss lives. */
export interface GateDef { id: string; l: [number, number, number, number]; /** `short` bars a shortcut until the quest that opens it is done */ kind: 'way' | 'ring' | 'short'; area: number }
/** Something you use by standing in its ring: valves, winches, desks, pages. */
export interface Station { id: string; kind: 'valve' | 'winch' | 'page' | 'desk'; at: [number, number]; r: number; time: number; label: string; page?: number; wave?: number }
export const PROP_R: Record<string, number> = { appletree: 0.55, cherry: 0.5, deadtree: 0.5, pillar: 0.6, column: 0.55, statue: 0.8, lantern_stone: 0.38, lantern_post: 0.22, barrel: 0.42, crate: 0.5, basket: 0.38, planter: 0.45, pots: 0.4, chest: 0.5, bellframe: 0.55, waybell: 0.55, stall: 0, anvil: 0.45, forge: 1.2, mould: 1.5, furnace: 1.3, crucible: 1.0, gear: 0.6, shelf: 0, desk: 0.62, globe: 0.42, books: 0.3, coral: 0.45, candles: 0.3, rubble: 0.45, bench: 0.45, table: 0.8, rack: 0.5, counter: 0, brazier: 0.4, rope_post: 0.18, valve: 0.45, winch: 0.55, table_long: 0, oven: 1.1,
  coal: 0.52, quench: 0.44, ingots: 0.42, bell_small: 0.44, bell_large: 0.72, gear_flat: 0.6, gear_up: 0.5, bollard: 0.28, toolrack: 0.5, castings: 0.5, lantern_iron: 0.32, bell_broken: 0.66, banner_red: 0.28, crane: 0,
  books_tall: 0.34, candles_tall: 0.24, scrolls: 0.55, lectern: 0.38, coral_v: 0.42, coral_p: 0.42, column_broken: 0.56, pages_pile: 0, lamp_brass: 0.38, chest_brass: 0.46, statue_reader: 1.15, divingbell: 1.25,
  handbells: 0.5, brazier_gold: 0.4, candelabra: 0.28, angel: 0.44, bellshard: 0.45, ropecoil: 0.36, kneeler: 0.42, lantern_tassel: 0.3, pillar_gothic: 0.56, pillar_gothic_stump: 0.5, dial13: 0, banner_green: 0.24, hatch: 2, hatch_open: 2,
  'quay/barrel': 0.4, 'quay/crate': 0.46, 'quay/bench': 0.45, 'quay/flour-sack': 0.34, 'quay/mooring-post': 0.24, 'quay/stone-lantern': 0.42, 'quay/lantern-post': 0.28, 'quay/white-flower-tub': 0.38, 'quay/pink-flower-tub': 0.38, 'orchard/white-pillar': 0.5, 'orchard/pillar-stump': 0.5, 'orchard/fallen-column': 0.7, 'orchard/stone-lantern': 0.4 };
/** The same for the older, smaller things: pots, litter, coral and candles don't stop anybody, a tub of flowers only just does, and a tree is as wide as its trunk. */
export const EASY: Record<string, number> = { rubble: 0, pots: 0, basket: 0, books: 0, candles: 0, candles_tall: 0, coral: 0, coral_v: 0, coral_p: 0, ropecoil: 0, gear_flat: 0, bellshard: 0, planter: 0.24, books_tall: 0.2, appletree: 0.34, cherry: 0.32, deadtree: 0.32, 'quay/white-flower-tub': 0.22, 'quay/pink-flower-tub': 0.22, 'quay/flour-sack': 0.2 };
/** Half sizes of props with straight sides, measured from the drawings' own ground outlines. */
export const PROP_BOX: Record<string, [number, number]> = { furnace: [1.55, 1.5], furnace_cold: [1.55, 1.5], crane: [1, 0.85], bell_large: [0.9, 0.66], bell_small: [0.52, 0.4], castings: [0.47, 0.44], ingots: [0.6, 0.32], toolrack: [0.24, 1.05],
  shelf_z: [0.95, 0.57], shelf_x: [0.57, 0.95], desk: [1, 0.4], desk_on: [1, 0.4], scrolls: [0.74, 0.22], chest_brass: [0.68, 0.34], handbells: [0.22, 0.84], kneeler: [0.66, 0.33], pillar_gothic: [0.5, 0.5], pillar_gothic_stump: [0.5, 0.5] };
/** Things you can walk through or around: each foot is its own solid, as [x, z, radius] from the ground point. */
/** Whether something has happened, or with a ! whether it hasn't yet. With & between them, all of several. */
export const told = (f: Set<string>, w: string): boolean => (w.includes('&') ? w.split('&').every(q => told(f, q)) : w[0] === '!' ? !f.has(w.slice(1)) : f.has(w));
/** What a piece that comes or goes with the story puts in her way. */
export const blocks = (k: string, x: number, z: number): Solid[] => { const own = PIECES[k]; return (own.solid ?? []).map(q => ({ x: x + q[0], z: z + q[1], r: q.length === 4 ? 0 : q[2], ...(q.length === 4 ? { box: [q[2], q[3]] as [number, number] } : {}), tall: own.h > 1.1, id: `when:${k}:${x}:${z}` })); };
export const PROP_PARTS: Record<string, [number, number, number][]> = { arch_gothic: [[-1.1, 1.1, 0.52], [1.1, -1.1, 0.52]], clockwork: [[-0.3, 1, 0.5], [0.3, 0.05, 0.62], [0.95, -1.05, 0.5]], 'orchard/ivy-arch': [[-1.05, 1.05, 0.55], [0.95, -0.95, 0.5]], 'orchard/banner-gateway': [[-1.3, 1.3, 0.6], [1.3, -1.3, 0.6]] };
/** Scenery that breaks when struck: how wide it stands, and what it is made of. */
export const BREAKS: Record<string, { r: number; of: 'wood' | 'clay' | 'paper' | 'cloth' | 'brass' }> = { crate: { r: 0.42, of: 'wood' }, barrel: { r: 0.38, of: 'wood' }, basket: { r: 0.34, of: 'wood' }, sack: { r: 0.32, of: 'cloth' }, potw: { r: 0.34, of: 'clay' }, potp: { r: 0.34, of: 'clay' }, potv: { r: 0.34, of: 'clay' }, 'quay/barrel': { r: 0.38, of: 'wood' }, 'quay/crate': { r: 0.42, of: 'wood' }, 'quay/flour-sack': { r: 0.34, of: 'cloth' }, 'orchard/apple-basket': { r: 0.36, of: 'wood' }, 'orchard/tipped-basket': { r: 0.38, of: 'wood' },
  books: { r: 0.3, of: 'paper' }, books_tall: { r: 0.33, of: 'paper' }, pages_pile: { r: 0.42, of: 'paper' }, scrolls: { r: 0.42, of: 'paper' }, ropecoil: { r: 0.35, of: 'cloth' }, kneeler: { r: 0.42, of: 'wood' }, chest: { r: 0.5, of: 'brass' } };
export interface Solid { x: number; z: number; r: number; id?: string; box?: [number, number]; tall: boolean }

/** The rectangle a floor fits in, worked out once. */
const boxes = new WeakMap<Floor, [number, number, number, number]>();
export const floorBox = (f: Floor): [number, number, number, number] => { let b = boxes.get(f); if (!b) { b = 'r' in f ? [f.r[0], f.r[1], f.r[2], f.r[3]] : 'c' in f ? [f.c[0] - f.c[2], f.c[1] - f.c[2], f.c[0] + f.c[2], f.c[1] + f.c[2]] : [Math.min(f.p[0], f.p[2]) - f.p[4] / 2, Math.min(f.p[1], f.p[3]) - f.p[4] / 2, Math.max(f.p[0], f.p[2]) + f.p[4] / 2, Math.max(f.p[1], f.p[3]) + f.p[4] / 2]; boxes.set(f, b); } return b; };
const holed = (f: Floor, x: number, z: number) => !!f.cut?.some(c => inFloor(c, x, z));
const inFloor = (f: Floor, x: number, z: number): boolean => { if ('r' in f) return x >= f.r[0] && x <= f.r[2] && z >= f.r[1] && z <= f.r[3]; if ('c' in f) return Math.hypot(x - f.c[0], z - f.c[1]) <= f.c[2]; const [x0, z0, x1, z1, w] = f.p, dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz, t = clamp(((x - x0) * dx + (z - z0) * dz) / L); return Math.hypot(x - x0 - dx * t, z - z0 - dz * t) <= w / 2; };
/** How far inside a floor's edge a point is, in metres; negative means past it. The edges the player walks along and the edges that are drawn both come from these shapes. */
const within = (f: Floor, x: number, z: number) => { if ('r' in f) return Math.min(x - f.r[0], f.r[2] - x, z - f.r[1], f.r[3] - z); if ('c' in f) return f.c[2] - Math.hypot(x - f.c[0], z - f.c[1]); const [x0, z0, x1, z1, w] = f.p, dx = x1 - x0, dz = z1 - z0, t = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)); return w / 2 - Math.hypot(x - x0 - dx * t, z - z0 - dz * t); };
export const floorIn = (d: RoomDef, x: number, z: number): number => { let m = -99; for (const f of d.floor) { const b = floorBox(f); /* too far off to matter */ if (Math.min(x - b[0], b[2] - x, z - b[1], b[3] - z) <= Math.max(m, -12)) continue; let v = within(f, x, z); if (f.cut) for (const c of f.cut) v = Math.min(v, -within(c, x, z)); m = Math.max(m, v); } for (const c of d.cut ?? []) m = Math.min(m, -within(c, x, z)); return m; };
export const floorAt = (d: RoomDef, x: number, z: number): Floor | null => { for (let i = d.floor.length - 1; i >= 0; i--) { const f = d.floor[i], b = floorBox(f); if (x < b[0] || x > b[2] || z < b[1] || z > b[3] || !inFloor(f, x, z)) continue; if (d.cut?.some(c => inFloor(c, x, z))) return null; if (!holed(f, x, z)) return f; } return null; };

export class Level {
  def: RoomDef; cell = 0.25; nx: number; nz: number; d: Float32Array; private ok: Uint8Array; solids: Solid[] = []; /** larger things as one outline each, so that there is no hollow to be caught in */ private hulls: { box: [number, number, number, number]; pts: number[][] }[] = []; flow: Float32Array; fx: number; fz: number; private q: Int32Array;
  constructor(def: RoomDef) {
    this.def = def; this.nx = Math.ceil(def.size[0] / this.cell); this.nz = Math.ceil(def.size[1] / this.cell); this.d = new Float32Array(this.nx * this.nz); this.ok = new Uint8Array(this.nx * this.nz);
    this.fx = Math.ceil(def.size[0] * 2); this.fz = Math.ceil(def.size[1] * 2); this.flow = new Float32Array(this.fx * this.fz).fill(1e9); this.q = new Int32Array(this.fx * this.fz);
    for (const w of def.walls ?? []) { const [x0, z0, x1, z1] = w.l, n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.45)); for (let i = 0; i <= n; i++) this.solids.push({ x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n, r: 0.42, tall: w.h > 0.9 }); }
    for (const [k, x, z, o] of def.props) { const own = PIECES[k]; if (own && o?.when && def.facts) { if (!o.soft && told(def.facts, o.when)) this.solids.push(...blocks(k, x, z)); continue; } if (own) { if (!o?.soft) for (const q of own.solid ?? []) this.solids.push(q.length === 4 ? { x: x + q[0], z: z + q[1], r: 0, box: [q[2], q[3]], tall: own.h > 1.1 } : { x: x + q[0], z: z + q[1], r: q[2], tall: own.h > 1.1 }); if (own.hull && !o?.soft) { const pts = own.hull.map(q => [x + q[0], z + q[1]]), X = pts.map(q => q[0]), Z = pts.map(q => q[1]); this.hulls.push({ pts, box: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)] }); } continue; } if (PROP_PARTS[k] && o?.r === undefined && !o?.box) { for (const [dx, dz, r] of PROP_PARTS[k]) this.solids.push({ x: x + dx, z: z + dz, r, id: o?.id, tall: !o?.low }); continue; } const bx = (o?.box ?? (o?.r === undefined ? PROP_BOX[k] : undefined)) as [number, number] | undefined; if (bx) this.solids.push({ x, z, r: 0, box: bx, tall: !o?.low }); else { const r = EASY[k] ?? o?.r ?? PROP_R[k] ?? 0; if (r > 0) this.solids.push({ x, z, r, id: o?.id, tall: !o?.low }); } }
    (def.pillars ?? []).forEach(([x, z], i) => this.solids.push({ x, z, r: 0.6, id: `pillar${i}`, tall: true })); (def.breaks ?? []).forEach(([k, x, z], i) => this.solids.push({ x, z, r: BREAKS[k]?.r ?? 0.4, id: `br${i}`, tall: false })); this.rebuild();
  }
  remove(id: string) { const gone = this.solids.filter(s => s.id === id); if (!gone.length) return; this.solids = this.solids.filter(s => s.id !== id); this.patch(gone); }
  add(...s: Solid[]) { this.solids.push(...s); this.patch(s); }
  /** Marks the squares of one window that can be stood on. Painting shape by shape keeps a long map as quick to open as a room. */
  private paint(i0: number, j0: number, i1: number, j1: number) {
    const { nx, nz, ok, cell, def } = this, over = (x0: number, z0: number, x1: number, z1: number, f: (x: number, z: number, k: number) => void) => { const a0 = Math.max(i0, Math.floor(x0 / cell - 0.5)), a1 = Math.min(i1, Math.ceil(x1 / cell)), b0 = Math.max(j0, Math.floor(z0 / cell - 0.5)), b1 = Math.min(j1, Math.ceil(z1 / cell)); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) f((i + 0.5) * cell, (j + 0.5) * cell, j * nx + i); };
    for (let j = j0; j <= j1; j++) ok.fill(0, j * nx + i0, j * nx + i1 + 1);
    for (const f of def.floor) over(...floorBox(f), (x, z, k) => { if (!ok[k] && inFloor(f, x, z) && !holed(f, x, z)) ok[k] = 1; }); for (const c of def.cut ?? []) over(...floorBox(c), (x, z, k) => { if (inFloor(c, x, z)) ok[k] = 0; });
    for (const q of this.hulls) over(...q.box, (x, z, k) => { if (ok[k] && q.pts.every((a, i) => { const b = q.pts[(i + 1) % q.pts.length]; return (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) >= 0; })) ok[k] = 0; });
    for (const s of this.solids) if (s.box) { const [a, b] = s.box; over(s.x - a, s.z - b, s.x + a, s.z + b, (x, z, k) => { if (Math.abs(x - s.x) < a && Math.abs(z - s.z) < b) ok[k] = 0; }); } else over(s.x - s.r, s.z - s.r, s.x + s.r, s.z + s.r, (x, z, k) => { if ((x - s.x) ** 2 + (z - s.z) ** 2 < s.r * s.r) ok[k] = 0; });
    for (let j = j0; j <= j1; j++) { if (j === 0 || j === nz - 1) ok.fill(0, j * nx + i0, j * nx + i1 + 1); if (i0 === 0) ok[j * nx] = 0; if (i1 === nx - 1) ok[j * nx + nx - 1] = 0; }
  }
  /** Chamfer distance to the nearest edge or solid, inside one window. What lies outside it stands. */
  private sweep(i0: number, j0: number, i1: number, j1: number) {
    const { nx, nz, d, ok, cell } = this, a = cell, b = cell * Math.SQRT2, at = (i: number, j: number) => (i < 0 || j < 0 || i >= nx || j >= nz ? 0 : d[j * nx + i]); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; d[k] = ok[k] ? 99 : 0; }
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; if (d[k]) d[k] = Math.min(d[k], at(i - 1, j) + a, at(i, j - 1) + a, at(i - 1, j - 1) + b, at(i + 1, j - 1) + b); }
    for (let j = j1; j >= j0; j--) for (let i = i1; i >= i0; i--) { const k = j * nx + i; if (d[k]) d[k] = Math.min(d[k], at(i + 1, j) + a, at(i, j + 1) + a, at(i + 1, j + 1) + b, at(i - 1, j + 1) + b); }
  }
  rebuild() { this.paint(0, 0, this.nx - 1, this.nz - 1); this.sweep(0, 0, this.nx - 1, this.nz - 1); }
  /** Works the ground out again around something that has come or gone. Nowhere is more than 12 m from an edge, so a window that size is exact. */
  private patch(near: Solid[]) { const q = near.map(s => [s.x - (s.box?.[0] ?? s.r), s.z - (s.box?.[1] ?? s.r), s.x + (s.box?.[0] ?? s.r), s.z + (s.box?.[1] ?? s.r)]), lo = (k: number, n: number) => Math.max(0, Math.floor((Math.min(...q.map(b => b[k])) - 13) / this.cell) + n), hi = (k: number, n: number) => Math.min(n - 1, Math.ceil((Math.max(...q.map(b => b[k])) + 13) / this.cell)), w = [lo(0, 0), lo(1, 0), hi(2, this.nx), hi(3, this.nz)] as const; this.paint(...w); this.sweep(...w); }
  dist(x: number, z: number): number { const { nx, nz, cell, d } = this, gx = x / cell - 0.5, gz = z / cell - 0.5, i = Math.floor(gx), j = Math.floor(gz); if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return 0; const u = gx - i, w = gz - j, k = j * nx + i; return (d[k] * (1 - u) + d[k + 1] * u) * (1 - w) + (d[k + nx] * (1 - u) + d[k + nx + 1] * u) * w - cell * 0.5; }
  /** Slides a circle out of walls and away from the water. */
  resolve(x: number, z: number, r: number, px = x, pz = z): [number, number] {
    for (let n = 0; n < 5; n++) { const d = this.dist(x, z); if (d >= r) return [x, z]; const e = 0.2; let gx = this.dist(x + e, z) - this.dist(x - e, z), gz = this.dist(x, z + e) - this.dist(x, z - e); const l = Math.hypot(gx, gz); if (l < 1e-5) return [px, pz]; gx /= l; gz /= l; const s = Math.min(0.3, r - d + 0.002); x += gx * s; z += gz * s; }
    return this.dist(x, z) < r * 0.5 ? [px, pz] : [x, z];
  }
  walkLine(x0: number, z0: number, x1: number, z1: number, r: number) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.3); for (let i = 1; i <= n; i++) if (this.dist(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) < r) return false; return true; }
  /** Distance along a ray before a tall solid. */
  shot(x: number, z: number, a: number, max: number, pad = 0.05): { d: number; id?: string } { const c = Math.cos(a), s = Math.sin(a); let best = max, id: string | undefined; for (const o of this.solids) { if (!o.tall) continue; if (o.box) { if (Math.hypot(o.x - x, o.z - z) > best + o.box[0] + o.box[1] + pad * 2) continue; for (let t = 0; t < best; t += 0.2) if (Math.abs(x + c * t - o.x) < o.box[0] + pad && Math.abs(z + s * t - o.z) < o.box[1] + pad) { best = t; id = undefined; break; } continue; } const dx = o.x - x, dz = o.z - z, t = dx * c + dz * s, q = dx * dx + dz * dz - t * t, r = o.r + pad; if (t < 0 || q > r * r) continue; const h = Math.max(0, t - Math.sqrt(r * r - q)); if (h < best) { best = h; id = o.id; } } return { d: best, id }; }
  /** Breadth-first field toward the hero, for walkers without a clear line. */
  updateFlow(tx: number, tz: number, r = 0.3, far = 90) { this.spread(this.flow, tx, tz, r, far); }
  /** Steps to a point from everywhere within reach of it, two to the metre, written into `flow`. */
  spread(flow: Float32Array, tx: number, tz: number, r = 0.3, far = 1e9) {
    const { fx, fz, q } = this; flow.fill(1e9); const s = Math.floor(tz * 2) * fx + Math.floor(tx * 2); if (s < 0 || s >= flow.length) return; let h = 0, t = 0; flow[s] = 0; q[t++] = s;
    while (h < t) { const k = q[h++], i = k % fx, j = (k / fx) | 0, v = flow[k] + 1; if (v > far) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= fx || z >= fz) continue; const n = z * fx + x; if (flow[n] <= v) continue; if (this.dist((x + 0.5) / 2, (z + 0.5) / 2) < r * 0.6) continue; flow[n] = v; q[t++] = n; } }
  }
  /** The nearest standing room to a point, on ground joined to the hero's. Winged things can fall over water; what they drop can't. */
  land(x: number, z: number, hx: number, hz: number, r = 0.45): [number, number] { this.updateFlow(hx, hz); const ok = (a: number, b: number) => { if (this.dist(a, b) < r) return false; const k = Math.floor(b * 2) * this.fx + Math.floor(a * 2); return k >= 0 && k < this.flow.length && this.flow[k] < 1e8; }; if (ok(x, z)) return [x, z]; for (let d = 0.25; d < 12; d += 0.25) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (ok(X, Z)) return [X, Z]; } return [hx, hz]; }
  flowDir(x: number, z: number, flow = this.flow): [number, number] { const { fx, fz } = this, i = Math.floor(x * 2), j = Math.floor(z * 2); let best = 1e9, bx = 0, bz = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = i + a, Z = j + b; if (X < 0 || Z < 0 || X >= fx || Z >= fz) continue; const v = flow[Z * fx + X] + (a && b ? 0.4 : 0); if (v < best) { best = v; bx = (X + 0.5) / 2 - x; bz = (Z + 0.5) / 2 - z; } } const l = Math.hypot(bx, bz) || 1; return [bx / l, bz / l]; }
}

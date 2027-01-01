// Room geometry for the simulation: walkable ground as a distance field, plus solids that stop shots.
import { clamp } from '../core/util.ts';

export type Floor = { r: [number, number, number, number]; t?: string } | { c: [number, number, number]; t?: string } | { p: [number, number, number, number, number]; t?: string };
export interface Wall { l: [number, number, number, number]; h: number; s?: string }
export type Prop = [string, number, number, Record<string, any>?];
export interface Spawn { k: string; at: [number, number]; w?: number; name?: string }
export interface Exit { id?: string; to: string; at: [number, number]; r?: number; spawn?: [number, number]; label: string; need?: 'clear' | string; quiet?: boolean }
export interface Act { id: string; at: [number, number]; r?: number; label: string; kind: string; need?: string }
export interface RoomDef {
  id: string; act: number; name: string; biome: string; safe?: boolean; town?: boolean; size: [number, number]; floor: Floor[]; cut?: Floor[]; walls?: Wall[]; props: Prop[]; spawns?: Spawn[]; exits: Exit[]; acts?: Act[]; start: [number, number];
  arena?: [number, number, number]; pillars?: [number, number][]; boss?: string; music?: string; vents?: [number, number, number][]; hard?: [number, number, number][]; stations?: Station[]; lights?: [number, number, number, string, number?][]; title?: string; hint?: string; dress?: Record<string, any>;
}
/** Something you use by standing in its ring: valves, winches, desks, pages. */
export interface Station { id: string; kind: 'valve' | 'winch' | 'page' | 'desk'; at: [number, number]; r: number; time: number; label: string; page?: number; wave?: number }
export const PROP_R: Record<string, number> = { appletree: 0.55, cherry: 0.5, deadtree: 0.5, pillar: 0.6, column: 0.55, statue: 0.8, lantern_stone: 0.38, lantern_post: 0.22, barrel: 0.42, crate: 0.5, basket: 0.38, planter: 0.45, pots: 0.4, chest: 0.5, bellframe: 0.55, waybell: 0.55, stall: 0, anvil: 0.45, forge: 1.2, mould: 1.5, furnace: 1.3, crucible: 1.0, gear: 0.6, shelf: 0, desk: 0.62, globe: 0.42, books: 0.3, coral: 0.45, candles: 0.3, rubble: 0.45, bench: 0.45, table: 0.8, rack: 0.5, counter: 0, brazier: 0.4, rope_post: 0.18, valve: 0.45, winch: 0.55, table_long: 0, oven: 1.1,
  coal: 0.52, quench: 0.44, ingots: 0.42, bell_small: 0.44, bell_large: 0.72, gear_flat: 0.6, gear_up: 0.5, bollard: 0.28, toolrack: 0.5, castings: 0.5, lantern_iron: 0.32, bell_broken: 0.66, banner_red: 0.28, crane: 0,
  books_tall: 0.34, candles_tall: 0.24, scrolls: 0.55, lectern: 0.38, coral_v: 0.42, coral_p: 0.42, column_broken: 0.56, pages_pile: 0, lamp_brass: 0.38, chest_brass: 0.46, statue_reader: 1.15, divingbell: 1.25,
  handbells: 0.5, brazier_gold: 0.4, candelabra: 0.28, angel: 0.44, bellshard: 0.45, ropecoil: 0.36, kneeler: 0.42, lantern_tassel: 0.3, pillar_gothic: 0.56, pillar_gothic_stump: 0.5, dial13: 0, banner_green: 0.24, hatch: 2, hatch_open: 2,
  'quay/barrel': 0.4, 'quay/crate': 0.46, 'quay/bench': 0.45, 'quay/flour-sack': 0.34, 'quay/mooring-post': 0.24, 'quay/stone-lantern': 0.42, 'quay/lantern-post': 0.28, 'quay/white-flower-tub': 0.38, 'quay/pink-flower-tub': 0.38, 'orchard/white-pillar': 0.5, 'orchard/pillar-stump': 0.5, 'orchard/fallen-column': 0.7, 'orchard/stone-lantern': 0.4 };
/** Half sizes of props with straight sides, measured from the drawings' own ground outlines. */
export const PROP_BOX: Record<string, [number, number]> = { furnace: [1.55, 1.5], furnace_cold: [1.55, 1.5], crane: [1, 0.85], bell_large: [0.9, 0.66], bell_small: [0.52, 0.4], castings: [0.47, 0.44], ingots: [0.6, 0.32], toolrack: [0.24, 1.05],
  shelf_z: [0.95, 0.57], shelf_x: [0.57, 0.95], desk: [1, 0.4], desk_on: [1, 0.4], scrolls: [0.74, 0.22], chest_brass: [0.68, 0.34], handbells: [0.22, 0.84], kneeler: [0.66, 0.33], pillar_gothic: [0.5, 0.5], pillar_gothic_stump: [0.5, 0.5] };
/** Things you can walk through or around: each foot is its own solid, as [x, z, radius] from the ground point. */
export const PROP_PARTS: Record<string, [number, number, number][]> = { arch_gothic: [[-1.1, 1.1, 0.52], [1.1, -1.1, 0.52]], clockwork: [[-0.3, 1, 0.5], [0.3, 0.05, 0.62], [0.95, -1.05, 0.5]], 'orchard/ivy-arch': [[-1.05, 1.05, 0.55], [0.95, -0.95, 0.5]], 'orchard/banner-gateway': [[-1.3, 1.3, 0.6], [1.3, -1.3, 0.6]] };
export interface Solid { x: number; z: number; r: number; id?: string; box?: [number, number]; tall: boolean }

const inFloor = (f: Floor, x: number, z: number) => { if ('r' in f) return x >= f.r[0] && x <= f.r[2] && z >= f.r[1] && z <= f.r[3]; if ('c' in f) return Math.hypot(x - f.c[0], z - f.c[1]) <= f.c[2]; const [x0, z0, x1, z1, w] = f.p, dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz, t = clamp(((x - x0) * dx + (z - z0) * dz) / L); return Math.hypot(x - x0 - dx * t, z - z0 - dz * t) <= w / 2; };
/** How far inside a floor's edge a point is, in metres; negative means past it. The edges the player walks along and the edges that are drawn both come from these shapes. */
const within = (f: Floor, x: number, z: number) => { if ('r' in f) return Math.min(x - f.r[0], f.r[2] - x, z - f.r[1], f.r[3] - z); if ('c' in f) return f.c[2] - Math.hypot(x - f.c[0], z - f.c[1]); const [x0, z0, x1, z1, w] = f.p, dx = x1 - x0, dz = z1 - z0, t = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)); return w / 2 - Math.hypot(x - x0 - dx * t, z - z0 - dz * t); };
export const floorIn = (d: RoomDef, x: number, z: number): number => { let m = -99; for (const f of d.floor) m = Math.max(m, within(f, x, z)); for (const c of d.cut ?? []) m = Math.min(m, -within(c, x, z)); return m; };
export const floorAt = (d: RoomDef, x: number, z: number): Floor | null => { for (let i = d.floor.length - 1; i >= 0; i--) if (inFloor(d.floor[i], x, z)) { if (d.cut?.some(c => inFloor(c, x, z))) return null; return d.floor[i]; } return null; };

export class Level {
  def: RoomDef; cell = 0.25; nx: number; nz: number; d: Float32Array; solids: Solid[] = []; flow: Float32Array; fx: number; fz: number; private q: Int32Array;
  constructor(def: RoomDef) {
    this.def = def; this.nx = Math.ceil(def.size[0] / this.cell); this.nz = Math.ceil(def.size[1] / this.cell); this.d = new Float32Array(this.nx * this.nz);
    this.fx = Math.ceil(def.size[0] * 2); this.fz = Math.ceil(def.size[1] * 2); this.flow = new Float32Array(this.fx * this.fz).fill(1e9); this.q = new Int32Array(this.fx * this.fz);
    for (const w of def.walls ?? []) { const [x0, z0, x1, z1] = w.l, n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.45)); for (let i = 0; i <= n; i++) this.solids.push({ x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n, r: 0.42, tall: w.h > 0.9 }); }
    for (const [k, x, z, o] of def.props) { if (PROP_PARTS[k] && o?.r === undefined && !o?.box) { for (const [dx, dz, r] of PROP_PARTS[k]) this.solids.push({ x: x + dx, z: z + dz, r, id: o?.id, tall: !o?.low }); continue; } const bx = (o?.box ?? (o?.r === undefined ? PROP_BOX[k] : undefined)) as [number, number] | undefined; if (bx) this.solids.push({ x, z, r: 0, box: bx, tall: !o?.low }); else { const r = o?.r ?? PROP_R[k] ?? 0; if (r > 0) this.solids.push({ x, z, r, id: o?.id, tall: !o?.low }); } }
    (def.pillars ?? []).forEach(([x, z], i) => this.solids.push({ x, z, r: 0.6, id: `pillar${i}`, tall: true })); this.rebuild();
  }
  remove(id: string) { const n = this.solids.length; this.solids = this.solids.filter(s => s.id !== id); if (this.solids.length !== n) this.rebuild(); }
  /** Chamfer distance to the nearest edge or solid. */
  rebuild() {
    const { nx, nz, d, cell } = this; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * cell, z = (j + 0.5) * cell; let ok = !!floorAt(this.def, x, z); if (ok) for (const s of this.solids) { if (s.box ? Math.abs(x - s.x) < s.box[0] && Math.abs(z - s.z) < s.box[1] : (x - s.x) ** 2 + (z - s.z) ** 2 < s.r * s.r) { ok = false; break; } } d[j * nx + i] = ok && i > 0 && j > 0 && i < nx - 1 && j < nz - 1 ? 99 : 0; }
    const a = cell, b = cell * Math.SQRT2, at = (i: number, j: number) => (i < 0 || j < 0 || i >= nx || j >= nz ? 0 : d[j * nx + i]);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (d[k]) d[k] = Math.min(d[k], at(i - 1, j) + a, at(i, j - 1) + a, at(i - 1, j - 1) + b, at(i + 1, j - 1) + b); }
    for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; if (d[k]) d[k] = Math.min(d[k], at(i + 1, j) + a, at(i, j + 1) + a, at(i + 1, j + 1) + b, at(i - 1, j + 1) + b); }
  }
  dist(x: number, z: number): number { const { nx, nz, cell, d } = this, gx = x / cell - 0.5, gz = z / cell - 0.5, i = Math.floor(gx), j = Math.floor(gz); if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return 0; const u = gx - i, w = gz - j, k = j * nx + i; return (d[k] * (1 - u) + d[k + 1] * u) * (1 - w) + (d[k + nx] * (1 - u) + d[k + nx + 1] * u) * w - cell * 0.5; }
  /** Slides a circle out of walls and away from the water. */
  resolve(x: number, z: number, r: number, px = x, pz = z): [number, number] {
    for (let n = 0; n < 5; n++) { const d = this.dist(x, z); if (d >= r) return [x, z]; const e = 0.2; let gx = this.dist(x + e, z) - this.dist(x - e, z), gz = this.dist(x, z + e) - this.dist(x, z - e); const l = Math.hypot(gx, gz); if (l < 1e-5) return [px, pz]; gx /= l; gz /= l; const s = Math.min(0.3, r - d + 0.002); x += gx * s; z += gz * s; }
    return this.dist(x, z) < r * 0.5 ? [px, pz] : [x, z];
  }
  walkLine(x0: number, z0: number, x1: number, z1: number, r: number) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.3); for (let i = 1; i <= n; i++) if (this.dist(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) < r) return false; return true; }
  /** Distance along a ray before a tall solid. */
  shot(x: number, z: number, a: number, max: number, pad = 0.05): { d: number; id?: string } { const c = Math.cos(a), s = Math.sin(a); let best = max, id: string | undefined; for (const o of this.solids) { if (!o.tall) continue; if (o.box) { for (let t = 0; t < best; t += 0.2) if (Math.abs(x + c * t - o.x) < o.box[0] + pad && Math.abs(z + s * t - o.z) < o.box[1] + pad) { best = t; id = undefined; break; } continue; } const dx = o.x - x, dz = o.z - z, t = dx * c + dz * s, q = dx * dx + dz * dz - t * t, r = o.r + pad; if (t < 0 || q > r * r) continue; const h = Math.max(0, t - Math.sqrt(r * r - q)); if (h < best) { best = h; id = o.id; } } return { d: best, id }; }
  /** Breadth-first field toward the hero, for walkers without a clear line. */
  updateFlow(tx: number, tz: number, r = 0.3) {
    const { fx, fz, flow, q } = this; flow.fill(1e9); const s = Math.floor(tz * 2) * fx + Math.floor(tx * 2); if (s < 0 || s >= flow.length) return; let h = 0, t = 0; flow[s] = 0; q[t++] = s;
    while (h < t) { const k = q[h++], i = k % fx, j = (k / fx) | 0, v = flow[k] + 1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= fx || z >= fz) continue; const n = z * fx + x; if (flow[n] <= v) continue; if (this.dist((x + 0.5) / 2, (z + 0.5) / 2) < r * 0.6) continue; flow[n] = v; q[t++] = n; } }
  }
  /** The nearest standing room to a point, on ground joined to the hero's. Winged things can fall over water; what they drop can't. */
  land(x: number, z: number, hx: number, hz: number, r = 0.45): [number, number] { this.updateFlow(hx, hz); const ok = (a: number, b: number) => { if (this.dist(a, b) < r) return false; const k = Math.floor(b * 2) * this.fx + Math.floor(a * 2); return k >= 0 && k < this.flow.length && this.flow[k] < 1e8; }; if (ok(x, z)) return [x, z]; for (let d = 0.25; d < 12; d += 0.25) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (ok(X, Z)) return [X, Z]; } return [hx, hz]; }
  flowDir(x: number, z: number): [number, number] { const { fx, fz, flow } = this, i = Math.floor(x * 2), j = Math.floor(z * 2); let best = 1e9, bx = 0, bz = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = i + a, Z = j + b; if (X < 0 || Z < 0 || X >= fx || Z >= fz) continue; const v = flow[Z * fx + X] + (a && b ? 0.4 : 0); if (v < best) { best = v; bx = (X + 0.5) / 2 - x; bz = (Z + 0.5) / 2 - z; } } const l = Math.hypot(bx, bz) || 1; return [bx / l, bz / l]; }
}

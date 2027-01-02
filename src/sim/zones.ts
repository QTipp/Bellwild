// Joins the areas of a zone into one map. Each area keeps its own file, in its own coordinates; zones.json says where it goes and how you walk there.
// Areas are placed after one another, so moving one carries everything beyond it. Passages are given in the coordinates of the area they start from.
import Z from '../data/zones.json' with { type: 'json' };
import { ROOMS } from './rooms.ts';
import { BREAKS, floorBox, floorIn, type Act, type Floor, type GateDef, type Prop, type RoomDef, type Wall } from './level.ts';
import { questly } from './leavings.ts';
import FILL from '../data/fill.json' with { type: 'json' };
import { DRESSING, clearWater, dressed, reaches, type Dress } from './places.ts';

interface AreaAt { id: string; after?: string; by?: [number, number]; /** scenery that has to make way for a passage */ move?: Record<string, [number, number]>; /** where the boat home is boarded, if that moves too */ exit?: [number, number]; /** shuts behind her while the boss here lives */ ring?: number[]; /** drawn at its own size however large the zone is: a boss's ring, held by the spot where you walk in */ pin?: [number, number]; /** keeps its place beside this area, also at its own size */ with?: string }
interface Way { from: string; to: string; floor: Floor[]; gate?: number[]; /** a way bell: rest here, and start here again */ rest?: [number, number]; props?: RoomDef['props']; dial?: [number, number, number] }
interface Zone { id: string; name: string; act: number; /** how many times larger the ground is than the areas' own files. Scenery and people keep their size */ k?: number; areas: AreaAt[]; ways: Way[] }
const MARGIN = 6, shiftFloor = (f: Floor, x: number, z: number, k = 1): Floor => ('r' in f ? { ...f, r: [f.r[0] * k + x, f.r[1] * k + z, f.r[2] * k + x, f.r[3] * k + z] } : 'c' in f ? { ...f, c: [f.c[0] * k + x, f.c[1] * k + z, f.c[2] * k] } : { ...f, p: [f.p[0] * k + x, f.p[1] * k + z, f.p[2] * k + x, f.p[3] * k + z, f.p[4] * k] }) as Floor;
type N = number[]; const four = (q: N, x: number, z: number, k = 1) => [q[0] * k + x, q[1] * k + z, q[2] * k + x, q[3] * k + z, ...q.slice(4)], two = (q: N, x: number, z: number, k = 1) => [q[0] * k + x, q[1] * k + z, ...q.slice(2)], named = (q: any[], x: number, z: number, k = 1) => [q[0], q[1] * k + x, q[2] * k + z, ...q.slice(3)];
/** How every kind of dressing moves with its area. Anything not listed has no place of its own. */
const DRESS: Record<string, (v: any, x: number, z: number, k: number) => any> = {
  ...Object.fromEntries(['plinths', 'cord', 'inlay', 'steps'].map(n => [n, (v: N[], x: number, z: number, k: number) => v.map(q => four(q, x, z, k))])), ...Object.fromEntries(['columns', 'dials', 'prints', 'arches', 'roofs'].map(n => [n, (v: N[], x: number, z: number, k: number) => v.map(q => two(q, x, z, k))])),
  ...Object.fromEntries(['boats', 'trees', 'far', 'signs', 'decals'].map(n => [n, (v: any[][], x: number, z: number, k: number) => v.map(q => named(q, x, z, k))])), backs: (v: any[][], x, z, k) => v.map(([a, c, p, q, ...r]) => (a === 'x' ? [a, c * k + x, p * k + z, q * k + z, ...r] : [a, c * k + z, p * k + x, q * k + x, ...r])), rosette: (v, x, z, k) => named(v, x, z, k), chest: (v, x, z, k) => two(v, x, z, k), demo: (v, x, z, k) => ({ ...v, from: two(v.from, x, z, k) }),
};
/** Larger ground, same furniture: whatever stood by an edge stands just as close to it, and the rest spreads out. */
function snug(d: RoomDef, a: number, b: number, k: number, reach = 1.7): [number, number] {
  if (k === 1) return [a, b]; const v = floorIn(d, a, b); if (v > reach || v < -4.6) return [a * k, b * k]; const e = 0.06, gx = floorIn(d, a + e, b) - floorIn(d, a - e, b), gz = floorIn(d, a, b + e) - floorIn(d, a, b - e), l = Math.hypot(gx, gz); if (l < e * 0.5) return [a * k, b * k];
  const nx = gx / l, nz = gz / l; return [(a - nx * v) * k + nx * v, (b - nz * v) * k + nz * v];
}
/** Bookcases stand shoulder to shoulder. On a longer wall the row is made longer, not gappier. */
const ROWS: Record<string, 0 | 1> = { shelf_x: 1, shelf_z: 0 }, CASE = 1.92;
function rows(old: Prop[], now: Prop[]): Prop[] {
  const out: Prop[] = []; for (let i = 0; i < old.length; i++) { const ax = ROWS[old[i][0]]; if (ax === undefined) { out.push(now[i]); continue; } let j = i; const along = (n: number) => old[n][1 + ax] as number, side = (n: number) => old[n][2 - ax] as number; while (j + 1 < old.length && old[j + 1][0] === old[i][0] && Math.abs(along(j + 1) - along(j) - CASE) < 0.02 && Math.abs(side(j + 1) - side(j)) < 0.02) j++;
    const from = now[i][1 + ax] as number, to = now[j][1 + ax] as number, n = j === i ? 0 : Math.round((to - from) / CASE); for (let q = 0; q <= n; q++) { const p = [...now[i]] as Prop; (p as any)[1 + ax] = from + q * CASE; out.push(p); } i = j; } return out;
}
/** The same area somewhere else, on ground `k` times larger. Names that only had to be unique inside one room get the area in front. */
export function shifted(d: RoomDef, x: number, z: number, k = 1): RoomDef {
  const S = (s: string) => `${d.id}.${s}`, put = <T extends { at: [number, number] }>(a: T): T => ({ ...a, at: [a.at[0] * k + x, a.at[1] * k + z] }), by = (v: any[][] | undefined, reach?: number) => v?.map(q => [q[0], ...snug(d, q[1], q[2], k, reach).map((c, n) => c + (n ? z : x)), ...q.slice(3)]);
  const D = d.dress ? Object.fromEntries(Object.entries(d.dress).map(([n, v]) => [n, ['boats', 'far', 'trees'].includes(n) ? by(v) : DRESS[n] ? DRESS[n](v, x, z, k) : v])) : undefined, moved = by(d.props) as Prop[];
  /** Something used keeps its distance from the thing it belongs to. */
  const beside = <T extends { at: [number, number] }>(a: T, id?: string): T => { if (k === 1) return put(a); let best = -1, far = 1.7; for (const [i, p] of d.props.entries()) { const q = Math.hypot(p[1] - a.at[0], p[2] - a.at[1]); if (id && p[3]?.id === id) { best = i; break; } if (!id && q < far) { far = q; best = i; } } return best < 0 ? put(a) : { ...a, at: [a.at[0] - d.props[best][1] + moved[best][1], a.at[1] - d.props[best][2] + moved[best][2]] }; };
  return { ...d, at: [x, z], size: [d.size[0] * k, d.size[1] * k], floor: d.floor.map(f => shiftFloor(f, x, z, k)), cut: d.cut?.map(f => shiftFloor(f, x, z, k)), walls: d.walls?.map(w => ({ ...w, l: four(w.l, x, z, k) }) as Wall), props: (k === 1 ? moved : rows(d.props, moved)).map(([n, a, b, o]) => (o ? [n, a, b, o.id?.startsWith('st_') ? { ...o, id: `st_${S(o.id.slice(3))}` } : o] : [n, a, b])),
    spawns: d.spawns?.map(put), exits: d.exits.map(put), acts: d.acts?.map(a => beside(a)), start: [d.start[0] * k + x, d.start[1] * k + z], arena: d.arena && [d.arena[0] * k + x, d.arena[1] * k + z, d.arena[2] * k], pillars: d.pillars?.map(p => [p[0] * k + x, p[1] * k + z]),
    hard: d.hard?.map(h => [h[0] * k + x, h[1] * k + z, h[2]]), stations: d.stations?.map(s => ({ ...beside(s, `st_${s.id}`), id: S(s.id) })), lights: d.lights?.map(l => [l[0] * k + x, l[1] * k + z, l[2] * Math.sqrt(k), ...l.slice(3)] as unknown as NonNullable<RoomDef['lights']>[number]), dress: D };
}
/** What was added to an area once it was made larger: islands off its edges, things to hide behind, things to break, and packs. Coordinates count from the area's own corner. */
export interface Fill { floor?: Floor[]; props?: Prop[]; spawns?: NonNullable<RoomDef['spawns']>; breaks?: [string, number, number][]; chests?: [number, number][] }
const fill = FILL as unknown as Record<string, Fill>;
function filled(d: RoomDef): RoomDef {
  const f = fill[d.id] ?? {}, [x, z] = d.at!; if (d.safe) return d; const loose = (p: Prop) => !!BREAKS[p[0]] && !p[3]; /* what was already standing about breaks too */ d = { ...d, breaks: d.props.filter(loose).map(p => [p[0], p[1], p[2]]), props: d.props.filter(p => !loose(p)) };
  return { ...d, floor: [...d.floor, ...(f.floor ?? []).map(q => shiftFloor(q, x, z))], props: [...d.props, ...(f.props ?? []).map(p => [p[0], p[1] + x, p[2] + z, ...p.slice(3)] as Prop)], spawns: [...(d.spawns ?? []), ...(f.spawns ?? []).map(s => ({ ...s, at: [s.at[0] + x, s.at[1] + z] as [number, number] }))], breaks: [...d.breaks!, ...(f.breaks ?? []).map(b => [b[0], b[1] + x, b[2] + z] as [string, number, number]), ...(f.chests ?? []).map(c => ['chest', c[0] + x, c[1] + z] as [string, number, number])] };
}
function join(q: Zone, plain = false, wider: Record<string, Dress> = {}): RoomDef {
  const K = q.k ?? 1, own = new Set(q.areas.map(a => a.id)), pos: Record<string, [number, number]> = {}, spot: Record<string, [number, number, number]> = {};
  for (const a of q.areas) { const b = a.after ? pos[a.after] : [0, 0], p = (pos[a.id] = [b[0] + (a.by?.[0] ?? 0), b[1] + (a.by?.[1] ?? 0)]), w = a.with ? spot[a.with] : null; spot[a.id] = w ? [w[0] + p[0] - pos[a.with!][0], w[1] + p[1] - pos[a.with!][1], 1] : a.pin ? [K * (p[0] + a.pin[0]) - a.pin[0], K * (p[1] + a.pin[1]) - a.pin[1], 1] : [K * p[0], K * p[1], K]; }
  // slide the whole map so that nothing has a negative coordinate
  const reach = (id: string, n: number, far: boolean) => { const B = [...(plain ? [] : fill[id]?.floor ?? []).map(floorBox), ...reaches(wider[id])].map(b => b[n + (far ? 2 : 0)]), own = far ? ROOMS[id].size[n] * spot[id][2] : 0; return far ? Math.max(own, ...B) : Math.min(own, ...B); };
  const lo = [0, 1].map(n => Math.floor(Math.min(...q.areas.map(a => spot[a.id][n] + reach(a.id, n, false)))) - MARGIN), at = (id: string): [number, number, number] => [spot[id][0] - lo[0], spot[id][1] - lo[1], spot[id][2]], hi = [0, 1].map(n => Math.ceil(Math.max(...q.areas.map(a => at(a.id)[n] + reach(a.id, n, true)))) + MARGIN);
  const areas = clearWater(q.areas.map(a => { const r = ROOMS[a.id], D = { ...r.dress }, moved = (v: any[] | undefined) => v?.map(p => (a.move?.[p[0]] ? [p[0], ...a.move[p[0]], ...p.slice(3)] : p)); if (a.move) { if (D.far) D.far = moved(D.far); if (D.boats) D.boats = moved(D.boats); }
    const d = shifted({ ...r, dress: D, exits: r.exits.map(e => (a.exit && e.to === 'quay' ? { ...e, at: a.exit } : e)) }, ...at(a.id)); return (plain ? (v: RoomDef) => v : (v: RoomDef) => questly(dressed(filled(v), wider[v.id])))({ ...d, exits: d.exits.filter(e => !own.has(e.to)), doors: d.exits.map(e => e.at) }); }), wider);
  const index = (id: string) => q.areas.findIndex(a => a.id === id), gates: GateDef[] = [];
  const ways = q.ways.map(w => { const [x, z, k] = at(w.from), a = areas[index(w.from)], floor = w.floor.map(f => shiftFloor(f, x, z, k)), B = floor.map(floorBox), x0 = Math.min(...B.map(b => b[0])), z0 = Math.min(...B.map(b => b[1])), D = a.dress ?? {}; if (w.gate) gates.push({ id: `gate:${w.from}`, l: four(w.gate, x, z, k) as GateDef['l'], kind: 'way', area: index(w.from) });
    const props = (w.props ?? []).map(p => [p[0], p[1] * k + x, p[2] * k + z, p[3]] as RoomDef['props'][number]), acts: Act[] = []; if (w.rest) { const at: [number, number] = [w.rest[0] * k + x, w.rest[1] * k + z]; props.push(['waybell', at[0], at[1]]); acts.push({ id: `bell:${w.to}`, kind: 'bell', at, label: 'Rest at the bell', area: w.to }); }
    return { id: `${w.from}>${w.to}`, act: q.act, name: '', biome: a.biome, size: [Math.max(...B.map(b => b[2])) - x0, Math.max(...B.map(b => b[3])) - z0], at: [x0, z0], floor, props, exits: [], acts, start: [x0, z0], dress: { clean: true, bare: true, wall: D.wall, edge: D.edge, drop: D.drop, look: D.look, dials: w.dial && [two(w.dial, x, z, k)] } } as RoomDef; });
  for (const [i, a] of q.areas.entries()) if (a.ring) gates.push({ id: `ring:${a.id}`, l: four(a.ring, ...at(a.id)) as GateDef['l'], kind: 'ring', area: i });
  const parts = [...areas, ...ways]; return { id: q.id, act: q.act, name: q.name, biome: areas[0].biome, size: [hi[0], hi[1]], floor: parts.flatMap(p => p.floor.map(f => (p.cut?.length ? { ...f, cut: [...(f.cut ?? []), ...p.cut] } : f))), walls: parts.flatMap(p => p.walls ?? []), props: parts.flatMap(p => p.props), pillars: parts.flatMap(p => p.pillars ?? []), stations: parts.flatMap(p => p.stations ?? []), breaks: parts.flatMap(p => p.breaks ?? []), exits: [], start: areas[0].start, areas, ways, gates };
}
export const ZONES: Record<string, RoomDef> = Object.fromEntries((Z as unknown as Zone[]).map(q => [q.id, join(q, false, DRESSING)]));
/** The same maps before anything was added. tools/fill.ts starts from these. */
export const bareZones = (): RoomDef[] => (Z as unknown as Zone[]).map(q => join(q, true));
/** The maps with their packs and side paths, and with other dressing than the game's, or none. tools/dress.ts lays the wider world out on these. */
export const zonesWith = (wider: Record<string, Dress> = {}): Record<string, RoomDef> => Object.fromEntries((Z as unknown as Zone[]).map(q => [q.id, join(q, false, wider)]));
const where = new Map((Z as unknown as Zone[]).flatMap(q => q.areas.map(a => [a.id, q.id] as const)));
/** The zone an area belongs to. The quay and the two scene rooms stand on their own. */
export const zoneOf = (id: string): string | undefined => where.get(id);

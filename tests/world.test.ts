// The wider world: what stands in it, that you can reach it, and where its walls are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildRoom } from '../src/render/room.ts';
import { tiltOf } from '../src/core/view.ts';
import { Level, floorAt, floorIn, type Floor, type RoomDef } from '../src/sim/level.ts';
import { BUILDS, PIECES } from '../src/sim/pieces.ts';
import { LANDMARKS, REGIONS, landmarks } from '../src/sim/places.ts';
import { ROOMS } from '../src/sim/routes.ts';
import { ZONES } from '../src/sim/zones.ts';
import { ENEMIES } from '../src/sim/world.ts';
const MAPS: Record<string, RoomDef> = { quay: ROOMS.quay, ...ZONES }, names = (n: string) => JSON.parse(readFileSync(`assets/sprites/${n}.json`, 'utf8')).names as string[], parts = (z: RoomDef) => (z.areas ? [...z.areas, ...(z.ways ?? [])] : [z]), all = <T>(z: RoomDef, k: string) => parts(z).flatMap(p => (p.dress?.[k] as T[] | undefined) ?? []);

test('five regions of three neighbourhoods, and each of the forty-five landmarks stands in the world exactly once', () => {
  assert.equal(REGIONS.length, 5); for (const r of REGIONS) { assert.equal(r.districts.length, 3, r.name); assert.ok(MAPS[r.map], r.map); } const at = Object.values(MAPS).flatMap(z => landmarks(z)); assert.equal(LANDMARKS.size, 45); assert.equal(at.length, 45); assert.equal(new Set(at.map(l => l.id)).size, 45);
  for (const r of REGIONS) { const mine = at.filter(l => l.id.startsWith(`${r.key}/`)); assert.equal(mine.length, 9, r.name); for (const d of r.districts) assert.equal(mine.filter(l => l.district?.id === d.id).length, 3, `${d.name}: ${mine.filter(l => l.district?.id === d.id).map(l => l.id)}`); }
});
test('every piece of scenery has a drawing, and you can walk right up to every landmark', () => {
  for (const [id, z] of Object.entries(MAPS)) { const L = new Level(z); L.updateFlow(...z.start, 0.5, 1e9); for (const a of parts(z)) for (const [k] of a.props) if (k.includes('/') && !/^(quay|orchard)\//.test(k) && !PIECES[k]) assert.fail(`${id}: no ${k}`);
    for (const l of landmarks(z)) { const B = BUILDS[l.id], r = B ? Math.max(...B.r.map(Math.abs)) : Math.max(0.5, ...(PIECES[l.id].solid ?? []).map(s => Math.hypot(s[0], s[1]) + (s.length === 3 ? s[2] : Math.hypot(s[2], s[3])))); let near = false; for (let i = 0; i < 48 && !near; i++) /* the witness book lies across the water from the ring, for looking at */ for (const d of l.id === 'archive/witness-book' ? [5, 6, 6.5] : [0.5, 1, 1.6, 2.4, 3.4]) { const t = i / 48 * Math.PI * 2, x = l.x + Math.cos(t) * (r + d), y = l.z + Math.sin(t) * (r + d), k = Math.floor(y * 2) * L.fx + Math.floor(x * 2); if (L.dist(x, y) > 0.34 && L.flow[k] < 1e8) { near = true; break; } } assert.ok(near, `${id}: nobody can get near ${l.id}`); } }
});
/** Water and open air inside a map: places with no ground that have ground close by on all four sides. */
function gaps(z0: RoomDef, reach: number): { x: number; y: number; m2: number }[] {
  /* a stair that hangs over a gap doesn't fill it */ const z = { ...z0, floor: z0.floor.filter(f => !f.g) };
  const S = 0.5, W = Math.ceil(z.size[0] / S), H = Math.ceil(z.size[1] / S), sunk = Math.min(0, ...parts(z).map(p => (p.dress?.sunk as number | undefined) ?? 0)), wild = { floor: sunk > -1 ? all<Floor>(z, 'wild') : [] } as unknown as RoomDef, slabs = all<number[]>(z, 'plinths'), G = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) * S, y = (j + 0.5) * S; if (floorAt(z, x, y) || wild.floor.length && floorIn(wild, x, y) > 0 || slabs.some(p => x > p[0] && x < p[2] && y > p[1] && y < p[3])) G[j * W + i] = 1; }
  const n = Math.round(reach / S), see = (i: number, j: number, a: number, b: number) => { for (let d = 1; d <= n; d++) { const X = i + a * d, Y = j + b * d; if (X < 0 || Y < 0 || X >= W || Y >= H) return false; if (G[Y * W + X]) return true; } return false; }, out: { x: number; y: number; m2: number }[] = [], seen = new Uint8Array(W * H), hole = (i: number, j: number) => !G[j * W + i] && see(i, j, 1, 0) && see(i, j, -1, 0) && see(i, j, 0, 1) && see(i, j, 0, -1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (seen[j * W + i] || !hole(i, j)) continue; const q = [[i, j]]; seen[j * W + i] = 1; let a = 0; while (q.length) { const [x, y] = q.pop()!; a++; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= W || Y >= H || seen[Y * W + X] || !hole(X, Y)) continue; seen[Y * W + X] = 1; q.push([X, Y]); } } out.push({ x: i * S, y: j * S, m2: a * S * S }); } return out;
}
test('the Tower is one terrace: there is no drop anywhere inside it, only round the outside', () => { assert.deepEqual(gaps(ZONES.tower, 24).filter(g => g.m2 > 2), []); });
test('the high walls have no windows, and inside a map the ground slopes down instead of ending at a wall', () => {
  const wall = names('wall'), high = new Set(ZONES.tower.areas!.map(a => a.dress?.edge)); assert.deepEqual([...high], ['rampart']);
  for (const id of ['orchard', 'foundry', 'archive']) { const z = ZONES[id], a = buildRoom(z, new Level(z), { floor: names(tiltOf(z.biome) === 22 ? 'floor' : 'floorlow'), wall }), f = new Float32Array(a.walls), b = new Uint8Array(a.walls), edge = wall.indexOf('edge'), field = { floor: all<Floor>(z, 'wild'), cut: all<Floor>(z, 'holes') } as unknown as RoomDef; let n = 0;
    for (let t = 0; t + 41 < f.length; t += 42) { if (b[t * 4 + 20] !== edge) continue; const X = [0, 1, 2, 5].map(v => f[t + v * 7]), Y = [0, 1, 2, 5].map(v => f[t + v * 7 + 1]), Z = [0, 1, 2, 5].map(v => f[t + v * 7 + 2]), x = (Math.min(...X) + Math.max(...X)) / 2, y = (Math.min(...Z) + Math.max(...Z)) / 2; if (Math.max(...Y) > 0.02 || Math.min(...Y) > -1) continue; const [u, v] = Math.max(...X) - Math.min(...X) < 0.01 ? [0.45, 0] : [0, 0.45]; if (floorIn(field, x + u, y + v) > 0.1) n++; } assert.equal(n, 0, `${id}: ${n} walls against a field`); }
});
test('every pack on the new ground stands on it, with room to move, and none waits by a landing', () => { let n = 0; for (const z of Object.values(ZONES)) { const L = new Level(z); for (const a of z.areas!) for (const s of a.spawns ?? []) { if ((s.pack ?? 0) < 60) continue; n++; assert.ok(ENEMIES[s.k], s.k); assert.ok(L.dist(...s.at) > 0.5, `${a.id}: ${s.k} at ${s.at}`); assert.ok(z.areas!.every(b => Math.hypot(b.start[0] - s.at[0], b.start[1] - s.at[1]) > 6), `${s.k} waits by a landing`); } } assert.ok(n > 30, `${n}`); });

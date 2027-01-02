// The wider maps: who may be met and when, how far apart the bosses stand, and what there is to find between them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ZONES } from '../src/sim/zones.ts';
import { Level, type RoomDef } from '../src/sim/level.ts';
import { SEATS, onMap } from '../src/sim/sites.ts';
import { ENEMIES, NOOP } from '../src/sim/world.ts';
import { nooks, nookFlag } from '../src/sim/places.ts';
import { at, stand } from './stages.ts';
import LANE from '../src/data/rooms1.json' with { type: 'json' };
import S from '../src/data/story.json' with { type: 'json' };

/** Paths over the ground half a metre at a time, the way she would walk, with every gate open. */
function ground(z: RoomDef) {
  const C = 0.5, L = new Level({ ...z, gates: [] } as RoomDef), W = Math.ceil(z.size[0] / C), H = Math.ceil(z.size[1] / C), ok = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) ok[j * W + i] = +(L.dist((i + 0.5) * C, (j + 0.5) * C) > 0.3);
  const near = (x: number, y: number) => { let k = -1, b = 9; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const u = Math.floor(x / C) + i, v = Math.floor(y / C) + j, d = Math.hypot((u + 0.5) * C - x, (v + 0.5) * C - y); if (u >= 0 && v >= 0 && u < W && v < H && ok[v * W + u] && d < b) { b = d; k = v * W + u; } } return k; };
  return { m2: ok.reduce((a, b) => a + b, 0) * C * C, from: (x: number, y: number) => { const D = new Float32Array(W * H).fill(1e9), s = near(x, y), B: number[][] = [[s]]; D[s] = 0; for (let b = 0; b < B.length; b++) for (const k of B[b] ?? []) { if (Math.floor(D[k] * 2) < b) continue; const i = k % W, j = (k - i) / W; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + a, v = j + c, m = v * W + u; if (u < 0 || v < 0 || u >= W || v >= H || !ok[m] || a && c && (!ok[j * W + u] || !ok[v * W + i])) continue; const d = D[k] + C * (a && c ? Math.SQRT2 : 1); if (d < D[m] - 1e-4) { D[m] = d; (B[Math.floor(d * 2)] ??= []).push(m); } } } return (X: number, Y: number) => { const k = near(X, Y); return k < 0 ? 1e9 : D[k]; }; } };
}
const REGIONS = ['orchard', 'foundry', 'archive', 'tower'] as const;

test('nobody meets an optional boss before the Hart is beaten, and after that they come chapter by chapter', () => {
  const first: Record<string, number> = { orchard: 5, foundry: 6, archive: 10, tower: 13 }, met = new Set<string>(); for (let c = 1; c <= 18; c++) for (const z of REGIONS) { const g = at('ada', c), a = ZONES[z].areas![0].id; g.enter(a); const w = g.world, here = [...w.sites.map(s => s.id), ...w.foes.filter(f => f.rank === 'chief').map(f => f.k)]; for (const id of here) { met.add(id); assert.ok(ENEMIES[id].from! <= c, `${id} is out in chapter ${c}, and belongs to chapter ${ENEMIES[id].from}`); } if (c < first[z]) assert.deepEqual(here, [], `${z} in chapter ${c}`); if (c === 18) for (const s of SEATS) if (onMap(s, ZONES[z]) && s.role !== 'secret') assert.ok(here.includes(s.id), `${s.id} never comes`); }
  assert.ok(met.size >= 24, `${met.size} of them stand about by the end`); for (const s of SEATS) assert.ok(ENEMIES[s.id].from! >= 5, s.id);
});
test('the bosses stand far from where she lands and far from one another, by the way she would walk', () => {
  for (const z of REGIONS) { const Z = ZONES[z], g = ground(Z), land = g.from(...Z.start), all = [...SEATS.flatMap(s => { const m = onMap(s, Z); return m ? [[s.id, m.x, m.z] as const] : []; }), ...Z.areas!.filter(a => a.arena && a.boss).map(a => [a.boss as string, a.arena![0], a.arena![1]] as const)]; assert.equal(all.length, 10, z); assert.ok(g.m2 > 14000, `${z} has ${g.m2} m² to walk on`);
    for (const [i, [id, x, y]] of all.entries()) { assert.ok(land(x, y) > 64 && land(x, y) < 1e8, `${id} is ${land(x, y).toFixed(0)} m from the landing`); const d = g.from(x, y); for (const [o, u, v] of all.slice(0, i)) assert.ok(d(u, v) > 44, `${id} and ${o} are ${d(u, v).toFixed(0)} m apart`); } }
});
test('every quiet corner has a name and a line, can be walked to, and pays once', () => {
  const N = S.nooks as unknown as Record<string, [string, string]>, ids: string[] = []; for (const z of REGIONS) { const Z = ZONES[z], far = ground(Z).from(...Z.start), l = nooks(Z); assert.ok(l.length >= 9, `${z} has ${l.length}`); for (const n of l) { ids.push(n.id); assert.ok(N[n.id]?.[0].length > 3 && N[n.id][1].length > 15, `${n.id} has no name or no line`); assert.ok(far(n.x, n.z) < 1e8, `nobody can get to ${n.id}`); } for (const [i, a] of l.entries()) for (const b of l.slice(0, i)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 14, `${a.id} and ${b.id} are one place`); }
  assert.equal(new Set(ids).size, ids.length); for (const id of Object.keys(N)) assert.ok(ids.includes(id), `${id} is nowhere`);
  const g = at('kit', 2), n = nooks(ZONES.orchard)[0]; g.enter('orchard1'); g.queue = []; stand(g, [g.def.id, n.x, n.z]); const w = g.world; w.foes = []; const was = [g.p.level, g.p.xp].join(); for (let i = 0; i < 90; i++) g.step(NOOP); assert.equal(g.p.flags[nookFlag(n.id)], 1); const got = [g.p.level, g.p.xp].join(); assert.notEqual(got, was); stand(g, [g.def.id, n.x + 30, n.z]); for (let i = 0; i < 30; i++) g.step(NOOP); stand(g, [g.def.id, n.x, n.z]); for (let i = 0; i < 90; i++) g.step(NOOP); assert.equal([g.p.level, g.p.xp].join(), got, 'and only once');
});
test('the harbour gate has doors, and the last lesson stands in front of them', () => {
  const lane = (LANE as unknown as RoomDef[]).find(r => r.id === 'lane')!, gate = lane.gates!.find(g => g.id === 'gate:fin')!; assert.equal(gate.look, 'doors'); const [x0, z0, x1, z1] = gate.l; assert.equal(z0, z1, 'straight across the way'); assert.ok(x1 - x0 > 3, 'wide enough for a cart'); assert.ok(lane.exits.every(e => e.at[1] < z0), 'the way into town lies behind it');
});

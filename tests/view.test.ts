// The angle the ground is seen from, and the soft shading where things meet it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadPNG } from '../tools/forge/png.ts';
import { LEVEL, LOW, MX, tiltOf, view } from '../src/core/view.ts';
import { DARKEST, clearShade, hidden, shadeAt, shadeMap } from '../src/render/shade.ts';
import { buildRoom } from '../src/render/room.ts';
import { Level, PROP_BOX, floorIn } from '../src/sim/level.ts';
import { ROOMS } from '../src/sim/routes.ts';
const names = (n: string) => JSON.parse(readFileSync(`assets/sprites/${n}.json`, 'utf8')).names as string[], wall = names('wall');
const layersOf = (biome: string) => ({ floor: names(tiltOf(biome) === LOW ? 'floorlow' : 'floor'), wall });

/** How steeply the foot of a drawing climbs away from its front corner along its longer side: 0.5 means it was drawn for a 2:1 floor. */
function climb(sheet: string, cell: string): number | null {
  const im = loadPNG(`assets/sprites/${sheet}.png`), [X, Y, w, h] = JSON.parse(readFileSync(`assets/sprites/${sheet}.json`, 'utf8')).frames[cell] as number[], low: number[] = [];
  for (let x = 0; x < w; x++) { let b = -1; for (let y = h - 1; y >= 0 && b < 0; y--) if (im.d[((Y + y) * im.w + X + x) * 4 + 3]) b = y; low.push(b); }
  const foot = Math.max(...low), at = low.flatMap((v, i) => (v >= foot - 1 ? [i] : [])), mid = at[at.length >> 1], out: { k: number; n: number }[] = [];
  for (const s of [-1, 1]) { const pts: [number, number][] = []; for (let x = mid, last = foot; x >= 0 && x < w && low[x] >= 0 && last - low[x] <= Math.max(7, h * 0.1); last = low[x], x += s) pts.push([Math.abs(x - mid), foot - low[x]]); if (pts.length < 20) continue; const k = Math.max(3, Math.floor(pts.length / 12)), end = pts.slice(-k); out.push({ k: end.reduce((n, p) => n + p[1], 0) / k / pts.at(-1)![0], n: pts.length }); }
  return out.length ? out.sort((a, b) => b.n - a.n)[0].k : null;
}
test('in every region the floor is seen from the angle its scenery was drawn at, so square pieces sit flat on it', () => {
  /* the pieces with straight, solid bases */ const sets: [string, string, string[]][] = [['scene2', 'foundry', ['furnace', 'furnace_cold', 'bell_large', 'castings']], ['scene3', 'archive', ['shelf_x', 'shelf_z']], ['scene4', 'tower', ['pillar_gothic', 'pillar_gothic_stump']]], said: string[] = [];
  for (const [sheet, biome, cells] of sets) { const s = cells.map(c => climb(sheet, c)).filter((v): v is number => v !== null && v > 0.1); assert.ok(s.length >= 2, `${biome}: ${s.length} measured`); const mean = s.reduce((a, b) => a + b) / s.length, floor = tiltOf(biome) / MX; said.push(`${biome} ${mean.toFixed(2)} on ${floor.toFixed(2)}`); assert.ok(Math.abs(mean - floor) < 0.06, `${biome}: pieces climb ${mean.toFixed(3)}, the floor ${floor.toFixed(3)}`); assert.ok(Math.abs(mean - floor) < Math.abs(mean - LEVEL / MX), biome); }
  assert.equal(tiltOf('foundry'), LOW); for (const b of ['quay', 'orchard', 'court', 'archive', 'tower']) assert.equal(tiltOf(b), LOW, b); for (const b of ['kitchen', 'shore', 'yard']) assert.equal(tiltOf(b), LEVEL, b); console.log(`  ${said.join(', ')}`);
});
test('the lower floors are the same tiles at the lower angle, and both sets have the layers their rooms ask for', () => {
  const lo = JSON.parse(readFileSync('assets/sprites/floorlow.json', 'utf8')), hi = JSON.parse(readFileSync('assets/sprites/floor.json', 'utf8')); assert.equal(lo.w, hi.w); assert.equal(lo.h / hi.h, LOW / LEVEL); for (const n of lo.names) assert.ok(hi.names.includes(n), n);
  for (const d of Object.values(ROOMS)) { const has = layersOf(d.biome).floor, used = [...d.floor.map(f => f.t ?? 'cobble'), ...((d.dress?.plinths ?? []) as any[]).map(p => p[5] ?? d.floor[0].t ?? 'cobble')]; for (const t of used) assert.ok(has.includes(t), `${d.id} needs ${t}`); }
});
test('only the picture changes with the angle: rooms, collision and the supplied drawings stay as they were', () => { const before = view.my; for (const id of ['sluice1', 'stacks1', 'dawn3a', 'court']) { const d = ROOMS[id], a = buildRoom(d, new Level(d), layersOf(d.biome)), b = buildRoom(d, new Level(d), { floor: names('floor'), wall }); assert.equal(a.nf, b.nf); assert.equal(a.nw, b.nw); assert.deepEqual(a.placed.map(p => [p.f, p.x, p.z]), b.placed.map(p => [p.f, p.x, p.z])); } assert.equal(view.my, before); });

test('shading is half the sky right against a long wall, fades within a few steps, and never builds up in the open', () => {
  assert.ok(Math.abs(hidden(0, 3, 99) - 0.5) < 1e-9); let last = 1; for (let d = 0; d < 6; d += 0.25) { const v = hidden(d, 3, 99); assert.ok(v < last); last = v; } assert.ok(hidden(5, 3, 99) < 0.08); assert.ok(hidden(1, 3, 1) < hidden(1, 3, 99), 'a post hides less than a wall');
  const s = shadeMap([{ x0: -1, z0: 0, x1: 0, z1: 12, h: 3, w: 99 }, { x0: 0, z0: -1, x1: 12, z1: 0, h: 3, w: 99 }], -2, -2, 18, 18); assert.equal(shadeAt(s, 11, 11), 1); assert.ok(shadeAt(s, 0.2, 6) < 0.5, 'dark against the wall'); assert.ok(shadeAt(s, 0.2, 0.2) < shadeAt(s, 0.2, 6), 'darker in the corner'); assert.ok(shadeAt(s, 0.2, 0.2) >= DARKEST - 0.01, 'but never black'); assert.ok(shadeAt(s, 3, 6) > 0.75, 'light again a few steps out');
});
test('every room is shaded from its own walls and scenery, and no floor you fight on goes dark', () => {
  for (const d of Object.values(ROOMS)) { const a = buildRoom(d, new Level(d), layersOf(d.biome)), s = a.shade; assert.deepEqual([s.x, s.z], [a.map[0], a.map[1]], d.id); let n = 0, sum = 0, deep = 0; for (let z = 0.5; z < d.size[1]; z += 0.5) for (let x = 0.5; x < d.size[0]; x += 0.5) { if (floorIn(d, x, z) < 0.35) continue; const v = shadeAt(s, x, z); n++; sum += v; if (v < 0.5) deep++; } const small = d.id === 'kitchen' || d.id === 'hatch'; assert.ok(sum / n > (small ? 0.6 : 0.66), `${d.id}: ${(sum / n).toFixed(2)} on average`); assert.ok(sum / n < 0.998, `${d.id} has no shading: ${(sum / n).toFixed(4)}`); assert.ok(deep / n < (small ? 0.46 : 0.38), `${d.id}: ${Math.round(deep / n * 100)}% in deep shade`); if (d.arena) { const [x, z, r] = d.arena; for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2; if (d.id !== 'foreman') assert.ok(shadeAt(s, x + Math.cos(t) * r * 0.35, z + Math.sin(t) * r * 0.35) > 0.97, `${d.id}: open ground in the middle`); } } }
});
test('when a pillar falls its shade goes with it, and the rest of the map stays exactly as it was', () => { const d = ROOMS.court, a = buildRoom(d, new Level(d), layersOf('court')), s = a.shade, [x, z] = d.pillars![0], was = s.d.slice(), at = shadeAt(s, x + 0.55, z); clearShade(s, 'pillar0', { x0: x, z0: z, x1: 0, z1: 0, r: 0.5, h: 0.5, w: 1 }); assert.ok(shadeAt(s, x + 0.55, z) > at, 'lighter beside the stump'); let moved = 0; for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) if (s.d[j * s.w + i] !== was[j * s.w + i]) { moved++; assert.ok(Math.hypot(s.x + i / 8 - x, s.z + j / 8 - z) < 6); } assert.ok(moved > 50); });

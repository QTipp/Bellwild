// What makes the first hour easy on the hands: nothing small in the way, room between the first fights, and health that is worth finding.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/sim/rules.ts';
import { Level, floorBox, floorIn, type RoomDef } from '../src/sim/level.ts';
import { PIECES } from '../src/sim/pieces.ts';
import { NOOP, World } from '../src/sim/world.ts';
import { ZONES } from '../src/sim/zones.ts';
import { HERO_IDS } from '../src/sim/types.ts';

/** A zone with nothing in it but the ground and her. */
const empty = (id: string) => { const w = new World(ZONES[id], R.stats(R.newProfile('ada')), { seed: 1 }); w.foes = []; w.hazards = []; w.sites = []; for (const a of w.areas) { a.cleared = true; a.def = { ...a.def, exits: [], safe: true }; } return w; };

test('plants, stumps, pots and litter never stop her', () => {
  const plant = /fern|grass|flower|poppies|daisies|lupins|bluebells|foxgloves|thistles|nettle|mushroom|toadstool|glowcaps|iris|barley|berries|strawberr|bramble|roots|stump|lavender|lilies|roses$|kelp$|anemones|violet-fan|sponges|windbreak-pines/; let n = 0;
  for (const [k, p] of Object.entries(PIECES)) { if (plant.test(k) && k !== 'hearth-quay/flower-bicycle') { assert.ok(!p.solid?.length, `${k} is in the way`); n++; } if (p.solid && p.h < 0.82 && !p.built) for (const s of p.solid) assert.ok(s[2] <= 0.45, `${k} is low and still takes up ${s[2]} m`); } assert.ok(n > 25);
  const L = new Level({ ...ZONES.orchard, props: [['rubble', 30, 30], ['pots', 32, 30], ['bush', 34, 30], ['wilds/windbreak-pines', 36, 30], ['wilds/bramble-patch', 38, 30]], walls: [], breaks: [], pillars: [], floor: [{ r: [4, 4, 90, 90] }], cut: [] } as unknown as RoomDef); for (const x of [30, 32, 34, 36, 38]) assert.ok(L.dist(x, 30) > 3, `something stands at ${x}`);
  /* a tree, a boulder and a cart still do */ for (const k of ['orchard/pear-tree', 'wilds/moss-boulder', 'orchard/harvest-wain', 'wilds/crimson-maple']) assert.ok(PIECES[k].solid!.length, k);
});
test('walking straight at anything no wider than a cart takes her round it, from every side', () => {
  for (const id of Object.keys(ZONES)) { const w = empty(id), L = w.level, p = w.p; let tried = 0; const held: string[] = [];
    for (const s of L.solids) { if (s.box || s.id || s.r >= 0.75) continue; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), x0 = s.x - c * 2.2, z0 = s.z - q * 2.2, x1 = s.x + c * 2.2, z1 = s.z + q * 2.2; if (L.dist(x0, z0) < 0.4 || L.dist(x1, z1) < 0.4) continue;
      /* somewhere there is open ground on one side of it at least */ if (![1, -1].some(m => { const ox = -q * m * (s.r + 0.8), oz = c * m * (s.r + 0.8); return L.walkLine(x0, z0, x0 + ox, z0 + oz, 0.36) && L.walkLine(x0 + ox, z0 + oz, x1 + ox, z1 + oz, 0.36); })) continue;
      tried++; p.act = 'idle'; p.hp = 1e6; p.x = p.px = x0; p.z = p.pz = z0; let n = 0; for (; n < 200; n++) { w.step({ ...NOOP, mx: c, mz: q }); if ((p.x - s.x) * c + (p.z - s.z) * q > 1.6) break; } if (n >= 200) held.push(`${s.x.toFixed(1)}, ${s.z.toFixed(1)}`); } }
    assert.ok(tried > 600, `${id}: ${tried} tries`); assert.ok(held.length / tried < 0.01, `${id}: held ${held.length} times in ${tried}: ${held.slice(0, 8).join(' | ')}`); }
});
test('a wall is still a wall: she stays where she is instead of sliding along it', () => {
  const w = new World({ id: 'w', act: 1, name: '', biome: 'orchard', size: [40, 40], floor: [{ r: [4, 4, 36, 36] }], props: [], exits: [], start: [20, 20], walls: [{ l: [10, 12, 30, 12], h: 2 }], spawns: [] } as unknown as RoomDef, R.stats(R.newProfile('ren')), { seed: 1 }); for (let n = 0; n < 240; n++) w.step({ ...NOOP, mx: 0, mz: -1 }); assert.ok(Math.abs(w.p.x - 20) < 0.3, `slid to ${w.p.x.toFixed(2)}`); assert.ok(w.p.z > 12.6 && w.p.z < 13.2, `stands at ${w.p.z.toFixed(2)}`);
});
test('a roll goes through a barrel and leaves a chest alone', () => {
  for (const h of HERO_IDS) { const w = new World({ id: 'w', act: 1, name: '', biome: 'orchard', size: [40, 40], floor: [{ r: [4, 4, 36, 36] }], props: [], exits: [], start: [20, 20], walls: [], spawns: [], breaks: [['barrel', 21.2, 20], ['chest', 20, 21.4]] } as unknown as RoomDef, R.stats(R.newProfile(h)), { seed: 1 }), left = () => w.foes.filter(f => !f.dead && f.def.breaks).map(f => f.k).sort().join(); /* a chest opens to somebody who walks up to it in peace, so there is a fight on */ const q = w.spawn('picker', 25, 24.5); q.awake = true; q.def = { ...q.def, speed: 0, attacks: [] }; assert.equal(left(), 'barrel,chest'); for (let n = 0; n < 40; n++) w.step({ ...NOOP, mx: 1, mz: 0, dodge: n === 0 }); assert.equal(left(), 'chest', h); assert.ok(w.p.x > 21.6, 'and comes out beyond it'); w.p.x = w.p.px = 20; w.p.z = w.p.pz = 20; w.p.cdDodge = 0; w.p.act = 'idle'; for (let n = 0; n < 40; n++) w.step({ ...NOOP, mx: 0, mz: 1, dodge: n === 0 }); assert.equal(left(), 'chest'); }
});
test('the first fights leave room to breathe, and it gets busier from there', () => {
  /* counted by the ground there is to cross, and by how many could be round her at once: everybody within twelve metres */ const of = (z: string, a: string) => { const Z = ZONES[z], d = Z.areas!.find(q => q.id === a)!, B = d.floor.map(floorBox), lo = [0, 1].map(k => Math.min(...B.map(b => b[k]))), hi = [2, 3].map(k => Math.max(...B.map(b => b[k]))); let m = 0; for (let y = lo[1]; y < hi[1]; y++) for (let x = lo[0]; x < hi[0]; x++) if (floorIn(d, x + 0.5, y + 0.5) > 0) m++; const all = Z.areas!.flatMap(q => q.spawns ?? []); return { thick: d.spawns!.length / m * 1000, most: Math.max(...d.spawns!.map(s => all.filter(t => Math.hypot(t.at[0] - s.at[0], t.at[1] - s.at[1]) < 12).length)), packs: Math.max(...Object.values(Object.groupBy(d.spawns!.filter(s => s.free), s => String(s.pack))).map(g => g!.length)) }; };
  const a = of('orchard', 'orchard1'), b = of('orchard', 'orchard2'), later = [['foundry', 'sluice1'], ['foundry', 'mould1'], ['archive', 'stacks1'], ['tower', 'dawn3a']].map(q => of(q[0], q[1])); assert.ok(a.most <= 8 && a.packs <= 4, `${a.most} round her on Press Hill, ${a.packs} together`); assert.ok(b.most <= 13 && b.packs <= 5, `${b.most} in the Red Orchard, ${b.packs} together`); assert.ok(a.thick < 10 && a.thick < b.thick, `${a.thick.toFixed(1)}, then ${b.thick.toFixed(1)} to a thousand square metres`); for (const q of later) assert.ok(q.thick > b.thick && q.most > a.most, `${q.thick.toFixed(1)} and ${q.most}`);
});

// The walk into town: every hero can finish it by doing what the card says, nobody can go round it, and nobody can lose it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { learner } from './bot.ts';
import { Game } from '../src/sim/game.ts';
import { ROOMS } from '../src/sim/rooms.ts';
import { NOOP } from '../src/sim/world.ts';
import { HERO_IDS, type HeroId } from '../src/sim/types.ts';
import { HERO } from '../src/sim/rules.ts';
import { MemoryStore, Saves } from '../src/save/save.ts';
import S from '../src/data/story.json' with { type: 'json' };

const fresh = (hero: HeroId, seed = 3) => { const saves = new Saves(new MemoryStore()), g = new Game(saves); g.start(0, hero, seed); return g; };
const walkIt = (g: Game, max: number, o = {}, each?: () => void) => { let t = 0; while (g.lane && t < max * 60) { g.step(learner(g, o)); each?.(); t++; } return t / 60; };

for (const hero of HERO_IDS) test(`${hero} learns everything she has on the way into town`, () => {
  const g = fresh(hero), seen: string[] = []; let low = 1; assert.equal(g.def.id, 'lane'); assert.equal(g.objective(), S.lane.goal); assert.equal(g.saves.load(0)!.safeRoom, 'lane');
  const secs = walkIt(g, 420, {}, () => { const L = g.lane?.now; if (L && seen.at(-1) !== L.id) seen.push(L.id); low = Math.min(low, g.world.p.hp / g.world.stats.maxHp); });
  assert.equal(g.lane, null, `still at “${g.lane?.now.title}” after ${Math.round(secs)} s`); assert.deepEqual(seen, ['walk', 'attack', 'fight', 'dodge', 'tech', 'fin', 'town']); assert.ok(secs > 25 && secs < 240, `${Math.round(secs)} s`); assert.ok(low >= 0.34, `down to ${Math.round(low * 100)}%`);
  const [go, say] = g.queue; assert.ok(go.ui === 'travel' && go.room === 'quay' && say.ui === 'scene'); g.queue = []; g.enter(go.room, go.at); assert.equal(g.p.safeRoom, 'quay'); assert.equal(g.p.objective, 'Talk to Mara'); assert.ok(g.world.level.dist(g.world.p.x, g.world.p.z) > 0.3, 'she comes in with room to stand'); assert.equal(g.p.hp, g.world.stats.maxHp); assert.equal(g.p.run, null);
  const kids = g.cast().filter(a => a.id === 'pell' || a.id === 'minnow'); assert.equal(kids.length, 2); for (const k of kids) { assert.ok(Math.hypot(k.x - g.world.p.x, k.z - g.world.p.z) < 5, `${k.id} is there to meet her`); assert.ok(g.world.level.dist(k.x, k.z) > 0.15, `${k.id} isn’t standing in anything`); } console.log(`  ${hero}: ${Math.round(secs)} s, lowest health ${Math.round(low * 100)}%, ${g.p.xp} XP, ${g.p.crowns} crowns`);
});

test('holding the big button and nothing else never finishes a lesson about something else, and never loses either', () => {
  for (const hero of HERO_IDS) { const g = fresh(hero, 8); let t = 0; while (g.lane!.def.id !== 'dodge') { g.step(learner(g)); assert.ok(t++ < 60 * 120); } const stuck = g.lane!.n; for (let k = 0; k < 60 * 60; k++) g.step(learner(g, { tries: false })); assert.equal(g.lane!.now.did, false); assert.equal(g.lane!.n, stuck, `${hero} got past the dodge without one`); assert.notEqual(g.world.p.act, 'dead'); assert.ok(g.world.foes.some(f => !f.dead && f.wave === 1), 'there is still somebody to practise on'); const gate = g.world.gates.find(q => q.def.id === 'gate:dodge')!; assert.equal(gate.open, false); walkIt(g, 400); assert.equal(g.lane, null, `${hero} could still finish`); }
});

test('there is no way round a gate, and none of it is out of reach', () => {
  const d = ROOMS.lane, L = fresh('ada').world.level, at = (i: number) => d.lessons![i].at, from = (x: number, z: number) => { const f = new Float32Array(L.flow.length); L.spread(f, x, z, 0.3, 1e9); return f; }, gets = (f: Float32Array, x: number, z: number) => f[Math.floor(z * 2) * L.fx + Math.floor(x * 2)] < 1e8;
  const shut = from(...d.start); assert.ok(!gets(shut, ...at(2)), 'the barrels leave a gap'); d.breaks!.forEach((_, i) => L.remove(`br${i}`)); const past = from(...d.start); assert.ok(gets(past, ...at(2)), 'nothing else is in the way'); for (const i of [3, 4, 5, 6]) assert.ok(!gets(past, ...at(i)), `the ${d.lessons![i].id} lesson can be walked to with the gates shut`);
  for (const g of d.gates!) L.remove(g.id); const open = from(...d.start); for (const l of d.lessons!) assert.ok(gets(open, ...l.at), `no way to the ${l.id} lesson`); for (const s of d.spawns!) assert.ok(L.dist(...s.at) > 0.3, `a ${s.k} stands in something at ${s.at}`);
});

test('leaving half way starts her at the top of the lane again, and nothing is paid twice', () => {
  const g = fresh('kit', 5); let t = 0; while (g.lane!.def.id !== 'dodge') { g.step(learner(g)); assert.ok(t++ < 60 * 120); } for (let k = 0; k < 200; k++) g.step(NOOP); g.save(); const had = [g.p.crowns, g.p.xp]; assert.ok(had[1] > 0, 'masks on the lane are worth something'); const h = new Game(g.saves); assert.ok(h.resume(0)); assert.equal(h.def.id, 'lane'); assert.deepEqual([h.world.p.x, h.world.p.z], ROOMS.lane.start); t = 0; while (h.lane!.def.id !== 'dodge') { h.step(learner(h)); assert.ok(t++ < 60 * 120); } assert.equal(h.p.xp, had[1]);
});

test('every lesson has its words for every hero, short enough to read on the move', () => {
  const all = S.lane as unknown as Record<string, any>; for (const h of HERO_IDS) { assert.ok(all.thought[h]); for (const d of ROOMS.lane.lessons!) { const L = all[d.id]; for (const k of ['title', 'text', 'miss', 'ready', 'then', 'note', 'keys']) { const v = typeof L[k] === 'object' ? L[k][h] : L[k]; if (k === 'title' || k === 'text') assert.ok(v, `${d.id} has no ${k} for ${h}`); if (v) assert.ok(v.length <= 125, `${d.id}.${k} for ${h} runs to ${v.length}`); } } for (const [id, k] of [['attack', 'basic'], ['tech', 'tech'], ['fin', 'fin']] as const) assert.equal(all[id].title[h], HERO[h][k].name, 'the card and the button say the same'); }
});

test('a story that is already in town never goes back to the lane', () => { const g = new Game(new Saves(new MemoryStore())); g.skipIntro = true; g.start(0, 'ren', 4); assert.equal(g.def.id, 'quay'); assert.equal(g.p.flags.walked, undefined); const h = new Game(g.saves); h.resume(0); assert.equal(h.def.id, 'quay'); const kids = h.cast().filter(a => a.id === 'pell'); assert.ok(kids[0].z > 20, 'the children are on the steps'); });

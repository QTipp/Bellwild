// The charts: what counts as found, what is said about it, and what an older story already knows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game, type Note } from '../src/sim/game.ts';
import { NOOP } from '../src/sim/world.ts';
import { DISTRICTS, REGIONS, landmarks, regionOf, sightFlag } from '../src/sim/places.ts';
import { ROOMS, ROUTES } from '../src/sim/routes.ts';
import { ZONES, zoneOf } from '../src/sim/zones.ts';
import { MemoryStore, Saves } from '../src/save/save.ts';
import type { Profile } from '../src/sim/types.ts';

const S = JSON.parse(readFileSync('src/data/story.json', 'utf8')), NAMES = S.landmarks as Record<string, string>, WORDS = S.chart as { here: string; unseen: string; ways: Record<string, string>; shut: Record<string, string> };
const town = (hero: 'ada' | 'kit' = 'kit') => { const g = new Game(new Saves(new MemoryStore())); g.skipIntro = true; g.start(0, hero, 5); g.queue = []; g.notes = []; return g; };
const stay = (g: Game, x: number, z: number, n = 40) => { const out: Note[] = []; g.world.p.x = x; g.world.p.z = z; for (let i = 0; i < n; i++) { g.world.p.x = x; g.world.p.z = z; g.step(NOOP); out.push(...g.notes); g.notes = []; } return out; };
const found = (p: Profile) => Object.keys(p.flags).filter(k => /^(hood|sight)_/.test(k) && p.flags[k]).sort();

test('every landmark has a proper name, every region says how to get there and why she can’t', () => {
  const all = [...landmarks(ROOMS.quay), ...Object.values(ZONES).flatMap(z => landmarks(z))]; assert.equal(all.length, 45); assert.deepEqual(all.map(q => q.id).sort(), Object.keys(NAMES).sort()); assert.equal(new Set(Object.values(NAMES)).size, 45); assert.equal(new Set(all.map(q => sightFlag(q.id))).size, 45, 'no two are remembered by the same name');
  for (const r of REGIONS) { assert.ok(WORDS.ways[r.key], r.key); if (r.map !== 'quay') assert.ok(WORDS.shut[r.key], r.key); for (const d of r.districts) assert.equal(all.filter(q => q.district?.id === d.id).length, 3, d.id); }
  /* nothing on a closed region gives away what is there */ const secret = [...DISTRICTS.flatMap(d => [d.name, d.hint]), ...Object.values(NAMES)]; for (const t of [WORDS.unseen, ...Object.values(WORDS.shut)]) for (const s of secret) assert.ok(!t.includes(s), `“${t}” tells of ${s}`);
});

test('she is told a neighbourhood of the town when she first walks into it, and a landmark when she is close enough to know it', () => {
  const g = town(), p = g.p; assert.deepEqual(found(p), [], 'nothing is found before she has looked round'); const here = stay(g, 20, 22); assert.deepEqual(here.filter(n => n.k === 'hood').map(n => n.text), ['Lantern Square']); assert.ok(p.flags['hood_lantern-square']);
  const all = landmarks(ROOMS.quay), net = all.find(q => q.id === 'hearth-quay/netmakers-house')!, far = all.find(q => q.id === 'hearth-quay/boatwright-shed')!; assert.ok(!p.flags[sightFlag(net.id)] && !p.flags[sightFlag(far.id)], 'not from across the square');
  const row = stay(g, net.x + 4, net.z + 4); assert.deepEqual(row.filter(n => n.k === 'hood').map(n => n.text), ['Netmakers’ Row']); assert.ok(row.some(n => n.k === 'sight' && n.text === 'The Netmakers’ House')); assert.ok(!p.flags[sightFlag(far.id)]);
  assert.deepEqual(stay(g, net.x + 4, net.z + 4, 120).filter(n => n.k === 'hood' || n.k === 'sight'), [], 'and only once');
});

test('the lane into town is no region: nothing there counts, and nothing in town does until she arrives', () => { const g = new Game(new Saves(new MemoryStore())); g.start(0, 'ada', 5, true); g.queue = []; assert.ok(g.lane); for (let i = 0; i < 120; i++) g.step(NOOP); assert.deepEqual(found(g.p), []); assert.equal(regionOf('lane'), undefined); });

test('a story from before the charts knows wherever it has been, once, and hears nothing about it', () => {
  const g = town('ada'), p = g.p; for (const k of Object.keys(p.flags)) if (/^(hood|sight)_|^charted$/.test(k)) delete p.flags[k]; for (const a of ['orchard1', 'orchard2', 'sluice1']) p.flags[`seen_${a}`] = 1; p.flags.seen_quay = 1; g.notes = [];
  g.enter('quay'); const now = found(p), want = [...['press-hill', 'red-orchard', 'kiln-alley', 'lantern-square'].map(d => `hood_${d}`)]; assert.deepEqual(now.filter(k => k.startsWith('hood_')), want.sort()); assert.ok(now.includes(sightFlag('orchard/cider-mill'))); assert.ok(!now.includes(sightFlag('foundry/gate-vault')), 'she has not been that far'); assert.ok(!now.includes('hood_deer-sanctuary')); assert.deepEqual(g.notes.filter(n => n.k === 'hood' || n.k === 'sight'), []);
  p.flags.seen_court = 1; g.enter('quay'); assert.ok(!found(p).includes('hood_deer-sanctuary'), 'only once: from now on she finds things by going there');
});

test('a closed region has no crossing, and looking at the chart opens none', () => {
  const g = town(), p = g.p; const open = () => ROUTES.filter(r => r.open(p)).map(r => zoneOf(r.rooms[0])); assert.ok(!open().includes('archive') && !open().includes('tower')); const before = JSON.stringify(p); regionOf('archive'); assert.equal(JSON.stringify(p), before);
  for (const r of ROUTES) { const z = zoneOf(r.rooms[0]); assert.ok(REGIONS.some(q => q.map === z), `${r.id} goes to ${z}`); }
});

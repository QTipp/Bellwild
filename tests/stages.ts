// What the tests of the story share: a game at the start of any chapter, somebody who reads and answers whatever comes up, and a way to put the game down and pick it up again.
import assert from 'node:assert/strict';
import { Game, type Ask } from '../src/sim/game.ts';
import { MemoryStore, Saves } from '../src/save/save.ts';
import { PUZZLES, solution, stepOf, type Spot } from '../src/sim/quests.ts';
import type { HeroId } from '../src/sim/types.ts';
import { zoneOf } from '../src/sim/zones.ts';
import { won } from '../src/sim/sites.ts';

/** A story at the start of a chapter, written down as the game itself would have it by then. */
export const STAGES: ((g: Game) => void)[] = [
  () => 0, g => { g.p.quests.loaf = 'active'; g.p.flags.seen_orchard1 = 1; }, g => { g.p.flags.seen_orchard2 = 1; }, g => { g.p.flags.seen_wayside = g.p.flags.seen_court = 1; }, g => { g.p.memories.breakfast = 'held'; g.p.flags.stamp = 1; g.p.quests.loaf = 'ready'; }, g => { g.p.quests.loaf = 'done'; g.p.flags.mark = 1; g.p.quests.orens_map = 'done'; g.p.flags.supper_act1 = 2; },
  g => { g.p.flags.done_sluice = 1; }, g => { g.p.flags.done_casting = 1; }, g => { g.p.flags.done_mould = 1; g.p.quests.foundry = 'ready'; g.p.memories.blueprint = 'held'; }, g => { g.p.quests.foundry = 'done'; g.p.quests.archive = 'active'; }, g => { g.p.flags.done_stacks = 1; }, g => { g.p.flags.done_scriptorium = 1; }, g => { g.p.flags.done_index = 1; g.p.quests.register = 'ready'; g.p.memories.testlog = 'held'; },
  g => { g.p.quests.register = 'done'; g.p.quests.archive = 'done'; g.p.quests.tower = 'active'; }, g => { g.p.flags.done_dawn3 = 1; }, g => { g.p.flags.done_dawn2 = 1; }, g => { g.p.flags.seen_belfry = 1; }, g => { g.p.flags.done_dawn1 = 1; g.p.flags.bell = 1; g.p.quests.tower = 'done'; }, g => { g.p.flags.met_nell = 1; g.p.flags.answered_nell = 1; }, g => { g.p.flags.hatch_seen = 1; }, g => { g.p.endings.push('rope'); },
];
export const at = (hero: HeroId, chapter: number, seed = 3): Game => { const g = new Game(new Saves(new MemoryStore())); g.skipIntro = true; g.start(0, hero, seed, false); STAGES.slice(0, chapter).forEach(f => f(g)); g.queue = []; g.save(); g.enter('quay'); g.queue = []; return g; };
export const stand = (g: Game, [area, x, z]: Spot) => { if (!g.world.areas.some(a => a.id === area)) { g.enter(area); g.queue = []; } g.world.p.x = g.world.p.px = x; g.world.p.z = g.world.p.pz = z; };
/** Goes through whatever comes up, reading everything and answering with `pick`. What was shown comes back in order. */
export function through(g: Game, a: Ask | null, pick = 0, seen: Ask[] = []): Ask[] {
  for (let n = 0; a && a.ui !== 'none' && n < 40; n++) { seen.push(a); const E = g.errands; if (a.ui === 'errand') { const t: Ask = E.accept(a.id); a = t.ui === 'none' ? a.then ?? null : t; } else if (a.ui === 'riddle') { const s = stepOf(g.p, a.id)!, q = PUZZLES[s.puzzle!]; assert.notEqual(E.answer(a.id, [99]), null, `${a.id}: a wrong answer is taken`); assert.equal(E.answer(a.id, solution(q)), null, `${a.id}: the right answer isn’t taken`); a = E.open(a.id, a.n); } else if (a.ui === 'choose') a = E.choose(a.id, pick); else if (a.ui === 'scene') a = a.then ?? null; else if (a.ui === 'memory' && a.id === 'testlog') a = g.memory('testlog', 'keep'); else if (a.ui === 'hatch' && E.nell()) a = E.talk('nell'); else a = null; } return seen;
}
/** Puts the game down and picks it up again. */
export const again = (g: Game): Game => { const at2 = g.def.id, n = new Game(g.saves); n.skipIntro = true; assert.ok(n.resume(0), 'the story opens again'); n.queue = []; if (zoneOf(at2)) n.enter(at2); n.queue = []; return n; };
export function beat(g: Game, foe: string) { const w = g.world; w.stats.maxHp = 1e6; w.p.hp = 1e6; const f = w.foes.find(f => f.k === foe && !f.dead); assert.ok(f, `${foe} isn’t there`); f.data.called = true; w.hit(f, 1e9); for (let i = 0; i < 240 && !g.p.flags[won(foe)]; i++) { w.p.hp = 1e6; if (!f.dead) w.hit(f, 1e9); g.step({ mx: 0, mz: 0, attack: false, dodge: false, tech: null, fin: null } as never); } assert.ok(g.p.flags[won(foe)], `${foe} can’t be beaten`); }

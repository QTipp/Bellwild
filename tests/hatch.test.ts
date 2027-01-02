// The last three chapters: Nell's last note, what is still missing and where it is, the leaf, the three endings with what the neighbours put into them, and the way back from every one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, STORY as S, type Ask, type Line } from '../src/sim/game.ts';
import { MemoryStore, Saves } from '../src/save/save.ts';
import { chapterOf } from '../src/sim/chapters.ts';
import { QUESTS, QUEST_IDS, keyOf, side } from '../src/sim/quests.ts';
import { endingLines, supperLines } from '../src/sim/conversations.ts';
import { HERO_IDS, type EndingId, type HeroId, type MemoryId, type Profile } from '../src/sim/types.ts';
import { at, through } from './stages.ts';

const WITNESSES: MemoryId[] = ['breakfast', 'blueprint', 'testlog'], ENDS: EndingId[] = ['rope', 'cut', 'gates'];
const done = (p: Profile, id: string, choice = -1) => { p.side[keyOf(id)] = { status: 'done', step: 9, choice, puzzle: [], win: true, reward: true, told: true }; };
/** At the hatch, just after the bell, with each of the three memories where it is said to be. */
const hatch = (hero: HeroId, has: ('none' | 'held' | 'returned')[]): Game => { const g = at(hero, 18); WITNESSES.forEach((m, i) => (g.p.memories[m] = has[i])); g.p.flags.supper_dawn1 = 2; g.enter('hatch'); g.queue = []; return g; };
const say = (a: Ask | null | undefined): string[] => { const out: string[] = []; for (let n = 0; a && n < 20; n++) { if (a.ui !== 'scene') { out.push(`<${a.ui}>`); break; } out.push(...a.lines.map(l => l[1])); a = a.then; } return out; };

test('Nell is met, answered and listened to in that order, whatever becomes of the log', () => {
  for (const hero of HERO_IDS) for (const log of ['held', 'returned', 'none'] as const) for (const choice of log === 'held' ? ['keep', 'return'] as const : ['keep'] as const) {
    const g = hatch(hero, ['returned', 'returned', log]), p = g.p, name = `${hero}, ${log}, ${choice}`; assert.equal(chapterOf(p), 18, name); let a: Ask = g.talk('nell'); if (log === 'held') { assert.equal(a.ui, 'memory', name); a = g.memory('testlog', choice); } const said = say(a);
    /* the note comes before anything can be chosen, and the game put down in the middle of it asks for it again */ if (p.flags.met_nell) assert.ok(said.at(-1) === '<note>' || choice === 'return', `${name}: ${said.at(-1)}`); assert.ok(!p.flags.answered_nell); assert.equal(chapterOf(p), 18, name);
    const again: Ask = g.talk('nell'), next = again.ui === 'memory' ? g.memory('testlog', 'keep') : again; assert.ok(say(next).at(-1) === '<note>', `${name}: ${say(next).at(-1)}`);
    const look = say(g.answered()); assert.equal(chapterOf(p), 20, name); assert.ok(look.includes(S.hatch.stay[0][1]), name); assert.equal(look.includes(S.hatch.gap[1][1]), g.endings()[2].open, `${name}: the answer is only put together once all three can`); assert.equal(look.at(-1), '<hatch>');
    /* and she only says either of them once */ assert.deepEqual(say(g.review()), ['<hatch>'], name);
  }
});
test('every mix of memories says who is still missing theirs and where it is, and the two other endings never wait for it', () => {
  for (const a of ['none', 'held', 'returned'] as const) for (const b of ['none', 'held', 'returned'] as const) for (const c of ['none', 'held', 'returned'] as const) {
    const g = hatch('kit', [a, b, c]), w = g.witnesses(), has = [a, b, c]; assert.deepEqual(w.map(q => q.id), WITNESSES); w.forEach((q, i) => { assert.equal(q.back, has[i] === 'returned'); assert.equal(q.hers, has[i] === 'held'); assert.ok((S.hatch.where as Record<string, string>)[q.id].length < 50); }); assert.deepEqual(g.endings().map(e => e.open), [true, true, has.every(h => h === 'returned')]);
    /* the seed is never asked for */ assert.ok(!w.some(q => q.id === 'seed'));
  }
});
test('the leaf can be raced with the log held, kept or given back, with or without Harl’s map', () => {
  for (const log of ['held', 'returned'] as const) for (const map of [false, true]) { const g = hatch('sera', ['held', 'held', log]), p = g.p; Object.assign(p.flags, { met_nell: 1, answered_nell: 1, hatch_seen: 1 }); if (map) done(p, 'S16'); assert.ok(g.errands.nell(), 'she wants a word'); const a = g.errands.talk('nell', { ui: 'hatch' })!; assert.equal(a.ui, 'scene'); assert.equal((a as { lines: Line[] }).lines[0][1].startsWith('You found my map!'), map); assert.deepEqual(say(a).at(-1), '<errand>'); through(g, a); assert.equal(side(p, 'S18')?.status, 'active'); assert.equal(p.pin, 'S18'); /* the arrow leads back down to the gutter */ assert.ok(g.guide(), 'nothing shows the way');
    /* and the news of it is the first thing she hears, whatever else there is between them */ p.side[keyOf('S18')].step = 2; p.side[keyOf('S18')].choice = 0; const news = g.talk('nell'); assert.equal(news.ui, 'scene'); assert.ok(say(news).includes(QUESTS.S18.turn[1])); assert.equal(side(p, 'S18')?.status, 'done'); }
});
test('each ending keeps its own words and its last line, with what was done for the neighbours before it', () => {
  const words = (id: EndingId) => S.endings[id].scene as Line[], all = at('ren', 20); for (const id of ENDS) { assert.deepEqual(endingLines(all.p, id, words(id)), words(id), `${id}, with nothing done`); }
  const WANT: [EndingId, string, number, RegExp][] = [['rope', 'S04', 0, /marks on the handle/], ['rope', 'S04', 1, /picture on the handle/], ['rope', 'S06', 0, /school boat.*blankets/], ['rope', 'S06', 1, /school boat.*cat/], ['cut', 'S06', 0, /first boat.*blankets/], ['cut', 'S06', 1, /first boat.*cat/], ['cut', 'S07', -1, /Brill’s recipe/], ['gates', 'S06', 0, /school boat.*blankets/], ['gates', 'S06', 1, /school boat.*hens/], ['gates', 'S18', 0, /folded leaf/]];
  for (const [id, quest, choice, want] of WANT) { const g = at('ren', 20); done(g.p, quest, choice); const was = words(id), now = endingLines(g.p, id, was), more = now.filter(l => !was.includes(l)); assert.equal(more.length, 1, `${id} and ${quest}`); assert.match(more[0][1], want); assert.deepEqual(now.at(-1), was.at(-1), `${id} ends as it always did`); assert.deepEqual(now.filter(l => was.includes(l)), was, `${id} loses nothing`); }
  const g = at('ren', 20); for (const id of QUEST_IDS) done(g.p, id, QUESTS[id].choice ? 1 : -1); Object.assign(g.p.flags, { word_mara: 1, word_tobin: 1, word_lio: 1, word_oren: 1, word_wenna: 1, word_nell: 1 }); for (const id of ENDS) { const now = endingLines(g.p, id, words(id)); assert.deepEqual(now.at(-1), words(id).at(-1)); assert.ok(now.length <= 13, `${id}: ${now.length} lines`); for (const l of now) assert.ok(l[1].length < 190, l[1]); }
});
test('a name that Lio has already given back isn’t news when the register is read', () => {
  const lines = (S.suppers as unknown as Record<string, { lines: Line[] }>).index.lines; for (const hero of HERO_IDS) { const g = at(hero, 13); assert.deepEqual(supperLines(g.p, 'index', lines), lines); g.p.memories.seed = 'held'; assert.deepEqual(supperLines(g.p, 'index', lines), lines); g.p.memories.seed = 'returned'; const now = supperLines(g.p, 'index', lines), i = now.findIndex(l => l[1].startsWith('I know that name')); assert.equal(now[i][0], hero); assert.equal(now[i + 1][0], 'mara'); assert.ok(now[i - 1][1].endsWith('gate trial.')); assert.match(now[i + 2][1], /^And underneath.*Kept/); assert.equal(now.length, lines.length + 3); assert.deepEqual(now.at(-1), lines.at(-1)); }
});
test('after each ending she comes back to the moment before it, with everything she had and everything still to do', () => {
  for (const [n, id] of ENDS.entries()) { const g = hatch(HERO_IDS[n], ['returned', 'returned', 'returned']), p = g.p; Object.assign(p.flags, { met_nell: 1, answered_nell: 1, hatch_seen: 1, saw_gap: 1 }); done(p, 'S16'); done(p, 'S06', 1); p.crowns = 321; g.errands.accept('S18'); const was = JSON.stringify([p.side, p.pin, p.memories, p.quests, p.crowns, p.bag]); assert.equal(g.choose(id).ui, 'ending');
    /* put down during the credits */ const h = new Game(g.saves); h.skipIntro = true; assert.ok(h.resume(0)); assert.ok(h.beforeChoice()); assert.equal(JSON.stringify([h.p.side, h.p.pin, h.p.memories, h.p.quests, h.p.crowns, h.p.bag]), was, id); assert.deepEqual(h.p.endings, [id]); assert.equal(h.def.id, 'hatch'); assert.ok(h.p.flags.hardroutes); assert.equal(chapterOf(h.p), 21);
    /* the leaf is still there to be raced, and so is every other favour */ assert.equal(side(h.p, 'S18')?.status, 'active'); assert.ok(QUEST_IDS.some(q => h.errands.waiting(q))); assert.equal(h.errands.goal('S18')?.area, 'dawn1a'); }
});
test('a story that had met Nell before any of this isn’t asked for the note again', () => { const g = hatch('ada', ['held', 'held', 'held']); Object.assign(g.p.flags, { met_nell: 1 }); const raw = JSON.parse(JSON.stringify(g.p)); delete raw.side; delete raw.pin; const s = new Saves(new MemoryStore()); s.save(raw); const h = new Game(s); h.skipIntro = true; assert.ok(h.resume(0)); assert.equal(chapterOf(h.p), 20); });
test('a hand-in that is put down half way through is paid once, and whatever was still to be said comes back', () => {
  for (const [stage, who, quest, memory] of [[5, 'mara', 'loaf', 'breakfast'], [9, 'oren', 'foundry', 'blueprint'], [13, 'mara', 'register', '']] as const) for (const hero of ['ada', 'sera'] as const) { const g = at(hero, stage), was = [g.p.xp, g.p.crowns], name = `${quest}, ${hero}`; if (quest !== 'loaf') g.p.flags.mark = g.p.flags.met_oren = 1; if (quest === 'register') { g.p.memories.breakfast = g.p.memories.blueprint = 'returned'; g.p.flags.supper_act1 = 2; } g.save(); g.talk(who); const paid = [g.p.xp, g.p.crowns]; assert.ok(paid[1] > was[1], `${name}: nothing was paid`);
    /* the app goes away with the reward still on the screen */ const h = new Game(g.saves); h.skipIntro = true; assert.ok(h.resume(0)); h.queue = []; h.enter('quay'); h.queue = []; assert.deepEqual([h.p.xp, h.p.crowns], paid, name); assert.ok(['done', 'active'].includes(h.p.quests[quest]), `${name}: ${h.p.quests[quest]}`); const asked: string[] = []; for (let k = 0; k < 5; k++) { let a: Ask | null | undefined = h.talk(who); for (let n = 0; a && n < 9; n++) { asked.push(a.ui === 'memory' ? a.id : a.ui === 'quest' ? a.id : a.ui); a = 'then' in a ? a.then : null; } } assert.deepEqual([h.p.xp, h.p.crowns], paid, `${name} was paid again`); if (memory) assert.ok(asked.includes(memory), `${name}: ${asked}`); else assert.ok(asked.includes('tower'), `${name}: ${asked}`); }
});

// The pages of the optional quests: somebody asking, a decision, what was left with her, and the journal where all of it is kept.
import { btn, h, lab } from './dom.ts';
import { ico, token } from './icons.ts';
import type { Desk } from './riddles.ts';
import { ENEMIES } from '../sim/world.ts';
import { STORY as S, type Ask } from '../sim/game.ts';
import { CHAPTERS, VERSES, chapterOf, verses } from '../sim/chapters.ts';
import { QUESTS, QUEST_IDS, giverOf, known, side, stepOf, trackOf, type Quest } from '../sim/quests.ts';
import { DISTRICTS, REGIONS } from '../sim/places.ts';
import { picture } from '../render/assets.ts';
import { answers } from '../sim/conversations.ts';
import { HERO_IDS, type HeroId } from '../sim/types.ts';
import { HERO } from '../sim/rules.ts';

const SP = S.speakers as Record<string, { name: string; role: string }>, KIND: Record<Quest['kind'], string> = { local: 'A favour', short: 'A way through', secret: 'A secret', outer: 'Off the path' };
const named = (w?: string) => (w ? HERO_IDS.includes(w as HeroId) ? HERO[w as HeroId].name : SP[w]?.name ?? w : ''), place = (q: Quest) => DISTRICTS.find(d => d.id === q.district)?.name ?? '';
const close = (on: () => void, id = 'b-back') => h('button', { cls: 'round', id, 'aria-label': 'Close', on }, ico('close', 24));

/** Somebody would like a hand with something, or has left a note to say so. */
export function errand(d: Desk, a: Extract<Ask, { ui: 'errand' }>) {
  const g = d.g, q = QUESTS[a.id], who = a.note ? undefined : giverOf(g.p, a.id), no = () => { g.errands.later(a.id); d.done(a.then); }, yes = () => { d.sound('ok'); const next = g.errands.accept(a.id); /* Nell's leaf is raced outside, so the hatch can wait */ d.done(next.ui === 'none' ? (who === 'nell' ? undefined : a.then) : next); }; d.leave(no);
  const page = h('div', { cls: 'txt' }, h('div', { cls: 'head' }, lab(who ? named(who) : a.note && q.note?.own?.[0] === g.p.hero ? q.note.own[1] : a.note && q.note?.by ? q.note.by : 'A note', KIND[q.kind]), close(no)), h('div', { cls: 'sheet' }, h('div', { cls: 'scroll grow col', style: 'gap:8px' }, h('h2', { cls: 'big' }, q.title), h('p', { cls: 'quote' }, who ? `“${q.clue}”` : q.clue), h('p', null, q.track), h('p', { cls: 'mute' }, `${place(q)}. The story will wait.`))), h('div', { cls: 'row', style: 'flex:none' }, btn('Take it on', yes, { go: true, id: 'b-accept', cls: 'grow' }), btn('Not now', no, { id: 'b-later', cls: 'grow' })));
  d.show(h('div', { cls: 'split errand' }, who ? h('div', { cls: 'art', style: `background-image:url("${d.face(who)}")` }) : h('div', { cls: 'art slip' }, token('slip', 128)), page)); d.sound(who ? 'talk' : 'page');
}
/** Two ways it could go, side by side on the same bench as the riddles. Neither is the wrong one. */
export function choose(d: Desk, a: Extract<Ask, { ui: 'choose' }>) {
  const g = d.g, q = QUESTS[a.id], c = q.choice!, s = stepOf(g.p, a.id), who = s?.who ?? giverOf(g.p, a.id), away = () => d.done(); d.leave(away); const card = (i: number) => h('button', { cls: 'card tile way', id: `choose-${i}`, on: () => { d.sound('memory'); d.done(g.errands.choose(a.id, i)); } }, token(`c-${a.id.toLowerCase()}-${i}`, 96), h('span', null, c.of[i]));
  d.show(h('div', { cls: 'page riddle choosing' }, h('div', { cls: 'head' }, h('i', { cls: 'asker', 'aria-hidden': 'true', ...(who ? { style: `background-image:url("${d.face(who)}")` } : {}) }, who ? null : token('slip', 48)), h('div', { cls: 'grow' }, h('h2', null, q.title), h('p', { cls: 'quote' }, c.ask)), close(away)), h('div', { cls: 'board', style: `--bench:url("${picture(`ui/bench-${REGIONS.find(r => r.districts.some(z => z.id === q.district))?.key ?? 'hearth-quay'}.png`)}")` }, h('div', { cls: 'tiles' }, c.of.map((_, i) => card(i)))), h('div', { cls: 'undertable' }, h('p', { cls: 'said mute' }, 'Neither is the wrong one.'))));
}
/** Something to remember it by. It goes between the pages of the journal and does nothing else at all. */
export function memento(d: Desk, a: Extract<Ask, { ui: 'memento' }>) { const q = QUESTS[a.id], out = () => d.done(); d.leave(out); d.sound('reward'); d.show(h('div', { cls: 'page mid keepsake' }, h('span', { cls: 'cloth' }, 'Kept in your journal'), h('div', { cls: 'mount' }, token(q.gift!.icon, 96)), h('h2', null, q.gift!.name), h('p', { cls: 'quote', style: 'max-width:34em;text-align:center' }, q.gift!.text), btn('Close', out, { go: true, id: 'b-continue2' }))); }

// ---------------------------------------------------------------- the journal
export type Leaf = 'story' | 'local' | 'promises' | 'secrets' | 'masks';
/** One of the journal's five sections, as two sheets of paper or a wall of masks. `turn` opens another section, `again` draws this one afresh. */
export function journal(d: Desk, leaf: Leaf, turn: (l: Leaf) => void, again: () => void, memories: () => Node, rhyme: () => Node | null, masks: () => Node): Node[] {
  const g = d.g, p = g.p, open = QUEST_IDS.filter(id => known(p, id)), secrets = open.filter(id => QUESTS[id].kind === 'secret'), local = open.filter(id => QUESTS[id].kind !== 'secret'), T = (k: Leaf, t: string, n = 0) => h('button', { cls: `btn sm ${leaf === k ? 'go' : ''}`, type: 'button', id: `j-${k}`, on: () => { d.sound('page'); turn(k); } }, t, n ? h('b', { cls: 'n' }, String(n)) : null), tabs = h('div', { cls: 'seg leafs' }, T('story', 'Story'), T('local', 'Local'), T('promises', 'Promises'), T('secrets', 'Secrets'), T('masks', 'Masks'));
  const pinner = (id: string) => h('button', { cls: `btn sm follow ${p.pin === id ? 'go' : ''}`, type: 'button', id: `pin-${id}`, 'aria-pressed': String(p.pin === id), on: () => { d.sound('tick'); g.errands.pin(id); again(); } }, p.pin === id ? 'Following' : 'Follow');
  const row = (id: string) => { const q = QUESTS[id], r = side(p, id), who = giverOf(p, id), run = r?.status === 'active'; return h('div', { cls: `errandrow ${r?.status === 'done' ? 'over' : ''}` }, ico(r?.status === 'done' ? 'check' : 'quest', 22), h('div', { cls: 'grow' }, h('h3', null, q.title), h('p', null, r?.status === 'done' ? q.opens ?? q.gift?.text ?? '' : run ? trackOf(p, id) : `${who ? `Ask ${named(who)}` : 'Look round'}${q.note ? `${who ? ', or look' : ''} in ${place(q)}` : ''}.`), run && q.foe && ENEMIES[q.foe] && p.flags[`met_${q.foe}`] ? h('small', null, ENEMIES[q.foe].name) : null), run ? pinner(id) : null); };
  const list = (ids: string[], none: string) => { const by = (s: string) => ids.filter(id => (side(p, id)?.status ?? 'open') === s), part = (t: string, l: string[]) => (l.length ? h('div', { cls: 'col', style: 'gap:7px' }, lab(t), l.map(row)) : null); return ids.length ? [part('In hand', by('active')), part('Asked for', by('open')), part('Done', by('done'))] : [h('p', { cls: 'mute' }, none)]; };
  const sheet = (...k: (Node | null)[]) => h('div', { cls: 'sheet' }, h('div', { cls: 'scroll col', style: 'gap:10px' }, k)), gifts = (ids: string[]) => ids.filter(id => side(p, id)?.reward && QUESTS[id].gift).map(id => h('div', { cls: 'kept' }, token(QUESTS[id].gift!.icon, 64), h('div', { cls: 'grow' }, h('h3', null, QUESTS[id].gift!.name), h('p', null, QUESTS[id].gift!.text))));
  let body: Node; if (leaf === 'masks') body = masks();
  else if (leaf === 'local' || leaf === 'secrets') { const ids = leaf === 'local' ? local : secrets, kept = gifts(ids); body = h('div', { cls: 'leaves' }, sheet(...list(ids, leaf === 'local' ? 'Nobody has asked you for anything yet.' : 'Nothing out of the ordinary. Yet.')), sheet(lab(leaf === 'local' ? 'Keepsakes from neighbours' : 'What the secrets left behind'), ...(kept.length ? kept : [h('p', { cls: 'mute' }, 'Nothing pressed between these pages yet.')]))); }
  else if (leaf === 'promises') { const said = answers(p); body = h('div', { cls: 'leaves' }, sheet(lab('Promises'), ...(said.length ? said.map(a => h('p', null, a.record)) : [h('p', { cls: 'mute' }, 'You haven’t given anybody your word yet.')])), memories() as HTMLElement); }
  else { const n = Math.min(20, chapterOf(p)), now = CHAPTERS[n - 1], found = verses(p), past = CHAPTERS.slice(0, chapterOf(p) - 1).reverse(); body = h('div', { cls: 'leaves' }, sheet(h('div', null, lab(now.part, `${n} of 20`), h('h2', null, now.title), h('p', null, g.lane ? p.objective : g.aim()[0]), p.pin ? h('div', { cls: 'row', style: 'margin-top:6px' }, h('small', { cls: 'grow' }, `You’re following ${QUESTS[p.pin].title} at the moment.`), btn('Follow the story', () => { d.sound('tick'); g.errands.pin(p.pin); again(); }, { cls: 'sm', id: 'pin-story' })) : null), ...past.map(c => h('div', null, lab(c.title), h('p', null, c.scene))), p.endings.length ? h('div', null, lab('Endings'), p.endings.map(e => h('p', null, S.endings[e].name))) : null),
    sheet(...(found.length ? [lab('The counting rhyme, in the order you came past it'), ...found.map(i => h('div', { cls: 'verse' }, token(`v-${VERSES[i - 1].symbol}`, 64), h('div', null, h('p', { cls: 'quote' }, VERSES[i - 1].line), h('small', null, VERSES[i - 1].echo))))] : []), rhyme(), found.length || p.flags.heard_rhyme ? null : h('p', { cls: 'mute' }, 'Mara’s been humming something at the counter. You could ask her.'))); }
  return [tabs, body];
}

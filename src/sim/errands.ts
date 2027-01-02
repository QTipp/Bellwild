// The optional quests in play: who offers one, what there is to use for it, what comes of it, and who has the last word. Game asks what is near and says who was talked to and who was beaten.
// Everything one of them leaves behind is saved in the same breath as its thanks, and only once.
import type { Ask, Game, Line, Near } from './game.ts';
import { QUESTS, QUEST_IDS, PUZZLES, TABLE, clearWay, fresh, giverOf, keyOf, ready, settled, side, solves, stepOf, voiceOf, type Side, type Spot, type Step } from './quests.ts';
import { facts } from './places.ts';
import { gainKeep, stats } from './rules.ts';
import { onMap, seatOf, solved as keyed, won } from './sites.ts';

type Put = (id: string, x: number, z: number, r: number, label: string, run: () => Ask | null) => void;
/** Where the next step of one is: a place, or a person in town. */
export interface Goal { area: string; x: number; z: number; k: 'use' | 'boss' | 'talk'; who?: string; label: string }
const NOTHING: Ask = { ui: 'none' };

export class Errands {
  private g: Game; /** whoever has already asked her something since she came home */ private asked = new Set<string>();
  constructor(g: Game) { this.g = g; }
  private get p() { return this.g.p; }
  private rec(id: string): Side { return (this.p.side[keyOf(id)] ??= fresh()); }
  /** Whether a spot's area is on the map she is on. */
  private here(s: Spot) { const d = this.g.world.def; return (d.areas ?? [d]).some(a => a.id === s[0]); }
  /** On offer: it can be had, and she hasn't taken it on. */
  waiting(id: string) { const r = side(this.p, id); return ready(this.p, id) && (!r || r.status === 'open'); }
  running() { return QUEST_IDS.filter(id => side(this.p, id)?.status === 'active'); }
  finished() { return QUEST_IDS.filter(id => side(this.p, id)?.status === 'done'); }
  /** Home again: people may ask about things they have already asked about once. */
  home() { this.asked.clear(); }
  /** What has already been seen to doesn't have to be done again. Called when a story is opened and whenever something in it changes. */
  settle() { const p = this.p; for (const id of QUEST_IDS) { const r = side(p, id), q = QUESTS[id]; if (!r) continue; if (q.foe && p.flags[won(q.foe)]) r.win = true; if (r.status !== 'active') continue; while (r.step < q.steps.length && settled(p, q.steps[r.step])) { r.step++; r.puzzle = []; } this.unlock(id); } }
  /** The way out to a secret's ring has been found, for good. */
  private unlock(id: string) { const s = stepOf(this.p, id); if (s?.call && s.foe) this.p.flags[keyed(s.foe)] = 1; }

  // ---------------------------------------------------------------- what is near
  near(put: Put) {
    const p = this.p, w = this.g.world; for (const id of QUEST_IDS) { const q = QUESTS[id], r = side(p, id);
      if (q.note && this.here(q.note.at) && this.waiting(id) && !(q.kind === 'secret' && r)) put(`note:${id}`, q.note.at[1], q.note.at[2], 1.6, q.note.do, () => this.find(id));
      const s = stepOf(p, id); if (!s || !r) continue; (s.each ?? (s.at ? [s.at] : [])).forEach((at, i) => { if (this.here(at) && !r.puzzle.includes(i)) put(`q:${id}:${i}`, at[1], at[2], 1.7, s.do ?? 'Look', () => this.use(id, i)); });
      if (s.foe && s.call && !w.duel) { const t = this.seat(s.foe); if (t) put(`call:${id}`, t.x, t.z, t.r + 0.4, s.call, () => this.call(id)); } }
  }
  /** The spots with something to do at them, for the scenery to mark and the small map to show. */
  marks(): { id: string; x: number; z: number; note: boolean; /** it belongs to the one she is following */ mine?: boolean }[] {
    const p = this.p, out: { id: string; x: number; z: number; note: boolean; mine?: boolean }[] = []; for (const id of QUEST_IDS) { const q = QUESTS[id], r = side(p, id); if (q.note && this.here(q.note.at) && this.waiting(id) && !(q.kind === 'secret' && r)) out.push({ id: `note:${id}`, x: q.note.at[1], z: q.note.at[2], note: q.kind !== 'secret' });
      const s = stepOf(p, id); if (s && r) (s.each ?? (s.at ? [s.at] : [])).forEach((at, i) => { if (this.here(at) && !r.puzzle.includes(i)) out.push({ id: `q:${id}:${i}`, x: at[1], z: at[2], note: false, mine: p.pin === id }); }); } return out;
  }
  /** Whether somebody would like a word about one of these: something to ask, something she has in hand for them, or the last word on it. */
  wants(who: string): boolean { const p = this.p; return QUEST_IDS.some(id => { const r = side(p, id); return r?.status === 'done' ? !r.told && voiceOf(p, id) === who : r?.status === 'active' ? stepOf(p, id)?.who === who : QUESTS[id].kind !== 'secret' && giverOf(p, id) === who && this.waiting(id) && !this.asked.has(who); }); }
  private seat(foe: string) { const s = seatOf(foe); return s && !this.p.flags[won(foe)] ? onMap(s, this.g.world.def) : null; }
  /** A note, or the first trace of a secret. */
  private find(id: string): Ask { const q = QUESTS[id]; if (q.kind !== 'secret') return { ui: 'errand', id, note: true }; const r = this.rec(id); r.status = 'active'; if (!this.p.pin) this.p.pin = id; this.settle(); this.g.changed(); this.g.note('secret', q.title); return { ui: 'scene', lines: [['', q.clue]] }; }

  // ---------------------------------------------------------------- talking
  /** What somebody in town has to say about one of these, if anything. The story comes first, and Game only asks once it has nothing of its own. `then` is whatever they would have done anyway. */
  talk(who: string, then?: Ask): Ask | null {
    const p = this.p; for (const id of QUEST_IDS) { const r = side(p, id); if (r?.status === 'done' && !r.told && voiceOf(p, id) === who) { r.told = true; this.g.save(); return { ui: 'scene', lines: [[who, QUESTS[id].turn[1]]], then }; } }
    for (const id of this.running()) { const s = stepOf(p, id)!; if (s.who === who) return s.puzzle ? { ui: 'riddle', id } : s.choice ? { ui: 'choose', id } : this.through(id, 0, s); }
    const id = QUEST_IDS.find(q => giverOf(p, q) === who && this.waiting(q) && !this.asked.has(who) && !(QUESTS[q].kind === 'secret')); if (!id) return null; this.asked.add(who); const offer: Ask = { ui: 'errand', id, then }, f = facts(p), lead = QUESTS[id].lead?.find(l => !l[0] || f.includes(l[0]))?.[1]; return lead ? { ui: 'scene', lines: lead, then: offer } : offer;
  }
  /** Whether she has come with something for somebody. */
  brings(who: string): boolean { return this.running().some(id => stepOf(this.p, id)?.who === who); }
  /** Whether Nell would like a word about something of her own, and the word itself. She is always at the hatch, whatever else there is to decide there. */
  nell(): boolean { this.asked.delete('nell'); return this.wants('nell'); }
  accept(id: string): Ask { const r = this.rec(id); if (r.status !== 'open') return NOTHING; r.status = 'active'; this.p.pin = id; this.settle(); this.g.changed(); this.g.note('objective', this.g.objective()); return r.step >= QUESTS[id].steps.length ? this.finish(id) : NOTHING; }
  /** Not now. It can be had whenever she likes, and the journal says from whom. */
  later(id: string) { this.rec(id); this.g.save(); }
  pin(id: string) { this.p.pin = this.p.pin === id ? '' : id; this.g.changed(); }

  // ---------------------------------------------------------------- doing
  private use(id: string, i: number): Ask { const s = stepOf(this.p, id)!; return s.puzzle ? { ui: 'riddle', id, n: i } : s.choice ? { ui: 'choose', id } : this.through(id, i, s); }
  /** An answer to a riddle: what is wrong with it, or nothing once it is right. */
  answer(id: string, a: number[]): string | null { const s = stepOf(this.p, id), q = PUZZLES[s?.puzzle ?? '']; if (!q || solves(q, a)) return null; const no = q.no; return (Array.isArray(no) ? no[a[0]] : no) || 'Not quite.'; }
  /** The riddle is solved: on with it. */
  open(id: string, i = 0): Ask { const s = stepOf(this.p, id); if (!s?.puzzle) return NOTHING; return s.choice ? { ui: 'choose', id } : this.through(id, i, s); }
  choose(id: string, n: number): Ask { const q = QUESTS[id], s = stepOf(this.p, id), r = this.rec(id); if (!s?.choice || !q.choice || r.choice >= 0) return NOTHING; r.choice = n; return this.through(id, 0, { ...s, say: [...this.lines(s, 0), ...q.choice.after[n]] }); }
  private lines(s: Step, i: number): Line[] { const l = s.say ?? []; return (Array.isArray(l[0]?.[0]) ? (l as Line[][])[i] ?? [] : l) as Line[]; }
  /** One more part of it is done. What was found or said comes first, and whatever follows from it after that. */
  private through(id: string, i: number, s: Step): Ask {
    /* a supper she hasn't heard yet, where what she has just found was talked about, comes back to her first */ if (s.recall && this.p.flags[`supper_${s.recall}`] === 1) { const t = this.g.supper(s.recall); return { ...t, then: this.through(id, i, { ...s, recall: undefined }) } as Ask; }
    const r = this.rec(id), say = this.lines(s, i); let next: Ask = NOTHING; if (s.each && r.puzzle.length + 1 < s.each.length) { r.puzzle.push(i); this.g.changed(); } else next = this.on(id); return say.length ? { ui: 'scene', lines: say, then: next.ui === 'none' ? undefined : next } : next;
  }
  private on(id: string): Ask { const r = this.rec(id); r.step++; r.puzzle = []; this.settle(); if (r.step >= QUESTS[id].steps.length) return this.finish(id); this.g.changed(); this.g.note('objective', this.g.objective()); return NOTHING; }
  /** Somebody has been beaten, whether anybody had asked her to or not. */
  beaten(foe: string) { for (const id of QUEST_IDS) { const r = side(this.p, id); if (!r || QUESTS[id].foe !== foe) continue; r.win = true; const s = stepOf(this.p, id); if (s?.foe !== foe) continue; const a = this.on(id); if (a.ui !== 'none') this.g.queue.push(a); } }
  /** Asks a secret one out into its ring. */
  private call(id: string): Ask { const s = stepOf(this.p, id), t = s?.foe && this.seat(s.foe), w = this.g.world; if (!t || w.duel) return NOTHING; const f = w.foes.find(f => f.k === t.id && !f.dead) ?? w.seat(t); f.data.called = true; return NOTHING; }
  /** Done: kept, paid and written down together. */
  private finish(id: string): Ask {
    const q = QUESTS[id], r = this.rec(id), g = this.g; if (r.reward) return NOTHING; r.status = 'done'; r.reward = true; r.step = q.steps.length; if (this.p.pin === id) this.p.pin = ''; const w = g.world; this.ways(); if (q.opens) g.note('way', q.opens); if (q.roll) { /* something to carry, or brass for the smith once she has them all */ const k = gainKeep(this.p); if (k) { w.refresh(stats(this.p)); g.note('keep', k); } else { this.p.brass += 3; g.note('brass', '', 3); } }
    const last: Line[] = [...(q.end ?? [])]; if (g.def.town || voiceOf(this.p, id) === 'nell') { r.told = true; last.push([voiceOf(this.p, id), q.turn[1]]); } g.changed(); const gift: Ask | undefined = q.gift ? { ui: 'memento', id } : undefined; return last.length ? { ui: 'scene', lines: last, then: gift } : gift ?? NOTHING;
  }

  /** Opens whatever is clear from end to end by now, and lets the ground know what has come and gone. */
  ways() { const w = this.g.world; for (const b of w.gates) if (b.def.kind === 'short' && !b.open && clearWay(this.p, b.def.id.split(':')[1])) w.swing(b, true); w.happened(new Set(facts(this.p, w))); }

  /** What is different at the table tonight because of something she has done for somebody. Each of these is only said once, and never two at a time. */
  table(): Line[] { const f = this.p.flags, t = TABLE.find(t => !f[`table_${t.id}`] && t.needs.every(id => side(this.p, id)?.status === 'done')); if (!t) return []; for (const id of [t.id, ...(t.also ?? [])]) f[`table_${id}`] = 1; return t.lines; }

  // ---------------------------------------------------------------- finding the way
  /** Where the next step of one is. */
  goal(id: string): Goal | null {
    const s = stepOf(this.p, id), h = this.g.world.p; if (!s) return null; const left = (s.each ?? (s.at ? [s.at] : [])).map((at, i) => ({ at, i })).filter(q => !this.rec(id).puzzle.includes(q.i)); if (left.length) { const q = left.sort((a, b) => Math.hypot(a.at[1] - h.x, a.at[2] - h.z) - Math.hypot(b.at[1] - h.x, b.at[2] - h.z))[0].at; return { area: q[0], x: q[1], z: q[2], k: 'use', label: s.do ?? '' }; }
    if (s.who) return { area: s.who === 'nell' ? 'hatch' : 'quay', x: 0, z: 0, k: 'talk', who: s.who, label: s.who === 'nell' ? 'Nell' : '' }; if (s.foe) { const t = seatOf(s.foe); if (!t) return null; const at = this.seat(s.foe); return { area: t.area, x: at?.x ?? t.at[0], z: at?.z ?? t.at[1], k: 'boss', label: '' }; } if (s.memory === 'seed') return { area: 'sidepath', x: NaN, z: NaN, k: 'use', label: '' }; return null;
  }
}

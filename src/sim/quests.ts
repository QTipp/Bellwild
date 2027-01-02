// The optional quests: errands for neighbours, shortcuts that stay open, secrets with somebody at the end of them, and four great ones off the main way.
// What each of them is comes from src/data/quests.json. This file says when one can be had, what its next step is, and what there is to solve on the way. None of them is ever needed for the story, and the story never waits for one.
import J from '../data/quests.json' with { type: 'json' };
import { reached } from './chapters.ts';
import { floorOn, lineOn, propOn, spotOn } from './corner.ts';
import type { Floor, GateDef, Prop } from './level.ts';
import { HERO_IDS, type HeroId, type MemoryId, type Profile } from './types.ts';

type Line = [string, string];
/** An area, and a spot on the map it belongs to. The data gives it in the coordinates the regions are laid out in; here it has already moved along with its map. */
export type Spot = [string, number, number];
export interface Step {
  /** something to use at a spot, or at each of several in any order */ at?: Spot; each?: Spot[]; do?: string; say?: Line[] | Line[][]; /** it has to be solved first */ puzzle?: string;
  /** somebody to beat; `call` is how a secret one is asked out */ foe?: string; call?: string; /** somebody to talk to in town */ who?: string; /** a memory to find */ memory?: MemoryId; /** it ends in a decision */ choice?: boolean; /** what it is instead for the one hero who would have to do it with herself */ self?: Partial<Step>; /** a supper that has to have been told first */ recall?: string; /** what to do, in one short line */ track?: string }
export interface Quest {
  id: string; title: string; kind: 'local' | 'short' | 'secret' | 'outer'; district: string; chapter: number; when: 'enter' | 'complete'; /** who has it, and who has it when that is the hero herself */ giver?: string; alt?: string; /** where it can be picked up without going home first */ note?: { at: Spot; do: string; by: string; /** who wrote it, and how it reads to them */ own?: [string, string] };
  /** what is said before it is asked, by the first of these that is true */ lead?: [string, Line[]][]; clue: string; track: string; steps: Step[]; foe?: string; memory?: MemoryId; choice?: { ask: string; of: string[]; after: Line[][] }; end?: Line[]; gift?: { name: string; icon: string; text: string }; /** it also pays with a keepsake she hasn’t got */ roll?: number; /** the way it opens, for good */ opens?: string; way?: Way; /** what is different afterwards: area, piece, x, z and when it is there (see leavings.ts) */ left?: [string, string, number, number, Record<string, unknown>?][]; /** who has the last word, and what it is */ turn: Line }
/** A way that stays open: what bars it until then, and the ground that is there afterwards. */
export interface Way { area: string; /** it crosses a line the story draws, and stays barred until that is over */ behind?: string; /** one line of posts, or several */ bar?: GateDef['l'] | GateDef['l'][]; floor?: Floor[]; props?: Prop[]; /** from where to where, if that isn't plain from the ground */ ends?: [[number, number], [number, number]] }
/** What a story keeps about each of them. */
export interface Side { status: 'open' | 'active' | 'done'; step: number; choice: number; /** which of several have been seen to, or how far along a riddle is */ puzzle: number[]; /** whoever is at the end of it has been beaten */ win: boolean; /** paid, once and for all */ reward: boolean; /** the last word has been said */ told: boolean }
export type Puzzle = { ask: string; art?: string; no?: string | string[]; do?: string } & (
  | { kind: 'pick'; items: [string, string][]; answer: number | number[] } | { kind: 'order' | 'code'; items: [string, string][]; answer: number[]; /** it is played over to her first */ tune?: boolean } | { kind: 'match'; left: [string, string][]; right: [string, string][]; answer: number[] }
  | { kind: 'weigh'; items: [string, string, number][]; left: [string, string, number]; lean: number; found: string } | { kind: 'dial'; dials: { name: string; of: number; from: number; /** a picture that stands still, one that turns on it, and the point it turns about */ art?: string; turn?: string; pivot?: [number, number] }[]; answer: number[]; /** the right notch is marked on each */ shown?: boolean } | { kind: 'wait'; /** the pictures it goes through while she waits */ frames?: string[] } | { /** several that swing, each to be caught as it crosses its mark */ kind: 'catch'; n: number } | { kind: 'trace'; points: [number, number][] } | { kind: 'seat'; items: [string, string][]; seats: number; clear: number[] });

/** Everything about one that has a place, where that place is now. */
const placed = (id: string, q: Omit<Quest, 'id'>): Quest => { const w = q.way, at = <S extends Partial<Step>>(s: S): S => ({ ...s, ...(s.at ? { at: spotOn(s.at) } : {}), ...(s.each ? { each: s.each.map(spotOn) } : {}), ...(s.self ? { self: at(s.self) } : {}) }); return { ...q, id, steps: q.steps.map(at), ...(q.note ? { note: { ...q.note, at: spotOn(q.note.at) } } : {}), ...(w ? { way: { ...w, ...(w.bar ? { bar: Array.isArray(w.bar[0]) ? (w.bar as GateDef['l'][]).map(l => lineOn(w.area, l)) : lineOn(w.area, w.bar as GateDef['l']) } : {}), ...(w.floor ? { floor: w.floor.map(f => floorOn(w.area, f)) } : {}), ...(w.props ? { props: w.props.map(p => propOn(w.area, p)) } : {}), ...(w.ends ? { ends: w.ends.map(e => lineOn(w.area, e)) as Way['ends'] } : {}) } } : {}), ...(q.left ? { left: q.left.map(l => { const p = propOn(l[0], [l[1], l[2], l[3]]); return [l[0], l[1], p[1], p[2], ...l.slice(4)] as NonNullable<Quest['left']>[number]; }) } : {}) }; };
export const QUESTS: Record<string, Quest> = Object.fromEntries(Object.entries(J.quests as unknown as Record<string, Omit<Quest, 'id'>>).map(([id, q]) => [id, placed(id, q)])), PUZZLES = J.puzzles as unknown as Record<string, Puzzle>, /** what is said at the next supper once certain things have been done */ TABLE = J.table as unknown as { id: string; needs: string[]; lines: Line[]; /** and what has then been said with it */ also?: string[] }[], QUEST_IDS = Object.keys(QUESTS);
/** What a story writes down when somebody has been beaten. (The same as in sites.ts, which needs the map: this file has to stand on its own.) */
const won = (id: string) => `enc_${id}`;
/** The name a story files one under. */
export const keyOf = (id: string) => `bw_${id.toLowerCase()}`;
export const side = (p: Profile, id: string): Side | undefined => p.side[keyOf(id)];
export const fresh = (): Side => ({ status: 'open', step: 0, choice: -1, puzzle: [], win: false, reward: false, told: false });
/** Whether it can be had yet. Once it can, or once she has heard of it, it always can. */
export const ready = (p: Profile, id: string) => reached(p, QUESTS[id].chapter, QUESTS[id].when) || !!side(p, id);
/** Who to ask about it. Nobody, for one that is only ever found lying about. */
export const giverOf = (p: Profile, id: string): string | undefined => { const q = QUESTS[id]; return q.giver === p.hero ? q.alt : q.giver; };
/** Who says the last word: never the hero herself. */
export const voiceOf = (p: Profile, id: string): string => { const w = QUESTS[id].turn[0]; return w === p.hero ? HERO_IDS.filter(h => h !== p.hero)[0] : w; };
export const stepOf = (p: Profile, id: string): Step | undefined => { const r = side(p, id); const s = r?.status === 'active' ? QUESTS[id].steps[r.step] : undefined; return s?.self && s.who === p.hero ? { ...s, who: undefined, ...s.self } : s; };
/** What to do next about it, in one short line. */
export const trackOf = (p: Profile, id: string): string => stepOf(p, id)?.track ?? QUESTS[id].track;
/** Whether a step has already been seen to: whoever had to be beaten may have been beaten long ago. */
export const settled = (p: Profile, s: Step): boolean => (s.foe ? !!p.flags[won(s.foe)] : s.memory ? p.memories[s.memory] !== 'none' : false);
/** A secret is not spoken of until its first trace has been found. */
export const known = (p: Profile, id: string) => !!side(p, id) || (QUESTS[id].kind !== 'secret' && ready(p, id));
/** Everything that has been done, in the words the scenery answers to. */
export const sideFacts = (p: Profile): string[] => QUEST_IDS.flatMap(id => { const r = side(p, id); return r?.status === 'done' ? [`q:${id}`, ...(r.choice >= 0 ? [`q:${id}:${r.choice}`] : [])] : r?.status === 'active' ? QUESTS[id].steps.slice(0, r.step).map((_, i) => `s:${id}:${i}`) : []; }).concat(QUEST_IDS.flatMap(id => { /* the same for each of several spots */ const r = side(p, id); return r && r.status !== 'open' ? QUESTS[id].steps.flatMap((s, n) => (s.each ?? []).flatMap((_, i) => (r.status === 'done' || n < r.step || (n === r.step && r.puzzle.includes(i)) ? [`s:${id}:${n}:${i}`] : []))) : []; }));

// ---------------------------------------------------------------- ways that stay open
/** The bars across the ones still shut, and the ground of the ones that are open. */
/** Whether one is open from end to end. */
export const clearWay = (p: Profile, id: string) => side(p, id)?.status === 'done' && (!QUESTS[id].way?.behind || !!p.flags[QUESTS[id].way!.behind!]);
export const barsOn = (p: Profile, areas: string[]): GateDef[] => QUEST_IDS.flatMap(id => { const w = QUESTS[id].way; return w?.bar && areas.includes(w.area) && !clearWay(p, id) ? (Array.isArray(w.bar[0]) ? w.bar as GateDef['l'][] : [w.bar as GateDef['l']]).map((l, i) => ({ id: `short:${id}${i ? `:${i}` : ''}`, l, kind: 'short' as const, area: areas.indexOf(w.area) })) : []; });
export const groundOn = (p: Profile, areas: string[]): { id: string; way: Way }[] => QUEST_IDS.flatMap(id => { const w = QUESTS[id].way; return w && areas.includes(w.area) && side(p, id)?.status === 'done' ? [{ id, way: w }] : []; });

// ---------------------------------------------------------------- riddles
/** What is right, for somebody who would like a hand with it. */
export const solution = (q: Puzzle): number[] => (q.kind === 'pick' ? [q.answer].flat() : q.kind === 'order' || q.kind === 'code' || q.kind === 'match' || q.kind === 'dial' ? q.answer : q.kind === 'weigh' ? [q.items.findIndex(i => i[2] === q.left[2])] : q.kind === 'trace' ? q.points.map((_, i) => i) : q.kind === 'catch' ? Array.from({ length: q.n }, () => 1) : q.kind === 'seat' ? q.items.map((_, i) => Array.from({ length: q.seats }, (_, s) => s).filter(s => !q.clear.includes(s))[i]) : [1]);
/** Whether an answer is right. */
export function solves(q: Puzzle, a: number[]): boolean {
  const same = (x: number[], y: number[]) => x.length === y.length && x.every((v, i) => v === y[i]);
  if (q.kind === 'pick') { const w = [q.answer].flat(); return a.length === w.length && w.every(v => a.includes(v)); } if (q.kind === 'seat') return a.length === q.items.length && new Set(a).size === a.length && a.every(s => s >= 0 && s < q.seats && !q.clear.includes(s)); return same(a, solution(q));
}
export type { HeroId };

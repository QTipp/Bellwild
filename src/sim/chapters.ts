// The story in twenty chapters, and the twelve lines of the rhyme. Nothing here is kept in the save: which chapter it is follows from what has already happened,
// so a story from before there were any chapters opens the journal at the right page, and nothing is ever paid for twice.
import Q from '../data/quests.json' with { type: 'json' };
import { spotOn } from './corner.ts';
import type { Profile } from './types.ts';

export interface Chapter { id: string; /** the part it belongs to */ part: string; title: string; /** what to do, in one short line */ track: string; /** how it ended, once it has */ scene: string }
export interface Verse { /** the area it is found in, and the spot its plate is fixed to */ at: [string, number, number]; symbol: string; line: string; echo: string; /** the flag that says she has been past */ past: string }
export const CHAPTERS = Q.chapters as unknown as Chapter[], VERSES = (Q.verses as unknown as Verse[]).map(v => ({ ...v, at: spotOn(v.at) })), /** what goes through her head, once, when something has happened */ ASIDES = Q.asides as unknown as [flag: string, line: string][];

/** Whether each chapter's last event has happened, in order. */
const ENDS: ((p: Profile) => boolean)[] = [
  p => p.quests.loaf !== 'offered', p => seen(p, 'orchard2', 'wayside', 'court'), p => seen(p, 'wayside', 'court'), p => p.quests.loaf === 'ready' || p.quests.loaf === 'done', p => p.quests.orens_map === 'done',
  p => !!p.flags.done_sluice, p => !!p.flags.done_casting, p => !!p.flags.done_mould, p => p.quests.archive === 'active' || p.quests.archive === 'done',
  p => !!p.flags.done_stacks, p => !!p.flags.done_scriptorium, p => !!p.flags.done_index, p => p.quests.tower === 'active' || p.quests.tower === 'done',
  p => !!p.flags.done_dawn3, p => !!p.flags.done_dawn2, p => seen(p, 'belfry', 'hatch') || !!p.flags.bell, p => !!p.flags.done_dawn1, p => !!p.flags.met_nell && !!p.flags.answered_nell, p => !!p.flags.hatch_seen && !!p.flags.met_nell, p => p.endings.length > 0,
];
const seen = (p: Profile, ...areas: string[]) => areas.some(a => p.flags[`seen_${a}`]);
/** The chapter she is in, from 1 to 20, and 21 when the last one is over. A later one that has happened settles all the earlier ones. */
export function chapterOf(p: Profile): number { let n = 0; ENDS.forEach((f, i) => { if (f(p)) n = i + 1; }); return n + 1; }
/** Whether a chapter has begun, or is over. */
export const reached = (p: Profile, n: number, how: 'enter' | 'complete' = 'enter') => chapterOf(p) >= (how === 'enter' ? n : n + 1);
/** Which lines of the rhyme she has been past, from 1. */
export const verses = (p: Profile): number[] => VERSES.flatMap((v, i) => (p.flags[`verse_${i + 1}`] ? [i + 1] : []));

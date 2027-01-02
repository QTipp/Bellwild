import type { Side } from './quests.ts';
export type HeroId = 'ada' | 'kit' | 'sera' | 'ren';
export const HERO_IDS: HeroId[] = ['ada', 'kit', 'sera', 'ren'];
/** What Oren can temper: the same four for everybody. */
export type Track = 'strike' | 'guard' | 'heart' | 'stride';
export const TRACKS: Track[] = ['strike', 'guard', 'heart', 'stride'];
/** Something found lying about. It takes up one slot in the bag until it is sold or left behind. */
export interface Find { uid: string; k: string; /** put by, so it can't be sold by mistake */ keep?: boolean; fresh?: boolean }
export type MemoryId = 'breakfast' | 'blueprint' | 'testlog' | 'seed';
export const MEMORY_IDS: MemoryId[] = ['breakfast', 'blueprint', 'testlog', 'seed'];
export type MemoryState = 'none' | 'held' | 'loft' | 'active' | 'returned';
export type QuestState = 'none' | 'offered' | 'active' | 'ready' | 'done';
export type EndingId = 'rope' | 'cut' | 'gates';
export interface Run { id: number; seed: number; route: string; hard: boolean; cleared: string[]; claimed: string[]; }
export interface Profile {
  v: number; slot: number; seq: number; hero: HeroId; level: number; xp: number; crowns: number; hp: number;
  /** steps tempered so far, and the bell brass to pay for more */ temper: Record<Track, number>; brass: number;
  /** finds, and which bag they are in */ bag: Find[]; sack: number; /** keepsakes found, and the ones carried */ keeps: string[]; worn: string[];
  talents: string[]; rng: { loot: number }; uid: number; dry: number;
  quests: Record<string, QuestState>; flags: Record<string, number>; memories: Record<MemoryId, MemoryState>;
  safeRoom: string; room: string; run: Run | null; runs: number; objective: string;
  deaths: number; time: number; endings: EndingId[]; journal: string[]; kills: number; /** the optional quests, by the name each is filed under, and the one her arrow points at */ side: Record<string, Side>; pin: string; /** how many of each masked thing she has put to rest */ met: Record<string, number>;
}
/** Everything the fight needs to know about the hero, derived from the profile. */
export interface HeroStats { hero: HeroId; level: number; power: number; mult: number; maxHp: number; armour: number; speed: number; talents: Set<string>; worn: Set<string>; memory: MemoryId | null; loaf: boolean }
/** chief: a large creature with a place of its own. It fights like a boss, but the way on never depends on it. */
export type Rank = 'regular' | 'elite' | 'chief' | 'boss' | 'object';

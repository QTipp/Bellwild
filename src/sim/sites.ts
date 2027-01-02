// Where the chiefs stand, and what a story remembers about them. Each has a name of its own in the save, apart from the four great fights, and nothing in the story waits for any of them.
import { CHIEFS, ENEMIES, type Role, type Site } from './world.ts';
import { DRESSING, districtAt } from './places.ts';
import type { RoomDef } from './level.ts';
import { reached } from './chapters.ts';
import { QUESTS, side } from './quests.ts';
import type { Profile } from './types.ts';

/** The save's own names: beaten, seen, and for a secret whether its riddle is solved. */
export const won = (id: string) => `enc_${id}`, met = (id: string) => `met_${id}`, seen = met, solved = (id: string) => `key_${id}`;
export interface Seat { id: string; area: string; at: [number, number]; r: number; role: Role; district: string }
/** Every place a chief has, counted from its own area's corner. */
export const SEATS: Seat[] = Object.entries(DRESSING).flatMap(([area, w]) => (w.sites ?? []).map(([id, x, z, r]) => ({ id, area, at: [x, z] as [number, number], r, role: ENEMIES[id].role!, district: districtAt(area, x, z)?.id ?? '' }))).sort((a, b) => CHIEFS.indexOf(a.id) - CHIEFS.indexOf(b.id));
export const seatOf = (id: string) => SEATS.find(s => s.id === id);
/** The same on a joined map. */
export const onMap = (s: Seat, def: RoomDef): Site | null => { const a = (def.areas ?? [def]).find(q => q.id === s.area); return a ? { id: s.id, area: s.area, r: s.r, x: s.at[0] + (a.at?.[0] ?? 0), z: s.at[1] + (a.at?.[1] ?? 0) } : null; };
const ASKED = new Map(Object.values(QUESTS).flatMap(q => (q.foe ? [[q.foe, q.id] as const] : [])));
/** Whether one has turned up yet. None of them is about before its chapter: the first thing of that size she meets is the story's own. Somebody she has already been asked about stays where she was told. */
export const about = (p: Profile, id: string): boolean => reached(p, ENEMIES[id].from ?? 1) || !!(ASKED.has(id) && side(p, ASKED.get(id)!));
/** Who stands on a map today: everybody who has turned up and hasn't been beaten, but a secret only once she has called it out. */
export const sitesFor = (def: RoomDef, p: Profile): Site[] => SEATS.filter(s => !p.flags[won(s.id)] && s.role !== 'secret' && about(p, s.id)).flatMap(s => onMap(s, def) ?? []);

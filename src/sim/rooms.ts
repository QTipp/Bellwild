// Every area as it is written in its own file.
import R1 from '../data/rooms1.json' with { type: 'json' };
import R2 from '../data/rooms2.json' with { type: 'json' };
import R3 from '../data/rooms3.json' with { type: 'json' };
import R4 from '../data/rooms4.json' with { type: 'json' };
import type { RoomDef } from './level.ts';
import { DRESSING, grown } from './places.ts';
import { questly } from './leavings.ts';
/** Exactly as written, before the wider world is set down in them. tools/dress.ts starts from these. */
export const ROOMS_AS_WRITTEN: Record<string, RoomDef> = Object.fromEntries(([...R1, ...R2, ...R3, ...R4] as unknown as RoomDef[]).map(r => [r.id, r.id === 'quay' ? questly(r) : r]));
/** The quay and the lane that leads to it are maps of their own, so they get their dressing here. Areas that belong to a zone get theirs once they have been put in their places (zones.ts). */
export const ROOMS: Record<string, RoomDef> = { ...ROOMS_AS_WRITTEN, quay: grown(ROOMS_AS_WRITTEN.quay, DRESSING.quay), lane: grown(ROOMS_AS_WRITTEN.lane, DRESSING.lane) };

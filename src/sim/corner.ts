// No map has a negative coordinate, so ground added past the left or top edge of a region moves all of it over. Whatever is written down in the coordinates the regions are
// laid out in (tools/places) is moved along with it here, once, as it is read: the quests' spots and ways, and the stones of the rhyme. tools/dress.ts works out how far.
import W from '../data/world.json' with { type: 'json' };
import Z from '../data/zones.json' with { type: 'json' };
import type { Floor, Prop } from './level.ts';

const BY = (W as unknown as { moved?: Record<string, [number, number]> }).moved ?? {}, OF = new Map((Z as unknown as { id: string; areas: { id: string }[] }[]).flatMap(z => z.areas.map(a => [a.id, BY[z.id] ?? [0, 0]] as [string, [number, number]])));
/** How far the map an area belongs to has moved. */
export const moved = (area: string): [number, number] => OF.get(area) ?? [0, 0];
export const spotOn = (q: [string, number, number]): [string, number, number] => { const [x, z] = moved(q[0]); return q[1] === undefined ? q : [q[0], q[1] + x, q[2] + z]; };
export const lineOn = <T extends number[]>(area: string, l: T): T => { const [x, z] = moved(area); return l.map((v, i) => v + (i % 2 ? z : x)) as T; };
export const floorOn = (area: string, f: Floor): Floor => { const [x, z] = moved(area); return 'r' in f ? { ...f, r: [f.r[0] + x, f.r[1] + z, f.r[2] + x, f.r[3] + z] } : 'c' in f ? { ...f, c: [f.c[0] + x, f.c[1] + z, f.c[2]] } : { ...f, p: [f.p[0] + x, f.p[1] + z, f.p[2] + x, f.p[3] + z, f.p[4]] }; };
export const propOn = (area: string, p: Prop): Prop => { const [x, z] = moved(area); return [p[0], p[1] + x, p[2] + z, ...p.slice(3)] as Prop; };

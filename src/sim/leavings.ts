// What the optional quests put into the world: the waymarks of the rhyme, the ways that open, and whatever is different afterwards. Everything moves along with its map, as the quests' own spots do.
import Q from '../data/quests.json' with { type: 'json' };
import { floorOn, propOn } from './corner.ts';
import type { Floor, Prop, RoomDef } from './level.ts';

interface Left { way?: { area: string; floor?: Floor[]; props?: Prop[] }; /** area, piece, x, z and when it is there */ left?: [string, string, number, number, Record<string, unknown>?][] }
const ALL = Object.values(Q.quests) as unknown as Left[], STONES = Q.verses as unknown as { at: [string, number, number]; symbol: string }[];
/** An area with all of that in it. Nothing stands twice. */
export function questly(d: RoomDef): RoomDef {
  const floor = ALL.flatMap(q => (q.way?.area === d.id ? q.way.floor ?? [] : [])), props: Prop[] = [...STONES.filter(s => s.at[0] === d.id && s.at[1]).map(s => [`errands/mark-${s.symbol}`, s.at[1], s.at[2]] as Prop), ...ALL.flatMap(q => [...(q.way?.area === d.id ? q.way.props ?? [] : []), ...(q.left ?? []).filter(l => l[0] === d.id).map(l => [l[1], l[2], l[3], l[4]] as Prop)])];
  return floor.length || props.length ? { ...d, floor: [...d.floor, ...floor.map(f => floorOn(d.id, f))], props: [...d.props, ...props.map(p => propOn(d.id, p))] } : d;
}

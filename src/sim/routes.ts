import { ROOMS } from './rooms.ts';
import { zoneOf } from './zones.ts';
import type { Profile } from './types.ts';

export { ROOMS };
export interface Route { id: string; act: number; name: string; rooms: string[]; blurb: string; open: (p: Profile) => boolean; supper: string }
const done = (p: Profile, r: string) => !!p.flags[`done_${r}`];
export const ROUTES: Route[] = [
  { id: 'orchard', act: 1, name: 'Orchard Causeway', rooms: ['orchard1', 'orchard2', 'wayside', 'sidepath', 'court'], blurb: 'Masked pickers, and something with antlers', open: p => ['active', 'ready', 'done'].includes(p.quests.loaf), supper: 'act1' },
  { id: 'sluice', act: 2, name: 'Sluice Row', rooms: ['sluice1', 'sluice2'], blurb: 'The first furnace', open: p => p.quests.orens_map === 'active' || p.quests.orens_map === 'done', supper: 'sluice' },
  { id: 'casting', act: 2, name: 'The Casting Floor', rooms: ['casting1', 'casting2'], blurb: 'The second furnace', open: p => done(p, 'sluice'), supper: 'casting' },
  { id: 'mould', act: 2, name: 'The Bell Mould', rooms: ['mould1', 'foreman'], blurb: 'Where the Foreman still clocks in', open: p => done(p, 'casting'), supper: 'mould' },
  { id: 'stacks', act: 3, name: 'The Flooded Stacks', rooms: ['stacks1', 'stacks2'], blurb: 'By diving bell, down to the archive', open: p => p.quests.archive === 'active' || p.quests.archive === 'done', supper: 'stacks' },
  { id: 'scriptorium', act: 3, name: 'The Scriptorium', rooms: ['script1', 'script2'], blurb: 'Three loose pages, three lit desks', open: p => done(p, 'stacks'), supper: 'scriptorium' },
  { id: 'index', act: 3, name: 'The Register Room', rooms: ['index1', 'index'], blurb: 'Something down there keeps count', open: p => done(p, 'scriptorium'), supper: 'index' },
  { id: 'dawn3', act: 4, name: 'Yesterday’s Dawn', rooms: ['dawn3a', 'dawn3b'], blurb: 'It is still raining there', open: p => p.quests.tower === 'active' || p.quests.tower === 'done', supper: 'dawn3' },
  { id: 'dawn2', act: 4, name: 'The Dawn Before', rooms: ['dawn2a', 'dawn2b'], blurb: 'Someone left a lamp lit', open: p => done(p, 'dawn3'), supper: 'dawn2' },
  { id: 'dawn1', act: 4, name: 'The First Dawn', rooms: ['dawn1a', 'belfry'], blurb: 'The bell, and the man who rings it', open: p => done(p, 'dawn2'), supper: 'dawn1' },
  { id: 'hatch', act: 4, name: 'The Hatch', rooms: ['hatch'], blurb: 'Nell is waiting', open: p => done(p, 'dawn1'), supper: '' },
];
export const routeOf = (room: string) => ROUTES.find(r => r.rooms.includes(room));
/** The stretch before this one on the same map: what she has already walked through to get here. */
export const before = (r: Route): string[] => { const z = zoneOf(r.rooms[0]), i = ROUTES.indexOf(r); return z ? ROUTES.slice(0, i).filter(q => zoneOf(q.rooms[0]) === z).flatMap(q => q.rooms) : []; };

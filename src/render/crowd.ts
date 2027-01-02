// Whose drawings are wanted. Everybody on the quay is loaded at once; out on a map, only whoever is near enough to come into view soon.
import { ENEMIES } from '../sim/world.ts';
import type { Game } from '../sim/game.ts';
import { HERO_IDS } from '../sim/types.ts';
import { ROOMS } from '../sim/routes.ts';
import { sitesFor } from '../sim/sites.ts';
import { ZONES, zoneOf } from '../sim/zones.ts';
import { sheets } from './motion.ts';

/** How far off, in metres, a creature's drawings are fetched, and how far off they are let go again. The large ones are four times the size: until she is close to one, only what it does while it waits, and all of its drawings for one of them at a time. */
export interface Reach { mob: number; big: number; duel: number }
export const NEAR: Reach = { mob: 36, big: 34, duel: 22 }, FAR: Reach = { mob: 48, big: 44, duel: 28 };
/** Every sheet wanted round a spot: the hero and whoever walks with her, the people who stand about, and each creature within reach, with whatever it turns into and whatever comes after it. */
export function crowd(g: Game, reach: Reach = NEAR, x = g.world.p.x, z = g.world.p.z): string[] {
  const out = new Set(sheets(g.p.hero)), add = (id: string, keys?: string[]) => { for (const f of sheets(id, keys)) out.add(f); }, w = g.world; if (g.p.hero === 'kit') add('pip');
  for (const a of g.cast()) if (a.hero) add(a.hero, ['idle']); else if (a.who) add(a.who, a.path ? undefined : ['idle', 'talk']);
  const kind = (k: string, at: [number, number]) => { const d = ENEMIES[k]; if (!d || d.rank === 'object' || Math.hypot(at[0] - x, at[1] - z) > (d.rank === 'chief' ? reach.big : reach.mob)) return; for (const a of [...d.art, ...(ENEMIES[d.split?.k ?? '']?.art ?? [])]) add(a); };
  /* the one she is fighting, or the nearest */ const next = w.duel ?? w.foes.filter(f => f.rank === 'chief' && !f.dead).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  for (const f of w.foes) if (!f.dead && !f.def.breaks) { if (f.art && f.rank !== 'object') { const d = Math.hypot(f.x - x, f.z - z), big = f.rank === 'chief'; if (big ? w.duel === f || (f === next && d <= reach.duel) || d <= reach.mob / 3 + 1 : d <= reach.mob) add(f.art); /* from further off it stands facing down the screen, which is one sheet of its four */ else if (big && d <= reach.big) for (const q of sheets(f.art, ['idle'])) if (q.endsWith('/idle.png')) out.add(q); if (f.def.split) kind(f.def.split.k, [f.x, f.z]); } } /* what is still to come in waves */ for (const a of w.areas) if (!a.cleared) for (const s of a.def.spawns ?? []) if ((s.w ?? 0) > a.wave) kind(s.k, s.at);
  return [...out];
}
/** The same for somewhere she hasn't got to yet, worked out from its plan alone: who lives there, and whoever stands within reach of where she will land. */
export function crowdAt(g: Game, room: string): string[] {
  const zone = ZONES[zoneOf(room) ?? ''], d = zone?.areas!.find(a => a.id === room) ?? ROOMS[room], out = new Set<string>(), add = (id: string, keys?: string[]) => { for (const f of sheets(id, keys)) out.add(f); }; if (!d) return []; const [x, z] = d.start;
  for (const a of d.acts ?? []) if (a.kind === 'npc') add(a.id, ['idle', 'talk']); else if (a.kind === 'sib') for (const h of HERO_IDS) if (h !== g.p.hero) add(h, ['idle']); if (d.town) for (const k of ['pell', 'minnow', 'guesta', 'guestb']) add(k);
  for (const a of zone?.areas ?? [d]) for (const s of a.spawns ?? []) { const q = ENEMIES[s.k]; if (!q || q.rank === 'object' || Math.hypot(s.at[0] - x, s.at[1] - z) > NEAR.mob) continue; for (const k of [...q.art, ...(ENEMIES[q.split?.k ?? '']?.art ?? [])]) add(k); }
  if (zone) for (const s of sitesFor(zone, g.p)) { const m = Math.hypot(s.x - x, s.z - z); if (m < NEAR.duel) add(ENEMIES[s.id].art[0]); else if (m < NEAR.big) for (const f of sheets(ENEMIES[s.id].art[0], ['idle'])) if (f.endsWith('/idle.png')) out.add(f); }
  return [...out];
}

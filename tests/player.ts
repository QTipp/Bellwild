// Plays the whole campaign through the session, exactly as the interface does: talk, travel, fight, loot, equip, learn, choose.
import { bot, steer } from './bot.ts';
import * as R from '../src/sim/rules.ts';
import { Game, type Ask } from '../src/sim/game.ts';
import { ROOMS, ROUTES } from '../src/sim/routes.ts';
import { NOOP } from '../src/sim/world.ts';
import { MemoryStore, Saves } from '../src/save/save.ts';
import { TRACKS, type EndingId, type HeroId, type MemoryId, type Track } from '../src/sim/types.ts';

export const BUILDS: Record<HeroId, string[]> = { ada: ['Broad rim', 'True pitch', 'Far chime', 'Gatekeeper', 'Clapper', 'Heavy hand'], kit: ['Red ribbon', 'Sharp teeth', 'Fletching', 'Packmaster', 'Long draw', 'Wide net'], sera: ['Blue oil', 'Undertow', 'Prism', 'Tidecaller', 'Salt ring', 'Steady fire'], ren: ['Slipstream', 'Back cut', 'Deep nick', 'Ferryman', 'Open vein', 'Hard turn'] };
export interface Stage { route: string; level: number; deaths: number; seconds: number; crowns: number; power: number; hp: number; rooms: Record<string, number> }
export interface Opts { seed?: number; keep?: MemoryId[]; seedPath?: boolean; ending?: EndingId; skills?: boolean; until?: string; shop?: boolean; maxDeaths?: number; hard?: boolean; miss?: number; late?: number }
/** What this player spends on first: blows, then lasting longer. */
const ORDER: Track[] = ['strike', 'guard', 'heart', 'strike', 'guard', 'heart', 'stride'];
const FAVOUR = ['endpiece', 'coldiron', 'nightlight', 'bellfounder', 'secondthought', 'borrowedlight', 'lastboat', 'seconddoor', 'tallystick', 'loudhailer', 'pipsribbon', 'smallvoices', 'twotides', 'bellwire', 'breadcrust', 'runningstitch', 'wetfooted', 'warmhands', 'magpie', 'loosethread'];

export class Player {
  g: Game; saves: Saves; log: Stage[] = []; lines = 0; o: Opts; asks: string[] = [];
  constructor(hero: HeroId, o: Opts = {}) { this.o = o; this.saves = new Saves(new MemoryStore()); this.g = new Game(this.saves); this.g.skipIntro = true; this.g.start(0, hero, o.seed ?? 1); }
  /** Answers whatever the session asks, the way a tap would. */
  answer(a: Ask | null | undefined): void {
    const g = this.g; if (!a || a.ui === 'none') return; this.asks.push(a.ui); switch (a.ui) {
      case 'scene': this.lines += a.lines.length; return this.answer(a.then); /* somebody with other things on her mind */ case 'errand': g.errands.later(a.id); return this.answer(a.then); case 'quest': return this.answer(g.acceptQuest(a.id)); case 'reward': return this.answer(a.then);
      case 'memory': { const keep = this.o.keep?.includes(a.id); this.answer(g.memory(a.id, keep ? 'keep' : 'return')); return this.answer(a.then); } case 'gift': g.takeGift(ORDER.find(t => g.p.temper[t] < R.STEPS) ?? 'strike'); return this.answer(a.then); case 'swap': return this.swap(a.id); case 'forge': return this.trade(); case 'talents': return this.learn();
      case 'travel': g.enter(a.room, a.at); return this.pump(); case 'death': return; default: return; } }
  pump() { let q; while ((q = this.g.queue.shift())) this.answer(q); }
  /** Carries the keepsakes it likes best. */
  wear() { const g = this.g, p = g.p, want = FAVOUR.filter(k => p.keeps.includes(k)).slice(0, R.WORN); for (const k of p.worn.slice()) if (!want.includes(k)) R.putBack(p, k); for (const k of want) R.wear(p, k); g.world?.refresh(R.stats(p)); }
  /** Keeps whatever sells for most. */
  swap(id: number) { const g = this.g, q = g.world.drops.find(d => d.id === id), low = g.p.bag.slice().sort((a, b) => R.priceOf(a.k) - R.priceOf(b.k))[0]; if (q && low && R.priceOf(low.k) < R.priceOf(q.of)) g.swap(id, low.uid); }
  learn() { const g = this.g, T = R.HERO[g.p.hero].talents.flat(); for (const n of BUILDS[g.p.hero]) { const id = T.find(t => t.name === n)!.id; if (R.pointsFree(g.p) > 0) R.learn(g.p, id); } g.world?.refresh(R.stats(g.p)); }
  /** Sells everything, tempers whatever is furthest behind, and buys a bigger bag once one has filled up. */
  trade() {
    const g = this.g, p = g.p; if (this.o.shop === false) return; const full = R.bagFull(p); R.sellAll(p); if (full && R.nextBag(p) && p.crowns > R.nextBag(p)!.price * 1.5) R.buyBag(p);
    for (let n = 0; n < 40; n++) { const t = ORDER.filter(t => R.temperCheck(p, t).ok).sort((a, b) => p.temper[a] - p.temper[b] || ORDER.indexOf(a) - ORDER.indexOf(b))[0]; if (!t) break; R.temper(p, t); } this.wear(); g.world?.refresh(R.stats(p)); g.save();
  }
  /** Walks to something nearby and uses it. */
  use(id: string, x: number, z: number) { const g = this.g; for (let n = 0; n < 60 * 90; n++) { /* somebody may be wandering about on the way */ if (!g.def.town && (this.fell() || this.chased())) { if (g.world.p.act !== 'dead' && this.chased()) this.fight(); continue; } const k = g.near(); if (k?.id === id) { this.answer(k.run()); return; } const w = g.world, [a, b] = Math.hypot(w.p.x - x, w.p.z - z) > 1.2 ? steer(w, x, z) : [x - w.p.x, z - w.p.z]; g.step({ ...NOOP, mx: a, mz: b }); } throw new Error(`Couldn’t reach ${id} in ${g.def.id}`); }
  npc(id: string) { const g = this.g; let a = g.def.acts?.find(a => a.id === id); if (!a) { const i = g.siblings().indexOf(id as HeroId); a = g.def.acts!.find(q => q.id === `sib${i}`)!; } this.use(a.id, a.at[0], a.at[1]); this.pump(); }
  /** On to the next area: on foot where the map carries on, through the exit where it doesn't. */
  leave(to: string) { const g = this.g, on = g.world.areas.find(a => a.id === to); if (on) { for (let n = 0; g.def.id !== to; n++) { if (n > 60 * 240) throw new Error(`Couldn’t walk from ${g.def.id} to ${to}`); if (this.fell()) continue; if (this.chased()) { this.fight(); continue; } const [a, b] = steer(g.world, ...g.world.areas.find(a => a.id === to)!.def.start); g.step({ ...NOOP, mx: a, mz: b }); } return this.pump(); } const e = g.parts.flatMap(d => d.exits.map(e => ({ ...e, d }))).filter(e => e.to === to).sort((a, b) => Math.hypot(a.at[0] - g.world.p.x, a.at[1] - g.world.p.z) - Math.hypot(b.at[0] - g.world.p.x, b.at[1] - g.world.p.z)).find(e => !e.need || (e.need === 'clear' ? g.world.areas.find(a => a.id === e.d.id)?.cleared : g.p.flags[e.need])); if (!e) throw new Error(`No exit to ${to} from ${this.g.def.id}`); this.use(e.id ?? e.to, e.at[0], e.at[1]); this.pump(); }
  /** One step of fighting, with whatever this player is allowed to use. */
  fight() { const g = this.g; g.step(bot(g.world, { skills: this.o.skills ?? true, miss: this.o.miss, late: this.o.late, salt: g.p.deaths })); }
  /** Whether anything awake is close enough to be worth stopping for. */
  chased() { const w = this.g.world; return w.foes.some(f => f.awake && !f.dead && !f.hidden && f.rank !== 'object' && f.rank !== 'chief' && f.area === w.here && Math.hypot(f.x - w.p.x, f.z - w.p.z) < 6); }
  /** Gets up again after a fall, where the game puts her. */
  fell() { const g = this.g; if (g.world.p.act !== 'dead') return false; while (!g.queue.some(q => q.ui === 'death')) g.step(NOOP); this.pump(); g.retry(); this.wear(); this.pump(); return true; }
  clear(rec: Stage) { const g = this.g, id = g.def.id; let t0 = g.p.time, tries = 0; while (!g.world.areas.find(a => a.id === id)!.cleared) { if (this.fell()) { rec.deaths++; if (++tries > (this.o.maxDeaths ?? 12)) throw new Error(`${g.p.hero} is stuck in ${id}`); } /* whoever has been driven out of it goes back in */ if (g.def.id !== id && g.world.areas.length > 1 && !this.chased()) { const [x, z] = steer(g.world, ...g.world.areas.find(a => a.id === id)!.def.start); g.step({ ...NOOP, mx: x, mz: z }); } else this.fight(); if (g.p.time - t0 > 60 * 50) throw new Error(`${id} never ended`); } this.pump(); this.wear(); this.learn(); rec.rooms[id] = Math.round(g.p.time - t0); }
  route(id: string, hard = false) {
    const g = this.g, r = ROUTES.find(r => r.id === id)!; if (!g.routes().includes(r)) throw new Error(`${id} is closed`); const rec: Stage = { route: id, level: 0, deaths: 0, seconds: 0, crowns: 0, power: 0, hp: 0, rooms: {} }, t0 = g.p.time; this.answer(g.travel(id, hard));
    const go = r.rooms.filter(x => x !== 'sidepath'); for (let i = 0; i < go.length; i++) { if (g.def.id !== go[i]) throw new Error(`Expected ${go[i]}, in ${g.def.id}`); this.clear(rec); if (g.def.id === 'wayside') { for (const a of g.def.acts!) if (a.kind === 'bell' || !g.p.flags[a.id]) this.use(a.id, ...a.at); if (this.o.seedPath && g.p.memories.seed === 'none') { this.leave('sidepath'); this.clear(rec); const s = g.def.acts!.find(a => a.kind === 'seed')!; this.use(s.id, s.at[0], s.at[1]); this.leave('wayside'); } } if (go[i + 1]) this.leave(go[i + 1]); }
    const s = R.stats(g.p); Object.assign(rec, { level: g.p.level, seconds: Math.round(g.p.time - t0), crowns: g.p.crowns, power: +(s.power * s.mult).toFixed(1), hp: s.maxHp }); this.log.push(rec); return rec;
  }
  home() { if (this.g.def.id !== 'quay') this.leave('quay'); this.npc('oren'); }
  play() {
    const g = this.g, stop = (id: string) => this.o.until === id; this.npc('mara'); this.route('orchard'); this.leave('quay'); this.npc('mara'); this.npc('oren'); this.npc('oren'); if (this.o.seedPath) this.npc('lio'); if (stop('orchard')) return this;
    for (const r of ['sluice', 'casting', 'mould']) { this.route(r); this.home(); if (stop(r)) return this; } this.npc('oren'); this.npc(g.archivist()); if (stop('foundry')) return this; for (const r of ['stacks', 'scriptorium', 'index']) { this.route(r); this.home(); if (stop(r)) return this; } this.npc('mara'); if (g.p.quests.tower !== 'active') this.npc('mara'); for (const r of ['dawn3', 'dawn2']) { this.route(r); this.home(); if (stop(r)) return this; } this.route('dawn1'); this.leave('hatch'); this.npc('nell'); this.npc('nell'); return this;
  }
}
export { ROOMS, TRACKS };

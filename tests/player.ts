// Plays the whole campaign through the session, exactly as the interface does: talk, travel, fight, loot, equip, learn, choose.
import { bot, steer } from './bot.ts';
import * as R from '../src/sim/rules.ts';
import { Game, type Ask } from '../src/sim/game.ts';
import { ROOMS, ROUTES } from '../src/sim/routes.ts';
import { NOOP } from '../src/sim/world.ts';
import { MemoryStore, Saves } from '../src/save/save.ts';
import { SLOTS, type EndingId, type HeroId, type Item, type MemoryId } from '../src/sim/types.ts';

export const BUILDS: Record<HeroId, string[]> = { ada: ['Broad rim', 'True pitch', 'Far chime', 'Gatekeeper', 'Clapper', 'Heavy hand'], kit: ['Red ribbon', 'Sharp teeth', 'Fletching', 'Packmaster', 'Long draw', 'Wide net'], sera: ['Blue oil', 'Undertow', 'Prism', 'Tidecaller', 'Salt ring', 'Steady fire'], ren: ['Slipstream', 'Back cut', 'Deep nick', 'Ferryman', 'Open vein', 'Hard turn'] };
export interface Stage { route: string; level: number; deaths: number; seconds: number; crowns: number; power: number; hp: number; rooms: Record<string, number> }
export interface Opts { seed?: number; keep?: MemoryId[]; seedPath?: boolean; ending?: EndingId; skills?: boolean; until?: string; shop?: boolean; maxDeaths?: number; hard?: boolean; miss?: number; late?: number }
const score = (g: Game, it: Item) => { const c = R.compare(g.p, it); return c.d.power * 3 + c.d.maxHp * 0.22 + c.d.armour * 0.8 + c.d.speed * 0.6 + (it.relic ? 6 : 0) - (g.p.equip[it.slot]?.relic ? 6 : 0); };

export class Player {
  g: Game; saves: Saves; log: Stage[] = []; lines = 0; o: Opts; asks: string[] = [];
  constructor(hero: HeroId, o: Opts = {}) { this.o = o; this.saves = new Saves(new MemoryStore()); this.g = new Game(this.saves); this.g.skipIntro = true; this.g.start(0, hero, o.seed ?? 1); }
  /** Answers whatever the session asks, the way a tap would. */
  answer(a: Ask | null | undefined): void {
    const g = this.g; if (!a || a.ui === 'none') return; this.asks.push(a.ui); switch (a.ui) {
      case 'scene': this.lines += a.lines.length; return this.answer(a.then); case 'quest': return this.answer(g.acceptQuest(a.id)); case 'reward': this.wear(); return this.answer(a.then);
      case 'memory': { const keep = this.o.keep?.includes(a.id); this.answer(g.memory(a.id, keep ? 'keep' : 'return')); return this.answer(a.then); } case 'pick': return this.answer(g.takeFree(a.items[0])); case 'compare': return this.wear(); case 'store': return this.trade(); case 'talents': return this.learn();
      case 'travel': g.enter(a.room, a.at); return this.pump(); case 'death': return; default: return; } }
  pump() { let q; while ((q = this.g.queue.shift())) this.answer(q); }
  wear() { const g = this.g; for (let n = 0; n < 12; n++) { const best = g.p.pack.filter(i => i.slot !== 'weapon' || !i.hero || i.hero === g.p.hero).map(i => ({ i, s: score(g, i) })).sort((a, b) => b.s - a.s)[0]; if (!best || best.s <= 0.01) break; R.equip(g.p, best.i.uid); } g.world?.refresh(R.stats(g.p)); }
  learn() { const g = this.g, T = R.HERO[g.p.hero].talents.flat(); for (const n of BUILDS[g.p.hero]) { const id = T.find(t => t.name === n)!.id; if (R.pointsFree(g.p) > 0) R.learn(g.p, id); } g.world?.refresh(R.stats(g.p)); }
  trade() { const g = this.g, p = g.p; if (this.o.shop === false) return; if (p.restockDue || !p.stock.length) R.restock(p, 1 + (p.quests.orens_map === 'done' ? 1 : 0) + (p.quests.foundry === 'done' ? 1 : 0) + (p.quests.register === 'done' ? 1 : 0)); this.wear(); for (const it of p.pack.slice()) if (!it.quest && !it.locked) R.sell(p, it.uid); for (const s of p.stock.slice().sort((a, b) => score(g, b.item) - score(g, a.item))) if (score(g, s.item) > 1 && p.crowns >= s.price) R.buy(p, s.item.uid, true); this.wear(); g.save(); }
  /** Walks to something nearby and uses it. */
  use(id: string, x: number, z: number) { const g = this.g; for (let n = 0; n < 60 * 90; n++) { const k = g.near(); if (k?.id === id) { this.answer(k.run()); return; } const w = g.world, [a, b] = Math.hypot(w.p.x - x, w.p.z - z) > 1.2 ? steer(w, x, z) : [x - w.p.x, z - w.p.z]; g.step({ ...NOOP, mx: a, mz: b }); } throw new Error(`Couldn’t reach ${id} in ${g.def.id}`); }
  npc(id: string) { const g = this.g; let a = g.def.acts!.find(a => a.id === id); if (!a) { const i = g.siblings().indexOf(id as HeroId); a = g.def.acts!.find(q => q.id === `sib${i}`)!; } this.use(a.id, a.at[0], a.at[1]); this.pump(); }
  leave(to: string) { const e = this.g.def.exits.find(e => e.to === to); if (!e) throw new Error(`No exit to ${to} from ${this.g.def.id}`); this.use(e.id ?? e.to, e.at[0], e.at[1]); this.pump(); }
  clear(rec: Stage) { const g = this.g, id = g.def.id; let t0 = g.p.time, tries = 0; while (!g.world.cleared) { if (g.world.p.act === 'dead') { rec.deaths++; if (++tries > (this.o.maxDeaths ?? 12)) throw new Error(`${g.p.hero} is stuck in ${id}`); while (!g.queue.some(q => q.ui === 'death')) g.step(NOOP); this.pump(); g.retry(); this.wear(); this.pump(); } g.step(bot(g.world, { skills: this.o.skills ?? true, miss: this.o.miss, late: this.o.late, salt: g.p.deaths })); if (g.p.time - t0 > 60 * 30) throw new Error(`${id} never ended`); } this.pump(); this.wear(); this.learn(); rec.rooms[id] = Math.round(g.p.time - t0); }
  route(id: string, hard = false) {
    const g = this.g, r = ROUTES.find(r => r.id === id)!; if (!g.routes().includes(r)) throw new Error(`${id} is closed`); const rec: Stage = { route: id, level: 0, deaths: 0, seconds: 0, crowns: 0, power: 0, hp: 0, rooms: {} }, t0 = g.p.time; this.answer(g.travel(id, hard));
    const go = r.rooms.filter(x => x !== 'sidepath'); for (let i = 0; i < go.length; i++) { if (g.def.id !== go[i]) throw new Error(`Expected ${go[i]}, in ${g.def.id}`); this.clear(rec); if (g.def.id === 'wayside') { this.use('waybell', 12.5, 11.4); if (!g.p.flags.chest1) this.use('chest1', 15.2, 15.6); if (this.o.seedPath && g.p.memories.seed === 'none') { this.leave('sidepath'); this.clear(rec); const s = g.def.acts!.find(a => a.kind === 'seed')!; this.use(s.id, s.at[0], s.at[1]); this.leave('wayside'); } } if (go[i + 1]) this.leave(go[i + 1]); }
    const s = R.stats(g.p); Object.assign(rec, { level: g.p.level, seconds: Math.round(g.p.time - t0), crowns: g.p.crowns, power: +(s.power * s.mult).toFixed(1), hp: s.maxHp }); this.log.push(rec); return rec;
  }
  home() { if (this.g.def.id !== 'quay') this.leave('quay'); this.npc('oren'); }
  play() {
    const g = this.g, stop = (id: string) => this.o.until === id; this.npc('mara'); this.route('orchard'); this.leave('quay'); this.npc('mara'); this.npc('oren'); this.npc('oren'); if (this.o.seedPath) this.npc('lio'); if (stop('orchard')) return this;
    for (const r of ['sluice', 'casting', 'mould']) { this.route(r); this.home(); if (stop(r)) return this; } this.npc('oren'); this.npc(g.archivist()); if (stop('foundry')) return this; for (const r of ['stacks', 'scriptorium', 'index']) { this.route(r); this.home(); if (stop(r)) return this; } this.npc('mara'); if (g.p.quests.tower !== 'active') this.npc('mara'); for (const r of ['dawn3', 'dawn2']) { this.route(r); this.home(); if (stop(r)) return this; } this.route('dawn1'); this.leave('hatch'); this.npc('nell'); this.npc('nell'); return this;
  }
}
export { ROOMS, SLOTS };

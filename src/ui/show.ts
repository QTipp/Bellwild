// A talent shown rather than told. The same fight the game runs, in a small yard, with the same hero and that talent learnt, over and over.
import type { RoomDef } from '../sim/level.ts';
import { ENEMIES, NOOP, World, type Foe, type Intent } from '../sim/world.ts';
import { HERO, newProfile, stats } from '../sim/rules.ts';
import type { HeroId } from '../sim/types.ts';

export const SHOWROOM: RoomDef = { id: 'yard', act: 1, name: 'Test yard', biome: 'quay', size: [34, 34], floor: [{ r: [3, 3, 31, 31], t: 'pave' }], props: [['quay/stone-lantern', 13.2, 10.2], ['quay/stone-lantern', 20.6, 17], ['quay/barrel', 11.4, 11.8], ['quay/crate', 21.8, 19.2], ['quay/white-flower-tub', 12.2, 21], ['quay/pink-flower-tub', 19.6, 23]], exits: [], start: [16, 18], spawns: [], walls: [], dress: { clean: true, bare: true } } as unknown as RoomDef;
type Key = 'a' | 't' | 'f' | 'd';
/** Who stands where, as metres to the right of her and towards us; what she does and when; and how long before it starts again. */
interface Show { foes: [number, number][]; plan: [number, Key][]; hold?: [number, number]; len: number; pips?: number; /** they come at her, and she answers when this close to being hit */ duel?: number; /** they walk about, so a slow shows */ stroll?: boolean; walk?: [from: number, to: number, x: number, y: number]; tough?: number }
const row = (n: number, d: number, gap = 1.3): [number, number][] => Array.from({ length: n }, (_, i) => [d, (i - (n - 1) / 2) * gap] as [number, number]), around = (n: number, r: number, o = 0.3): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos(o + i / n * 6.283) * r, Math.sin(o + i / n * 6.283) * r] as [number, number]);
const SHOWS: Record<string, Show> = {
  ada11: { foes: row(2, 1.7, 1.5), plan: [], duel: 0.72, len: 4.4 }, ada12: { foes: row(1, 1.6), plan: [], duel: 0.3, len: 4 }, ada13: { foes: row(3, 1.7, 1.3), plan: [], duel: 0.16, len: 4.2 }, ada21: { foes: row(2, 1.3), plan: [], hold: [0.4, 2.2], len: 3.2 }, ada22: { foes: row(3, 1.4, 1.1), plan: [], hold: [0.4, 2.2], len: 3.6 }, ada23: { foes: [[1.4, 0], [2.7, 0.3], [3.9, -0.3], [5, 0.2]], plan: [], hold: [0.4, 2.2], len: 3.4 },
  ada31: { foes: around(6, 3.9), plan: [[0.7, 'f']], pips: 5, len: 2.9 }, ada32: { foes: around(5, 2.8), plan: [[0.7, 'f']], pips: 5, len: 4.2, stroll: true }, ada33: { foes: around(7, 3.1), plan: [[0.7, 'f']], pips: 5, len: 3.4 },
  kit11: { foes: [[2.8, 0], [4.4, 0.1]], plan: [], hold: [0.4, 2.4], len: 3.2 }, kit12: { foes: [[6.1, 0]], plan: [], hold: [0.4, 2.4], len: 3.4 }, kit13: { foes: [[4.4, 0]], plan: [], hold: [0.3, 3.3], len: 4.8 }, kit21: { foes: [[3.8, 0]], plan: [], hold: [0.3, 1.9], len: 5.4 }, kit22: { foes: [[3.8, 0]], plan: [], hold: [0.3, 1.9], len: 3.4 }, kit23: { foes: [[3.8, 0]], plan: [], hold: [0.3, 1.9], len: 6 },
  kit31: { foes: around(6, 1.9).map(([x, y]) => [x + 3.4, y]), plan: [[0.6, 't']], len: 3.2 }, kit32: { foes: around(4, 1).map(([x, y]) => [x + 3.2, y]), plan: [[0.6, 't']], len: 3 }, kit33: { foes: [[4.2, -0.9], [4.4, 0], [4.2, 0.9]], plan: [[0.6, 'f']], pips: 5, len: 3.4 },
  sera11: { foes: around(3, 0.9).map(([x, y]) => [x + 3.2, y]), plan: [[0.5, 't']], len: 7.2 }, sera12: { foes: around(3, 1.1).map(([x, y]) => [x + 3.2, y]), plan: [[0.5, 't']], len: 4.6, stroll: true }, sera13: { foes: [...around(2, 0.8).map(([x, y]) => [x + 3.4, y] as [number, number]), [-0.9, 0.7], [0.7, 1]], plan: [[0.5, 't']], len: 5 }, sera21: { foes: [[3, 0], [4.6, -1.4], [4.6, 1.4]], plan: [], hold: [0.3, 2.2], len: 3.4 }, sera22: { foes: [[2.8, 0], [4.2, -1.3], [4.2, 1.3], [5.7, -0.9], [5.7, 1]], plan: [], hold: [0.3, 2.2], len: 3.6 }, sera23: { foes: [[3.2, 0], [5, -1.5], [5.2, 1.4]], plan: [[0.6, 'f']], pips: 5, len: 3 },
  sera31: { foes: [[3, 0]], plan: [[0.6, 'f']], pips: 5, len: 4.2 }, sera32: { foes: [[3.4, 0]], plan: [[0.5, 'f']], hold: [1.3, 3.4], pips: 5, len: 4.4 }, sera33: { foes: [[1.8, -0.8], [1.9, 0.8], [-1.6, 0.9]], plan: [[0.5, 'f']], pips: 5, len: 5.4 },
  ren11: { foes: row(2, 2.6, 1), plan: [[0.7, 't']], len: 2.8 }, ren12: { foes: [[1.5, 0], [2.6, 0.2]], plan: [[0.7, 't']], len: 4 }, ren13: { foes: [[1.1, 0]], plan: [[3.6, 'f'], [4.5, 't']], hold: [0.3, 3.3], len: 5.8 }, ren21: { foes: [[1.1, 0]], plan: [], hold: [0.3, 1.9], len: 7 }, ren22: { foes: [[1.1, 0]], plan: [], hold: [0.3, 2.4], len: 5.4 }, ren23: { foes: [[1.1, 0], [3, -0.7], [3.1, 0.8]], plan: [[2.9, 'f']], hold: [0.3, 2.5], len: 5.6 },
  ren31: { foes: [], plan: [[0.7, 'd']], walk: [0.3, 2.9, 1, 0], len: 3.4 }, ren32: { foes: [[2.9, -1], [3.3, 0], [2.9, 1]], plan: [[0.6, 'd']], walk: [0.3, 0.75, 1, 0], hold: [0.8, 1.5], len: 2.8 }, ren33: { foes: row(1, 1.5), plan: [], duel: 0.1, hold: [0, 9], len: 4 },
};
const Q = Math.SQRT1_2; export const DUMMY = ['picker_a'];
export class Talent {
  id: string; hero: HeroId; w!: World; t = 0; private s: Show; private done = new Set<number>(); private talents: string[]; private foes: Foe[] = [];
  constructor(hero: HeroId, id: string) { this.hero = hero; this.id = id; this.s = SHOWS[id] ?? { foes: row(2, 1.5), plan: [], hold: [0.4, 2], len: 3 }; const r = HERO[hero].talents.find(r => r.some(t => t.id === id))!; this.talents = r.slice(0, r.findIndex(t => t.id === id) + 1).map(t => t.id); this.reset(); }
  /** the one kind of Picker that stands in for everybody */ get art() { return DUMMY; }
  /** Puts everyone back where they started. */
  reset() {
    const s = this.s, p = newProfile(this.hero, 0, 5), at: [number, number] = [14.6, 18.2]; p.talents = this.talents.slice(); p.level = 10; this.w = new World(SHOWROOM, { ...stats(p), maxHp: 1e5 }, { seed: 7, at }); const w = this.w; (w as unknown as { noIntro: boolean }).noIntro = true; w.maxTokens = 1; w.p.pips = s.pips ?? 0; w.p.face = -Math.PI / 4; w.pip.x = w.pip.px = at[0] - 1; w.pip.z = w.pip.pz = at[1] + 0.4; w.stations = [];
    this.foes = s.foes.map(([r, d]) => { const f = w.spawn('picker', at[0] + (r + d) * Q, at[1] + (d - r) * Q); f.art = DUMMY[0]; f.def = { ...f.def, attacks: s.duel !== undefined ? f.def.attacks : [], speed: s.duel !== undefined ? 1.6 : s.stroll ? 1.15 : 0 }; f.hp = f.maxHp = 1e5; f.awake = true; f.name = ''; f.st = 'chase'; f.cds = Object.fromEntries(f.def.attacks.map(k => [k.id, 0.5])); return f; }); this.t = 0; this.done.clear(); w.drain();
  }
  /** One tick. True when it has just begun again. */
  step(): boolean {
    const s = this.s, w = this.w, i: Intent = { ...NOOP }; w.p.hp = 1e5; if (s.hold && this.t >= s.hold[0] && this.t < s.hold[1]) i.attack = true; for (const [n, [at, k]] of s.plan.entries()) if (this.t >= at && !this.done.has(n)) { this.done.add(n); if (k === 't') i.tech = { aim: null }; else if (k === 'f') i.fin = { aim: null }; else if (k === 'd') i.dodge = true; } if (s.walk && this.t >= s.walk[0] && this.t < s.walk[1]) { const [, , x, y] = s.walk; i.mx = (x + y) * Q; i.mz = (y - x) * Q; }
    if (s.duel !== undefined) { const h = w.hazards.find(h => !h.dead && h.foe && h.warn - h.t < s.duel! && h.t < h.warn); if (h) { i.attack = false; if (this.hero === 'ada') { if (w.p.cdTech <= 0) i.tech = { aim: null }; } else if (w.p.cdDodge <= 0) { i.dodge = true; i.mx = Q; i.mz = -Q; } } }
    w.step(i); this.t += 1 / 60; if (this.t < s.len) return false; this.reset(); return true;
  }
}
export const showing = (id: string) => id in SHOWS;

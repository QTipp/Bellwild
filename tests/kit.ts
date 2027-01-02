// Helpers for combat tests: a flat yard, a target that stands still, and scripted input.
import * as R from '../src/sim/rules.ts';
import { ENEMIES, NOOP, World, type Ev, type Foe, type Intent } from '../src/sim/world.ts';
import type { RoomDef } from '../src/sim/level.ts';
import type { HeroId, Rank } from '../src/sim/types.ts';
export const YARD = { id: 'yard', act: 1, name: 'Yard', /* seen two to one, as the footwork was drawn */ biome: 'yard', size: [40, 40], floor: [{ r: [1, 1, 39, 39] }], props: [], exits: [], spawns: [], start: [20, 20], arena: [20, 20, 15] } as unknown as RoomDef;
export interface Setup { talents?: string[]; worn?: string[]; power?: number; hp?: number; seed?: number; def?: RoomDef; assist?: boolean }
export function world(hero: HeroId, o: Setup = {}) { const s = R.stats(R.newProfile(hero)); s.power = o.power ?? 1000; s.mult = 1; s.maxHp = o.hp ?? 1000; s.talents = new Set(o.talents ?? []); s.worn = new Set(o.worn ?? []); s.armour = 0; const w = new World(o.def ?? YARD, s, { seed: o.seed ?? 3, assist: o.assist ?? true }); w.cleared = false; w.p.face = 0; return w; }
export function dummy(w: World, x: number, z: number, o: { rank?: Rank; k?: string; hp?: number } = {}): Foe { const f = w.spawn(o.k ?? 'picker', x, z); f.hp = f.maxHp = o.hp ?? 1e9; f.def = { ...f.def, guard: 0, speed: 0 }; f.rank = o.rank ?? 'regular'; f.ai = (function* () { for (;;) yield; })(); f.st = 'idle'; f.awake = true; f.token = false; return f; }
export type Log = (Ev & { t: number })[];
export function run(w: World, seconds: number, i: Partial<Intent> | ((w: World, n: number) => Partial<Intent>) = {}): Log { const log: Log = []; for (let n = 0; n < Math.round(seconds * 60); n++) { w.step({ ...NOOP, ...(typeof i === 'function' ? i(w, n) : i) }); for (const e of w.drain()) log.push({ ...e, t: w.t }); } return log; }
export const once = (i: Partial<Intent>) => (_: World, n: number) => (n === 0 ? i : {}); export const hits = (l: Log, dot = false) => l.filter(e => e.k === 'hit' && !!e.dot === dot).map(e => e.v as number); export const count = (l: Log, k: string, f: (e: Ev) => boolean = () => true) => l.filter(e => e.k === k && f(e)).length;
export const TECH = { tech: { aim: null } }, FIN = { fin: { aim: null } }, at = (x: number, z: number) => ({ aim: { x, z } }); export { ENEMIES };

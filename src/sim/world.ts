// One map of fixed-step combat: a single room, or a whole zone of joined areas. No DOM, no clock, no Math.random: the same inputs give the same fight.
import EN from '../data/enemies.json' with { type: 'json' };
import CH from '../data/chiefs.json' with { type: 'json' };
import { Rng, clamp, inShape, lerp, wrap, RAD, TAU, round, turn, type Shape } from '../core/util.ts';
import { BREAKS, Level, blocks, floorIn, told, type GateDef, type RoomDef, type Solid, type Spawn, type Station } from './level.ts';
import { LEVEL, MX, tiltOf } from '../core/view.ts';
import { PIECES } from './pieces.ts';
import { HERO, TUNING as T, type HeroDef } from './rules.ts';
import type { HeroStats, Rank } from './types.ts';
import { AI, type Script } from './foes.ts';

export const DT = 1 / 60;
/** One part of a chief's blow, measured from where the blow starts. `a` turns it, in degrees; `u` and `v` move it along and across its own line, in metres. */
export interface Part { k: 'arc' | 'circle' | 'lane' | 'ring'; a?: number; u?: number; v?: number; r?: number; r0?: number; half?: number; len?: number; w?: number; max?: number; gaps?: number; gapHalf?: number; speed?: number; /** the danger runs along it at this speed */ run?: number; /** seconds after the rest */ late?: number; /** turned this much further, one way or the other */ turn?: number; leaves?: AtkDef['leaves'] }
/** One of a chief's two blows. */
export interface Move { id: string; warn: number; dmg: number; recover: number; /** how near she has to be before it is tried */ reach: number; parts: Part[]; /** a second volley, in the second half of the fight */ then?: Part[]; on?: 'hero' | 'ring'; /** squared up with the floor */ face?: 'grid'; /** it may come from either side */ side?: number; /** moved aside by this much, so that she never stands in the gap to begin with */ shift?: number; /** it travels along the first part at this speed */ rush?: number; /** a short step into the blow */ step?: number; /** it prefers to keep this far off */ keep?: number; /** falls where the last one fell */ echo?: boolean; look?: string }
const { _note, ...chiefs } = CH as unknown as Record<string, { name: string; act: number; role: Role; hp: number; speed: number; r: number; first: Move; second: Move }> & { _note: string }; void _note;
export type Role = 'main' | 'sub' | 'secret';
export const ENEMIES: Record<string, FoeDef> = { ...(EN as unknown as Record<string, FoeDef>), ...Object.fromEntries(Object.entries(chiefs).map(([k, c]) => [k, { rank: 'chief', art: [k], aggro: 0, attacks: [], exposed: 1.35, ...c }])) } as unknown as Record<string, FoeDef>;
export const CHIEFS = Object.keys(chiefs);
export interface AtkDef { id: string; shape: 'arc' | 'circle' | 'lane' | 'ring'; r?: number; /** an arc that misses whoever stands this close */ r0?: number; half?: number; len?: number; w?: number; at?: number | 'target'; warn: number; active?: number; recover: number; dmg: number; min: number; max: number; cd: number; lunge?: number; sweep?: number; speed?: number; gaps?: number; gapHalf?: number; leaves?: { r: number; time: number; dps: number; /** how far along an arc it is left */ at?: number }; /** a lane struck along its whole length at once */ still?: boolean; /** lanes side by side, and the degrees between them */ fan?: number; spread?: number; /** the blow falls again on her new place, this many seconds apart */ times?: number; gap?: number; /** it lands where the blow does */ jump?: boolean }
export interface FoeDef { name: string; act: number; rank: Rank; art: string[]; hp: number; speed: number; r: number; aggro: number; guard?: number; keep?: number; fly?: boolean; boss?: string; attacks: AtkDef[]; exposed?: number; sealed?: number; swarm?: boolean; asleep?: number; chorus?: number; xp?: number; crowns?: number; boom?: { r: number; warn: number; dmg: number }; split?: { k: string; n: number }; breaks?: boolean; /** a chief: what part it plays, the chapter it turns up in, and its two blows */ role?: Role; from?: number; first?: Move; second?: Move; /** how much more a blow from behind does */ back?: number; [k: string]: any }
export interface Cast { aim: { x: number; z: number } | null }
export interface Intent { mx: number; mz: number; attack: boolean; dodge: boolean; tech: Cast | null; fin: Cast | null; aim: { x: number; z: number } | null; /** where the thumb on the attack button is pulling, for the two who shoot. Without it a shot finds the nearest by itself */ to?: { x: number; z: number } | null }
export const NOOP: Intent = { mx: 0, mz: 0, attack: false, dodge: false, tech: null, fin: null, aim: null };
export type PAct = 'idle' | 'run' | 'basic' | 'tech' | 'fin' | 'dodge' | 'hurt' | 'level' | 'dead';
export interface Player {
  x: number; z: number; px: number; pz: number; face: number; hp: number; act: PAct; t: number; dur: number; combo: number; since: number; fired: boolean; pips: number;
  cdTech: number; cdDodge: number; charges: number; inv: number; grace: number; block: { t: number; dur: number; perfect: number } | null; shield: { hp: number; t: number } | null;
  haste: number; armourT: number; wake: boolean; prime: boolean; hits: number; shots: number; finUsed: boolean; breakfast: boolean; firstHit: boolean; dx: number; dz: number; spd: number; flash: number; steps: number;
}
export interface Foe {
  id: number; uid: string; k: string; def: FoeDef; art: string; rank: Rank; x: number; z: number; px: number; pz: number; face: number; hp: number; maxHp: number; r: number; st: string; t: number; cds: Record<string, number>;
  stagger: number; root: number; slow: { p: number; t: number }; bleed: { n: number; t: number; tick: number }; mark: { t: number; bite: number }; expose: number; flash: number; name: string; wave: number; vx: number; vz: number; ai: Script | null; /** its share of the group's turn to strike, while it has one */ token: number; hidden: boolean; seal: number; data: Record<string, any>; dead: boolean; deadT: number; awake: boolean; moving: boolean; /** which area it belongs to, and that area's own ground */ area: number; home: RoomDef; /** one of a wandering pack: the way on doesn't wait for it */ free: boolean; /** everyone in a pack wakes together */ pack: number; /** it leads the pack, and how it is different */ lead: string;
}
/** What makes a pack's leader worth finding first. */
export const LEADS: Record<string, { name: string; hp: number; speed: number; haste: number }> = { restless: { name: 'Restless', hp: 2, speed: 1.3, haste: 1.55 }, stubborn: { name: 'Stubborn', hp: 2.8, speed: 1, haste: 1 }, ringing: { name: 'Ringing', hp: 2.3, speed: 1, haste: 1 }, clinging: { name: 'Clinging', hp: 2.3, speed: 1.1, haste: 1.1 } };
const LOOSE: FoeDef = { name: '', act: 0, rank: 'object', art: [], hp: 1, speed: 0, r: 0.4, aggro: 0, breaks: true, attacks: [] };
export interface Hazard { id: number; shape: Shape; kind: 'melee' | 'rush' | 'pulse' | 'slam' | 'drop' | 'zone'; warn: number; t: number; active: number; dmg: number; foe: Foe | null; bound: boolean; hit: boolean; sweep: number; pos: number; speed: number; max: number; life: number; tick: number; harmless: boolean; dead: boolean; root?: number; cycle?: number; leaves?: AtkDef['leaves']; look?: string }
export interface Shot { id: number; k: 'arrow' | 'spark' | 'fork' | 'return'; x: number; z: number; px: number; pz: number; a: number; speed: number; left: number; pct: number; pierce: number; hit: Set<number>; pip: boolean; sx: number; sz: number; target: Foe | null; bounce: number; trap: boolean; fork: boolean; dead: boolean; mark: boolean; /** let go by a finisher */ fin: boolean }
export interface Zone { id: number; k: 'pool' | 'snare' | 'thorns'; x: number; z: number; r: number; t: number; life: number; tick: number; group: number; arm: number; dead: boolean }
/** Something thrown down in the open. A warm roll waits to be walked over. Crowns, brass and finds fly to her, and a find stays put while the bag has no room for it. */
export interface Drop { id: number; k: string; /** which find or keepsake */ of: string; n: number; x: number; z: number; y: number; px: number; pz: number; py: number; /** from, to */ path: [number, number, number, number]; t: number; area: number; home: boolean; v: number; stay: boolean; dead: boolean }
export interface Ev { k: string; x?: number; z?: number; [k: string]: any }
export interface StationState { def: Station; prog: number; done: boolean; on: boolean; hidden: boolean; area: number }
/** One area of the map in play. `near` once she has reached it, `met` once she has stood in it, `faced` once she has stepped into its arena. */
export interface Area { i: number; id: string; def: RoomDef; wave: number; cleared: boolean; near: boolean; met: boolean; faced: boolean }
export interface Gate { def: GateDef; open: boolean; /** when it last moved */ t: number }
/** A chief's place on the map: a ring of ground it never leaves. */
export interface Site { id: string; x: number; z: number; r: number; area: string }

/** The view squashes ground up and down the screen, so one speed in every direction looked half as fast that way and felt heavy. `move.even` gives part of it
 *  back: 0 is the same speed over the ground, 1 the same speed on the screen. `my` is the view's angle where she is: pixels up the screen per metre of ground. */
export const evenPace = (a: number, my = LEVEL) => (Math.SQRT2 * MX / Math.hypot((Math.cos(a) - Math.sin(a)) * MX, (Math.cos(a) + Math.sin(a)) * my)) ** (1 - (1 - T.move.even) * Math.log(LEVEL / MX) / Math.log(my / MX)); // running up the screen looks just as fast next to running across it whatever the angle

/** Too large to be thrown about. */
const stout = (f: Foe) => f.rank === 'boss' || f.rank === 'chief' || f.rank === 'object';
/** A shut gate is a row of posts across the passage. Shots fly over it. */
export const bars = (g: GateDef): Solid[] => { const [x0, z0, x1, z1] = g.l, n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.45)); return Array.from({ length: n + 1 }, (_, i) => ({ x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n, r: 0.42, id: g.id, tall: false })); };

export class World {
  level: Level; def: RoomDef; stats: HeroStats; hd: HeroDef; p: Player; foes: Foe[] = []; hazards: Hazard[] = []; shots: Shot[] = []; zones: Zone[] = []; drops: Drop[] = []; timers: { t: number; f: () => void }[] = []; events: Ev[] = [];
  t = 0; tick = 0; rng: Rng; ids = 1; assist = true; tokens = 0; maxTokens = 3; /** how many are after her, and how many there can be before the others hold back */ crowd = 0; most = 10; stations: StationState[]; carry: number | null = null; last: { tech: string; acts: string[] } = { tech: '', acts: [] }; pip = { x: 0, z: 0, px: 0, pz: 0, face: 0, v: 0, busy: 0, rest: 0, target: null as Foe | null, next: [] as Foe[], pct: 0, moving: false }; hold = 0; hard: boolean; freeze = false; claimed: Set<string>; /** the bag has no room, so finds stay where they fell */ full = false; /** a share of her health that blows can't take, while she is still learning */ mercy = 0; /** how many she has put to rest here */ rested = 0; /** the chief she is fighting, if she is */ duel: Foe | null = null; sites: Site[] = []; /** looks whose drawings are still on their way: whoever has one of them doesn't stir until she could see it */ unseen = new Set<string>(); private closing = false; private surges: { x: number; z: number; t: number; r: number; hit: Set<number> }[] = []; groupN = 1; tilt: number; areas: Area[]; gates: Gate[]; /** the area she is in, or last stood in */ here = 0;
  constructor(def: RoomDef, stats: HeroStats, o: { seed?: number; hp?: number; at?: [number, number]; cleared?: boolean; hard?: boolean; assist?: boolean; /** on a joined map: where she starts, and which areas are already clear */ area?: string; done?: string[]; /** the chiefs that stand on this map today */ sites?: Site[] } = {}) {
    this.def = def; this.maxTokens = T.attackers[def.act - 1] ?? 3; this.most = T.crowd[def.act - 1] ?? 10; this.tilt = tiltOf(def.biome); this.level = new Level(def); this.stats = stats; this.hd = HERO[stats.hero]; this.rng = new Rng(o.seed ?? 1); this.areas = (def.areas ?? [def]).map((d, i) => ({ i, id: d.id, def: d, wave: 0, cleared: !!o.cleared || !!d.safe || !!o.done?.includes(d.id), near: false, met: false, faced: false })); this.here = Math.max(0, this.areas.findIndex(a => a.id === o.area)); const first = this.area; first.near = first.met = first.faced = true; this.gates = (def.gates ?? []).map(g => ({ def: g, open: g.kind === 'ring' || (g.kind === 'way' && this.areas[g.area].cleared), t: -9 })); this.level.add(...this.gates.filter(g => !g.open).flatMap(g => bars(g.def))); this.hard = !!o.hard; this.assist = o.assist ?? true; this.claimed = new Set(); const [x, z] = o.at ?? first.def.start;
    this.p = { x, z, px: x, pz: z, face: -Math.PI / 4, hp: clamp(o.hp ?? stats.maxHp, 1, stats.maxHp), act: 'idle', t: 0, dur: 0, combo: 2, since: 9, fired: false, pips: stats.worn.has('warmhands') ? 1 : 0, cdTech: 0, cdDodge: 0, charges: 0, inv: 0, grace: 0, block: null, shield: null, haste: 0, armourT: 0, wake: false, prime: false, hits: 0, shots: 0, finUsed: false, breakfast: false, firstHit: false, dx: 0, dz: 0, spd: 0, flash: 0, steps: 0 };
    this.p.charges = this.slips(); this.pip.x = this.pip.px = x - 0.8; this.pip.z = this.pip.pz = z + 0.6;
    this.stations = this.areas.flatMap(a => (a.def.stations ?? []).map(s => ({ def: s, prog: 0, done: a.cleared, on: false, hidden: false, area: a.i })));
    this.sites = o.sites ?? []; for (const s of this.sites) this.seat(s); this.loaf(first); let loose = 0; for (const a of this.areas) { for (const [i, [k, bx, bz]] of (a.def.breaks ?? []).entries()) { const f = this.spawn('', bx, bz, `br:${a.id}:${i}`, '', 0, a, { ...LOOSE, r: BREAKS[k]?.r ?? 0.4, of: BREAKS[k]?.of ?? 'wood' }); f.k = f.art = k; f.data.n = loose + i; f.st = 'object'; } loose += a.def.breaks?.length ?? 0; /* nothing guards the way through a place to rest, but something may be wandering about beyond it */ if (!a.cleared || (a.def.safe && !a.def.town && !o.cleared)) this.spawnWave(0, a); if (this.hard) for (const [i, [hx, hz, r]] of (a.def.hard ?? []).entries()) this.hazards.push(this.mkHazard({ shape: { k: 'circle', x: hx, z: hz, r }, kind: 'zone', warn: 1.2 + i * 0.7, life: 1e9, dmg: 14 * def.act, cycle: 3.4, look: 'vent' })); }
  }
  /** Sets a chief down in its place. */
  seat(s: Site): Foe { if (!this.sites.includes(s)) this.sites.push(s); const a = this.areas.find(q => q.id === s.area) ?? this.areas[0], f = this.spawn(s.id, s.x, s.z, `site:${s.id}`, '', 0, a); f.free = true; f.data.ring = [s.x, s.z, s.r]; f.data.seat = [s.x, s.z, s.r]; f.st = 'idle'; f.face = Math.PI / 4; return f; }
  /** The ring somebody is being fought in just now: nobody else has any business there. */
  get fight(): number[] | null { if (this.duel) return this.duel.data.ring as number[]; const a = this.area; return a.def.arena && a.faced && !a.cleared ? a.def.arena : null; }
  /** Ground that belongs to a chief, with a little room round it. */
  kept(x: number, z: number, more = 3) { return this.sites.some(s => Math.hypot(s.x - x, s.z - z) < s.r + more); }
  get area() { return this.areas[this.here]; } get cleared() { return this.area.cleared; } set cleared(v: boolean) { this.area.cleared = v; } get wave() { return this.area.wave; } set wave(v: number) { this.area.wave = v; }
  /** The ring she is fighting in, if the area she is in has one. */ get arena() { return this.area.def.arena; }
  /** A slice of Mara's loaf on the way into somewhere new. */
  private loaf(a: Area) { const s = this.stats, p = this.p; if (!s.loaf || a.def.safe || a.def.town || p.hp >= s.maxHp) return; const h = Math.round(s.maxHp * 0.1); p.hp = Math.min(s.maxHp, p.hp + h); this.ev({ k: 'heal', x: p.x, z: p.z, v: h, why: 'loaf' }); }
  ev(e: Ev) { this.events.push(e); } drain() { const e = this.events; this.events = []; return e; }
  after(t: number, f: () => void) { this.timers.push({ t, f }); }
  has(id: string) { return this.stats.talents.has(id); }
  slips() { return this.stats.worn.has('twotides') ? 2 : 1; }
  get alive() { return this.foes.filter(f => !f.dead && f.rank !== 'object'); }
  power(pct: number) { return this.stats.power * this.stats.mult * pct; }

  // ---------------------------------------------------------------- spawning
  spawnWave(n: number, a = this.area) { a.wave = n; (a.def.spawns ?? []).forEach((s, i) => { /* nobody wanders about in a chief's place */ if ((s.w ?? 0) === n && !(s.free && this.kept(...s.at))) this.enlist(this.spawn(s.k, s.at[0], s.at[1], `${a.id}:${i}`, s.name, n, a), s); }); if (n > 0) this.ev({ k: 'wave', n }); }
  private enlist(f: Foe, s: Spawn) { f.free = !!s.free; f.pack = s.pack ?? 0; const L = LEADS[f.lead = s.lead ?? '']; if (L) { f.hp = f.maxHp = Math.round(f.maxHp * L.hp); f.r *= 1.12; } }
  /** Rouses everyone who came with it. Whatever is pretending to be a statue keeps pretending. */
  rouse(f: Foe) { f.awake = true; if (f.pack) for (const g of this.foes) if (g.pack === f.pack && g.area === f.area && !g.dead && !g.def.asleep) g.awake = true; }
  /** The one in charge of a pack, while it stands. */
  leader(f: Foe): Foe | undefined { return f.pack ? this.foes.find(g => g.pack === f.pack && g.area === f.area && g.lead && !g.dead) : undefined; }
  waves(a = this.area) { return Math.max(-1, ...(a.def.spawns ?? []).map(s => s.w ?? 0)); }
  spawn(k: string, x: number, z: number, uid = `x${this.ids}`, name = '', wave = 0, a = this.area, def = ENEMIES[k]): Foe {
    const f: Foe = { id: this.ids++, uid, k, def, /* some kinds have more than one look, and a neighbourhood can keep to one of them */ art: def.art.length ? ((n: number) => a.def.looks?.[k] ?? def.art[n])(this.rng.int(def.art.length)) : '', rank: def.rank, x, z, px: x, pz: z, face: Math.atan2(this.p.z - z, this.p.x - x), hp: def.hp, maxHp: def.hp, r: def.r, st: 'spawn', t: 0, cds: {}, stagger: 0, root: 0, slow: { p: 0, t: 0 }, bleed: { n: 0, t: 0, tick: 0 }, mark: { t: 0, bite: 0 }, expose: 0, flash: 0, name, wave, vx: 0, vz: 0, ai: null, token: 0, hidden: false, seal: 0, data: {}, dead: false, deadT: 0, awake: false, moving: false, area: a.i, home: a.def, free: false, pack: 0, lead: '' };
    f.ai = AI(this, f); this.foes.push(f); return f;
  }
  mkHazard(h: Partial<Hazard> & { shape: Shape }): Hazard { return { id: this.ids++, kind: 'melee', warn: 0.7, t: 0, active: 0.1, dmg: 10, foe: null, bound: false, hit: false, sweep: 0, pos: 0, speed: 0, max: 0, life: 0, tick: 0, harmless: false, dead: false, ...h }; }
  threat(h: Partial<Hazard> & { shape: Shape }) { const z = this.mkHazard(h); this.hazards.push(z); this.ev({ k: 'telegraph', x: z.shape.x, z: z.shape.z, kind: z.kind, warn: z.warn }); return z; }

  /** Throws something down near a spot, onto floor she can reach. */
  drop(k: string, x: number, z: number, from?: Foe, n = 1, of = ''): Drop { const r = from?.r ?? 0.2, boss = from?.rank === 'boss' || from?.rank === 'chief'; let tx = x, tz = z; for (let i = 0; i < 10; i++) { const a = this.rng.next() * TAU, d = r + (boss ? this.rng.range(2, 3.2) : this.rng.range(0.45, 1.25)), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (this.level.dist(X, Z) > 0.4) { tx = X; tz = Z; break; } } /* something that fell out over the water drifts in to the nearest ground on her side */ if (this.level.dist(tx, tz) <= 0.4) { const h = this.p, D = Math.hypot(h.x - x, h.z - z) || 1; for (let s = 0.3; s < D; s += 0.3) { const X = x + (h.x - x) / D * s, Z = z + (h.z - z) / D * s; if (this.level.dist(X, Z) > 0.4) { tx = X; tz = Z; break; } } if (this.level.dist(tx, tz) <= 0.4) { tx = h.x; tz = h.z; } } const q: Drop = { id: this.ids++, k, of, n, x, z, y: 0.9, px: x, pz: z, py: 0.9, path: [x, z, tx, tz], t: -this.rng.next() * 0.1, area: from?.area ?? this.here, home: false, v: 0, stay: false, dead: false }; this.drops.push(q); this.ev({ k: 'drop', x, z, what: k, of, n }); return q; }
  /** How much of something is still on its way to her. */
  coming(k: string) { return this.drops.reduce((n, q) => n + (q.k === k && !q.dead ? q.n : 0), 0); }

  // ---------------------------------------------------------------- targeting
  /** A chief that waits in its place. Nobody's aim goes to it by itself until she stands at its ring. */
  private resting(f: Foe) { if (f.rank !== 'chief' || this.duel === f) return false; const [x, z, r] = f.data.ring as number[]; return Math.hypot(this.p.x - x, this.p.z - z) > r + 1.2; }
  /** Nearest visible threat in a forward cone. With aim assist the cone widens and close foes always count. */
  pick(range: number, half: number, a = this.p.face): Foe | null {
    let best: Foe | null = null, bd = 1e9; const h = (this.assist ? Math.max(half, 100) : half) * RAD;
    for (const f of this.foes) { if (f.dead || f.hidden || f.st === 'spawn' || this.resting(f)) continue; const dx = f.x - this.p.x, dz = f.z - this.p.z, d = Math.hypot(dx, dz) - f.r; if (d > range || (f.def.breaks && d > 4.5)) continue; const near = this.assist && d < 1.6 && !f.def.breaks; if (!near && Math.abs(wrap(Math.atan2(dz, dx) - a)) > h) continue; if (range > 3 && !f.def.fly && this.level.shot(this.p.x, this.p.z, Math.atan2(dz, dx), Math.max(0, d - 0.1)).d < d - 0.4) continue; const s = d + (f.def.breaks ? 20 : f.rank === 'object' ? 0.5 : 0) + (f.seal ? 5 : 0); if (s < bd) { bd = s; best = f; } }
    return best;
  }
  /** The way she has been told to shoot, or nothing when she's to find somebody for herself. */
  private told(i: Intent): number | null { return i.to && this.hd.basic.aim ? Math.atan2(i.to.z, i.to.x) : null; }
  /** Whoever stands close to the line she's told to shoot along. A thumb on glass is only so exact, so with aim assist on the shot leans to them. */
  private along(a: number, range: number): Foe | null {
    if (!this.assist) return null; let best: Foe | null = null, bs = 1e9; const lean = T.lean * RAD;
    for (const f of this.foes) { if (f.dead || f.hidden || f.st === 'spawn' || f.def.breaks || this.resting(f)) continue; const dx = f.x - this.p.x, dz = f.z - this.p.z, d = Math.hypot(dx, dz); if (d - f.r > range) continue; const to = Math.atan2(dz, dx), off = Math.max(0, Math.abs(wrap(to - a)) - Math.atan2(f.r, d)); if (off > lean || (!f.def.fly && this.level.shot(this.p.x, this.p.z, to, Math.max(0, d - f.r - 0.1)).d < d - f.r - 0.4)) continue; const s = off / lean + d / range * 0.4; if (s < bs) { bs = s; best = f; } }
    return best;
  }
  /** Somebody to shoot at without being told: ahead of her if there's anybody, and otherwise behind her, so that she can back away from a fight and still shoot into it. Nobody turns round for a barrel. */
  private find(range: number): Foe | null { const b = this.hd.basic, f = this.pick(range, b.half!); if (f || !b.aim || !this.assist) return f; const g = this.pick(range, 180); return g && !g.def.breaks ? g : null; }
  /** Turns her to whoever the next shot is for, or the way she's told. */
  private sight(i: Intent, range: number) { const p = this.p, a = this.told(i), f = a === null ? this.find(range) : this.along(a, range); if (f) p.face = Math.atan2(f.z - p.z, f.x - p.x); else if (a !== null) p.face = a; }
  private point(c: Cast, reach: number): [number, number] { const p = this.p; if (c.aim) { const l = Math.hypot(c.aim.x, c.aim.z), k = l > reach ? reach / l : 1; return [p.x + c.aim.x * k, p.z + c.aim.z * k]; } const f = this.pick(reach, 110) ?? this.nearest(reach); return f ? [f.x, f.z] : [p.x + Math.cos(p.face) * reach * 0.55, p.z + Math.sin(p.face) * reach * 0.55]; }
  nearest(range: number, x = this.p.x, z = this.p.z, skip?: Set<number>): Foe | null { let b: Foe | null = null, d = range; for (const f of this.foes) { if (f.dead || f.hidden || f.def.breaks || f.st === 'spawn' || skip?.has(f.id) || this.resting(f)) continue; const q = Math.hypot(f.x - x, f.z - z) - f.r + (f.seal ? 3 : 0); if (q < d) { d = q; b = f; } } return b; }
  within(x: number, z: number, r: number) { return this.foes.filter(f => !f.dead && !f.hidden && f.st !== 'spawn' && Math.hypot(f.x - x, f.z - z) <= r + f.r); }

  // ---------------------------------------------------------------- damage to foes
  hit(f: Foe, pct: number, o: { basic?: boolean; x?: number; z?: number; knock?: number; dot?: boolean; k?: string; heavy?: boolean } = {}): number {
    if (f.dead) return 0; if (f.def.breaks) { this.kill(f); return 0; } const sx = o.x ?? this.p.x, sz = o.z ?? this.p.z; let m = 1, tag = '';
    if (this.has('kit12') && (o.k === 'arrow') && Math.hypot(f.x - this.p.x, f.z - this.p.z) > 5) { m *= 1.25; tag = 'far'; }
    if (f.def.guard && !o.dot && f.stagger <= 0 && f.st !== 'recover') { const a = Math.atan2(sz - f.z, sx - f.x); if (Math.abs(wrap(a - f.face)) < 65 * RAD) { m *= 1 - f.def.guard; tag = 'guard'; } }
    if (f.def.back && !o.dot && Math.abs(wrap(Math.atan2(sz - f.z, sx - f.x) - f.face)) > 115 * RAD) { m *= f.def.back; tag = 'open'; } if (f.expose > 0 && f.def.exposed) { m *= f.def.exposed; tag = 'open'; } else if (f.seal > 0 && f.def.sealed) { m *= f.def.sealed; tag = 'seal'; } if (f.data.calm) { m *= 0.2; tag = 'seal'; } if (this.stats.worn.has('coldiron') && (f.lead || f.rank !== 'regular')) m *= 1.15; if (f.pack && !f.lead && this.leader(f)?.lead === 'stubborn') { m *= 0.65; tag ||= 'guard'; }
    const d = round(this.power(pct) * m); f.hp = Math.max(f.data.floor ?? -1, f.hp - d); f.flash = 0.1; this.rouse(f); if (this.crowd < this.most) for (const g of this.foes) if (!g.awake && g.area === f.area && !g.def.breaks && Math.hypot(g.x - f.x, g.z - f.z) < 6) g.awake = true;
    if (!o.dot && !stout(f)) { const a = Math.atan2(f.z - sz, f.x - sx), k = (o.knock ?? 1.6) * (f.rank === 'elite' ? 0.35 : 1); f.vx += Math.cos(a) * k; f.vz += Math.sin(a) * k; }
    this.ev({ k: 'hit', x: f.x, z: f.z, v: d, tag, dot: !!o.dot, heavy: !!o.heavy, foe: f.id, a: Math.atan2(f.z - sz, f.x - sx), big: pct >= 1.4 }); if (f.hp <= 0) this.kill(f); return d;
  }
  claim(f: Foe, n: number) { f.token = n; this.tokens += n; } release(f: Foe) { this.tokens -= f.token; f.token = 0; }
  /** What the keepsakes she carries do when something is put to rest. */
  private rest(f: Foe) {
    if (f.rank === 'object') return; const W = this.stats.worn, p = this.p; this.rested++; if (W.has('tallystick') && this.rested % 10 === 0) { this.addPip(2); this.ev({ k: 'tally', x: p.x, z: p.z }); } if (W.has('runningstitch')) p.haste = Math.max(p.haste, 3);
    if (W.has('bellwire') && this.closing) this.after(0.14, () => { this.ev({ k: 'shock', x: f.x, z: f.z, r: 2, look: 'wire' }); for (const g of this.within(f.x, f.z, 2)) this.hit(g, 0.6, { x: f.x, z: f.z, knock: 2 }); });
  }
  /** A new level. Light gathers round her for a moment, then goes out as a wave that hurts everything near and throws it back. Nothing can touch her while it does. */
  surge() {
    const p = this.p, S = T.surge; if (p.act === 'dead') return; p.act = 'level'; p.t = 0; p.dur = S.gather + 0.42; p.fired = true; p.block = null; p.inv = Math.max(p.inv, p.dur + 0.2); p.grace = Math.max(p.grace, p.dur + 0.5); this.hold = 0; this.ev({ k: 'surge', x: p.x, z: p.z, r: S.r, gather: S.gather, time: S.time }); this.heal(S.heal, 'level');
    this.after(S.gather, () => { this.surges.push({ x: p.x, z: p.z, t: 0, r: 0, hit: new Set() }); this.ev({ k: 'surged', x: p.x, z: p.z, r: S.r, time: S.time }); });
  }
  private stepSurges() {
    const S = T.surge; for (const w of this.surges) { w.t += DT; const u = clamp(w.t / S.time); w.r = S.r * (1 - (1 - u) * (1 - u)); for (const f of this.foes) { if (f.dead || f.hidden || f.st === 'spawn' || w.hit.has(f.id) || Math.hypot(f.x - w.x, f.z - w.z) - f.r > w.r) continue; w.hit.add(f.id); this.hit(f, S.pct, { x: w.x, z: w.z, knock: S.knock * (1.1 - u * 0.5), heavy: true }); if (!f.dead) this.stagger(f, S.stagger, true); } }
    this.surges = this.surges.filter(w => w.t < S.time);
  }
  kill(f: Foe) { if (f.dead) return; f.dead = true; this.rest(f); f.hp = 0; f.deadT = 0; f.st = 'dead'; f.data.up = 0; this.release(f); const last = f.def; if (last.boom) this.threat({ shape: { k: 'circle', x: f.x, z: f.z, r: last.boom.r }, kind: 'slam', warn: last.boom.warn, dmg: last.boom.dmg, active: 0.1, look: 'boom' });
    if (last.split) for (let i = 0; i < last.split.n; i++) { const a = this.p.face + (i ? 1 : -1) * 1.5, [x, z] = this.level.resolve(f.x + Math.cos(a) * 0.5, f.z + Math.sin(a) * 0.5, 0.3, f.x, f.z), g = this.spawn(last.split.k, x, z, `${f.uid}.${i}`, f.name, f.wave, this.areas[f.area]); g.awake = true; g.vx = Math.cos(a) * 4; g.vz = Math.sin(a) * 4; }
    if (this.duel === f) this.duel = null; for (const h of this.hazards) if (h.foe === f && (h.bound || f.rank === 'boss')) h.dead = true; if (last.breaks) this.level.remove(`br${f.data.n}`); this.ev({ k: f.rank === 'object' ? 'break' : 'kill', x: f.x, z: f.z, uid: f.uid, rank: f.rank, foe: f.id, what: f.k, of: last.of, lead: f.lead }); if (f.rank === 'boss') { this.hazards.forEach(h => (h.dead = h.look !== 'vent' || h.dead)); for (const g of this.foes) if (g !== f && !g.dead && g.area === f.area) { g.dead = true; g.st = 'dead'; } } }
  stagger(f: Foe, t: number, quiet = false) { if (f.rank !== 'regular') return; f.stagger = Math.max(f.stagger, t); f.st = 'stagger'; f.data.up = 0; this.release(f); for (const h of this.hazards) if (h.foe === f && h.bound) h.dead = true; f.ai = AI(this, f, true); this.ev({ k: 'stagger', x: f.x, z: f.z, foe: f.id, quiet: quiet || !!f.def.swarm }); }
  rootFoe(f: Foe, t: number) { if (stout(f)) { f.slow = { p: Math.max(f.slow.p, 0.2), t: Math.max(f.slow.t, t) }; this.ev({ k: 'resist', x: f.x, z: f.z, foe: f.id }); } else { f.root = Math.max(f.root, t); this.ev({ k: 'root', x: f.x, z: f.z, foe: f.id, t }); } }
  slowFoe(f: Foe, p: number, t: number) { if (f.rank === 'object') return; f.slow = { p: Math.max(f.slow.t > 0 ? f.slow.p : 0, p), t: Math.max(f.slow.t, t) }; }
  bleed(f: Foe, n: number) { if (f.rank === 'object') return; if (f.bleed.n === 0) f.bleed.tick = 1; f.bleed.n = Math.min(5, f.bleed.n + n); f.bleed.t = 4 + (this.has('ren21') ? 2 : 0); }
  addPip(n = 1) { const p = this.p, b = p.pips; p.pips = Math.min(T.pips.max, p.pips + n); if (p.pips !== b) this.ev({ k: 'pip', n: p.pips }); }
  heal(frac: number, why: string) { const p = this.p, v = Math.round(this.stats.maxHp * frac), b = p.hp; if (p.act === 'dead') return; p.hp = Math.min(this.stats.maxHp, p.hp + v); if (p.hp > b) this.ev({ k: 'heal', x: p.x, z: p.z, v: p.hp - b, why }); }
  /** Applies new gear or level without healing. */
  refresh(s: HeroStats, gained = 0) { this.stats = s; this.p.hp = clamp(this.p.hp + gained, this.p.act === 'dead' ? 0 : 1, s.maxHp); }

  // ---------------------------------------------------------------- damage to the hero
  hurt(dmg: number, x: number, z: number, o: { dot?: boolean; root?: number; foe?: Foe | null } = {}): 'hit' | 'evade' | 'block' | 'none' {
    if (o.foe?.lead === 'clinging' && !o.dot) o = { ...o, root: Math.max(o.root ?? 0, 0.7) };
    const p = this.p; if (p.act === 'dead') return 'none';
    if (!o.dot && p.inv > 0) { this.ev({ k: 'evade', x: p.x, z: p.z }); if (this.has('ren33') && p.act === 'dodge') { p.prime = true; this.ev({ k: 'prime', x: p.x, z: p.z }); } return 'evade'; }
    if (!o.dot && p.grace > 0) return 'none';
    if (!o.dot && p.block) { const ok = p.block.t <= p.block.perfect; this.ev({ k: ok ? 'perfect' : 'block', x: p.x, z: p.z }); p.face = Math.atan2(z - p.z, x - p.x); p.grace = 0.35; if (ok) { p.block.perfect = -1; this.counter(); if (this.has('ada13')) this.after(0.5, () => this.counter()); if (this.stats.worn.has('loudhailer')) this.addPip(2); } return 'block'; }
    const ar = this.stats.armour + (p.armourT > 0 ? 20 : 0); let d = dmg * T.armourK / (T.armourK + ar); if (!p.firstHit && !o.dot) { p.firstHit = true; if (this.stats.worn.has('seconddoor')) d *= 0.5; } if (this.stats.worn.has('nightlight') && p.hp < this.stats.maxHp * 0.4) d *= 0.8; d = round(d);
    if (p.shield) { const s = Math.min(p.shield.hp, d); p.shield.hp -= s; d -= s; if (p.shield.hp <= 0) { p.shield = null; this.ev({ k: 'shieldbreak', x: p.x, z: p.z }); } if (d <= 0) { this.ev({ k: 'absorb', x: p.x, z: p.z }); p.grace = o.dot ? p.grace : 0.35; return 'hit'; } }
    p.hp = this.mercy ? Math.max(Math.ceil(this.stats.maxHp * this.mercy), p.hp - d) : p.hp - d; p.flash = 0.12; if (!o.dot) p.grace = 0.45; this.ev({ k: 'hurt', x: p.x, z: p.z, v: d, dot: !!o.dot }); if (!o.dot && (p.act === 'idle' || p.act === 'run')) { p.act = 'hurt'; p.t = 0; p.dur = 0.2; }
    if (p.hp <= 0) { p.hp = 0; p.act = 'dead'; p.t = 0; p.block = null; this.ev({ k: 'death', x: p.x, z: p.z }); return 'hit'; }
    if (p.hp < this.stats.maxHp * 0.3 && this.stats.memory === 'breakfast' && !p.breakfast) { p.breakfast = true; this.heal(0.2, 'breakfast'); } if (o.root) this.hold = Math.max(this.hold, o.root); return 'hit';
  }
  private counter() { const p = this.p, R = 3; this.ev({ k: 'shock', x: p.x, z: p.z, r: R, look: 'counter' }); for (const f of this.within(p.x, p.z, R)) this.hit(f, 1.5, { knock: 4, heavy: true }); }

  // ---------------------------------------------------------------- hero actions
  private startBasic(i: Intent) { const p = this.p; this.sight(i, this.hd.basic.range! + 0.6); p.combo = p.since < 1.15 ? (p.combo + 1) % 3 : 0; p.since = 0; p.act = 'basic'; p.t = 0; p.dur = T.basicInterval; p.fired = false; this.note('basic'); this.ev({ k: 'swing', x: p.x, z: p.z, a: p.face, n: p.combo, wide: this.stats.hero === 'ren' && p.wake && this.has('ren32') }); }
  private note(a: string) { this.last.acts.push(a); if (this.last.acts.length > 3) this.last.acts.shift(); if (a === 'tech') this.last.tech = this.stats.hero; }
  private arcFoes(r: number, half: number) { const s: Shape = { k: 'arc', x: this.p.x, z: this.p.z, a: this.p.face, r, half: half * RAD }; return this.foes.filter(f => !f.dead && !f.hidden && f.st !== 'spawn' && inShape(s, f.x, f.z, f.r)); }
  private fireBasic(i: Intent) {
    const p = this.p, h = this.stats.hero, b = this.hd.basic, third = p.combo === 2, told = this.told(i) !== null, mark = () => (!this.assist ? null : told ? this.along(p.face, b.range!) : this.pick(b.range!, b.half!)); /* the thumb may have moved since the bow came up */ if (told) this.sight(i, b.range! + 0.6);
    if (h === 'ada') { const pct = third && this.has('ada21') ? 1.4 : 1, hs = this.arcFoes(b.range!, b.half!); for (const f of hs) { this.hit(f, pct, { basic: true, knock: third ? 3.4 : 1.8, heavy: third }); if (third && this.has('ada22')) this.stagger(f, 1); } if (hs.some(f => !f.def.breaks)) this.addPip(); if (third && this.has('ada23')) { const s: Shape = { k: 'lane', x: p.x, z: p.z, a: p.face, len: 5, w: 1.8 }; this.ev({ k: 'wavefront', x: p.x, z: p.z, a: p.face, len: 5 }); for (const f of this.foes) if (!f.dead && !f.hidden && inShape(s, f.x, f.z, f.r)) this.hit(f, 0.6, { knock: 1 }); } }
    else if (h === 'ren') { const wide = p.wake && this.has('ren32'), hs = this.arcFoes(b.range! * (wide ? 1.3 : 1), wide ? 150 : b.half!); p.wake = false; for (const f of hs) { this.hit(f, 1, { basic: true, knock: 1.2 }); this.bleed(f, 1); } if (hs.some(f => !f.def.breaks)) this.addPip(); if (p.prime) { p.prime = false; const h2 = this.arcFoes(b.range! * 1.15, 90); this.ev({ k: 'primecut', x: p.x, z: p.z, a: p.face }); for (const f of h2) this.hit(f, 1.2, { knock: 1.4, heavy: true }); } }
    else if (h === 'kit') this.shoot('arrow', p.face, 1, { pip: true, pierce: this.has('kit11') ? 1 : 0, mark: true, target: mark() });
    else { p.shots++; this.shoot('spark', p.face, p.shield && this.has('sera32') ? 1.25 : 1, { pip: true, fork: this.has('sera21') && p.shots % 3 === 0, target: mark() }); if (this.stats.worn.has('smallvoices') && p.shots % 4 === 0) this.addPip(); }
  }
  shoot(k: Shot['k'], a: number, pct: number, o: Partial<Shot> = {}) { const p = this.p, x = o.sx ?? p.x + Math.cos(a) * 0.45, z = o.sz ?? p.z + Math.sin(a) * 0.45; this.shots.push({ id: this.ids++, k, x, z, px: x, pz: z, a, speed: k === 'arrow' ? 17 : k === 'return' ? 15 : 12, left: k === 'arrow' ? this.hd.basic.range! + 1.5 : k === 'return' ? 7 : 9, pct, pierce: 0, hit: new Set(), pip: false, sx: x, sz: z, target: null, bounce: 0, trap: false, fork: false, dead: false, mark: false, fin: this.closing, ...o }); this.ev({ k: 'shoot', x, z, a, what: k }); }
  castTech(c: Cast): boolean {
    const p = this.p, h = this.stats.hero, d = this.hd.tech; if (p.act === 'dead' || (h === 'ren' ? p.charges <= 0 : p.cdTech > 0) || p.act === 'dodge') return false;
    p.fired = true; this.note('tech'); p.act = 'tech'; p.t = 0;
    if (h === 'ada') { p.dur = 0.6 + (this.has('ada11') ? 0.3 : 0); p.block = { t: 0, dur: p.dur, perfect: this.has('ada12') ? 0.4 : 0.25 }; p.cdTech = d.cooldown!; const f = this.nearest(4); if (f) p.face = Math.atan2(f.z - p.z, f.x - p.x); }
    else if (h === 'kit') { const [x, z] = this.point(c, d.reach!); p.face = Math.atan2(z - p.z, x - p.x); p.dur = 0.42; p.cdTech = d.cooldown!; this.ev({ k: 'lob', x: p.x, z: p.z, tx: x, tz: z, t: 0.24 }); this.after(0.24, () => this.snare(x, z)); }
    else if (h === 'sera') { const [x, z] = this.point(c, d.reach!); p.face = Math.atan2(z - p.z, x - p.x); p.dur = 0.45; p.cdTech = d.cooldown!; this.after(0.2, () => { const g = this.groupN++, life = 4 + (this.has('sera11') ? 2 : 0); this.zone('pool', x, z, d.radius!, life, g); if (this.has('sera13')) this.zone('pool', this.p.x, this.p.z, d.radius!, life, g); }); }
    else { let a = p.face, L = d.reach! * (this.has('ren11') ? 1.25 : 1); if (c.aim) a = Math.atan2(c.aim.z, c.aim.x); else { const f = this.pick(L + 0.6, 110); if (f) { a = Math.atan2(f.z - p.z, f.x - p.x); L = Math.min(L, Math.hypot(f.x - p.x, f.z - p.z) + f.r + 1.0); } } const n = Math.ceil(L / 0.25); let tx = p.x, tz = p.z; for (let i = 1; i <= n; i++) { const x = p.x + Math.cos(a) * L * i / n, z = p.z + Math.sin(a) * L * i / n; if (this.level.dist(x, z) >= 0.3) { tx = x; tz = z; } } const crossed = this.foes.filter(f => !f.dead && !f.hidden && inShape({ k: 'lane', x: p.x, z: p.z, a, len: L, w: 1.3 }, f.x, f.z, f.r)); p.dur = 0.24; p.inv = 0.24; p.face = a; p.dx = (tx - p.x) / 0.18; p.dz = (tz - p.z) / 0.18; if (p.charges === this.slips()) p.cdTech = d.cooldown!; p.charges--; this.ev({ k: 'slip', x: p.x, z: p.z, tx, tz }); this.after(0.18, () => { if (this.has('ren12')) for (const f of crossed) if (!f.dead) { this.bleed(f, 2); this.ev({ k: 'nick', x: f.x, z: f.z }); } const f = this.nearest(3.4); if (f) this.p.face = Math.atan2(f.z - this.p.z, f.x - this.p.x); }); }
    this.ev({ k: 'cast', skill: 'tech', x: p.x, z: p.z, a: p.face }); return true;
  }
  finCost() { return T.pips.finisher - (this.stats.memory === 'testlog' && !this.p.finUsed ? 1 : 0); }
  /** Runs the part of a finisher that lands, so anything it puts to rest is known to have fallen to it. */
  private close(f: () => void) { this.closing = true; f(); this.closing = false; }
  castFin(c: Cast): boolean {
    const p = this.p, h = this.stats.hero, d = this.hd.fin, cost = this.finCost(); if (p.act === 'dead' || p.act === 'dodge' || p.pips < cost) return false;
    p.pips -= cost; p.finUsed = true; p.fired = true; this.note('fin'); p.act = 'fin'; p.t = 0; p.block = null; this.ev({ k: 'pip', n: p.pips }); if (this.stats.worn.has('endpiece')) this.heal(0.04, 'endpiece');
    if (h === 'ada') { p.dur = 0.72; const R = 3.3 * (this.has('ada31') ? 1.3 : 1), peal = (pct: number) => this.close(() => { const q = this.p; this.ev({ k: 'shock', x: q.x, z: q.z, r: R, look: 'peal' }); for (const f of this.within(q.x, q.z, R)) { this.hit(f, pct, { knock: this.has('ada33') ? 0 : 3.6, heavy: true }); if (this.has('ada32')) this.slowFoe(f, 0.3, 3); } }); this.after(0.34, () => { peal(2.4); if (this.has('ada33')) { for (const f of this.within(this.p.x, this.p.z, R * 1.15)) if (!stout(f)) { const a = Math.atan2(this.p.z - f.z, this.p.x - f.x), k = Math.max(0, Math.hypot(f.x - this.p.x, f.z - this.p.z) - 1.1); f.vx = Math.cos(a) * k * 7; f.vz = Math.sin(a) * k * 7; } this.after(0.38, () => peal(1.2)); } if (this.stats.worn.has('bellfounder')) this.after(0.55, () => peal(1.2)); }); }
    else if (h === 'kit') { let a = p.face; if (c.aim) a = Math.atan2(c.aim.z, c.aim.x); else { const f = this.pick(d.reach!, 110); if (f) a = Math.atan2(f.z - p.z, f.x - p.x); } p.face = a; p.dur = 0.62; const vol = (k: number) => this.close(() => { for (let i = -2; i <= 2; i++) this.shoot('arrow', this.p.face + i * 6 * RAD, 0.55 * k, { pierce: this.has('kit11') ? 1 : 0, trap: k === 1 && i === 0 && this.has('kit33'), mark: false }); }); this.after(0.3, () => { vol(1); if (this.stats.worn.has('secondthought')) this.after(0.5, () => vol(0.5)); }); }
    else if (h === 'sera') { const [x, z] = this.point(c, d.reach!); p.face = Math.atan2(z - p.z, x - p.x); p.dur = 0.66; if (this.has('sera31')) { p.shield = { hp: Math.round(this.stats.maxHp * 0.08), t: 3 }; this.ev({ k: 'shield', x: p.x, z: p.z }); } this.after(0.32, () => this.close(() => { const R = d.radius!, pools = this.zones.filter(q => q.k === 'pool' && !q.dead); this.ev({ k: 'shock', x, z, r: R, look: 'flare' }); for (const f of this.within(x, z, R)) this.hit(f, 1.8 + (pools.some(q => Math.hypot(q.x - f.x, q.z - f.z) <= q.r + f.r) ? 0.9 : 0), { x, z, knock: 2.6, heavy: true }); if (this.has('sera23')) { const near = this.foes.filter(f => !f.dead && !f.hidden && f.st !== 'spawn' && Math.hypot(f.x - x, f.z - z) < 7).sort((q, r) => Math.hypot(q.x - x, q.z - z) - Math.hypot(r.x - x, r.z - z)); if (near.length) for (let i = 0; i < 3; i++) { const f = near[i % near.length], a = Math.atan2(f.z - z, f.x - x) + (i - 1) * 0.5; this.shoot('fork', a, 0.65, { sx: x, sz: z, x, z, px: x, pz: z, target: f, left: 9 }); } } if (this.stats.worn.has('borrowedlight')) this.zone('pool', x, z, 1.4, 2, this.groupN++); })); }
    else { p.dur = 0.6; const f0 = this.nearest(3); if (f0) p.face = Math.atan2(f0.z - p.z, f0.x - p.x); this.after(0.24, () => this.close(() => { const q = this.p, R = 2.5, hs = this.within(q.x, q.z, R); let five = false, tot = 0, most = 0; this.ev({ k: 'shock', x: q.x, z: q.z, r: R, look: 'reap' }); const spread: [Foe, number][] = []; for (const f of hs) { const n = f.bleed.n; if (n >= 5) five = true; tot += n; most = Math.max(most, n); f.bleed.n = 0; f.bleed.t = 0; if (n && this.has('ren23')) spread.push([f, n]); this.hit(f, 1.4 + 0.45 * n, { knock: 2.4, heavy: true }); } for (const [f, n] of spread) for (const g of this.within(f.x, f.z, 3.5)) if (g !== f && !g.dead) this.bleed(g, n); if (five && this.has('ren13')) { q.charges = this.slips(); q.cdTech = 0; this.ev({ k: 'reset', x: q.x, z: q.z }); } if (this.stats.worn.has('lastboat') && tot) this.heal(Math.min(0.15, 0.03 * most), 'lastboat'); })); }
    this.ev({ k: 'cast', skill: 'fin', x: p.x, z: p.z, a: p.face }); return true;
  }
  zone(k: Zone['k'], x: number, z: number, r: number, life: number, group = 0) { this.zones.push({ id: this.ids++, k, x, z, r, t: 0, life, tick: k === 'pool' ? 0.5 : 0.25, group, arm: 0, dead: false }); this.ev({ k: 'zone', what: k, x, z, r }); }
  snare(x: number, z: number) { this.zone('snare', x, z, this.hd.tech.radius! * (this.has('kit31') ? 1.4 : 1), 5); }
  private dodge(i: Intent) { const p = this.p; if (p.cdDodge > 0 || p.act === 'dead' || p.act === 'dodge' || this.hold > 0) return; const m = Math.hypot(i.mx, i.mz), a = m > 0.2 ? Math.atan2(i.mz, i.mx) : p.face; p.act = 'dodge'; p.t = 0; p.dur = T.dodge.time; p.block = null; p.fired = true; p.inv = T.dodge.invuln; p.cdDodge = T.dodge.cooldown - (this.stats.worn.has('wetfooted') ? 0.3 : 0); const v = T.dodge.distance / T.dodge.time; p.dx = Math.cos(a) * v; p.dz = Math.sin(a) * v; p.face = a; if (this.has('ren31')) p.haste = 2; if (this.has('ren32')) p.wake = true; if (this.stats.memory === 'blueprint') { p.armourT = 2; this.ev({ k: 'armour', x: p.x, z: p.z }); } if (this.stats.memory === 'seed') { this.zone('thorns', p.x, p.z, 1.15, 2, this.groupN); this.after(T.dodge.time, () => this.zone('thorns', this.p.x, this.p.z, 1.15, 2, this.groupN++)); } this.ev({ k: 'dodge', x: p.x, z: p.z, a }); }

  // ---------------------------------------------------------------- the step
  step(i: Intent) {
    if (this.freeze) return; const p = this.p; this.t += DT; this.tick++; p.px = p.x; p.pz = p.z; for (const f of this.foes) { f.px = f.x; f.pz = f.z; } for (const s of this.shots) { s.px = s.x; s.pz = s.z; } this.pip.px = this.pip.x; this.pip.pz = this.pip.z;
    p.t += DT; p.since += DT; p.inv = Math.max(0, p.inv - DT); p.grace = Math.max(0, p.grace - DT); p.cdDodge = Math.max(0, p.cdDodge - DT); p.haste = Math.max(0, p.haste - DT); p.armourT = Math.max(0, p.armourT - DT); p.flash = Math.max(0, p.flash - DT); this.hold = Math.max(0, this.hold - DT);
    if (p.cdTech > 0) { p.cdTech = Math.max(0, p.cdTech - DT); if (p.cdTech === 0 && this.stats.hero === 'ren') { p.charges++; if (p.charges < this.slips()) p.cdTech = this.hd.tech.cooldown!; } if (p.cdTech === 0) this.ev({ k: 'ready' }); }
    if (p.block) { p.block.t += DT; if (p.block.t >= p.block.dur) p.block = null; }
    if (p.shield) { p.shield.t -= DT; if (p.shield.t <= 0) { p.shield = null; this.ev({ k: 'shieldend', x: p.x, z: p.z }); if (this.has('sera33')) { this.ev({ k: 'shock', x: p.x, z: p.z, r: 2.6, look: 'vesper' }); for (const f of this.within(p.x, p.z, 2.6)) this.hit(f, 1.8, { knock: 3, heavy: true }); } } }
    if (p.act !== 'dead') this.act(i); for (const t of this.timers.slice()) { t.t -= DT; if (t.t <= 1e-9) { this.timers.splice(this.timers.indexOf(t), 1); if (p.act !== 'dead') t.f(); } }
    if (this.areas.length > 1 && this.tick % 4 === 0 && p.act !== 'dead') this.locate(); if (this.tick % 12 === 0) this.crowd = this.foes.reduce((n, f) => n + (f.awake && !f.dead && (f.rank === 'regular' || f.rank === 'elite') && Math.hypot(f.x - p.x, f.z - p.z) < 16 ? 1 : 0), 0); if (this.tick % 14 === 0 && this.foes.some(f => !f.dead && f.awake)) this.level.updateFlow(p.x, p.z); this.stepShots(); this.stepZones(); this.stepFoes(); this.stepHazards(); this.stepPip(); this.stepSurges(); this.stepDrops(); this.stepStations(); this.checkClear();
  }
  /** Notices where she has walked to: what she is close to, what she is standing in, and whether she has stepped into a boss's ring. */
  private locate() {
    const p = this.p; for (const a of this.areas) { if (a.near && a.i === this.here && (a.faced || !a.def.arena)) continue; const d = floorIn(a.def, p.x, p.z); if (d > -1.5) a.near = true;
      if (d > 0.25 && a.i !== this.here && floorIn(this.area.def, p.x, p.z) < 0.25) { this.here = a.i; if (!a.met) { a.met = true; p.finUsed = p.breakfast = p.firstHit = false; if (!a.cleared) this.loaf(a); } this.ev({ k: 'area', id: a.id, x: p.x, z: p.z }); }
      if (!a.faced && a.i === this.here) { const A = a.def.arena; if (!A) a.faced = true; else if (Math.hypot(p.x - A[0], p.z - A[1]) < A[2] + 1.4) { a.faced = true; for (const g of this.gates) if (g.def.kind === 'ring' && g.def.area === a.i && !a.cleared) this.swing(g, false); } } }
  }
  /** Something has happened for good: whatever stood in the way because it hadn't is gone, and whatever has come instead is there. */
  happened(f: Set<string>) { this.def.facts = f; const L = this.level; for (const [k, x, z, o] of this.def.props) { if (!o?.when || o.soft || !PIECES[k]) continue; const id = `when:${k}:${x}:${z}`, is = L.solids.some(s => s.id === id), on = told(f, o.when); if (on && !is) L.add(...blocks(k, x, z)); else if (!on && is) L.remove(id); } }
  /** Opens or shuts a gate. */
  swing(g: Gate, open: boolean) { if (g.open === open) return; g.open = open; g.t = this.t; if (open) this.level.remove(g.def.id); else this.level.add(...bars(g.def)); this.ev({ k: 'gate', id: g.def.id, open, x: (g.def.l[0] + g.def.l[2]) / 2, z: (g.def.l[1] + g.def.l[3]) / 2, kind: g.def.kind }); }
  /** One step of her walk. Where something no wider than a cart is square in her way, she goes round whichever side is shorter and keeps to it, so that backing away from a fight never ends against a tree. A wall is still a wall. */
  private side = 0; private sideAt = -9;
  private skirt(vx: number, vz: number): [number, number] {
    const p = this.p, L = this.level, r = T.move.radius, v = Math.hypot(vx, vz), ux = vx / v, uz = vz / v, on = L.resolve(p.x + vx * DT, p.z + vz * DT, r, p.x, p.z); if (((on[0] - p.x) * ux + (on[1] - p.z) * uz) > v * DT * 0.55) return on;
    const past = (s: number) => { for (let w = 0.35; w < 1.7; w += 0.3) { const x = p.x - uz * s * w, z = p.z + ux * s * w; if (L.dist(x, z) < r * 0.8) return 0; if (L.walkLine(x, z, x + ux * 1.5, z + uz * 1.5, r * 0.8)) return w; } return 0; }, a = past(1), b = past(-1); if (!a && !b) return on;
    if (this.t - this.sideAt > 0.5 || !(this.side > 0 ? a : b)) this.side = a && (!b || a <= b) ? 1 : -1; this.sideAt = this.t; const q = (this.side > 0 ? a : b) + 0.25, l = Math.hypot(0.3, q), fx = (ux * 0.3 - uz * this.side * q) / l, fz = (uz * 0.3 + ux * this.side * q) / l; return L.resolve(p.x + fx * v * DT, p.z + fz * v * DT, r, p.x, p.z);
  }
  /** Rolling into a barrel or a basket goes through it. A chest holds. */
  private barge() { const p = this.p; for (const f of this.foes) if (!f.dead && f.def.breaks && f.def.of !== 'brass' && Math.hypot(f.x - p.x, f.z - p.z) < f.r + T.move.radius + 0.14) this.kill(f); }
  private act(i: Intent) {
    const p = this.p, m = Math.min(1, Math.hypot(i.mx, i.mz)), dir = m > 0.05 ? Math.atan2(i.mz, i.mx) : p.face;
    if (p.act === 'level') i = { ...i, dodge: false, tech: null, fin: null, attack: false }; if (i.dodge) this.dodge(i); if (i.tech) { if (!this.castTech(i.tech)) this.ev({ k: 'denied', skill: 'tech' }); } if (i.fin) { if (!this.castFin(i.fin)) this.ev({ k: 'denied', skill: 'fin' }); }
    if (p.act === 'basic') { if (!p.fired && p.t >= 0.17) { p.fired = true; this.fireBasic(i); } if (p.t >= p.dur - 1e-9) { if (i.attack && this.hold <= 0) this.startBasic(i); else { p.act = 'idle'; p.t = 0; } } }
    else if (p.act !== 'idle' && p.act !== 'run') { if (p.t >= p.dur) { p.act = 'idle'; p.t = 0; } }
    if ((p.act === 'idle' || p.act === 'run') && i.attack && p.since >= T.basicInterval - 1e-9) this.startBasic(i);
    let v = T.move.speed * (1 + this.stats.speed / 100) * (p.haste > 0 ? 1.2 : 1), vx = 0, vz = 0;
    if (p.act === 'level') v = 0; if (p.act === 'dodge') { vx = p.dx; vz = p.dz; } else if (p.act === 'tech' && this.stats.hero === 'ren') { if (p.t < 0.18) { vx = p.dx; vz = p.dz; } }
    else if (this.hold <= 0) { if (p.act === 'basic') v *= T.move.attackMul; else if (p.act === 'fin') v *= 0.12; else if (p.act === 'tech') v *= 0.35; else if (i.aim) v *= T.move.aimMul; if (m > 0.05) { v *= evenPace(dir, this.tilt); vx = Math.cos(dir) * v * m; vz = Math.sin(dir) * v * m; } }
    if (i.aim && (p.act === 'idle' || p.act === 'run') && Math.hypot(i.aim.x, i.aim.z) > 0.3) p.face = turn(p.face, Math.atan2(i.aim.z, i.aim.x), 0.35); else if ((p.act === 'idle' || p.act === 'run') && m > 0.05) p.face = turn(p.face, dir, 0.3);
    if (p.act === 'idle' && m > 0.05) { p.act = 'run'; p.t = 0; } else if (p.act === 'run' && m <= 0.05) { p.act = 'idle'; p.t = 0; }
    if (vx || vz) { const ox = p.x, oz = p.z; [p.x, p.z] = this.skirt(vx, vz); p.steps += Math.hypot(p.x - ox, p.z - oz); if (p.act === 'dodge') this.barge(); } p.spd = Math.hypot(p.x - p.px, p.z - p.pz) / DT;
    for (const f of this.foes) if (!f.dead && !f.hidden && !f.def.fly && p.act !== 'dodge' && !(p.act === 'tech' && this.stats.hero === 'ren')) { const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz), r = f.r + 0.26; if (d < r && d > 1e-4) [p.x, p.z] = this.level.resolve(p.x + dx / d * (r - d) * 0.5, p.z + dz / d * (r - d) * 0.5, T.move.radius, p.x, p.z); }
  }
  private stepShots() {
    for (const s of this.shots) { if (s.target && !s.target.dead && s.k !== 'return') s.a = turn(s.a, Math.atan2(s.target.z - s.z, s.target.x - s.x), s.k === 'fork' ? 0.2 : 0.045); const st = s.speed * DT; s.x += Math.cos(s.a) * st; s.z += Math.sin(s.a) * st; s.left -= st;
      for (const f of this.foes) { if (f.dead || f.hidden || f.st === 'spawn' || s.hit.has(f.id) || Math.hypot(f.x - s.x, f.z - s.z) > f.r + 0.28) continue; s.hit.add(f.id); if (f.def.breaks) { this.kill(f); continue; } const marked = f.mark.t > 0; this.closing = s.fin; this.hit(f, s.pct, { basic: s.pip, x: s.sx, z: s.sz, k: s.k === 'return' ? 'return' : s.k === 'arrow' ? 'arrow' : 'spark', knock: 1.1 }); this.closing = false; if (s.pip) { s.pip = false; this.addPip(); }
        if (s.mark) { this.p.hits++; if (this.p.hits % 3 === 0 && !f.dead) this.markFoe(f); } if (s.k === 'arrow' && marked && this.has('kit13') && !s.hit.has(-1)) { s.hit.add(-1); const a = Math.atan2(this.p.z - f.z, this.p.x - f.x); this.shoot('return', a, 0.75, { sx: f.x - Math.cos(a) * 2.2, sz: f.z - Math.sin(a) * 2.2, x: f.x - Math.cos(a) * 2.2, z: f.z - Math.sin(a) * 2.2, px: f.x, pz: f.z, pierce: 9 }); }
        if (s.fork) { const near = this.foes.filter(g => g !== f && !g.dead && !g.hidden && g.st !== 'spawn' && Math.hypot(g.x - f.x, g.z - f.z) < 5).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z)).slice(0, 2); for (const g of near) this.shoot('fork', Math.atan2(g.z - f.z, g.x - f.x), 0.5, { sx: f.x, sz: f.z, x: f.x, z: f.z, px: f.x, pz: f.z, target: g, bounce: this.has('sera22') ? 1 : 0, hit: new Set([f.id]), left: 7 }); s.fork = false; }
        if (s.k === 'fork' && s.bounce > 0) { const g = this.nearest(5, f.x, f.z, s.hit); if (g) this.shoot('fork', Math.atan2(g.z - f.z, g.x - f.x), s.pct, { sx: f.x, sz: f.z, x: f.x, z: f.z, px: f.x, pz: f.z, target: g, bounce: s.bounce - 1, hit: new Set(s.hit), left: 7 }); }
        if (s.trap) { s.trap = false; this.snare(f.x, f.z); } if (s.pierce-- <= 0) { s.dead = true; break; } }
      if (!s.dead && (s.left <= 0 || this.level.shot(s.x, s.z, s.a, 0.3, 0.02).d < 0.12)) { s.dead = true; if (s.trap) this.snare(s.x, s.z); this.ev({ k: 'fizzle', x: s.x, z: s.z, what: s.k }); } }
    this.shots = this.shots.filter(s => !s.dead);
  }
  markFoe(f: Foe) { if (f.rank === 'object') return; f.mark.t = 4 + (this.has('kit21') ? 2 : 0); f.mark.bite = 1.5; this.ev({ k: 'mark', x: f.x, z: f.z, foe: f.id }); this.bite(f); }
  /** Sends Pip to bite. If he is already on his way to somebody, this one waits its turn. */
  private bite(f: Foe) { const q = this.pip; if (q.busy > 0 && q.target && !q.target.dead) { if (q.next.length < 3) q.next.push(f); } else this.dash(f); }
  /** A near target takes the same quarter second as ever. A far one takes as long as a fast stoat needs, so you can follow him. */
  private dash(f: Foe) { const q = this.pip; q.target = f; q.busy = clamp(this.reachOf(f) / 9, 0.26, 0.7); q.pct = this.has('kit22') ? 0.9 : 0.5; }
  private reachOf(f: Foe) { return Math.max(0, Math.hypot(f.x - this.pip.x, f.z - this.pip.z) - f.r - 0.2); }
  /** Pip trots after Kit and eases to a stop a step short of him. He starts only once Kit is well ahead, so he never fidgets on the spot. */
  private stepPip() {
    if (this.stats.hero !== 'kit') return; const q = this.pip, p = this.p; q.next = q.next.filter(f => !f.dead);
    if (q.busy > 0 && (!q.target || q.target.dead)) { q.busy = 0; q.target = null; const n = q.next.shift(); if (n) this.dash(n); }
    if (q.busy > 0) { const f = q.target!, a = Math.atan2(f.z - q.z, f.x - q.x), s = this.reachOf(f) * Math.min(1, DT / q.busy); q.face = a; q.x += Math.cos(a) * s; q.z += Math.sin(a) * s; q.moving = true; q.v = 3; q.busy -= DT; if (q.busy <= 0) { this.hit(f, q.pct, { dot: true }); this.ev({ k: 'bite', x: f.x, z: f.z }); if (this.stats.worn.has('pipsribbon')) this.slowFoe(f, 0.3, 2); q.target = null; q.rest = 0.18; const n = q.next.shift(); if (n) this.dash(n); } return; }
    if (q.rest > 0) { q.rest -= DT; q.moving = false; q.v = 0; return; }
    const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d > 1.8) q.moving = true; else if (d < 1.15) { q.moving = false; q.v = 0; } if (!q.moving) return;
    q.v += clamp(clamp((d - 0.95) * 3.6, 0.8, d > 6 ? 7.5 : 5.2) - q.v, -20 * DT, 12 * DT); q.face = Math.atan2(dz, dx); const go = q.v * evenPace(q.face, this.tilt) * DT, x = q.x + dx / d * go, z = q.z + dz / d * go; [q.x, q.z] = d < 5 && this.level.dist(q.x, q.z) > 0.12 ? this.level.resolve(x, z, 0.12, q.x, q.z) : [x, z];
  }
  private stepZones() {
    const done = new Set<string>(); for (const z of this.zones) { z.t += DT; if (z.t >= z.life) { z.dead = true; continue; }
      if (z.k === 'snare') { z.arm += DT; const hs = this.within(z.x, z.z, z.r); if (hs.length && z.arm > 0.05) { this.ev({ k: 'snap', x: z.x, z: z.z, r: z.r }); for (const f of hs) { this.rootFoe(f, 2); if (this.has('kit32')) this.hit(f, 0.8, { x: z.x, z: z.z, knock: 0 }); } z.dead = true; } continue; }
      if (z.k === 'pool' && this.has('sera12')) for (const f of this.within(z.x, z.z, z.r)) this.slowFoe(f, 0.3, 0.2); z.tick -= DT; if (z.tick <= 1e-9) { z.tick += z.k === 'pool' ? 1 : 0.5; const pct = z.k === 'pool' ? 0.45 : 0.15; for (const f of this.within(z.x, z.z, z.r)) { const key = `${z.k}${z.group}:${f.id}:${this.tick}`; if (done.has(key)) continue; done.add(key); this.hit(f, pct, { dot: true }); } } }
    this.zones = this.zones.filter(z => !z.dead);
  }
  private stepFoes() {
    for (const f of this.foes) { if (f.def.breaks) { if (f.dead) f.deadT += DT; continue; } f.t += DT; f.flash = Math.max(0, f.flash - DT); if (f.dead) { f.deadT += DT; continue; } f.expose = Math.max(0, f.expose - DT); f.root = Math.max(0, f.root - DT); f.slow.t = Math.max(0, f.slow.t - DT); if (f.slow.t === 0) f.slow.p = 0; for (const k in f.cds) f.cds[k] = Math.max(0, f.cds[k] - DT * (LEADS[f.lead]?.haste ?? 1)); f.moving = false;
      if (f.mark.t > 0) { f.mark.t = Math.max(0, f.mark.t - DT); if (this.has('kit23')) { f.mark.bite -= DT; if (f.mark.bite <= 0 && f.mark.t > 0) { f.mark.bite += 1.5; this.bite(f); } } }
      if (f.bleed.n > 0) { f.bleed.t -= DT; f.bleed.tick -= DT; if (f.bleed.tick <= 1e-9) { f.bleed.tick += 1; this.hit(f, (this.has('ren22') ? 0.15 : 0.1) * f.bleed.n, { dot: true }); if (f.dead) continue; } if (f.bleed.t <= 0) f.bleed.n = 0; }
      if (f.vx || f.vz) { const [x, z] = this.level.resolve(f.x + f.vx * DT, f.z + f.vz * DT, f.r, f.x, f.z); f.x = x; f.z = z; f.vx *= 0.84; f.vz *= 0.84; if (Math.hypot(f.vx, f.vz) < 0.05) f.vx = f.vz = 0; }
      if (f.stagger > 0) { f.stagger -= DT; if (f.stagger <= 0) f.st = 'chase'; continue; } if (this.duel === f) this.watch(f); f.ai?.next(); }
    const live = this.foes.filter(f => !f.dead && !f.hidden && f.awake && f.rank !== 'object'); for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) { const p = live[a], q = live[b], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.01, r = (p.r + q.r) * 1.15; if (d < r) { const k = (r - d) * 0.25, mp = stout(p) ? 0 : 1, mq = stout(q) ? 0 : 1; if (mp) [p.x, p.z] = this.level.resolve(p.x - dx / d * k, p.z - dz / d * k, p.r * 0.8, p.x, p.z); if (mq) [q.x, q.z] = this.level.resolve(q.x + dx / d * k, q.z + dz / d * k, q.r * 0.8, q.x, q.z); } }
  }
  /** A chief's fight is over as soon as she leaves its ring for more than a moment, or falls. It goes back to its place and mends. */
  private watch(f: Foe) { const [x, z, r] = f.data.ring as number[], p = this.p; f.data.away = Math.hypot(p.x - x, p.z - z) > r + 2.2 ? (f.data.away ?? 0) + DT : 0; if (f.data.away < 2.4 && p.act !== 'dead') return; this.duel = null; f.data.away = 0; f.expose = 0; f.data.calm = false; f.data.special = false; for (const h of this.hazards) if (h.foe === f) h.dead = true; f.ai = AI(this, f, true); this.ev({ k: 'chiefcalm', x: f.x, z: f.z, what: f.k }); }
  private stepHazards() {
    const p = this.p; for (const h of this.hazards) { if (h.dead) continue; h.t += DT; if (h.t < h.warn) continue; const s = h.shape, on = h.t - h.warn;
      if (h.kind === 'zone') { if (h.cycle) { const c = on % (h.cycle * 2); if (c >= h.cycle) { h.active = 0; continue; } h.active = 1; } else if (on >= h.life) { h.dead = true; continue; } h.tick -= DT; if (h.tick <= 0 && inShape(s, p.x, p.z) && p.inv <= 0) { h.tick = 0.5; this.hurt(h.dmg * 0.5, s.x, s.z, { dot: true }); } continue; }
      if (h.kind === 'rush' && s.k === 'lane') { if (h.sweep > 0) { h.pos += h.sweep * DT; const u = (p.x - s.x) * Math.cos(s.a) + (p.z - s.z) * Math.sin(s.a); if (!h.hit && !h.harmless && inShape(s, p.x, p.z) && u >= h.pos - 1.1 && u <= h.pos + 0.7) { h.hit = true; this.hurt(h.dmg, s.x, s.z, { foe: h.foe, root: h.root }); } if (h.pos >= s.len) h.dead = true; } continue; }
      if (s.k === 'ring') { s.r += h.speed * DT; if (!h.hit && inShape(s, p.x, p.z)) { h.hit = true; this.hurt(h.dmg, s.x, s.z, { foe: h.foe }); } if (s.r > h.max) h.dead = true; continue; }
      if (on < DT * 1.5) { this.ev({ k: 'slam', x: s.k === 'arc' ? s.x + Math.cos(s.a) * s.r * 0.6 : s.x, z: s.k === 'arc' ? s.z + Math.sin(s.a) * s.r * 0.6 : s.z, r: 'r' in s ? s.r : 1, shape: s.k, look: h.look, a: s.k === 'arc' || s.k === 'lane' ? s.a : 0, half: s.k === 'arc' ? s.half : 0, r0: s.k === 'arc' ? s.r0 : undefined, len: s.k === 'lane' ? s.len : 0, w: s.k === 'lane' ? s.w : 0, ox: s.x, oz: s.z }); if (h.leaves) { const at = s.k === 'arc' ? h.leaves.at ?? 0 : 0, q = s.k === 'arc' ? s.a : 0; this.hazards.push(this.mkHazard({ shape: { k: 'circle', x: s.x + Math.cos(q) * at, z: s.z + Math.sin(q) * at, r: h.leaves.r }, kind: 'zone', warn: 0, life: h.leaves.time, dmg: h.leaves.dps, look: h.look })); } }
      if (!h.hit && !h.harmless && inShape(s, p.x, p.z)) { h.hit = true; this.hurt(h.dmg, s.x, s.z, { foe: h.foe, root: h.root }); } if (on >= h.active) h.dead = true; }
    this.hazards = this.hazards.filter(h => !h.dead);
  }
  /** A drop hops out, lands, and after a moment flies to her wherever she is. Bread is the exception: it lies still, and only somebody hurt picks it up. */
  private stepDrops() {
    /* a chest opens to a blow, or to somebody who walks up to it in peace */ if (this.tick % 10 === 0 && this.p.act !== 'dead') for (const f of this.foes) if (!f.dead && f.k === 'chest' && Math.hypot(f.x - this.p.x, f.z - this.p.z) < 1.25 && !this.foes.some(g => !g.dead && g.awake && g.rank !== 'object' && Math.hypot(g.x - this.p.x, g.z - this.p.z) < 9)) this.kill(f);

    const p = this.p; for (const q of this.drops) { q.px = q.x; q.pz = q.z; q.py = q.y; q.t += DT; const u = clamp(q.t / 0.42);
      if (!q.home && u < 1) { const [x0, z0, x1, z1] = q.path; q.x = lerp(x0, x1, u); q.z = lerp(z0, z1, u); q.y = 0.9 * (1 - u) + Math.sin(u * Math.PI) * 1.25; continue; } if (!q.home) q.y = 0;
      const d = Math.hypot(p.x - q.x, p.z - q.z); if (p.act === 'dead') continue;
      if (q.k === 'roll') { if (d < 0.85 && p.hp < this.stats.maxHp) { q.dead = true; this.ev({ k: 'take', x: q.x, z: q.z, what: q.k, n: 1 }); this.heal(T.roll * (this.stats.worn.has('breadcrust') ? 2 : 1), 'roll'); } continue; }
      /* a little health waits until it's wanted */ if (q.k === 'heart' && !q.home && (p.hp >= this.stats.maxHp || d > 7)) continue;
      /* and a find waits until there's room for it */ if (q.k === 'find' && !q.home) { if (this.full) { q.stay = true; continue; } if (q.stay && d > 3.2) continue; }
      if (q.t > 0.75) q.home = true; if (!q.home) continue;
      q.v = Math.min(17, q.v + 34 * DT); const s = Math.min(d, q.v * DT); if (d > 1e-4) { q.x += (p.x - q.x) / d * s; q.z += (p.z - q.z) / d * s; } q.y += (0.8 - q.y) * 0.16; if (d - s < 0.35) { q.dead = true; this.ev({ k: 'take', x: p.x, z: p.z, what: q.k, of: q.of, n: q.n }); if (q.k === 'heart') this.heal(T.heart * (this.stats.worn.has('breadcrust') ? 2 : 1), 'heart'); } }
    if (this.drops.some(q => q.dead)) this.drops = this.drops.filter(q => !q.dead);
  }
  private stepStations() { const p = this.p; for (const s of this.stations) { if (s.done || s.hidden) { s.on = false; continue; } const need = s.def.kind === 'desk' ? this.carry === s.def.page : s.def.kind === 'page' ? this.carry === null : true; s.on = p.act !== 'dead' && need && Math.hypot(p.x - s.def.at[0], p.z - s.def.at[1]) <= s.def.r; if (s.on && p.act !== 'hurt') { s.prog += DT; if (Math.floor(s.prog * 4) !== Math.floor((s.prog - DT) * 4)) this.ev({ k: 'crank', x: s.def.at[0], z: s.def.at[1], what: s.def.kind }); if (s.prog >= s.def.time) { s.done = true; if (s.def.kind === 'page') this.carry = s.def.page ?? 0; if (s.def.kind === 'desk') this.carry = null; this.ev({ k: 'station', id: s.def.id, what: s.def.kind, x: s.def.at[0], z: s.def.at[1] }); if (s.def.wave !== undefined) this.spawnWave(s.def.wave, this.areas[s.area]); } } else s.prog = Math.max(0, s.prog - DT * 0.8); } }
  private checkClear() {
    if (this.p.act === 'dead' || this.def.lessons) return; for (const a of this.areas) { if (a.cleared || !a.near || this.foes.some(f => f.area === a.i && !f.dead && !f.free && f.rank !== 'object')) continue; const own = this.stations.filter(s => s.area === a.i), next = (a.def.spawns ?? []).some(s => (s.w ?? 0) === a.wave + 1) && !own.some(s => s.def.wave === a.wave + 1); if (next) { this.spawnWave(a.wave + 1, a); continue; } if (own.some(s => !s.done)) continue;
      a.cleared = true; this.hazards.forEach(h => { if (h.look !== 'vent') h.dead = true; }); for (const g of this.gates) if (g.def.area === a.i && g.def.kind !== 'short') this.swing(g, true); this.ev({ k: 'clear', x: this.p.x, z: this.p.z, area: a.id }); }
  }
}

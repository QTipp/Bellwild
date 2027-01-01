// One room of fixed-step combat. No DOM, no clock, no Math.random: the same inputs give the same fight.
import EN from '../data/enemies.json' with { type: 'json' };
import { Rng, clamp, inShape, wrap, RAD, round, turn, type Shape } from '../core/util.ts';
import { Level, type RoomDef, type Station } from './level.ts';
import { HERO, TUNING as T, type HeroDef } from './rules.ts';
import type { HeroStats, Rank } from './types.ts';
import { AI, type Script } from './foes.ts';

export const DT = 1 / 60;
export const ENEMIES = EN as unknown as Record<string, FoeDef>;
export interface AtkDef { id: string; shape: 'arc' | 'circle' | 'lane' | 'ring'; r?: number; half?: number; len?: number; w?: number; at?: number | 'target'; warn: number; active?: number; recover: number; dmg: number; min: number; max: number; cd: number; lunge?: number; sweep?: number; speed?: number; gaps?: number; gapHalf?: number; leaves?: { r: number; time: number; dps: number } }
export interface FoeDef { name: string; act: number; rank: Rank; art: string[]; hp: number; speed: number; r: number; aggro: number; guard?: number; keep?: number; fly?: boolean; boss?: string; attacks: AtkDef[]; exposed?: number; sealed?: number; [k: string]: any }
export interface Cast { aim: { x: number; z: number } | null }
export interface Intent { mx: number; mz: number; attack: boolean; dodge: boolean; tech: Cast | null; fin: Cast | null; aim: { x: number; z: number } | null }
export const NOOP: Intent = { mx: 0, mz: 0, attack: false, dodge: false, tech: null, fin: null, aim: null };
export type PAct = 'idle' | 'run' | 'basic' | 'tech' | 'fin' | 'dodge' | 'hurt' | 'dead';
export interface Player {
  x: number; z: number; px: number; pz: number; face: number; hp: number; act: PAct; t: number; dur: number; combo: number; since: number; fired: boolean; pips: number;
  cdTech: number; cdDodge: number; charges: number; inv: number; grace: number; block: { t: number; dur: number; perfect: number } | null; shield: { hp: number; t: number } | null;
  haste: number; armourT: number; wake: boolean; prime: boolean; hits: number; shots: number; finUsed: boolean; breakfast: boolean; firstHit: boolean; dx: number; dz: number; spd: number; flash: number; steps: number;
}
export interface Foe {
  id: number; uid: string; k: string; def: FoeDef; art: string; rank: Rank; x: number; z: number; px: number; pz: number; face: number; hp: number; maxHp: number; r: number; st: string; t: number; cds: Record<string, number>;
  stagger: number; root: number; slow: { p: number; t: number }; bleed: { n: number; t: number; tick: number }; mark: { t: number; bite: number }; expose: number; flash: number; name: string; wave: number; vx: number; vz: number; ai: Script | null; token: boolean; hidden: boolean; seal: number; data: Record<string, any>; dead: boolean; deadT: number; awake: boolean; moving: boolean;
}
export interface Hazard { id: number; shape: Shape; kind: 'melee' | 'rush' | 'pulse' | 'slam' | 'drop' | 'zone'; warn: number; t: number; active: number; dmg: number; foe: Foe | null; bound: boolean; hit: boolean; sweep: number; pos: number; speed: number; max: number; life: number; tick: number; harmless: boolean; dead: boolean; root?: number; cycle?: number; leaves?: AtkDef['leaves']; look?: string }
export interface Shot { id: number; k: 'arrow' | 'spark' | 'fork' | 'return'; x: number; z: number; px: number; pz: number; a: number; speed: number; left: number; pct: number; pierce: number; hit: Set<number>; pip: boolean; sx: number; sz: number; target: Foe | null; bounce: number; trap: boolean; fork: boolean; dead: boolean; mark: boolean }
export interface Zone { id: number; k: 'pool' | 'snare' | 'thorns'; x: number; z: number; r: number; t: number; life: number; tick: number; group: number; arm: number; dead: boolean }
export interface Ev { k: string; x?: number; z?: number; [k: string]: any }
export interface StationState { def: Station; prog: number; done: boolean; on: boolean; hidden: boolean }

export class World {
  level: Level; def: RoomDef; stats: HeroStats; hd: HeroDef; p: Player; foes: Foe[] = []; hazards: Hazard[] = []; shots: Shot[] = []; zones: Zone[] = []; timers: { t: number; f: () => void }[] = []; events: Ev[] = [];
  t = 0; tick = 0; rng: Rng; ids = 1; wave = 0; cleared: boolean; assist = true; tokens = 0; maxTokens = T.attackers; stations: StationState[]; carry: number | null = null; last: { tech: string; acts: string[] } = { tech: '', acts: [] }; pip = { x: 0, z: 0, px: 0, pz: 0, face: 0, v: 0, busy: 0, rest: 0, target: null as Foe | null, next: [] as Foe[], pct: 0, moving: false }; hold = 0; hard: boolean; freeze = false; claimed: Set<string>; groupN = 1;
  constructor(def: RoomDef, stats: HeroStats, o: { seed?: number; hp?: number; at?: [number, number]; cleared?: boolean; hard?: boolean; assist?: boolean } = {}) {
    this.def = def; this.level = new Level(def); this.stats = stats; this.hd = HERO[stats.hero]; this.rng = new Rng(o.seed ?? 1); this.cleared = !!o.cleared || !!def.safe; this.hard = !!o.hard; this.assist = o.assist ?? true; this.claimed = new Set(); const [x, z] = o.at ?? def.start;
    this.p = { x, z, px: x, pz: z, face: -Math.PI / 4, hp: clamp(o.hp ?? stats.maxHp, 1, stats.maxHp), act: 'idle', t: 0, dur: 0, combo: 2, since: 9, fired: false, pips: stats.relics.has('warmhands') ? 1 : 0, cdTech: 0, cdDodge: 0, charges: 0, inv: 0, grace: 0, block: null, shield: null, haste: 0, armourT: 0, wake: false, prime: false, hits: 0, shots: 0, finUsed: false, breakfast: false, firstHit: false, dx: 0, dz: 0, spd: 0, flash: 0, steps: 0 };
    this.p.charges = this.slips(); this.pip.x = this.pip.px = x - 0.8; this.pip.z = this.pip.pz = z + 0.6;
    this.stations = (def.stations ?? []).map(s => ({ def: s, prog: 0, done: this.cleared, on: false, hidden: false }));
    if (stats.loaf && !def.safe && !def.town) { const h = Math.round(stats.maxHp * 0.1); if (this.p.hp < stats.maxHp) { this.p.hp = Math.min(stats.maxHp, this.p.hp + h); this.ev({ k: 'heal', x, z, v: h, why: 'loaf' }); } }
    if (!this.cleared) this.spawnWave(0); if (this.hard && def.hard) for (const [i, [hx, hz, r]] of def.hard.entries()) this.hazards.push(this.mkHazard({ shape: { k: 'circle', x: hx, z: hz, r }, kind: 'zone', warn: 1.2 + i * 0.7, life: 1e9, dmg: 14 * def.act, cycle: 3.4, look: 'vent' }));
  }
  ev(e: Ev) { this.events.push(e); } drain() { const e = this.events; this.events = []; return e; }
  after(t: number, f: () => void) { this.timers.push({ t, f }); }
  has(id: string) { return this.stats.talents.has(id); }
  slips() { return this.stats.relics.has('twotides') ? 2 : 1; }
  get alive() { return this.foes.filter(f => !f.dead && f.rank !== 'object'); }
  power(pct: number) { return this.stats.power * this.stats.mult * pct; }

  // ---------------------------------------------------------------- spawning
  spawnWave(n: number) { this.wave = n; (this.def.spawns ?? []).forEach((s, i) => { if ((s.w ?? 0) === n) this.spawn(s.k, s.at[0], s.at[1], `${this.def.id}:${i}`, s.name, n); }); if (n > 0) this.ev({ k: 'wave', n }); }
  waves() { return Math.max(-1, ...(this.def.spawns ?? []).map(s => s.w ?? 0)); }
  spawn(k: string, x: number, z: number, uid = `x${this.ids}`, name = '', wave = 0): Foe {
    const def = ENEMIES[k], f: Foe = { id: this.ids++, uid, k, def, art: def.art[this.rng.int(def.art.length)], rank: def.rank, x, z, px: x, pz: z, face: Math.atan2(this.p.z - z, this.p.x - x), hp: def.hp, maxHp: def.hp, r: def.r, st: 'spawn', t: 0, cds: {}, stagger: 0, root: 0, slow: { p: 0, t: 0 }, bleed: { n: 0, t: 0, tick: 0 }, mark: { t: 0, bite: 0 }, expose: 0, flash: 0, name, wave, vx: 0, vz: 0, ai: null, token: false, hidden: false, seal: 0, data: {}, dead: false, deadT: 0, awake: false, moving: false };
    f.ai = AI(this, f); this.foes.push(f); return f;
  }
  mkHazard(h: Partial<Hazard> & { shape: Shape }): Hazard { return { id: this.ids++, kind: 'melee', warn: 0.7, t: 0, active: 0.1, dmg: 10, foe: null, bound: false, hit: false, sweep: 0, pos: 0, speed: 0, max: 0, life: 0, tick: 0, harmless: false, dead: false, ...h }; }
  threat(h: Partial<Hazard> & { shape: Shape }) { const z = this.mkHazard(h); this.hazards.push(z); this.ev({ k: 'telegraph', x: z.shape.x, z: z.shape.z, kind: z.kind, warn: z.warn }); return z; }

  // ---------------------------------------------------------------- targeting
  /** Nearest visible threat in a forward cone. With aim assist the cone widens and close foes always count. */
  pick(range: number, half: number, a = this.p.face): Foe | null {
    let best: Foe | null = null, bd = 1e9; const h = (this.assist ? Math.max(half, 100) : half) * RAD;
    for (const f of this.foes) { if (f.dead || f.hidden || f.st === 'spawn') continue; const dx = f.x - this.p.x, dz = f.z - this.p.z, d = Math.hypot(dx, dz) - f.r; if (d > range) continue; const near = this.assist && d < 1.6; if (!near && Math.abs(wrap(Math.atan2(dz, dx) - a)) > h) continue; if (range > 3 && !f.def.fly && this.level.shot(this.p.x, this.p.z, Math.atan2(dz, dx), Math.max(0, d - 0.1)).d < d - 0.4) continue; const s = d + (f.rank === 'object' ? 0.5 : 0) + (f.seal ? 5 : 0); if (s < bd) { bd = s; best = f; } }
    return best;
  }
  private point(c: Cast, reach: number): [number, number] { const p = this.p; if (c.aim) { const l = Math.hypot(c.aim.x, c.aim.z), k = l > reach ? reach / l : 1; return [p.x + c.aim.x * k, p.z + c.aim.z * k]; } const f = this.pick(reach, 110) ?? this.nearest(reach); return f ? [f.x, f.z] : [p.x + Math.cos(p.face) * reach * 0.55, p.z + Math.sin(p.face) * reach * 0.55]; }
  nearest(range: number, x = this.p.x, z = this.p.z, skip?: Set<number>): Foe | null { let b: Foe | null = null, d = range; for (const f of this.foes) { if (f.dead || f.hidden || f.st === 'spawn' || skip?.has(f.id)) continue; const q = Math.hypot(f.x - x, f.z - z) - f.r + (f.seal ? 3 : 0); if (q < d) { d = q; b = f; } } return b; }
  within(x: number, z: number, r: number) { return this.foes.filter(f => !f.dead && !f.hidden && f.st !== 'spawn' && Math.hypot(f.x - x, f.z - z) <= r + f.r); }

  // ---------------------------------------------------------------- damage to foes
  hit(f: Foe, pct: number, o: { basic?: boolean; x?: number; z?: number; knock?: number; dot?: boolean; k?: string; heavy?: boolean } = {}): number {
    if (f.dead) return 0; const sx = o.x ?? this.p.x, sz = o.z ?? this.p.z; let m = 1, tag = '';
    if (this.has('kit12') && (o.k === 'arrow') && Math.hypot(f.x - this.p.x, f.z - this.p.z) > 5) { m *= 1.25; tag = 'far'; }
    if (f.def.guard && !o.dot && f.stagger <= 0 && f.st !== 'recover') { const a = Math.atan2(sz - f.z, sx - f.x); if (Math.abs(wrap(a - f.face)) < 65 * RAD) { m *= 1 - f.def.guard; tag = 'guard'; } }
    if (f.expose > 0 && f.def.exposed) { m *= f.def.exposed; tag = 'open'; } else if (f.seal > 0 && f.def.sealed) { m *= f.def.sealed; tag = 'seal'; }
    const d = round(this.power(pct) * m); f.hp = Math.max(f.data.floor ?? -1, f.hp - d); f.flash = 0.1; f.awake = true; for (const g of this.foes) if (!g.awake && Math.hypot(g.x - f.x, g.z - f.z) < 6) g.awake = true;
    if (!o.dot && f.rank !== 'boss' && f.rank !== 'object') { const a = Math.atan2(f.z - sz, f.x - sx), k = (o.knock ?? 1.6) * (f.rank === 'elite' ? 0.35 : 1); f.vx += Math.cos(a) * k; f.vz += Math.sin(a) * k; }
    this.ev({ k: 'hit', x: f.x, z: f.z, v: d, tag, dot: !!o.dot, heavy: !!o.heavy, foe: f.id, a: Math.atan2(f.z - sz, f.x - sx), big: pct >= 1.4 }); if (f.hp <= 0) this.kill(f); return d;
  }
  kill(f: Foe) { if (f.dead) return; f.dead = true; f.hp = 0; f.deadT = 0; f.st = 'dead'; if (f.token) { f.token = false; this.tokens--; } for (const h of this.hazards) if (h.foe === f && (h.bound || f.rank === 'boss')) h.dead = true; this.ev({ k: f.rank === 'object' ? 'break' : 'kill', x: f.x, z: f.z, uid: f.uid, rank: f.rank, foe: f.id, what: f.k }); if (f.rank === 'boss') { this.hazards.forEach(h => (h.dead = true)); for (const g of this.foes) if (g !== f && !g.dead) { g.dead = true; g.st = 'dead'; } } }
  stagger(f: Foe, t: number) { if (f.rank !== 'regular') return; f.stagger = Math.max(f.stagger, t); f.st = 'stagger'; if (f.token) { f.token = false; this.tokens--; } for (const h of this.hazards) if (h.foe === f && h.bound) h.dead = true; f.ai = AI(this, f, true); this.ev({ k: 'stagger', x: f.x, z: f.z, foe: f.id }); }
  rootFoe(f: Foe, t: number) { if (f.rank === 'boss' || f.rank === 'object') { f.slow = { p: Math.max(f.slow.p, 0.2), t: Math.max(f.slow.t, t) }; this.ev({ k: 'resist', x: f.x, z: f.z, foe: f.id }); } else { f.root = Math.max(f.root, t); this.ev({ k: 'root', x: f.x, z: f.z, foe: f.id, t }); } }
  slowFoe(f: Foe, p: number, t: number) { if (f.rank === 'object') return; f.slow = { p: Math.max(f.slow.t > 0 ? f.slow.p : 0, p), t: Math.max(f.slow.t, t) }; }
  bleed(f: Foe, n: number) { if (f.rank === 'object') return; if (f.bleed.n === 0) f.bleed.tick = 1; f.bleed.n = Math.min(5, f.bleed.n + n); f.bleed.t = 4 + (this.has('ren21') ? 2 : 0); }
  addPip(n = 1) { const p = this.p, b = p.pips; p.pips = Math.min(T.pips.max, p.pips + n); if (p.pips !== b) this.ev({ k: 'pip', n: p.pips }); }
  heal(frac: number, why: string) { const p = this.p, v = Math.round(this.stats.maxHp * frac), b = p.hp; if (p.act === 'dead') return; p.hp = Math.min(this.stats.maxHp, p.hp + v); if (p.hp > b) this.ev({ k: 'heal', x: p.x, z: p.z, v: p.hp - b, why }); }
  /** Applies new gear or level without healing. */
  refresh(s: HeroStats, gained = 0) { this.stats = s; this.p.hp = clamp(this.p.hp + gained, this.p.act === 'dead' ? 0 : 1, s.maxHp); }

  // ---------------------------------------------------------------- damage to the hero
  hurt(dmg: number, x: number, z: number, o: { dot?: boolean; root?: number; foe?: Foe | null } = {}): 'hit' | 'evade' | 'block' | 'none' {
    const p = this.p; if (p.act === 'dead') return 'none';
    if (!o.dot && p.inv > 0) { this.ev({ k: 'evade', x: p.x, z: p.z }); if (this.has('ren33') && p.act === 'dodge') { p.prime = true; this.ev({ k: 'prime', x: p.x, z: p.z }); } return 'evade'; }
    if (!o.dot && p.grace > 0) return 'none';
    if (!o.dot && p.block) { const ok = p.block.t <= p.block.perfect; this.ev({ k: ok ? 'perfect' : 'block', x: p.x, z: p.z }); p.face = Math.atan2(z - p.z, x - p.x); p.grace = 0.35; if (ok) { p.block.perfect = -1; this.counter(); if (this.has('ada13')) this.after(0.5, () => this.counter()); if (this.stats.relics.has('loudhailer')) this.addPip(2); } return 'block'; }
    const ar = this.stats.armour + (p.armourT > 0 ? 20 : 0); let d = dmg * T.armourK / (T.armourK + ar); if (!p.firstHit && !o.dot) { p.firstHit = true; if (this.stats.relics.has('seconddoor')) d *= 0.5; } d = round(d);
    if (p.shield) { const s = Math.min(p.shield.hp, d); p.shield.hp -= s; d -= s; if (p.shield.hp <= 0) { p.shield = null; this.ev({ k: 'shieldbreak', x: p.x, z: p.z }); } if (d <= 0) { this.ev({ k: 'absorb', x: p.x, z: p.z }); p.grace = o.dot ? p.grace : 0.35; return 'hit'; } }
    p.hp -= d; p.flash = 0.12; if (!o.dot) p.grace = 0.45; this.ev({ k: 'hurt', x: p.x, z: p.z, v: d, dot: !!o.dot }); if (!o.dot && (p.act === 'idle' || p.act === 'run')) { p.act = 'hurt'; p.t = 0; p.dur = 0.2; }
    if (p.hp <= 0) { p.hp = 0; p.act = 'dead'; p.t = 0; p.block = null; this.ev({ k: 'death', x: p.x, z: p.z }); return 'hit'; }
    if (p.hp < this.stats.maxHp * 0.3 && this.stats.memory === 'breakfast' && !p.breakfast) { p.breakfast = true; this.heal(0.2, 'breakfast'); } if (o.root) this.hold = Math.max(this.hold, o.root); return 'hit';
  }
  private counter() { const p = this.p, R = 3; this.ev({ k: 'shock', x: p.x, z: p.z, r: R, look: 'counter' }); for (const f of this.within(p.x, p.z, R)) this.hit(f, 1.5, { knock: 4, heavy: true }); }

  // ---------------------------------------------------------------- hero actions
  private startBasic() { const p = this.p, b = this.hd.basic, f = this.pick(b.range! + 0.6, b.half!); if (f) p.face = Math.atan2(f.z - p.z, f.x - p.x); p.combo = p.since < 1.15 ? (p.combo + 1) % 3 : 0; p.since = 0; p.act = 'basic'; p.t = 0; p.dur = T.basicInterval; p.fired = false; this.note('basic'); this.ev({ k: 'swing', x: p.x, z: p.z, a: p.face, n: p.combo, wide: this.stats.hero === 'ren' && p.wake && this.has('ren32') }); }
  private note(a: string) { this.last.acts.push(a); if (this.last.acts.length > 3) this.last.acts.shift(); if (a === 'tech') this.last.tech = this.stats.hero; }
  private arcFoes(r: number, half: number) { const s: Shape = { k: 'arc', x: this.p.x, z: this.p.z, a: this.p.face, r, half: half * RAD }; return this.foes.filter(f => !f.dead && !f.hidden && f.st !== 'spawn' && inShape(s, f.x, f.z, f.r)); }
  private fireBasic() {
    const p = this.p, h = this.stats.hero, b = this.hd.basic, third = p.combo === 2;
    if (h === 'ada') { const pct = third && this.has('ada21') ? 1.4 : 1, hs = this.arcFoes(b.range!, b.half!); for (const f of hs) { this.hit(f, pct, { basic: true, knock: third ? 3.4 : 1.8, heavy: third }); if (third && this.has('ada22')) this.stagger(f, 1); } if (hs.length) this.addPip(); if (third && this.has('ada23')) { const s: Shape = { k: 'lane', x: p.x, z: p.z, a: p.face, len: 5, w: 1.8 }; this.ev({ k: 'wavefront', x: p.x, z: p.z, a: p.face, len: 5 }); for (const f of this.foes) if (!f.dead && !f.hidden && inShape(s, f.x, f.z, f.r)) this.hit(f, 0.6, { knock: 1 }); } }
    else if (h === 'ren') { const wide = p.wake && this.has('ren32'), hs = this.arcFoes(b.range! * (wide ? 1.3 : 1), wide ? 150 : b.half!); p.wake = false; for (const f of hs) { this.hit(f, 1, { basic: true, knock: 1.2 }); this.bleed(f, 1); } if (hs.length) this.addPip(); if (p.prime) { p.prime = false; const h2 = this.arcFoes(b.range! * 1.15, 90); this.ev({ k: 'primecut', x: p.x, z: p.z, a: p.face }); for (const f of h2) this.hit(f, 1.2, { knock: 1.4, heavy: true }); } }
    else if (h === 'kit') this.shoot('arrow', p.face, 1, { pip: true, pierce: this.has('kit11') ? 1 : 0, mark: true, target: this.assist ? this.pick(b.range!, b.half!) : null });
    else { p.shots++; this.shoot('spark', p.face, p.shield && this.has('sera32') ? 1.25 : 1, { pip: true, fork: this.has('sera21') && p.shots % 3 === 0, target: this.assist ? this.pick(b.range!, b.half!) : null }); if (this.stats.relics.has('smallvoices') && p.shots % 4 === 0) this.addPip(); }
  }
  shoot(k: Shot['k'], a: number, pct: number, o: Partial<Shot> = {}) { const p = this.p, x = o.sx ?? p.x + Math.cos(a) * 0.45, z = o.sz ?? p.z + Math.sin(a) * 0.45; this.shots.push({ id: this.ids++, k, x, z, px: x, pz: z, a, speed: k === 'arrow' ? 17 : k === 'return' ? 15 : 12, left: k === 'arrow' ? this.hd.basic.range! + 1.5 : k === 'return' ? 7 : 9, pct, pierce: 0, hit: new Set(), pip: false, sx: x, sz: z, target: null, bounce: 0, trap: false, fork: false, dead: false, mark: false, ...o }); this.ev({ k: 'shoot', x, z, a, what: k }); }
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
  castFin(c: Cast): boolean {
    const p = this.p, h = this.stats.hero, d = this.hd.fin, cost = this.finCost(); if (p.act === 'dead' || p.act === 'dodge' || p.pips < cost) return false;
    p.pips -= cost; p.finUsed = true; p.fired = true; this.note('fin'); p.act = 'fin'; p.t = 0; p.block = null; this.ev({ k: 'pip', n: p.pips }); if (this.stats.relics.has('endpiece')) this.heal(0.04, 'endpiece');
    if (h === 'ada') { p.dur = 0.72; const R = 3.3 * (this.has('ada31') ? 1.3 : 1), peal = (pct: number) => { const q = this.p; this.ev({ k: 'shock', x: q.x, z: q.z, r: R, look: 'peal' }); for (const f of this.within(q.x, q.z, R)) { this.hit(f, pct, { knock: this.has('ada33') ? 0 : 3.6, heavy: true }); if (this.has('ada32')) this.slowFoe(f, 0.3, 3); } }; this.after(0.34, () => { peal(2.4); if (this.has('ada33')) { for (const f of this.within(this.p.x, this.p.z, R * 1.15)) if (f.rank !== 'boss' && f.rank !== 'object') { const a = Math.atan2(this.p.z - f.z, this.p.x - f.x), k = Math.max(0, Math.hypot(f.x - this.p.x, f.z - this.p.z) - 1.1); f.vx = Math.cos(a) * k * 7; f.vz = Math.sin(a) * k * 7; } this.after(0.38, () => peal(1.2)); } if (this.stats.relics.has('bellfounder')) this.after(0.55, () => peal(1.2)); }); }
    else if (h === 'kit') { let a = p.face; if (c.aim) a = Math.atan2(c.aim.z, c.aim.x); else { const f = this.pick(d.reach!, 110); if (f) a = Math.atan2(f.z - p.z, f.x - p.x); } p.face = a; p.dur = 0.62; const vol = (k: number) => { for (let i = -2; i <= 2; i++) this.shoot('arrow', this.p.face + i * 6 * RAD, 0.55 * k, { pierce: this.has('kit11') ? 1 : 0, trap: k === 1 && i === 0 && this.has('kit33'), mark: false }); }; this.after(0.3, () => { vol(1); if (this.stats.relics.has('secondthought')) this.after(0.5, () => vol(0.5)); }); }
    else if (h === 'sera') { const [x, z] = this.point(c, d.reach!); p.face = Math.atan2(z - p.z, x - p.x); p.dur = 0.66; if (this.has('sera31')) { p.shield = { hp: Math.round(this.stats.maxHp * 0.08), t: 3 }; this.ev({ k: 'shield', x: p.x, z: p.z }); } this.after(0.32, () => { const R = d.radius!, pools = this.zones.filter(q => q.k === 'pool' && !q.dead); this.ev({ k: 'shock', x, z, r: R, look: 'flare' }); for (const f of this.within(x, z, R)) this.hit(f, 1.8 + (pools.some(q => Math.hypot(q.x - f.x, q.z - f.z) <= q.r + f.r) ? 0.9 : 0), { x, z, knock: 2.6, heavy: true }); if (this.has('sera23')) { const near = this.foes.filter(f => !f.dead && !f.hidden && f.st !== 'spawn' && Math.hypot(f.x - x, f.z - z) < 7).sort((q, r) => Math.hypot(q.x - x, q.z - z) - Math.hypot(r.x - x, r.z - z)); if (near.length) for (let i = 0; i < 3; i++) { const f = near[i % near.length], a = Math.atan2(f.z - z, f.x - x) + (i - 1) * 0.5; this.shoot('fork', a, 0.65, { sx: x, sz: z, x, z, px: x, pz: z, target: f, left: 9 }); } } if (this.stats.relics.has('borrowedlight')) this.zone('pool', x, z, 1.4, 2, this.groupN++); }); }
    else { p.dur = 0.6; const f0 = this.nearest(3); if (f0) p.face = Math.atan2(f0.z - p.z, f0.x - p.x); this.after(0.24, () => { const q = this.p, R = 2.5, hs = this.within(q.x, q.z, R); let five = false, tot = 0, most = 0; this.ev({ k: 'shock', x: q.x, z: q.z, r: R, look: 'reap' }); const spread: [Foe, number][] = []; for (const f of hs) { const n = f.bleed.n; if (n >= 5) five = true; tot += n; most = Math.max(most, n); f.bleed.n = 0; f.bleed.t = 0; if (n && this.has('ren23')) spread.push([f, n]); this.hit(f, 1.4 + 0.45 * n, { knock: 2.4, heavy: true }); } for (const [f, n] of spread) for (const g of this.within(f.x, f.z, 3.5)) if (g !== f && !g.dead) this.bleed(g, n); if (five && this.has('ren13')) { q.charges = this.slips(); q.cdTech = 0; this.ev({ k: 'reset', x: q.x, z: q.z }); } if (this.stats.relics.has('lastboat') && tot) this.heal(Math.min(0.15, 0.03 * most), 'lastboat'); }); }
    this.ev({ k: 'cast', skill: 'fin', x: p.x, z: p.z, a: p.face }); return true;
  }
  zone(k: Zone['k'], x: number, z: number, r: number, life: number, group = 0) { this.zones.push({ id: this.ids++, k, x, z, r, t: 0, life, tick: k === 'pool' ? 0.5 : 0.25, group, arm: 0, dead: false }); this.ev({ k: 'zone', what: k, x, z, r }); }
  snare(x: number, z: number) { this.zone('snare', x, z, this.hd.tech.radius! * (this.has('kit31') ? 1.4 : 1), 5); }
  private dodge(i: Intent) { const p = this.p; if (p.cdDodge > 0 || p.act === 'dead' || p.act === 'dodge' || this.hold > 0) return; const m = Math.hypot(i.mx, i.mz), a = m > 0.2 ? Math.atan2(i.mz, i.mx) : p.face; p.act = 'dodge'; p.t = 0; p.dur = T.dodge.time; p.block = null; p.fired = true; p.inv = T.dodge.invuln; p.cdDodge = T.dodge.cooldown - (this.stats.relics.has('wetfooted') ? 0.3 : 0); const v = T.dodge.distance / T.dodge.time; p.dx = Math.cos(a) * v; p.dz = Math.sin(a) * v; p.face = a; if (this.has('ren31')) p.haste = 2; if (this.has('ren32')) p.wake = true; if (this.stats.memory === 'blueprint') { p.armourT = 2; this.ev({ k: 'armour', x: p.x, z: p.z }); } if (this.stats.memory === 'seed') { this.zone('thorns', p.x, p.z, 1.15, 2, this.groupN); this.after(T.dodge.time, () => this.zone('thorns', this.p.x, this.p.z, 1.15, 2, this.groupN++)); } this.ev({ k: 'dodge', x: p.x, z: p.z, a }); }

  // ---------------------------------------------------------------- the step
  step(i: Intent) {
    if (this.freeze) return; const p = this.p; this.t += DT; this.tick++; p.px = p.x; p.pz = p.z; for (const f of this.foes) { f.px = f.x; f.pz = f.z; } for (const s of this.shots) { s.px = s.x; s.pz = s.z; } this.pip.px = this.pip.x; this.pip.pz = this.pip.z;
    p.t += DT; p.since += DT; p.inv = Math.max(0, p.inv - DT); p.grace = Math.max(0, p.grace - DT); p.cdDodge = Math.max(0, p.cdDodge - DT); p.haste = Math.max(0, p.haste - DT); p.armourT = Math.max(0, p.armourT - DT); p.flash = Math.max(0, p.flash - DT); this.hold = Math.max(0, this.hold - DT);
    if (p.cdTech > 0) { p.cdTech = Math.max(0, p.cdTech - DT); if (p.cdTech === 0 && this.stats.hero === 'ren') { p.charges++; if (p.charges < this.slips()) p.cdTech = this.hd.tech.cooldown!; } if (p.cdTech === 0) this.ev({ k: 'ready' }); }
    if (p.block) { p.block.t += DT; if (p.block.t >= p.block.dur) p.block = null; }
    if (p.shield) { p.shield.t -= DT; if (p.shield.t <= 0) { p.shield = null; this.ev({ k: 'shieldend', x: p.x, z: p.z }); if (this.has('sera33')) { this.ev({ k: 'shock', x: p.x, z: p.z, r: 2.6, look: 'vesper' }); for (const f of this.within(p.x, p.z, 2.6)) this.hit(f, 1.8, { knock: 3, heavy: true }); } } }
    if (p.act !== 'dead') this.act(i); for (const t of this.timers.slice()) { t.t -= DT; if (t.t <= 1e-9) { this.timers.splice(this.timers.indexOf(t), 1); if (p.act !== 'dead') t.f(); } }
    if (this.tick % 14 === 0 && this.foes.some(f => !f.dead && f.awake)) this.level.updateFlow(p.x, p.z); this.stepShots(); this.stepZones(); this.stepFoes(); this.stepHazards(); this.stepPip(); this.stepStations(); this.checkClear();
  }
  private act(i: Intent) {
    const p = this.p, m = Math.min(1, Math.hypot(i.mx, i.mz)), dir = m > 0.05 ? Math.atan2(i.mz, i.mx) : p.face;
    if (i.dodge) this.dodge(i); if (i.tech) { if (!this.castTech(i.tech)) this.ev({ k: 'denied', skill: 'tech' }); } if (i.fin) { if (!this.castFin(i.fin)) this.ev({ k: 'denied', skill: 'fin' }); }
    if (p.act === 'basic') { if (!p.fired && p.t >= 0.17) { p.fired = true; this.fireBasic(); } if (p.t >= p.dur - 1e-9) { if (i.attack && this.hold <= 0) this.startBasic(); else { p.act = 'idle'; p.t = 0; } } }
    else if (p.act !== 'idle' && p.act !== 'run') { if (p.t >= p.dur) { p.act = 'idle'; p.t = 0; } }
    if ((p.act === 'idle' || p.act === 'run') && i.attack && p.since >= T.basicInterval - 1e-9) this.startBasic();
    let v = T.move.speed * (1 + this.stats.speed / 100) * (p.haste > 0 ? 1.2 : 1), vx = 0, vz = 0;
    if (p.act === 'dodge') { vx = p.dx; vz = p.dz; } else if (p.act === 'tech' && this.stats.hero === 'ren') { if (p.t < 0.18) { vx = p.dx; vz = p.dz; } }
    else if (this.hold <= 0) { if (p.act === 'basic') v *= T.move.attackMul; else if (p.act === 'fin') v *= 0.12; else if (p.act === 'tech') v *= 0.35; else if (i.aim) v *= T.move.aimMul; if (m > 0.05) { vx = Math.cos(dir) * v * m; vz = Math.sin(dir) * v * m; } }
    if (i.aim && (p.act === 'idle' || p.act === 'run') && Math.hypot(i.aim.x, i.aim.z) > 0.3) p.face = turn(p.face, Math.atan2(i.aim.z, i.aim.x), 0.35); else if ((p.act === 'idle' || p.act === 'run') && m > 0.05) p.face = turn(p.face, dir, 0.3);
    if (p.act === 'idle' && m > 0.05) { p.act = 'run'; p.t = 0; } else if (p.act === 'run' && m <= 0.05) { p.act = 'idle'; p.t = 0; }
    if (vx || vz) { const ox = p.x, oz = p.z; [p.x, p.z] = this.level.resolve(p.x + vx * DT, p.z + vz * DT, T.move.radius, p.x, p.z); p.steps += Math.hypot(p.x - ox, p.z - oz); } p.spd = Math.hypot(p.x - p.px, p.z - p.pz) / DT;
    for (const f of this.foes) if (!f.dead && !f.hidden && !f.def.fly && p.act !== 'dodge' && !(p.act === 'tech' && this.stats.hero === 'ren')) { const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz), r = f.r + 0.26; if (d < r && d > 1e-4) [p.x, p.z] = this.level.resolve(p.x + dx / d * (r - d) * 0.5, p.z + dz / d * (r - d) * 0.5, T.move.radius, p.x, p.z); }
  }
  private stepShots() {
    for (const s of this.shots) { if (s.target && !s.target.dead && s.k !== 'return') s.a = turn(s.a, Math.atan2(s.target.z - s.z, s.target.x - s.x), s.k === 'fork' ? 0.2 : 0.045); const st = s.speed * DT; s.x += Math.cos(s.a) * st; s.z += Math.sin(s.a) * st; s.left -= st;
      for (const f of this.foes) { if (f.dead || f.hidden || f.st === 'spawn' || s.hit.has(f.id) || Math.hypot(f.x - s.x, f.z - s.z) > f.r + 0.28) continue; s.hit.add(f.id); const marked = f.mark.t > 0; this.hit(f, s.pct, { basic: s.pip, x: s.sx, z: s.sz, k: s.k === 'return' ? 'return' : s.k === 'arrow' ? 'arrow' : 'spark', knock: 1.1 }); if (s.pip) { s.pip = false; this.addPip(); }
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
    if (q.busy > 0) { const f = q.target!, a = Math.atan2(f.z - q.z, f.x - q.x), s = this.reachOf(f) * Math.min(1, DT / q.busy); q.face = a; q.x += Math.cos(a) * s; q.z += Math.sin(a) * s; q.moving = true; q.v = 3; q.busy -= DT; if (q.busy <= 0) { this.hit(f, q.pct, { dot: true }); this.ev({ k: 'bite', x: f.x, z: f.z }); if (this.stats.relics.has('pipsribbon')) this.slowFoe(f, 0.3, 2); q.target = null; q.rest = 0.18; const n = q.next.shift(); if (n) this.dash(n); } return; }
    if (q.rest > 0) { q.rest -= DT; q.moving = false; q.v = 0; return; }
    const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d > 1.8) q.moving = true; else if (d < 1.15) { q.moving = false; q.v = 0; } if (!q.moving) return;
    q.v += clamp(clamp((d - 0.95) * 3.6, 0.8, d > 6 ? 7.5 : 5.2) - q.v, -20 * DT, 12 * DT); q.face = Math.atan2(dz, dx); const x = q.x + dx / d * q.v * DT, z = q.z + dz / d * q.v * DT; [q.x, q.z] = d < 5 && this.level.dist(q.x, q.z) > 0.12 ? this.level.resolve(x, z, 0.12, q.x, q.z) : [x, z];
  }
  private stepZones() {
    const done = new Set<string>(); for (const z of this.zones) { z.t += DT; if (z.t >= z.life) { z.dead = true; continue; }
      if (z.k === 'snare') { z.arm += DT; const hs = this.within(z.x, z.z, z.r); if (hs.length && z.arm > 0.05) { this.ev({ k: 'snap', x: z.x, z: z.z, r: z.r }); for (const f of hs) { this.rootFoe(f, 2); if (this.has('kit32')) this.hit(f, 0.8, { x: z.x, z: z.z, knock: 0 }); } z.dead = true; } continue; }
      if (z.k === 'pool' && this.has('sera12')) for (const f of this.within(z.x, z.z, z.r)) this.slowFoe(f, 0.3, 0.2); z.tick -= DT; if (z.tick <= 1e-9) { z.tick += z.k === 'pool' ? 1 : 0.5; const pct = z.k === 'pool' ? 0.45 : 0.15; for (const f of this.within(z.x, z.z, z.r)) { const key = `${z.k}${z.group}:${f.id}:${this.tick}`; if (done.has(key)) continue; done.add(key); this.hit(f, pct, { dot: true }); } } }
    this.zones = this.zones.filter(z => !z.dead);
  }
  private stepFoes() {
    for (const f of this.foes) { f.t += DT; f.flash = Math.max(0, f.flash - DT); if (f.dead) { f.deadT += DT; continue; } f.expose = Math.max(0, f.expose - DT); f.root = Math.max(0, f.root - DT); f.slow.t = Math.max(0, f.slow.t - DT); if (f.slow.t === 0) f.slow.p = 0; for (const k in f.cds) f.cds[k] = Math.max(0, f.cds[k] - DT); f.moving = false;
      if (f.mark.t > 0) { f.mark.t = Math.max(0, f.mark.t - DT); if (this.has('kit23')) { f.mark.bite -= DT; if (f.mark.bite <= 0 && f.mark.t > 0) { f.mark.bite += 1.5; this.bite(f); } } }
      if (f.bleed.n > 0) { f.bleed.t -= DT; f.bleed.tick -= DT; if (f.bleed.tick <= 1e-9) { f.bleed.tick += 1; this.hit(f, (this.has('ren22') ? 0.15 : 0.1) * f.bleed.n, { dot: true }); if (f.dead) continue; } if (f.bleed.t <= 0) f.bleed.n = 0; }
      if (f.vx || f.vz) { const [x, z] = this.level.resolve(f.x + f.vx * DT, f.z + f.vz * DT, f.r, f.x, f.z); f.x = x; f.z = z; f.vx *= 0.84; f.vz *= 0.84; if (Math.hypot(f.vx, f.vz) < 0.05) f.vx = f.vz = 0; }
      if (f.stagger > 0) { f.stagger -= DT; if (f.stagger <= 0) f.st = 'chase'; continue; } f.ai?.next(); }
    const live = this.foes.filter(f => !f.dead && !f.hidden && f.rank !== 'object'); for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) { const p = live[a], q = live[b], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.01, r = (p.r + q.r) * 1.15; if (d < r) { const k = (r - d) * 0.25, mp = p.rank === 'boss' ? 0 : 1, mq = q.rank === 'boss' ? 0 : 1; if (mp) [p.x, p.z] = this.level.resolve(p.x - dx / d * k, p.z - dz / d * k, p.r * 0.8, p.x, p.z); if (mq) [q.x, q.z] = this.level.resolve(q.x + dx / d * k, q.z + dz / d * k, q.r * 0.8, q.x, q.z); } }
  }
  private stepHazards() {
    const p = this.p; for (const h of this.hazards) { if (h.dead) continue; h.t += DT; if (h.t < h.warn) continue; const s = h.shape, on = h.t - h.warn;
      if (h.kind === 'zone') { if (h.cycle) { const c = on % (h.cycle * 2); if (c >= h.cycle) { h.active = 0; continue; } h.active = 1; } else if (on >= h.life) { h.dead = true; continue; } h.tick -= DT; if (h.tick <= 0 && inShape(s, p.x, p.z) && p.inv <= 0) { h.tick = 0.5; this.hurt(h.dmg * 0.5, s.x, s.z, { dot: true }); } continue; }
      if (h.kind === 'rush' && s.k === 'lane') { if (h.sweep > 0) { h.pos += h.sweep * DT; const u = (p.x - s.x) * Math.cos(s.a) + (p.z - s.z) * Math.sin(s.a); if (!h.hit && !h.harmless && inShape(s, p.x, p.z) && u >= h.pos - 1.1 && u <= h.pos + 0.7) { h.hit = true; this.hurt(h.dmg, s.x, s.z, { foe: h.foe, root: h.root }); } if (h.pos >= s.len) h.dead = true; } continue; }
      if (s.k === 'ring') { s.r += h.speed * DT; if (!h.hit && inShape(s, p.x, p.z)) { h.hit = true; this.hurt(h.dmg, s.x, s.z, { foe: h.foe }); } if (s.r > h.max) h.dead = true; continue; }
      if (on < DT * 1.5) { this.ev({ k: 'slam', x: s.k === 'arc' ? s.x + Math.cos(s.a) * s.r * 0.6 : s.x, z: s.k === 'arc' ? s.z + Math.sin(s.a) * s.r * 0.6 : s.z, r: 'r' in s ? s.r : 1, shape: s.k, look: h.look, a: s.k === 'arc' ? s.a : 0, half: s.k === 'arc' ? s.half : 0, ox: s.x, oz: s.z }); if (h.leaves) this.hazards.push(this.mkHazard({ shape: { k: 'circle', x: s.x, z: s.z, r: h.leaves.r }, kind: 'zone', warn: 0, life: h.leaves.time, dmg: h.leaves.dps, look: h.look })); }
      if (!h.hit && !h.harmless && inShape(s, p.x, p.z)) { h.hit = true; this.hurt(h.dmg, s.x, s.z, { foe: h.foe, root: h.root }); } if (on >= h.active) h.dead = true; }
    this.hazards = this.hazards.filter(h => !h.dead);
  }
  private stepStations() { const p = this.p; for (const s of this.stations) { if (s.done || s.hidden) { s.on = false; continue; } const need = s.def.kind === 'desk' ? this.carry === s.def.page : s.def.kind === 'page' ? this.carry === null : true; s.on = p.act !== 'dead' && need && Math.hypot(p.x - s.def.at[0], p.z - s.def.at[1]) <= s.def.r; if (s.on && p.act !== 'hurt') { s.prog += DT; if (Math.floor(s.prog * 4) !== Math.floor((s.prog - DT) * 4)) this.ev({ k: 'crank', x: s.def.at[0], z: s.def.at[1], what: s.def.kind }); if (s.prog >= s.def.time) { s.done = true; if (s.def.kind === 'page') this.carry = s.def.page ?? 0; if (s.def.kind === 'desk') this.carry = null; this.ev({ k: 'station', id: s.def.id, what: s.def.kind, x: s.def.at[0], z: s.def.at[1] }); if (s.def.wave !== undefined) this.spawnWave(s.def.wave); } } else s.prog = Math.max(0, s.prog - DT * 0.8); } }
  private checkClear() { if (this.cleared || this.p.act === 'dead') return; if (this.foes.some(f => !f.dead && f.rank !== 'object')) return; const next = (this.def.spawns ?? []).some(s => (s.w ?? 0) === this.wave + 1) && !this.stations.some(s => s.def.wave === this.wave + 1); if (next) { this.spawnWave(this.wave + 1); return; } if (this.stations.some(s => !s.done)) return; this.cleared = true; this.hazards.forEach(h => { if (h.look !== 'vent') h.dead = true; }); this.ev({ k: 'clear', x: this.p.x, z: this.p.z }); }
}

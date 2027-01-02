// The walk into town that every new story starts with. Seven short lessons stand along the lane, and most keep a gate shut until they have been done.
// What she is asked to do goes by her own moves, so the words and the signs of success are different for each of the four.
import S from '../data/story.json' with { type: 'json' };
import { inShape } from '../core/util.ts';
import type { LessonDef, LessonId, RoomDef } from './level.ts';
import type { HeroId } from './types.ts';
import type { Ev, Foe, World } from './world.ts';

type Move = 'attack' | 'dodge' | 'tech' | 'fin';
/** What the card on screen says now. */
export interface Lesson { id: LessonId; /** the button to press next */ btn: Move | null; title: string; text: string; /** how it is done on a keyboard, where that is different */ keys?: string; /** something smaller to know */ note?: string; /** what goes through her mind as she sets out */ thought?: string; have: number; need: number; /** the thing itself has been done; only the clearing up is left */ did: boolean }
type Each = string | Record<HeroId, string>;
interface Words { title: Each; text: Each; keys?: string; note?: string; /** once it has been tried and nothing came of it */ miss?: Each; /** once the diamonds are lit */ ready?: Each; then?: string }
const T = S.lane as unknown as Record<LessonId, Words> & { goal: string; thought: Record<HeroId, string> }, per = (v: Each | undefined, h: HeroId): string => (typeof v === 'string' ? v : v?.[h] ?? '');
const BTN: Record<LessonId, Move | null> = { walk: null, attack: 'attack', fight: 'attack', dodge: 'dodge', tech: 'tech', fin: 'fin', town: null };
/** The sign that a skill has done what it is for: a blow stopped, somebody pinned, somebody standing in the pool, somebody crossed. */
const SIGN: Record<HeroId, (e: Ev, w: World) => boolean> = {
  ada: e => e.k === 'block' || e.k === 'perfect', kit: e => e.k === 'root', ren: e => e.k === 'slip',
  sera: (e, w) => e.k === 'hit' && w.zones.some(z => z.k === 'pool' && !z.dead && Math.hypot(z.x - e.x!, z.z - e.z!) < z.r + 0.4),
};
/** How many barrels make a way through. */
const GAP = 3;

export class Lane {
  /** which lesson it is */ n = 0; did = false; done = false; private near = false; private have = 0; private size = 1; private miss = false; private tried = -1; private charged = false; private from: [number, number]; private wait = 0; private again = 0; private list: LessonDef[]; private hero: HeroId;
  constructor(def: RoomDef, hero: HeroId, w: World) { this.list = def.lessons!; this.hero = hero; this.from = [w.p.x, w.p.z]; w.mercy = 0.35; }
  get def(): LessonDef { return this.list[Math.min(this.n, this.list.length - 1)]; }
  /** The card: what it is called, what to do, and how much of it is done. */
  get now(): Lesson {
    const d = this.def, L = T[d.id], h = this.hero, tally = d.id === 'attack' || d.id === 'fight', b = BTN[d.id], text = this.did && L.then ? L.then : this.charged && L.ready ? L.ready : this.miss && L.miss ? L.miss : L.text;
    return { id: d.id, btn: b && (this.did || (b === 'fin' && !this.charged)) ? 'attack' : b, title: per(L.title, h), text: per(text, h), keys: L.keys, note: L.note, thought: d.id === 'walk' ? T.thought[h] : undefined, have: tally ? this.have : this.did ? 1 : 0, need: tally ? this.size : 1, did: this.did };
  }
  /** Where the gold arrow points: to the next lesson, and while one is going on, to whoever is left. */
  guide(w: World) { const d = this.def, f = this.near ? this.foes(w)[0] : undefined; return f ? { x: f.x, z: f.z, k: 'foe' as const, label: 'Enemies ahead' } : { x: d.at[0], z: d.at[1], k: 'go' as const, label: per(T[d.id].title, this.hero) }; }
  private foes(w: World): Foe[] { const wave = this.def.wave; return w.foes.filter(f => !f.dead && f.rank !== 'object' && f.wave === wave).sort((a, b) => Math.hypot(a.x - w.p.x, a.z - w.p.z) - Math.hypot(b.x - w.p.x, b.z - w.p.z)); }

  /** Listens to what has just happened, then decides whether that was it. Called once a tick. */
  step(w: World, events: Ev[], dt = 1 / 60): void {
    if (this.done) return; const d = this.def, p = w.p; if (this.wait > 0) { this.wait -= dt; return; } const off = Math.hypot(p.x - d.at[0], p.z - d.at[1]);
    if (d.id === 'walk') { if (Math.hypot(p.x - this.from[0], p.z - this.from[1]) > 5.5) this.next(w); return; }
    if (d.id === 'attack') { const gone = w.foes.filter(f => f.def.breaks && f.dead).length; this.size = GAP; this.have = Math.min(GAP, gone); if (gone >= GAP || p.z < d.at[1] - 3.2) this.next(w); return; }
    if (d.id === 'town') { if (off < 1.5) this.done = true; return; }
    if (!this.near) { if (off > (d.r ?? 8.4)) return; this.near = true; if (d.wave) w.spawnWave(d.wave); }
    const left = this.foes(w); this.size = w.def.spawns!.filter(s => s.w === d.wave).length; this.have = Math.max(0, this.size - left.length);
    if (d.id === 'fight') { if (!left.length) this.next(w); return; }
    this.charged = d.id === 'fin' && p.pips >= w.finCost(); if (!this.did) this.watch(w, events, d.id); /* a skill comes back sooner while she is getting the hang of it */ if (d.id === 'tech' && !this.did) p.cdTech = Math.min(p.cdTech, 1.4);
    /* nobody goes down for good before the thing has been tried: the one it is practised on gets his breath back, and when a crowd runs out more of them come */
    if (!this.did) { for (const f of left) if (f.k === 'picker') f.hp = Math.max(f.hp, f.maxHp * 0.5); if (left.length < (d.id === 'dodge' ? 1 : 2)) { this.again += dt; if (this.again > 1.1) { this.again = 0; this.more(w); } } else this.again = 0; }
    else if (!left.length) this.next(w);
  }
  /** Whether what she was asked to do has just worked, or been tried and come to nothing. */
  private watch(w: World, events: Ev[], id: LessonId) {
    for (const e of events) {
      if (id === 'dodge') { if (e.k === 'evade' || (e.k === 'dodge' && this.warned(w))) { this.did = true; return; } if (e.k === 'dodge') this.miss = true; }
      else if (id === 'fin') { if (e.k === 'cast' && e.skill === 'fin') { this.did = true; return; } }
      else if (SIGN[this.hero](e, w)) { this.did = true; return; } else if (e.k === 'cast' && e.skill === 'tech') this.tried = w.t;
    }
    if (this.tried >= 0 && w.t - this.tried > (this.hero === 'ada' ? 0.9 : 3)) { this.miss = true; this.tried = -1; }
  }
  /** A blow is about to land on her, or only just beside her. */
  private warned(w: World) { const p = w.p; return w.hazards.some(h => !h.dead && !h.harmless && inShape(h.shape, p.x, p.z, 1)); }
  /** Another lot of the same, where there is room for them. They are only here to practise on, so nothing is paid for them. */
  private more(w: World) { const d = this.def; for (const s of w.def.spawns!.filter(s => s.w === d.wave).slice(0, 3)) { const a = w.rng.next() * 6.28, f = w.spawn(s.k, d.at[0] + Math.cos(a) * 3.4, d.at[1] + Math.sin(a) * 3.4, '', '', d.wave!); f.awake = true; } }
  private next(w: World) { const d = this.def, g = d.gate && w.gates.find(g => g.def.id === d.gate); if (g) w.swing(g, true); if (w.p.hp < w.stats.maxHp) w.heal(1, 'lane'); w.ev({ k: 'lesson', id: d.id, x: w.p.x, z: w.p.z }); this.n++; this.did = this.near = this.miss = this.charged = false; this.tried = -1; this.have = 0; this.size = 1; this.wait = 0.35; }
}

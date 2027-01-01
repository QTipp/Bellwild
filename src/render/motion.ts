// Decides what each character is doing by reading the simulation, and asks the supplied player which frame that is.
// Frames are only ever chosen here. Nothing is moved, turned, stretched or blended, and nothing here can cause a hit.
import '../../art/animations/player.js';
import PACK from '../../art/animations/manifest.json' with { type: 'json' };
import FOOT from '../../art/footwork/diagonal-runs.json' with { type: 'json' };
import LINK from '../data/animations.json' with { type: 'json' };
import type { Foe, Player as Hero, World } from '../sim/world.ts';

export type Dir = 's' | 'sw' | 'w' | 'nw' | 'n' | 'ne' | 'e' | 'se';
export interface Clip { ms: number[]; total: number; loop: boolean; cueFrame?: number; cueMs?: number; cue?: string; views: Record<string, { file: string; row: number }> }
export interface Actor { name: string; kind: string; group: string; pivot: [number, number]; cell: number; clips: Record<string, Clip>; moves?: Record<string, string> }
/** One frame, ready to draw: which sheet, which cell, and where the feet are inside it. */
export interface Frame { file: string; view: Dir; frame: number; sx: number; sy: number; size: number; pivot: [number, number]; ended: boolean }
interface Player { facing(dx: number, dy: number, previous?: Dir): Dir; resolve(a: Actor, key: string, d: Dir): Dir; sample(a: Actor, key: string, d: Dir, elapsedMs: number, durationMs?: number, loop?: boolean): Frame; sampleNamed(data: typeof PACK, name: string, ms: number, length?: number): Frame; draw(ctx: CanvasRenderingContext2D, img: CanvasImageSource, s: Frame, x: number, y: number, scale?: number): void; cueTime(a: Actor, key: string, length?: number): number | null }
/** The supplied player, unchanged. */
export const PLAYER = (globalThis as unknown as { Bellwild: Player }).Bellwild;
export const DIRS = PACK.directions as Dir[], ACTORS = PACK.actors as unknown as Record<string, Actor>;

export const packId = (id: string) => (LINK.actors as Record<string, string>)[id] ?? id;
export const actor = (id: string) => ACTORS[packId(id)];
export const clip = (id: string, key: string) => actor(id).clips[key];
interface Stride { file: string; pivot: [number, number]; frames: { x: number; y: number; w: number }[] }
/** The supplied diagonal runs: twelve drawings each for four heroes and four headings. They come before the pack's own run; everything else falls back to the pack. */
export const stride = (id: string, d: Dir): Stride | undefined => (FOOT.sequences as unknown as Record<string, Stride>)[`${id}.run.${d}`];
/** Screen pixels one full diagonal stride covers, from one landing of the right boot to the next. */
export const DIAGONAL = FOOT.stridePx;
export const frame = (id: string, key: string, d: Dir, ms: number, length?: number): Frame => {
  const q = key === 'run' ? stride(id, d) : undefined; if (!q) return PLAYER.sample(actor(id), key, d, ms, length);
  const n = q.frames.length, i = Math.floor(Math.max(0, ms) / (length ?? FOOT.defaultCycleMs) * n + 0.5) % n, f = q.frames[i]; return { file: q.file, view: d, frame: i, sx: f.x, sy: f.y, size: f.w, pivot: q.pivot, ended: false };
};
/** Every sheet a character needs, or only those for some of its clips. */
export const sheets = (id: string, keys?: string[]): string[] => [...new Set((keys ?? Object.keys(actor(id).clips)).flatMap(k => [...Object.values(clip(id, k).views).map(v => v.file), ...(k === 'run' ? DIRS.flatMap(d => stride(id, d)?.file ?? []) : [])]))];
/** Ground direction to screen direction on the 2:1 view. */
export const project = (dx: number, dz: number): [number, number] => [(dx - dz) * 44, (dx + dz) * 22];
const CENTRE: Record<Dir, number> = Object.fromEntries((PACK.directions as Dir[]).map((d, i) => [d, i * Math.PI / 4])) as Record<Dir, number>;
/** The pack's own eight-way facing, with part of the view's flattening undone first. There are two kinds of diagonal on this view: walls and paths
 *  slope 27 degrees, and a thumb pushed to a corner points 45. Taken as they come, a path lies only four degrees from the line between "sideways" and
 *  "diagonal", so the smallest wobble of the thumb swapped the drawing. Stretched by 1.6, both lie well inside the same diagonal.
 *  Within five degrees of a line it stays with the last direction, so nobody flickers. */
const STRETCH = 1.6;
export function facing(dx: number, dy: number, last: Dir, slack = 0.087): Dir { const y = dy * STRETCH, d = PLAYER.facing(dx, y, last); if (d === last || Math.hypot(dx, dy) < 0.00001) return last; const off = Math.abs(((Math.atan2(-dx, y) - CENTRE[last]) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI); return off < Math.PI / 8 + slack ? last : d; }
/** Fights are drawn from two sides. This picks the one nearest to where the blow is going. */
export const side = (dx: number, last: 'se' | 'sw'): 'se' | 'sw' => (dx < -6 ? 'sw' : dx > 6 ? 'se' : last);
const sideOf = (d: Dir, last: 'se' | 'sw') => (d.includes('w') ? 'sw' : d.includes('e') ? 'se' : last);

/** Time inside a clip for a move that lasts `dur` seconds and takes effect after `hit` seconds: the drawn contact and the real one coincide. */
export function fit(c: Clip, t: number, dur: number, hit?: number): number {
  if (!(dur > 0)) return t * 1000; if (hit === undefined || !c.cueMs) return Math.min(1, t / dur) * c.total;
  return t < hit ? t / hit * c.cueMs : c.cueMs + Math.min(1, (t - hit) / Math.max(0.001, dur - hit)) * (c.total - c.cueMs);
}
export interface Pose { key: string; dir: Dir; ms: number }

// ---------------------------------------------------------------- heroes
export interface HeroState { act: string; t: number; dur: number; /** where she is drawn, on the ground */ at: [number, number]; /** she is covering ground, not pushing at a wall */ going: boolean; /** screen direction: where she is going while she runs, otherwise where she is looking */ look: [number, number] }
/** Reads the hero's state for the picture drawn `a` of the way to the next tick. */
export const seeHero = (p: Hero, a = 0): HeroState => { const go = p.act === 'run' && Math.hypot(p.x - p.px, p.z - p.pz) > 0.001; return { act: p.act, t: p.t + a / 60, dur: p.dur, at: [p.px + (p.x - p.px) * a, p.pz + (p.z - p.pz) * a], going: go, look: go ? project(p.x - p.px, p.z - p.pz) : project(Math.cos(p.face), Math.sin(p.face)) }; };
const MOVE: Record<string, string> = { basic: 'attack', tech: 'technique', fin: 'finisher', dodge: 'dodge', hurt: 'hurt', dead: 'defeat' };
/** Metres one cycle of a straight run covers, so feet don't slide: normal running speed at the pack's own timing. */
export const RUN = 4.3 * 0.432;
// North and south travel half as far on screen. Keep enough cadence for a run.
export const VERTICAL_RUN = RUN / 0.70;
export const straightStride = (dir:Dir) => dir === 'n' || dir === 's' ? VERTICAL_RUN : RUN;
export class HeroMotion {
  dir: Dir = 'se'; private act = ''; private t = 0; private at: [number, number] | null = null; /** where she is in her stride, from 0 to 1, whichever way she runs: the right boot lands at 0 and the left at a half */ private phase = 0; private stuck = 0; private rest = 0; private last: Pose = { key: 'idle', dir: 'se', ms: 0 }; private tail = false; private look: [number, number] = [0, 0];
  /** dt is real time since the last picture, in seconds. */
  pose(id: string, s: HeroState, dt: number): Pose {
    const before = this.act, fresh = before !== s.act || s.t < this.t - 1e-9, dx = this.at ? s.at[0] - this.at[0] : 0, dz = this.at ? s.at[1] - this.at[1] : 0, moved = Math.hypot(dx, dz), key = MOVE[s.act], turned = Math.abs(s.look[0] - this.look[0]) + Math.abs(s.look[1] - this.look[1]) > 0.01; this.act = s.act; this.t = s.t; this.at = s.at; this.look = s.look;
    // she turns to run, to aim, and at the instant a move begins. Mid-move and standing still, she keeps the way she faced
    if (key ? fresh : s.act === 'run' || (before === s.act && turned) || !before) this.dir = facing(s.look[0], s.look[1], this.dir);
    if (key) { this.tail = false; const c = clip(id, key), hit = (LINK.moments as unknown as Record<string, Record<string, number>>)[id]?.[key], ms = key === 'defeat' || key === 'dodge' || key === 'hurt' ? s.t * 1000 : fit(c, s.t, s.dur, hit); return (this.last = { key, dir: this.dir, ms }); }
    // a flinch is a little longer than the moment it stops her for; if she stands still, let it finish
    if (before !== s.act) { this.tail = s.act === 'idle' && this.last.key === 'hurt' && this.last.ms < clip(id, 'hurt').total; if (s.act === 'run') { this.stuck = 0; if (before === 'idle' || !before) this.phase = 0; } else if (!this.tail) this.rest = 0; }
    if (this.tail) { const ms = this.last.ms + dt * 1000; if (ms < clip(id, 'hurt').total) return (this.last = { key: 'hurt', dir: this.dir, ms }); this.tail = false; this.rest = 0; }
    if (s.act === 'run') {
      // one stride for every heading, moved on only by ground she has just covered on foot: never by time, the camera, a dodge, a blow or a change of room
      if (before === 'run' && s.going && moved < 0.6) this.phase = (this.phase + (stride(id, this.dir) ? Math.hypot(...project(dx, dz)) / DIAGONAL : moved / straightStride(this.dir))) % 1;
      // pushing at a wall, the stride waits where it is, and after a moment she stands
      this.stuck = s.going ? 0 : this.stuck + dt; if (this.stuck <= 0.1) { this.rest = 0; return (this.last = { key: 'run', dir: this.dir, ms: this.phase * clip(id, 'run').total }); }
    }
    this.rest += dt * 1000; return (this.last = { key: 'idle', dir: this.dir, ms: this.rest });
  }
}

// ---------------------------------------------------------------- enemies and bosses
export interface FoeState {
  st: string; t: number; dead: boolean; deadT: number; moving: boolean; dist: number; speed: number; boss: boolean;
  /** screen direction of its aim */ look: [number, number];
  /** seconds until its last open warning lands, or null when nothing is being warned */ left: number | null;
  /** its body is crossing the ground as part of the blow */ sweeping: boolean;
  /** it was struck since the last picture: 1 for a blow, 2 for a heavy one */ struck: number;
}
/** Reads an enemy's state. It only looks: its warnings, its timers and its blows all belong to the fight. */
export function seeFoe(w: World, f: Foe, a = 0, dist = 0, struck = 0): FoeState { const own = w.hazards.filter(h => h.foe === f && !h.dead), open = own.filter(h => h.t < h.warn - 1e-9); return { st: f.st, t: f.t, dead: f.dead, deadT: f.deadT + a / 60, moving: f.moving && Math.hypot(f.x - f.px, f.z - f.pz) > 0.001, dist: Math.min(1, dist), speed: f.def.speed || 2, boss: f.rank === 'boss', look: project(Math.cos(f.face), Math.sin(f.face)), left: open.length ? Math.max(0, Math.max(...open.map(h => h.warn - h.t)) - a / 60) : null, sweeping: own.some(h => h.kind === 'rush' && h.sweep > 0 && h.t >= h.warn), struck }; }
const WINDS = new Set(['wind', 'dip']), DOWN = new Set(['stun', 'stagger']), FREE = new Set(['idle', 'chase', 'prowl', 'recover', 'turn', 'enter']);
/** States in which the drawing must not turn to follow the hero. */
export const LOCKED = new Set(['wind', 'dip', 'act', 'recover', 'rush', 'stun', 'stagger', 'toll', 'dead']);
export class FoeMotion {
  dir: Dir; side: 'se' | 'sw' = 'se'; phase: '' | 'windup' | 'strike' = ''; private st = ''; private t = 0; private ms = 0; private rate = 1; private warned = false; private hurt = -1; private sinceHurt = 9; private gait = 0; private rest = 0; private still = 9; private crossing = false;
  constructor(look: [number, number], id = 0) { this.dir = facing(look[0], look[1], 's'); this.side = sideOf(this.dir, side(look[0], 'se')); this.rest = id * 370; }
  /** play is time that passed in the fight; dt is real time since the last picture. Both in seconds. */
  pose(id: string, s: FoeState, play: number, dt: number): Pose {
    const again = s.t < this.t - 1e-9, entered = s.st !== this.st || again, open = s.left !== null, strike = clip(id, 'strike'), contact = strike.cueMs!, begins = !s.dead && ((WINDS.has(s.st) && entered) || (s.st === 'toll' && open && !this.warned)); this.sinceHurt += play;
    if (begins) { this.phase = 'windup'; this.ms = 0; this.hurt = -1; this.side = side(s.look[0], sideOf(this.dir, this.side)); this.dir = facing(s.look[0], s.look[1], this.dir, 0); const w = clip(id, 'windup'); this.rate = Math.max(1, w.total / Math.max(200, (s.left ?? 0.8) * 1000 - contact)); }
    else if (s.moving && !LOCKED.has(s.st) && !s.dead) { this.dir = facing(s.look[0], s.look[1], this.dir); this.side = sideOf(this.dir, this.side); }
    const was = this.st; this.st = s.st; this.t = s.t; this.warned = open; this.still = s.moving ? 0 : this.still + dt; const at = (key: string, ms: number): Pose => ({ key, dir: this.side, ms });
    if (s.dead) { this.phase = ''; return at('defeat', s.deadT * 1000); }
    if (DOWN.has(s.st)) { this.phase = ''; this.hurt = -1; return at('stagger', s.t * 1000); }
    if (this.phase === 'windup') {
      if (!begins) this.ms += play * 1000 * this.rate;
      // the two swing frames before contact play inside the end of the warning, so contact is drawn as the blow lands
      if (open) { if (s.left! * 1000 <= contact) { this.phase = 'strike'; this.ms = contact - s.left! * 1000; } } else if (s.st === 'act' || s.st === 'rush' || s.st === 'toll') { this.phase = 'strike'; this.ms = contact; } else if (!WINDS.has(s.st)) this.phase = '';
      if (this.phase === 'windup') return at('windup', this.ms); if (this.phase === 'strike') return at('strike', this.ms);
    } else if (this.phase === 'strike') {
      const landed = entered && (s.st === 'act' || s.st === 'rush') && was !== s.st, travel = s.st === 'rush' || s.sweeping, a = contact, b = strike.total - strike.ms[strike.ms.length - 1]; this.ms = landed && this.ms < contact ? contact : this.ms + play * 1000;
      if (travel) { if (this.ms >= b) this.ms = a + (this.ms - a) % (b - a); } else if (this.crossing) this.ms = Math.max(this.ms, b); this.crossing = travel; // a rush keeps its stride until it stops, then recovers
      if (this.ms < strike.total && !(s.moving && !LOCKED.has(s.st))) return at('strike', this.ms); this.phase = ''; this.crossing = false; this.rest = 0;
    }
    if (s.struck && FREE.has(s.st) && (s.boss ? s.struck > 1 && this.sinceHurt > 1.6 : this.hurt < 0 || this.hurt > 150)) { this.hurt = 0; this.sinceHurt = 0; }
    if (this.hurt >= 0) { const ms = this.hurt; this.hurt += play * 1000; if (ms < clip(id, 'hurt').total && FREE.has(s.st)) return at('hurt', ms); this.hurt = -1; }
    if (this.still < 0.09 && !s.st.startsWith('spawn')) { const c = clip(id, 'walk'); this.gait += s.dist / Math.max(0.1, s.speed * c.total / 1000) * c.total; return { key: 'walk', dir: this.dir, ms: this.gait }; }
    this.rest += dt * 1000; return { key: 'idle', dir: this.dir, ms: this.rest };
  }
}

// ---------------------------------------------------------------- Pip
export class PipMotion {
  side: 'se' | 'sw' = 'se'; private ms = 0; private key = 'idle'; private still = 0;
  /** busy counts down to the bite the fight has already decided on. */
  pose(s: { moving: boolean; busy: number; dist: number; look: [number, number] }, play: number, dt: number): Pose {
    if (s.moving || s.busy > 0) this.side = side(s.look[0], this.side); const c = (k: string) => clip('pip', k), go = (k: string) => { if (this.key !== k) { this.key = k; this.ms = 0; } }, at = (ms: number): Pose => ({ key: this.key, dir: this.side, ms });
    // a far target is a run first and a leap at the end. He never bounds more than 2.4 times a second, however fast he travels
    const dash = s.busy > LINK.pip.bite + 1e-9; if (dash || (s.moving && s.busy <= 0 && this.key !== 'bite')) { go('run'); this.still = 0; this.ms += Math.min(dt * 2.4, Math.max(dt * 1.2, s.dist / LINK.pip.bound)) * c('run').total; return at(this.ms); }
    if (s.busy > 0) { go('bite'); this.still = 0; this.ms = fit(c('bite'), Math.max(0, LINK.pip.bite - s.busy), 9, LINK.pip.bite); return at(this.ms); }
    if (this.key === 'bite') { this.ms = Math.max(this.ms, c('bite').cueMs!) + play * 1000; if (this.ms < c('bite').total) return at(this.ms); }
    this.still += dt; if (this.still > LINK.pip.naps) { go('sleep'); this.ms += dt * 1000; return at(this.ms); } go('idle'); this.ms += dt * 1000; return at(this.ms);
  }
}

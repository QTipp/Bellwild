// A small yard, half light and half dark, where any enemy performs its real attack. Same simulation, same renderer.
import type { RoomDef } from '../sim/level.ts';
import { ENEMIES, NOOP, World, type Foe } from '../sim/world.ts';
import { newProfile, stats } from '../sim/rules.ts';
import type { HeroId } from '../sim/types.ts';
import { facing, project, type Dir } from '../render/motion.ts';

export const YARD: RoomDef = { id: 'yard', act: 1, name: 'Test yard', biome: 'yard', size: [30, 30], floor: [{ r: [3, 3, 27, 15], t: 'pave' }, { r: [3, 15, 27, 27], t: 'archive' }], props: [], exits: [], start: [15, 15], spawns: [], walls: [], arena: [15, 15, 11], dress: { clean: true, bare: true } } as unknown as RoomDef;
/** Ground angle for each screen direction. */
export const AIM: Record<Dir, number> = { se: 0, s: Math.PI / 4, sw: Math.PI / 2, w: Math.PI * 0.75, nw: Math.PI, n: -Math.PI * 0.75, ne: -Math.PI / 2, e: -Math.PI / 4 };
export class Stage {
  w!: World; foe!: Foe; kind: string; dir: Dir; art: string; hero: HeroId; t = 0; hits = 0; began = -1; struck = -1; /** how many blows have landed: a chief shows both of its own */ private blows = 0; private was = ''; private seed = 5;
  constructor(kind: string, dir: Dir = 'se', art = '', hero: HeroId = 'ada') { this.kind = kind; this.dir = dir; this.art = art; this.hero = hero; this.reset(); }
  reset() {
    const def = ENEMIES[this.kind], a = AIM[this.dir], k = def.attacks?.[0], boss = def.rank === 'boss', chief = def.rank === 'chief', gap = chief ? 2.9 : boss ? (this.kind === 'hart' ? 6.4 : this.kind === 'index' ? 8.4 : 4.2) : k ? Math.min(k.max - 0.2, Math.max(k.min + 0.15, (k.r ?? k.len ?? 2) * 0.72 + (k.lunge ?? 0))) : 2; const cx = 15 - Math.cos(a) * gap * 0.35, cz = 15 - Math.sin(a) * gap * 0.35, p = newProfile(this.hero);
    this.w = new World(YARD, stats(p), { seed: this.seed, at: [cx + Math.cos(a) * (gap + 0.3), cz + Math.sin(a) * (gap + 0.3)], ...(chief ? { sites: [{ id: this.kind, x: cx, z: cz, r: 6.4, area: 'yard' }] } : {}) }); this.w.cleared = false; (this.w as unknown as { noIntro: boolean }).noIntro = true; this.foe = chief ? this.w.foes[0] : this.w.spawn(this.kind, cx, cz); this.foe.data.called = chief; this.blows = 0; this.was = ''; if (this.art) this.foe.art = this.art; this.foe.face = a; this.foe.awake = true; for (const q of def.attacks ?? []) this.foe.cds[q.id] = q === k ? 0 : 99; this.t = 0; this.began = this.struck = -1; this.hits = 0;
  }
  /** One tick. The stand-in hero can't be hurt, so the same attack repeats. */
  step() { const w = this.w; w.p.inv = 0.2; w.step(NOOP); this.t += 1 / 60; for (const e of w.drain()) { if (e.k === 'telegraph' && this.began < 0) this.began = this.t; if (e.k === 'evade') this.hits++; } const st = this.foe.st as string; if ((st === 'act' || st === 'rush') && st !== this.was) this.blows++; this.was = st; if (this.began >= 0 && this.struck < 0 && ['act', 'rush'].includes(st) && this.blows >= (this.foe.rank === 'chief' ? 2 : 1)) this.struck = this.t; if (this.kind === 'bell' && this.began >= 0 && this.struck < 0 && !w.hazards.some(h => !h.dead && h.t < h.warn)) this.struck = this.t; }
  /** Runs quietly up to just before the warning, so the loop starts on the interesting part. */
  cue(lead = 0.5) { const boss = ENEMIES[this.kind].rank === 'boss', run = () => { this.reset(); let n = 0; while (this.began < 0 && n++ < 900) this.step(); return this.began; }; let at = run(); if (boss) for (let q = 1; q < 80; q++) { const f = this.foe.st; if (facing(...project(Math.cos(this.foe.face), Math.sin(this.foe.face)), 's', 0) === this.dir && (f === 'toll' || f === (this.kind === 'foreman' ? 'wind' : 'dip'))) break; this.seed = q; at = run(); } this.reset(); while (this.t < at - lead) this.step(); this.w.drain(); return at; }
  get done() { return this.struck >= 0 && this.t > this.struck + (this.kind === 'hart' || this.kind === 'index' || this.foe.rank === 'chief' ? 0.9 : 0.75); }
}

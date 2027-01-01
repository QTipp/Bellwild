// Enemy and boss behaviour, written as scripts that yield once per tick.
import { RAD, TAU, clamp, turn, wrap, type Shape } from '../core/util.ts';
import { floorIn } from './level.ts';
import { DT, type AtkDef, type Foe, type Hazard, type World } from './world.ts';

export type Script = Generator<void, any, void>;
function* wait(t: number): Script { for (let n = Math.max(1, Math.round(t / DT)); n > 0; n--) yield; }
const toHero = (w: World, f: Foe) => { const dx = w.p.x - f.x, dz = w.p.z - f.z; return { a: Math.atan2(dz, dx), d: Math.hypot(dx, dz) }; };
const pace = (f: Foe) => f.def.speed * (f.root > 0 ? 0 : 1 - (f.slow.t > 0 ? f.slow.p : 0));
function walk(w: World, f: Foe, a: number, v: number) { const s = v * DT; if (s <= 0) return; if (f.def.fly) { const A = w.def.size; f.x = clamp(f.x + Math.cos(a) * s, 1, A[0] - 1); f.z = clamp(f.z + Math.sin(a) * s, 1, A[1] - 1); if (w.level.dist(f.x, f.z) < -0.1 || w.level.dist(f.x, f.z) === 0) { const [dx, dz] = w.level.flowDir(f.x, f.z); f.x += dx * s * 1.5; f.z += dz * s * 1.5; } } else [f.x, f.z] = w.level.resolve(f.x + Math.cos(a) * s, f.z + Math.sin(a) * s, f.r * 0.85, f.x, f.z); f.moving = true; }
/** Straight line when it can see the hero, otherwise the flow field. */
function chase(w: World, f: Foe, v: number) { const { a } = toHero(w, f); if (f.def.fly || w.level.walkLine(f.x, f.z, w.p.x, w.p.z, f.r * 0.6)) { f.face = turn(f.face, a, 0.14); walk(w, f, a, v); } else { const [dx, dz] = w.level.flowDir(f.x, f.z), b = Math.atan2(dz, dx); f.face = turn(f.face, b, 0.14); walk(w, f, b, v); } }
/** Flying enemies cross water to reach the hero, but never back off, circle or swoop to rest beyond the floor, where a hammer can't follow. */
const overFloor = (w: World, x: number, z: number) => floorIn(w.def, x, z) > 0.35;
function drift(w: World, f: Foe, a: number, v: number): boolean { if (f.def.fly && !overFloor(w, f.x + Math.cos(a) * 0.5, f.z + Math.sin(a) * 0.5)) return false; walk(w, f, a, v); return true; }
const gapsOf = (w: World, n: number, half: number) => { const o = w.rng.next() * TAU; return Array.from({ length: n }, (_, i) => ({ a: wrap(o + i * TAU / n), half: half * RAD })); };
const near = (w: World, id: string, x: number, z: number) => { const h = w.def.hint; void h; void id; return Math.hypot(w.p.x - x, w.p.z - z); };

export function AI(w: World, f: Foe, again = false): Script { switch (f.def.boss) { case 'hart': return hart(w, f); case 'foreman': return foreman(w, f); case 'index': return index(w, f); case 'bell': return bell(w, f); } return f.rank === 'object' ? prop(f) : grunt(w, f, again); }
function* prop(f: Foe): Script { f.st = 'object'; for (;;) yield; }

// ---------------------------------------------------------------- regulars and elites
function* grunt(w: World, f: Foe, again: boolean): Script {
  if (!again) { f.st = 'spawn'; yield* wait(0.35 + w.rng.next() * 0.35); f.st = 'idle'; } let side = w.rng.next() < 0.5 ? -1 : 1, mood = 0;
  while (!f.awake) { if (toHero(w, f).d < f.def.aggro) f.awake = true; yield; }
  for (const a of f.def.attacks) f.cds[a.id] ??= a.cd * (0.2 + w.rng.next() * 0.6);
  for (;;) {
    f.st = 'chase'; if (w.p.act === 'dead') { yield; continue; } const { a, d } = toHero(w, f), gap = d - 0.3, busy = w.tokens >= w.maxTokens && f.rank === 'regular';
    const opt = busy ? undefined : f.def.attacks.find(k => (f.cds[k.id] ?? 0) <= 0 && gap >= k.min && gap <= k.max && (f.root <= 0 || k.shape !== 'lane') && (k.shape !== 'lane' || w.level.walkLine(f.x, f.z, w.p.x, w.p.z, 0.2)));
    if (opt) { yield* attack(w, f, opt); continue; }
    if ((mood -= DT) <= 0) { mood = 0.8 + w.rng.next() * 1.4; if (w.rng.next() < 0.35) side = -side; }
    const want = f.def.keep ?? (busy ? 2.9 : 0.9), v = pace(f); f.face = turn(f.face, a, 0.12);
    if (d > want + 0.5 || (f.def.fly && (!overFloor(w, f.x, f.z) || (d > 1.5 && !w.level.walkLine(f.x, f.z, w.p.x, w.p.z, 0.2))))) chase(w, f, v); else if (d < want - 0.6 && f.def.keep) { if (!drift(w, f, a + Math.PI, v * 0.8) && !drift(w, f, a + side * Math.PI / 2, v * 0.8)) side = -side; } else if ((busy || f.def.keep) && !drift(w, f, a + side * Math.PI / 2, v * 0.45)) side = -side; yield;
  }
}
function* attack(w: World, f: Foe, k: AtkDef): Script {
  const reg = f.rank === 'regular'; if (reg) { f.token = true; w.tokens++; } f.st = 'wind'; f.t = 0; f.data.atk = k.id; let a = toHero(w, f).a; f.face = a; const lunge = f.root > 0 ? 0 : k.lunge ?? 0, p = w.p;
  const shape = (): Shape => { const x = f.x + Math.cos(a) * lunge, z = f.z + Math.sin(a) * lunge; if (k.shape === 'arc') return { k: 'arc', x, z, a, r: k.r!, half: k.half! * RAD }; if (k.shape === 'circle') { if (k.at === 'target') return { k: 'circle', x: p.x, z: p.z, r: k.r! }; const o = k.at as number; return { k: 'circle', x: f.x + Math.cos(a) * o, z: f.z + Math.sin(a) * o, r: k.r! }; } if (k.shape === 'lane') { let L = k.len!; while (L > 1 && !(f.def.fly ? overFloor(w, f.x + Math.cos(a) * L, f.z + Math.sin(a) * L) : w.level.walkLine(f.x, f.z, f.x + Math.cos(a) * L, f.z + Math.sin(a) * L, 0.25))) L -= 0.25; return { k: 'lane', x: f.x, z: f.z, a, len: L, w: k.w! }; } return { k: 'ring', x: f.x, z: f.z, r: 0.5, w: k.w!, gaps: gapsOf(w, k.gaps!, k.gapHalf!) }; };
  const kind: Hazard['kind'] = k.shape === 'lane' ? 'rush' : k.shape === 'ring' ? 'pulse' : k.at === 'target' ? 'drop' : k.shape === 'circle' ? 'slam' : 'melee';
  const h = w.threat({ shape: shape(), kind, warn: k.warn, active: k.active ?? 0.1, dmg: k.dmg, foe: f, bound: k.at !== 'target', speed: k.speed ?? 0, max: k.r ?? 0, leaves: k.leaves, look: k.id });
  const n = Math.round(k.warn / DT), track = k.at === 'target' || k.shape === 'ring' ? 0 : Math.round(n * 0.3), step = Math.round(0.16 / DT);
  for (let i = 0; i < n; i++) { if (h.dead) break; if (i < track) { a = turn(a, toHero(w, f).a, 0.09); f.face = a; const s = shape(); Object.assign(h.shape, s); } if (lunge && i >= n - step) walk(w, f, a, lunge / 0.16); yield; }
  f.st = 'act'; f.t = 0; if (k.shape === 'lane' && h.shape.k === 'lane') { h.sweep = k.sweep!; const s = h.shape; while (!h.dead) { const u = Math.min(h.pos, s.len); f.x = s.x + Math.cos(s.a) * u; f.z = s.z + Math.sin(s.a) * u; f.moving = true; yield; } } else yield* wait(0.2);
  f.st = 'recover'; f.t = 0; f.cds[k.id] = k.cd * (0.8 + w.rng.next() * 0.5); if (f.token) { f.token = false; w.tokens--; } yield* wait(k.recover);
}

// ---------------------------------------------------------------- shared boss moves
function laneFrom(w: World, f: Foe, a: number, max: number): { len: number; id?: string } { const A = w.def.arena!, s = w.level.shot(f.x, f.z, a, max, 0.45), c = Math.cos(a), n = Math.sin(a), ox = f.x - A[0], oz = f.z - A[1], b = ox * c + oz * n, q = ox * ox + oz * oz - (A[2] - 0.7) ** 2, edge = -b + Math.sqrt(Math.max(0, b * b - q)); return s.id?.startsWith('pillar') && s.d < edge ? { len: s.d + 0.15, id: s.id } : { len: Math.max(1.5, Math.min(edge, max)) }; }
function* charge(w: World, f: Foe, o: { warn: number; speed: number; w: number; dmg: number; len?: number; harmless?: boolean; a?: number }): Script {
  const a = o.a ?? toHero(w, f).a, L = laneFrom(w, f, a, o.len ?? 30); f.face = a; f.st = 'dip'; f.t = 0; w.ev({ k: 'hush', x: f.x, z: f.z });
  const h = w.threat({ shape: { k: 'lane', x: f.x, z: f.z, a, len: L.len, w: o.w }, kind: 'rush', warn: o.warn, dmg: o.dmg, foe: f, bound: true, harmless: !!o.harmless }), s = h.shape as Extract<Shape, { k: 'lane' }>; yield* wait(o.warn);
  f.st = 'rush'; f.t = 0; h.sweep = o.speed; w.ev({ k: 'rush', x: f.x, z: f.z, a }); while (!h.dead) { const u = Math.min(h.pos, s.len); f.x = s.x + Math.cos(a) * u; f.z = s.z + Math.sin(a) * u; f.moving = true; yield; }
  if (L.id) { const sol = w.level.solids.find(q => q.id === L.id); w.level.remove(L.id); w.ev({ k: 'pillar', id: L.id, x: sol?.x ?? f.x, z: sol?.z ?? f.z }); return true; } return false;
}
function* open(w: World, f: Foe, t: number, why: string): Script { f.expose = t; f.st = 'stun'; f.t = 0; f.data.opens = (f.data.opens ?? 0) + 1; w.ev({ k: 'expose', x: f.x, z: f.z, t, why, foe: f.id }); yield* wait(t); f.st = 'prowl'; f.t = 0; w.ev({ k: 'unexpose', foe: f.id }); }
function* prowl(w: World, f: Foe, t: number, stop: number): Script { f.st = 'prowl'; for (let n = Math.round(t / DT); n > 0; n--) { const { a, d } = toHero(w, f); f.face = turn(f.face, a, 0.08); if (d > stop) walk(w, f, f.face, pace(f)); yield; } }
function* swipe(w: World, f: Foe, r: number, half: number, warn: number, dmg: number, rec: number): Script { const a = toHero(w, f).a; f.face = a; f.st = 'wind'; f.t = 0; w.threat({ shape: { k: 'arc', x: f.x, z: f.z, a, r, half: half * RAD }, kind: 'melee', warn, dmg, foe: f, bound: true, active: 0.12, look: 'sweep' }); yield* wait(warn); f.st = 'act'; f.t = 0; yield* wait(0.25); f.st = 'recover'; yield* wait(rec); }
function* blast(w: World, f: Foe, x: number, z: number, r: number, warn: number, dmg: number, look: string, o: Partial<Hazard> = {}): Script { f.st = 'wind'; f.t = 0; w.threat({ shape: { k: 'circle', x, z, r }, kind: 'slam', warn, dmg, foe: f, bound: true, active: 0.12, look, ...o }); yield* wait(warn); f.st = 'act'; f.t = 0; yield* wait(0.25); }
const pulse = (w: World, f: Foe, g: { speed: number; w: number; r: number; gaps: number; gapHalf: number; warn: number; dmg: number }, r0 = 0.8) => w.threat({ shape: { k: 'ring', x: f.x, z: f.z, r: r0, w: g.w, gaps: gapsOf(w, g.gaps, g.gapHalf) }, kind: 'pulse', warn: g.warn, dmg: g.dmg, foe: f, bound: false, speed: g.speed, max: g.r, look: 'ring' });

// ---------------------------------------------------------------- Act I: the Hollow Hart
/** Antlers dip, the lane locks for 0.9 s, the Hart rushes. A struck pillar opens the heart for 2 s.
 *  Below half health a second rush comes first. With no pillar struck it tires after two patterns. */
function* hart(w: World, f: Foe): Script {
  const D = f.def, R = D.rush, A = w.def.arena!; f.st = 'enter'; f.awake = true; f.data.patterns = 0; let dry = 0;
  const demo = w.def.dress?.demo as { from: [number, number]; a: number; len: number } | undefined;
  if (demo && !w.freeze && !(w as any).noIntro) { f.x = demo.from[0]; f.z = demo.from[1]; f.px = f.x; f.pz = f.z; f.hidden = false; f.data.demo = true; w.ev({ k: 'hint', id: 'lane' }); yield* wait(1.1); yield* charge(w, f, { ...R, harmless: true, a: demo.a * RAD, len: demo.len }); f.st = 'enter'; yield* wait(1.2); f.data.demo = false; } else yield* wait(0.8);
  w.ev({ k: 'bossstart', what: 'hart' });
  for (;;) {
    if (w.p.act === 'dead') { f.st = 'prowl'; yield; continue; } const late = f.hp <= f.maxHp * 0.5; yield* prowl(w, f, late ? 0.8 : 1.15, 3.4); const { d, a } = toHero(w, f);
    if (d < D.sweep.r - 0.2 && w.rng.next() < 0.62) { if (Math.abs(wrap(a - f.face)) > 1.9) yield* blast(w, f, f.x, f.z, D.stomp.r, D.stomp.warn, D.stomp.dmg, 'stomp', { kind: 'pulse' }); else yield* swipe(w, f, D.sweep.r, D.sweep.half, D.sweep.warn, D.sweep.dmg, D.sweep.recover); if (w.rng.next() < 0.5) continue; }
    let struck = false; for (let n = late ? 2 : 1; n > 0; n--) { if (yield* charge(w, f, R)) struck = true; f.st = 'turn'; yield* wait(n > 1 ? 0.28 : 0.1); } f.data.patterns++;
    if (struck) { dry = 0; yield* open(w, f, R.expose, 'pillar'); } else if (++dry >= 2) { dry = 0; yield* open(w, f, R.expose, 'tired'); } else yield* prowl(w, f, R.pause, 3.4); void A;
  }
}

// ---------------------------------------------------------------- Act II: the Brass Foreman
function* foreman(w: World, f: Foe): Script {
  const D = f.def, A = w.def.arena!; f.st = 'enter'; f.awake = true; f.data.strikes = 0; let heat = 0; w.ev({ k: 'hint', id: 'mould' }); yield* wait(1.5); w.ev({ k: 'bossstart', what: 'foreman' });
  function* slam(warn: number): Script { const x = w.p.x, z = w.p.z, a = Math.atan2(z - f.z, x - f.x); f.face = a; f.st = 'wind'; f.t = 0; w.threat({ shape: { k: 'circle', x, z, r: D.slam.r }, kind: 'slam', warn, dmg: D.slam.dmg, foe: f, bound: true, active: 0.12, look: 'hammer' }); const n = Math.round(warn / DT), hop = Math.round(0.4 / DT), L = Math.max(0, Math.hypot(x - f.x, z - f.z) - 1.8); for (let i = 0; i < n; i++) { if (i >= n - hop) walk(w, f, a, L / 0.4); yield; } f.st = 'act'; f.t = 0; const hit = Math.hypot(x - A[0], z - A[1]) <= D.slam.r + 0.75; if (hit) { f.data.strikes++; w.ev({ k: 'mould', x: A[0], z: A[1], n: f.data.strikes }); } yield* wait(0.2); return hit; }
  for (;;) {
    if (w.p.act === 'dead') { f.st = 'prowl'; yield; continue; } const late = f.hp <= f.maxHp * 0.5; yield* prowl(w, f, late ? 0.7 : 1.1, 2.6); const { d } = toHero(w, f), r = w.rng.next(); let struck = false;
    if (r < 0.52 || heat === 0) { struck = yield* slam(D.slam.warn); if (!struck && late) { yield* prowl(w, f, D.slam.again, 2.6); struck = yield* slam(D.slam.warn2); } } else if (r < 0.7 && d > 3) { yield* charge(w, f, D.rush); } else if (r < 0.86) { f.st = 'wind'; f.t = 0; pulse(w, f, D.chime); yield* wait(D.chime.warn); f.st = 'act'; f.t = 0; yield* wait(0.5); } else { f.st = 'wind'; f.t = 0; for (let i = 0; i < D.pour.n; i++) { const o = i ? w.rng.range(1.5, 4) : 0, b = w.rng.next() * TAU, x = w.p.x + Math.cos(b) * o, z = w.p.z + Math.sin(b) * o; if (i === 0 || w.level.dist(x, z) > 0.4) w.threat({ shape: { k: 'circle', x, z, r: D.pour.r }, kind: 'zone', warn: D.pour.warn, life: D.pour.time, dmg: D.pour.dps, foe: f, look: 'slag' }); } yield* wait(D.pour.warn); f.st = 'act'; f.t = 0; yield* wait(0.4); }
    if (struck) { heat = 0; yield* open(w, f, D.slam.expose, 'mould'); } else if (++heat >= 4) { heat = 0; yield* open(w, f, 2.2, 'heat'); } else { f.st = 'recover'; yield* wait(0.45); }
  }
}

// ---------------------------------------------------------------- borrowed moves: used by the Index and the bell
/** Turns one of the hero's own actions into a hazard, drawn and tested like any other. */
export function borrow(w: World, f: Foe | null, act: string, x: number, z: number, warn: number, dmg: number): Hazard[] {
  const p = w.p, a = Math.atan2(p.z - z, p.x - x), h = w.stats.hero, d = Math.hypot(p.x - x, p.z - z), o = { foe: f, warn, dmg, bound: false, look: 'echo' }, nx = p.x - Math.cos(a) * Math.min(d, 1.6), nz = p.z - Math.sin(a) * Math.min(d, 1.6), lane = (b: number, len: number, wd: number) => w.threat({ ...o, shape: { k: 'lane', x, z, a: b, len, w: wd }, kind: 'rush', sweep: 18 });
  if (h === 'ada') return [act === 'basic' ? w.threat({ ...o, shape: { k: 'arc', x: nx, z: nz, a, r: 2.4, half: 62 * RAD }, kind: 'melee' }) : w.threat({ ...o, shape: { k: 'circle', x: nx, z: nz, r: act === 'tech' ? 2.6 : 3.1 }, kind: 'slam' })];
  if (h === 'kit') return act === 'basic' ? [lane(a, 11, 0.9)] : act === 'tech' ? [w.threat({ ...o, shape: { k: 'circle', x: p.x, z: p.z, r: 1.6 }, kind: 'drop', dmg: dmg * 0.6, root: 1.1 })] : [-1, 0, 1].map(i => lane(a + i * 0.26, 11, 0.8));
  if (h === 'sera') return act === 'basic' ? [lane(a, 10, 0.9)] : act === 'tech' ? [w.threat({ ...o, shape: { k: 'circle', x: p.x, z: p.z, r: 1.9 }, kind: 'zone', life: 4, dmg: dmg * 0.45 })] : [w.threat({ ...o, shape: { k: 'circle', x: p.x, z: p.z, r: 2 }, kind: 'drop' })];
  return act === 'basic' ? [w.threat({ ...o, shape: { k: 'arc', x: nx, z: nz, a, r: 2.1, half: 75 * RAD }, kind: 'melee' })] : act === 'tech' ? [lane(a, Math.min(12, d + 3), 1.3)] : [w.threat({ ...o, shape: { k: 'circle', x: nx, z: nz, r: 2.5 }, kind: 'slam' })];
}

// ---------------------------------------------------------------- Act III: the Index
function* index(w: World, f: Foe): Script {
  const D = f.def, A = w.def.arena!; f.st = 'enter'; f.awake = true; f.data.cycles = 0; w.ev({ k: 'hint', id: 'mirrors' }); let set: Foe[] = [];
  const raise = () => { const o = w.rng.next() * TAU; set = [0, 1, 2].map(i => w.spawn('mirror', A[0] + Math.cos(o + i * TAU / 3) * A[2] * 0.62, A[1] + Math.sin(o + i * TAU / 3) * A[2] * 0.62, `mirror${f.data.cycles}.${i}`)); f.seal = 1; w.ev({ k: 'mirrors', x: f.x, z: f.z }); };
  yield* wait(1.4); raise(); w.ev({ k: 'bossstart', what: 'index' }); let n = 0;
  for (;;) {
    if (w.p.act === 'dead') { yield; continue; } if (set.every(m => m.dead)) { f.seal = 0; f.data.cycles++; w.ev({ k: 'register', x: f.x, z: f.z }); yield* open(w, f, D.expose, 'mirrors'); raise(); continue; }
    const late = f.hp <= f.maxHp * 0.5, move = n++ % 3; for (let t = Math.round((late ? 0.7 : 1.1) / DT); t > 0; t--) { if (set.every(m => m.dead)) break; const { a, d } = toHero(w, f); f.st = 'prowl'; f.face = a; walk(w, f, d > 5 ? a : a + 1.45, pace(f)); yield; } if (set.every(m => m.dead)) continue;
    if (move === 0) { const a = toHero(w, f).a; f.face = a; f.st = 'dip'; f.t = 0; const h = w.threat({ shape: { k: 'lane', x: f.x, z: f.z, a, len: D.swoop.len, w: D.swoop.w }, kind: 'rush', warn: D.swoop.warn, dmg: D.swoop.dmg, foe: f, bound: true, look: 'pages' }), s = h.shape as Extract<Shape, { k: 'lane' }>; yield* wait(D.swoop.warn); f.st = 'rush'; h.sweep = D.swoop.speed; while (!h.dead) { const u = Math.min(h.pos, s.len); f.x = clamp(s.x + Math.cos(a) * u, A[0] - A[2], A[0] + A[2]); f.z = clamp(s.z + Math.sin(a) * u, A[1] - A[2], A[1] + A[2]); yield; } }
    else if (move === 1 && w.last.tech) { f.st = 'wind'; f.t = 0; w.ev({ k: 'copy', x: f.x, z: f.z, act: 'tech' }); borrow(w, f, 'tech', f.x, f.z, D.copy.warn, D.copy.dmg); yield* wait(D.copy.warn); f.st = 'act'; f.t = 0; yield* wait(0.5); }
    else { f.st = 'wind'; f.t = 0; for (let i = 0; i < D.pages.n + (late ? 2 : 0); i++) { const o = i ? w.rng.range(0.8, 3.6) : 0, b = w.rng.next() * TAU; w.threat({ shape: { k: 'circle', x: w.p.x + Math.cos(b) * o, z: w.p.z + Math.sin(b) * o, r: D.pages.r }, kind: 'drop', warn: D.pages.warn, dmg: D.pages.dmg, foe: f, look: 'pages' }); yield* wait(0.16); } yield* wait(D.pages.warn); f.st = 'act'; f.t = 0; yield* wait(0.3); }
  }
}

// ---------------------------------------------------------------- Act IV: the Thirteenth Toll
function* bell(w: World, f: Foe): Script {
  const D = f.def, A = w.def.arena!, sixth = f.maxHp / 6; f.st = 'enter'; f.awake = true; f.seal = 1; f.data.floor = f.maxHp / 2; w.ev({ k: 'hint', id: 'winch' }); yield* wait(1.6); w.ev({ k: 'bossstart', what: 'bell' }); let turned = 0, n = 0;
  const strike = (v: number, why: string) => { f.hp = Math.max(f.data.floor ?? 0, f.hp - v); f.flash = 0.12; w.ev({ k: 'crack', x: f.x, z: f.z, v: Math.round(v), why, hp: f.hp / f.maxHp }); };
  while (f.hp > f.maxHp / 2 + 0.5) { if (w.p.act === 'dead') { yield; continue; } f.st = 'toll'; f.t = 0; pulse(w, f, { ...D.ring, warn: n ? 0.9 : D.ring.warn }, 1.7); if (++n % 3 === 0) { yield* wait(1.15); pulse(w, f, { ...D.ring, warn: 0.7 }, 1.7); } for (let t = Math.round(3.3 / DT); t > 0; t--) { const done = w.stations.filter(s => s.def.kind === 'winch' && s.done).length; if (done > turned) { turned = done; strike(sixth, 'winch'); } yield; } }
  f.data.half = true; f.st = 'stun'; f.t = 0; w.stations.forEach(s => { if (s.def.kind === 'winch') { s.done = true; } }); w.ev({ k: 'halfway', x: f.x, z: f.z }); w.ev({ k: 'hint', id: 'cords' }); yield* wait(1.4);
  const acts = w.last.acts.slice(-3); while (acts.length < 3) acts.unshift('basic'); const cords = acts.map((_, i) => { const a = Math.PI / 4 + i * TAU / 3; return w.spawn('cord', A[0] + Math.cos(a) * 5.2, A[1] + Math.sin(a) * 5.2, `cord${i}`); }); f.data.cords = cords.map(c => c.id); f.data.acts = acts; let cut = 0, k = 0; f.data.floor = 3 * sixth * 0.08;
  for (;;) {
    if (w.p.act === 'dead') { yield; continue; } const live = cords.filter(c => !c.dead); if (!live.length) { f.data.floor = 0; w.ev({ k: 'free', x: f.x, z: f.z }); w.kill(f); return; } const c = live[k++ % live.length], act = acts[cords.indexOf(c)]; f.st = 'toll'; f.t = 0; w.ev({ k: 'copy', x: c.x, z: c.z, act }); borrow(w, f, act, c.x, c.z, D.copy.warn, D.copy.dmg); if (k % 3 === 0) pulse(w, f, D.ring, 1.7);
    for (let t = Math.round(2.1 / DT); t > 0; t--) { const g = cords.filter(q => q.dead).length; if (g > cut) { cut = g; strike(sixth, 'cord'); if (cut === 3) break; } yield; }
  }
}
void near;

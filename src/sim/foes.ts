// Enemy and boss behaviour, written as scripts that yield once per tick.
import { RAD, TAU, clamp, turn, wrap, type Shape } from '../core/util.ts';
import { floorIn } from './level.ts';
import { DT, LEADS, type AtkDef, type Foe, type Hazard, type Move, type Part, type World } from './world.ts';

export type Script = Generator<void, any, void>;
function* wait(t: number): Script { for (let n = Math.max(1, Math.round(t / DT)); n > 0; n--) yield; }
const toHero = (w: World, f: Foe) => { const dx = w.p.x - f.x, dz = w.p.z - f.z; return { a: Math.atan2(dz, dx), d: Math.hypot(dx, dz) }; };
const pace = (f: Foe) => f.def.speed * (LEADS[f.lead]?.speed ?? 1) * (f.root > 0 ? 0 : 1 - (f.slow.t > 0 ? f.slow.p : 0));
function walk(w: World, f: Foe, a: number, v: number) { const s = v * DT; if (s <= 0) return; if (f.def.fly) { const A = w.def.size; f.x = clamp(f.x + Math.cos(a) * s, 1, A[0] - 1); f.z = clamp(f.z + Math.sin(a) * s, 1, A[1] - 1); /* it may cross water and solid things, but doesn't stop over them: behind a statue nothing could hit it */ if (w.level.dist(f.x, f.z) < 0.12) { const [dx, dz] = w.level.flowDir(f.x, f.z); f.x += dx * s * 1.5; f.z += dz * s * 1.5; } } else { /* a large one shoulders its way past things that would stop it otherwise */ const body = f.rank === 'chief' ? Math.min(0.5, f.r * 0.85) : f.r * 0.85, [x, z] = w.level.resolve(f.x + Math.cos(a) * s, f.z + Math.sin(a) * s, body, f.x, f.z); /* wedged between things too close together for it: it works its way out to the nearest place it can stand */ if (w.level.dist(x, z) < f.r * 0.42) { const [tx, tz] = w.level.land(x, z, w.p.x, w.p.z, f.r * 0.8), d = Math.hypot(tx - x, tz - z), k = Math.min(1, s / (d || 1)); f.x += (tx - x) * k; f.z += (tz - z) * k; } else { f.x = x; f.z = z; } } f.moving = true; }
/** Straight line when it can see the hero, otherwise the flow field. */
function chase(w: World, f: Foe, v: number) { const { a } = toHero(w, f); if (f.def.fly || w.level.walkLine(f.x, f.z, w.p.x, w.p.z, f.r * 0.6)) { f.face = turn(f.face, a, 0.14); walk(w, f, a, v); } else { const [dx, dz] = w.level.flowDir(f.x, f.z), b = Math.atan2(dz, dx); f.face = turn(f.face, b, 0.14); walk(w, f, b, v); } }
/** Flying enemies cross water to reach the hero, but never back off, circle or swoop to rest beyond the floor, where a hammer can't follow. */
const overFloor = (w: World, x: number, z: number) => floorIn(w.def, x, z) > 0.35;
function drift(w: World, f: Foe, a: number, v: number): boolean { if (f.def.fly && !overFloor(w, f.x + Math.cos(a) * 0.5, f.z + Math.sin(a) * 0.5)) return false; walk(w, f, a, v); return true; }
const gapsOf = (w: World, n: number, half: number) => { const o = w.rng.next() * TAU; return Array.from({ length: n }, (_, i) => ({ a: wrap(o + i * TAU / n), half: half * RAD })); };
const near = (w: World, id: string, x: number, z: number) => { const h = w.def.hint; void h; void id; return Math.hypot(w.p.x - x, w.p.z - z); };

export function AI(w: World, f: Foe, again = false): Script { switch (f.def.boss) { case 'hart': return hart(w, f); case 'foreman': return foreman(w, f); case 'index': return index(w, f); case 'bell': return bell(w, f); } return f.rank === 'object' ? prop(f) : f.rank === 'chief' ? chief(w, f, again) : grunt(w, f, again); }
function* prop(f: Foe): Script { f.st = 'object'; for (;;) yield; }

// ---------------------------------------------------------------- regulars and elites
function* grunt(w: World, f: Foe, again: boolean): Script {
  if (!again) { f.st = 'spawn'; yield* wait(0.35 + w.rng.next() * 0.35); f.st = 'idle'; } let side = w.rng.next() < 0.5 ? -1 : 1, mood = 0;
  const still = f.def.asleep as number | undefined, /* whoever came with a ring may fight in it; wanderers may not */ hush = () => (w.duel || f.free ? w.fight : null); let ring = 2.5; const doze = function* (): Script { /* while a boss fights, everybody else keeps well back, and whoever had followed her in goes out again */ while (!f.awake || hush() || w.unseen.has(f.art)) { const A = hush(); if (A) { f.awake = false; const d = Math.hypot(f.x - A[0], f.z - A[1]); if (d < A[2] + 1.6) { const b = Math.atan2(f.z - A[1], f.x - A[0]); f.st = 'chase'; f.face = turn(f.face, b, 0.14); walk(w, f, b, f.def.speed * 1.4); } else f.st = 'idle'; } else if (w.unseen.has(f.art)) f.awake = false; else if (w.areas[f.area].near && toHero(w, f).d < (still ?? f.def.aggro) && (/* with enough of them round her already the rest hold back, unless she walks right into one */ w.crowd < w.most || toHero(w, f).d < 2.6)) { f.awake = true; w.rouse(f); } yield; } }; yield* doze();
  if (still && !f.data.woken) { f.data.woken = true; f.st = 'enter'; f.t = 0; f.face = toHero(w, f).a; w.ev({ k: 'wake', x: f.x, z: f.z, what: f.k }); yield* wait(0.55); }
  for (const a of f.def.attacks) f.cds[a.id] ??= a.cd * (0.2 + w.rng.next() * 0.6);
  for (;;) {
    f.st = 'chase'; if (w.p.act === 'dead') { yield; continue; } const { a, d } = toHero(w, f); /* left far behind, a wanderer loses interest */ if (f.free && d > 27 || hush()) { f.awake = false; f.st = 'idle'; yield* doze(); continue; }
    if (f.lead === 'ringing' && (ring -= DT) <= 0 && d < 7) { ring = 5.2; w.threat({ shape: { k: 'ring', x: f.x, z: f.z, r: 0.6, w: 0.55, gaps: gapsOf(w, 2, 30) }, kind: 'pulse', warn: 0.85, dmg: Math.round((f.def.attacks[0]?.dmg ?? 12) * 0.9), foe: f, bound: false, speed: 5.2, max: 4.6, look: 'ring' }); }
    const gap = d - 0.3, called = f.data.call, busy = !called && f.rank === 'regular' && w.tokens + turnOf(f) > w.maxTokens; f.data.call = false;
    const opt = busy ? undefined : f.def.attacks.find(k => ((f.cds[k.id] ?? 0) <= 0 || called) && gap >= k.min && gap <= k.max + (called ? 1 : 0) && (f.root <= 0 || k.still || k.fan || k.shape !== 'lane') && (k.shape !== 'lane' || w.level.walkLine(f.x, f.z, w.p.x, w.p.z, 0.2)));
    if (opt) { yield* attack(w, f, opt); continue; }
    if ((mood -= DT) <= 0) { mood = 0.8 + w.rng.next() * 1.4; if (w.rng.next() < 0.35) side = -side; }
    const want = f.def.keep ?? (busy ? 2.9 : 0.9), v = pace(f); f.face = turn(f.face, a, 0.12);
    if (d > want + 0.5 || (f.def.fly && (!overFloor(w, f.x, f.z) || (d > 1.5 && !w.level.walkLine(f.x, f.z, w.p.x, w.p.z, 0.2))))) chase(w, f, v); else if (d < want - 0.6 && f.def.keep) { if (!drift(w, f, a + Math.PI, v * 0.8) && !drift(w, f, a + side * Math.PI / 2, v * 0.8)) side = -side; } else if ((busy || f.def.keep) && !drift(w, f, a + side * Math.PI / 2, v * 0.45)) side = -side; yield;
  }
}
/** How much of the group's turn one of these takes up. Two from a swarm count as one. */
const turnOf = (f: Foe) => (f.def.swarm ? 0.5 : 1);
function* attack(w: World, f: Foe, k: AtkDef): Script {
  if (f.rank === 'regular') w.claim(f, turnOf(f)); if (f.def.chorus && !f.data.joined) for (const g of w.foes) if (g !== f && g.k === f.k && !g.dead && g.st === 'chase' && Math.hypot(g.x - f.x, g.z - f.z) < f.def.chorus) { g.data.call = true; g.data.joined = true; } f.data.joined = false; f.st = 'wind'; f.t = 0; f.data.atk = k.id; let a = toHero(w, f).a; f.face = a; const lunge = f.root > 0 ? 0 : k.lunge ?? 0, p = w.p;
  const shape = (): Shape => { const x = f.x + Math.cos(a) * lunge, z = f.z + Math.sin(a) * lunge; if (k.shape === 'arc') return { k: 'arc', x, z, a, r: k.r!, half: k.half! * RAD, ...(k.r0 ? { r0: k.r0 } : {}) }; if (k.shape === 'circle') { if (k.at === 'target') return { k: 'circle', x: p.x, z: p.z, r: k.r! }; const o = k.at as number; return { k: 'circle', x: f.x + Math.cos(a) * o, z: f.z + Math.sin(a) * o, r: k.r! }; } if (k.shape === 'lane') { let L = k.len!; while (L > 1 && !(f.def.fly ? overFloor(w, f.x + Math.cos(a) * L, f.z + Math.sin(a) * L) : w.level.walkLine(f.x, f.z, f.x + Math.cos(a) * L, f.z + Math.sin(a) * L, 0.25))) L -= 0.25; return { k: 'lane', x: f.x, z: f.z, a, len: L, w: k.w! }; } return { k: 'ring', x: f.x, z: f.z, r: 0.5, w: k.w!, gaps: gapsOf(w, k.gaps!, k.gapHalf!) }; };
  const kind: Hazard['kind'] = k.shape === 'lane' ? (k.still ? 'slam' : 'rush') : k.shape === 'ring' ? 'pulse' : k.at === 'target' ? 'drop' : k.shape === 'circle' ? 'slam' : 'melee';
  const cast = (s: Shape) => w.threat({ shape: s, kind, warn: k.warn, active: k.active ?? 0.1, dmg: k.dmg, foe: f, bound: k.at !== 'target', speed: k.speed ?? 0, max: k.r ?? 0, leaves: k.leaves, look: k.id }), h = cast(shape());
  const wings = Array.from({ length: (k.fan ?? 1) - 1 }, (_, i) => { const s = { ...(h.shape as Extract<Shape, { k: 'lane' }>) }; s.a += (i % 2 ? 1 : -1) * Math.ceil((i + 1) / 2) * (k.spread ?? 20) * RAD; return { h: cast(s), off: s.a - a }; }), from: [number, number] = [f.x, f.z];
  const n = Math.round(k.warn / DT), track = k.at === 'target' || k.shape === 'ring' ? 0 : Math.round(n * 0.3), step = Math.round(0.16 / DT);
  for (let i = 0; i < n; i++) { if (h.dead) break; if (i < track) { a = turn(a, toHero(w, f).a, 0.09); f.face = a; const s = shape(); Object.assign(h.shape, s); for (const q of wings) Object.assign(q.h.shape, s, { a: a + q.off }); } if (lunge && i >= n - step) walk(w, f, a, lunge / 0.16); if (k.times && i > 0 && i % Math.round((k.gap ?? 0.3) / DT) === 0 && i / Math.round((k.gap ?? 0.3) / DT) < k.times) cast(shape());
    if (k.jump && i >= n - 30) { const u = (i - n + 31) / 30, s = h.shape; f.x = from[0] + (s.x - from[0]) * u; f.z = from[1] + (s.z - from[1]) * u; f.data.up = Math.sin(u * Math.PI) * 1.7; f.moving = true; } yield; } f.data.up = 0;
  f.st = 'act'; f.t = 0; if (k.fan) { for (const q of [h, ...wings.map(o => o.h)]) q.sweep = k.sweep!; yield* wait(0.3); } else if (k.shape === 'lane' && !k.still && h.shape.k === 'lane') { h.sweep = k.sweep!; const s = h.shape; while (!h.dead) { const u = Math.min(h.pos, s.len); f.x = s.x + Math.cos(s.a) * u; f.z = s.z + Math.sin(s.a) * u; f.moving = true; yield; } } else yield* wait(0.2);
  f.st = 'recover'; f.t = 0; f.cds[k.id] = k.cd * (0.8 + w.rng.next() * 0.5); w.release(f); yield* wait(k.recover);
}

// ---------------------------------------------------------------- shared boss moves
// Every boss fights in three phases. Each move warns with the exact shape it will hurt, and the numbers for all of them are in enemies.json.
/** On a joined map a boss stands in its ring and waits. The fight starts when she steps in. */
function* faced(w: World, f: Foe): Script { if (!w.areas[f.area].faced) { f.st = 'spawn'; while (!w.areas[f.area].faced) { f.face = toHero(w, f).a; yield; } f.st = 'enter'; f.t = 0; } f.awake = true; }
const arena = (f: Foe): [number, number, number] => (f.data.ring as [number, number, number] | undefined) ?? f.home.arena!, inRing = (f: Foe, x: number, z: number, edge = 0.6): [number, number] => { const [X, Z, R] = arena(f), d = Math.hypot(x - X, z - Z), m = R - edge; return d <= m ? [x, z] : [X + (x - X) / d * m, Z + (z - Z) / d * m]; };
/** The current phase, 1 to 3. */
export const phaseOf = (f: Foe): number => f.data.phase ?? 1;
/** The health a boss can't be pushed below until its next phase begins. */
const floors = [2 / 3, 1 / 3];
const due = (f: Foe) => phaseOf(f) < 3 && f.hp <= f.data.floor + 0.5;
function begin(w: World, f: Foe, what: string) { f.data.phase = 1; f.data.floor = Math.ceil(f.maxHp * floors[0]); w.ev({ k: 'bossstart', what }); }
/** Turns over to the next phase: it reels, can't be hurt for a moment, throws her clear, and drops something warm to eat. */
function* turnOver(w: World, f: Foe): Script {
  const n = (f.data.phase = phaseOf(f) + 1); f.data.floor = n < 3 ? Math.ceil(f.maxHp * floors[n - 1]) : 0; for (const h of w.hazards) if (h.look !== 'vent') h.dead = true; f.expose = 0; f.data.calm = true; f.st = 'stun'; f.t = 0; w.ev({ k: 'phase', x: f.x, z: f.z, n, what: f.k }); w.drop('roll', f.x, f.z, f); yield* wait(0.9);
  f.st = 'wind'; f.t = 0; w.threat({ shape: { k: 'circle', x: f.x, z: f.z, r: 3.4 }, kind: 'slam', warn: 0.9, dmg: f.def.turn ?? 20, foe: f, bound: true, active: 0.12, look: 'roar' }); yield* wait(0.9); f.st = 'act'; f.t = 0; yield* wait(0.35); f.data.calm = false; f.st = 'prowl';
}
function laneFrom(w: World, f: Foe, a: number, max: number): { len: number; id?: string } { const A = arena(f), s = w.level.shot(f.x, f.z, a, max, 0.45), c = Math.cos(a), n = Math.sin(a), ox = f.x - A[0], oz = f.z - A[1], b = ox * c + oz * n, q = ox * ox + oz * oz - (A[2] - 0.7) ** 2, edge = -b + Math.sqrt(Math.max(0, b * b - q)); if (s.id?.startsWith('pillar') && s.d < edge) return { len: s.d + 0.15, id: s.id }; let len = Math.max(1.5, Math.min(edge, max)); /* a chief's ring takes in whatever stands there: it pulls up short of it */ if (f.rank === 'chief') while (len > 1.5 && !(f.def.fly ? overFloor(w, f.x + c * len, f.z + n * len) : w.level.walkLine(f.x, f.z, f.x + c * len, f.z + n * len, 0.3))) len -= 0.25; return { len }; }
function* charge(w: World, f: Foe, o: { warn: number; speed: number; w: number; dmg: number; len?: number; harmless?: boolean; a?: number; /** thorns or slag left along the way */ trail?: { r: number; time: number; dps: number; look: string } }): Script {
  const a = o.a ?? toHero(w, f).a, L = laneFrom(w, f, a, o.len ?? 30); f.face = a; f.st = 'dip'; f.t = 0; w.ev({ k: 'hush', x: f.x, z: f.z });
  const h = w.threat({ shape: { k: 'lane', x: f.x, z: f.z, a, len: L.len, w: o.w }, kind: 'rush', warn: o.warn, dmg: o.dmg, foe: f, bound: true, harmless: !!o.harmless }), s = h.shape as Extract<Shape, { k: 'lane' }>; yield* wait(o.warn);
  f.st = 'rush'; f.t = 0; h.sweep = o.speed; w.ev({ k: 'rush', x: f.x, z: f.z, a }); let left = 1.6; while (!h.dead) { const u = Math.min(h.pos, s.len); f.x = s.x + Math.cos(a) * u; f.z = s.z + Math.sin(a) * u; f.moving = true; if (o.trail && u >= left && u < s.len - 0.8) { left += 2.1; w.threat({ shape: { k: 'circle', x: f.x, z: f.z, r: o.trail.r }, kind: 'zone', warn: 0.5, life: o.trail.time, dmg: o.trail.dps, foe: f, look: o.trail.look }); } yield; }
  if (L.id) { const sol = w.level.solids.find(q => q.id === L.id); w.level.remove(L.id); w.ev({ k: 'pillar', id: L.id, x: sol?.x ?? f.x, z: sol?.z ?? f.z }); return true; } return false;
}
/** Knocked open: every blow counts for more. It ends early when the next phase is due. */
function* open(w: World, f: Foe, t: number, why: string): Script { f.expose = t; f.st = 'stun'; f.t = 0; f.data.opens = (f.data.opens ?? 0) + 1; w.ev({ k: 'expose', x: f.x, z: f.z, t, why, foe: f.id }); for (let n = Math.round(t / DT); n > 0 && !due(f); n--) yield; f.expose = 0; f.st = 'prowl'; f.t = 0; w.ev({ k: 'unexpose', foe: f.id }); }
function* prowl(w: World, f: Foe, t: number, stop: number): Script { f.st = 'prowl'; for (let n = Math.round(t / DT); n > 0; n--) { const { a, d } = toHero(w, f); f.face = turn(f.face, a, 0.1); /* the further off she keeps, the more of a hurry it is in */ if (d > stop) walk(w, f, f.face, pace(f) * (1 + clamp((d - 4.5) / 6) * 0.8)); yield; } }
function* swipe(w: World, f: Foe, r: number, half: number, warn: number, dmg: number, rec: number): Script { const a = toHero(w, f).a; f.face = a; f.st = 'wind'; f.t = 0; w.threat({ shape: { k: 'arc', x: f.x, z: f.z, a, r, half: half * RAD }, kind: 'melee', warn, dmg, foe: f, bound: true, active: 0.12, look: 'sweep' }); yield* wait(warn); f.st = 'act'; f.t = 0; yield* wait(0.25); f.st = 'recover'; yield* wait(rec); }
function* blast(w: World, f: Foe, x: number, z: number, r: number, warn: number, dmg: number, look: string, o: Partial<Hazard> = {}): Script { f.st = 'wind'; f.t = 0; w.threat({ shape: { k: 'circle', x, z, r }, kind: 'slam', warn, dmg, foe: f, bound: true, active: 0.12, look, ...o }); yield* wait(warn); f.st = 'act'; f.t = 0; yield* wait(0.25); }
interface RingDef { speed: number; w: number; r: number; gaps: number; gapHalf: number; warn: number; dmg: number }
const pulse = (w: World, f: Foe, g: RingDef, r0 = 0.8, gaps = gapsOf(w, g.gaps, g.gapHalf)) => w.threat({ shape: { k: 'ring', x: f.x, z: f.z, r: r0, w: g.w, gaps }, kind: 'pulse', warn: g.warn, dmg: g.dmg, foe: f, bound: false, speed: g.speed, max: g.r, look: 'ring' });
/** One ring after another. The gaps step round by the same amount each time, so whoever finds the first can walk to the rest. */
function* peals(w: World, f: Foe, g: RingDef, n: number, every: number, r0 = 0.8, warn2 = 0.75): Script { const way = w.rng.next() < 0.5 ? -1 : 1, gaps = gapsOf(w, g.gaps, g.gapHalf); for (let i = 0; i < n; i++) { pulse(w, f, { ...g, warn: i ? warn2 : g.warn }, r0, gaps.map(q => ({ a: wrap(q.a + way * i * 0.5), half: q.half }))); if (i + 1 < n) yield* wait(i ? every : every + g.warn - warn2); } }
const spot = (w: World, f: Foe, x: number, z: number, r: number, warn: number, dmg: number, look: string, o: Partial<Hazard> = {}) => w.threat({ shape: { k: 'circle', x, z, r }, kind: 'drop', warn, dmg, foe: f, active: 0.1, look, ...o });
/** A beam: a lane that strikes along its whole length at once. */
const beam = (w: World, f: Foe, x: number, z: number, a: number, len: number, wide: number, warn: number, dmg: number, look: string) => w.threat({ shape: { k: 'lane', x, z, a, len, w: wide }, kind: 'slam', warn, dmg, foe: f, active: 0.14, look });
/** Strikes that run out along the ground from its feet, one after another. */
function burstLine(w: World, f: Foe, a: number, q: { n: number; r: number; step: number; warn: number; gap: number; dmg: number }, look: string) { for (let i = 0; i < q.n; i++) { const d = f.r + 0.6 + i * q.step, x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d; if (Math.hypot(x - arena(f)[0], z - arena(f)[1]) > arena(f)[2] + 0.3) break; spot(w, f, x, z, q.r, q.warn + i * q.gap, q.dmg, look); } }
/** Strikes that follow her about: the first where she stands, the rest close by. */
function* rain(w: World, f: Foe, q: { n: number; r: number; spread: number; warn: number; gap: number; dmg: number; leaves?: AtkDef['leaves'] }, look: string): Script { for (let i = 0; i < q.n; i++) { const o = i % 2 ? w.rng.range(q.spread * 0.5, q.spread) : 0, b = w.rng.next() * TAU, [x, z] = inRing(f, w.p.x + Math.cos(b) * o, w.p.z + Math.sin(b) * o, 0.4); spot(w, f, x, z, q.r, q.warn, q.dmg, look, { leaves: q.leaves }); yield* wait(q.gap); } }
/** Side-by-side lanes right across the ring, with one left out to stand in. */
function* stampede(w: World, f: Foe, q: { lanes: number; w: number; warn: number; speed: number; dmg: number }, a: number, look: string): Script { const [X, Z, R] = arena(f), c = Math.cos(a), s = Math.sin(a), pitch = R * 2 / q.lanes, here = ((w.p.x - X) * -s + (w.p.z - Z) * c + R) / pitch; let safe = clamp(Math.floor(here) + (w.rng.next() < 0.5 ? -1 : 1), 0, q.lanes - 1); if (safe === Math.floor(here)) safe = safe ? safe - 1 : 1; for (let i = 0; i < q.lanes; i++) { if (i === safe) continue; const o = -R + pitch * (i + 0.5), L = Math.sqrt(Math.max(0, R * R - o * o)); if (L < 1.5) continue; w.threat({ shape: { k: 'lane', x: X - c * L - s * o, z: Z - s * L + c * o, a, len: L * 2, w: Math.min(q.w, pitch * 0.92) }, kind: 'rush', warn: q.warn, sweep: q.speed, dmg: q.dmg, foe: f, look }); } yield* wait(q.warn); }

// ---------------------------------------------------------------- Act I: the Hollow Hart
/** Antlers dip, a lane locks, the Hart rushes; a struck pillar knocks it open. It rushes once, then twice, then three times running.
 *  1: rushes, a sweep or a stomp up close, and roots that run along the ground. 2: roots come up in threes and blossom falls. 3: a herd crosses the whole court and thorns grow where it has run. */
function* hart(w: World, f: Foe): Script {
  const D = f.def, R = D.rush; f.st = 'enter'; f.data.patterns = 0; let dry = 0, last = '';
  const demo = f.home.dress?.demo as { from: [number, number]; a: number; len: number } | undefined;
  const show = demo && !w.freeze && !(w as any).noIntro; if (show) { f.x = demo.from[0]; f.z = demo.from[1]; f.px = f.x; f.pz = f.z; } yield* faced(w, f); if (show) { f.data.demo = true; w.ev({ k: 'hint', id: 'lane' }); yield* wait(1.1); yield* charge(w, f, { ...R, harmless: true, a: demo.a * RAD, len: demo.len }); f.st = 'enter'; yield* wait(1.2); f.data.demo = false; } else yield* wait(0.8);
  begin(w, f, 'hart');
  for (;;) {
    if (w.p.act === 'dead') { f.st = 'prowl'; yield; continue; } if (due(f)) { yield* turnOver(w, f); continue; } const n = phaseOf(f); yield* prowl(w, f, [0.75, 0.5, 0.35][n - 1], 3.4); const { d, a } = toHero(w, f);
    if (d < D.sweep.r - 0.2 && w.rng.next() < 0.6) { if (Math.abs(wrap(a - f.face)) > 1.9) yield* blast(w, f, f.x, f.z, D.stomp.r, D.stomp.warn, D.stomp.dmg, 'stomp', { kind: 'pulse' }); else { yield* swipe(w, f, D.sweep.r, D.sweep.half, D.sweep.warn, D.sweep.dmg, n > 1 ? 0.1 : D.sweep.recover); if (n > 1) yield* blast(w, f, f.x, f.z, D.stomp.r, D.stomp.warn2, D.stomp.dmg, 'stomp', { kind: 'pulse' }); } if (w.rng.next() < 0.45) continue; }
    const pool = [['rush', 'rush', 'roots'], ['rush', 'roots', 'rain', 'rush'], ['rush', 'herd', 'roots', 'rush', 'rain']][n - 1].filter(m => m !== last || m === 'rush'), move = (last = pool[w.rng.int(pool.length)]); f.data.patterns++;
    if (move === 'roots') { f.st = 'wind'; f.t = 0; const b = toHero(w, f).a; f.face = b; for (const o of n === 1 ? [0] : n === 2 ? [-0.42, 0, 0.42] : [-0.84, -0.42, 0, 0.42, 0.84]) burstLine(w, f, b + o, D.roots, 'roots'); yield* wait(D.roots.warn); f.st = 'act'; f.t = 0; yield* wait(0.45); continue; }
    if (move === 'rain') { f.st = 'wind'; f.t = 0; yield* rain(w, f, { ...D.rain, n: D.rain.n + (n - 2) * 2 }, 'blossom'); yield* wait(0.3); f.st = 'act'; f.t = 0; yield* wait(0.3); continue; }
    if (move === 'herd') { f.st = 'dip'; f.t = 0; w.ev({ k: 'hush', x: f.x, z: f.z }); const b = w.rng.int(8) * TAU / 8; yield* stampede(w, f, D.herd, b, 'herd'); f.st = 'act'; f.t = 0; yield* wait(0.5); if (w.rng.next() < 0.6) yield* stampede(w, f, D.herd, b + Math.PI / 2, 'herd'); yield* wait(0.5); continue; }
    let struck = false; for (let k = n; k > 0 && !due(f); k--) { if (yield* charge(w, f, { ...R, warn: k === n ? R.warn : R.warn2, trail: n === 3 ? D.thorns : undefined })) struck = true; f.st = 'turn'; yield* wait(k > 1 ? 0.16 : 0.1); }
    if (struck) { dry = 0; yield* open(w, f, R.expose, 'pillar'); } else if (++dry >= 2) { dry = 0; yield* open(w, f, R.expose, 'tired'); } else yield* prowl(w, f, R.pause, 3.4);
  }
}

// ---------------------------------------------------------------- Act II: the Brass Foreman
/** Stand by the mould and he will strike it instead of you, and ring himself open.
 *  1: hammer blows, a rush, a chime, rivets in a fan and a pour of slag. 2: the furnaces behind him answer, throwing fire across the floor. 3: he runs molten; bells come down off the crane and every blow leaves slag. */
function* foreman(w: World, f: Foe): Script {
  const D = f.def, A = arena(f); f.st = 'enter'; yield* faced(w, f); f.data.strikes = 0; let heat = 0, last = ''; w.ev({ k: 'hint', id: 'mould' }); yield* wait(1.5); begin(w, f, 'foreman');
  function* slam(warn: number): Script { const x = w.p.x, z = w.p.z, a = Math.atan2(z - f.z, x - f.x); f.face = a; f.st = 'wind'; f.t = 0; w.threat({ shape: { k: 'circle', x, z, r: D.slam.r }, kind: 'slam', warn, dmg: D.slam.dmg, foe: f, bound: true, active: 0.12, look: 'hammer', leaves: phaseOf(f) === 3 ? D.slam.leaves : undefined }); const n = Math.round(warn / DT), hop = Math.round(0.4 / DT), L = Math.max(0, Math.hypot(x - f.x, z - f.z) - 1.8); for (let i = 0; i < n; i++) { if (i >= n - hop) walk(w, f, a, L / 0.4); yield; } f.st = 'act'; f.t = 0; const hit = Math.hypot(x - A[0], z - A[1]) <= D.slam.r + 0.75; if (hit) { f.data.strikes++; w.ev({ k: 'mould', x: A[0], z: A[1], n: f.data.strikes }); } yield* wait(0.18); return hit; }
  /** The furnaces along the back wall breathe out, one or two at a time, for as long as the fight lasts. */
  const stoke = () => { if (f.dead || phaseOf(f) < 2 || w.p.act === 'dead') return; if (!f.data.calm) { const q = D.fire, l = (q.at as number[]).slice(), m = phaseOf(f) === 3 ? 2 : 1; for (let i = 0; i < m; i++) { const o = l.splice(w.rng.int(l.length), 1)[0], L = Math.sqrt(Math.max(1, A[2] ** 2 - o * o)); beam(w, f, A[0] + o, A[1] - L, Math.PI / 2, L * 2, q.w, q.warn, q.dmg, 'fire'); } } w.after(phaseOf(f) === 3 ? D.fire.every2 : D.fire.every, stoke); };
  for (;;) {
    if (w.p.act === 'dead') { f.st = 'prowl'; yield; continue; } if (due(f)) { yield* turnOver(w, f); if (phaseOf(f) === 2) w.after(1.2, stoke); heat = 0; continue; } const n = phaseOf(f); yield* prowl(w, f, [0.7, 0.45, 0.3][n - 1], 2.6); const { d } = toHero(w, f); let struck = false;
    const pool = [['slam', 'slam', 'rush', 'chime', 'pour', 'rivets'], ['slam', 'slam', 'rivets', 'rush', 'chime', 'pour'], ['slam', 'bells', 'slam', 'rivets', 'chime', 'rush']][n - 1].filter(m => m !== last && (m !== 'rush' || d > 3)), move = (last = heat === 0 ? 'slam' : pool[w.rng.int(pool.length)]);
    if (move === 'slam') { for (let k = 0; k < n && !struck && !due(f); k++) { struck = yield* slam(k ? D.slam.warn2 : D.slam.warn); if (!struck && k + 1 < n) yield* prowl(w, f, D.slam.again, 2.6); } last = struck ? '' : 'slam'; }
    else if (move === 'rush') yield* charge(w, f, { ...D.rush, trail: n === 3 ? D.rush.trail : undefined });
    else if (move === 'chime') { f.st = 'wind'; f.t = 0; yield* peals(w, f, D.chime, n, 0.95); yield* wait(D.chime.warn); f.st = 'act'; f.t = 0; yield* wait(0.35); }
    else if (move === 'rivets') { const a = toHero(w, f).a, q = D.rivets; f.face = a; for (let k = 0; k < (n === 3 ? 2 : 1); k++) { f.st = 'wind'; f.t = 0; for (let i = 0; i < q.n; i++) w.threat({ shape: { k: 'lane', x: f.x, z: f.z, a: a + (i - (q.n - 1) / 2 + (k ? 0.5 : 0)) * q.spread * RAD, len: q.len, w: q.w }, kind: 'rush', warn: k ? q.warn2 : q.warn, sweep: q.speed, dmg: q.dmg, foe: f, look: 'rivets' }); yield* wait(k ? q.warn2 : q.warn); f.st = 'act'; f.t = 0; yield* wait(n === 3 && !k ? 0.1 : 0.3); } }
    else if (move === 'bells') { f.st = 'wind'; f.t = 0; yield* rain(w, f, D.bells, 'bellfall'); yield* wait(0.5); f.st = 'act'; f.t = 0; yield* wait(0.3); }
    else { f.st = 'wind'; f.t = 0; for (let i = 0; i < D.pour.n; i++) { const o = i ? w.rng.range(1.5, 4) : 0, b = w.rng.next() * TAU, x = w.p.x + Math.cos(b) * o, z = w.p.z + Math.sin(b) * o; if (i === 0 || w.level.dist(x, z) > 0.4) w.threat({ shape: { k: 'circle', x, z, r: D.pour.r }, kind: 'zone', warn: D.pour.warn, life: D.pour.time, dmg: D.pour.dps, foe: f, look: 'slag' }); } yield* wait(D.pour.warn); f.st = 'act'; f.t = 0; yield* wait(0.3); }
    if (due(f)) continue; if (struck) { heat = 0; yield* open(w, f, D.slam.expose, 'mould'); } else if (++heat >= 5) { heat = 0; yield* open(w, f, 2, 'heat'); } else { f.st = 'recover'; yield* wait([0.35, 0.22, 0.14][n - 1]); }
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
/** Sealed while its mirrors stand. Break all three and it lies open.
 *  1: swoops, your own technique turned back on you, loose pages, and a cross of ruled lines. 2: every mirror still standing reads you too. 3: the red book opens: half the floor is struck out, then the other half. */
function* index(w: World, f: Foe): Script {
  const D = f.def, A = arena(f); f.st = 'enter'; yield* faced(w, f); f.data.cycles = 0; w.ev({ k: 'hint', id: 'mirrors' }); let set: Foe[] = [], n = 0;
  const raise = () => { /* the last set is swept up first */ for (const m of set) m.hidden = true; const o = w.rng.next() * TAU; set = [0, 1, 2].map(i => w.spawn('mirror', A[0] + Math.cos(o + i * TAU / 3) * A[2] * 0.62, A[1] + Math.sin(o + i * TAU / 3) * A[2] * 0.62, `mirror${f.data.cycles}.${i}`)); f.seal = 1; w.ev({ k: 'mirrors', x: f.x, z: f.z }); }, broken = () => set.every(m => m.dead);
  /** From the second phase each standing mirror takes its turn to send a line through her. */
  const read = () => { if (f.dead || w.p.act === 'dead') return; const live = set.filter(m => !m.dead); if (!f.data.calm && phaseOf(f) > 1 && f.expose <= 0 && live.length) { const m = live[w.rng.int(live.length)], a = Math.atan2(w.p.z - m.z, w.p.x - m.x), q = D.read; w.ev({ k: 'copy', x: m.x, z: m.z, act: 'read' }); beam(w, f, m.x, m.z, a, q.len, q.w, q.warn, q.dmg, 'ink'); } w.after(D.read.every, read); };
  yield* wait(1.4); raise(); begin(w, f, 'index');
  for (;;) {
    if (w.p.act === 'dead') { yield; continue; } if (due(f)) { set.forEach(m => { if (!m.dead) w.kill(m); }); f.seal = 0; yield* turnOver(w, f); raise(); if (phaseOf(f) === 2) w.after(1, read); continue; }
    if (broken()) { f.seal = 0; f.data.cycles++; w.ev({ k: 'register', x: f.x, z: f.z }); yield* open(w, f, D.expose, 'mirrors'); if (!due(f)) raise(); continue; }
    const ph = phaseOf(f), moves = [['swoop', 'cross', 'copy', 'pages'], ['swoop', 'pages', 'cross', 'copy'], ['halves', 'swoop', 'cross', 'pages', 'copy']][ph - 1], move = moves[n++ % moves.length]; for (let t = Math.round([0.6, 0.42, 0.28][ph - 1] / DT); t > 0 && !broken(); t--) { const { a, d } = toHero(w, f); f.st = 'prowl'; f.face = a; walk(w, f, d > 5 ? a : a + 1.45, pace(f)); yield; } if (broken()) continue;
    if (move === 'swoop') for (let k = 0; k < (ph === 3 ? 2 : 1) && !broken(); k++) { const a = toHero(w, f).a; f.face = a; f.st = 'dip'; f.t = 0; const h = w.threat({ shape: { k: 'lane', x: f.x, z: f.z, a, len: D.swoop.len, w: D.swoop.w }, kind: 'rush', warn: k ? D.swoop.warn2 : D.swoop.warn, dmg: D.swoop.dmg, foe: f, bound: true, look: 'pages' }), s = h.shape as Extract<Shape, { k: 'lane' }>; yield* wait(h.warn); f.st = 'rush'; f.t = 0; h.sweep = D.swoop.speed; while (!h.dead) { const u = Math.min(h.pos, s.len); [f.x, f.z] = inRing(f, s.x + Math.cos(a) * u, s.z + Math.sin(a) * u, 0.8); yield; } if (ph > 1) spot(w, f, f.x, f.z, 1.5, 0.7, D.pages.dmg, 'pages'); }
    else if (move === 'copy' && w.last.tech) { f.st = 'wind'; f.t = 0; w.ev({ k: 'copy', x: f.x, z: f.z, act: 'tech' }); borrow(w, f, 'tech', f.x, f.z, D.copy.warn, D.copy.dmg); if (ph > 1) { yield* wait(0.55); borrow(w, f, 'basic', f.x, f.z, D.copy.warn, D.copy.dmg); } yield* wait(D.copy.warn); f.st = 'act'; f.t = 0; yield* wait(0.35); }
    else if (move === 'cross') { const q = D.cross, b = w.rng.next() * TAU, arms = ph === 1 ? 4 : 6; for (let k = 0; k < (ph === 1 ? 1 : 2); k++) { f.st = 'wind'; f.t = 0; for (let i = 0; i < arms; i++) beam(w, f, f.x, f.z, b + (i + k * 0.5) * TAU / arms, q.len, q.w, q.warn, q.dmg, 'ink'); yield* wait(q.warn * (ph > 1 && !k ? 0.7 : 1)); } f.st = 'act'; f.t = 0; yield* wait(0.3); }
    else if (move === 'halves') { const q = D.halves, a = toHero(w, f).a; f.face = a; for (let k = 0; k < 2; k++) { f.st = 'wind'; f.t = 0; w.threat({ shape: { k: 'arc', x: A[0], z: A[1], a: a + k * Math.PI, r: A[2] + 1, half: 86 * RAD }, kind: 'slam', warn: k ? q.warn2 : q.warn, dmg: q.dmg, foe: f, active: 0.12, look: 'ink' }); yield* wait(k ? q.warn2 : q.warn); f.st = 'act'; f.t = 0; yield* wait(0.2); } yield* wait(0.3); }
    else { f.st = 'wind'; f.t = 0; yield* rain(w, f, { ...D.pages, n: D.pages.n + (ph - 1) * 2 }, 'pages'); yield* wait(D.pages.warn * 0.6); f.st = 'act'; f.t = 0; yield* wait(0.25); }
  }
}

// ---------------------------------------------------------------- Act IV: the Thirteenth Toll
/** It hangs in the middle of the floor and never moves.
 *  1: three winches crack it, while it tolls rings and a clock's hand goes round. 2: three red cords give back what you last did; cut them. 3: the last stroke: bare bronze, nothing held back, and you hit it until it falls. */
function* bell(w: World, f: Foe): Script {
  const D = f.def, A = arena(f); f.st = 'enter'; f.seal = 1; yield* faced(w, f); f.data.phase = 1; f.data.floor = Math.ceil(f.maxHp * D.marks[0]); w.ev({ k: 'hint', id: 'winch' }); yield* wait(1.6); w.ev({ k: 'bossstart', what: 'bell' }); let turned = 0, n = 0;
  const strike = (v: number, why: string) => { f.hp = Math.max(f.data.floor ?? 0, f.hp - v); f.flash = 0.12; w.ev({ k: 'crack', x: f.x, z: f.z, v: Math.round(v), why, hp: f.hp / f.maxHp }); }, toll = (k: number, warn = D.ring.warn): Script => { f.st = 'toll'; f.t = 0; return peals(w, f, { ...D.ring, warn }, k, 1.05, 1.7); };
  /** The hand of a clock with thirteen hours: it strikes an hour at a time, always the same way round, starting behind her. */
  function* hand(hours: number, gap: number, arms = 1): Script { const q = D.hand, way = w.rng.next() < 0.5 ? -1 : 1, from = Math.atan2(w.p.z - f.z, w.p.x - f.x) - way * TAU * 2.5 / 13; f.st = 'toll'; f.t = 0; for (let i = 0; i < hours; i++) { for (let k = 0; k < arms; k++) beam(w, f, f.x, f.z, from + way * (i / 13 + k / arms) * TAU, A[2], q.w, q.warn, q.dmg, 'hour'); yield* wait(gap); } }
  while (phaseOf(f) === 1) {
    if (w.p.act === 'dead') { yield; continue; } const check = () => { const done = w.stations.filter(s => s.area === f.area && s.def.kind === 'winch' && s.done).length; if (done > turned) { turned = done; strike(f.maxHp * (1 - D.marks[0]) / 3, 'winch'); } return f.hp <= f.data.floor + 0.5; };
    yield* toll(n % 2 ? 2 : 1, n ? 0.9 : D.ring.warn); n++; let over = false; for (let t = Math.round(1.5 / DT); t > 0 && !(over = check()); t--) yield;
    if (!over && n % 3 === 0) { const h = hand(9, 0.3); for (let q = h.next(); !q.done && !(over = check()); q = h.next()) yield; } else if (!over) { const r = rain(w, f, D.drops, 'clapper'); for (let q = r.next(); !q.done && !(over = check()); q = r.next()) yield; } for (let t = Math.round(0.7 / DT); t > 0 && !over && !(over = check()); t--) yield; if (over) break;
  }
  f.data.half = true; for (const h of w.hazards) if (h.look !== 'vent') h.dead = true; w.stations.forEach(s => { if (s.area === f.area && s.def.kind === 'winch') s.done = true; }); f.st = 'stun'; f.t = 0; f.data.phase = 2; f.data.floor = Math.ceil(f.maxHp * D.marks[1]); w.ev({ k: 'halfway', x: f.x, z: f.z }); w.ev({ k: 'phase', x: f.x, z: f.z, n: 2, what: 'bell' }); w.ev({ k: 'hint', id: 'cords' }); w.drop('roll', f.x, f.z, f); yield* wait(1.3);
  const acts = w.last.acts.slice(-3); while (acts.length < 3) acts.unshift('basic'); const cords = acts.map((_, i) => { const a = Math.PI / 4 + i * TAU / 3; return w.spawn('cord', A[0] + Math.cos(a) * 5.2, A[1] + Math.sin(a) * 5.2, `cord${i}`); }); f.data.cords = cords.map(c => c.id); f.data.acts = acts; let cut = 0, k = 0;
  while (cut < 3) {
    if (w.p.act === 'dead') { yield; continue; } const live = cords.filter(c => !c.dead), tally = () => { const g = cords.filter(q => q.dead).length; if (g > cut) { cut = g; strike(f.maxHp * (D.marks[0] - D.marks[1]) / 3, 'cord'); } return cut === 3; }; if (live.length) { f.st = 'toll'; f.t = 0; for (let m = 0; m < Math.min(2, live.length); m++) { const c = live[(k + m) % live.length], act = acts[cords.indexOf(c)]; w.ev({ k: 'copy', x: c.x, z: c.z, act }); borrow(w, f, act, c.x, c.z, D.copy.warn + m * 0.45, D.copy.dmg); } k++; } if (k % 2 === 0) pulse(w, f, D.ring, 1.7);
    let over = false; for (let t = Math.round(1.35 / DT); t > 0 && !(over = tally()); t--) yield; if (!over && k % 3 === 0) { const h = hand(7, 0.32); for (let q = h.next(); !q.done && !(over = tally()); q = h.next()) yield; } tally();
  }
  for (const h of w.hazards) if (h.look !== 'vent') h.dead = true; f.st = 'stun'; f.t = 0; f.data.phase = 3; f.seal = 0; f.data.floor = 0; f.data.bare = true; w.ev({ k: 'phase', x: f.x, z: f.z, n: 3, what: 'bell' }); w.ev({ k: 'free', x: f.x, z: f.z }); w.drop('roll', f.x, f.z, f); yield* wait(1.4);
  for (n = 0; ; n++) { if (w.p.act === 'dead') { yield; continue; } const m = n % 4; if (m === 0) { yield* toll(3, 0.9); yield* wait(1.9); } else if (m === 1) { yield* hand(13, 0.24, 2); yield* wait(0.7); } else if (m === 2) { f.st = 'toll'; f.t = 0; yield* rain(w, f, { ...D.drops, n: D.drops.n + 3 }, 'clapper'); yield* wait(0.8); } else { f.st = 'stun'; f.t = 0; yield* open(w, f, D.rest, 'spent'); } }
}
void near;

// ---------------------------------------------------------------- chiefs
// Each of them has a ring of ground of its own, two blows, and an opening after the second. Nothing in the story waits for them. What the blows look like is in chiefs.json.
/** Where a part of a blow falls, when the blow starts at x, z and faces a. `s` is the side it has chosen: 1 or -1. */
function part(q: Part, x: number, z: number, a: number, s: number, gaps: { a: number; half: number }[]): Shape {
  const b = a + ((q.a ?? 0) + (q.turn ?? 0) * s) * RAD, u = q.u ?? 0, v = q.v ?? 0, X = x + Math.cos(b) * u - Math.sin(b) * v, Z = z + Math.sin(b) * u + Math.cos(b) * v;
  if (q.k === 'arc') return { k: 'arc', x: X, z: Z, a: wrap(b), r: q.r!, half: q.half! * RAD, ...(q.r0 ? { r0: q.r0 } : {}) }; if (q.k === 'circle') return { k: 'circle', x: X, z: Z, r: q.r! }; if (q.k === 'ring') return { k: 'ring', x: X, z: Z, r: 0.9, w: q.w!, gaps }; return { k: 'lane', x: X, z: Z, a: b, len: q.len!, w: q.w! };
}
/** One whole blow: the warning, the blow, and whatever follows it. */
function* deal(w: World, f: Foe, m: Move, late: boolean): Script {
  const p = w.p, A = arena(f), warn = m.warn * (late ? 0.92 : 1), s = w.rng.next() < 0.5 ? -1 : 1, mir = m.side ? s : 1, last = f.data.last as [number, number, number] | undefined; let a = toHero(w, f).a; const grid = m.face === 'grid'; if (grid) a = Math.round(a / (Math.PI / 2)) * Math.PI / 2;
  let x = m.on === 'hero' ? p.x : m.on === 'ring' ? A[0] : f.x, z = m.on === 'hero' ? p.z : m.on === 'ring' ? A[1] : f.z; if (m.shift) { x += -Math.sin(a) * s * m.shift; z += Math.cos(a) * s * m.shift; } f.face = toHero(w, f).a; if (m.echo && last) [x, z, a] = last; if (!m.on && !m.echo) f.data.last = [x, z, a];
  const side = (q: Part): Part => (mir < 0 ? { ...q, a: -(q.a ?? 0), v: -(q.v ?? 0) } : q), first = m.parts.map(side), gaps = (q: Part) => { const n = q.gaps ?? 1, o = a + s * w.rng.range(55, 105) * RAD; return Array.from({ length: n }, (_, i) => ({ a: wrap(o + i * TAU / n), half: q.gapHalf! * RAD })); };
  const len = m.rush ? laneFrom(w, f, a, first[0].len!).len : 0; f.st = m.rush ? 'dip' : 'wind'; f.t = 0; f.data.special = m === f.def.second; const cast = (q: Part, more = 0) => w.threat({ shape: part(m.rush ? { ...q, len } : q, x, z, a, s, q.k === 'ring' ? gaps(q) : []), kind: q.k === 'ring' ? 'pulse' : q.run || m.rush ? 'rush' : m.on === 'hero' && q.k === 'circle' ? 'drop' : 'slam', warn: warn + (q.late ?? 0) + more, dmg: m.dmg, foe: f, bound: true, active: 0.12, speed: q.speed ?? 0, max: q.max ?? 0, sweep: q.run ?? 0, leaves: q.leaves, look: m.look ?? m.id }), hs = first.map(q => cast(q));
  /* it goes on turning after her for the first part of the warning, and then the place is settled */ const n = Math.round(warn / DT), track = m.on || m.echo || grid ? 0 : Math.round(n * 0.3), hop = Math.round(0.18 / DT);
  for (let i = 0; i < n; i++) { if (i < track) { a = turn(a, toHero(w, f).a, 0.07); f.face = a; f.data.last = [x, z, a]; for (const [j, h] of hs.entries()) if (h.shape.k !== 'ring') Object.assign(h.shape, part(m.rush ? { ...first[j], len } : first[j], x, z, a, s, [])); } if (m.step && i >= n - hop) { walk(w, f, a, m.step / 0.18); [f.x, f.z] = inRing(f, f.x, f.z, f.r + 0.3); } yield; }
  if (m.rush) { f.st = 'rush'; f.t = 0; const h = hs[0], c = h.shape as Extract<Shape, { k: 'lane' }>; h.sweep = m.rush; w.ev({ k: 'rush', x: f.x, z: f.z, a }); while (!h.dead) { const u = Math.min(h.pos, c.len); f.x = c.x + Math.cos(c.a) * u; f.z = c.z + Math.sin(c.a) * u; f.moving = true; yield; } } else { f.st = 'act'; f.t = 0; const wait2 = Math.max(0, ...first.map(q => (q.late ?? 0) + (q.run ? q.len! / q.run : 0))); if (late && m.then) { for (const q of m.then.map(side)) cast(q, 0.15 - warn + 1); yield* wait(1.15); } yield* wait(Math.max(0.3, wait2 + 0.1)); }
  f.data.special = false;
}
/** How wide its ring is once the fight is on. Whoever fights from a distance gets the more room to do it in. */
export const roomy = (w: World, r: number) => (['kit', 'sera'].includes(w.stats.hero) ? Math.max(11, r + 5.6) : Math.max(8.6, r + 3.4));
/** It waits in its place. The fight begins when she steps into its ring or strikes it, and she can walk away from it at any time: then it goes home and mends, and waits again. */
function* chief(w: World, f: Foe, again: boolean): Script {
  const D = f.def, S = f.data.seat as [number, number, number], [X, Z, R] = S, first = D.first!, second = D.second!; f.awake = false; f.data.ring = [X, Z, R];
  if (again) { /* home again */ f.st = 'prowl'; f.t = 0; for (let n = 0; n < 600 && Math.hypot(f.x - X, f.z - Z) > 0.35; n++) { const b = Math.atan2(Z - f.z, X - f.x); f.face = turn(f.face, b, 0.14); /* nobody is fighting it now, so nothing stands in its way */ f.x += Math.cos(b) * D.speed * 1.5 * DT; f.z += Math.sin(b) * D.speed * 1.5 * DT; f.moving = true; f.hp = Math.min(f.maxHp, f.hp + f.maxHp * DT / 2); yield; } f.hp = f.maxHp; f.data.phase = 1; }
  f.st = 'idle'; f.t = 0; const home = Math.PI / 4; for (;;) { f.awake = false; const d = Math.hypot(w.p.x - X, w.p.z - Z); if (w.p.act !== 'dead' && !w.duel && !w.unseen.has(f.art) && (f.data.called || d < R - 0.3 || f.hp < f.maxHp)) break; f.face = turn(f.face, d < R + 6 ? toHero(w, f).a : home, 0.04); yield; }
  w.duel = f; f.awake = true; f.data.called = false; f.data.phase = 1; f.data.away = 0; f.st = 'enter'; f.t = 0; w.ev({ k: 'chiefstart', x: f.x, z: f.z, what: f.k }); /* the ring spreads, and there is room to fight in */ for (let n = 1, wide = roomy(w, R); n <= 42; n++) { f.data.ring = [X, Z, R + (wide - R) * n / 42]; yield; } f.st = 'prowl';
  /* the first blow by itself to begin with, then turn about. In its second half the one that leads the fight mixes them another way */ for (let n = 0; ; n++) {
    if (D.role === 'main' && phaseOf(f) === 1 && f.hp <= f.maxHp / 2) { f.data.phase = 2; f.data.calm = true; f.st = 'stun'; f.t = 0; for (const h of w.hazards) if (h.foe === f) h.dead = true; w.ev({ k: 'phase', x: f.x, z: f.z, n: 2, what: f.k }); w.drop('roll', f.x, f.z, f); yield* wait(0.9); f.data.calm = false; f.st = 'prowl'; n = 0; }
    const two = phaseOf(f) === 2, m = two ? (n % 3 === 1 ? first : second) : n > 0 && n % 2 ? second : first, stop = m.keep ?? m.reach * 0.72;
    /* it closes in, but not for ever, and the further off she keeps the more of a hurry it is in */ f.st = 'prowl'; for (let k = Math.round(w.rng.range(0.45, 0.7) / DT), most = Math.round(3 / DT); most > 0 && (k > 0 || toHero(w, f).d > m.reach); k--, most--) { const { a, d } = toHero(w, f), b = D.fly || w.level.walkLine(f.x, f.z, w.p.x, w.p.z, 0.4) ? a : Math.atan2(...(w.level.flowDir(f.x, f.z).reverse() as [number, number])); f.face = turn(f.face, b, 0.1); if (d > stop) walk(w, f, f.face, pace(f) * (two ? 1.12 : 1) * (1 + clamp((d - 3.6) / 4.6) * 1.15)); else if (m.keep && d < m.keep - 1.2) walk(w, f, a + Math.PI, pace(f) * 0.7); [f.x, f.z] = inRing(f, f.x, f.z, f.r + 0.2); yield; }
    yield* deal(w, f, m, two); if (m === second) yield* open(w, f, D.role === 'sub' ? 1.5 : 1.9, 'spent'); else { f.st = 'recover'; f.t = 0; yield* wait(m.recover); }
  }
}

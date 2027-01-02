import { answer, decisions, greeting, commit, supperLines, scenery, voices } from './conversations.ts';
// The session: quests, routes, rewards, saves and what changes in town. No DOM here, so tests can play it.
import S from '../data/story.json' with { type: 'json' };
import * as R from './rules.ts';
import { ROOMS, ROUTES, before, routeOf, type Route } from './routes.ts';
import { ZONES, zoneOf } from './zones.ts';
import { floorIn, type RoomDef } from './level.ts';
import { Lane } from './lane.ts';
import { REGIONS, districtAt, facts, landmarks, nookFlag, nooks, sightFlag } from './places.ts';
import { HERO_IDS, MEMORY_IDS, TRACKS, type EndingId, type HeroId, type MemoryId, type Profile, type Track } from './types.ts';
import { ENEMIES, LEADS, World, type Ev, type Intent } from './world.ts';
import { SEATS, about, onMap, seen, sitesFor, won } from './sites.ts';
import { Errands } from './errands.ts';
import { barsOn, trackOf } from './quests.ts';
import { ASIDES, VERSES } from './chapters.ts';
import { Rng, hashStr } from '../core/util.ts';
import type { Saves } from '../save/save.ts';

export const STORY = S; export type Line = [string, string];
export type Ask =
  | { ui: 'scene'; title?: string; lines: Line[]; contact?: string; then?: Ask; place?: 'table' | 'here'; look?: string; tag?: string }
  | { ui: 'quest'; id: string } | { /** one of the optional quests, on offer: from somebody, or from a note */ ui: 'errand'; id: string; note?: boolean; then?: Ask } | { /** something to solve, and which of several spots it is at */ ui: 'riddle'; id: string; n?: number } | { ui: 'choose'; id: string } | { /** what was left with her */ ui: 'memento'; id: string } | { ui: 'reward'; title: string; xp: number; crowns: number; brass?: number; /** a tempering that came with it */ track?: Track; keep?: string; levels: number; then?: Ask }
  | { ui: 'memory'; id: MemoryId; then?: Ask } | { ui: 'forge' } | { ui: 'talents'; bell: boolean } | { ui: 'loft' } | { ui: 'ferry' } | { /** the bag is full and there is something on the ground */ ui: 'swap'; id: number } | { /** one tempering, free */ ui: 'gift'; title: string; then?: Ask } | { ui: 'hatch' } | { ui: 'note' } | { ui: 'death'; first: boolean } | { ui: 'travel'; room: string; at?: [number, number] } | { ui: 'ending'; id: EndingId } | { ui: 'none' };
export interface Near { id: string; label: string; x: number; z: number; run: () => Ask | null }
/** Someone standing about. `who` and `hero` have eight standing views and turn to whoever talks to them. */
export interface Actor { id: string; cell: string; x: number; z: number; y?: number; flip?: boolean; hero?: HeroId; who?: string; dir?: string; /** a short round to walk, for people with no fixed place */ path?: [number, number][] }
/** Where the waypoint points: who to talk to, what to use, which way to go. */
export interface Guide { x: number; z: number; k: 'talk' | 'boat' | 'go' | 'use' | 'foe' | 'boss'; label: string; /** the person it is about */ who?: string }
export type Note = { k: 'toast' | 'level' | 'room' | 'phase' | 'hint' | 'crowns' | 'saved' | 'nosave' | 'objective' | 'find' | 'keep' | 'brass' | 'hood' | 'sight' | 'nook' | 'secret' | 'way' | 'thought' | 'verse'; text: string; v?: number };

/** A pack's leader goes by its habit as well as its name: “Stubborn Nan Orrick”, “The stubborn piano teacher”, “Wenna’s stubborn brother”. */
export const styled = (lead: string, n: string) => { const a = LEADS[lead].name, l = a.toLowerCase(), own = n.indexOf('’s '), the = /^The (other )?/.exec(n)?.[0]; return own > 0 ? `${n.slice(0, own + 3)}${l} ${n.slice(own + 3)}` : the ? `${the}${l} ${n.slice(the.length)}` : `${a} ${n.replace(/^(Old|Little) /, q => q.toLowerCase())}`; };

/** Where the children wait for somebody coming in by the lane. */
const CORNER: Record<string, [number, number]> = { pell: [5.1, 7], minnow: [6.5, 7.6] };
export class Game {
  saves: Saves; p!: Profile; world!: World; /** the area she is in, in the coordinates of the map she is on */ def!: RoomDef; notes: Note[] = []; queue: Ask[] = []; /** seconds until what has been won is written down */ private owed = 0; /** back from a trip with something for Oren: the arrow goes by way of his forge, once */ private laden = false; deadT = 0; assist = true; carry: { talk: Record<string, number> } = { talk: {} }; /** the walk into town, while she is on it */ lane: Lane | null = null; onEvent: ((e: Ev) => void) | null = null; skipIntro = false; readonly errands = new Errands(this);
  constructor(saves: Saves) { this.saves = saves; }
  note(k: Note['k'], text: string, v?: number) { this.notes.push({ k, text, v }); } get flags() { return this.p.flags; }
  save(): boolean { const ok = this.saves.save(this.p); if (!ok) this.note('nosave', 'Couldn’t save. Your last safe save is still intact.'); return ok; }

  // ---------------------------------------------------------------- lifecycle
  start(slot: number, hero: HeroId, seed = (Date.now() ^ (slot * 7919)) >>> 0, walk = !this.skipIntro) { this.saves.erase(slot); this.carry.talk={}; this.p = R.newProfile(hero, slot, seed); this.p.quests.loaf = 'offered'; this.p.objective = 'Talk to Mara'; /* a new story starts on the lane outside the town, and that is where it starts again until she has walked it */ if (walk) { this.p.safeRoom = 'lane'; this.p.run = { id: 0, seed: this.p.rng.loot, route: 'lane', hard: false, cleared: [], claimed: [] }; } this.save(); this.enter(walk ? 'lane' : 'quay'); }
  /** Continue always returns to the last safe room. */
  resume(slot: number): boolean { const p = this.saves.load(slot); if (!p) return false; this.carry.talk={}; this.p = p; const s = R.stats(p); if (p.hp <= 0) p.hp = s.maxHp; p.hp = Math.min(p.hp, s.maxHp); this.enter(ROOMS[p.safeRoom] ? p.safeRoom : 'quay'); return true; }
  adopt(p: Profile) { this.p = p; this.enter(ROOMS[p.safeRoom] ? p.safeRoom : 'quay'); }

  /** Opens the map an area belongs to and sets her down in it: at its start, or at a spot given in that map's own coordinates. */
  enter(id: string, at?: [number, number]) {
    const p = this.p, base = ROOMS[id]; if (!base) throw new Error(`No room ${id}`); const route = routeOf(id), zone = zoneOf(id); if (route && !this.onRun(route)) this.openRun(route, false); if (route && p.run) { p.run.route = route.id; for (const r of before(route)) if (!p.run.cleared.includes(r)) p.run.cleared.push(r); }
    this.gather(); this.charted(); this.laden = id === 'quay' && !!this.world?.def.areas && !!p.flags.mark && R.worthAVisit(p); this.errands.settle(); let def = zone ? ZONES[zone] : this.shape(base); const shut = barsOn(p, (def.areas ?? [def]).map(a => a.id)); def = { ...def, gates: [...(def.gates ?? []), ...shut], facts: new Set(facts(p)) }; if (def.town) p.hp = R.stats(p).maxHp;
    this.world = new World(def, R.stats(p), { seed: R.runSeed(p, id) ^ (p.deaths * 977), hp: p.hp, at, area: id, done: p.run?.cleared, cleared: !zone && !!p.run?.cleared.includes(id), hard: !!p.run?.hard, assist: this.assist, sites: sitesFor(def, p) }); p.hp = this.world.p.hp; this.deadT = 0; (this.world as any).noIntro = !!p.flags.hart_demo || this.skipIntro; this.lane = def.lessons ? new Lane(def, p.hero, this.world) : null; this.sights = this.lane ? [] : landmarks(def); this.corners = this.lane ? [] : nooks(def); this.look = 0; this.spots = []; if (route && route.act >= 3) this.names(); const word = zone ? this.newcomers(zone) : ''; this.into(); if (word) this.note('hint', word); if (id === 'quay') this.homecoming();
  }
  /** She has come into an area, by boat or on foot. */
  private into() {
    const p = this.p, a = this.world.area, def = a.def, fresh = !p.flags[`seen_${a.id}`]; this.def = def; p.room = a.id; const r = routeOf(a.id); if (r && p.run) p.run.route = r.id; this.note('room', def.title ?? def.name); if (def.hint && fresh && !a.cleared) this.note('hint', (S.hints as Record<string, string>)[def.hint] ?? ''); p.flags[`seen_${a.id}`] = 1; /* the meal before the bell belongs before the bell: it comes back to her at the foot of the last stair */ if (a.id === 'dawn1a' && fresh && !p.flags.supper_dawn1 && !p.flags.done_dawn1) { p.flags.supper_dawn1 = 1; this.queue.push(this.supper('dawn1')); } this.progress(); if (def.safe) { p.safeRoom = a.id; this.save(); }
  }
  /** Somebody large has moved in since she was last on this map: a line about it, or nothing. */
  private newcomers(zone: string): string { const p = this.p, been = this.world.areas.some(a => p.flags[`seen_${a.id}`]), come = this.world.sites.filter(s => !p.flags[`here_${s.id}`]); for (const s of come) p.flags[`here_${s.id}`] = 1; return been && come.length ? (S.stirs as Record<string, string>)[zone] ?? '' : ''; }
  /** The chiefs she knows of on a map, where they stand, and whether they still do. */
  chiefs(def: RoomDef): { id: string; x: number; z: number; beaten: boolean }[] { const f = this.p.flags; return SEATS.filter(s => (f[seen(s.id)] && about(this.p, s.id)) || f[won(s.id)]).flatMap(s => { const q = onMap(s, def); return q ? [{ id: s.id, x: q.x, z: q.z, beaten: !!f[won(s.id)] }] : []; }); }
  /** Everything there is to walk to on this map: its areas and the passages between them. */
  get parts(): RoomDef[] { const d = this.world.def; return d.areas ? [...d.areas, ...(d.ways ?? [])] : [d]; }
  /** Whether the run in hand already covers this stretch: one run lasts for a whole zone. */
  private onRun(r: Route) { const q = this.p.run && ROUTES.find(x => x.id === this.p.run!.route); return !!q && (q.id === r.id || (!!zoneOf(r.rooms[0]) && zoneOf(q.rooms[0]) === zoneOf(r.rooms[0]))); }
  /** In the archive and tower every mask carries the name of a living resident. */
  private names() { const r = new Rng(hashStr(this.world.def.id, this.p.run?.seed ?? 1)), pool = S.residents.slice(); for (const f of this.world.foes) if (f.rank === 'regular' || f.rank === 'elite') { if (!pool.length) pool.push(...S.residents); const n = pool.splice(r.int(pool.length), 1)[0]; f.name = f.lead ? styled(f.lead, n) : n; } }
  /** A new run fills a zone with enemies again, from the landing she chose onward. What lies behind it stays quiet and open. */
  openRun(r: Route, hard: boolean) { const p = this.p; p.runs++; p.run = { id: p.runs, seed: (hashStr(`${p.runs}:${r.id}`, p.rng.loot) >>> 0), route: r.id, hard, cleared: before(r), claimed: [] }; }
  /** Room definitions that depend on earlier choices. */
  shape(d: RoomDef): RoomDef {
    const p = this.p; if (d.id !== 'quay') return d; let q:RoomDef = { ...d, props:[...d.props,...scenery(p)] };
    /* straight off the lane, the children are on the corner where she comes in */ if (p.flags.walked && p.quests.loaf === 'offered') q = { ...q, acts: d.acts!.map(a => (CORNER[a.id] ? { ...a, at: CORNER[a.id] } : a)) };
    if (p.memories.seed === 'returned') q = { ...q, floor: [...q.floor, { r: [26.5, 15.5, 29.5, 21], t: 'grass' }], props: [...q.props, ['trellis', 27.2, 20.4, { r: 0 }], ['sapling', 24.4, 21.2, { r: 0.2 }], ['potw', 28.9, 18.4], ['potw', 27, 17]] };
    if (p.flags.divingbell) q = { ...q, props: [...q.props, ['divingbell', 41.6, 17.6, { r: 0, y: -0.45 }]] }; return q;
  }
  travel(route: string, hard = false): Ask { const r = ROUTES.find(x => x.id === route)!, p = this.p; this.laden = false; if (p.quests.orens_map === 'active' && r.act === 2) { const w = R.payQuest(p, 'orens_map', { xp: S.quests.orens_map.xp }); if (w.paid) { this.note('toast', `${S.quests.orens_map.xp} XP for taking Oren’s map`); if (w.levels) this.levelled(w.levels); } } if (!this.onRun(r) || p.run!.hard !== hard || this.finished(r)) this.openRun(r, hard); this.save(); return { ui: 'travel', room: r.rooms[0] }; }
  finished(r: Route) { return this.onRun(r) && this.p.run!.cleared.includes(r.rooms[r.rooms.length - 1]); }
  routes() { return ROUTES.filter(r => r.open(this.p)); }

  // ---------------------------------------------------------------- each tick
  step(i: Intent) { const w = this.world, p = this.p; w.assist = this.assist; w.full = R.bagFull(p); w.step(i); if (this.owed > 0 && (this.owed -= 1 / 60) <= 0) this.save(); p.time += 1 / 60; p.hp = Math.max(0, w.p.hp); const all = w.drain(); for (const e of all) { this.handle(e); this.onEvent?.(e); } if (this.lane) { this.lane.step(w, all); if (this.lane.done) this.arrive(); } else if (--this.look < 0) { this.look = 15; this.survey(); } if (w.p.act === 'dead') { this.deadT += 1 / 60; if (this.deadT > 1.5 && this.deadT < 9) { this.deadT = 99; const first = !p.flags.firstloss; p.deaths++; if (first) p.flags.firstloss = 1; this.save(); this.queue.push({ ui: 'death', first }); } } }
  /** At the end of the lane, or past it: into the town by way of Back Street, where the children have been watching for her. */
  arrive() { this.gather(); this.lane = null; const p = this.p; p.flags.walked = 1; p.run = null; p.safeRoom = 'quay'; p.hp = R.stats(p).maxHp; this.queue.push({ ui: 'travel', room: 'quay', at: [5.6, 4.2] }, { ui: 'scene', lines: S.lane.arrive as Line[] }); }
  private levelled(n: number) { const p = this.p; this.world?.refresh(R.stats(p), R.TUNING.growth.hpPerLevel * n); this.world?.surge(); this.note('level', `Level ${p.level}`, R.pointsFree(p)); }
  private handle(e: Ev) {
    const p = this.p, w = this.world, act = this.def.act;
    if (e.k === 'kill' && e.uid) { const d = ENEMIES[e.what], c = R.claimKill(p, e.uid, e.rank, act, { xp: d?.xp, crowns: d?.crowns, lead: !!e.lead, role: d?.role }); if (c.paid) { p.met[e.what] = (p.met[e.what] ?? 0) + 1; c.hearts = e.rank === 'boss' ? 5 : e.rank === 'chief' ? 4 : e.lead || e.rank === 'elite' ? 2 : 0; this.spill(c, e); if (c.levels) this.levelled(c.levels); if (e.rank === 'boss') { this.bossDown(e.what); this.save(); } else if (e.rank === 'chief') { this.chiefDown(e.what); this.save(); } else this.owed ||= 2; } }
    else if (e.k === 'break' && e.of && e.uid) { this.spill(R.claimBreak(p, e.uid, e.what, act), e); this.owed ||= 2; }
    else if (e.k === 'take') this.taken(e);
    else if (e.k === 'area') this.into();
    else if (e.k === 'clear' && p.run && !p.run.cleared.includes(e.area)) { p.run.cleared.push(e.area); p.hp = w.p.hp; const r = routeOf(e.area)!; if (this.finished(r)) { if (!p.flags[`done_${r.id}`]) { p.flags[`done_${r.id}`] = 1; if (r.supper && !p.flags[`supper_${r.supper}`]) p.flags[`supper_${r.supper}`] = 1; } this.progress(); } this.errands.ways(); this.save(); this.note('toast', 'The way is open.'); }
    else if (e.k === 'station') { if (e.what === 'valve' && !p.flags[`valve_${this.def.id}`]) { p.flags[`valve_${this.def.id}`] = 1; this.queue.push({ ui: 'scene', lines: S.furnace as Line[] }); this.save(); } if (e.what === 'page') this.note('toast', 'You’re carrying a page. Match its mark to a lit desk.'); }
    else if (e.k === 'chiefstart') { p.flags[seen(e.what)] = 1; this.owed ||= 2; }
    else if (e.k === 'phase') this.note('phase', (S.phases as Record<string, string[]>)[e.what]?.[e.n - 1] ?? '', e.n);
    else if (e.k === 'hint') { if (e.id === 'lane') p.flags.hart_demo = 1; this.note('hint', (S.hints as Record<string, string>)[e.id] ?? ''); } else if (e.k === 'hurt') p.hp = w.p.hp;
  }
  /** Coins and brass are paid at once and shown flying over; the purse on screen counts them as they land. Finds only count once she has them. */
  private spill(c: R.Spoils, e: Ev) { const w = this.world, x = e.x!, z = e.z!, n = Math.min(7, c.crowns); for (let i = 0; i < n; i++) w.drop('crown', x, z, undefined, Math.floor(c.crowns / n) + (i < c.crowns % n ? 1 : 0)); for (let i = 0; i < c.brass; i++) w.drop('brass', x, z); for (let i = 0; i < c.hearts; i++) w.drop('heart', x, z); for (const k of c.finds) w.drop('find', x, z, undefined, 1, k); if (c.keep) w.drop('keep', x, z, undefined, 1, c.keep); if (c.keep) w.refresh(R.stats(this.p)); }
  /** Something has reached her hands. */
  private taken(e: Ev) { const p = this.p; if (e.what === 'find') { const f = R.stow(p, e.of); if (!f) { const q = this.world.drop('find', e.x!, e.z!, undefined, 1, e.of); q.stay = true; return; } this.note('find', e.of, R.slotsOf(p) - p.bag.length); this.owed ||= 2; if (R.bagFull(p)) this.note('toast', 'Your bag is full.'); } else if (e.what === 'keep') this.note('keep', e.of); else if (e.what === 'brass') this.note('brass', '', e.n); }
  /** Picks up what was still in the air when she left. */
  private gather() { for (const q of this.world?.drops ?? []) if (q.k === 'find' && !q.stay && !q.dead) R.stow(this.p, q.of); }
  /** Leaves one thing from the bag behind to make room for what is on the ground. */
  swap(id: number, uid: string): boolean { const w = this.world, q = w.drops.find(d => d.id === id && !d.dead), l = q && R.leaveBehind(this.p, uid); if (!q || !l?.ok) return false; q.dead = true; const f = R.stow(this.p, q.of)!; f.fresh = false; const r = w.drop('find', w.p.x, w.p.z, undefined, 1, l.k); r.stay = true; this.save(); return true; }
  private bossDown(k: string) {
    const p = this.p, got = (m: MemoryId) => { if (R.gainMemory(p, m)) { this.addClue(m); this.note('toast', `You found a memory: ${S.memories[m].name}`); return true; } return false; };
    if (k === 'hart') { if (got('breakfast')) { p.flags.stamp = 1; p.quests.loaf = 'ready'; } } else if (k === 'foreman') { if (got('blueprint')) { p.quests.foundry = 'ready'; p.flags.divingbell = 1; this.queue.push({ ui: 'scene', title: 'The casting', lines: S.mould as Line[] }); } } else if (k === 'index') { if (got('testlog')) { p.quests.register = 'ready'; this.queue.push({ ui: 'scene', title: 'The register', lines: S.register as Line[] }); } } else if (k === 'bell' && !p.flags.bell) { p.flags.bell = 1; const w = R.payQuest(p, 'tower', { xp: S.quests.tower.xp }); if (w.levels) this.levelled(w.levels); this.queue.push({ ui: 'scene', title: 'The thirteenth toll', lines: S.vale_free as Line[] }); }
    this.progress();
  }
  /** A chief is beaten, once and for all. The first time is the only time, so what it leaves is given here and nowhere else. */
  private chiefDown(k: string) { const p = this.p; if (p.flags[won(k)]) return; p.flags[won(k)] = 1; p.flags[seen(k)] = 1; this.errands.beaten(k); this.progress(); }
  addClue(m: string) { if (!this.p.journal.includes(m)) this.p.journal.push(m); }
  progress() { this.p.objective = this.objective(); }
  /** Something about one of the optional quests is different now. */
  changed() { this.progress(); this.save(); this.look = 0; }
  objective(): string { const p = this.p; return this.lane ? S.lane.goal : p.pin && p.side[`bw_${p.pin.toLowerCase()}`]?.status === 'active' ? trackOf(p, p.pin) : this.aim()[0]; }
  /** What to do next, and who or where it is: somebody on the quay, a stretch of a zone, or nothing in particular. */
  aim(): [text: string, at: string] { const a = this.story(); return this.laden && this.def?.town && !/^[a-z]/.test(a[1]) ? ['Take what you found to Oren', 'oren'] : a; }
  private story(): [text: string, at: string] {
    const p = this.p, q = p.quests, f = p.flags, Q = S.quests, on = (r: string) => !!this.def && zoneOf(this.def.id) === zoneOf(r); if (q.loaf === 'offered') return ['Talk to Mara', 'mara']; if (q.loaf === 'active') return [on('orchard1') ? 'Follow the flour prints through the orchard' : Q.loaf.objective, '>orchard']; if (q.loaf === 'ready') return ['Return the stamp to Mara', 'mara']; if (!f.mark) return ['Oren wants a look at that stamp', 'oren']; if (q.orens_map === 'offered') return ['Take Oren’s map', 'oren'];
    if (q.orens_map === 'active') return [Q.orens_map.objective, '>sluice']; if (!f.done_sluice) return ['Turn the furnace on Sluice Row', '>sluice']; if (!f.done_casting) return ['Turn the second furnace on the Casting Floor', '>casting']; if (!f.done_mould) return ['Bait the Foreman into striking the mould', '>mould']; if (q.foundry === 'ready') return [Q.foundry.objective, 'oren']; if (q.archive === 'offered') return ['Talk about the diving bell', this.archivist()];
    if (!f.done_stacks) return [on('stacks1') ? 'Find a way through the stacks' : Q.archive.objective, '>stacks']; if (!f.done_scriptorium) return ['Match the pages in the scriptorium', '>scriptorium']; if (!f.done_index) return ['Find the register', '>index']; if (q.register === 'ready') return [Q.register.objective, 'mara']; if (q.tower === 'offered') return ['Talk to Mara before dawn', 'mara'];
    if (!f.done_dawn3) return [on('dawn3a') ? 'Climb through yesterday’s dawn' : Q.tower.objective, '>dawn3']; if (!f.done_dawn2) return ['Climb through the dawn before', '>dawn2']; if (!f.done_dawn1) return ['Reach the bell', '>dawn1']; if (p.endings.length) return ['The quay is yours. Harder ferry routes are open.', '']; return ['Decide at the hatch', '>hatch'];
  }
  /** The area she has to be in next: for the quest she is following if there is one, or else for the story. Nothing once there is nowhere in particular to be. */
  bound(): string | undefined { const t = this.p.pin ? this.errands.goal(this.p.pin) : null; if (t) return t.area; const at = this.aim()[1]; return !at ? undefined : at[0] === '>' ? ROUTES.find(r => r.id === at.slice(1))?.rooms[0] : at === 'nell' ? 'hatch' : 'quay'; }
  /** The ferry that goes there, or the next one the story will want. */
  crossing(): Route | undefined { const open = this.routes(), to = this.bound(), at = this.story()[1], r = to && to !== 'quay' ? routeOf(to) : at[0] === '>' ? ROUTES.find(q => q.id === at.slice(1)) : undefined; return (r && open.includes(r) ? r : undefined) ?? open.find(q => !this.p.flags[`done_${q.id}`]) ?? open.at(-1); }
  /** The next spot to walk to for the current objective, on the map she is on. Nothing when she is already where the work is. */
  guide(): Guide | null {
    if (this.lane) return this.lane.guide(this.world); const mine = this.p.pin ? this.lead(this.p.pin) : null; if (mine) return mine; const at = this.aim()[1], w = this.world, h = w.p, far = (x: number, z: number) => Math.hypot(x - h.x, z - h.z); if (!at || h.act === 'dead') return null; const to = at[0] === '>' ? ROUTES.find(r => r.id === at.slice(1))! : null;
    if (this.def.town) { if (to) { const e = this.def.exits.find(e => e.to === 'ferry')!; return { x: e.at[0], z: e.at[1], k: 'boat', label: 'The ferry' }; } const i = this.siblings().indexOf(at as HeroId), a = this.def.acts!.find(a => a.id === (i < 0 ? at : `sib${i}`)); return a ? { x: a.at[0], z: a.at[1], k: 'talk', who: at, label: (S.speakers as Record<string, { name: string }>)[at]?.name ?? at } : null; }
    const zone = zoneOf(this.def.id); if (!zone) return null;
    if (!to || zoneOf(to.rooms[0]) !== zone) return this.boat(); const chain = [...before(to), ...to.rooms].filter(r => r !== 'sidepath'), next = chain.find(r => !w.areas.find(a => a.id === r)!.cleared) ?? chain.at(-1)!;
    if (next === this.def.id) return this.work(); const hop = this.hops(this.def.id, next)[0], q = w.areas.find(a => a.id === hop)!.def, gate = w.gates.find(g => g.def.id === `gate:${this.def.id}`); // the near side of the passage first, then the far side
    if (gate && hop !== 'sidepath' && this.def.id !== 'sidepath' && floorIn(this.def, h.x, h.z) > 0) { const l = gate.def.l; return { x: (l[0] + l[2]) / 2, z: (l[1] + l[3]) / 2, k: 'go', label: q.name }; } return { x: q.start[0], z: q.start[1], k: 'go', label: q.name };
  }
  /** The nearest boat home that will take her. */
  private boat(): Guide | null { const w = this.world, h = w.p; let best: Guide | null = null, d = 1e9; for (const q of this.parts) for (const e of q.exits) { if (e.to !== 'quay' || (e.need === 'clear' && !w.areas.find(a => a.id === q.id)?.cleared)) continue; const k = this.hops(this.def.id, q.id).length * 60 + Math.hypot(e.at[0] - h.x, e.at[1] - h.z); if (k < d) { d = k; best = { x: e.at[0], z: e.at[1], k: 'boat', label: 'Boat home' }; } } return best as Guide | null; }
  /** The way to the next step of the optional quest her arrow points at. */
  private lead(id: string): Guide | null {
    const t = this.errands.goal(id); if (!t || this.world.p.act === 'dead') return null; if (t.who === 'nell') { const a = this.parts.flatMap(q => q.acts ?? []).find(a => a.id === 'nell'); if (a) [t.x, t.z] = a.at; } else if (t.who) { const who = t.who, i = this.siblings().indexOf(who as HeroId), a = this.def.town ? this.def.acts!.find(a => a.id === (i < 0 ? who : `sib${i}`)) : undefined; return a ? { x: a.at[0], z: a.at[1], k: 'talk', who, label: (S.speakers as Record<string, { name: string }>)[who]?.name ?? who } : this.def.town ? null : this.boat(); }
    if (t.area === this.def.id && this.def.town) return { x: t.x, z: t.z, k: t.k, label: t.label }; if (this.def.town) { const e = this.def.exits.find(e => e.to === 'ferry'); return e ? { x: e.at[0], z: e.at[1], k: 'boat', label: 'The ferry' } : null; } if (!zoneOf(t.area) || zoneOf(t.area) !== zoneOf(this.def.id)) return this.boat();
    if (Number.isNaN(t.x)) { const a = this.parts.flatMap(q => q.acts ?? []).find(a => a.kind === 'seed'); if (a) [t.x, t.z] = a.at; } const hop = t.area === this.def.id ? '' : this.hops(this.def.id, t.area)[0]; if (!hop || hop === t.area) return { x: t.x, z: t.z, k: t.k, label: t.label }; const q = this.world.areas.find(a => a.id === hop)!.def; return { x: q.start[0], z: q.start[1], k: 'go', label: q.name };
  }
  /** What is left to do in this area: the boss, the nearest thing to turn, or the nearest enemy still standing. */
  private work(): Guide | null {
    const w = this.world, h = w.p, near = <T>(l: T[], at: (t: T) => [number, number]) => l.map(t => ({ t, d: Math.hypot(at(t)[0] - h.x, at(t)[1] - h.z) })).sort((a, b) => a.d - b.d)[0]?.t; const boss = w.foes.find(f => f.area === w.here && f.rank === 'boss' && !f.dead); if (boss) return w.area.faced ? null : { x: boss.x, z: boss.z, k: 'boss', label: boss.def.name };
    const s = near(w.stations.filter(s => s.area === w.here && !s.done && !s.hidden && (s.def.kind === 'desk' ? w.carry === s.def.page : s.def.kind === 'page' ? w.carry === null : true)), s => s.def.at), f = near(w.foes.filter(f => f.area === w.here && !f.dead && !f.free && f.rank !== 'object'), f => [f.x, f.z]);
    if (f && (!s || s.def.kind === 'valve')) return { x: f.x, z: f.z, k: 'foe', label: 'Enemies ahead' }; if (s) return { x: s.def.at[0], z: s.def.at[1], k: 'use', label: s.def.label }; if (this.def.id === 'hatch') { const a = this.def.acts!.find(a => a.id === 'nell')!; return { x: a.at[0], z: a.at[1], k: 'talk', who: 'nell', label: 'Nell' }; } return null;
  }
  /** The areas to walk through from one to another, in order. */
  hops(from: string, to: string): string[] { const ways = (this.world.def.ways ?? []).map(w => w.id.split('>')), prev = new Map<string, string>([[from, '']]), q = [from]; for (const a of q) for (const [b, c] of ways) for (const n of a === b ? [c] : a === c ? [b] : []) if (!prev.has(n)) { prev.set(n, a); q.push(n); } const out: string[] = []; for (let a = to; a && a !== from && prev.has(a); a = prev.get(a)!) out.unshift(a); return out.length ? out : [to]; }

  // ---------------------------------------------------------------- what she has found of the world
  /** The landmarks on this map, and when to look round for them next. */ private sights: ReturnType<typeof landmarks> = []; /** the quiet corners of it, likewise */ private corners: ReturnType<typeof nooks> = []; private look = 0; /** what the optional quests have for her on this map, looked up now and then */ spots: ReturnType<Errands['marks']> = [];
  /** The name of the neighbourhood round her, for a zone. In town she is told when she walks into one. */
  hood(): string { const d = this.def, w = this.world; return w.def.areas ? districtAt(d.id, w.p.x - (d.at?.[0] ?? 0), w.p.z - (d.at?.[1] ?? 0))?.name ?? '' : ''; }
  /** A neighbourhood counts as found once she has set foot in it, and a landmark once she has come close enough to see what it is. Nothing is said about either before that. */
  private survey() {
    this.spots = this.errands.marks(); const p = this.p, w = this.world, d = this.def, [x, z] = [w.p.x - (d.at?.[0] ?? 0), w.p.z - (d.at?.[1] ?? 0)], n = districtAt(d.id, x, z); if (!n) return;
    if (!p.flags[`hood_${n.id}`]) { p.flags[`hood_${n.id}`] = 1; this.owed ||= 2; if (d.id === 'quay') this.note('hood', n.name); }
    /* a line of the rhyme, for whoever comes past its stone */ for (const [i, v] of VERSES.entries()) if (!p.flags[`verse_${i + 1}`] && w.areas.some(a => a.id === v.at[0]) && Math.hypot(v.at[1] - w.p.x, v.at[2] - w.p.z) < 3.6) { p.flags[`verse_${i + 1}`] = 1; this.owed ||= 2; this.note('verse', v.line, i); }
    for (const [f, line] of ASIDES) if (p.flags[f] && !p.flags[`said_${f}`]) { p.flags[`said_${f}`] = 1; this.owed ||= 2; this.note('thought', line); break; }
    /* a chief she has had a good look at is on her map from then on */ for (const s of w.sites) if (!p.flags[seen(s.id)] && Math.hypot(s.x - w.p.x, s.z - w.p.z) < s.r + 7.5) { p.flags[seen(s.id)] = 1; this.owed ||= 2; }
    for (const q of this.sights) { const k = sightFlag(q.id); if (p.flags[k] || Math.hypot(q.x - w.p.x, q.z - w.p.z) > 10.5) continue; p.flags[k] = 1; this.owed ||= 2; this.note('sight', (S.landmarks as Record<string, string>)[q.id]); }
    /* a corner well off the road is worth something to her */ for (const q of this.corners) { const k = nookFlag(q.id); if (p.flags[k] || Math.hypot(q.x - w.p.x, q.z - w.p.z) > q.r) continue; p.flags[k] = 1; this.owed ||= 2; const xp = R.TUNING.rewards.nook[d.act - 1], up = R.addXp(p, xp); this.note('nook', q.id, xp); if (up) this.levelled(up); }
  }
  /** A story from before the charts: wherever she has been counts as found, without any fuss. */
  private charted() { const p = this.p; /* the same for the rhyme, and for what she must have thought at the time */ for (const [i, v] of VERSES.entries()) if (p.flags[v.past]) p.flags[`verse_${i + 1}`] ??= 1; if (!this.world) for (const [f] of ASIDES) if (p.flags[f]) p.flags[`said_${f}`] ??= 1; if (p.flags.charted) return; p.flags.charted = 1; for (const r of REGIONS) for (const d of r.districts) { if (r.map === 'quay' ? d.id !== 'lantern-square' || !p.flags.seen_quay : !d.areas.some(a => p.flags[`seen_${a}`])) continue; p.flags[`hood_${d.id}`] = 1; for (const q of landmarks(r.map === 'quay' ? ROOMS.quay : ZONES[r.map])) if (q.district?.id === d.id && (r.map === 'quay' || p.flags[`seen_${q.area}`])) p.flags[sightFlag(q.id)] = 1; } }

  // ---------------------------------------------------------------- town
  /** Scenes that wait for the family: the quest hand-ins come first, then supper. */
  private homecoming() { const p = this.p; this.errands.home(); for (const r of ROUTES) if (r.supper && r.supper !== 'act1' && p.flags[`supper_${r.supper}`] === 1) this.queue.push(this.supper(r.supper)); this.progress(); }
  supper(id: string): Ask { const s = (S.suppers as unknown as Record<string, { title: string; lines: Line[] }>)[id]; this.p.flags[`supper_${id}`] = 2; this.save(); return { ui: 'scene', title: s.title, lines: [...supperLines(this.p,id,s.lines), ...this.errands.table()], place: 'table' }; }
  /** The player's own hero never talks in the third person: their lines pass to a sibling. */
  voices(l: Line[]): Line[] { const h = this.p.hero, alt = HERO_IDS.filter(x => x !== h); let i = 0; return l.map(([w, t]) => (w === h ? [alt[i++ % 3], t] : [w, t]) as Line); }
  mood(m: MemoryId): 'before' | 'returned' | 'kept' { const s = this.p.memories[m]; return s === 'none' ? 'before' : s === 'returned' ? 'returned' : 'kept'; }
  /** What somebody has to say about a promise she made comes before anything they would like done. It is only put first once. */
  private heard(id: string): Ask | null { const k = Object.keys(decisions).find(d => answer(this.p, d)?.witness[0] === id && !this.p.flags[`heard_${d}`]); if (!k) return null; this.p.flags[`heard_${k}`] = 1; this.save(); return { ui: 'scene', lines: [answer(this.p, k)!.witness] }; }
  private idle(id: string, set: string[]): Ask { const n = this.carry.talk[id] ?? 0; this.carry.talk[id] = n + 1; const text = id==='mara' ? set[n % set.length] : greeting(this.p,id,n,set);
    return { ui:'scene', lines:[[id,text]] };  }
  reply(id:string,index:number) {
    if(!commit(this.p,id,index))return false;
    this.save();
    return true;
  }
  talk(id: string): Ask {
    const event=this.meet(id);
    if(id==='oren'){
      const shown=(a?: Ask): boolean => !!a && (a.ui==='forge' || ('then' in a && shown(a.then)));
      this.laden=!shown(event) && !!this.p.flags.mark && R.worthAVisit(this.p);
      this.progress();
    }
    if(event.ui==='scene' && event.place!=='table' && voices[id]){
      event.contact=id;
      if(id==='mara' && event.lines.length===1 && this.p.quests.loaf==='active')
        event.lines=[[id,voices.mara.hero[this.p.hero]],...event.lines];
    }
    return event;
  }
  private meet(id: string): Ask {
    const E = this.errands, p = this.p, q = p.quests, f = p.flags, sc = (k: string, then?: Ask): Ask => ({ ui: 'scene', lines: (S as unknown as Record<string, Line[]>)[k], then });
    if (id === 'mara') {
      if (q.loaf === 'offered') return { ui: 'quest', id: 'loaf' }; if (q.loaf === 'active') return E.talk('mara') ?? sc('mara_wait'); if (q.loaf === 'ready') return sc('mara_turnin', this.turnIn());
      if (f.supper_act1 === 1) return this.supper('act1'); if (q.register === 'ready') return this.readRegister(); if (q.tower === 'offered') return { ui: 'quest', id: 'tower' }; if (['held', 'active', 'loft'].includes(p.memories.breakfast) && !f.asked_breakfast_today) { f.asked_breakfast_today = 1; return { ui: 'memory', id: 'breakfast' }; } delete f.asked_breakfast_today; return this.heard('mara') ?? E.talk('mara') ?? this.idle('mara', S.mara_idle[this.mood('breakfast')]);
    }
    if (id === 'oren') { const store: Ask = { ui: 'forge' }; if (q.loaf === 'done' && !f.mark) { f.mark = 1; q.orens_map = 'offered'; this.progress(); this.save(); return sc('oren_mark', { ui: 'quest', id: 'orens_map' }); } if (q.orens_map === 'offered') return { ui: 'quest', id: 'orens_map' }; if (q.foundry === 'ready') return sc('oren_foundry', this.foundryReward()); if (['held', 'active', 'loft'].includes(p.memories.blueprint) && q.foundry === 'done' && !f.asked_blueprint_today) { f.asked_blueprint_today = 1; return { ui: 'memory', id: 'blueprint', then: store }; } delete f.asked_blueprint_today; if (p.memories.blueprint === 'returned' && !f.freeweapon) return this.gift(); if (!f.met_oren) { f.met_oren = 1; return {ui:'scene',lines:[['oren',voices.oren.hero[p.hero]],...S.oren_first as Line[]],then:store}; } return E.talk('oren', store) ?? store; }
    if (id === 'lio') { if (['held', 'active', 'loft'].includes(p.memories.seed) && !f.asked_seed_today) { f.asked_seed_today = 1; return { ui: 'memory', id: 'seed' }; } delete f.asked_seed_today; if (!f.met_lio) { f.met_lio = 1; return {ui:'scene',lines:[['lio',voices.lio.hero[p.hero]],...S.lio_first as Line[]]}; } return this.heard('lio') ?? E.talk('lio') ?? this.idle('lio', S.lio_idle[this.mood('seed')]); }
    if (['wenna', 'harl', 'tobin', 'pell', 'minnow'].includes(id)) return this.heard(id) ?? E.talk(id) ?? this.idle(id, (S as unknown as Record<string, string[]>)[`${id}_idle`]);
    if (HERO_IDS.includes(id as HeroId)) { if (q.foundry === 'done' && q.archive === 'offered' && id === this.archivist()) return { ui: 'quest', id: 'archive' }; return E.talk(id) ?? this.idle(id, (S.sib_idle as Record<string, string[]>)[id]); }
    if (id === 'nell') { /* news of the leaf can't wait, even for the log */ if (f.answered_nell && E.brings('nell')) return E.talk('nell')!; if (['held', 'active', 'loft'].includes(p.memories.testlog)) return { ui: 'memory', id: 'testlog' }; if (!f.met_nell) { f.met_nell = 1; this.save(); return sc('nell_first', { ui: 'note' }); } if (!f.answered_nell) return { ui: 'note' }; return E.talk('nell', this.review()) ?? this.review(); } if (id === 'vale') {
      const promise=answer(p,'nell');
      if(promise)return {ui:'scene',lines:[promise.witness,...(p.memories.testlog==='returned'?S.vale_log:S.vale_first) as Line[]]};
      return p.memories.testlog === 'returned' ? sc('vale_log') : sc('vale_first');
    } return { ui: 'none' };
  }
  archivist(): HeroId { return this.p.hero === 'sera' ? 'kit' : 'sera'; }
  siblings(): HeroId[] { return HERO_IDS.filter(h => h !== this.p.hero); }
  acceptQuest(id: string): Ask { const p = this.p, q = p.quests; if (q[id] !== 'offered') return { ui: 'none' }; q[id] = 'active'; if (id === 'orens_map') this.laden = R.worthAVisit(p); this.progress(); this.note('objective', p.objective); this.save(); return { ui: 'none' }; }
  /** Pays Mara's quest exactly once, then asks about the memory. */
  turnIn(): Ask { const p = this.p, Q = S.quests.loaf; if (p.quests.loaf !== 'ready') return { ui: 'none' }; const r = R.payQuest(p, 'loaf', { xp: Q.xp, crowns: Q.crowns }); if (r.paid) { R.temper(p, 'guard', true); this.world.refresh(R.stats(p)); p.flags.supper_act1 = 1; if (r.levels) this.levelled(r.levels); } this.progress(); this.save(); return { ui: 'reward', title: Q.title, xp: Q.xp, crowns: Q.crowns, track: 'guard', levels: r.levels, then: { ui: 'memory', id: 'breakfast', then: undefined } }; }
  private foundryReward(): Ask { const p = this.p, Q = S.quests.foundry; const r = R.payQuest(p, 'foundry', { xp: Q.xp, crowns: Q.crowns }); if (r.paid) { R.temper(p, 'strike', true); this.world.refresh(R.stats(p)); p.quests.archive = 'offered'; if (r.levels) this.levelled(r.levels); } this.progress(); this.save(); return { ui: 'reward', title: Q.title, xp: Q.xp, crowns: Q.crowns, track: 'strike', levels: r.levels, then: { ui: 'memory', id: 'blueprint' } }; }
  private readRegister(): Ask { const p = this.p, Q = S.quests.register; const r = R.payQuest(p, 'register', { xp: Q.xp, crowns: Q.crowns }); if (r.paid) { p.quests.archive = 'done'; p.quests.tower = 'offered'; if (r.levels) this.levelled(r.levels); } this.progress(); this.save(); return { ui: 'reward', title: Q.title, xp: Q.xp, crowns: Q.crowns, levels: r.levels, then: { ui: 'quest', id: 'tower' } }; }
  /** Oren's thanks for the drawing of the bell: one tempering, free, of her choice. */
  gift(): Ask { const p = this.p; if (p.flags.freeweapon) return { ui: 'none' }; /* nothing left for him to temper: he gives her the metal instead */ if (TRACKS.every(t => p.temper[t] >= R.STEPS)) { p.flags.freeweapon = 1; p.crowns += 200; p.brass += 4; this.save(); return { ui: 'none' }; } return { ui: 'gift', title: 'Oren opens the sluice workshop' }; }
  takeGift(t: Track): Ask { const p = this.p; if (p.flags.freeweapon) return { ui: 'none' }; if (R.temper(p, t, true).ok) { p.flags.freeweapon = 1; this.world.refresh(R.stats(p)); this.save(); } return { ui: 'none' }; }
  memory(m: MemoryId, choice: 'return' | 'keep'): Ask { const p = this.p; let out: Ask = { ui: 'none' }; if (choice === 'return') { if (!R.returnMemory(p, m).ok) return out; this.world.refresh(R.stats(p)); const late = m === 'breakfast' && p.flags.supper_act1 === 2; out = { ui: 'scene', lines: (m === 'breakfast' ? (late ? S.mara_late_return : S.mara_returned) : m === 'blueprint' ? S.oren_returned : m === 'seed' ? S.lio_returned : S.nell_log) as Line[], then: m === 'blueprint' ? this.gift() : m === 'breakfast' && p.flags.supper_act1 === 1 ? undefined : undefined }; } else out = { ui: 'scene', lines: (m === 'breakfast' ? S.mara_kept : m === 'blueprint' ? S.oren_kept : m === 'seed' ? S.lio_kept : [['nell', 'All right. Will you fold the corner over? I’d like to know where we got to.']]) as Line[] };
    // Keeping the log still lets Nell tap the tune. A later conversation
    // offers the log again so it can still be returned before choosing.
    if(m==='testlog' && choice==='keep' && p.room==='hatch' && out.ui==='scene'){
      if(p.flags.met_nell)out.then=p.flags.answered_nell?this.review():{ui:'note'};
      else {
        p.flags.met_nell=1;
        out.then={ui:'scene',contact:'nell',lines:S.nell_first as Line[],then:{ui:'note'}};
      }
    }
    this.progress(); this.save(); return out;
  }

  // ---------------------------------------------------------------- things nearby
  near(): Near | null {
    const w = this.world, p = this.p, h = w.p, d = (x: number, z: number) => Math.hypot(h.x - x, h.z - z); if (h.act === 'dead') return null; /* a supper she hasn't been home for comes back to her where she rests */ const recalled = (then: Ask): Ask => { const r = ROUTES.find(r => r.supper && r.supper !== 'act1' && p.flags[`supper_${r.supper}`] === 1); return r ? { ...this.supper(r.supper), then } as Ask : then; }; const list: (Near & { d: number })[] = [], put = (id: string, x: number, z: number, r: number, label: string, run: () => Ask | null) => { const q = d(x, z); if (q <= r) list.push({ id, label, x, z, d: q, run }); };
    for (const q of w.drops) if (q.k === 'find' && q.stay && !q.dead && R.bagFull(p)) put(`find:${q.id}`, q.x, q.z, 1.4, `Make room for ${R.FINDS[q.of].name.replace(/^[A-Z]/, c => c.toLowerCase())}`, () => ({ ui: 'swap', id: q.id }));
    for (const q of this.parts) for (const a of q.acts ?? []) { const [x, z] = a.at; if (a.kind === 'bell') put(a.id, x, z, 1.7, a.label, () => { if (a.id !== 'qbell') { w.p.hp = R.stats(p).maxHp; p.hp = w.p.hp; if (a.area) p.safeRoom = a.area; w.ev({ k: 'heal', x: h.x, z: h.z, v: 0, why: 'bell' }); this.save(); } return a.id === 'qbell' ? { ui: 'talents', bell: true } : recalled({ ui: 'talents', bell: false }); }); else if (a.kind === 'chest' && !p.flags[a.id]) put(a.id, x, z, 1.7, a.label, () => { p.flags[a.id] = 1; const keep = R.gainKeep(p); p.brass += 3; for (let i = 0; i < 3; i++) w.drop('brass', x, z); if (keep) w.drop('keep', x, z, undefined, 1, keep); w.drop('find', x, z, undefined, 1, R.rollFind(p, this.def.act, R.TUNING.finds.chest)); w.refresh(R.stats(p)); this.save(); return null; }); else if (a.kind === 'seed' && p.memories.seed === 'none') put(a.id, x, z, 1.7, a.label, () => { R.gainMemory(p, 'seed'); this.addClue('seed'); this.save(); return { ui: 'scene', title: 'A brass seed', lines: [['', S.memories.seed.clue]] }; }); else if (a.kind === 'loft') put(a.id, x, z, 1.5, a.label, () => ({ ui: 'loft' })); else if (a.kind === 'npc') { const s = (S.speakers as Record<string, { name: string }>)[a.id]; put(a.id, x, z, 1.9, a.id === 'oren' ? 'Visit the forge' : `Talk to ${s?.name ?? a.id}`, () => this.talk(a.id)); } else if (a.kind === 'sib') { const id = this.siblings()[+a.id.slice(3)]; if (id) put(a.id, x, z, 1.8, `Talk to ${R.HERO[id].name}`, () => this.talk(id)); } }
    for (const q of this.parts) for (const e of q.exits) { const open = !e.need || (e.need === 'clear' ? !!w.areas.find(a => a.id === q.id)?.cleared : !!p.flags[e.need]); if (!open) continue; if (e.to === 'ferry') { if (this.routes().length) put('ferry', e.at[0], e.at[1], e.r ?? 1.5, e.label, () => ({ ui: 'ferry' })); continue; } put(e.id ?? e.to, e.at[0], e.at[1], (e.r ?? 1.4) + 0.3, e.label, () => ({ ui: 'travel', room: e.to, at: e.spawn })); }
    if (!this.lane) this.errands.near(put); /* something she has no room for lands at her feet, so it would always be the nearest. Anybody to talk to and any way out come before it */ const spare = (q: Near) => +q.id.startsWith('find:'); list.sort((a, b) => spare(a) - spare(b) || a.d - b.d); return list[0] ?? null;
  }
  /** Who stands where. The market fills up as memories come home. */
  cast(): Actor[] {
    const p = this.p, out: Actor[] = [], id = this.def.id, area = (n: string) => this.world.areas.find(a => a.id === n)?.def; const add = (n: string, cell: string, x: number, z: number, flip = false, o: Partial<Actor> = {}) => out.push({ id: n, cell, x, z, flip, ...o }); const back = MEMORY_IDS.filter(m => p.memories[m] === 'returned').length;
    const npc = (who: string, x: number, z: number, dir: string, y = 0) => out.push({ id: who, cell: '', x, z, who, dir, y });
    if (id === 'quay') { npc('mara', 9.9, 15, 'SE'); npc('oren', 21.9, 10.4, 'SE'); npc('lio', 22.2, 22.9, 'S'); npc('wenna', 12.8, 20.3, 'SE'); npc('harl', 19.2, 17.3, 'S'); npc('tobin', 50.5, 15.7, 'SE'); if (this.def.acts!.some(a => a.at === CORNER.pell)) { npc('pell', ...CORNER.pell, 'NE'); npc('minnow', ...CORNER.minnow, 'N'); } else { npc('pell', 20.4, 27.26, 'S', -0.24); npc('minnow', 21.5, 27.78, 'SW', -0.48); } add('cat', 'cat', 13.1, 17.6, false, { dir: 'SE', path: [[13.1, 17.6], [15.3, 19.2], [14.7, 14.4]] }); const s = this.siblings(), at: [number, number, string][] = [[27.5, 13.7, 'SW'], [17.9, 11.2, 'S'], [30.9, 15.2, 'NW']]; s.forEach((h, i) => out.push({ id: h, cell: '', x: at[i][0], z: at[i][1], hero: h, dir: at[i][2] })); const round = (gid: string, who: string, dir: string, ...path: [number, number][]) => out.push({ id: gid, cell: '', x: path[0][0], z: path[0][1], who, dir, path }); /* Neighbours about their day, whatever has been forgotten. There are only two of them to draw, so each keeps to a street of its own, and once they have a table to come back to they are in the square instead. */ if (back < 1) { round('na', 'guesta', 'SE', [10.6, 2.3], [17.4, 2.5], [23.6, 2.3]); round('nf', 'guestb', 'E', [5.3, 29.6], [10.4, 29.6], [9.6, 39.8], [17.2, 39.2]); } round('nc', 'guestb', 'SE', [29.4, 7.9], [39, 7.6], [41.6, 2.2], [35.4, 2.3]); round('nd', 'guesta', 'W', [55.2, 11.2], [51.4, 12.6]); add('cat2', 'cat', 7.4, 34.9, false, { dir: 'SE', path: [[7.4, 34.9], [11, 36], [9.6, 42]] }); if (back >= 1) round('guesta', 'guesta', 'NW', [13.6, 23.6], [16.4, 23.9], [16.2, 20.6]); if (back >= 2) round('guestb', 'guestb', 'SW', [19, 21.4], [18.2, 24.4]); if (back >= 3) { round('gc', 'guesta', 'W', [24.4, 18.8], [23.6, 15.4]); round('gd', 'guestb', 'SE', [11.4, 25.2], [14.2, 26.2], [12.6, 24.2]); } }
    const top = area('hatch'), ring = area('belfry'); if (top) { const spot = (n: string) => top.acts!.find(a => a.id === n)!.at, n = spot('nell'), v = spot('vale'); npc('nell', n[0], n[1] - 0.9, 'S'); if (p.flags.bell || id === 'hatch') npc('vale', v[0], v[1] - 0.9, 'SW'); }
    if (ring && !p.flags.bell && id !== 'hatch') npc('vale', ring.arena![0], ring.arena![1] - 2.1, 'N'); return out;
  }

  // ---------------------------------------------------------------- defeat and return
  retry(): Ask { this.p.hp = R.stats(this.p).maxHp; this.enter(this.def.id); return { ui: 'none' }; }
  home(): Ask { this.p.hp = R.stats(this.p).maxHp; return { ui: 'travel', room: 'quay' }; }
  firstLoss(): Ask { return { ui: 'scene', title: 'The good side', lines: S.firstloss as Line[], place: 'table' }; }

  // ---------------------------------------------------------------- the hatch
  endings(): { id: EndingId; open: boolean }[] { return [{ id: 'rope', open: true }, { id: 'cut', open: true }, { id: 'gates', open: R.canOpenGates(this.p) }]; }
  /** Nell has asked for the last note, and has had it. */
  answered(): Ask { const f = this.p.flags; if (!f.answered_nell) { f.answered_nell = 1; this.changed(); } return this.review(); }
  /** Everything there is to look at before the choice. The first time Nell asks her to stay a minute, and once all three have their memories back they put the answer together between them. */
  review(): Ask { const p = this.p, f = p.flags, lines: Line[] = []; if (R.canOpenGates(p) && !f.saw_gap) { f.saw_gap = 1; lines.push(...S.hatch.gap as Line[]); } if (!f.hatch_seen) { f.hatch_seen = 1; lines.push(...S.hatch.stay as Line[]); } if (lines.length) this.changed(); return lines.length ? { ui: 'scene', lines, then: { ui: 'hatch' } } : { ui: 'hatch' }; }
  /** Who still hasn't had their memory back, and where it is: with her, or where she would have to go for it. */
  witnesses(): { id: MemoryId; to: string; back: boolean; hers: boolean }[] { return R.WITNESSES.map(id => { const s = this.p.memories[id]; return { id, to: (S.memories as unknown as Record<string, { to: string }>)[id].to, back: s === 'returned', hers: s !== 'none' && s !== 'returned' }; }); }
  /** Saves the moment before the choice, then records the ending. */
  choose(id: EndingId): Ask { const e = this.endings().find(x => x.id === id); if (!e?.open) return { ui: 'none' }; this.save(); this.saves.saveHatch(this.p); if (!this.p.endings.includes(id)) this.p.endings.push(id); this.saves.addEnding(id); this.p.flags.hardroutes = 1; this.save(); return { ui: 'ending', id }; }
  /** After the credits: back to the save made before the choice, keeping the album and harder routes. */
  beforeChoice(): boolean { const h = this.saves.loadHatch(this.p.slot); if (!h) return false; h.endings = this.p.endings.slice(); h.flags.hardroutes = 1; h.seq = this.p.seq; this.p = h; this.enter('hatch'); return true; }
}

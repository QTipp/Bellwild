import { answer, greeting, commit, supperLines, scenery, voices } from './conversations.ts';
// The session: quests, routes, rewards, saves and what changes in town. No DOM here, so tests can play it.
import S from '../data/story.json' with { type: 'json' };
import * as R from './rules.ts';
import { ROOMS, ROUTES, routeOf, type Route } from './routes.ts';
import type { RoomDef } from './level.ts';
import { HERO_IDS, MEMORY_IDS, type EndingId, type HeroId, type Item, type MemoryId, type Profile } from './types.ts';
import { World, type Ev, type Intent } from './world.ts';
import { Rng, hashStr } from '../core/util.ts';
import type { Saves } from '../save/save.ts';

export const STORY = S; export type Line = [string, string];
export type Ask =
  | { ui: 'scene'; title?: string; lines: Line[]; contact?: string; then?: Ask; place?: 'table' | 'here'; look?: string; tag?: string }
  | { ui: 'quest'; id: string } | { ui: 'reward'; title: string; xp: number; crowns: number; item?: Item; levels: number; then?: Ask }
  | { ui: 'memory'; id: MemoryId; then?: Ask } | { ui: 'store' } | { ui: 'talents'; bell: boolean } | { ui: 'loft' } | { ui: 'ferry' } | { ui: 'compare'; uid: string } | { ui: 'pick'; items: Item[]; title: string } | { ui: 'hatch' } | { ui: 'note' } | { ui: 'death'; first: boolean } | { ui: 'travel'; room: string; at?: [number, number] } | { ui: 'ending'; id: EndingId } | { ui: 'none' };
export interface Near { id: string; label: string; x: number; z: number; run: () => Ask | null }
/** Someone standing about. `who` and `hero` have eight standing views and turn to whoever talks to them. */
export interface Actor { id: string; cell: string; x: number; z: number; y?: number; flip?: boolean; hero?: HeroId; who?: string; dir?: string; /** a short round to walk, for people with no fixed place */ path?: [number, number][] }
export interface Loot { uid: string; x: number; z: number; name: string; grade: number; seen: boolean }
export type Note = { k: 'toast' | 'level' | 'room' | 'hint' | 'crowns' | 'saved' | 'nosave' | 'objective'; text: string; v?: number };

export class Game {
  saves: Saves; p!: Profile; world!: World; def!: RoomDef; notes: Note[] = []; loot: Loot[] = []; queue: Ask[] = []; deadT = 0; assist = true; carry: { talk: Record<string, number> } = { talk: {} }; onEvent: ((e: Ev) => void) | null = null; skipIntro = false;
  constructor(saves: Saves) { this.saves = saves; }
  note(k: Note['k'], text: string, v?: number) { this.notes.push({ k, text, v }); } get flags() { return this.p.flags; }
  save(): boolean { const ok = this.saves.save(this.p); if (!ok) this.note('nosave', 'Couldn’t save. Your last safe save is still intact.'); return ok; }

  // ---------------------------------------------------------------- lifecycle
  start(slot: number, hero: HeroId, seed = (Date.now() ^ (slot * 7919)) >>> 0) { this.saves.erase(slot); this.carry.talk={}; this.p = R.newProfile(hero, slot, seed); this.p.quests.loaf = 'offered'; this.p.objective = 'Talk to Mara'; this.save(); this.enter('quay'); }
  /** Continue always returns to the last safe room. */
  resume(slot: number): boolean { const p = this.saves.load(slot); if (!p) return false; this.carry.talk={}; this.p = p; const s = R.stats(p); if (p.hp <= 0) p.hp = s.maxHp; p.hp = Math.min(p.hp, s.maxHp); this.enter(ROOMS[p.safeRoom] ? p.safeRoom : 'quay'); return true; }
  adopt(p: Profile) { this.p = p; this.enter(ROOMS[p.safeRoom] ? p.safeRoom : 'quay'); }

  enter(id: string, at?: [number, number]) {
    const p = this.p, base = ROOMS[id]; if (!base) throw new Error(`No room ${id}`); const route = routeOf(id); if (route && !(p.run && p.run.route === route.id)) this.openRun(route, false); const def = this.shape(base); this.def = def; p.room = id; if (def.town) p.hp = R.stats(p).maxHp; const fresh = !p.flags[`seen_${id}`];
    this.world = new World(def, R.stats(p), { seed: R.runSeed(p, id) ^ (p.deaths * 977), hp: p.hp, at, cleared: !!p.run?.cleared.includes(id), hard: !!p.run?.hard, assist: this.assist }); p.hp = this.world.p.hp; this.loot = []; this.deadT = 0; (this.world as any).noIntro = !!p.flags.hart_demo || this.skipIntro; if (def.boss && this.world.cleared) this.world.foes = []; if (route && route.act >= 3) this.names(); this.note('room', def.title ?? def.name); if (def.hint && fresh && !this.world.cleared) this.note('hint', (S.hints as Record<string, string>)[def.hint] ?? '');
    p.flags[`seen_${id}`] = 1; if (def.safe) { p.safeRoom = id; this.save(); } if (id === 'quay') this.homecoming();
  }
  /** In the archive and tower every mask carries the name of a living resident. */
  private names() { const r = new Rng(hashStr(this.def.id, this.p.run?.seed ?? 1)), pool = S.residents.slice(); for (const f of this.world.foes) if (f.rank === 'regular' || f.rank === 'elite') { if (!pool.length) pool.push(...S.residents); f.name = pool.splice(r.int(pool.length), 1)[0]; } }
  openRun(r: Route, hard: boolean) { const p = this.p; p.runs++; p.run = { id: p.runs, seed: (hashStr(`${p.runs}:${r.id}`, p.rng.loot) >>> 0), route: r.id, hard, cleared: [], claimed: [] }; }
  /** Room definitions that depend on earlier choices. */
  shape(d: RoomDef): RoomDef {
    const p = this.p; if (d.id !== 'quay') return d; let q:RoomDef = { ...d, props:[...d.props,...scenery(p)] };
    if (p.memories.seed === 'returned') q = { ...q, floor: [...q.floor, { r: [26.5, 15.5, 29.5, 21], t: 'grass' }], props: [...q.props, ['trellis', 27.2, 20.4, { r: 0 }], ['sapling', 24.4, 21.2, { r: 0.2 }], ['potw', 28.9, 18.4], ['potw', 27, 17]] };
    if (p.flags.divingbell) q = { ...q, props: [...q.props, ['divingbell', 19.6, 35, { r: 0, y: -0.45 }]] }; return q;
  }
  travel(route: string, hard = false): Ask { const r = ROUTES.find(x => x.id === route)!, p = this.p; if (p.quests.orens_map === 'active' && r.act === 2) { const w = R.payQuest(p, 'orens_map', { xp: S.quests.orens_map.xp }); if (w.paid) { this.note('toast', `${S.quests.orens_map.xp} XP for taking Oren’s map`); if (w.levels) this.levelled(w.levels); } } if (!p.run || p.run.route !== route || p.run.hard !== hard || this.finished(r)) this.openRun(r, hard); this.save(); return { ui: 'travel', room: r.rooms[0] }; }
  finished(r: Route) { return !!this.p.run && this.p.run.route === r.id && this.p.run.cleared.includes(r.rooms[r.rooms.length - 1]); }
  routes() { return ROUTES.filter(r => r.open(this.p)); }

  // ---------------------------------------------------------------- each tick
  step(i: Intent) { const w = this.world, p = this.p; w.assist = this.assist; w.step(i); p.time += 1 / 60; p.hp = Math.max(0, w.p.hp); for (const e of w.drain()) { this.handle(e); this.onEvent?.(e); } if (w.p.act === 'dead') { this.deadT += 1 / 60; if (this.deadT > 1.5 && this.deadT < 9) { this.deadT = 99; const first = !p.flags.firstloss; p.deaths++; if (first) p.flags.firstloss = 1; this.save(); this.queue.push({ ui: 'death', first }); } } }
  private levelled(n: number) { const p = this.p; this.world?.refresh(R.stats(p), R.TUNING.growth.hpPerLevel * n); this.note('level', `Level ${p.level}`, R.pointsFree(p)); }
  private handle(e: Ev) {
    const p = this.p, w = this.world, act = this.def.act;
    if (e.k === 'kill' && e.uid) { const c = R.claimKill(p, e.uid, e.rank, act); if (c.paid) { this.note('crowns', `+${c.crowns}`, c.crowns); for (const it of c.items) { const where = R.stow(p, it); const [lx, lz] = w.level.land(e.x! + (this.loot.length % 3 - 1) * 0.7, e.z! + 0.5, w.p.x, w.p.z); this.loot.push({ uid: it.uid, x: lx, z: lz, name: it.name, grade: it.grade, seen: false }); if (where === 'loft') this.note('toast', `Pack full. ${it.name} sent to the loft.`); } if (c.levels) this.levelled(c.levels); if (e.rank === 'boss') this.bossDown(e.what); this.save(); } }
    else if (e.k === 'clear' && p.run && !p.run.cleared.includes(this.def.id)) { p.run.cleared.push(this.def.id); p.hp = w.p.hp; const r = routeOf(this.def.id)!; if (this.finished(r)) { if (!p.flags[`done_${r.id}`]) { p.flags[`done_${r.id}`] = 1; if (r.supper) p.flags[`supper_${r.supper}`] = 1; } this.progress(); } this.save(); this.note('toast', this.loot.length ? 'The way is open. Something was left behind.' : 'The way is open.'); }
    else if (e.k === 'station') { if (e.what === 'valve' && !p.flags[`valve_${this.def.id}`]) { p.flags[`valve_${this.def.id}`] = 1; this.queue.push({ ui: 'scene', lines: S.furnace as Line[] }); this.save(); } if (e.what === 'page') this.note('toast', 'You’re carrying a page. Match its mark to a lit desk.'); }
    else if (e.k === 'hint') { if (e.id === 'lane') p.flags.hart_demo = 1; this.note('hint', (S.hints as Record<string, string>)[e.id] ?? ''); } else if (e.k === 'hurt') p.hp = w.p.hp;
  }
  private bossDown(k: string) {
    const p = this.p, got = (m: MemoryId) => { if (R.gainMemory(p, m)) { this.addClue(m); this.note('toast', `You found a memory: ${S.memories[m].name}`); return true; } return false; };
    if (k === 'hart') { if (got('breakfast')) { p.flags.stamp = 1; p.quests.loaf = 'ready'; } } else if (k === 'foreman') { if (got('blueprint')) { p.quests.foundry = 'ready'; p.flags.divingbell = 1; this.queue.push({ ui: 'scene', title: 'The casting', lines: S.mould as Line[] }); } } else if (k === 'index') { if (got('testlog')) { p.quests.register = 'ready'; this.queue.push({ ui: 'scene', title: 'The register', lines: S.register as Line[] }); } } else if (k === 'bell' && !p.flags.bell) { p.flags.bell = 1; const w = R.payQuest(p, 'tower', { xp: S.quests.tower.xp }); if (w.levels) this.levelled(w.levels); this.queue.push({ ui: 'scene', title: 'The thirteenth toll', lines: S.vale_free as Line[] }); }
    this.progress();
  }
  addClue(m: string) { if (!this.p.journal.includes(m)) this.p.journal.push(m); }
  progress() { this.p.objective = this.objective(); }
  objective(): string { const p = this.p, q = p.quests, f = p.flags; if (q.loaf === 'offered') return 'Talk to Mara'; if (q.loaf === 'active') return S.quests.loaf.objective; if (q.loaf === 'ready') return 'Return the stamp to Mara'; if (!f.mark) return 'Oren wants a look at that stamp'; if (q.orens_map === 'offered') return 'Take Oren’s map'; if (q.orens_map === 'active') return S.quests.orens_map.objective; if (!f.done_sluice) return 'Turn the furnace on Sluice Row'; if (!f.done_casting) return 'Turn the second furnace on the Casting Floor'; if (!f.done_mould) return 'Bait the Foreman into striking the mould'; if (q.foundry === 'ready') return S.quests.foundry.objective; if (q.archive === 'offered') return 'Talk about the diving bell'; if (!f.done_stacks) return S.quests.archive.objective; if (!f.done_scriptorium) return 'Match the pages in the scriptorium'; if (!f.done_index) return 'Find the register'; if (q.register === 'ready') return S.quests.register.objective; if (q.tower === 'offered') return 'Talk to Mara before dawn'; if (!f.done_dawn3) return S.quests.tower.objective; if (!f.done_dawn2) return 'Climb through the dawn before'; if (!f.done_dawn1) return 'Reach the bell'; if (p.endings.length) return 'The quay is yours. Harder ferry routes are open.'; return 'Decide at the hatch'; }

  // ---------------------------------------------------------------- town
  /** Scenes that wait for the family: the quest hand-ins come first, then supper. */
  private homecoming() { const p = this.p; for (const r of ROUTES) if (r.supper && r.supper !== 'act1' && p.flags[`supper_${r.supper}`] === 1) { this.queue.push(this.supper(r.supper)); break; } this.progress(); }
  supper(id: string): Ask { const s = (S.suppers as unknown as Record<string, { title: string; lines: Line[] }>)[id]; this.p.flags[`supper_${id}`] = 2; this.save(); return { ui: 'scene', title: s.title, lines: supperLines(this.p,id,s.lines), place: 'table' }; }
  /** The player's own hero never talks in the third person: their lines pass to a sibling. */
  voices(l: Line[]): Line[] { const h = this.p.hero, alt = HERO_IDS.filter(x => x !== h); let i = 0; return l.map(([w, t]) => (w === h ? [alt[i++ % 3], t] : [w, t]) as Line); }
  mood(m: MemoryId): 'before' | 'returned' | 'kept' { const s = this.p.memories[m]; return s === 'none' ? 'before' : s === 'returned' ? 'returned' : 'kept'; }
  private idle(id: string, set: string[]): Ask { const n = this.carry.talk[id] ?? 0; this.carry.talk[id] = n + 1; const text = id==='mara' ? set[n % set.length] : greeting(this.p,id,n,set);
    return { ui:'scene', lines:[[id,text]] };  }
  reply(id:string,index:number) {
    if(!commit(this.p,id,index))return false;
    this.save();
    return true;
  }
  talk(id: string): Ask {
    const event=this.meet(id);
    if(event.ui==='scene' && event.place!=='table' && voices[id]){
      event.contact=id;
      if(id==='mara' && event.lines.length===1 && this.p.quests.loaf==='active')
        event.lines=[[id,voices.mara.hero[this.p.hero]],...event.lines];
    }
    return event;
  }
  private meet(id: string): Ask {
    const p = this.p, q = p.quests, f = p.flags, sc = (k: string, then?: Ask): Ask => ({ ui: 'scene', lines: (S as unknown as Record<string, Line[]>)[k], then });
    if (id === 'mara') {
      if (q.loaf === 'offered') return { ui: 'quest', id: 'loaf' }; if (q.loaf === 'active') return sc('mara_wait'); if (q.loaf === 'ready') return sc('mara_turnin', this.turnIn());
      if (f.supper_act1 === 1) return this.supper('act1'); if (q.register === 'ready') return this.readRegister(); if (q.tower === 'offered') return { ui: 'quest', id: 'tower' }; if (['held', 'active', 'loft'].includes(p.memories.breakfast) && !f.asked_breakfast_today) { f.asked_breakfast_today = 1; return { ui: 'memory', id: 'breakfast' }; } delete f.asked_breakfast_today; return this.idle('mara', S.mara_idle[this.mood('breakfast')]);
    }
    if (id === 'oren') { const store: Ask = { ui: 'store' }; if (q.loaf === 'done' && !f.mark) { f.mark = 1; q.orens_map = 'offered'; this.progress(); this.save(); return sc('oren_mark', { ui: 'quest', id: 'orens_map' }); } if (q.orens_map === 'offered') return { ui: 'quest', id: 'orens_map' }; if (q.foundry === 'ready') return sc('oren_foundry', this.foundryReward()); if (['held', 'active', 'loft'].includes(p.memories.blueprint) && q.foundry === 'done' && !f.asked_blueprint_today) { f.asked_blueprint_today = 1; return { ui: 'memory', id: 'blueprint', then: store }; } delete f.asked_blueprint_today; if (p.memories.blueprint === 'returned' && !f.freeweapon) return this.freeWeapon(); if (!f.met_oren) { f.met_oren = 1; return {ui:'scene',lines:[['oren',voices.oren.hero[p.hero]],...S.oren_first as Line[]],then:store}; } return store; }
    if (id === 'lio') { if (['held', 'active', 'loft'].includes(p.memories.seed) && !f.asked_seed_today) { f.asked_seed_today = 1; return { ui: 'memory', id: 'seed' }; } delete f.asked_seed_today; if (!f.met_lio) { f.met_lio = 1; return {ui:'scene',lines:[['lio',voices.lio.hero[p.hero]],...S.lio_first as Line[]]}; } return this.idle('lio', S.lio_idle[this.mood('seed')]); }
    if (id === 'wenna') return this.idle('wenna', S.wenna_idle); if (id === 'harl') return this.idle('harl', S.harl_idle); if (id === 'tobin') return this.idle('tobin', S.tobin_idle); if (id === 'pell') return this.idle('pell', S.pell_idle); if (id === 'minnow') return this.idle('minnow', S.minnow_idle);
    if (HERO_IDS.includes(id as HeroId)) { if (q.foundry === 'done' && q.archive === 'offered' && id === this.archivist()) return { ui: 'quest', id: 'archive' }; return this.idle(id, (S.sib_idle as Record<string, string[]>)[id]); }
    if (id === 'nell') { if (['held', 'active', 'loft'].includes(p.memories.testlog)) return { ui: 'memory', id: 'testlog' }; if (!f.met_nell) { f.met_nell = 1; this.save(); return sc('nell_first', { ui: 'note' }); } return { ui: 'hatch' }; } if (id === 'vale') {
      const promise=answer(p,'nell');
      if(promise)return {ui:'scene',lines:[promise.witness,...(p.memories.testlog==='returned'?S.vale_log:S.vale_first) as Line[]]};
      return p.memories.testlog === 'returned' ? sc('vale_log') : sc('vale_first');
    } return { ui: 'none' };
  }
  archivist(): HeroId { return this.p.hero === 'sera' ? 'kit' : 'sera'; }
  siblings(): HeroId[] { return HERO_IDS.filter(h => h !== this.p.hero); }
  acceptQuest(id: string): Ask { const p = this.p, q = p.quests; if (q[id] !== 'offered') return { ui: 'none' }; q[id] = 'active'; this.progress(); this.note('objective', p.objective); this.save(); return { ui: 'none' }; }
  /** Pays Mara's quest exactly once, then asks about the memory. */
  turnIn(): Ask { const p = this.p, Q = S.quests.loaf; if (p.quests.loaf !== 'ready') return { ui: 'none' }; const r = R.payQuest(p, 'loaf', { xp: Q.xp, crowns: Q.crowns }); let coat: Item | undefined; if (r.paid) { coat = R.makeItem(p, 'coat', 3, 2, [{ k: 'armour', v: 4 }, { k: 'speed', v: 5 }], 0, 'Hearth coat'); R.stow(p, coat); p.flags.supper_act1 = 1; if (r.levels) this.levelled(r.levels); } this.progress(); this.save(); return { ui: 'reward', title: Q.title, xp: Q.xp, crowns: Q.crowns, item: coat, levels: r.levels, then: { ui: 'memory', id: 'breakfast', then: undefined } }; }
  private foundryReward(): Ask { const p = this.p, Q = S.quests.foundry; const r = R.payQuest(p, 'foundry', { xp: Q.xp, crowns: Q.crowns }); let it: Item | undefined; if (r.paid) { it = R.rollItem(p, 2, [0, 0, 1, 0]); it = R.makeItem(p, 'weapon', R.dropLevel(p, 2), 2, [{ k: 'power', v: 2 }, it.mods[0]?.k === 'power' ? { k: 'hp', v: 12 } : it.mods[0] ?? { k: 'hp', v: 12 }]); it.fresh = true; R.stow(p, it); p.quests.archive = 'offered'; if (r.levels) this.levelled(r.levels); } this.progress(); this.save(); return { ui: 'reward', title: Q.title, xp: Q.xp, crowns: Q.crowns, item: it, levels: r.levels, then: { ui: 'memory', id: 'blueprint' } }; }
  private readRegister(): Ask { const p = this.p, Q = S.quests.register; const r = R.payQuest(p, 'register', { xp: Q.xp, crowns: Q.crowns }); if (r.paid) { p.quests.archive = 'done'; p.quests.tower = 'offered'; if (r.levels) this.levelled(r.levels); } this.progress(); this.save(); return { ui: 'reward', title: Q.title, xp: Q.xp, crowns: Q.crowns, levels: r.levels, then: { ui: 'quest', id: 'tower' } }; }
  freeWeapon(): Ask { const p = this.p, L = R.dropLevel(p, 4), mk = (m: 'power' | 'hp' | 'speed') => R.makeItem(p, 'weapon', L, 1, [{ k: m, v: R.TUNING.mods[m] }]); return { ui: 'pick', title: 'Choose one from the sluice workshop', items: [mk('power'), mk('hp'), mk('speed')] }; }
  takeFree(it: Item): Ask { const p = this.p; if (p.flags.freeweapon) return { ui: 'none' }; p.flags.freeweapon = 1; it.fresh = true; R.stow(p, it); this.save(); return { ui: 'compare', uid: it.uid }; }
  memory(m: MemoryId, choice: 'return' | 'keep'): Ask { const p = this.p; let out: Ask = { ui: 'none' }; if (choice === 'return') { if (!R.returnMemory(p, m).ok) return out; this.world.refresh(R.stats(p)); const late = m === 'breakfast' && p.flags.supper_act1 === 2; out = { ui: 'scene', lines: (m === 'breakfast' ? (late ? S.mara_late_return : S.mara_returned) : m === 'blueprint' ? S.oren_returned : m === 'seed' ? S.lio_returned : S.nell_log) as Line[], then: m === 'blueprint' ? this.freeWeapon() : m === 'breakfast' && p.flags.supper_act1 === 1 ? undefined : undefined }; } else out = { ui: 'scene', lines: (m === 'breakfast' ? S.mara_kept : m === 'blueprint' ? S.oren_kept : m === 'seed' ? S.lio_kept : [['nell', 'All right. Will you fold the corner over? I’d like to know where we got to.']]) as Line[] };
    // Keeping the log still lets Nell tap the tune. A later conversation
    // offers the log again so it can still be returned before choosing.
    if(m==='testlog' && choice==='keep' && p.room==='hatch' && out.ui==='scene'){
      if(p.flags.met_nell)out.then={ui:'hatch'};
      else {
        p.flags.met_nell=1;
        out.then={ui:'scene',contact:'nell',lines:S.nell_first as Line[],then:{ui:'note'}};
      }
    }
    this.progress(); this.save(); return out;
  }

  // ---------------------------------------------------------------- things nearby
  near(): Near | null {
    const w = this.world, p = this.p, h = w.p, d = (x: number, z: number) => Math.hypot(h.x - x, h.z - z); if (h.act === 'dead') return null; const list: (Near & { d: number })[] = [], put = (id: string, x: number, z: number, r: number, label: string, run: () => Ask | null) => { const q = d(x, z); if (q <= r) list.push({ id, label, x, z, d: q, run }); };
    if (w.cleared) for (const l of this.loot) if (!l.seen) put(l.uid, l.x, l.z, 1.5, `Look at the ${l.name.toLowerCase().replace(/^the /, '')}`, () => { l.seen = true; return { ui: 'compare', uid: l.uid }; });
    for (const a of this.def.acts ?? []) { const [x, z] = a.at; if (a.kind === 'bell') put(a.id, x, z, 1.7, a.label, () => { if (a.id === 'waybell') { w.p.hp = R.stats(p).maxHp; p.hp = w.p.hp; w.ev({ k: 'heal', x: h.x, z: h.z, v: 0, why: 'bell' }); this.save(); } return { ui: 'talents', bell: a.id === 'qbell' }; }); else if (a.kind === 'chest' && !p.flags[a.id]) put(a.id, x, z, 1.7, a.label, () => { const it = R.makeItem(p, 'weapon', 2, 1, [{ k: 'hp', v: 12 }]); it.fresh = true; R.stow(p, it); p.flags[a.id] = 1; this.save(); return { ui: 'compare', uid: it.uid }; }); else if (a.kind === 'seed' && p.memories.seed === 'none') put(a.id, x, z, 1.7, a.label, () => { R.gainMemory(p, 'seed'); this.addClue('seed'); this.save(); return { ui: 'scene', title: 'A brass seed', lines: [['', S.memories.seed.clue]] }; }); else if (a.kind === 'loft') put(a.id, x, z, 1.5, a.label, () => ({ ui: 'loft' })); else if (a.kind === 'npc') { const s = (S.speakers as Record<string, { name: string }>)[a.id]; put(a.id, x, z, 1.9, a.id === 'oren' ? 'Visit the forge' : `Talk to ${s?.name ?? a.id}`, () => this.talk(a.id)); } else if (a.kind === 'sib') { const id = this.siblings()[+a.id.slice(3)]; if (id) put(a.id, x, z, 1.8, `Talk to ${R.HERO[id].name}`, () => this.talk(id)); } }
    for (const e of this.def.exits) { const open = !e.need || (e.need === 'clear' ? w.cleared : !!p.flags[e.need]); if (!open) continue; if (e.to === 'ferry') { if (this.routes().length) put('ferry', e.at[0], e.at[1], e.r ?? 1.5, e.label, () => ({ ui: 'ferry' })); continue; } put(e.id ?? e.to, e.at[0], e.at[1], (e.r ?? 1.4) + 0.3, e.label, () => ({ ui: 'travel', room: e.to, at: e.spawn })); }
    list.sort((a, b) => a.d - b.d); return list[0] ?? null;
  }
  /** Who stands where. The market fills up as memories come home. */
  cast(): Actor[] {
    const p = this.p, out: Actor[] = [], id = this.def.id; const add = (n: string, cell: string, x: number, z: number, flip = false, o: Partial<Actor> = {}) => out.push({ id: n, cell, x, z, flip, ...o }); const back = MEMORY_IDS.filter(m => p.memories[m] === 'returned').length;
    const npc = (who: string, x: number, z: number, dir: string, y = 0) => out.push({ id: who, cell: '', x, z, who, dir, y });
    if (id === 'quay') { npc('mara', 9.9, 15, 'SE'); npc('oren', 21.9, 10.4, 'SE'); npc('lio', 22.2, 22.9, 'S'); npc('wenna', 12.8, 20.3, 'SE'); npc('harl', 19.2, 17.3, 'S'); npc('tobin', 14.1, 31.6, 'SW'); npc('pell', 20.4, 27.26, 'S', -0.24); npc('minnow', 21.5, 27.78, 'SW', -0.48); add('cat', 'cat/SE', 13.1, 17.6); const s = this.siblings(), at: [number, number, string][] = [[27.5, 13.7, 'SW'], [17.9, 11.2, 'S'], [30.9, 15.2, 'NW']]; s.forEach((h, i) => out.push({ id: h, cell: '', x: at[i][0], z: at[i][1], hero: h, dir: at[i][2] })); const round = (gid: string, who: string, dir: string, ...path: [number, number][]) => out.push({ id: gid, cell: '', x: path[0][0], z: path[0][1], who, dir, path }); if (back >= 1) round('guesta', 'guesta', 'NW', [13.6, 23.6], [16.4, 23.9], [16.2, 20.6]); if (back >= 2) round('guestb', 'guestb', 'SW', [19, 21.4], [18.2, 24.4]); if (back >= 3) { round('gc', 'guesta', 'W', [24.4, 18.8], [23.6, 15.4]); round('gd', 'guestb', 'SE', [11.4, 25.2], [14.2, 26.2], [12.6, 24.2]); } }
    const spot = (n: string) => this.def.acts?.find(a => a.id === n)?.at; if (id === 'hatch') { const n = spot('nell')!, v = spot('vale')!; npc('nell', n[0], n[1] - 0.9, 'S'); npc('vale', v[0], v[1] - 0.9, 'SW'); }
    if (id === 'belfry' && !p.flags.bell) npc('vale', 15, 12.4, 'N'); return out;
  }

  // ---------------------------------------------------------------- defeat and return
  retry(): Ask { this.p.hp = R.stats(this.p).maxHp; const d = this.def, at = d.start; this.enter(d.id, at); return { ui: 'none' }; }
  home(): Ask { this.p.hp = R.stats(this.p).maxHp; return { ui: 'travel', room: 'quay' }; }
  firstLoss(): Ask { return { ui: 'scene', title: 'The good side', lines: S.firstloss as Line[], place: 'table' }; }

  // ---------------------------------------------------------------- the hatch
  endings(): { id: EndingId; open: boolean }[] { return [{ id: 'rope', open: true }, { id: 'cut', open: true }, { id: 'gates', open: R.canOpenGates(this.p) }]; }
  /** Saves the moment before the choice, then records the ending. */
  choose(id: EndingId): Ask { const e = this.endings().find(x => x.id === id); if (!e?.open) return { ui: 'none' }; this.save(); this.saves.saveHatch(this.p); if (!this.p.endings.includes(id)) this.p.endings.push(id); this.saves.addEnding(id); this.p.flags.hardroutes = 1; this.save(); return { ui: 'ending', id }; }
  /** After the credits: back to the save made before the choice, keeping the album and harder routes. */
  beforeChoice(): boolean { const h = this.saves.loadHatch(this.p.slot); if (!h) return false; h.endings = this.p.endings.slice(); h.flags.hardroutes = 1; h.seq = this.p.seq; this.p = h; this.enter('hatch'); return true; }
}

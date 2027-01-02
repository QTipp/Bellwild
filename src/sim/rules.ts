// Progression, tempering, keepsakes, finds and quest transactions. Pure functions over a Profile: no DOM, no clock.
import T from '../data/tuning.json' with { type: 'json' };
import H from '../data/heroes.json' with { type: 'json' };
import IT from '../data/items.json' with { type: 'json' };
import { Rng, hashStr } from '../core/util.ts';
import { TRACKS, type Find, type HeroId, type HeroStats, type MemoryId, type Profile, type Rank, type Track } from './types.ts';

export const TUNING = T; export const HERO = H as unknown as Record<HeroId, HeroDef>; export const ITEMS = IT;
export interface TalentDef { id: string; name: string; text: string }
export interface SkillDef { name: string; icon: string; text: string; range?: number; half?: number; cooldown?: number; aim?: 'none' | 'dir' | 'point'; reach?: number; radius?: number }
export interface HeroDef { name: string; trade: string; short: string; colour: string; line: string; about: string; job: string; basic: SkillDef; tech: SkillDef; fin: SkillDef; talents: TalentDef[][] }
export interface TrackDef { name: string; unit: string; steps: number[]; price: number; text: string }
export interface KeepDef { name: string; text: string; hero?: HeroId }
export interface FindDef { name: string; act: number; grade: number; text: string }
export const TEMPER = IT.temper as Record<Track, TrackDef>, KEEPS = IT.keepsakes as Record<string, KeepDef>, FINDS = IT.finds as Record<string, FindDef>, GRADES = IT.grades, BAGS = IT.bags, WORN = IT.worn, STEPS = IT.crowns.length; export const VERSION = 2;
export type Result<X = object> = ({ ok: true } & X) | { ok: false; why: string };
const no = (why: string): { ok: false; why: string } => ({ ok: false, why });

// ---------------------------------------------------------------- new game
export function newProfile(hero: HeroId, slot = 0, seed = 1): Profile {
  const p: Profile = { v: VERSION, slot, seq: 0, hero, level: 1, xp: 0, crowns: T.start.crowns, hp: T.growth.startHp, temper: { strike: 0, guard: 0, heart: 0, stride: 0 }, brass: T.start.brass, bag: [], sack: 0, keeps: [], worn: [], talents: [],
    rng: { loot: (seed ^ 0x51ed) >>> 0 }, uid: 1, dry: 0, quests: {}, flags: {}, memories: { breakfast: 'none', blueprint: 'none', testlog: 'none', seed: 'none' },
    safeRoom: 'quay', room: 'quay', run: null, runs: 0, objective: '', deaths: 0, time: 0, endings: [], journal: [], kills: 0, met: {}, side: {}, pin: '' };
  p.hp = stats(p).maxHp; return p;
}

// ---------------------------------------------------------------- levels
export const xpToNext = (level: number) => T.growth.xp[Math.min(level, T.growth.xp.length) - 1];
export const pointsEarned = (level: number) => T.growth.talentLevels.filter(l => level >= l).length;
export const pointsFree = (p: Profile) => pointsEarned(p.level) - p.talents.length;
/** Adds XP, carrying any excess. Returns the number of levels gained. Level 20 ends XP gain. */
export function addXp(p: Profile, xp: number): number {
  if (p.level >= T.growth.cap) { p.xp = 0; return 0; } p.xp += xp; let n = 0;
  while (p.level < T.growth.cap && p.xp >= xpToNext(p.level)) { p.xp -= xpToNext(p.level); p.level++; n++; p.hp += T.growth.hpPerLevel; }
  if (p.level >= T.growth.cap) p.xp = 0; return n;
}

// ---------------------------------------------------------------- stats
export const worthOf = (t: Track, step: number) => TEMPER[t].steps[Math.min(STEPS, step)];
export function stats(p: Profile, more?: Track): HeroStats {
  const at = (t: Track) => worthOf(t, p.temper[t] + (t === more ? 1 : 0)); return { hero: p.hero, level: p.level, power: at('strike'), mult: 1 + T.growth.powerPerLevel * (p.level - 1), maxHp: T.growth.startHp + T.growth.hpPerLevel * (p.level - 1) + at('heart'), armour: at('guard') + T.start.armour[p.hero], speed: at('stride'), talents: new Set(p.talents), worn: new Set(p.worn),
    memory: (Object.entries(p.memories).find(([, s]) => s === 'active')?.[0] as MemoryId) ?? null, loaf: p.memories.breakfast === 'returned' };
}

// ---------------------------------------------------------------- tempering
/** How far into the story she is: the further she has been, the hotter Oren's fire burns. */
export const actOf = (p: Profile) => 1 + (p.quests.orens_map === 'done' ? 1 : 0) + (p.quests.foundry === 'done' ? 1 : 0) + (p.quests.register === 'done' ? 1 : 0);
export const capOf = (p: Profile) => IT.caps[Math.min(4, actOf(p)) - 1];
/** What the next step of something costs. */
export const temperCost = (t: Track, step: number) => ({ crowns: Math.round(IT.crowns[step] * TEMPER[t].price / 5) * 5, brass: IT.brass[step] });
export function temperCheck(p: Profile, t: Track): { ok: boolean; why: string; crowns: number; brass: number; done?: boolean; cold?: boolean } {
  const n = p.temper[t]; if (n >= STEPS) return { ok: false, why: 'It won’t take any more', crowns: 0, brass: 0, done: true }; const c = temperCost(t, n); if (n >= capOf(p)) return { ok: false, why: 'Oren’s fire isn’t hot enough yet', ...c, cold: true };
  if (p.crowns < c.crowns) return { ok: false, why: `${c.crowns - p.crowns} crowns short`, ...c }; if (p.brass < c.brass) return { ok: false, why: `${c.brass - p.brass} bell brass short`, ...c }; return { ok: true, why: '', ...c };
}
export function temper(p: Profile, t: Track, free = false): Result<{ step: number }> { const c = temperCheck(p, t); if (!c.ok && !(free && !c.done)) return no(c.why); if (!free) { p.crowns -= c.crowns; p.brass -= c.brass; } const b = stats(p).maxHp; p.temper[t]++; p.hp += stats(p).maxHp - b; return { ok: true, step: p.temper[t] }; }

// ---------------------------------------------------------------- keepsakes
/** Everything this hero could find. */
export const keepsFor = (hero: HeroId) => Object.keys(KEEPS).filter(k => !KEEPS[k].hero || KEEPS[k].hero === hero);
/** Gives her one she hasn't got, and puts it in an empty pocket. Nothing when she has them all. */
export function gainKeep(p: Profile, id?: string): string | null { const left = keepsFor(p.hero).filter(k => !p.keeps.includes(k)); if (!left.length) return null; const r = new Rng(p.rng.loot), k = id && left.includes(id) ? id : left[r.int(left.length)]; p.rng.loot = r.s; p.keeps.push(k); if (p.worn.length < WORN) p.worn.push(k); return k; }
export function wear(p: Profile, id: string): Result { if (!p.keeps.includes(id)) return no('You haven’t found that one.'); if (p.worn.includes(id)) return no('You’re carrying it.'); if (p.worn.length >= WORN) return no(`You can carry ${WORN}. Put one back first.`); p.worn.push(id); return { ok: true }; }
export function putBack(p: Profile, id: string): Result { const i = p.worn.indexOf(id); if (i < 0) return no('It’s already on the shelf.'); p.worn.splice(i, 1); return { ok: true }; }

// ---------------------------------------------------------------- finds and the bag
export const slotsOf = (p: Profile) => BAGS[p.sack].slots; export const bagFull = (p: Profile) => p.bag.length >= slotsOf(p); export const nextBag = (p: Profile) => BAGS[p.sack + 1] as (typeof BAGS)[number] | undefined;
export const priceOf = (k: string) => Math.round(IT.worth.base[FINDS[k].act - 1] * IT.worth.grade[FINDS[k].grade]);
/** Something from this part of the city. `good` is the chance of each grade. */
export function rollFind(p: Profile, act: number, good = T.finds.grades): string { const r = new Rng(p.rng.loot), x = r.next(), grade = x < good[0] ? 0 : x < good[0] + good[1] ? 1 : 2, pool = Object.keys(FINDS).filter(k => FINDS[k].act === act && FINDS[k].grade === grade), k = pool[r.int(pool.length)]; p.rng.loot = r.s; return k; }
export function stow(p: Profile, k: string): Find | null { if (bagFull(p)) return null; const f: Find = { uid: `f${p.uid++}`, k, fresh: true }; p.bag.push(f); return f; }
export function sell(p: Profile, uid: string): Result<{ paid: number }> { const i = p.bag.findIndex(f => f.uid === uid); if (i < 0) return no('Already sold.'); if (p.bag[i].keep) return no('You put that one by.'); const paid = priceOf(p.bag[i].k); p.bag.splice(i, 1); p.crowns += paid; return { ok: true, paid }; }
export const sellable = (p: Profile) => p.bag.filter(f => !f.keep); export const takings = (p: Profile) => sellable(p).reduce((n, f) => n + priceOf(f.k), 0);
export function sellAll(p: Profile): Result<{ paid: number; n: number }> { const l = sellable(p), paid = takings(p); if (!l.length) return no('Nothing to sell.'); p.bag = p.bag.filter(f => f.keep); p.crowns += paid; return { ok: true, paid, n: l.length }; }
export function leaveBehind(p: Profile, uid: string): Result<{ k: string }> { const i = p.bag.findIndex(f => f.uid === uid); if (i < 0) return no('It isn’t in your bag.'); return { ok: true, k: p.bag.splice(i, 1)[0].k }; }
export function putBy(p: Profile, uid: string): Result<{ keep: boolean }> { const f = p.bag.find(f => f.uid === uid); if (!f) return no('It isn’t in your bag.'); f.keep = !f.keep; return { ok: true, keep: f.keep }; }
export function buyBag(p: Profile): Result<{ slots: number }> { const b = nextBag(p); if (!b) return no('There isn’t a bigger one.'); if (p.crowns < b.price) return no(`${b.price - p.crowns} crowns short`); p.crowns -= b.price; p.sack++; return { ok: true, slots: b.slots }; }

/** Whether a visit to Oren would do her some good: a step she could pay for once her finds are sold, or a bag with no room left. */
export const worthAVisit = (p: Profile) => bagFull(p) || TRACKS.some(t => temperCheck({ ...p, crowns: p.crowns + takings(p) }, t).ok);

// ---------------------------------------------------------------- talents
export type NodeState = 'learnt' | 'available' | 'locked';
const place = (hero: HeroId, id: string) => { const rows = HERO[hero].talents; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (rows[r][c].id === id) return { r, c, row: rows[r] }; return null; };
export const tradeOf = (p: Profile) => p.talents.map(t => ({ t, at: place(p.hero, t) })).find(x => x.at?.c === 2)?.t ?? null;
export function talentCheck(p: Profile, id: string): { state: NodeState; why: string } {
  const at = place(p.hero, id); if (!at) return { state: 'locked', why: 'Unknown talent.' }; if (p.talents.includes(id)) return { state: 'learnt', why: 'Learnt.' };
  if (at.c > 0 && !p.talents.includes(at.row[at.c - 1].id)) return { state: 'locked', why: `Needs ${at.row[at.c - 1].name}${at.c === 2 ? ` and level ${T.growth.tradeLevel}` : ''}.` };
  if (at.c === 2) { const tr = tradeOf(p); if (tr) return { state: 'locked', why: `${at0(p.hero, tr)} is your trade. Reset at the quay bell to change it.` }; if (p.level < T.growth.tradeLevel) return { state: 'locked', why: `Trades open at level ${T.growth.tradeLevel}.` }; }
  if (pointsFree(p) <= 0) return { state: 'locked', why: 'No talent points left.' }; return { state: 'available', why: at.c === 2 ? `Needs ${at.row[1].name} and level ${T.growth.tradeLevel}. Locks the other trades until reset.` : 'Costs 1 point.' };
}
const at0 = (h: HeroId, id: string) => { const a = place(h, id); return a ? a.row[a.c].name : id; };
export const talentName = at0;
export function learn(p: Profile, id: string): Result { const c = talentCheck(p, id); if (c.state !== 'available') return no(c.why); p.talents.push(id); return { ok: true }; }
/** Full refund. Keeps XP, equipment, quests and memories. */
export function respec(p: Profile): Result<{ refunded: number }> { const n = p.talents.length; if (!n) return no('Nothing to refund.'); p.talents = []; return { ok: true, refunded: n }; }

// ---------------------------------------------------------------- memories
export function gainMemory(p: Profile, m: MemoryId): boolean { if (p.memories[m] !== 'none') return false; p.memories[m] = Object.values(p.memories).includes('active') ? 'held' : 'active'; return true; }
export function setMemory(p: Profile, m: MemoryId, to: 'active' | 'held' | 'loft'): Result { const s = p.memories[m]; if (s === 'none' || s === 'returned') return no('You don’t have that memory.'); if (to === 'active') for (const k of Object.keys(p.memories) as MemoryId[]) if (p.memories[k] === 'active') p.memories[k] = 'held'; p.memories[m] = to; return { ok: true }; }
export function returnMemory(p: Profile, m: MemoryId): Result { const s = p.memories[m]; if (s === 'none') return no('You don’t have that memory.'); if (s === 'returned') return no('Already returned.'); p.memories[m] = 'returned'; return { ok: true }; }
/** The three who have to have their memories back before the gates can be opened. */
export const WITNESSES: MemoryId[] = ['breakfast', 'blueprint', 'testlog'], canOpenGates = (p: Profile) => WITNESSES.every(m => p.memories[m] === 'returned');

// ---------------------------------------------------------------- quests and rewards
export interface Reward { xp?: number; crowns?: number; brass?: number }
/** Pays a quest once. A second call for the same quest does nothing. */
export function payQuest(p: Profile, q: string, r: Reward): { paid: boolean; levels: number } { if (p.quests[q] === 'done') return { paid: false, levels: 0 }; p.quests[q] = 'done'; p.crowns += r.crowns ?? 0; p.brass += r.brass ?? 0; return { paid: true, levels: r.xp ? addXp(p, r.xp) : 0 }; }
export interface Spoils { paid: boolean; xp: number; crowns: number; brass: number; hearts: number; levels: number; finds: string[]; keep: string | null }
const nothing = (): Spoils => ({ paid: false, xp: 0, crowns: 0, brass: 0, hearts: 0, levels: 0, finds: [], keep: null }), once = (p: Profile, uid: string) => { if (!p.run || p.run.claimed.includes(uid)) return false; p.run.claimed.push(uid); return true; };
/** Crowns, brass, finds and keepsakes for a kill, once a run. Small things that come in heaps pay less each, and whoever led a pack pays more. */
export function claimKill(p: Profile, uid: string, rank: Rank, act: number, o: { xp?: number; crowns?: number; lead?: boolean; /** a chief: the one that leads a neighbourhood has a keepsake, the others something from the better end of the pile */ role?: string } = {}): Spoils {
  const out = nothing(); if (rank === 'object' || !once(p, uid)) return out; p.kills++; out.paid = true; const w = T.rewards[rank], small = o.xp !== undefined && rank === 'regular', hard = p.run!.hard ? 1.5 : 1, r = new Rng(p.rng.loot), x = [r.next(), r.next(), r.next(), r.next()]; p.rng.loot = r.s;
  /* there are fewer of them early on, and each is worth more */ const pay = rank === 'regular' || rank === 'elite' ? T.pay[act - 1] : 1; /* and somebody who has outgrown a region has less to learn there */ const past = rank === 'regular' || rank === 'elite' ? Math.max(0, p.level - T.growth.outgrown.at[act - 1] + 1) : 0; out.xp = Math.max(1, Math.round((o.xp ?? w.xp) * act * pay * (o.lead ? 3 : 1) * hard * T.growth.outgrown.each ** past)); out.crowns = Math.max(1, Math.round((o.crowns ?? w.crowns) * T.finds.act[act - 1] * pay * (o.lead ? 4 : 1) * hard * (p.worn.includes('magpie') ? 1.25 : 1) * (0.85 + x[0] * 0.3)));
  if (rank === 'boss') { out.brass = w.brass; out.finds = [rollFind(p, act, T.finds.boss), rollFind(p, act, T.finds.chest)]; out.keep = gainKeep(p); p.dry = 0; }
  else if (rank === 'chief') { const main = o.role === 'main'; out.brass = main ? 2 : 1; out.finds = [rollFind(p, act, T.finds.chest), ...(o.role === 'secret' ? [rollFind(p, act, T.finds.boss)] : [])]; if (main) out.keep = gainKeep(p); p.dry = 0; }
  else { const k = (small ? 0.3 : 1) * pay; if (o.lead || x[1] < w.brass * k) out.brass = o.lead ? 2 : 1; if (o.lead || x[2] < w.find * k || p.dry >= T.finds.dry / pay) { out.finds = [rollFind(p, act, o.lead ? T.finds.chest : T.finds.grades)]; p.dry = 0; } else p.dry++; if (x[3] < (o.lead ? T.finds.keepLead : rank === 'elite' ? T.finds.keepElite : 0) * pay) out.keep = gainKeep(p); }
  p.crowns += out.crowns; p.brass += out.brass; out.levels = addXp(p, out.xp); return out;
}
/** What falls out of something broken: usually nothing, sometimes a coin or two or a little health, now and then a find, and plenty from a chest. Once a run, like a kill. */
export function claimBreak(p: Profile, uid: string, kind: string, act: number): Spoils {
  const out = nothing(); if (!once(p, uid)) return out; out.paid = true; const B = T.breaks, r = new Rng(p.rng.loot), x = r.next(), y = r.next(), z = r.next(), k = p.worn.includes('loosethread') ? 2 : 1, f = T.finds.act[act - 1]; p.rng.loot = r.s;
  if (kind === 'chest') { out.crowns = Math.round(B.chest * f * (0.8 + y * 0.4)); out.hearts = 1; out.brass = 1 + Math.floor(z * 2); out.finds = [rollFind(p, act, T.finds.chest)]; if (x < T.finds.keepChest) out.keep = gainKeep(p); }
  else if (x < B.coin * k) out.crowns = 1 + Math.floor(y * 2 * f); else if (x < (B.coin + B.heart) * k) out.hearts = 1; else if (x < (B.coin + B.heart) * k + B.find) out.finds = [rollFind(p, act)];
  p.crowns += out.crowns; p.brass += out.brass; return out;
}
export const runSeed = (p: Profile, room: string) => (hashStr(room, (p.run?.seed ?? 7) >>> 0) >>> 0);

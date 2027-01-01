// Progression, equipment, loot, shop and quest transactions. Pure functions over a Profile: no DOM, no clock.
import T from '../data/tuning.json' with { type: 'json' };
import H from '../data/heroes.json' with { type: 'json' };
import IT from '../data/items.json' with { type: 'json' };
import { Rng, hashStr } from '../core/util.ts';
import { SLOTS, type HeroId, type HeroStats, type Item, type MemoryId, type Mod, type ModKind, type Profile, type Rank, type Slot, type StockItem } from './types.ts';

export const TUNING = T; export const HERO = H as unknown as Record<HeroId, HeroDef>; export const ITEMS = IT;
export interface TalentDef { id: string; name: string; text: string }
export interface SkillDef { name: string; icon: string; text: string; range?: number; half?: number; cooldown?: number; aim?: 'none' | 'dir' | 'point'; reach?: number; radius?: number }
export interface HeroDef { name: string; trade: string; short: string; colour: string; line: string; about: string; job: string; basic: SkillDef; tech: SkillDef; fin: SkillDef; talents: TalentDef[][] }
export const GRADES = IT.grades; export const VERSION = 1;
export type Result<X = object> = ({ ok: true } & X) | { ok: false; why: string };
const no = (why: string): { ok: false; why: string } => ({ ok: false, why });

// ---------------------------------------------------------------- new game
export function newProfile(hero: HeroId, slot = 0, seed = 1): Profile {
  const p: Profile = { v: VERSION, slot, seq: 0, hero, level: 1, xp: 0, crowns: T.start.crowns, hp: T.growth.startHp, pack: [], loft: [], equip: {}, buyback: [], talents: [], stock: [], stockGen: 0, restockDue: true,
    rng: { loot: (seed ^ 0x51ed) >>> 0, shop: (seed ^ 0xa11ce) >>> 0 }, uid: 1, dry: 0, quests: {}, flags: {}, memories: { breakfast: 'none', blueprint: 'none', testlog: 'none', seed: 'none' },
    safeRoom: 'quay', room: 'quay', run: null, runs: 0, objective: '', deaths: 0, time: 0, endings: [], journal: [], kills: 0 };
  p.equip.weapon = makeItem(p, 'weapon', T.start.weaponLevel, 0, [], 0); p.hp = stats(p).maxHp; return p;
}

// ---------------------------------------------------------------- levels
export const xpToNext = (level: number) => T.growth.xpBase + T.growth.xpStep * (level - 1);
export const pointsEarned = (level: number) => T.growth.talentLevels.filter(l => level >= l).length;
export const pointsFree = (p: Profile) => pointsEarned(p.level) - p.talents.length;
/** Adds XP, carrying any excess. Returns the number of levels gained. Level 20 ends XP gain. */
export function addXp(p: Profile, xp: number): number {
  if (p.level >= T.growth.cap) { p.xp = 0; return 0; } p.xp += xp; let n = 0;
  while (p.level < T.growth.cap && p.xp >= xpToNext(p.level)) { p.xp -= xpToNext(p.level); p.level++; n++; p.hp += T.growth.hpPerLevel; }
  if (p.level >= T.growth.cap) p.xp = 0; return n;
}

// ---------------------------------------------------------------- stats
const sum = (items: Item[], k: ModKind) => items.reduce((t, i) => t + i.mods.reduce((s, m) => s + (m.k === k ? m.v : 0), 0), 0);
export const baseOf = (i: Item): { power: number; armour: number; hp: number } => ({ power: i.slot === 'weapon' ? 8 + 2 * i.level : 0, armour: i.slot === 'coat' ? 2 + 2 * i.level : i.slot === 'boots' || i.slot === 'gloves' ? 1 + i.level : 0, hp: i.slot === 'charm' ? 4 * i.level : 0 });
export function stats(p: Profile, swap?: Item): HeroStats {
  const eq: Partial<Record<Slot, Item>> = { ...p.equip }; if (swap) eq[swap.slot] = swap; const all = SLOTS.map(s => eq[s]).filter(Boolean) as Item[];
  const power = all.reduce((t, i) => t + baseOf(i).power, 0) + sum(all, 'power');
  return { hero: p.hero, level: p.level, power, mult: 1 + T.growth.powerPerLevel * (p.level - 1), maxHp: T.growth.startHp + T.growth.hpPerLevel * (p.level - 1) + all.reduce((t, i) => t + baseOf(i).hp, 0) + sum(all, 'hp'),
    armour: all.reduce((t, i) => t + baseOf(i).armour, 0) + sum(all, 'armour'), speed: sum(all, 'speed'), talents: new Set(p.talents), relics: new Set(all.map(i => i.relic).filter(Boolean) as string[]),
    memory: (Object.entries(p.memories).find(([, s]) => s === 'active')?.[0] as MemoryId) ?? null, loaf: p.memories.breakfast === 'returned' };
}

// ---------------------------------------------------------------- items
const MODS: ModKind[] = ['power', 'hp', 'armour', 'speed'];
export function itemName(p: { hero: HeroId }, slot: Slot, level: number, relicName?: string, hero: HeroId = p.hero) {
  if (relicName) return relicName; const n = Math.max(0, Math.min(9, Math.floor((level - 1) / 2) + (level >= 3 ? 1 : 0) + (level === 2 ? 1 : 0)));
  if (slot === 'weapon') { const w = IT.weapons[hero]; return `${w.first[n]} ${w.noun}`; } return IT.wearables[slot][n];
}
export function makeItem(p: Profile, slot: Slot, level: number, grade: 0 | 1 | 2 | 3, mods: Mod[], relicRoll = 0, name?: string): Item {
  let relic: { id: string; name: string } | undefined; if (grade === 3) { const pool = IT.relics[slot === 'weapon' ? p.hero : slot] as { id: string; name: string }[]; relic = pool[Math.min(pool.length - 1, Math.floor(relicRoll * pool.length))]; }
  const it: Item = { uid: `i${p.uid++}`, slot, level, grade, mods, name: name ?? itemName(p, slot, level, relic?.name) }; if (slot === 'weapon') it.hero = p.hero; if (relic) it.relic = relic.id; return it;
}
export const relicText = (id?: string) => { for (const l of Object.values(IT.relics)) for (const r of l as { id: string; text: string }[]) if (r.id === id) return r.text; return ''; };
function rollMods(r: Rng, n: number): Mod[] { const pool = MODS.slice(), out: Mod[] = []; for (let i = 0; i < n; i++) { const k = pool.splice(r.int(pool.length), 1)[0]; out.push({ k, v: T.mods[k] }); } return out; }
export const modsFor = (grade: number) => (grade === 0 ? 0 : grade === 1 ? 1 : 2);
export function pickGrade(x: number, table: number[]): 0 | 1 | 2 | 3 { let t = 0; for (let i = 0; i < 4; i++) { t += table[i]; if (x < t) return i as 0; } return (table[3] > 0 ? 3 : 2) as 3; }
export function pickSlot(x: number): Slot { if (x < T.loot.weaponChance) return 'weapon'; const w: Slot[] = ['coat', 'boots', 'gloves', 'charm']; return w[Math.min(3, Math.floor((x - T.loot.weaponChance) / (1 - T.loot.weaponChance) * 4))]; }
export const dropLevel = (p: Profile, act: number) => Math.max(1, Math.min(p.level, T.actCap[Math.min(4, Math.max(1, act)) - 1]));
/** One roll of the drop table. Order of draws is fixed so tests can script it: slot, grade, relic, mods. */
export function rollItem(p: Profile, act: number, table = T.loot.grades, r = new Rng(p.rng.loot)): Item { const slot = pickSlot(r.next()), grade = pickGrade(r.next(), table), rel = r.next(), it = makeItem(p, slot, dropLevel(p, act), grade, rollMods(r, modsFor(grade)), rel); it.fresh = true; p.rng.loot = r.s; return it; }
/** Rolls loot for one kill. Nine dry kills force gear on the tenth. */
export function rollKill(p: Profile, rank: Rank, act: number, hard = false): Item[] {
  if (rank === 'object') return [];
  if (rank === 'boss') { p.dry = 0; const out = [rollItem(p, act, T.loot.bossGrades), rollItem(p, act)]; if (hard) out.push(rollItem(p, act, [0, 0, 1, 0])); return out; }
  const r = new Rng(p.rng.loot), x = r.next(); p.rng.loot = r.s; const hit = x < T.rewards[rank].drop || p.dry >= T.loot.dryLimit; if (!hit) { p.dry++; return []; } p.dry = 0; return [rollItem(p, act)];
}
export const packFull = (p: Profile) => p.pack.length >= T.pack;
/** Puts an item in the pack, or the loft chest when all 24 slots are full. */
export function stow(p: Profile, it: Item): 'pack' | 'loft' { if (packFull(p)) { p.loft.push(it); return 'loft'; } p.pack.push(it); return 'pack'; }

// ---------------------------------------------------------------- equip
export function equip(p: Profile, uid: string): Result<{ old?: Item }> {
  const i = p.pack.findIndex(x => x.uid === uid); if (i < 0) return no('That item is no longer in your pack.'); const it = p.pack[i]; if (it.slot === 'weapon' && it.hero && it.hero !== p.hero) return no('Another trade’s weapon.');
  const old = p.equip[it.slot]; p.pack.splice(i, 1); if (old) p.pack.splice(i, 0, old); p.equip[it.slot] = it; it.fresh = false; p.hp = Math.min(p.hp, stats(p).maxHp); return { ok: true, old };
}
export const compare = (p: Profile, it: Item) => { const a = stats(p), b = stats(p, it); return { before: a, after: b, d: { power: b.power - a.power, maxHp: b.maxHp - a.maxHp, armour: b.armour - a.armour, speed: b.speed - a.speed } }; };

// ---------------------------------------------------------------- shop
export const listPrice = (i: Item) => Math.max(1, Math.round((T.prices[i.slot] as number) * (i.level / T.prices.atLevel) * T.prices.grade[i.grade]));
export const sellPrice = (i: Item) => Math.floor(listPrice(i) * T.sellRate);
/** Oren restocks after a boss: a weapon and coat at Fine or Rare, and Plain boots. */
export function restock(p: Profile, act: number) {
  const r = new Rng(p.rng.shop), L = dropLevel(p, act), out: StockItem[] = [], add = (it: Item) => out.push({ item: it, price: listPrice(it) }); const mk = (s: Slot, g: 0 | 1 | 2, m: Mod[]) => makeItem(p, s, L, g, m);
  if (p.stockGen <= 1) { add(mk('weapon', 1, [{ k: 'power', v: 2 }])); add(mk('coat', 1, [{ k: 'hp', v: 12 }])); add(mk('boots', 0, [])); }
  else { const g1 = r.next() < 0.3 ? 2 : 1, g2 = r.next() < 0.3 ? 2 : 1; add(mk('weapon', g1, rollMods(r, g1))); add(mk('coat', g2, rollMods(r, g2))); const g3 = r.next() < 0.4 ? 1 : 0; add(mk('boots', g3, rollMods(r, g3))); }
  p.rng.shop = r.s; p.stock = out; p.stockGen++; p.restockDue = false;
}
export function buy(p: Profile, uid: string, wear = false): Result<{ item: Item; old?: Item }> {
  const i = p.stock.findIndex(s => s.item.uid === uid); if (i < 0) return no('Already sold.'); const s = p.stock[i]; if (p.crowns < s.price) return no(`You need ${s.price - p.crowns} more crowns.`);
  const frees = wear && !p.equip[s.item.slot]; if (packFull(p) && !frees) return no('Your pack is full.');
  p.stock.splice(i, 1); p.crowns -= s.price; p.pack.push(s.item); s.item.fresh = !wear; let old: Item | undefined; if (wear) { const e = equip(p, s.item.uid); if (e.ok) old = e.old; } return { ok: true, item: s.item, old };
}
export const protectedWhy = (p: Profile, it: Item) => (SLOTS.some(s => p.equip[s]?.uid === it.uid) ? 'Equipped' : it.quest ? 'Quest item' : it.locked ? 'Locked' : '');
export function sell(p: Profile, uid: string): Result<{ paid: number }> {
  if (SLOTS.some(s => p.equip[s]?.uid === uid)) return no('You’re wearing that.'); const i = p.pack.findIndex(x => x.uid === uid); if (i < 0) return no('Already sold.'); const it = p.pack[i]; if (it.quest) return no('Quest items can’t be sold.'); if (it.locked) return no('Unlock it first.');
  const paid = sellPrice(it); p.pack.splice(i, 1); p.crowns += paid; p.buyback.unshift({ item: it, paid }); p.buyback.length = Math.min(p.buyback.length, T.buyback); return { ok: true, paid };
}
export function buyBack(p: Profile, uid: string): Result<{ item: Item }> {
  const i = p.buyback.findIndex(b => b.item.uid === uid); if (i < 0) return no('Oren has already melted that down.'); const b = p.buyback[i]; if (p.crowns < b.paid) return no(`You need ${b.paid - p.crowns} more crowns.`); if (packFull(p)) return no('Your pack is full.');
  p.buyback.splice(i, 1); p.crowns -= b.paid; p.pack.push(b.item); return { ok: true, item: b.item };
}
export function toLoft(p: Profile, uid: string): Result { const i = p.pack.findIndex(x => x.uid === uid); if (i < 0) return no('Not in your pack.'); p.loft.push(p.pack.splice(i, 1)[0]); return { ok: true }; }
export function fromLoft(p: Profile, uid: string): Result { if (packFull(p)) return no('Your pack is full.'); const i = p.loft.findIndex(x => x.uid === uid); if (i < 0) return no('Not in the loft.'); p.pack.push(p.loft.splice(i, 1)[0]); return { ok: true }; }
export function toggleLock(p: Profile, uid: string): Result<{ locked: boolean }> { const it = p.pack.find(x => x.uid === uid) ?? SLOTS.map(s => p.equip[s]).find(x => x?.uid === uid); if (!it) return no('Not found.'); it.locked = !it.locked; return { ok: true, locked: !!it.locked }; }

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
export const canOpenGates = (p: Profile) => p.memories.breakfast === 'returned' && p.memories.blueprint === 'returned' && p.memories.testlog === 'returned';

// ---------------------------------------------------------------- quests and rewards
export interface Reward { xp?: number; crowns?: number }
/** Pays a quest once. A second call for the same quest does nothing. */
export function payQuest(p: Profile, q: string, r: Reward): { paid: boolean; levels: number } { if (p.quests[q] === 'done') return { paid: false, levels: 0 }; p.quests[q] = 'done'; p.crowns += r.crowns ?? 0; return { paid: true, levels: r.xp ? addXp(p, r.xp) : 0 }; }
export function claimKill(p: Profile, uid: string, rank: Rank, act: number): { paid: boolean; xp: number; crowns: number; levels: number; items: Item[] } {
  const none = { paid: false, xp: 0, crowns: 0, levels: 0, items: [] }; if (rank === 'object' || !p.run) return none; if (p.run.claimed.includes(uid)) return none; p.run.claimed.push(uid); p.kills++;
  const rw = T.rewards[rank], xp = rw.xp * act, items = rollKill(p, rank, act, p.run.hard); p.crowns += rw.crowns; const levels = addXp(p, xp); if (rank === 'boss') p.restockDue = true; return { paid: true, xp, crowns: rw.crowns, levels, items };
}
export const runSeed = (p: Profile, room: string) => (hashStr(room, (p.run?.seed ?? 7) >>> 0) >>> 0);

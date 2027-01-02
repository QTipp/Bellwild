// Versioned local saves. Each slot keeps two checksummed snapshots and writes to the older one,
// so an interrupted or failed write always leaves the previous safe save readable.
import { hashStr } from '../core/util.ts';
import { ITEMS, KEEPS, STEPS, TEMPER, VERSION } from '../sim/rules.ts';
import type { EndingId, HeroId, Profile, Track } from '../sim/types.ts';

export interface Store { get(k: string): string | null; set(k: string, v: string): void; del(k: string): void }
export class MemoryStore implements Store { m = new Map<string, string>(); fail = false; get(k: string) { return this.m.get(k) ?? null; } set(k: string, v: string) { if (this.fail) throw new Error('quota'); this.m.set(k, v); } del(k: string) { this.m.delete(k); } }
export function browserStore(): { store: Store; durable: boolean } {
  try { const s = window.localStorage, k = 'bw1.probe'; s.setItem(k, '1'); if (s.getItem(k) !== '1') throw 0; s.removeItem(k); return { durable: true, store: { get: x => { try { return s.getItem(x); } catch { return null; } }, set: (x, v) => s.setItem(x, v), del: x => { try { s.removeItem(x); } catch { /* read-only */ } } } }; }
  catch { return { durable: false, store: new MemoryStore() }; }
}
export interface Settings { flashes: boolean; shake: boolean; haptics: boolean; aim: boolean; toggle: boolean; shapes: boolean; large: boolean; left: boolean; music: number; sound: number; quality: 'auto' | 'high' | 'medium' | 'low'; captions: boolean; chatter: boolean; /** somebody has walked the lane into town on this phone, so the next story may skip it */ walked: boolean }
export const DEFAULTS: Settings = { flashes: true, shake: true, haptics: true, aim: true, toggle: false, shapes: false, large: false, left: false, music: 0.7, sound: 0.9, quality: 'auto', captions: false, chatter: true, walked: false };
export interface SlotInfo { slot: number; hero: HeroId; level: number; room: string; time: number; act: number; endings: EndingId[] }
const K = 'bw1.';
const wrap = (p: Profile) => { const body = JSON.stringify(p); return JSON.stringify({ v: VERSION, seq: p.seq, sum: hashStr(body), body }); };
/** Older formats step forward one version at a time. */
const MIGRATE: Record<number, (p: any) => any> = { 0: p => ({ ...p, v: 1, buyback: p.buyback ?? [], kills: p.kills ?? 0, journal: p.journal ?? [] }),
  /* Gear became tempering. What she wore sets how far each track has come, its relics become keepsakes, and Oren has bought the rest. */
  1: p => {
    const { pack = [], loft = [], equip = {}, buyback: _b, stock: _s, stockGen: _g, restockDue: _r, ...rest } = p, on = Object.values(equip).filter(Boolean) as any[], spare = [...pack, ...loft], sum = (k: string, base: (i: any) => number) => on.reduce((n, i) => n + base(i) + (i.mods ?? []).reduce((m: number, q: any) => m + (q.k === k ? q.v : 0), 0), 0);
    const step = (t: Track, v: number) => { let n = 0; while (n < STEPS && TEMPER[t].steps[n + 1] <= v + 1) n++; return n; }, L = (i: any) => i.level as number, price: Record<string, number> = { weapon: 120, coat: 90, boots: 60, gloves: 60, charm: 75 };
    const keeps = [...new Set([...on, ...spare].map(i => i.relic).filter(k => KEEPS[k] && (!KEEPS[k].hero || KEEPS[k].hero === p.hero)))] as string[];
    return { ...rest, v: 2, temper: { strike: step('strike', sum('power', i => (i.slot === 'weapon' ? 8 + 2 * L(i) : 0))), guard: step('guard', sum('armour', i => (i.slot === 'coat' ? 2 + 2 * L(i) : i.slot === 'boots' || i.slot === 'gloves' ? 1 + L(i) : 0))), heart: step('heart', sum('hp', i => (i.slot === 'charm' ? 4 * L(i) : 0))), stride: step('stride', sum('speed', () => 0)) },
      brass: 3 + spare.filter(i => i.grade >= 2).length * 2, crowns: p.crowns + spare.reduce((n, i) => n + Math.floor(Math.max(1, Math.round((price[i.slot] ?? 60) * (L(i) / 3) * [0.75, 1, 1.5, 3][i.grade])) * 0.25), 0), bag: [], sack: 0, met: {}, keeps, worn: keeps.slice(0, ITEMS.worn), rng: { loot: p.rng.loot } };
  } };
export function unwrap(s: string | null): Profile | null {
  if (!s) return null; try { const o = JSON.parse(s); if (typeof o.body !== 'string' || hashStr(o.body) !== o.sum) return null; let p = JSON.parse(o.body); let v = p.v ?? 0; if (v > VERSION) return null; while (v < VERSION) { p = MIGRATE[v](p); v++; } if (!p.hero || !p.temper || !Array.isArray(p.bag)) return null; /* from before there were any optional quests */ /* and whoever had met Nell by then had played the last note for her */ if (!p.side && p.flags?.met_nell) p.flags.answered_nell = p.flags.hatch_seen = 1; p.side ??= {}; p.pin ??= ''; return p as Profile; } catch { return null; }
}
export class Saves {
  store: Store; durable: boolean; lastError = '';
  constructor(store: Store, durable = true) { this.store = store; this.durable = durable; }
  private both(slot: number) { return (['a', 'b'] as const).map(k => ({ k, p: unwrap(this.store.get(`${K}s${slot}.${k}`)) })); }
  /** Newest readable snapshot. A damaged one is skipped, never shown. */
  load(slot: number): Profile | null { const g = this.both(slot).filter(x => x.p).sort((x, y) => y.p!.seq - x.p!.seq); return g[0]?.p ?? null; }
  save(p: Profile): boolean {
    const b = this.both(p.slot), seqs = b.map(x => x.p?.seq ?? -1), target = seqs[0] <= seqs[1] ? 'a' : 'b', prev = p.seq; p.seq = Math.max(p.seq, ...seqs) + 1;
    try { const s = wrap(p), k = `${K}s${p.slot}.${target}`; this.store.set(k, s); if (this.store.get(k) !== s) throw new Error('verify'); this.lastError = ''; this.store.set(`${K}last`, String(p.slot)); return true; } catch (e) { p.seq = prev; this.lastError = String((e as Error).message ?? e); return false; }
  }
  erase(slot: number) { for (const k of ['a', 'b', 'hatch']) this.store.del(`${K}s${slot}.${k}`); if (this.store.get(`${K}last`) === String(slot)) this.store.del(`${K}last`); }
  lastSlot(): number | null { const l = this.store.get(`${K}last`); const o = l !== null ? [+l, 0, 1, 2] : [0, 1, 2]; for (const s of o) if (this.load(s)) return s; return null; }
  list(): (SlotInfo | null)[] { return [0, 1, 2].map(s => { const p = this.load(s); return p ? { slot: s, hero: p.hero, level: p.level, room: p.safeRoom, time: p.time, act: 1 + (p.quests.orens_map === 'done' ? 1 : 0) + (p.quests.foundry === 'done' ? 1 : 0) + (p.quests.register === 'done' ? 1 : 0), endings: p.endings } : null; }); }
  /** The save made at the hatch, before the decision. */
  saveHatch(p: Profile) { try { this.store.set(`${K}s${p.slot}.hatch`, wrap(p)); return true; } catch { return false; } }
  loadHatch(slot: number) { return unwrap(this.store.get(`${K}s${slot}.hatch`)); }
  settings(): Settings { try { return { ...DEFAULTS, ...JSON.parse(this.store.get(`${K}settings`) ?? '{}') }; } catch { return { ...DEFAULTS }; } }
  saveSettings(s: Settings) { try { this.store.set(`${K}settings`, JSON.stringify(s)); return true; } catch { return false; } }
  album(): EndingId[] { try { return JSON.parse(this.store.get(`${K}album`) ?? '[]'); } catch { return []; } }
  addEnding(e: EndingId) { const a = this.album(); if (!a.includes(e)) { a.push(e); try { this.store.set(`${K}album`, JSON.stringify(a)); } catch { /* kept in the slot save */ } } return a; }
  exportCode(slot: number): string | null { const p = this.load(slot); return p ? btoa(unescape(encodeURIComponent(wrap(p)))) : null; }
  importCode(code: string, slot: number): Profile | null { try { const p = unwrap(decodeURIComponent(escape(atob(code.trim())))); if (!p) return null; p.slot = slot; return this.save(p) ? p : null; } catch { return null; } }
}

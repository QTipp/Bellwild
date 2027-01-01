export type HeroId = 'ada' | 'kit' | 'sera' | 'ren';
export const HERO_IDS: HeroId[] = ['ada', 'kit', 'sera', 'ren'];
export type Slot = 'weapon' | 'coat' | 'boots' | 'gloves' | 'charm';
export const SLOTS: Slot[] = ['weapon', 'coat', 'boots', 'gloves', 'charm'];
export type ModKind = 'power' | 'hp' | 'armour' | 'speed';
export interface Mod { k: ModKind; v: number }
export interface Item { uid: string; slot: Slot; hero?: HeroId; level: number; grade: 0 | 1 | 2 | 3; mods: Mod[]; relic?: string; name: string; locked?: boolean; quest?: boolean; fresh?: boolean }
export interface StockItem { item: Item; price: number }
export type MemoryId = 'breakfast' | 'blueprint' | 'testlog' | 'seed';
export const MEMORY_IDS: MemoryId[] = ['breakfast', 'blueprint', 'testlog', 'seed'];
export type MemoryState = 'none' | 'held' | 'loft' | 'active' | 'returned';
export type QuestState = 'none' | 'offered' | 'active' | 'ready' | 'done';
export type EndingId = 'rope' | 'cut' | 'gates';
export interface Run { id: number; seed: number; route: string; hard: boolean; cleared: string[]; claimed: string[]; }
export interface Profile {
  v: number; slot: number; seq: number; hero: HeroId; level: number; xp: number; crowns: number; hp: number;
  pack: Item[]; loft: Item[]; equip: Partial<Record<Slot, Item>>; buyback: { item: Item; paid: number }[];
  talents: string[]; stock: StockItem[]; stockGen: number; restockDue: boolean;
  rng: { loot: number; shop: number }; uid: number; dry: number;
  quests: Record<string, QuestState>; flags: Record<string, number>; memories: Record<MemoryId, MemoryState>;
  safeRoom: string; room: string; run: Run | null; runs: number; objective: string;
  deaths: number; time: number; endings: EndingId[]; journal: string[]; kills: number;
}
/** Everything the fight needs to know about the hero, derived from the profile. */
export interface HeroStats { hero: HeroId; level: number; power: number; mult: number; maxHp: number; armour: number; speed: number; talents: Set<string>; relics: Set<string>; memory: MemoryId | null; loaf: boolean }
export type Rank = 'regular' | 'elite' | 'boss' | 'object';

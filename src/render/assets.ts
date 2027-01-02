import { crate, fileOf } from './crates.ts';
import { readSheet, type Sheet } from './png.ts';
// Loads local images. The single-file build inlines them, so nothing ever touches the network.
export interface Atlas { name: string; w: number; h: number; frames: Record<string, [number, number, number, number, number, number]>; /** how the effects play: drawings, milliseconds, and the inner line of each warning */ clips?: Record<string, { n: number; ms: number; loop: boolean; line?: number[] }>; img: HTMLImageElement | ImageBitmap }
declare global { interface Window { __BW?: Record<string, string> } }
const url = (p: string) => window.__BW?.[p] ?? `assets/${p}`;
/** Files fetched before anybody wants them: the next place's, while she is still on her way there. They are held as they came, still packed, and handed over to whoever asks for them next. `own` ones are never let go. */
const early = new Map<string, Promise<Blob>>(), own = new Set<string>(); const blob = async (p: string) => { const r = await fetch(url(p)); if (!r.ok) throw new Error(`Missing ${p}`); return r.blob(); };
const waiting = (p: string): Promise<Blob> | undefined => { const e = early.get(p); if (e && !own.has(p)) early.delete(p); return e; };
export async function foresee(list: string[], keepThem = false) {
  if (window.__BW || !/^http/.test(location.protocol)) return; if (keepThem) for (const p of list) own.add(p); else for (const p of early.keys()) if (!own.has(p) && !list.includes(p)) early.delete(p); const q = list.filter(p => !early.has(p));
  await Promise.all([0, 1].map(async () => { for (let p; (p = q.shift()); ) { const k = p, c = blob(k); early.set(k, c); await c.catch(() => early.delete(k)); } }));
}
export async function json<T>(p: string): Promise<T> { const e = waiting(p); if (e) try { return JSON.parse(await (await e).text()) as T; } catch { /* the long way, then */ } const u = url(p); if (u.startsWith('{') || u.startsWith('[')) return JSON.parse(u) as T; const r = await fetch(u); if (!r.ok) throw new Error(`Missing ${p}`); return r.json() as Promise<T>; }
/** Pictures that have to be there the moment they are asked for. Each is fetched and unpacked once, ahead of time, and shown from memory ever after, so that nothing opens before its picture does and nothing is fetched twice. */
const shelf = new Map<string, { at: string; img: HTMLImageElement }>(), coming = new Map<string, Promise<HTMLImageElement>>();
const load = (at: string, p: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(`Missing ${p}`)); i.src = at; });
/* unpacking it now saves a hitch later, but a phone short of memory may say no to that and still show it */ const unpack = async (at: string, p: string) => { const i = await load(at, p); await i.decode().catch(() => 0); shelf.set(p, { at, img: i }); return i; };
export function keep(p: string): Promise<HTMLImageElement> { const k = shelf.get(p); if (k) return Promise.resolve(k.img); let c = coming.get(p); if (!c) { const u = url(p); c = (u.startsWith('data:') ? unpack(u, p) : fetch(u).then(r => { if (!r.ok) throw new Error(`Missing ${p}`); return r.blob(); }).then(b => unpack(URL.createObjectURL(b), p)).catch(() => unpack(u, p))).finally(() => coming.delete(p)); coming.set(p, c); } return c; }
/** Several of them, a few at a time, so that whatever is wanted right now still gets through. One that can't be had is left for later. */
export async function stock(list: string[], lanes = 3) { const q = list.slice(); await Promise.all(Array.from({ length: lanes }, async () => { for (let p; (p = q.shift()); ) await keep(p).catch(() => 0); })); }
/** A kept picture itself, to set down in a page. It is in one place at a time. */
export const plate = (p: string): HTMLImageElement => { const i = shelf.get(p)?.img ?? Object.assign(new Image(), { src: url(p) }); i.alt = ''; i.draggable = false; return i; };
export const image = (p: string): Promise<HTMLImageElement> => { if (shelf.has(p) || coming.has(p)) return keep(p); const e = waiting(p); return e ? e.then(async b => { const at = URL.createObjectURL(b); try { const i = await load(at, p); await i.decode().catch(() => 0); return i; } finally { URL.revokeObjectURL(at); } }).catch(() => load(url(p), p)) : load(url(p), p); };
const cache = new Map<string, Promise<Atlas>>();
export function atlas(name: string): Promise<Atlas> { let a = cache.get(name); if (!a) { a = Promise.all([json<{ w: number; h: number; frames: Atlas['frames'] }>(`sprites/${name}.json`), image(`sprites/${name}.png`)]).then(([j, img]) => ({ name, ...j, img })); a.catch(() => cache.delete(name)); cache.set(name, a); } return a; }
/** Drops a sheet that is no longer wanted, so its picture can be let go. */
export const forget = (name: string) => cache.delete(name);
export async function strip(name: string): Promise<{ w: number; h: number; names: string[]; data: Uint8Array }> { const [j, img] = await Promise.all([json<{ w: number; h: number; names: string[] }>(`sprites/${name}.json`), image(`sprites/${name}.png`)]); const c = document.createElement('canvas'); c.width = j.w; c.height = j.h * j.names.length; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0); return { ...j, data: new Uint8Array(g.getImageData(0, 0, c.width, c.height).data.buffer) }; }
export const picture = (p: string) => shelf.get(p)?.at ?? url(p);
/** A file's own bytes, from disk, the web or inside the single page. */
export async function bytes(p: string): Promise<Uint8Array> { const e = waiting(p); if (e) try { return new Uint8Array(await (await e).arrayBuffer()); } catch { /* the long way, then */ } const u = url(p); if (u.startsWith('data:')) { const s = atob(u.slice(u.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; } const r = await fetch(u); if (!r.ok) throw new Error(`Missing ${p}`); return new Uint8Array(await r.arrayBuffer()); }
/** One sheet of a character's drawings, in the colours it was drawn with. Several that share a file are unpacked from it together. */
const opened = new Map<string, Promise<Sheet>>();
export async function sheetData(f: string): Promise<Sheet> {
  const c = crate(f); if (!c) return readSheet(await bytes(`animations/${f}`)); let p = opened.get(c.file); if (!p) { p = bytes(`animations/${c.file}`).then(b => readSheet(b)); opened.set(c.file, p); const k = c.file, done = () => setTimeout(() => opened.delete(k), 1500); p.then(done, done); }
  const s = await p, row = s.h / c.all * s.w; return { w: s.w, h: s.h / c.all * c.rows, px: s.px.subarray(c.from * row, (c.from + c.rows) * row), pal: s.pal };
}
/** The same as a picture, for drawing outside the game itself. */
export async function sheetImage(f: string): Promise<HTMLImageElement | HTMLCanvasElement> { const c = crate(f), i = await image(`animations/${fileOf(f)}`); if (!c) return i; const h = i.naturalHeight / c.all, k = document.createElement('canvas'); k.width = i.naturalWidth; k.height = h * c.rows; k.getContext('2d')!.drawImage(i, 0, -h * c.from); return k; }
/** Where to find the files for these sheets, each once. */
export const sheetFiles = (list: string[]) => [...new Set(list.map(f => `animations/${fileOf(f)}`))];

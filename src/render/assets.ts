// Loads local images. The single-file build inlines them, so nothing ever touches the network.
export interface Atlas { name: string; w: number; h: number; frames: Record<string, [number, number, number, number, number, number]>; img: HTMLImageElement | ImageBitmap }
declare global { interface Window { __BW?: Record<string, string> } }
const url = (p: string) => window.__BW?.[p] ?? `assets/${p}`;
export async function json<T>(p: string): Promise<T> { const u = url(p); if (u.startsWith('{') || u.startsWith('[')) return JSON.parse(u) as T; const r = await fetch(u); if (!r.ok) throw new Error(`Missing ${p}`); return r.json() as Promise<T>; }
export const image = (p: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(`Missing ${p}`)); i.src = url(p); });
const cache = new Map<string, Promise<Atlas>>();
export function atlas(name: string): Promise<Atlas> { let a = cache.get(name); if (!a) { a = Promise.all([json<{ w: number; h: number; frames: Atlas['frames'] }>(`sprites/${name}.json`), image(`sprites/${name}.png`)]).then(([j, img]) => ({ name, ...j, img })); a.catch(() => cache.delete(name)); cache.set(name, a); } return a; }
export async function strip(name: string): Promise<{ w: number; h: number; names: string[]; data: Uint8Array }> { const [j, img] = await Promise.all([json<{ w: number; h: number; names: string[] }>(`sprites/${name}.json`), image(`sprites/${name}.png`)]); const c = document.createElement('canvas'); c.width = j.w; c.height = j.h * j.names.length; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0); return { ...j, data: new Uint8Array(g.getImageData(0, 0, c.width, c.height).data.buffer) }; }
export const picture = (p: string) => url(p);
/** A file's own bytes, from disk, the web or inside the single page. */
export async function bytes(p: string): Promise<Uint8Array> { const u = url(p); if (u.startsWith('data:')) { const s = atob(u.slice(u.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; } const r = await fetch(u); if (!r.ok) throw new Error(`Missing ${p}`); return new Uint8Array(await r.arrayBuffer()); }

// Reads the bestiary's own manifest and writes src/data/bestiary.json, which the game plays from. Every creature in the pack is laid out in one of two ways, so the
// layouts are written down once each and a creature is only its name, its folder and which of the two it has. tests/bestiary.test.ts checks the result against the manifest.
// Usage: node tools/bestiary.ts
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { dirname } from 'node:path';
import { crate } from '../src/render/crates.ts';
import { readSheet, type Sheet } from '../src/render/png.ts';

interface C { file: string; row: number; frames: string[]; loop: boolean; suggestedDurationMs: number; contactIndex?: number; contactMs?: number }
const M = JSON.parse(readFileSync('art/bestiary/clips.json', 'utf8')) as { columns: number; actors: Record<string, { name: string; zone: string; cell: [number, number]; pivot: [number, number]; category: string; clips: Record<string, C> }> };
/** The first animation pack already has a knight, the Casting Knight, so the Crown Griffin goes by what it is. */
const OWN: Record<string, string> = { knight: 'griffin' };
/** Scraps of the background were left round the figure on a few sheets. Whatever is white in the small picture of the same name here is taken away as a sheet is packed. Nothing is recoloured, and the sheet itself is never written to. */
const TIDY = 'art/bestiary-tidy/';
async function sheet(f: string): Promise<Sheet> { const q = await readSheet(readFileSync(`art/bestiary/${f}`)); if (!existsSync(TIDY + f)) return q; const m = await readSheet(readFileSync(TIDY + f)), none = Array.from({ length: 256 }, (_, i) => i).find(i => !q.pal![i * 4 + 3]); if (m.px.length !== q.px.length || none === undefined) throw new Error(`${TIDY}${f} doesn’t fit its sheet`); for (let i = 0; i < m.px.length; i++) if (m.px[i]) q.px[i] = none; return q; }
/** Three who walk on their own two feet were set above the ground line, along with those who fly. How far to let each of them down is measured here: first for everything it does, then for each drawing of its fall, which was already on its way to the floor. */
const STANDS = ['hourling', 'stargazer', 'pendulum'], stands: Record<string, number[]> = {};
/** In its special blow the Eraser has lost its antlers and most of its legs. Until those two rows are drawn again, both of its blows use the ordinary ones. */
const PLAIN = ['eraser'];
const layouts: Record<string, object> = {}, actors: Record<string, [string, string, string]> = {};
for (const [id, a] of Object.entries(M.actors)) {
  const clips: Record<string, { ms: number; loop: boolean; cue?: [number, number]; views: Record<string, [string, number]> }> = {}; let dir = '';
  for (const [k, c] of Object.entries(a.clips)) { const [key, d] = k.split('.'), at = c.file.lastIndexOf('/'), folder = c.file.slice(0, at).replace(/^art\//, ''), q = (clips[key] ??= { ms: c.suggestedDurationMs, loop: c.loop, ...(c.contactIndex !== undefined ? { cue: [c.contactIndex, c.contactMs!] as [number, number] } : {}), views: {} }); if (dir && dir !== folder) throw new Error(`${id} is in two folders`); dir = folder; if (q.ms !== c.suggestedDurationMs || q.loop !== c.loop || c.frames.length !== M.columns) throw new Error(`${id} ${k} doesn’t match its other views`); q.views[d] = [c.file.slice(at + 1), c.row]; }
  const L = { cell: a.cell[0], pivot: a.pivot, clips }, name = a.cell[0] === 128 ? 'mob' : 'boss'; if (layouts[name] && JSON.stringify(layouts[name]) !== JSON.stringify(L)) throw new Error(`${id} is laid out differently`); layouts[name] = L; actors[OWN[id] ?? id] = [a.name, dir, a.category];
}
for (const id of STANDS) { const a = M.actors[id], [C] = a.cell, q = await sheet(`${actors[id][1]}/combat-se.png`), low = (r: number, c: number) => { for (let y = C - 1; y >= 0; y--) for (let x = 0; x < C; x++) if (q.pal![q.px[(r * C + y) * q.w + c * C + x] * 4 + 3]) return a.pivot[1] - y; throw new Error(`${id} has an empty drawing`); }; stands[id] = [low(a.clips['idle.se'].row, 0), ...Array.from({ length: M.columns }, (_, c) => low(a.clips['defeat.se'].row, c))]; }
/** How tall each of the small ones stands, in drawn pixels above the ground, so that its health can be shown just over its own head. */
const tall: Record<string, number> = {}; for (const [id, a] of Object.entries(M.actors)) if (a.cell[0] === 128) { const q = await sheet(a.clips['idle.s'].file.replace(/^art\//, '')), C = 128; let top = C; for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (q.pal![q.px[y * q.w + x] * 4 + 3]) { top = Math.min(top, y % C); break; } tall[OWN[id] ?? id] = a.pivot[1] - top - (stands[id]?.[0] ?? 0); }
const row = (o: object) => Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`);
writeFileSync('src/data/bestiary.json', `{\n"_note": "Written by tools/bestiary.ts from art/bestiary/clips.json. Two layouts, and for each creature its name, its folder and its kind. stands: how many pixels to let somebody down to the ground, in everything and then through its fall. plain: whose special blow is drawn as an ordinary one. tall: how high the small ones stand, in pixels.",\n"frames": ${M.columns},\n"stands": ${JSON.stringify(stands)},\n"plain": ${JSON.stringify(PLAIN)},\n"tall": ${JSON.stringify(tall)},\n"layouts": {\n${row(layouts).join(',\n')}\n},\n"actors": {\n${row(actors).join(',\n')}\n}\n}\n`); console.log(`${Object.keys(actors).length} creatures, ${Object.keys(layouts).length} layouts`);

// Stacks each creature's sheets into the one file it travels in (see src/render/crates.ts). They all share one set of up to 256 colours, though each sheet numbers them in its own order, so the numbers are changed to one order and the colours not at all.
const part = (kind: string, d: Uint8Array) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(kind, 4, 'latin1'); b.set(d, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)) >>> 0, 8 + d.length); return b; };
function save(path: string, w: number, h: number, px: Uint8Array, pal: Uint8Array) {
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8); const plte = new Uint8Array(768), trns = new Uint8Array(256); for (let i = 0; i < 256; i++) { plte.set(pal.subarray(i * 4, i * 4 + 3), i * 3); trns[i] = pal[i * 4 + 3]; }
  /* each row as it is, or as what changed since the row above, whichever packs smaller over the whole of it */ const raw = [0, 2].map(f => { const o = Buffer.alloc((w + 1) * h); for (let y = 0; y < h; y++) { o[y * (w + 1)] = f; for (let x = 0; x < w; x++) o[y * (w + 1) + 1 + x] = f && y ? px[y * w + x] - px[(y - 1) * w + x] : px[y * w + x]; } return deflateSync(o, { level: 9, memLevel: 9 }); }).sort((a, b) => a.length - b.length)[0];
  mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('PLTE', plte), part('tRNS', trns), part('IDAT', raw), part('IEND', new Uint8Array(0))]));
}
let was = 0, now = 0; const boxes = new Map<string, string[]>(); for (const f of (readdirSync('art/bestiary', { recursive: true }) as string[]).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.png'))) { const c = crate(f); if (c) boxes.set(c.file, [...(boxes.get(c.file) ?? []), f]); }
for (const [file, list] of boxes) {
  const S = await Promise.all(list.sort((a, b) => crate(a)!.from - crate(b)!.from).map(async f => [f, await sheet(f)] as [string, Sheet])), { w } = S[0][1], cell = S[0][1].h / crate(S[0][0])!.rows, all = crate(list[0])!.all, px = new Uint8Array(w * cell * all), pal = new Uint8Array(1024), number = new Map<number, number>();
  for (const [f, q] of S) { const c = crate(f)!; if (q.w !== w || q.h !== c.rows * cell) throw new Error(`${f} is another size`); if (!q.pal) throw new Error(`${f} has no colour table`); const used = new Uint8Array(256); for (const k of q.px) used[k] = 1; const to = new Uint8Array(256); for (let i = 0; i < 256; i++) { if (!used[i]) continue; const a = q.pal[i * 4 + 3], key = a ? (q.pal[i * 4] << 16 | q.pal[i * 4 + 1] << 8 | q.pal[i * 4 + 2]) * 256 + a : 0; let n = number.get(key); if (n === undefined) { n = number.size; if (n > 255) throw new Error(`${file} needs more than 256 colours`); number.set(key, n); if (a) pal.set(q.pal.subarray(i * 4, i * 4 + 4), n * 4); } to[i] = n; } const at = c.from * cell * w; for (let i = 0; i < q.px.length; i++) px[at + i] = to[q.px[i]]; was += statSync(`art/bestiary/${f}`).size; }
  save(`assets/bestiary/${file}`, w, cell * all, px, pal); now += statSync(`assets/bestiary/${file}`).size;
} console.log(`${boxes.size} files of stacked sheets, ${(now / 1048576).toFixed(1)} MB for what was ${(was / 1048576).toFixed(1)}`);

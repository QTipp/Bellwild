// The rules in the supplied scenery-loops prompt, checked against the pack, the game's copies and the real rooms.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { loadPNG } from '../tools/forge/png.ts';
import { NEXT, buildRoom, changed } from '../src/render/room.ts';
import { sceneryFrame } from '../src/render/scenery-motion.ts';
import { Level } from '../src/sim/level.ts';
import { ROOMS } from '../src/sim/routes.ts';
interface Clip { id: string; sourceAtlas: string; sourceFrame: string; runtimeAtlas: string; loop: boolean; fps: number; periodMs: number; cellSize: number; cellPivot: [number, number]; frames: { name: string; sheet: string; rect: [number, number, number, number] }[] }
type Rect = [number, number, number, number, number, number]; type Img = ReturnType<typeof loadPNG>;
const PACK = 'art/scenery-loops/', GAME = 'assets/sprites/', clips = (JSON.parse(readFileSync(`${PACK}manifest.json`, 'utf8')) as { sequences: Clip[] }).sequences;
const json = (n: string) => JSON.parse(readFileSync(`${GAME}${n}.json`, 'utf8')) as { w: number; h: number; frames: Record<string, Rect>; names?: string[] }, pics = new Map<string, Img>(), pic = (f: string) => pics.get(f) ?? (pics.set(f, loadPNG(f)), pics.get(f)!), sheets = new Map<string, ReturnType<typeof json>>(), atlas = (n: string) => sheets.get(n) ?? (sheets.set(n, json(n)), sheets.get(n)!);
/** One drawing as colours by position from its ground point. Clear pixels are left out. */
const drawn = (im: Img, x: number, y: number, w: number, h: number, px: number, py: number) => { const m = new Map<string, number>(); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = ((y + j) * im.w + x + i) * 4; if (im.d[k + 3]) m.set(`${i - px},${j - py}`, ((im.d[k] << 24) | (im.d[k + 1] << 16) | (im.d[k + 2] << 8) | im.d[k + 3]) >>> 0); } return m; }, piece = (at: string, cell: string) => { const r = atlas(at).frames[cell]; assert.ok(r, `${at} has no ${cell}`); return drawn(pic(`${GAME}${at}.png`), ...r); };
const layers = { floor: json('floor').names!, wall: json('wall').names! }, own = (d: (typeof ROOMS)[string]) => (['foundry', 'archive', 'tower'].includes(d.biome) ? `scene${d.act}` : ''), sheetOf = (d: (typeof ROOMS)[string], f: string) => [own(d), 'scene'].find(s => s && atlas(s).frames[f]) ?? '';
const moving = (d: (typeof ROOMS)[string], room = d) => buildRoom(room, new Level(d), layers).placed.map(p => ({ p, sheet: sheetOf(d, p.f) })).filter(q => sceneryFrame(q.sheet, q.p.f, 0, q.p.x, q.p.z));

test('every supplied loop file is byte for byte as it arrived, and only the packed ones reach the game', () => {
  let n = 0; for (const line of readFileSync('art/scenery-loops.sha256', 'utf8').trim().split('\n')) { const [h, f] = line.split(/\s+\*?(.+)/); assert.equal(createHash('sha256').update(readFileSync(PACK + f)).digest('hex'), h, f); n++; } assert.equal(n, 27);
  for (const f of readdirSync(`${PACK}runtime`)) assert.ok(readFileSync(`${PACK}runtime/${f}`).equals(readFileSync(GAME + f)), `${f} differs from the pack`); assert.ok(readFileSync(`${PACK}extras/scenery-motion.ts`).equals(readFileSync('src/render/scenery-motion.ts')), 'the supplied helper is used as it is');
  const shipped = readdirSync('assets', { recursive: true }) as string[]; for (const c of clips) for (const f of c.frames) assert.ok(!shipped.some(s => s.replace(/\\/g, '/').endsWith(f.sheet.split('/')[1])), `${f.sheet} is for editing, not for the game`);
});
test('the 272 packed frames are the full-size drawings, pixel for pixel, on the same ground points', () => {
  let n = 0; for (const c of clips) for (const f of c.frames) { const [x, y, w, h] = f.rect, a = piece(c.runtimeAtlas, f.name), b = drawn(pic(PACK + f.sheet), x, y, w, h, ...c.cellPivot); assert.equal(a.size, b.size, f.name); for (const [k, v] of b) assert.equal(a.get(k), v, `${f.name} at ${k}`); n++; } assert.equal(n, 272); assert.equal(clips.length, 14);
});
test('each loop stands exactly where the still drawing stood, and nothing slides at the base', () => {
  for (const c of clips) { const low = (m: Map<string, number>) => Math.max(...[...m.keys()].map(k => +k.split(',')[1])), all = c.frames.map(f => piece(c.runtimeAtlas, f.name)), /* the still candles have since been redrawn as a wider cluster. The flickering ones stand in their place, so they are held to their own first drawing */ still = c.sourceFrame === 'candles' ? all[0] : piece(c.sourceAtlas, c.sourceFrame), foot = low(still); assert.ok(all.every(m => low(m) === foot), `${c.id} touches the ground where the still drawing does`);
    const deep = c.sourceFrame === 'furnace' || c.sourceFrame === 'clockwork' ? 20 : 12, base = (m: Map<string, number>) => [...m].filter(([k]) => +k.split(',')[1] > foot - deep).map(q => q.join()).sort().join(' '), first = base(all[0]); assert.ok(first.length > 200, c.id); for (const m of all) assert.equal(base(m), first, `${c.id}: its lowest ${deep} rows never change`);
    /* the clockwork has a newly drawn support frame, so its feet may sit a few pixels off the old ones */ const room = c.sourceFrame === 'clockwork' ? 8 : 3, span = (m: Map<string, number>) => { const X = [...m.keys()].filter(k => +k.split(',')[1] > foot - 30).map(k => +k.split(',')[0]); return [Math.min(...X), Math.max(...X)]; }; span(all[0]).forEach((v, i) => assert.ok(Math.abs(v - span(still)[i]) <= room, `${c.id}: as wide at the floor as the still drawing`)); }
});
test('every loop runs forward at its own rate on the scene clock, and the last drawing leads straight into the first', () => {
  for (const c of clips) { assert.ok(c.loop); assert.equal(c.frames.length / c.fps * 1000, c.periodMs); const L = c.frames.length, at = (t: number, x: number, z: number) => sceneryFrame(c.sourceAtlas, c.sourceFrame, t, x, z)!, id = (t: number, x: number, z: number) => +at(t, x, z)[1].slice(-2), seen = new Set<string>();
    for (const [x, z] of [[3.5, 9], [18.7, 21.25], [0, 0]]) for (let i = 0; i < L * 2 + 1; i++) { const t = (i + 0.5) / c.fps, f = at(t, x, z); assert.equal(f[0], c.runtimeAtlas); assert.ok(atlas(f[0]).frames[f[1]], f[1]); assert.equal(f[1], `${c.id}.${String(id(t, x, z)).padStart(2, '0')}`); seen.add(f[1]); assert.equal(id((i + 1.5) / c.fps, x, z), (id(t, x, z) + 1) % L, `${c.id} goes forward one drawing at a time`); assert.equal(id(t + c.periodMs / 1000, x, z), id(t, x, z), 'and comes round on time'); assert.equal(at((i + 0.02) / c.fps, x, z)[1], at((i + 0.98) / c.fps, x, z)[1], 'holding each one whole, with no blend'); }
    assert.deepEqual([...seen].sort(), c.frames.map(f => f.name).sort()); }
});
test('only the right drawings move: cold furnaces, unlit desks, the flat gear and the orchard brazier stay still', () => {
  const on = new Set(clips.map(c => `${c.sourceAtlas}/${c.sourceFrame}`)); assert.equal(on.size, 14); for (const s of ['scene', 'scene2', 'scene3', 'scene4', 'scene-quay']) for (const f of Object.keys(atlas(s).frames)) assert.equal(!!sceneryFrame(s, f, 1.3, 4, 5), on.has(`${s}/${f}`), `${s}/${f}`);
  for (const [s, f] of [['scene2', 'furnace_cold'], ['scene2', 'gear_flat'], ['scene3', 'desk'], ['scene', 'brazier']]) { assert.ok(atlas(s).frames[f], `${s}/${f} exists`); assert.equal(sceneryFrame(s, f, 0, 1, 1), undefined); } assert.equal(NEXT.desk, 'desk_on'); assert.equal(NEXT.furnace, 'furnace_cold'); assert.equal(sceneryFrame('', 'furnace', 0, 1, 1), undefined);
});
test('a lit desk starts its lamp and a shut valve stops its furnaces, with everything else left as it was', () => {
  const s1 = ROOMS.script1, before = moving(s1), lit = changed(s1, () => true), after = moving(s1, lit); assert.ok(!before.some(q => /^desk/.test(q.p.f))); assert.equal(after.filter(q => q.p.f === 'desk_on').length, 3); assert.deepEqual(after.filter(q => q.p.f !== 'desk_on').map(q => [q.p.f, q.p.x, q.p.z]), before.map(q => [q.p.f, q.p.x, q.p.z]));
  let n = 0; for (const d of Object.values(ROOMS)) if (d.stations?.some(s => s.kind === 'valve')) { const hot = moving(d).filter(q => q.p.f === 'furnace').length, cold = moving(d, changed(d, () => true)); assert.ok(hot > 0, d.id); assert.equal(cold.filter(q => q.p.f === 'furnace').length, 0, d.id); assert.equal(cold.length, moving(d).length - hot, d.id); n++; } assert.ok(n >= 2);
});
test('every loop has a place in the game, and no two neighbours move in step', () => {
  const used = new Map<string, number>(); for (const d of Object.values(ROOMS)) { const L = moving(d, changed(d, () => false)).concat(moving(d, changed(d, s => d.stations!.find(q => q.id === s)!.kind === 'desk')).filter(q => q.p.f === 'desk_on')); for (const { p, sheet } of L) { const k = `${sheet}/${p.f}`; used.set(k, (used.get(k) ?? 0) + 1); }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.p.f === b.p.f && Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) < 6) assert.notEqual(sceneryFrame(a.sheet, a.p.f, 0, a.p.x, a.p.z)![1], sceneryFrame(b.sheet, b.p.f, 0, b.p.x, b.p.z)![1], `${d.id}: two of ${a.p.f} side by side`); } }
  assert.deepEqual([...used.keys()].sort(), clips.map(c => `${c.sourceAtlas}/${c.sourceFrame}`).sort());
});

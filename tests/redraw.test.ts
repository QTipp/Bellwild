// The redrawn set in art/redraw: that it arrived whole, that the game uses it as it came, and that names, sizes and timings still fit the game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { loadPNG } from '../tools/forge/png.ts';
import { surfaces } from '../tools/forge/scenery.ts';
import { DROPS, FIXED, FIXES, FLOORS, FX, ICONS, KIT, MARKS, RD, floors, lower } from '../tools/redraw.ts';
import { FINDS, KEEPS } from '../src/sim/rules.ts';
import { Effects, spread } from '../src/render/effects.ts';
import { Batch } from '../src/render/gl.ts';
import { beast, type Dir } from '../src/render/motion.ts';
import { ROOMS } from '../src/sim/routes.ts';
import { LEVEL, LOW, view } from '../src/core/view.ts';

const text = (f: string) => readFileSync(f, 'utf8'), json = <T = any>(f: string) => JSON.parse(text(f)) as T, same = (a: string, b: string) => assert.ok(readFileSync(a).equals(readFileSync(b)), `${b} is not ${a}`);
const DIRS: Dir[] = ['s', 'sw', 'w', 'nw', 'n', 'ne', 'e', 'se'];

test('every redrawn file is byte for byte as it arrived', () => {
  let n = 0, since = 0; for (const l of text('art/redraw.sha256').trim().split('\n')) { const [h, f] = l.split(/\s+\*?(.+)/); /* the thirteen mobs have been drawn again since, with twice the drawings: see bestiary.test.ts */ if (f.startsWith('art/new-mobs/')) { since++; continue; } assert.equal(createHash('sha256').update(readFileSync(f)).digest('hex'), h, f); n++; } assert.equal(n + since, 148);
});

test('the sheets the game can read as they are go in untouched', () => {
  /* every icon but the ones put right since */ { const I = json('src/ui/icons.json') as { cols: number; size: number; names: string[] }, a = loadPNG(`${RD}ui/icons.png`), b = loadPNG('assets/ui/icons.png'), fixed = FIXES(), C = I.size; assert.deepEqual([a.w, a.h], [b.w, b.h]); assert.deepEqual(fixed, ['bow']); I.names.forEach((n, i) => { const q = fixed.includes(n) ? loadPNG(`${FIXED}${n}.png`) : null; let off = 0; for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const j = ((Math.floor(i / I.cols) * C + y) * a.w + i % I.cols * C + x) * 4, k = (y * C + x) * 4; for (let m = 0; m < 4; m++) if ((q ? q.d[k + m] : a.d[j + m]) !== b.d[j + m]) off++; } assert.equal(off, 0, n); }); } same(`${RD}ui/marks.png`, 'assets/ui/marks.png'); same(`${RD}sprites/bits.png`, 'assets/sprites/bits.png'); same(`${RD}legacy/scene.png`, 'assets/sprites/scene.png'); same(`${RD}legacy/animals.png`, 'assets/sprites/animals.png');
  for (const [k, p] of Object.entries(KIT())) { same(`${RD}ui/kit/${k}.png`, `assets/ui/kit/${k}.png`); const im = loadPNG(`assets/ui/kit/${k}.png`); assert.deepEqual([im.w, im.h], [p.w, p.h], k); } assert.equal(Object.keys(KIT()).length, 37);
  assert.deepEqual(json('assets/sprites/scene.json'), json(`${RD}legacy/scene.json`)); assert.deepEqual(json('assets/sprites/animals.json'), json(`${RD}legacy/animals.json`));
});

test('every picture is under the right name: finds, keepsakes, skills and talents', () => {
  const own = json('src/ui/icons.json').names as string[], all = ICONS(), at = (n: string) => all[own.indexOf(n)], H = json('src/data/heroes.json'), flat = (s: string) => s.toLowerCase().replace(/[’']/g, '').trim(); assert.equal(all.length, 132); all.forEach((q, i) => assert.equal(q.index, i));
  for (const [k, f] of Object.entries(FINDS)) { assert.equal(flat(at(k).name), flat(f.name)); assert.equal(at(k).group, 'finds'); } for (const [k, f] of Object.entries(KEEPS)) { assert.equal(flat(at(k).name), flat(f.name)); assert.equal(at(k).group, 'keepsakes'); }
  for (const h of Object.values(H) as any[]) { if (!h.basic) continue; for (const s of [h.basic, h.tech, h.fin]) assert.equal(flat(at(s.icon).name), flat(s.name)); for (const t of h.talents.flat()) { assert.equal(flat(at(t.id).name), flat(t.name)); assert.equal(at(t.id).group, h.name); } }
});

test('map marks and drops keep the coordinates they were supplied with', () => {
  const m = json('assets/ui/marks.json').frames, M = json(`${RD}ui/marks.json`).frames; for (const [ours, theirs] of Object.entries(MARKS)) assert.deepEqual(m[ours], M[theirs], ours); assert.equal(Object.keys(m).length, Object.keys(M).length);
  const b = json('assets/sprites/bits.json').frames, B = json(`${RD}sprites/bits.json`).frames, d = DROPS(); for (const [ours, theirs] of Object.entries(d)) assert.deepEqual(b[ours], B[theirs], ours); assert.equal(new Set(Object.values(d)).size, Object.keys(B).length); for (const k in FINDS) assert.ok(b[`find/${k}`], k); for (const k in KEEPS) assert.ok(b[`keep/${k}`], k);
  const im = loadPNG('assets/ui/marks.png'); for (const k in m) { const [x, y, w, h] = m[k]; let n = 0; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (im.a(i, j) > 60) n++; assert.ok(n > 20, `${k} is empty`); }
});

test('every frame is cut where its own sheet says, so no corner is ever stretched', () => {
  const css = text('src/ui/style.css'), K = KIT(), cut: Record<string, string> = {}; for (const r of css.matchAll(/border-image:var\(--k-([\w-]+)\) ([^;}]+)/g)) { const [, k, how] = r, p = K[k]; assert.ok(p, k); cut[k] = how; if (k === 'pole') { assert.match(how, /^0 64 fill\/0 32px/); continue; } assert.equal(p.mode, 'nine-slice', k); const i = p.insetPx!; assert.match(how, new RegExp(`^${i}( fill)?/${String(i / 2).replace('.', '\\.')}px`), `${k}: ${how}`); }
  for (const k of ['panel', 'paper', 'stage', 'card', 'btn', 'tag', 'cloth', 'gauge', 'pole']) assert.ok(cut[k], `${k} is not used`); for (const k in K) assert.ok(css.includes(`--k-${k})`), `${k} is never used`);
});

test('ten floors are the redrawn ones, three are the scenery pack’s, and the lower view adds no colours', () => {
  const j = json('assets/sprites/floor.json'), im = loadPNG('assets/sprites/floor.png'), ten = floors(), sup = surfaces().floor, layer = (n: string) => im.crop(0, j.names.indexOf(n) * j.h, j.w, j.h); assert.equal(FLOORS.length, 10); for (const k of FLOORS) assert.ok(Buffer.from(layer(k).d.buffer).equals(Buffer.from(ten[k].d.buffer)), k); for (const k of ['foundry', 'archive', 'tower']) assert.ok(Buffer.from(layer(k).d.buffer).equals(Buffer.from(sup[k].d.buffer)), k);
  const l = json('assets/sprites/floorlow.json'), lo = loadPNG('assets/sprites/floorlow.png'), hues = (d: Uint8ClampedArray) => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); return s; }; for (const k of ['grate', 'planks', 'carpet', 'gilt'] as const) { const a = lo.crop(0, l.names.indexOf(k) * l.h, l.w, l.h); assert.ok(Buffer.from(a.d.buffer).equals(Buffer.from(lower(ten[k], LOW * 8).d.buffer)), k); const H = hues(ten[k].d); for (const c of hues(a.d)) assert.ok(H.has(c), k); }
  for (const k of j.names) { assert.match(j.tones[k][0], /^#[0-9a-f]{6}$/); assert.match(j.tones[k][1], /^#[0-9a-f]{6}$/); }
});

test('each boss stands on a round floor of its own, and only its rim has the thirteen hours', () => {
  const want: Record<string, [string, string]> = { court: ['ros_court', 'scene'], foreman: ['ros_foundry', 'scene2'], index: ['ros_archive', 'scene3'], belfry: ['ros_tower', 'scene4'] }; for (const [id, [f, sheet]] of Object.entries(want)) { const d = ROOMS[id], [n, x, z] = d.dress!.rosette as [string, number, number]; assert.equal(n, f); assert.deepEqual([x, z], d.arena!.slice(0, 2)); const q = sheet === 'scene' ? json('assets/sprites/scene-ground-low.json').frames[`${f}~low`] : json(`assets/sprites/${sheet}.json`).frames[f]; /* the ring has been made wider since it was drawn, and a course of plain stone goes round it */ assert.ok(Math.abs(q[2] / 2 / 62.2254 - 8.8) < 0.2 && d.arena![2] > 10.5, `${f} is ${q[2] / 2 / 62.2254} m across from the middle, in a ring of ${d.arena![2]}`); assert.ok(Math.abs(q[3] / q[2] - LOW / 44) < 0.012, `${f} lies at the angle of its region: ${(q[3] / q[2]).toFixed(3)}`); }
});

test('every effect drawing is on the sheet, pixel for pixel, on the ground point it came with', () => {
  const A = json('assets/sprites/fx.json'), im = loadPNG('assets/sprites/fx.png'); let n = 0; for (const [name, c] of Object.entries(FX())) { const src = loadPNG(`${RD}${c.file.replace(/^assets\//, '')}`), [cw, ch] = c.cell; assert.deepEqual([A.clips[name].n, A.clips[name].ms, A.clips[name].loop], [c.count, c.durationMs, c.loop]);
    for (let i = 0; i < c.count; i++) { const [x, y, w, h, px, py] = A.frames[`${name}/${i}`], ox = (i % c.columns) * cw + c.pivot[0] - px, oy = Math.floor(i / c.columns) * ch + c.pivot[1] - py; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const s = ((oy + b) * src.w + ox + a) * 4, d = ((y + b) * im.w + x + a) * 4, out = ox + a < (i % c.columns) * cw || ox + a >= (i % c.columns + 1) * cw || oy + b < Math.floor(i / c.columns) * ch || oy + b >= (Math.floor(i / c.columns) + 1) * ch; const A0 = out ? 0 : src.d[s + 3]; if (im.d[d + 3] !== A0) assert.fail(`${name}/${i} at ${a},${b}`); if (A0 && (im.d[d] !== src.d[s] || im.d[d + 1] !== src.d[s + 1] || im.d[d + 2] !== src.d[s + 2])) assert.fail(`${name}/${i} colour at ${a},${b}`); } n++; } }
  assert.equal(n, 240); assert.ok(im.w <= 2048 && im.h <= 2048);
});

test('a warning follows the live timing: the drawing moves on with it, and its inner line with the drawing', () => {
  const A = json('assets/sprites/fx.json'), E = new Effects(new Batch(20), new Batch(16)); E.atlas = { name: 'fx', ...A, img: null as never }; for (const n of ['disc', 'lane', 'cone'] as const) { const l = A.clips[`warning-${n}`].line as number[]; assert.equal(l.length, 12); for (let i = 1; i < 12; i++) assert.ok(l[i] > l[i - 1]); const a = E.warn(n, 0), z = E.warn(n, 1), m = E.warn(n, 0.5); assert.equal(a[2], l[0]); assert.equal(z[2], l[11]); assert.equal(m[2], l[6]); const f = A.frames[`warning-${n}/6`]; assert.deepEqual(m.slice(0, 2), [f[0] + f[4], f[1] + f[5]]); }
});

test('an effect plays once, in order, for its own time, and stays where it was put', () => {
  const A = json('assets/sprites/fx.json'), air = new Batch(16), gnd = new Batch(20), E = new Effects(gnd, air); E.atlas = { name: 'fx', ...A, img: null as never }; const seen: string[] = []; const pic = E.pic.bind(E); E.pic = (n, i, x, z, o) => { assert.deepEqual([x, z], [4, 6]); seen.push(`${n}/${i}`); pic(n, i, x, z, o); };
  E.play('impact', 4, 6); for (let i = 0; i < 40; i++) E.step(1 / 60, 9, 9); assert.deepEqual([...new Set(seen)], Array.from({ length: 12 }, (_, i) => `impact/${i}`)); assert.ok(Math.abs(seen.length / 60 * 1000 - 280) < 20); assert.equal(E.shows.length, 0);
  E.pic = pic; E.play('heal', 0, 0, { her: true }); E.step(1 / 60, 3, 5); assert.deepEqual([E.shows[0].x, E.shows[0].z], [3, 5]);
  /* a ring round her feet: what stands above its back edge goes behind her, and its front goes before her */ air.clear(); view.my = LEVEL; E.pic('heal', 5, 0, 0, { base: 30 }); assert.equal(air.n, 2); const kind = (i: number) => air.d[i * 16 + 6], D = (i: number) => air.d[i * 16 + 2]; assert.deepEqual([kind(0), kind(1)], [15, 16]); assert.ok(D(0) < 0);
});

test('a wave runs out to exactly as far as the blow reaches', () => {
  const A = json('assets/sprites/fx.json'), gnd = new Batch(20), E = new Effects(gnd, new Batch(16)); E.atlas = { name: 'fx', ...A, img: null as never }; E.wave('level-wave', 2, 2, 7, 0.4); let far = 0; for (let i = 0; i < 30; i++) { gnd.clear(); E.step(1 / 60, 0, 0); if (gnd.n) { assert.equal(gnd.d[12], 22); const r = gnd.d[13]; assert.ok(r >= far); far = r; } } assert.ok(far > 6.9 && far <= 7);
});

test('fire, ink and roots stand on the struck ground and nowhere else', () => {
  const lane = { k: 'lane', x: 1, z: 2, a: 0.7, len: 9, w: 2 } as const, arc = { k: 'arc', x: 0, z: 0, a: 1, r: 3.7, half: 0.5 } as const, disc = { k: 'circle', x: 5, z: 5, r: 1.6 } as const; for (const [x, z] of spread(lane, 1.5, 0.6)) { const u = (x - 1) * Math.cos(0.7) + (z - 2) * Math.sin(0.7), v = -(x - 1) * Math.sin(0.7) + (z - 2) * Math.cos(0.7); assert.ok(u > 0.3 && u < 8.7 && Math.abs(v) < 0.01); }
  for (const [x, z] of spread(arc, 0.95, 0.8)) { assert.ok(Math.hypot(x, z) < 3.7); assert.ok(Math.abs(Math.atan2(z, x) - 1) < 0.5); } for (const [x, z] of spread(disc, 1, 0.5)) assert.ok(Math.hypot(x - 5, z - 5) < 1.2); assert.equal(spread({ ...disc, r: 0.9 }, 1).length, 1);
});

test('the cat, the duck and the ducklings have a drawing for every way they can face', () => {
  const f = json('assets/sprites/animals.json').frames, C = json(`${RD}legacy/animal-clips.json`), seen = new Set<string>(); for (const d of DIRS) for (const [w, a] of [['cat', 'idle'], ['cat', 'walk'], ['duck', 'idle'], ['duck', 'swim'], ['duckling', 'idle'], ['duckling', 'swim']] as const) for (let t = 0; t < 12; t++) { const ms = C[`${w}.${a}.${d}`].ms, k = beast(w, a, d, t / 12 * ms); assert.ok(f[k], k); seen.add(k); } assert.equal(seen.size, 8 * 6 * 6);
});

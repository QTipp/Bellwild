// Builds every runtime image from source art. Usage: node tools/art.ts [part ...]
import './forge/palette.ts';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { Img } from './forge/core.ts';
import { loadPNG, pack, savePNG, type Cel } from './forge/png.ts';
import { floorTiles, rosette, R, FW, FH, WW, WH } from './forge/tiles.ts';
import { wallTiles } from './forge/walls.ts';
import { props, bigProps, flats, type PropCel } from './forge/props.ts';
import { tree, bush, tuft, bough, lily } from './forge/flora.ts';
import { kits, shades, supplied, surfaces } from './forge/scenery.ts';

const OUT = 'assets/sprites/', want = process.argv.slice(2), on = (p: string) => !want.length || want.includes(p); mkdirSync(OUT, { recursive: true });
const put = (name: string, cels: Cel[], width: number) => { const t = Date.now(), { img, frames } = pack(cels, width); savePNG(`${OUT}${name}.png`, img); writeFileSync(`${OUT}${name}.json`, JSON.stringify({ w: img.w, h: img.h, frames: Object.fromEntries(Object.entries(frames).map(([k, f]) => [k, [f.x, f.y, f.w, f.h, f.px, f.py]])) })); console.log(`${name}: ${cels.length} frames, ${img.w}x${img.h}, ${Date.now() - t} ms`); };
const strip = (name: string, m: Record<string, Img>, w: number, h: number) => { const ks = Object.keys(m), im = new Img(w, h * ks.length); ks.forEach((k, i) => im.blit(m[k], 0, i * h)); savePNG(`${OUT}${name}.png`, im); writeFileSync(`${OUT}${name}.json`, JSON.stringify({ w, h, names: ks })); console.log(`${name}: ${ks.length} layers`); };

const sur = on('floor') || on('wall') ? surfaces() : { floor: {}, wall: {}, from: [] }; if (sur.from.length) console.log('supplied surfaces:', sur.from.join(', '));
if (on('floor')) strip('floor', { ...floorTiles(), ...sur.floor }, FW, FH);
if (on('wall')) strip('wall', { ...wallTiles(), ...sur.wall }, WW, WH);
if (on('scene')) {
  const c: Cel[] = [], add = (n: string, p: PropCel) => c.push({ name: n, img: p.img, px: p.px, py: p.py }); for (const [n, p] of Object.entries({ ...props(), ...bigProps(), ...flats() })) add(n, p);
  for (let i = 0; i < 3; i++) add(`appletree${i}`, tree({ w: 600, h: 400, trunk: 15 - i, petals: 'white', seed: [5, 18, 44][i], apples: 16, spread: 1.6 })); for (let i = 0; i < 2; i++) add(`cherry${i}`, tree({ w: 600, h: 400, trunk: 14, petals: 'pink', seed: [12, 27][i], flowers: 0.92, spread: 1.6 })); add('deadtree0', tree({ w: 460, h: 340, trunk: 12, petals: 'white', seed: 31, bare: true }));
  for (let i = 0; i < 3; i++) { add(`bushw${i}`, bush(74 + i * 14, 50 + i * 6, 'white', 60 + i)); add(`bushp${i}`, bush(74 + i * 14, 50 + i * 6, 'pink', 70 + i)); add(`bush${i}`, bush(74 + i * 14, 48 + i * 6, null, 80 + i)); add(`bushv${i}`, bush(66 + i * 10, 48 + i * 5, 'violet', 90 + i)); } for (let i = 0; i < 6; i++) { add(`tuft${i}`, tuft(i, i % 2 ? 'white' : null)); add(`lily${i}`, lily(i + 3, i % 2 === 0)); }
  const ros = (n: string, im: Img) => c.push({ name: n, img: im, px: im.w >> 1, py: im.h >> 1 }); ros('ros_court', rosette(8.9, R.court, [1, 2.1, 3.1, 4.2, 5.2, 6.4, 7.6], 5, true, null)); ros('ros_quay', rosette(3.4, R.pave, [0.8, 1.5, 2.2, 2.9], 8, true, null)); put('scene', c, 2048);
}
if (on('bough')) { const c: Cel[] = [0, 1].map(i => ({ name: `bough${i}`, img: bough(430, 280, i ? 'pink' : 'white', 3 + i * 4), px: 0, py: 0 })); put('bough', c, 900); }
if (on('font')) { const { fontCels } = await import('./forge/font.ts'); put('font', fontCels(), 256); }
// Characters aren't built here: the game reads art/animations exactly as supplied (see src/render/motion.ts).
if (on('animals')) { const { animals } = await import('./forge/animals.ts'); put('animals', animals(), 512); }
for (const a of [3, 4] as const) if (on(`fight${a}`)) { const { bossProps } = await import('./forge/props.ts'), sup = supplied(a).boss; put(`fight${a}`, [...bossProps(a).filter(c => !sup[c.name]), ...Object.entries(sup).map(([name, p]) => ({ name, ...p }))], 1024); }
for (const a of [2, 3, 4]) if (on(`scene${a}`)) { const { REGION_PROPS, REGION_FLOORS, REGION_MARKS } = await import('./forge/regions.ts'), sup = supplied(a); console.log(`supplied scenery for act ${a}:`, sup.from.length ? sup.from.join(', ') : 'none yet, using stand-ins'); put(`scene${a}`, Object.entries({ ...REGION_PROPS[a](), ...sup.props, ...REGION_FLOORS[a](shades(a)), ...(a === 3 ? REGION_MARKS() : {}) }).map(([name, p]) => ({ name, ...p })), 2048); }
if (on('kits')) for (const k of kits()) if (k.cels.length) put(`scene-${k.kit}`, k.cels, 2048);
if (on('needed')) { const { neededDoc } = await import('./needed.ts'); mkdirSync('docs', { recursive: true }); writeFileSync('docs/ART_NEEDED.md', neededDoc()); console.log('docs/ART_NEEDED.md'); }
if (on('faces')) { // resident portraits, cut from their first standing frame, six screen pixels to one drawn pixel
  const M = JSON.parse(readFileSync('art/animations/manifest.json', 'utf8')).actors, BG: Record<string, [number, number, number]> = { lio: [24, 58, 44], wenna: [58, 44, 36], harl: [48, 38, 62], tobin: [22, 48, 72], nell: [18, 58, 70], pell: [52, 44, 30], minnow: [56, 34, 34] };
  for (const [n, bg] of Object.entries(BG)) { const v = M[n].clips.idle.views.s, A = loadPNG(`art/animations/${v.file}`), c = M[n].cell, at = (x: number, y: number) => (x < 0 || y < 0 || x >= c || y >= c ? -1 : ((v.row * c + y) * A.w + x) * 4), im = new Img(384, 384), S = 6; let first = 0; while (![...Array(c).keys()].some(x => A.d[at(x, first) + 3] > 127)) first++; const tall = M[n].pivot[1] - first, top = tall < 80 ? 9 : 6; for (let y = 0; y < 384; y++) for (let x = 0; x < 384; x++) { const gx = Math.floor(x / S), gy = Math.floor(y / S), j = at(gx - 32 + M[n].pivot[0], gy - top + first), i = (y * 384 + x) * 4, k = 1 - Math.min(1, Math.hypot(gx - 32, gy - 30) / 46) * 0.75; if (j >= 0 && A.d[j + 3]) { im.d[i] = A.d[j]; im.d[i + 1] = A.d[j + 1]; im.d[i + 2] = A.d[j + 2]; } else for (let q = 0; q < 3; q++) im.d[i + q] = bg[q] * k; im.d[i + 3] = 255; } savePNG(`assets/ui/${n}.png`, im); } console.log(`faces: ${Object.keys(BG).length}`);
}
if (on('icon')) { // home-screen icon: the waybell on dark water, four screen pixels to one drawn pixel
  const J = JSON.parse(readFileSync(`${OUT}scene.json`, 'utf8')).frames as Record<string, number[]>, A = loadPNG(`${OUT}scene.png`), [fx, fy, fw] = J.waybell, B = new Img(128, 128), cut = 114; for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const i = (y * 128 + x) * 4, r = Math.hypot(x - 64, y - 62) / 74, ring = Math.abs(r * 74 - 54) < 1.2 ? 26 : 0, w = y > 104 && (x * 3 + y * 7) % 23 < 5 ? 22 : 0; B.d[i] = 26 * (1.2 - r * 0.7) + ring + w * 0.4; B.d[i + 1] = 70 * (1.2 - r * 0.7) + ring * 1.1 + w; B.d[i + 2] = 80 * (1.2 - r * 0.7) + ring + w; B.d[i + 3] = 255; const sx = x - 64 + (fw >> 1), sy = y - 14; if (sx >= 0 && sx < fw && sy >= 0 && sy < cut) { const j = ((fy + sy) * A.w + fx + sx) * 4; if (A.d[j + 3]) for (let c = 0; c < 3; c++) B.d[i + c] = A.d[j + c]; } }
  for (const n of [512, 192, 180]) { const o = new Img(n, n); if (n === 512) { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) o.d[(y * n + x) * 4 + c] = B.d[((y >> 2) * 128 + (x >> 2)) * 4 + c]; } else { const k = 128 / n, Q = 4; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) { let s = 0; for (let a = 0; a < Q; a++) for (let b = 0; b < Q; b++) s += B.d[(Math.min(127, Math.floor((y + (a + 0.5) / Q) * k)) * 128 + Math.min(127, Math.floor((x + (b + 0.5) / Q) * k))) * 4 + c]; o.d[(y * n + x) * 4 + c] = s / Q / Q; } } savePNG(`assets/ui/icon-${n}.png`, o); } console.log('icon: 512, 192, 180');
}

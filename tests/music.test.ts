// The boss music: a recording with a beat, and what joins it on that beat as the fight turns.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Beat, GLASS, HUNT, LAYERS, PEAL, S16, before, plainHunt, strikes, weight } from '../src/audio/layers.ts';
import { ROOMS } from '../src/sim/routes.ts';
const near = (a: number, b: number, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`), all = Object.entries(LAYERS);

test('the beat runs on evenly through every repeat of the recording, and never skips a stroke', () => {
  const b = new Beat(10); near(b.when(b.k), 10 + b.song(b.k)); assert.ok(b.song(b.k) >= 0 && b.song(b.k) < S16); let seams = 0;
  for (let k = b.k; k < b.k + HUNT.steps * 4; k++) { const gap = b.when(k + 1) - b.when(k); if ((k + 1) % HUNT.steps) near(gap, S16, 1e-9); else { seams++; assert.ok(Math.abs(gap - S16) < 0.03, `the loop comes round ${(1000 * (gap - S16)).toFixed(0)} ms late`); } assert.equal(b.after(b.song(k)), k); }
  assert.equal(seams, 4);
});
test('a change of speed lands on its beat, and everything after it keeps time', () => {
  const b = new Beat(3), k = b.after(7.5), at = b.when(k); b.turn(at, HUNT.up); near(b.when(k), at); near(b.when(k + 1) - at, S16 / HUNT.up); const q = b.when(k + 40); b.turn(q, 1); near(b.when(k + 40), q); near(b.when(k + 41) - q, S16); near(HUNT.up ** 12, 2, 1e-9);
});
test('silence at the front of a decoded file moves the beat with it', () => { const a = new Beat(0), b = new Beat(0, HUNT.length + 0.03, 0.025); near(b.when(a.k) - a.when(a.k), 0.025); });
test('every boss has layers, and each phase is fuller than the last without losing what was there', () => {
  for (const r of Object.values(ROOMS)) if (r.boss) assert.ok(LAYERS[r.music!], `${r.id} plays ${r.music}`);
  for (const [id, P] of all) { assert.equal(P.length, 3); for (const p of P) for (const [v, s] of Object.entries(p.on)) { assert.ok(s.length === 16 || s.length === 32, `${id} ${v}: ${s.length}`); assert.match(s, /^[xX.]+$/); } for (const i of [1, 2]) { assert.ok(weight(P[i]) > weight(P[i - 1]) * 1.4, `${id} phase ${i + 1}: ${weight(P[i - 1])} then ${weight(P[i])} strokes`); for (const v of Object.keys(P[i - 1].on)) assert.ok(v in P[i].on, `${id} loses its ${v}`); } }
  const own = all.map(([, P]) => Object.keys(P[0].on).join()); assert.equal(new Set(own).size, 4, 'each with a sound of its own from the start');
});
test('everything with a pitch belongs to A minor, and the strings fill their bar exactly', () => {
  const ok = (m: number, w: string) => assert.ok([9, 11, 0, 2, 4, 5, 7].includes(m % 12), `${w}: ${m}`); GLASS.forEach(m => ok(m, 'glass')); PEAL.flat().forEach(m => ok(m, 'bells')); for (const [id, P] of all) for (const p of P) if (p.run) { p.run.forEach(m => ok(m, id)); assert.equal(before(p.on.run, 16), p.run.length, id); }
});
test('the tower rings a true plain hunt: every bell once a row, no bell moving more than a place, and round again after twelve', () => {
  const R = plainHunt(); assert.equal(R.length, 13); assert.deepEqual(R[12], R[0]); assert.equal(new Set(R.slice(0, 12).map(r => r.join())).size, 12); for (const r of R) assert.deepEqual(r.slice().sort(), [0, 1, 2, 3, 4, 5]); for (let i = 1; i < 13; i++) for (let b = 0; b < 6; b++) assert.ok(Math.abs(R[i].indexOf(b) - R[i - 1].indexOf(b)) <= 1); assert.equal(PEAL.length, 12); assert.equal(before(LAYERS.bell[2].on.peal, 16), 6, 'one row to a bar');
});
test('patterns of one and two bars both line up with the bar', () => { assert.equal(strikes('X...............', 3, 0), 2); assert.equal(strikes(`${'.'.repeat(16)}x${'.'.repeat(15)}`, 1, 0), 1); assert.equal(strikes(`${'.'.repeat(16)}x${'.'.repeat(15)}`, 2, 0), 0); assert.equal(strikes(undefined, 0, 0), 0); });

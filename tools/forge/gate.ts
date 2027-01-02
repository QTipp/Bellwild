// The gate at the end of Harbour Lane, where a new story comes into town: two stone piers with a watch room over the way between them, the town's own wall going off on either
// side, and a pair of plank doors. The doors are drawn apart, turned a little further in each picture, because the game opens them.
import { clamp, rampAt, scalec, type Img } from './core.ts';
import { R } from './tiles.ts';
import { DARK, Facade, GOLD, LIME, ROSE, TEAL, rp } from './facade.ts';
import { Build, type Tex } from './build.ts';
import { arched, attic, curve, edges, moulding, planks, quoins, stroke, voussoirs } from './buildings.ts';
import { LOW } from '../../src/core/view.ts';

const PX = 44, PY = 54, CREAM = rp('5c4a3a 86705a b09a7c d0bc98 e6d5b2 f5e9cd');
/** The way through: half its width, how high the arch stands, how thick a pier is, half the depth of the whole, and where the doors hang. */
export const WAY = { half: 1.72, arch: 2.62, pier: 1.12, deep: 0.78, door: -0.1, leaf: 1.66, tall: 2.3 };
/** Painted letters, 5 px to a line of the grid, for a sign-board. */
const LETTERS: Record<string, string[]> = { H: ['101', '101', '111', '101', '101'], E: ['111', '100', '110', '100', '111'], A: ['010', '101', '111', '101', '101'], R: ['110', '101', '110', '101', '101'], T: ['111', '010', '010', '010', '010'], Q: ['010', '101', '101', '110', '011'], U: ['101', '101', '101', '101', '111'], Y: ['101', '101', '010', '010', '010'] };
const word = (p: Facade, t: string, cx: number, y: number, k: number, r: number[]) => { const w = t.length * 4 * k - k; let x = Math.round(cx - w / 2); for (const c of t) { (LETTERS[c] ?? []).forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') p.fill(x + i * k, y + j * k, k, k, (_u, v) => ({ r, t: 0.94 - v * 0.2 - j * 0.05 })); })); x += 4 * k; } };

function gatehouse(): Build {
  const b = new Build('hearth-quay/harbour-gate', 0.86), { half: A, pier: P, deep: D } = WAY, X = A + P, H = 3.02, J = 0.16, U = 2.24, w = X * 2 * PX, h = H * PY, c = w / 2;
  // through the arch: the far pier's inner face, and the shade of the vault behind it
  b.x(-A, D, 0, b.tex(D * 2 * PX, h, 1201, p => { p.ashlar(0, 0, p.W, p.H, R.wallWarm, { ch: 13, bw: 26, moss: 0.08, lit: -0.06 }); p.shade(0, 0, p.W, 60, (_u, v) => 0.5 * (1 - v), DARK); edges(p); }), { em: 0, k: 0.86 });
  b.z(-D, -A, 1.9, b.tex(A * 2 * PX, (H - 1.9) * PY, 1202, p => { const inA = arched(p.W / 2, p.H + 1.9 * PY - 1, A * 2 * PX - 12, WAY.arch * PY - 8); p.fill(0, 0, p.W, p.H, (_u, _v, x, y) => (inA(x, y) ? null : { r: R.wallWarm, t: 0.2 })); for (let y = 0; y < p.H; y++) for (let x = 0; x < p.W; x++) if (!inA(x, y) && inA(x, y, 1)) p.im.set(x, y, DARK); }), { em: 0, k: 0.5 });
  // the front: cut stone with an arch through it
  b.z(D, -X, 0, b.tex(w, h, 1203, p => {
    const G = p.G; p.ashlar(0, 0, p.W, p.H, R.wallWarm, { ch: 14, bw: 28, moss: 0.05, lit: 0.1 }); quoins(p, 'lr', 12); const inA = voussoirs(p, c, G, A * 2 * PX, WAY.arch * PY, 13, R.wallWarm, 0.16); for (let y = 0; y <= G; y++) for (let x = 0; x < p.W; x++) if (inA(x, y)) p.im.set(x, y, 0, 0);
    /* a keystone with the quay's loaf on it, and a lantern on each pier */ const k = Math.round(c), ky = G - Math.round(WAY.arch * PY) - 20; p.fill(k - 13, ky, 26, 26, (u, v) => ({ r: R.wallWarm, t: 0.86 - v * 0.24 - u * 0.1 })); p.line(k - 14, ky - 1, 28, 28); for (let j = -6; j <= 6; j++) for (let i = -9; i <= 9; i++) { const d = (i / 9) ** 2 + (j / 6) ** 2; if (d <= 1.06) p.im.set(k + i, ky + 13 + j, d > 0.84 ? 0x3a1a0c : rampAt(GOLD, clamp(0.74 - i * 0.02 - j * 0.05 - (Math.abs(((i + 30) % 5) - 2) < 1 && j < 1 ? 0.24 : 0)))); }
    for (const x of [26, p.W - 27]) p.lantern(x, G - 112); p.base(18, 0.2); for (let y = G - 20; y <= G; y++) for (let x = 0; x < p.W; x++) if (inA(x, y)) p.im.set(x, y, 0, 0); moulding(p, 0); p.bloom(4, G - 2, 34, 5); p.bloom(p.W - 38, G - 2, 34, 8); edges(p);
  }), { eave: 0.3 });
  // the side you can see
  b.x(X, D, 0, b.tex(D * 2 * PX, h, 1204, p => { p.ashlar(0, 0, p.W, p.H, R.wallWarm, { ch: 14, bw: 28, moss: 0.08, lit: 0.04 }); quoins(p, 'lr', 12); moulding(p, 0); p.base(18, 0.2); edges(p); }), { eave: 0.3 });
  // the watch room over it, standing out a little on its joists
  const X2 = X + J, D2 = D + J; b.z(D2, -X2, H, b.tex(X2 * 2 * PX, U * PY, 1205, p => {
    const G = p.G, m = p.W / 2; p.plaster(0, p.H, CREAM, 7); p.rail(G - 9, 9, false); p.rail(0, 7, false); for (const x of [0, Math.round(m - 62), Math.round(m + 54), p.W - 9]) p.post(x, 0, p.H, 9); p.brace(14, G - 12, 30, 40, 6); p.brace(p.W - 15, G - 12, p.W - 31, 40, 6); for (const x of [Math.round(m - 92), Math.round(m + 92)]) p.window(x, 46, { w: 24, h: 38, r: TEAL, lit: 1, box: x > m ? 3 : 5 });
    /* the board with the town's name on it */ p.fill(m - 50, 50, 100, 46, (_u, _v, x, y) => planks(y, x, 0.34, 15) as { r: number[]; t: number }); p.line(m - 51, 49, 102, 48); p.line(m - 48, 52, 96, 42); word(p, 'HEARTH', m, 56, 3, GOLD); word(p, 'QUAY', m, 76, 3, GOLD); for (const x of [m - 44, m + 42]) for (const y of [55, 90]) p.im.set(x, y, 0xe8c98a); edges(p);
  }), { eave: 0.34 });
  b.x(X2, D2, H, b.tex(D2 * 2 * PX, U * PY, 1206, p => { p.plaster(0, p.H, CREAM, 9); p.rail(p.G - 9, 9, false); p.rail(0, 7, false); p.post(0, 0, p.H, 9); p.post(p.W - 9, 0, p.H, 9); p.brace(12, p.G - 12, 26, 44, 6); p.window(p.W / 2 + 6, 46, { w: 22, h: 36, r: null, lit: 1 }); edges(p); }), { eave: 0.34 });
  /* the ends of the joists under it */ for (let i = 0; i < 9; i++) { const x = -X + 0.18 + i * (X * 2 - 0.36) / 8; b.block(x - 0.07, D, x + 0.07, D2, H - 0.14, H, 'wood', 0.9); }
  b.gable('x', X2, -D2, D2, H + U, 1.28, attic(b, D2 * 2 * PX, 1.28 * PY, 1207, CREAM, { lit: 0, w: 12, h: 16 })); b.roof({ r: [-X2, -D2, X2, D2], h: H + U, roof: 1.28, ridge: 'x', rt: 'roofteal', attic: 0, kind: 0, chimney: 0, ov: 0.24 });
  // a lantern under the crown of the arch, and a weathercock that is a fish
  b.card(0, 1.86, 0.5, b.tex(24, 46, 1208, p => { for (let y = 0; y < 16; y += 4) p.fill(11, y, 2, 3, () => ({ r: R.iron, t: 0.6 })); p.fill(5, 16, 14, 4, (u) => ({ r: R.iron, t: 0.8 - u * 0.4 })); for (let y = 20; y < 38; y++) for (let x = 4; x < 20; x++) p.im.set(x, y, x === 4 || x === 19 || y === 37 || x === 11 ? 0x2a1a10 : rampAt(rp('7a3c10 c06a1c f0a83c ffd878 fff4c8'), clamp(0.92 - Math.hypot(x - 12, y - 29) * 0.045))); p.fill(6, 38, 12, 4, (u) => ({ r: R.iron, t: 0.7 - u * 0.4 })); p.line(4, 15, 16, 28); }), 12, 1.1);
  b.card(0, H + U + 1.22, 0, b.tex(46, 40, 1209, p => { stroke(p, [[23, 20], [23, 39]], 2.4, R.iron, 0.6); stroke(p, curve([[8, 14], [18, 8], [30, 10], [36, 14], [30, 18], [18, 20], [8, 14]]), 3, GOLD, 0.62); for (let y = 9; y < 20; y++) for (let x = 11; x < 34; x++) if (((x - 22) / 13) ** 2 + ((y - 14) / 5) ** 2 < 1) p.im.set(x, y, rampAt(GOLD, clamp(0.84 - (y - 9) * 0.05))); stroke(p, [[36, 14], [43, 8]], 2.4, GOLD, 0.66); stroke(p, [[36, 14], [43, 20]], 2.4, GOLD, 0.5); p.im.set(13, 13, DARK); }), 23);
  b.ground(-X, -D, -A, D); b.ground(A, -D, X, D); b.lamp(5.6, 2.1, 'warm', 0, 0.9, 0.9, 0.5); b.lamp(3.6, 2, 'warm', -X + 0.6, D + 0.5, 0.4, 0.3); b.lamp(3.6, 2, 'warm', X - 0.6, D + 0.5, 0.4, 0.3); b.h = H + U + 1.2; return b;
}
/** A length of the town's wall, `L` metres of it from its left end, with a capped post where it stops. */
function wall(id: string, L: number, post: 'l' | 'r', seed: number): Build {
  const b = new Build(id, 0.84), T = 0.24, H = 1.62, stone = (w: number, s: number, green: number): Tex => b.tex(w * PX, H * PY, s, p => { p.ashlar(0, 0, p.W, p.H, R.wallWarm, { ch: 13, bw: 27, moss: 0.16, lit: 0.06 }); p.base(14, 0.3); if (green) { p.ivy(Math.round(p.W * 0.1), 4, Math.round(p.W * 0.62), p.H - 8, s, 1.3); p.bloom(Math.round(p.W * 0.16), 14, Math.round(p.W * 0.4), s, seed % 2 ? ROSE : LIME); p.bloom(2, p.G - 1, p.W - 4, s + 3, seed % 2 ? LIME : ROSE); } edges(p); });
  b.box(0, -T, L, T, 0, H, stone(L, seed, 1), stone(T * 2, seed + 1, 0)); b.block(-0.02, -T - 0.07, L + 0.02, T + 0.07, H, H + 0.15, 'stone', 1.08); const at = post === 'l' ? 0 : L; b.block(at - 0.32, -0.36, at + 0.32, 0.36, 0, H + 0.34, 'stone'); b.block(at - 0.4, -0.44, at + 0.4, 0.44, H + 0.34, H + 0.5, 'stone', 1.1); b.ball(at, H + 0.44, 0, 9, 0); b.ground(post === 'l' ? -0.32 : 0, -0.32, post === 'l' ? L : L + 0.32, 0.32); b.h = H + 0.7; return b;
}
export const GATE = (): Build[] => [gatehouse(), wall('hearth-quay/town-wall', 4, 'l', 1221), wall('hearth-quay/town-wall-east', 3.6, 'r', 1231)];

/** One of its doors, turned `a` from shut (0) to wide open (1). Each picture is the leaf as it is seen at that angle, and its point is the foot of the post it hangs on. */
export const LEAVES = 7;
export const doors = (): Record<string, { img: Img; px: number; py: number }> => {
  const { leaf: L, tall: H } = WAY, w = Math.round(L * PX), h = Math.round(H * PY), face = new Facade(w, h, 1240); face.fill(0, 0, w, h, (_u, _v, x, y) => planks(x, y, 0.46, 12, TEAL) as { r: number[]; t: number }); for (const y of [16, h - 30]) { face.fill(0, y, w, 9, (_u, v) => ({ r: R.iron, t: 0.7 - v * 0.4 })); for (let x = 0; x < w; x++) { face.im.set(x, y - 1, DARK); face.im.set(x, y + 9, DARK); } for (let x = 6; x < w; x += 13) { face.im.set(x, y + 3, 0xd8c8a8); face.im.set(x + 1, y + 4, 0x3a3440); } } face.brace(w - 8, 30, 8, h - 34, 7); face.line(0, 0, w, h); for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const d = Math.hypot(x - 5.5, y - 5.5); if (d < 5.6 && d > 2.6) face.im.set(w - 16 + x, Math.round(h * 0.52) + y, d > 4.8 || d < 3.2 ? DARK : rampAt(GOLD, clamp(0.9 - (x + y) * 0.04))); }
  const out: Record<string, { img: Img; px: number; py: number }> = {}; for (const side of ['l', 'r'] as const) for (let k = 0; k < LEAVES; k++) {
    /* shut, it lies along the way's width; open, it points back into the town */ const t = k / (LEAVES - 1) * Math.PI * 0.5 * 0.96, s = side === 'l' ? 1 : -1, ux = Math.cos(t) * s, uz = -Math.sin(t), ex = (ux - uz) * L * PX, ey = (ux + uz) * L * LOW, W = Math.ceil(Math.abs(ex)) + 5, T = Math.ceil(h + Math.abs(ey)) + 5, px = Math.round(ex < 0 ? W - 3 : 2), py = Math.round(ey < 0 ? T - 3 : T - 3 - ey), p = new Facade(Math.max(6, W), T, 1);
    const lit = 0.96 - Math.sin(t) * 0.3, n = Math.max(1, Math.round(Math.abs(ex))); for (let i = 0; i <= n; i++) { const u = i / n, X = Math.round(px + ex * u), Y0 = py + ey * u; for (let j = 0; j < h; j++) { const c = face.im.get(Math.min(w - 1, Math.round(u * (w - 1))), Math.min(h - 1, j)); if (c >= 0) p.im.set(X, Math.round(Y0 - h + 1 + j), scalec(c, lit)); } }
    /* its thickness shows along the top and the near edge */ for (let i = 0; i <= n; i++) { const u = i / n, X = Math.round(px + ex * u), Y = Math.round(py + ey * u - h); p.im.set(X, Y, DARK); p.im.set(X, Y + 1, 0x8fb8a4); } for (let j = 0; j < h; j++) { p.im.set(px, Math.round(py - j), DARK); p.im.set(Math.round(px + ex), Math.round(py + ey - j), DARK); if (Math.abs(ex) > 8) p.im.set(Math.round(px + ex - Math.sign(ex)), Math.round(py + ey - j), 0x1f5250); }
    out[`harbour-door-${side}${k}`] = { img: p.im, px, py };
  } return out;
};

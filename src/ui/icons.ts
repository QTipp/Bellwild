// The small pictures. All of them are on one supplied sheet, and the pieces every frame is cut from are beside it (art/redraw/ui).
import I from './icons.json' with { type: 'json' };
import L from './masks.json' with { type: 'json' };
import T from './tokens.json' with { type: 'json' };
import { h } from './dom.ts';
import { picture } from '../render/assets.ts';

const at = new Map(I.names.map((n, i) => [n, i] as const));
export const hasIcon = (n: string) => at.has(n);
const spot = (n: string) => { const i = at.get(n) ?? at.get('quest')!; return `${(i % I.cols) / (I.cols - 1) * 100}% ${Math.floor(i / I.cols) / (I.rows - 1) * 100}%`; };
/** One picture, `size` points across. */
export const ico = (n: string, size = 48, cls = '') => h('i', { cls: `ico ${cls}`, 'aria-hidden': 'true', 'data-i': n, style: `--s:${size}px;background-position:${spot(n)}` });
export const setIco = (e: HTMLElement, n: string) => { if (e.dataset.i === n) return; e.dataset.i = n; e.style.backgroundPosition = spot(n); };
/** The supplied frames, handed to the style sheet by name. Done here because the single-file build has no files to point at. */
const PIECES = ['panel', 'card', 'card-on', 'paper', 'btn', 'btn-go', 'btn-off', 'slot', 'slot-on', 'slot-dim', 'slot-keep', 'medal', 'medal-on', 'medal-dim', 'bezel', 'bezel-sm', 'rule', 'cloth', 'tag', 'tag-on', 'gauge', 'pole', 'damask', 'stage', 'hit', 'skill', 'skill-lit', 'round', 'pip', 'pip-on', 'pip-full', 'fill-hp', 'fill-boss', 'fill-shield', 'fill-xp', 'knob', 'stick'];
export function dress() { const s = document.documentElement.style, u = (p: string) => `url("${new URL(picture(p), location.href).href}")`; for (const k of PIECES) s.setProperty(`--k-${k}`, u(`ui/kit/${k}.png`)); s.setProperty('--k-icons', u('ui/icons.png')); s.setProperty('--k-marks', u('ui/marks.png')); s.setProperty('--ic', `${I.cols * 100}% ${I.rows * 100}%`); }
/** A creature as it stands, from the one sheet that has them all (tools/art.ts masks). */
export const likeness = (art: string) => { const i = Math.max(0, L.names.indexOf(art)); return h('i', { cls: 'cut', 'aria-hidden': 'true', style: `background:url("${picture('ui/masks.png')}") ${(i % L.cols) / (L.cols - 1) * 100}% ${Math.floor(i / L.cols) / Math.max(1, L.rows - 1) * 100}%/${L.cols * 100}% ${L.rows * 100}% no-repeat` }); };
/** One of the small pictures from the riddles. Where its pixels come out whole on this screen they stay square, and in between they are smoothed. */
export const token = (n: string, size = 96) => { const i = Math.max(0, T.names.indexOf(n)), k = size * (devicePixelRatio || 1) / T.cell, whole = k >= 1 && Math.abs(k - Math.round(k)) < 0.04; return h('i', { cls: `tok ${whole ? '' : 'soft'}`, 'aria-hidden': 'true', 'data-t': n, style: `--s:${size}px;background:url("${picture('ui/tokens.png')}") ${(i % T.cols) / (T.cols - 1) * 100}% ${Math.floor(i / T.cols) / Math.max(1, T.rows - 1) * 100}%/${T.cols * 100}% ${T.rows * 100}% no-repeat` }); };
/** Where one is on the sheet, for drawing it on a canvas. */
export const tokenAt = (n: string): [number, number] => { const i = Math.max(0, T.names.indexOf(n)); return [(i % T.cols) * T.cell, Math.floor(i / T.cols) * T.cell]; };
/** And where one of the wide ones is, on theirs: left, top, width and height. */
export const wideAt = (n: string) => (T.wide as unknown as Record<string, [number, number, number, number]>)[n];
/** Everything the interface is made of, fetched before the title shows, so no frame ever appears without its brass. */
export const pieces = () => [...PIECES.map(k => `ui/kit/${k}.png`), 'ui/icons.png', 'ui/marks.png'];

// What is on the screen while somewhere is being got ready: the sea chart drifting towards it, its name, and how far along things are.
// The chart, the bell and the ferry move by themselves in the style sheet, so they go on moving even while the phone is busy unpacking.
import { h } from './dom.ts';
import { ico } from './icons.ts';
import { plate } from '../render/assets.ts';
import { view } from '../input/input.ts';
import { CHART, REGIONS } from '../sim/places.ts';
import S from '../data/story.json' with { type: 'json' };

const [W, H] = CHART.size, TIPS = (S as unknown as { tips: string[] }).tips, HOME = REGIONS[0];
export interface Trip { /** maps, by name; anywhere that isn't a region of its own is by the quay */ from: string; to: string; title: string; over?: string }
const region = (map: string) => REGIONS.find(r => r.map === map) ?? HOME;
/** The ferry's way from one region to another, as the chart draws it: along each crossing in turn. */
function legs(a: string, b: string): { d: string; back: boolean }[] { const o = REGIONS.map(r => r.key), i = o.indexOf(a), j = o.indexOf(b); return Array.from({ length: Math.abs(j - i) }, (_, n) => CHART.routes[Math.min(i, j) + n]).filter(r => !!r).map(r => ({ d: r.d, back: j < i })); }
export class Loading {
  root = h('div', { id: 'load', role: 'status', 'aria-live': 'polite' }); private bar = h('b'); private told = 0; private turn = Math.floor(Math.random() * 97); private since = 0; on = false;
  constructor(app: HTMLElement) { app.append(this.root); }
  begin(t: Trip) {
    const a = region(t.from), b = region(t.to), k = Math.max(view.w * 1.9 / W, view.h * 2.3 / H), near = a === b, spot = (p: [number, number], z: number): string => { /* never past the edge of the paper */ const x = Math.min(0, Math.max(view.w - W * k * z, view.w / 2 - p[0] * k * z)), y = Math.min(0, Math.max(view.h - H * k * z, view.h * 0.4 - p[1] * k * z)); return `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(k * z).toFixed(4)})`; };
    const paper = h('div', { cls: 'paper', style: `width:${W}px;height:${H}px;transform:${spot(a.pin, near ? 0.9 : 1)}`, html: `<svg viewBox="0 0 ${W} ${H}">${legs(a.key, b.key).map(r => `<path d="${r.d}" class="${r.back ? 'back' : ''}"/>`).join('')}<circle cx="${b.pin[0]}" cy="${b.pin[1]}" r="17"/><circle class="ring" cx="${b.pin[0]}" cy="${b.pin[1]}" r="17"/></svg>` });
    paper.prepend(plate('map/sea-chart.webp')); this.bar.style.transform = 'scaleX(0)'; this.told = 0; this.root.replaceChildren(paper, h('div', { cls: 'shade' }), h('div', { cls: 'words' }, h('span', { cls: 'swing' }, ico('title', 46)), t.over && t.over !== t.title ? h('div', { cls: 'label' }, t.over) : null, h('h2', null, t.title), h('div', { cls: 'track' }, this.bar), h('p', null, TIPS[this.turn++ % TIPS.length])));
    this.root.classList.add('on'); this.on = true; this.since = performance.now(); void paper.offsetWidth; paper.style.transition = 'transform 7s cubic-bezier(.25,.1,.2,1)'; paper.style.transform = spot(b.pin, 1);
  }
  /** How much has arrived, from 0 to 1. It never goes back. */
  step(p: number) { this.told = Math.max(this.told, p); this.bar.style.transform = `scaleX(${Math.min(1, 0.04 + this.told * 0.96).toFixed(3)})`; }
  /** Takes it away again, though never so soon that it was only a flicker. */
  async end() { if (!this.on) return; this.step(1); const left = 900 - (performance.now() - this.since); await new Promise(r => setTimeout(r, Math.max(160, left))); this.on = false; this.root.classList.remove('on'); setTimeout(() => { if (!this.on) this.root.replaceChildren(); }, 400); }
}

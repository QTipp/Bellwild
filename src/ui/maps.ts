// The charts in the book. One is a region, drawn from its own ground: where she has walked, what stands there and what is next. The other is the whole sea, with every region on it.
// Neither of them takes her anywhere. The ferry and the diving bell do that.
import { btn, h } from './dom.ts';
import { ico } from './icons.ts';
import { Chart, mk } from './chart.ts';
import { plate } from '../render/assets.ts';
import { CHART, DRESSING, REGIONS, landmarks, nookFlag, nooks, regionOf, sightFlag, type Region } from '../sim/places.ts';
import { ROOMS, ROUTES } from '../sim/routes.ts';
import { ZONES, zoneOf } from '../sim/zones.ts';
import { clamp } from '../core/util.ts';
import S from '../data/story.json' with { type: 'json' };
import type { RoomDef } from '../sim/level.ts';
import type { Game } from '../sim/game.ts';

/** What these pages need from the rest of the interface. */
export interface Desk { g: Game; /** a page of the book, with its tabs */ page(back: () => void, ...kids: (Node | null)[]): HTMLElement; sound(n: string): void; face(id: string): string; /** where a pointer is in the game's own layout */ at(e: PointerEvent): [number, number] }
const T = S.chart as { here: string; unseen: string; ways: Record<string, string>; shut: Record<string, string> }, NAMES = S.landmarks as Record<string, string>, NOOKS = S.nooks as Record<string, string[]>, SP = S.speakers as Record<string, { name: string }>;

/** A sheet under glass. Drag to move it, pinch or turn a wheel to go closer. Whatever is set down on it keeps its own size. */
class Glass {
  view = h('div', { cls: 'atlas' }); hold = h('div', { cls: 'hold' }); z = 1; x = 0; y = 0; w: number; tall: number; steps: number[] = [1]; onScale: (still: boolean) => void = () => {}; private on = new Map<number, [number, number]>(); /** how far the sheet has been pulled since a finger came down */ private gone = 0; private paper: HTMLElement; private desk: Desk;
  constructor(desk: Desk, paper: HTMLElement, w: number, tall: number) {
    this.desk = desk; this.paper = paper; this.w = w; this.tall = tall; this.hold.append(paper); const V = this.view; V.append(this.hold); paper.style.position = 'absolute';
    V.addEventListener('pointerdown', e => { if (!this.on.size) this.gone = 0; this.on.set(e.pointerId, desk.at(e)); if (!(e.target as HTMLElement).closest('button')) V.setPointerCapture(e.pointerId); });
    V.addEventListener('pointermove', e => { const was = this.on.get(e.pointerId); if (!was) return; const now = desk.at(e); const other = [...this.on].find(([id]) => id !== e.pointerId)?.[1]; if (other) { const [X, Y] = this.corner(), a = Math.hypot(was[0] - other[0], was[1] - other[1]), b = Math.hypot(now[0] - other[0], now[1] - other[1]); this.gone = 99; if (a > 20 && b > 20) this.scale(this.z * b / a, (now[0] + other[0]) / 2 - X, (now[1] + other[1]) / 2 - Y); } else { this.gone += Math.hypot(now[0] - was[0], now[1] - was[1]); this.x += now[0] - was[0]; this.y += now[1] - was[1]; this.set(); } this.on.set(e.pointerId, now); });
    /* a finger that came down on a name and then moved the sheet hasn't picked the name */ V.addEventListener('click', e => { if (this.gone > 9) { e.stopPropagation(); e.preventDefault(); } this.gone = 0; }, true);
    /* the sheet moves under the glass and the glass itself never scrolls. Somebody going from name to name with keys has the next one brought into view */ V.addEventListener('scroll', () => { V.scrollTop = V.scrollLeft = 0; }); V.addEventListener('focusin', e => { const t = e.target as HTMLElement, q = t.closest<HTMLElement>('.spot'); if (!q || !t.matches(':focus-visible')) return; const x = +q.dataset.x! * this.z + this.x, y = +q.dataset.y! * this.z + this.y; if (x < 40 || y < 40 || x > V.clientWidth - 40 || y > V.clientHeight - 40) this.look(+q.dataset.x!, +q.dataset.y!); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) V.addEventListener(n, e => { if (this.on.delete(e.pointerId) && !this.on.size && this.gone > 9) this.onScale(true); }); V.addEventListener('wheel', e => { e.preventDefault(); const r = V.getBoundingClientRect(); this.scale(this.z * Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  }
  private corner(): [number, number] { const r = this.view.getBoundingClientRect(), t = document.documentElement.classList.contains('turned'); return t ? [r.top, innerWidth - r.right] : [r.left, r.top]; }
  /** Sets something down with its middle on a spot of the sheet. */
  put(x: number, y: number, e: HTMLElement) { e.classList.add('spot'); e.dataset.x = String(x); e.dataset.y = String(y); this.hold.append(e); return e; }
  private scale(z: number, cx: number, cy: number, still = false) { const was = this.z; this.z = clamp(z, this.steps[0], this.steps.at(-1)! * 1.25); this.x = cx - (cx - this.x) * this.z / was; this.y = cy - (cy - this.y) * this.z / was; this.set(); this.onScale(still); }
  set() {
    const W = this.view.clientWidth, H = this.view.clientHeight, w = this.w * this.z, t = this.tall * this.z; this.x = w < W ? (W - w) / 2 : clamp(this.x, W - w - this.rim, this.rim); this.y = t < H ? (H - t) / 2 : clamp(this.y, H - t - this.rim, this.rim); this.hold.style.transform = `translate(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px)`;
    if (this.drawn === this.z) return; this.drawn = this.z; this.paper.style.width = `${w}px`; this.paper.style.height = `${t}px`; this.hold.style.setProperty('--z', this.z.toFixed(3)); for (const e of this.hold.querySelectorAll<HTMLElement>('.spot')) { e.style.left = `${+e.dataset.x! * this.z}px`; e.style.top = `${+e.dataset.y! * this.z}px`; }
  } private drawn = 0; /** how far past its own edge it can be pulled */ rim = 30;
  look(x: number, y: number, z = this.z) { this.z = z; this.x = this.view.clientWidth / 2 - x * z; this.y = this.view.clientHeight / 2 - y * z; this.drawn = 0; this.set(); this.onScale(true); }
  /** What she is looking for. */ focus: [number, number] | null = null;
  /** The next step closer, and from the closest back out again. It goes to what she is looking for if that is in sight, and otherwise to the middle. */
  closer() { const n = this.steps.find(s => s > this.z * 1.04) ?? this.steps[0], W = this.view.clientWidth, H = this.view.clientHeight, f = this.focus; if (f) { const x = f[0] * this.z + this.x, y = f[1] * this.z + this.y; if (x > 0 && y > 0 && x < W && y < H) { this.look(f[0], f[1], n); return; } } this.scale(n, W / 2, H / 2, true); }
  /** Moves across to somewhere else at the same scale. */
  glide(x: number, y: number) { const c = this.hold.classList; c.add('glide'); this.x = this.view.clientWidth / 2 - x * this.z; this.y = this.view.clientHeight / 2 - y * this.z; this.set(); setTimeout(() => c.remove('glide'), 320); }
}

/** A name or a mark on the sheet: its middle and its size, as it looks on the screen. */
interface Box { x: number; y: number; w: number; h: number }
const over = (a: Box, b: Box) => Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x)) * Math.max(0, (a.h + b.h) / 2 - Math.abs(a.y - b.y));
/** Where there is ground on a chart, so that a name can be kept off it. */
class Land {
  private s: Uint32Array; private w: number; private h: number;
  constructor(ch: Chart) { const w = this.w = Math.ceil(ch.w / 4), t = this.h = Math.ceil(ch.h / 4), c = h('canvas', { width: w, height: t }), q = c.getContext('2d', { willReadFrequently: true })!; q.drawImage(ch.cv, 0, 0, w, t); const d = q.getImageData(0, 0, w, t).data, s = this.s = new Uint32Array((w + 1) * (t + 1)); for (let y = 0; y < t; y++) for (let x = 0, row = 0; x < w; x++) { row += d[(y * w + x) * 4 + 3] > 90 ? 1 : 0; s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1] + row; } }
  /** How much of a box on the sheet lies over ground, from none to all of it. */
  under(b: Box, z: number) { const n = (v: number, most: number) => clamp(Math.round(v / z / 4), 0, most), x0 = n(b.x - b.w / 2, this.w), x1 = n(b.x + b.w / 2, this.w), y0 = n(b.y - b.h / 2, this.h), y1 = n(b.y + b.h / 2, this.h), W = this.w + 1; return (this.s[y1 * W + x1] - this.s[y0 * W + x1] - this.s[y1 * W + x0] + this.s[y0 * W + x0]) * 16 * z * z / (b.w * b.h); }
}

export class Maps {
  private desk: Desk; constructor(desk: Desk) { this.desk = desk; }
  private get p() { return this.desk.g.p; }
  private seen(a: string) { return !!this.p.flags[`seen_${a}`]; }
  /** Whether she has been there, whether there is a way there now, and how much of it she has found. */
  private state(r: Region) {
    const p = this.p, been = r.map === 'quay' || r.districts.some(d => d.areas.some(a => this.seen(a))), open = r.map === 'quay' || ROUTES.some(q => zoneOf(q.rooms[0]) === r.map && q.open(p)), all = Object.keys(NAMES).filter(k => k.startsWith(`${r.key}/`));
    return { been, open, hoods: r.districts.filter(d => p.flags[`hood_${d.id}`]).length, sights: all.filter(k => p.flags[sightFlag(k)]).length, of: all.length, ...this.corners(r) };
  }
  /** How many of its quiet corners she has come across, and how many there are. */
  private corners(r: Region) { const all = [...new Set(r.districts.flatMap(d => d.areas))].flatMap(a => (DRESSING[a]?.spots ?? []).map(s => s[0])); return { nooks: all.filter(k => this.p.flags[nookFlag(k)]).length, out: all.length }; }
  private zoomer(glass: Glass) { return h('button', { cls: 'round lens', id: 'b-zoom', 'aria-label': 'Closer', on: () => { this.desk.sound('tick'); glass.closer(); } }, ico('eye', 24)); }

  private found(s: { hoods: number; sights: number; of: number; nooks: number; out: number }) { return `${s.hoods}/3 neighbourhoods, ${s.sights}/${s.of} landmarks${s.out ? `, ${s.nooks}/${s.out} corners` : ''}`; }
  /** The heading of a chart: what it shows and a line about it, and the buttons beside them, so that nothing lies over the chart itself. */
  private top(name: string, count: string, line: (Node | string | null)[], ...kids: (Node | null)[]) { return h('div', { cls: 'head chartHead' }, h('div', { cls: 'grow' }, h('h2', null, name, count ? h('small', null, count) : null), h('p', null, line)), ...kids); }

  // ---------------------------------------------------------------- a region
  /** The ground she has walked, at the game's own angle. What she hasn't reached is only an outline. */
  region(back: () => void, key?: string) {
    const { g } = this.desk, p = this.p, w = g.world, here = g.lane ? undefined : regionOf(g.def.id), R = key ? REGIONS.find(r => r.key === key)! : here, live = !R || R === here, def: RoomDef = live ? w.def : R.map === 'quay' ? g.shape(ROOMS.quay) : ZONES[R.map], seen = (a: string) => !def.areas || this.seen(a);
    /* drawn finer than the round one, as far as its size allows, because it can be looked at close to */ const ch = new Chart(def, clamp(Math.floor(2600 / ((def.size[0] + def.size[1]) * 4)), 1, 3)); ch.update(seen); const glass = new Glass(this.desk, ch.cv, ch.w, ch.h), put = (x: number, z: number, ...kids: (Node | null)[]) => glass.put(...ch.at(x, z), h('div', null, kids)), word = (cls: string, ...t: (Node | string | null)[]) => h('span', { cls: `word ${cls}` }, t);
    const parts = [...(def.areas ?? [def]), ...(def.ways ?? [])]; for (const d of parts) {
      const on = d.id.split('>').some(seen), A = live ? w.areas.find(a => a.id === d.id) : undefined; if (!on) continue; for (const e of d.exits) if (['quay', 'ferry'].includes(e.to)) put(...e.at, mk('boat')); for (const a of d.acts ?? []) if (a.kind === 'bell') put(...a.at, mk('bell')); else if (['npc', 'sib'].includes(a.kind)) { const who = a.kind === 'sib' ? g.siblings()[+a.id.slice(3)] : a.id; if (SP[who]) put(...a.at, a.id === 'oren' ? mk('use') : h('i', { cls: 'dot' }), word('who', SP[who].name)); }
      if (live) (d.breaks ?? []).forEach(([k, x, z], i) => { if (k === 'chest') put(x, z, mk(p.run?.claimed.includes(`br:${d.id}:${i}`) ? 'opened' : 'chest')); }); if (A) for (const s of w.stations) if (!s.done && !s.hidden && s.area === A.i) put(...s.def.at, mk('use')); if (d.boss) put(d.arena![0], d.arena![1], mk(!live || A?.cleared ? 'open' : 'boss'));
      if (d.id.includes('>') || !def.areas) continue; const B = d.floor.filter(f => !f.n).map(f => ('r' in f ? f.r : 'c' in f ? [f.c[0] - f.c[2], f.c[1] - f.c[2], f.c[0] + f.c[2], f.c[1] + f.c[2]] : [f.p[0], f.p[1], f.p[2], f.p[3]])), mid = [0, 1].map(i => (Math.min(...B.map(b => b[i])) + Math.max(...B.map(b => b[i + 2]))) / 2); put(mid[0], mid[1], word('place', d.name, live && A?.cleared && !d.safe ? h('small', null, 'Clear') : null));
    }
    /* chiefs she has met, and a tick where one has been beaten */ for (const q of g.chiefs(def)) put(q.x, q.z, mk(q.beaten ? 'open' : 'boss', 'small'));
    const st = R && this.state(R), line = live ? h('b', { cls: 'gold' }, p.objective) : h('span', null, T.ways[R!.key]), head = this.top(R?.name ?? g.def.name, st ? this.found(st) : '', [line], btn('Sea chart', () => { this.desk.sound('page'); this.world(back, R?.key); }, { cls: 'sm', id: 'b-world' }), this.zoomer(glass)); let held = '';
    if (R) {
      for (const q of landmarks(def)) if (p.flags[sightFlag(q.id)]) put(q.x, q.z, h('i', { cls: 'gem' }), word('sight', NAMES[q.id])); for (const q of nooks(def)) if (p.flags[nookFlag(q.id)]) put(q.x, q.z, h('i', { cls: 'gem leaf' }), word('sight', NOOKS[q.id][0]));
      /* a neighbourhood she hasn't found has no name yet, only a place on the map */ for (const d of R.districts) { const A = def.areas?.find(a => a.id === d.at[0]), found = !!p.flags[`hood_${d.id}`], e = h('button', { cls: `word hood ${found ? '' : 'off'}`, id: `hood-${d.id}`, 'aria-label': found ? d.name : 'Not found yet', on: () => { this.desk.sound('tick'); held = held === d.id ? '' : d.id; /* what is said about it goes in the heading, in place of what to do next */ head.querySelector('p')!.replaceChildren(held ? h('i', null, found ? d.hint : T.unseen) : line); for (const b of glass.hold.querySelectorAll('.hood')) b.classList.toggle('on', b.id === `hood-${held}`); glass.set(); } }, h('b', null, found ? d.name : '?')); put(d.at[1] + (A?.at?.[0] ?? 0), d.at[2] + (A?.at?.[1] ?? 0), e); }
    }
    if (live) { for (const q of w.gates) if (q.def.kind === 'way' && !q.open && seen(w.areas[q.def.area].id)) put((q.def.l[0] + q.def.l[2]) / 2, (q.def.l[1] + q.def.l[3]) / 2, mk('gate')); const goal = g.guide(); if (goal) put(goal.x, goal.z, mk(goal.k === 'talk' ? 'talk' : 'goal', 'pulse')).classList.add('goal'); const f = w.p.face, beak = h('i', { cls: 'beak' }); beak.style.rotate = `${Math.atan2((Math.cos(f) + Math.sin(f)) * ch.tilt, Math.cos(f) - Math.sin(f)) * 180 / Math.PI}deg`; put(w.p.x, w.p.z, beak, mk('hero')).classList.add('me'); }
    this.desk.page(back, head, glass.view);
    const all = Math.min(glass.view.clientWidth / ch.w, glass.view.clientHeight / ch.h), land = new Land(ch); let later = 0; glass.steps = [Math.max(0.3, all), Math.max(0.58, all * 1.7), Math.max(1, all * 3)];
    glass.onScale = still => { const k = glass.z / glass.steps[1], lay = () => { glass.view.classList.toggle('far', k < 0.8); glass.view.classList.toggle('near', k > 1.3 || glass.steps[0] >= 0.58); this.lay(glass, land); }; clearTimeout(later); if (still) lay(); else later = window.setTimeout(lay, 110); };
    if (live) { glass.focus = ch.at(w.p.x, w.p.z); glass.look(...glass.focus, glass.steps[1]); return; }
    /* somewhere she isn't: all of it that she knows */ const P = parts.filter(d => !d.id.includes('>') && seen(d.id)).flatMap(d => d.floor.filter(f => !f.n).flatMap(f => ('r' in f ? [[f.r[0], f.r[1]], [f.r[2], f.r[1]], [f.r[2], f.r[3]], [f.r[0], f.r[3]]] : 'c' in f ? [[f.c[0], f.c[1]]] : [[f.p[0], f.p[1]], [f.p[2], f.p[3]]]).map(q => ch.at(q[0], q[1])))), [x0, x1, y0, y1] = [0, 1].flatMap(i => [Math.min(...P.map(q => q[i])), Math.max(...P.map(q => q[i]))]); glass.look((x0 + x1) / 2, (y0 + y1) / 2, clamp(Math.min(glass.view.clientWidth / (x1 - x0 + 60), glass.view.clientHeight / (y1 - y0 + 90)), glass.steps[0], glass.steps[1]));
  }
  /** Finds every name a place of its own at this scale: a person's or a landmark's right beside it, and the larger ones close by, off the ground where they can be, off the marks and off one another. */
  private lay(glass: Glass, land: Land) {
    const z = glass.z, W = glass.w * z, H = glass.tall * z, X0 = -glass.x + 7, Y0 = -glass.y + 5, X1 = X0 + glass.view.clientWidth - 14, Y1 = Y0 + glass.view.clientHeight - 10, taken: Box[] = [], marks: Box[] = [], all = [...glass.hold.querySelectorAll<HTMLElement>('.spot')].map(e => ({ x: +e.dataset.x! * z, y: +e.dataset.y! * z, mark: !!e.querySelector('.mk,.gem,.dot'), goal: e.matches('.goal,.me'), word: e.querySelector<HTMLElement>('.word') }));
    for (const s of all) if (s.mark) marks.push({ x: s.x, y: s.y, w: s.goal ? 30 : 20, h: s.goal ? 32 : 20 }); const l = all.filter(s => s.word?.offsetWidth).map(s => { const e = s.word!, t = e.querySelector('b') ?? e; return { ...s, e, w: t.offsetWidth + 8, h: t.offsetHeight + 2, kind: e.classList.contains('hood') ? (e.classList.contains('off') ? 4 : 1) : e.classList.contains('place') ? 2 : 0 }; }).sort((a, b) => a.kind - b.kind || a.y - b.y);
    /* the further off she looks, the closer a name has to keep to what it names */ const near = clamp(0.5 / z, 0.6, 1.5); for (const s of l) {
      let best: Box | undefined, least = Infinity; /* what is in sight has its name in sight too */ const area = s.w * s.h, inside = s.x > X0 && s.x < X1 && s.y > Y0 && s.y < Y1, off = s.kind === 1 ? 150 : 80, go = (dx: number, dy: number, more = 0) => { const b = { x: s.x + dx, y: s.y + dy, w: s.w, h: s.h }; let c = Math.hypot(dx, dy * 1.3) * near + more; if (c >= least) return; if (s.kind) c += land.under(b, z) * off; for (const m of marks) c += over(b, m) / area * (s.kind ? 500 : 340); for (const t of taken) c += over(b, t) / area * 1500; if (b.x - b.w / 2 < 4 || b.x + b.w / 2 > W - 4 || b.y - b.h / 2 < 2 || b.y + b.h / 2 > H - 2) c += 130; if (inside && (b.x - b.w / 2 < X0 || b.x + b.w / 2 > X1 || b.y - b.h / 2 < Y0 || b.y + b.h / 2 > Y1)) c += s.kind ? 190 : 260; if (c < least) { least = c; best = b; } };
      if (!s.kind) { const d = (s.h + 16) / 2, r = (s.w + 16) / 2; go(0, d); go(0, -d, 4); go(r, 0, 2); go(-r, 0, 3); go(r * 0.7, d); go(-r * 0.7, d); go(r * 0.7, -d, 4); go(-r * 0.7, -d, 4); for (const k of [14, 28]) { go(0, d + k, k); go(0, -d - k, k); go(r + k, d, k); go(-r - k, d, k); go(r + k, -d, k); go(-r - k, -d, k); } } else if (s.kind === 4) go(0, 0); else { const far = s.kind === 1 ? 170 : 92; for (let dy = -far; dy <= far; dy += 8) for (let dx = -far * 1.3; dx <= far * 1.3; dx += 16) go(dx, dy); }
      /* looked at so closely that there is no good place left for a large name: then it waits for the next step back */ const lost = (s.kind === 1 || s.kind === 2) && least > 205; s.e.style.visibility = lost ? 'hidden' : ''; if (lost) continue; const b = best ?? s; s.e.style.setProperty('--dx', `${Math.round(b.x - s.x)}px`); s.e.style.setProperty('--dy', `${Math.round(b.y - s.y)}px`); taken.push(b as Box);
    }
  }

  // ---------------------------------------------------------------- the sea
  /** Every region on the painted chart. The dots give the order of the story, and the lines are the crossings that can be made today. */
  world(back: () => void, from?: string) {
    const { g } = this.desk, p = this.p, here = g.lane ? undefined : regionOf(g.def.id), goal = g.lane ? undefined : regionOf(g.bound() ?? ''), st = new Map(REGIONS.map(r => [r.key, this.state(r)])), [W, H] = CHART.size;
    const fog = (k: string) => { const q = FOG[k], s = st.get(k)!; return !q || s.been ? '' : `<ellipse cx="${q[0]}" cy="${q[1]}" rx="${q[2]}" ry="${q[3]}" fill="url(#mist${s.open ? 1 : 2})"/>`; }, lane = (k: string) => (st.get(k)!.open && LANES[k] ? `<path d="${LANES[k]}" class="crossing${k === 'archive' ? ' dive' : ''}"/>` : ''), trail = (q: { from: string; to: string; d: string }) => `<path d="${q.d}" class="trailback"/><path d="${q.d}" class="trail${st.get(q.to)!.been ? '' : ' ahead'}"/>`;
    const paper = h('div', { cls: 'sea', html: `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs>${METALS}${[1, 2].map(n => `<radialGradient id="mist${n}"><stop offset="0" stop-color="#10323a" stop-opacity="${n === 1 ? 0.6 : 0.88}"/><stop offset=".55" stop-color="#123740" stop-opacity="${n === 1 ? 0.48 : 0.8}"/><stop offset="1" stop-color="#143c44" stop-opacity="0"/></radialGradient>`).join('')}</defs>${REGIONS.map(r => fog(r.key)).join('')}${REGIONS.map(r => lane(r.key)).join('')}${CHART.routes.map(trail).join('')}${TITLE}</svg>` });
    paper.prepend(plate('map/sea-chart.webp')); const glass = new Glass(this.desk, paper, W, H), top = h('div'); glass.rim = 0; let sel = REGIONS.find(r => r.key === from) ?? here ?? REGIONS[0]; const lens = this.zoomer(glass), mid = (r: Region): [number, number] => [(r.pin[0] + r.label[0] + r.label[2] / 2) / 2, (r.pin[1] + r.label[1] + r.label[3] / 2) / 2];
    const show = () => { const r = sel, s = st.get(r.key)!; glass.focus = mid(r); for (const e of glass.hold.querySelectorAll<HTMLElement>('.plate')) e.classList.toggle('on', e.dataset.k === r.key); top.replaceChildren(this.top(r.name, '', [r === here ? h('b', { cls: 'mint' }, `${T.here} `) : null, s.been ? `${this.found(s)}. ${r === here ? '' : T.ways[r.key]}` : s.open ? `${T.unseen} ${T.ways[r.key]}` : T.shut[r.key]], s.been ? btn('Look closer', () => { this.desk.sound('page'); this.region(back, r.key); }, { cls: 'sm', go: true, id: 'b-closer' }) : null, lens)); };
    for (const r of REGIONS) {
      const s = st.get(r.key)!, pick = () => { this.desk.sound('tick'); sel = r; show(); glass.glide(...mid(r)); }, [lx, ly, lw, lh] = r.label, tone = s.been || s.open ? r.color : '#8fa3a4', half = lw / 2, edge = `M${-half} 0l17-17v-17h${lw - 34}v17l17 17-17 17v17h${34 - lw}v-17Z`;
      /* the neighbourhoods she has found, for a closer look */ for (const d of r.districts) if (p.flags[`hood_${d.id}`]) glass.put(...d.pin, h('div', { cls: 'berth', html: `<svg viewBox="-16 -20 32 40">${star(r.color, 1)}</svg><span>${d.name}</span>` }));
      glass.put(r.pin[0], r.pin[1], h('button', { cls: `pin ${s.been ? 'been' : s.open ? 'open' : 'shut'}`, 'data-k': r.key, id: `pin-${r.key}`, 'aria-label': `${r.name}${r === here ? '. You are here' : ''}${r === goal ? '. Go here next' : ''}`, on: pick, html: `<svg viewBox="-33 -33 66 66"><circle r="28" fill="#0c1a21" stroke="#071117" stroke-width="6"/><circle r="28" fill="none" stroke="url(#bwmetal)" stroke-width="3"/><circle r="22.5" fill="none" stroke="${tone}" stroke-width="2"/>${r === here ? '' : !s.been && !s.open ? '' : r.chapter === 'HOME' ? star(r.color, 1.02) : `<text y="9">${r.chapter}</text>`}</svg>` }, null));
      const pin = glass.hold.lastElementChild!; if (r === here) pin.append(h('img', { alt: '', src: this.desk.face(p.hero) })); else if (!s.been && !s.open) pin.append(ico('locked', 24)); if (r === goal) pin.append(mk('talk', 'pulse'));
      glass.put(lx + half, ly + lh / 2, h('button', { cls: `plate ${s.been ? '' : s.open ? 'open' : 'shut'}`, 'data-k': r.key, id: `plate-${r.key}`, 'aria-label': r.name, style: `--w:${lw + 12}`, on: pick, html: `<svg viewBox="${-half - 6} -40 ${lw + 12} 80"><path d="${edge}" class="bg"/><path d="${edge}" fill="none" stroke="url(#bwmetal)" stroke-width="3"/><path d="${edge}" transform="scale(.96 .82)" fill="none" stroke="#c1a067" stroke-width="1.6" opacity=".55"/>${star(tone, 0.62, 21 - half)}${star(tone, 0.62, half - 21)}<text y="12">${r.name}</text></svg>` }));
    }
    this.desk.page(back, top, glass.view); show();
    const fill = Math.max(glass.view.clientWidth / W, glass.view.clientHeight / H), whole = Math.min(glass.view.clientWidth / W, glass.view.clientHeight / H); glass.steps = [whole, fill, fill * 1.5, Math.max(fill * 2.2, 1)]; glass.onScale = () => { glass.view.classList.toggle('far', glass.z < fill * 0.9); glass.view.classList.toggle('near', glass.z > fill * 1.3); }; glass.look(...mid(sel), fill);
  }
}
/** The four-pointed star of the chart, in a region's colour. */
const star = (c: string, k: number, x = 0, y = 0) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-17 4-4 13 0 4 4 0 17-4 4-13 0-4-4Z" fill="${c}" stroke="#ffecb6" stroke-width="1.4"/><path d="M0-16V0H-12L-4-4ZM0 16V0H12L4 4Z" fill="#945e36"/></g>`;
const METALS = '<linearGradient id="bwmetal" x2="0%" y2="100%"><stop stop-color="#fff4bb"/><stop offset=".45" stop-color="#e9bc66"/><stop offset="1" stop-color="#9e5f24"/></linearGradient><linearGradient id="bwink" x2="0%" y2="100%"><stop stop-color="#17363c"/><stop offset="1" stop-color="#081821"/></linearGradient><linearGradient id="bwteal" x2="0%" y2="100%"><stop stop-color="#2f8a80"/><stop offset="1" stop-color="#0f4147"/></linearGradient>';
/** Its title, in open water, and the gilt corners round the whole of it. */
const TITLE = `${[[1, 1, 0, 0], [1, -1, 0, 941], [-1, 1, 1672, 0], [-1, -1, 1672, 941]].map(([a, b, x, y]) => `<g transform="translate(${x} ${y}) scale(${a} ${b})"><path d="M0 0H130Q41 7 0 130Z" fill="#081820"/><path d="M10 89L89 10M26 73V26H73M7 108Q73 28 108 7" stroke="#e3b867" stroke-width="2" fill="none"/>${star('#f6cb74', 0.81, 30, 30)}</g>`).join('')}<rect x="12" y="12" width="1648" height="917" rx="4" stroke="#e5b867" stroke-width="2" fill="none"/><g class="name" transform="translate(739 486)"><path d="M-211-39H-103M103-39H211M-135 56H-13M13 56H135" stroke="#fbd184" stroke-width="1.6"/>${star('#f3bd64', 0.41, -215, -39)}${star('#f3bd64', 0.41, 215, -39)}${star('#f3bd64', 0.64, 0, 56)}<text y="-33" class="small">WORLD MAP</text><text y="29">BELLWILD</text></g>`;
/** Where the mist lies over somewhere she hasn't been, on the painted chart: its middle, how wide and how tall. */
const FOG: Record<string, [number, number, number, number]> = { orchard: [250, 250, 470, 330], foundry: [900, 130, 470, 300], archive: [1330, 690, 520, 340], 'crown-tower': [1430, 210, 420, 400] };
/** The crossings, from the landing on Hearth Quay and back. */
const LANES: Record<string, string> = { orchard: 'M395 775 C560 815 712 800 712 690 C712 600 512 616 505 500 C501 430 512 390 520 345', foundry: 'M395 775 C700 850 965 760 977 560 C985 450 985 400 975 340', archive: 'M395 775 C640 880 900 830 1060 720 Q1130 672 1210 676', 'crown-tower': 'M395 775 C700 850 1000 640 1130 500 Q1200 430 1310 420' };

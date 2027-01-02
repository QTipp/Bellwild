// Two thumbs, keyboard and mouse, all turned into one Intent per simulation step.
// Every finger is owned by exactly one control until it lifts; leaving the game drops them all.
import { clamp } from '../core/util.ts';
import type { Cast, Intent } from '../sim/world.ts';
import { MX, view as eye } from '../core/view.ts';

export type Btn = 'attack' | 'tech' | 'fin' | 'dodge';
export interface AimSpec { aim: 'none' | 'dir' | 'point'; reach: number }
interface Held { id: number; kind: 'stick' | Btn; x0: number; y0: number; x: number; y: number; far: boolean; cancel: boolean; /** it has steered a shot, so letting go isn't a tap */ pulled?: boolean }
const R = 54, DRAG = 16;
/** Screen direction to ground direction, at the angle of the room in view. Length is preserved from the screen vector. */
export function toGround(sx: number, sy: number): [number, number] { const m = Math.hypot(sx, sy); if (m < 1e-4) return [0, 0]; const a = sx / MX, b = sy / eye.my, x = (a + b) / 2, z = (b - a) / 2, l = Math.hypot(x, z) || 1; return [x / l * m, z / l * m]; }

/** The game's own width and height, and where a touch lands in it. When a screen can't rotate, the game lies on its side. */
export const view = { turned: false, get w() { return this.turned ? innerHeight : innerWidth; }, get h() { return this.turned ? innerWidth : innerHeight; }, at(x: number, y: number): [number, number] { return this.turned ? [y, innerWidth - x] : [x, y]; } };

export class Input {
  held: Held[] = []; keys = new Set<string>(); enabled = false; left = false; toggle = false; /** the last thing she was steered with was a keyboard */ keyed = !matchMedia('(any-pointer: coarse)').matches; attackOn = false; /** she shoots, so pulling on the attack button says where */ steer = false; specs: Record<'tech' | 'fin', AimSpec> = { tech: { aim: 'none', reach: 4 }, fin: { aim: 'none', reach: 4 } }; private q: { dodge: boolean; tech: Cast | null; fin: Cast | null; interact: boolean } = { dodge: false, tech: null, fin: null, interact: false };
  root: HTMLElement; rects: () => Partial<Record<Btn, DOMRect>>; stickAt: { x: number; y: number } | null = null; onKey: ((k: string) => void) | null = null; mouseAim: { x: number; y: number } | null = null;
  constructor(root: HTMLElement, rects: () => Partial<Record<Btn, DOMRect>>) {
    this.root = root; this.rects = rects; const o = { passive: false } as const; root.addEventListener('pointerdown', e => this.down(e), o); root.addEventListener('pointermove', e => this.move(e), o); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) root.addEventListener(n, e => this.up(e, n !== 'pointerup'), o); root.addEventListener('contextmenu', e => e.preventDefault()); for (const n of ['touchstart', 'touchmove', 'gesturestart']) root.addEventListener(n, e => e.preventDefault(), o);
    addEventListener('keydown', e => { if (e.repeat || (e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return; const k = e.key.toLowerCase(); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) && this.enabled) e.preventDefault(); this.onKey?.(k); this.keyed = true; if (!this.enabled) return; this.keys.add(k); if (k === ' ') this.q.dodge = true; if (k === 'k') this.q.tech = { aim: null }; if (k === 'l') this.q.fin = { aim: null }; if (k === 'e' || k === 'enter') this.q.interact = true; }); addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { /* a key let go in another window is never heard of; a finger always is, so a thumb keeps what it holds */ if (this.keyed) this.clear(); else this.keys.clear(); });
  }
  /** Drops every held finger, key and queued action. Called on pause, blur, room change and rotate. */
  clear() { this.held = []; this.keys.clear(); this.q = { dodge: false, tech: null, fin: null, interact: false }; this.stickAt = null; this.attackOn = false; }
  private hit(x: number, y: number): Btn | null { let best: Btn | null = null, bd = 14; for (const [k, r] of Object.entries(this.rects()) as [Btn, DOMRect][]) { if (!r || !r.width) continue; const [cx, cy] = view.at(r.left + r.width / 2, r.top + r.height / 2), d = Math.hypot(x - cx, y - cy) - r.width / 2; if (d < bd) { bd = d; best = k; } } return best; }
  private down(e: PointerEvent) {
    if (e.pointerType !== 'mouse') this.keyed = false; if (!this.enabled || (e.pointerType === 'mouse' && e.button !== 0)) return; e.preventDefault(); if (this.held.some(h => h.id === e.pointerId)) return; const W = view.w, [x, y] = view.at(e.clientX, e.clientY), b = this.hit(x, y); try { this.root.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
    if (b && !this.held.some(h => h.kind === b)) { const h: Held = { id: e.pointerId, kind: b, x0: x, y0: y, x, y, far: false, cancel: false }; this.held.push(h); if (b === 'dodge') this.q.dodge = true; if (b === 'attack' && this.toggle) this.attackOn = !this.attackOn; if ((b === 'tech' || b === 'fin') && this.specs[b].aim === 'none') this.q[b] = { aim: null }; return; }
    const side = this.left ? x > W * 0.5 : x < W * 0.5; if (side && !this.held.some(h => h.kind === 'stick')) { this.held.push({ id: e.pointerId, kind: 'stick', x0: x, y0: y, x, y, far: false, cancel: false }); this.stickAt = { x, y }; }
  }
  private move(e: PointerEvent) {
    const h = this.held.find(q => q.id === e.pointerId); if (!h) return; e.preventDefault(); [h.x, h.y] = view.at(e.clientX, e.clientY); const d = Math.hypot(h.x - h.x0, h.y - h.y0), /* its middle comes along behind a thumb that goes far, so turning round never means going all the way back */ follow = () => { if (d > R * 1.35) { const k = (d - R * 1.35) / d; h.x0 += (h.x - h.x0) * k; h.y0 += (h.y - h.y0) * k; } };
    if (h.kind === 'stick') { follow(); this.stickAt = { x: h.x0, y: h.y0 }; return; }
    if (h.kind === 'attack') { if (!this.steer) return; if (d > DRAG + 8) { h.far = true; if (!h.pulled) { h.pulled = true; if (this.toggle) this.attackOn = !this.attackOn; } } else if (d < DRAG - 2) h.far = false; follow(); return; } if (h.kind === 'tech' || h.kind === 'fin') { if (d > DRAG + 8) { h.far = true; h.cancel = false; } else if (h.far && d < DRAG) h.cancel = true; }
  }
  private up(e: PointerEvent, lost: boolean) { const i = this.held.findIndex(q => q.id === e.pointerId); if (i < 0) return; const h = this.held[i]; this.held.splice(i, 1); if (h.kind === 'stick') this.stickAt = null; if (lost) return; if ((h.kind === 'tech' || h.kind === 'fin') && this.specs[h.kind].aim !== 'none' && !h.cancel) this.q[h.kind] = { aim: h.far ? this.aimOf(h) : null }; }
  private aimOf(h: Held) { const s = this.specs[h.kind as 'tech' | 'fin'], dx = h.x - h.x0, dy = h.y - h.y0, d = Math.hypot(dx, dy), m = clamp((d - DRAG) / 74, 0.12, 1) * s.reach, [x, z] = toGround(dx / d, dy / d); return { x: x * m, z: z * m }; }
  /** Which way the attack button is being pulled, along the ground, or nothing while the thumb rests in the middle of it. */
  pulling(): { x: number; z: number } | null { const h = this.steer && this.held.find(q => q.kind === 'attack' && q.far); if (!h) return null; const dx = h.x - h.x0, dy = h.y - h.y0, d = Math.hypot(dx, dy) || 1, [x, z] = toGround(dx / d, dy / d); return { x, z }; }
  /** The skill being aimed right now, for the on-screen reticle. */
  aiming(): { skill: 'tech' | 'fin'; aim: { x: number; z: number } | null; cancel: boolean } | null { const h = this.held.find(q => (q.kind === 'tech' || q.kind === 'fin') && this.specs[q.kind].aim !== 'none'); return h ? { skill: h.kind as 'tech', aim: h.far && !h.cancel ? this.aimOf(h) : null, cancel: h.cancel } : null; }
  stick(): { x: number; y: number; ox: number; oy: number } | null { const h = this.held.find(q => q.kind === 'stick'); if (!h) return null; const dx = h.x - h.x0, dy = h.y - h.y0, d = Math.hypot(dx, dy), k = d > R ? R / d : 1; return { x: dx * k / R, y: dy * k / R, ox: h.x0, oy: h.y0 }; }
  pressed(b: Btn) { return this.held.some(h => h.kind === b) || (b === 'attack' && (this.keys.has('j') || this.attackOn)); }
  takeInteract() { const v = this.q.interact; this.q.interact = false; return v; }
  /** Reads and consumes one step of input. */
  intent(): Intent {
    let sx = 0, sy = 0; const s = this.stick(); if (s) { const m = Math.hypot(s.x, s.y); if (m > 0.14) { const k = clamp((m - 0.14) / 0.62) / m; sx = s.x * k; sy = s.y * k; } } const K = (a: string, b: string) => (this.keys.has(a) || this.keys.has(b) ? 1 : 0), kx = K('d', 'arrowright') - K('a', 'arrowleft'), ky = K('s', 'arrowdown') - K('w', 'arrowup'); if (kx || ky) { const l = Math.hypot(kx, ky); sx = kx / l; sy = ky / l; }
    const [mx, mz] = toGround(sx, sy), a = this.aiming(), i: Intent = { mx, mz, attack: this.pressed('attack'), dodge: this.q.dodge, tech: this.q.tech, fin: this.q.fin, aim: a?.aim ?? null, to: this.pulling() }; this.q.dodge = false; this.q.tech = null; this.q.fin = null; return i;
  }
}

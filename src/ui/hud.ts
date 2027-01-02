// What stays on screen while she plays: her health, what she has on her, the round chart with its gold arrow, the fight buttons and the news.
import { h, btn } from './dom.ts';
import { ico, setIco, token } from './icons.ts';
import { mark, type Chart } from './chart.ts';
import * as R from '../sim/rules.ts';
import { HERO, TUNING } from '../sim/rules.ts';
import type { Game, Guide, Near } from '../sim/game.ts';
import type { Btn, Input } from '../input/input.ts';
import type { Lesson } from '../sim/lane.ts';
import { clamp } from '../core/util.ts';

const SIZE = 224, MID = SIZE / 2, GLASS = 93, RIM = 98; // the round chart, in its own pixels: two to a point
/** The point beside her shield on the chart. */
const beak = (g: CanvasRenderingContext2D, x: number, y: number, a: number) => { g.save(); g.translate(x, y); g.rotate(a); for (const [d, c] of [[2, '#140b12'], [0, '#8ff0d8']] as [number, string][]) { g.fillStyle = c; g.beginPath(); g.moveTo(27 + d, 0); g.lineTo(18 - d, -7 - d); g.lineTo(18 - d, 7 + d); g.closePath(); g.fill(); } g.restore(); };
const BUTTONS: Btn[] = ['attack', 'tech', 'fin', 'dodge'], KEYS: Record<Btn, string> = { attack: 'J', dodge: 'Space', tech: 'K', fin: 'L' };
/** The picture that goes with each thing she might walk up to. */
const DOES = (id: string) => (id === 'ferry' || id === 'quay' || /^(quay|ferry)/.test(id) ? 'home' : id.startsWith('bell:') || id === 'qbell' ? 'title' : id.startsWith('find:') ? 'satchel' : id === 'oren' ? 'forge' : /chest/.test(id) ? 'keepsakes' : id === 'loft' ? 'memories' : 'talk');
export class Hud {
  root: HTMLElement; el: Record<string, HTMLElement> = {}; private key = ''; private g: CanvasRenderingContext2D; private seen = { crowns: -1, brass: -1 }; private aim = { x: 0, z: 0, label: '' }; private next = 0; /** the lesson card: what it shows, and until when it says that the last one is done */ private card = { key: '', id: '', until: 0 };
  constructor(o: { menu(k: 'pause' | 'map' | 'satchel' | 'talents'): void; interact(): void }) {
    const E = (id: string, cls = '', ...kids: (Node | null)[]) => h('div', { id, cls }, kids), skill = (id: Btn) => h('div', { id: `c-${id}`, cls: `cbtn ${id === 'attack' ? 'big' : ''}` }, h('i', { cls: 'ring' }), ico('dodge', 40), h('span')), cv = h('canvas', { width: SIZE, height: SIZE, 'aria-hidden': 'true' }); this.g = cv.getContext('2d')!;
    this.root = h('div', { id: 'hud' }, h('div', { id: 'ctl' }, h('div', { id: 'ghost' }, h('b')), h('div', { id: 'stick', style: 'display:none' }, h('b')), BUTTONS.map(skill)),
      h('div', { id: 'stat' }, h('button', { id: 'lvl', 'aria-label': 'Satchel and talents', on: () => o.menu('satchel') }, h('span', { cls: 'pic' }), h('b', { id: 'lvn' })), h('div', { cls: 'bars' }, h('div', { cls: 'gauge' }, h('div', { cls: 'bar' }, h('b', { id: 'hp' }), h('u', { id: 'sh' })), h('span', { id: 'hpn' })), h('div', { id: 'xpb', cls: 'bar' }, h('b', { id: 'xp' })), h('div', { cls: 'pips', id: 'pips' }, [0, 1, 2, 3, 4].map(() => h('i'))))),
      h('div', { id: 'purse' }, h('span', { id: 'crowns' }, ico('crowns', 24), h('b')), h('span', { id: 'brass' }, ico('brass', 24), h('b'))), E('finds'), h('button', { id: 'mini', 'aria-label': 'Map', on: () => o.menu('map') }, cv), h('button', { id: 'menuBtn', cls: 'round', 'aria-label': 'Pause', on: () => o.menu('pause') }, ico('pause', 22)), E('obj'),
      h('div', { id: 'boss' }, h('span', { id: 'bossn' }), h('div', { cls: 'pole' }, h('div', { cls: 'bar' }, h('b', { id: 'bosshp' })))), btn('', () => o.interact(), { go: true, id: 'act' }), h('div', { id: 'lesson', role: 'status' }, h('div', { cls: 'slate' })), E('toast'), E('room'), E('market'));
    for (const e of [this.root, ...this.root.querySelectorAll<HTMLElement>('[id]')]) this.el[e.id] = e;
  }
  /** Gives the buttons this hero's moves. */
  hero(id: keyof typeof HERO, portrait: string) { const H = HERO[id]; for (const [k, s] of [['attack', H.basic], ['tech', H.tech], ['fin', H.fin], ['dodge', { icon: 'dodge', name: 'Dodge' }]] as [string, { icon: string; name: string }][]) { const e = this.el[`c-${k}`]; setIco(e.children[1] as HTMLElement, s.icon); (e.children[2] as HTMLElement).textContent = s.name; } this.root.style.setProperty('--portrait', `url("${portrait}")`); this.key = ''; }
  refresh() { this.key = ''; }

  // ---------------------------------------------------------------- once a frame
  update(game: Game, near: Near | null, input: Input, open: boolean) {
    const w = game.world, p = w.p, s = w.stats, P = game.p, e = this.el, boss = w.foes.find(f => f.rank === 'boss' && (!f.dead || f.deadT < 1) && f.st !== 'enter' && f.st !== 'spawn') ?? w.duel ?? w.foes.find(f => f.rank === 'chief' && f.dead && f.deadT < 1), free = R.pointsFree(P), crowns = P.crowns - w.coming('crown'), brass = P.brass - w.coming('brass'), need = R.xpToNext(P.level);
    const key = [p.hp, s.maxHp, p.pips, P.level, P.xp, free, crowns, brass, P.objective, boss ? `${Math.ceil(boss.hp)}/${boss.data.phase ?? 1}` : '', near?.id, near?.label, p.shield?.hp ?? 0, open, w.finCost()].join('|');
    if (key !== this.key) {
      this.key = key; const grow = (id: string, v: number) => (e[id].style.transform = `scaleX(${clamp(v).toFixed(4)})`), purse = (id: 'crowns' | 'brass', v: number) => { const q = e[id]; if (this.seen[id] >= 0 && v > this.seen[id]) { q.classList.remove('bump'); void q.offsetWidth; q.classList.add('bump'); } this.seen[id] = v; (q.lastElementChild as HTMLElement).textContent = String(v); q.setAttribute('aria-label', `${v} ${id === 'brass' ? 'bell brass' : 'crowns'}`); };
      e.lvn.textContent = String(P.level); const pt = e.lvl.querySelector('.pt'); if (free && !pt) e.lvl.append(h('i', { cls: 'pt' })); else if (!free) pt?.remove(); e.stat.classList.toggle('wounded', p.hp < s.maxHp * 0.3); grow('hp', p.hp / s.maxHp); grow('sh', p.shield ? p.shield.hp / s.maxHp : 0); e.hpn.textContent = `${Math.ceil(p.hp)} / ${s.maxHp}`; grow('xp', P.level >= TUNING.growth.cap ? 1 : P.xp / need); e.stat.setAttribute('aria-label', `Level ${P.level}. ${Math.round(p.hp)} of ${s.maxHp} health`);
      [...e.pips.children].forEach((c, i) => (c.className = i < p.pips ? (p.pips >= w.finCost() && i < w.finCost() ? 'on go' : 'on') : '')); purse('crowns', crowns); purse('brass', brass); e.brass.style.display = P.brass || P.quests.loaf === 'done' ? '' : 'none'; e.obj.textContent = boss ? '' : P.objective;
      e.boss.style.display = boss ? 'block' : 'none'; if (boss) { const ph = boss.data.phase ?? 1, chief = boss.rank === 'chief', /* one notch for a chief that changes halfway, none for the rest */ [m1, m2] = chief ? (boss.def.role === 'main' ? [0.5, 0.5] : [-1, -1]) : (boss.def.marks as number[] | undefined) ?? [2 / 3, 1 / 3]; e.bossn.textContent = boss.def.name; grow('bosshp', boss.hp / boss.maxHp); e.boss.style.setProperty('--m1', `${m1 * 100}%`); e.boss.style.setProperty('--m2', `${m2 * 100}%`); e.boss.dataset.phase = String(ph); e.boss.setAttribute('aria-label', chief ? boss.def.name : `${boss.def.name}, part ${ph} of 3`); }
      const a = !open && near; e.act.style.display = a ? 'inline-flex' : 'none'; if (a) e.act.replaceChildren(ico(DOES(a.id), 34), a.label);
    }
    this.lesson(open ? null : game.lane?.now ?? null, game, input); const st = input.stick(); e.stick.style.display = st ? 'block' : 'none'; if (st) { e.stick.style.left = `${st.ox}px`; e.stick.style.top = `${st.oy}px`; (e.stick.firstElementChild as HTMLElement).style.transform = `translate(${st.x * 42}px,${st.y * 42}px)`; }
    const H = HERO[P.hero], aim = input.aiming(), ready = p.pips >= w.finCost(), wait = (id: Btn, v: number) => { const b = e[`c-${id}`], q = Math.round(clamp(v) * 60) / 60; if (b.dataset.q === String(q)) return; b.dataset.q = String(q); b.style.setProperty('--cd', String(q)); b.classList.toggle('wait', q > 0); };
    wait('tech', P.hero === 'ren' && p.charges > 0 ? 0 : p.cdTech / (H.tech.cooldown ?? 5)); wait('dodge', p.cdDodge / TUNING.dodge.cooldown); wait('fin', ready ? 0 : 1 - p.pips / w.finCost()); for (const k of BUTTONS) { const c = e[`c-${k}`].classList; c.toggle('down', input.pressed(k)); if (k === 'fin') c.toggle('rdy', ready); if (k === 'tech' || k === 'fin') c.toggle('x', !!aim && aim.skill === k && aim.cancel); }
  }

  // ---------------------------------------------------------------- lessons on the lane
  /** A card that says what to try next, a ring round the button it means, and a thumb on the glass until she has walked. What was just done is ticked off before the next one comes up. */
  private lesson(L: Lesson | null, game: Game, input: Input) {
    const e = this.el, c = this.card, now = performance.now(), held = now < c.until, plate = e.lesson.firstElementChild as HTMLElement, btn = L && !held ? L.btn : null; e.lesson.classList.toggle('on', !!L); e.ghost.classList.toggle('on', L?.id === 'walk' && !input.keyed && !input.stick()); e.ghost.classList.toggle('right', input.left); e.pips.classList.toggle('teach', L?.id === 'fin' && !L.did);
    for (const k of BUTTONS) e[`c-${k}`].classList.toggle('teach', btn === k); if (!L) { c.key = c.id = ''; return; } if (held) return;
    if (c.id && c.id !== L.id) { c.until = now + 850; c.id = ''; plate.classList.add('won'); plate.querySelector('.m')?.replaceChildren(ico('check', 30)); return; }
    const key = `${L.id}|${L.text}|${L.have}|${input.keyed}|${input.left}|${input.toggle}`; if (key === c.key) return; const fresh = c.id !== L.id; c.key = key; c.id = L.id; const H = HERO[game.p.hero], icon = L.btn === 'attack' && (L.id === 'attack' || L.id === 'fight') ? H.basic.icon : L.id === 'dodge' ? 'dodge' : L.id === 'tech' ? H.tech.icon : L.id === 'fin' ? H.fin.icon : L.id === 'town' ? 'map' : '';
    const say = (input.keyed && L.keys ? L.keys : L.text).replace('{side}', input.left ? 'right' : 'left').replace(/^Hold (\w+)/, input.toggle ? 'Tap $1 once' : '$&'), key2 = L.btn && input.keyed ? h('kbd', null, KEYS[L.btn]) : null; plate.className = `slate${fresh ? ' new' : ''}${L.did ? ' did' : ''}`; if (fresh) { plate.style.animation = 'none'; void plate.offsetWidth; plate.style.animation = ''; }
    plate.replaceChildren(h('span', { cls: 'm' }, icon ? ico(icon, 38) : h('b')), h('div', { cls: 'grow' }, h('h3', null, L.title, key2, L.need > 1 ? h('span', { cls: 'tally', 'aria-label': `${L.have} of ${L.need}` }, Array.from({ length: L.need }, (_, i) => h('i', { cls: i < L.have ? 'on' : '' }))) : null), h('p', null, say), L.note ? h('p', { cls: 'mute' }, L.note) : null));
  }

  // ---------------------------------------------------------------- the round chart
  /** She is always in the middle. What to do next is a gold arrow on the rim until it is close enough to show, and then a pip that sits on the spot itself. */
  chart(ch: Chart, game: Game, guide: Guide | null, t: number, dt: number) {
    if (t < this.next) return; this.next = t + 1 / 30; const g = this.g, w = game.world, p = w.p, [hx, hy] = ch.at(p.x, p.z), on = (x: number, z: number): [number, number, number] => { const [X, Y] = ch.at(x, z), dx = X - hx, dy = Y - hy; return [MID + dx, MID + dy, Math.hypot(dx, dy)]; }, put = (n: Parameters<typeof mark>[1], x: number, z: number, k = 1) => { const [X, Y, d] = on(x, z); if (d < GLASS + 14) mark(g, n, X, Y, k); };
    g.clearRect(0, 0, SIZE, SIZE); g.save(); g.beginPath(); g.arc(MID, MID, GLASS, 0, 7); g.clip(); const sea = g.createRadialGradient(MID, MID - 20, 8, MID, MID, GLASS); sea.addColorStop(0, '#1f4f58'); sea.addColorStop(0.75, '#123740'); sea.addColorStop(1, '#0a2028'); g.fillStyle = sea; g.fillRect(0, 0, SIZE, SIZE); g.strokeStyle = '#3b7d8455'; g.lineWidth = 2;
    for (let j = 0; j < 11; j++) for (let i = 0; i < 7; i++) { const x = ((i * 38 + (j % 2) * 19 - hx) % 266 + 266) % 266 - 20, y = ((j * 22 - hy + Math.sin(t * 1.4 + i + j) * 1.5) % 242 + 242) % 242 - 10; g.beginPath(); g.arc(x, y, 6, 0.5, 2.6); g.stroke(); }
    g.imageSmoothingEnabled = false; g.drawImage(ch.cv, Math.round(MID - hx), Math.round(MID - hy)); const seen = (a: string) => !w.def.areas || !!game.p.flags[`seen_${a}`];
    for (const d of game.parts) { if (!d.id.split('>').some(seen)) continue; for (const e of d.exits) if (e.to === 'quay' || e.to === 'ferry') put('boat', ...e.at, 0.9); for (const a of d.acts ?? []) if (a.kind === 'bell') put('bell', ...a.at, 0.9); else if (a.id === 'oren') put('use', ...a.at, 0.85); if (d.boss && !w.areas.find(a => a.id === d.id)?.cleared) put('boss', d.arena![0], d.arena![1], 0.75); }
    for (const q of game.chiefs(w.def)) if (!q.beaten) put('boss', q.x, q.z, 0.6);
    for (const q of game.spots) put(q.note ? 'talk' : 'use', q.x, q.z, 0.6);
    for (const q of w.gates) if (q.def.kind === 'way' && !q.open) put('gate', (q.def.l[0] + q.def.l[2]) / 2, (q.def.l[1] + q.def.l[3]) / 2, 0.8); for (const s of w.stations) if (!s.done && !s.hidden) put('use', ...s.def.at, 0.8); for (const q of w.drops) if (q.k === 'find' && q.stay) put('find', q.x, q.z, 0.9);
    for (const f of w.foes) { if (f.dead || f.hidden) continue; if (f.def.breaks) { if (f.k === 'chest') put('chest', f.x, f.z, 0.8); } else if (f.awake || (f.rank !== 'object' && !f.def.asleep && Math.hypot(f.x - p.x, f.z - p.z) < 14)) put(f.lead || f.rank === 'elite' || f.rank === 'boss' ? 'lead' : 'foe', f.x, f.z); }
    if (guide) { const k = this.aim.label === guide.label ? 1 - Math.exp(-dt * 30) : 1; this.aim.label = guide.label; this.aim.x += (guide.x - this.aim.x) * k; this.aim.z += (guide.z - this.aim.z) * k; } const goal = guide && on(this.aim.x, this.aim.z), close = goal && goal[2] < GLASS - 12;
    /* her shield stands upright, and a small point outside it turns the way she faces */ const c = Math.cos(p.face), s = Math.sin(p.face); beak(g, MID, MID, Math.atan2((c + s) * ch.tilt, c - s)); mark(g, 'hero', MID, MID);
    /* what she is after lies over everything else, in a light of its own: somebody to talk to has the gold mark that says so */ if (close) { const [x, y] = goal, beat = 0.5 + 0.5 * Math.sin(t * 6), talk = guide!.k === 'talk', lamp = g.createRadialGradient(x, y, 3, x, y, 34); lamp.addColorStop(0, '#fff3c4'); lamp.addColorStop(0.3, '#ffc64ee0'); lamp.addColorStop(0.62, '#ff9d1f66'); lamp.addColorStop(1, '#ff9d1f00'); g.globalAlpha = 0.72 + 0.28 * beat; g.fillStyle = lamp; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); for (const k of [0, 0.5]) { const u = (t * 0.8 + k) % 1; g.globalAlpha = 1 - u; g.strokeStyle = '#fff0b4'; g.lineWidth = 4 - 2 * u; g.beginPath(); g.arc(x, y, 11 + u * 27, 0, 7); g.stroke(); } g.globalAlpha = 1; mark(g, talk ? 'talk' : 'goal', x, y - (talk ? 3 : 0), (talk ? 1.02 : 1.05) + 0.12 * beat); } g.restore(); g.save(); g.beginPath(); g.arc(MID, MID, GLASS - 1, 0, 7); g.strokeStyle = '#04080b99'; g.lineWidth = 6; g.stroke(); g.restore();
    if (goal && !close) { const a = Math.atan2(goal[1] - MID, goal[0] - MID), r = RIM + 1.5 * Math.sin(t * 4.4); g.save(); g.shadowColor = '#ffcf62'; g.shadowBlur = 9; mark(g, 'arrow', MID + Math.cos(a) * r, MID + Math.sin(a) * r, 0.86, a + Math.PI / 2); g.restore(); }
  }

  // ---------------------------------------------------------------- news
  /** Something picked up, for a moment, at the side. */
  got(icon: string, text: string, cls = '') { const box = this.el.finds; while (box.children.length > 3) box.firstChild?.remove(); const e = h('div', { cls: 'got' }, /^v-/.test(icon) ? token(icon, 48) : ico(icon, 34), h('span', { cls }, text)); box.append(e); setTimeout(() => e.remove(), cls === 'verse' ? 6000 : 3400); }
  /** Something worth stopping for: a level, or a keepsake. */
  news(title: string, icon: string | null, ...lines: string[]) { document.getElementById('news')?.remove(); const e = h('div', { id: 'news' }, h('span', { cls: 'cloth' }, title), icon ? h('span', { cls: 'slot big' }, ico(icon, 56)) : null, lines.filter(Boolean).map(l => h('p', null, l))); this.root.append(e); /* whatever else there is to say goes underneath it */ this.root.style.setProperty('--news', `${e.offsetTop + e.offsetHeight + 5}px`); setTimeout(() => e.remove(), 4200); }
}

// What joins the boss music as a fight goes on. The recording itself is never altered: these play along with it, counted on its own beat.
/** The hunt recording: 132 beats a minute in A minor, over an A that never moves. Its loop ends five sixteenths into a bar, where the next bar begins. */
export const HUNT = { bpm: 132, first: -0.18, steps: 475, length: 54, /** where a low-passed ear hears its first drum */ drum: 0.7343, /** the last phase plays a semitone up, and that much faster */ up: 2 ** (1 / 12) };
export const S16 = 60 / HUNT.bpm / 4;

/** Keeps the place in the recording, through every repeat and change of speed, and says when each sixteenth falls. */
export class Beat {
  k: number; rate = 1; private t: number; private s = 0; private first: number; private length: number;
  constructor(at: number, length = HUNT.length, off = 0) { this.t = at; this.length = length; this.first = HUNT.first + off; this.k = this.after(0); }
  /** Seconds into the song for a sixteenth, counted straight on through the repeats. */
  song(k: number) { return Math.floor(k / HUNT.steps) * this.length + this.first + (k % HUNT.steps) * S16; }
  /** The first sixteenth at or after a moment in the song. */
  after(song: number) { const t = song - this.first, pass = Math.floor(t / this.length + 1e-9), i = Math.ceil((t - pass * this.length) / S16 - 1e-6); return pass * HUNT.steps + Math.min(HUNT.steps, i); }
  /** When that is, on the clock. */
  when(k: number) { return this.t + (this.song(k) - this.s) / this.rate; }
  /** From this moment on, at another speed. */
  turn(at: number, rate: number) { this.s += (at - this.t) * this.rate; this.t = at; this.rate = rate; }
  /** The bar, the sixteenth within it, and whether the bar is one that leads into the next eight. */
  place(k: number) { const i = k % HUNT.steps, bar = Math.floor(i / 16); return { bar, s: i % 16, lead: bar % 8 === 7 || bar === Math.floor(HUNT.steps / 16) }; }
}

/** Two bars of sixteenths to a pattern, or one that repeats: `x` a stroke, `X` a hard one. */
type Beats = string; export type Voice = 'war' | 'tom' | 'rim' | 'low' | 'run' | 'hoof' | 'horn' | 'anvil' | 'steam' | 'tick' | 'glass' | 'toll' | 'peal';
export interface Part { on: Partial<Record<Voice, Beats>>; /** notes for the strings, one to a stroke */ run?: number[]; /** how many bars between calls on the horn */ call?: number }
const A = 57;                                                                // the A below middle C; everything here sits in A minor
/** Six bells rung in plain hunt: each row every bell moves one place, until they come round again. */
export function plainHunt(n = 6): number[][] { let r = [...Array(n).keys()]; const out = [r]; for (let i = 0; i < n * 2; i++) { r = r.slice(); for (let j = i % 2; j + 1 < n; j += 2) [r[j], r[j + 1]] = [r[j + 1], r[j]]; out.push(r); } return out; }
export const PEAL = plainHunt().slice(0, 12).map(r => r.map(b => [81, 79, 76, 74, 72, 69][b]));
/** Broken chords for the library, high and thin. */
export const GLASS = [81, 76, 72, 76, 83, 76, 74, 76, 81, 77, 72, 77, 79, 76, 72, 76];
/** Each boss has a sound of its own, there from the first blow. The second phase brings in the drums and the third everything, a semitone higher. */
export const LAYERS: Record<string, [Part, Part, Part]> = {
  /** Hooves, and a hunting horn. */
  hart: [
    { on: { hoof: 'x.....x.x.......x.....x.x..x....' }, call: 8 },
    { on: { hoof: 'x..xx..xx..xx..x', war: 'X.......x..x....X.......x.x.x...', tom: '....x.......x...', low: 'x...x...x...x...' }, call: 4 },
    { on: { hoof: 'x.xxx.xxx.xxx.xx', war: 'X..x..x.X..x..x.', tom: '....x..x....x.xx', rim: 'x.x.x.x.x.x.x.x.', low: 'x.x.x.x.x.x.x.x.', run: 'x.xxx.xxx.xxx.xx' }, run: [A, A, A, A + 3, A, A, A + 7, A, A, A + 5, A + 3, A + 2], call: 2 }],
  /** Anvils, and steam. */
  foreman: [
    { on: { anvil: '....x.......x...' } },
    { on: { anvil: '....X..x....X.x.', war: 'X...x...X...x...', steam: '..............x.', low: 'x.x.x.x.x.x.x.x.' } },
    { on: { anvil: 'x..xX..xx..xX.x.', war: 'X.x.X.x.X.x.X.xx', tom: '......x.......xx', steam: '..x...x...x...x.', low: 'x.xxx.xxx.xxx.xx', run: 'xx.xx.xxxx.xx.xx' }, run: [A - 12, A, A - 12, A, A - 9, A - 12, A, A - 12, A, A - 7, A - 5, A - 9] }],
  /** A clock, and glass. */
  index: [
    { on: { tick: 'x...x...x...x...' } },
    { on: { tick: 'x.x.x.x.x.x.x.x.', glass: 'x.x.x.x.x.x.x.x.', war: 'X.......x.....x.', low: 'x.......x.......' } },
    { on: { tick: 'xxxxxxxxxxxxxxxx', glass: 'xxxxxxxxxxxxxxxx', war: 'X.....x.X..x..x.', tom: '....x.......x..x', low: 'x..x..x.x..x..x.', run: 'x...x...x...x.x.' }, run: [A, A + 3, A + 7, A + 5, A + 2] }],
  /** One bell tolling, and then six of them ringing the changes. */
  bell: [
    { on: { toll: 'x...............................' } },
    { on: { toll: 'x...............', war: 'X.......X.....xx', tom: '......x.....x...', low: 'x.x.x.x.x.x.x.x.' } },
    { on: { toll: 'x.......x.......', peal: 'x.x.x.x.x.x.....', war: 'X..x..x.X..x.xxx', tom: '....x..x....x...', rim: 'x.x.x.x.x.x.x.x.', low: 'x.xxx.xxx.xxx.xx' } }],
};
/** How many strokes of a one-bar pattern come before this sixteenth. */
export const before = (b: Beats | undefined, s: number) => [...(b ?? '').slice(0, s)].filter(c => c !== '.').length;
/** How many strokes a part has in two bars: more is fuller. */
export const weight = (p: Part) => Object.values(p.on).reduce((n, b) => n + [...b].filter(c => c !== '.').length * (32 / b.length), 0);
export const strikes = (b: Beats | undefined, bar: number, s: number): 0 | 1 | 2 => { if (!b) return 0; const c = b[(bar * 16 + s) % b.length]; return c === 'X' ? 2 : c === 'x' ? 1 : 0; };

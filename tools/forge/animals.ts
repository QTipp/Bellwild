// The bakery cat and the ducks: not in the supplied packs, so they are lifted from the brief's paintings (art/cutouts).
import type { Cel } from './png.ts';
import { breathe, fig, render, type Shot } from './puppet.ts';
export function animals(): Cel[] {
  const cels: Cel[] = [], put = (name: string, s: Shot) => cels.push({ name, img: s.img, px: s.px, py: s.py }), cat = render(fig('cat', -1), {}, 0.6, 1); [0, 0, 1, 1].forEach((q, i) => put(`cat/SE/${i}`, breathe(cat, 16, q))); for (const n of ['duck', 'duckling']) put(`${n}/SE/0`, render(fig(n, -1), {}, 0.62, 1));
  return cels;
}

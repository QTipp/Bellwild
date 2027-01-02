// Writes docs/QUESTS.md: every optional quest, where it starts, what to do and how each riddle is solved, straight from the data the game plays. `node tools/questbook.ts`
import { writeFileSync } from 'node:fs';
import { CHAPTERS } from '../src/sim/chapters.ts';
import { DISTRICTS, REGIONS } from '../src/sim/places.ts';
import { PUZZLES, QUESTS, solution, type Quest, type Step } from '../src/sim/quests.ts';
import { ENEMIES } from '../src/sim/world.ts';
import { ROOMS } from '../src/sim/rooms.ts';
import S from '../src/data/story.json' with { type: 'json' };

const who = (w?: string) => (w ? (S.speakers as Record<string, { name: string }>)[w]?.name ?? ({ ada: 'Ada', kit: 'Kit', sera: 'Sera', ren: 'Ren' } as Record<string, string>)[w] ?? w : ''), place = (a: string) => ROOMS[a]?.name ?? a, KIND: Record<Quest['kind'], string> = { local: 'Neighbours', short: 'Shortcuts', secret: 'Secrets', outer: 'Off the path' };
/** The answer to a riddle, in words. */
function answer(id: string): string {
  const q = PUZZLES[id], a = solution(q); switch (q.kind) {
    case 'pick': return a.map(i => `**${q.items[i][1]}**`).join(' and '); case 'order': case 'code': return a.map(i => `**${q.items[i][1]}**`).join(', then '); case 'match': return a.map((r, l) => `${q.left[l][1]} with **${q.right[r][1]}**`).join('; ');
    case 'weigh': return `look under the loose pan, then put on **${q.items[a[0]][1]}**`; case 'dial': return q.dials.some(d => d.art) ? 'turn it until the picture sits right' : 'turn each one to its red mark'; case 'wait': return 'wait until it’s ready'; case 'catch': return 'tap each one while its mark is lit'; case 'trace': return 'follow the line from the glowing point'; case 'seat': return `fill every place but the one that stays empty`;
  }
}
const step = (s: Step): string => { const where = s.at ? `${place(s.at[0])}: ${s.do}` : s.each ? `${[...new Set(s.each.map(e => place(e[0])))].join(' and ')}: ${s.do} (${s.each.length} places)` : s.foe ? `${s.call ? `“${s.call}”, then beat` : 'Beat'} ${ENEMIES[s.foe].name}` : s.who ? `Talk to ${who(s.who)}` : s.memory ? 'Find the brass seed and give it back' : ''; return `${where}${s.puzzle ? `. ${answer(s.puzzle)[0].toUpperCase()}${answer(s.puzzle).slice(1)}` : ''}${s.choice ? '. A decision, with no wrong answer' : ''}`; };
const out = ['# The optional quests', '', 'Written by `node tools/questbook.ts` from `src/data/quests.json`. Everything here is a spoiler. None of them is ever needed for the story.', '', 'A quest can be had from the chapter named, and stays there for good. Somebody in town asks about it, or there is a note to read in the place itself. Secrets have neither: look for the glint. **Show me** appears under every riddle after one wrong try.', ''];
for (const r of REGIONS) { const mine = Object.values(QUESTS).filter(q => r.districts.some(d => d.id === q.district)); if (!mine.length) continue; out.push(`## ${r.name}`, '');
  for (const q of mine.sort((a, b) => Object.keys(KIND).indexOf(a.kind) - Object.keys(KIND).indexOf(b.kind) || a.chapter - b.chapter)) { const C = CHAPTERS[q.chapter - 1], d = DISTRICTS.find(d => d.id === q.district)!; out.push(`### ${q.title}`, '', `*${q.id}. ${KIND[q.kind]}, ${d.name}. ${q.when === 'enter' ? 'From' : 'After'} “${C.title}”.${q.giver ? ` ${who(q.giver)} asks${q.alt ? `, or ${who(q.alt)} if you are playing ${who(q.giver)}` : ''}.` : ''}${q.note ? ` ${q.kind === 'secret' ? 'The first trace' : 'The note'} is in ${place(q.note.at[0])}.` : ''}*`, '', ...q.steps.map((s, i) => `${i + 1}. ${step(s)}`), ''); if (q.choice) out.push(`Choices: ${q.choice.of.map(c => `**${c}**`).join(' or ')}.`, ''); const after = [q.opens ? `Opens ${q.opens[0].toLowerCase()}${q.opens.slice(1)}.` : '', q.gift ? `Keepsake: ${q.gift.name}.` : '', q.roll ? 'Pays with a keepsake you haven’t got.' : ''].filter(Boolean); if (after.length) out.push(after.join(' '), ''); } }
writeFileSync('docs/QUESTS.md', out.join('\n')); console.log(`docs/QUESTS.md: ${Object.keys(QUESTS).length} quests`);

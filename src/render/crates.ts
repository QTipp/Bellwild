// The bestiary's sheets travel several to a file, one file to a creature. A phone then asks for one thing instead of four, and the page stays within the number of files it may have.
// tools/bestiary.ts stacks them one above the other, every pixel and every colour as it was drawn: both fighting sheets, the walk, and for the small ones the idle sheet too.
// A boss keeps its idle sheet to itself, because from a distance that is all anybody sees of it.
/* sheets in the order they are stacked, and how many rows of cells each has */ const MOBS: [string, number][] = [['combat-se', 7], ['combat-sw', 7], ['walk', 6], ['idle', 6]], BOSSES: [string, number][] = [['combat-se', 9], ['combat-sw', 9], ['walk', 6]], OF = /^(new-(?:mobs|bosses)\/\w+\/\w+)\/([\w-]+)\.png$/;
export interface Place { file: string; /** rows of cells above it, its own, and all there are */ from: number; rows: number; all: number }
/** Which file a sheet is in, and whereabouts. Nothing for one that has a file of its own. */
export function crate(f: string): Place | null {
  const m = OF.exec(f); if (!m) return null; const has = f.startsWith('new-bosses') ? BOSSES : MOBS, i = has.findIndex(q => q[0] === m[2]); if (i < 0) return null;
  return { file: `${m[1]}.png`, from: has.slice(0, i).reduce((s, q) => s + q[1], 0), rows: has[i][1], all: has.reduce((s, q) => s + q[1], 0) };
}
/** The file to fetch for a sheet. */
export const fileOf = (f: string) => crate(f)?.file ?? f;

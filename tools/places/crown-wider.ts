// The Crown Tower's gardens, each on a terrace of its own over the lower ward. Below the garth is the ringers' garden, and beside the rain gallery the yard where the bells were tuned.
// Through the griffin's gate there is a maze of roses with somebody in the middle of it; past the cypresses, the lawns the griffins were kept on. On the Astronomer's Walk one
// terrace looks east over the sundials, and another west, for the evening. Each joins the galleries in one place only. Coordinates as in crown-tower.ts.
import type { Floor } from '../../src/sim/level.ts';
import { at, belong, fringe, heap, type Scene, type Wider } from './scenes.ts';
import type { Opts, Place, Put, Wood } from './types.ts';
const T = 'tower', L = 'lawn'; type Rect = [number, number, number, number]; const LOW = ['stone-cracks', 'rose-petals', 'marble-steps', 'gold-leaf-fall'];
// ---------------------------------------------------------------- scenes
const ANGELS: Scene = [['=angel', 0, -0.7], ['=candelabra', -1.7, 0.4], ['=candelabra', 1.6, 0.4], ['votive-cluster', 0, 1.1], ['rose-petals', 0.3, 2.1]];
const CHIMES: Scene = [['chime-tree', 0, -0.5], ['=handbells', -2.2, 0.4], ['chime-box', 1.9, 0.6], ['rope-skein', 0.2, 1.6]];
const TOPPLED: Scene = [['tumbled-spire', 0, -0.7], ['splintered-marble', -1.7, 0.8], ['splintered-marble', 1.6, 1], ['stone-cracks', 0, 1.9], ['broken-balustrade', 2.8, -1.1]];
const SUNDIAL: Scene = [['sun-dial', 0, -0.3], ['golden-fern', -1.7, 0.5], ['golden-fern', 1.6, 0.6], ['brass-inlay', 0, 1.8]];
const GUARDS: Scene = [['honour-guard', -1.7, -0.5], ['honour-guard', 1.7, -0.7], ['loose-keys', 0, 1], ['laurel-urn', 0, -2]];
const PRAYERS: Scene = [['choir-screen', 0, -1.4], ['kneeler', -1.3, 0.6], ['kneeler', 1.3, 0.5], ['incense-bowl', 2.8, -0.7], ['votive-crowns', -2.7, -0.8]];
const HOARD: Scene = [['treasury-cases', 0, -0.9], ['reliquary', -2.3, 0.1], ['treasury-cases', 2.2, 0], ['loose-keys', 0.2, 1.1]];
const CLOCKS: Scene = [['clock-pendulum', 0, -0.6], ['star-wheel', -2.3, 0.3], ['pendulum-rack', 2.3, 0.3], ['clock-runes', 0, 1.6]];
const LENSES: Scene = [['beacon-lens', 0, -0.4], ['star-wheel', 2, 0.4], ['brass-inlay', -0.2, 1.8], ['golden-motes', -1.7, -0.9]];
const MASONS: Scene = [['mason-bench', -0.4, -0.6], ['splintered-marble', 1.6, 0.3], ['=bellshard', -2.4, 0.6], ['oil-jars', 1.3, -1.7]];
const SILK: Scene = [['coronation-silk', 0, -0.6], ['rose-petals', 0, 1.3], ['laurel-urn', -2.1, 0.2], ['laurel-urn', 2.1, 0.2]];
const BELLS: Scene = [['=bell_large', -0.2, -0.8], ['=handbells', 2.3, 0.2], ['=bellshard', -2.3, 0.6], ['rope-bollards', 0.3, 1.6], ['oil-jars', 2, -1.6]];
const lamps = (k: string, ...q: [number, number][]): Put[] => q.map(([x, z]) => [k, x, z, { near: 1 }]);
/** A row of one thing, `gap` metres apart, towards more x or more z. */
const row = (k: string, x: number, z: number, n: number, gap: number, ax: 'x' | 'z' = 'x', o: Opts = {}): Put[] => Array.from({ length: n }, (_, i) => [k, x + (ax === 'x' ? i * gap : 0), z + (ax === 'z' ? i * gap : 0), { near: 1, ...o }]);
type Hedge = NonNullable<Place['hedges']>[number];
/** A hedge round a garden, open in the middle of each side given. */
const hedged = ([x0, z0, x1, z1]: Rect, open = 'nesw', gap = 3.4): Hedge[] => { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, g = gap / 2, side = (k: string, a: Hedge, b: Hedge, whole: Hedge): Hedge[] => (open.includes(k) ? [a, b] : [whole]); return [...side('n', [x0, z0, mx - g, z0], [mx + g, z0, x1, z0], [x0, z0, x1, z0]), ...side('s', [x0, z1, mx - g, z1], [mx + g, z1, x1, z1], [x0, z1, x1, z1]), ...side('w', [x0, z0, x0, mz - g], [x0, mz + g, x0, z1], [x0, z0, x0, z1]), ...side('e', [x1, z0, x1, mz - g], [x1, mz + g, x1, z1], [x1, z0, x1, z1])]; };
/** Flower beds: soil with a kerb, planted in rows. */
const beds = (k: string, ...r: Rect[]): { floor: Floor[]; woods: Wood[] } => ({ floor: r.map(q => ({ r: q, t: 'loam' })), woods: r.map(q => ({ on: { r: q }, per: 1, rows: [0.92, 0.74] as [number, number], of: [k], apart: 0.6, off: 0.1 })) });
const wild = (x0: number, z0: number, x1: number, z1: number, n: number) => fringe('grass', x0, z0, x1, z1, 26, n);

// ---------------------------------------------------------------- the Carillon
const RB = beds('dawn-lilies', [64, 226.6, 68.4, 229.2], [76, 226.6, 88.8, 229], [98.4, 226.6, 104, 229.2], [76, 241.4, 88.8, 243.6]), RR = beds('royal-roses', [64, 232, 66.4, 237.6], [98.4, 241, 104, 243.4]);
/** Below the garth: where the ringers grew what they ate, and hung what was left of their ropes. */
const RINGERS: Wider = {
  ground: { wild: wild(60, 217, 120, 254, 51), under: [{ r: [58.4, 217.4, 119.6, 254], t: L }, { r: [103.6, 231, 118.8, 246.6], t: T }], floor: [{ r: [45.4, 216, 49, 226], t: T }, { r: [45.4, 222, 112, 225.4], t: T }, { r: [70.4, 225, 73.8, 250.4], t: T }, { r: [92, 225, 95.4, 250.4], t: T }, { r: [70.4, 247, 112, 250.4], t: T }, { r: [108.6, 222, 112, 232], t: T }, { r: [95, 235.4, 104.4, 238.8], t: T }, { c: [65.4, 245.6, 6.5], t: T }, { c: [82.9, 236, 4.6], t: T }, { r: [73.6, 234.4, 92.4, 237.6], t: T }, ...RB.floor, ...RR.floor] },
  hedges: [...hedged([75.4, 226, 90.4, 245.2], 'we'), [97.2, 226, 105, 226], [97.2, 245, 102.6, 245], [63, 225.9, 69.2, 225.9]],
  put: [['fountain', 82.9, 236], ...row('court-cypress', 76.6, 231, 2, 12.4), ...row('court-cypress', 76.6, 240.2, 2, 12.4), ...at(BELLS, 113.4, 219.6).slice(0, 4), ...at(CHIMES, 66.4, 220), ...at(CHIMES, 100.4, 231.6), ...at(PRAYERS, 79, 251.6).filter(p => p[2] < 252.6), ...at(MASONS, 88, 219.6), ...at(ANGELS, 100.4, 218.9), ...at(TOPPLED, 115.4, 250.4), ...lamps('=candelabra', [51, 221], [69.6, 226.4], [91, 246.2], [107.4, 226.4], [74.8, 246.6], [104.4, 234.2]), ...row('rope-bollards', 52.6, 227, 2, 3.4)],
  breaks: [...heap(61.4, 219.8, 'crate', 'barrel'), ...heap(106.4, 229.6, 'ropecoil', 'crate', 'ropecoil'), ...heap(106.6, 247.4, 'barrel', 'crate'), ...heap(84, 232, 'kneeler', 'ropecoil'), ['chest', 117, 221], ['chest', 62, 252], ['chest', 88.6, 252.2]],
  packs: [{ at: [60, 223.8], of: [['hourling', 6]] }, { at: [82.9, 223.8], of: [['toller', 2], ['roper', 1]] }, { at: [72, 238], of: [['bellbat', 3]] }, { at: [93.6, 240], of: [['spout', 2], ['toller', 1]], lead: 'restless' }, { at: [90, 248.8], of: [['hourling', 6], ['toller', 1]] }, { at: [110.4, 239], of: [['sexton', 1], ['roper', 2]], lead: 'stubborn' }],
  woods: [...RB.woods, ...RR.woods], open: [{ r: [58, 217, 120, 254], small: ['dawn-lilies', 'w/meadow-daisies', 'w/bluebells', 'w/fern-bank'], ground: ['rope-skein', 'stone-cracks', 'rose-petals'], much: 0.3 }], spots: [['ringers-garden', 82, 231, 8], ['last-rope', 109, 238, 8]],
};
const TB = beds('royal-roses', [99, 197, 108, 198.8], [99, 203.6, 108, 206]);
/** Beside the rain gallery: where a new bell was hung, struck once, and listened to for a week. */
const TUNING: Wider = {
  ground: { wild: wild(86, 185, 142, 213, 53), under: [{ r: [87, 185.4, 143, 213.4], t: L }, { r: [121.6, 189, 142, 211.6], t: T }], floor: [{ r: [82.6, 188, 92.6, 191.4], t: T }, { r: [89.2, 188, 92.6, 210.4], t: T }, { r: [89.2, 199.4, 123, 203], t: T }, { r: [112.6, 188, 116, 210.4], t: T }, { r: [92, 188, 122.4, 191.4], t: T }, { r: [92, 207, 122.4, 210.4], t: T }, ...TB.floor] },
  hedges: [[95, 192.2, 110.6, 192.2], [95, 192.2, 95, 197.6]],
  put: [...at(BELLS, 103.6, 194.9), ...at(BELLS, 118.8, 195, true), ...at(CHIMES, 97.4, 212), ...at(CHIMES, 119.4, 205.4), ...at(CLOCKS, 126.4, 191), ...at(MASONS, 104.6, 212), ...at(SILK, 97.4, 186.8), ...at(TOPPLED, 139, 209.4), ...row('court-cypress', 94.2, 202, 1, 1), ...lamps('=brazier_gold', [94, 187], [117.4, 198.2], [117.4, 204.4], [93.8, 211.4], [123.4, 210])],
  breaks: [...heap(107.6, 189.8, 'crate', 'kneeler'), ...heap(121, 200.6, 'ropecoil', 'crate', 'ropecoil'), ...heap(109.8, 211.8, 'crate', 'barrel'), ['chest', 140.4, 190.6], ['chest', 88.4, 212]],
  packs: [{ at: [90.9, 196], of: [['toller', 2]] }, { at: [102, 201.2], of: [['hourling', 9]] }, { at: [114.4, 190.6], of: [['gargoyle', 1]], lead: 'ringing' }, { at: [106, 208.8], of: [['bellbat', 3], ['spout', 1]] }, { at: [133, 200], of: [['sexton', 1], ['toller', 2], ['roper', 1]], lead: 'clinging' }],
  woods: TB.woods, open: [{ r: [86, 185, 143, 214], small: ['dawn-lilies', 'w/lupins', 'w/meadow-daisies'], ground: LOW, much: 0.3 }], spots: [['tuning-yard', 104, 200, 8], ['one-note', 131, 200, 8]],
};
// ---------------------------------------------------------------- Crown Court
/** The maze: rings of hedge round one another, each open on another side, and the fool's own lawn in the middle. */
const MX = 168, MZ = 152, rings = ([[19.6, 'w'], [14.6, 'e'], [9.6, 's']] as [number, string][]).flatMap(([d, k]) => hedged([MX - d, MZ - d, MX + d, MZ + d], k, 4.2));
const MB = beds('royal-roses', [191.6, 130, 203.6, 132.4], [191.6, 139.6, 203.6, 142]);
/** Through the griffin's gate. It was planted to amuse a king, and nobody has told it to stop. */
const MAZE: Wider = {
  ground: { wild: wild(146, 126, 210, 180, 55), under: [{ r: [146, 126.4, 209.6, 178.6], t: L }, { r: [189.6, 158.4, 208.6, 177.6], t: T }], floor: [{ r: [141.4, 150.4, 149.6, 153.6], t: T }, { r: [145.8, 130, 148.6, 175.4], t: T }, { r: [145.8, 172.8, 191, 175.6], t: T }, { r: [145.8, 128, 190.6, 130.8], t: T }, { r: [188, 128, 190.8, 175.4], t: T }, { c: [197.6, 136, 3.4], t: T }, { r: [190.4, 134.4, 195, 137.6], t: T }, ...MB.floor] },
  hedges: [...rings, /* and a stop in each of them, so that only one way round is the right one */ [MX + 9.6, MZ + 5.4, MX + 14.6, MZ + 5.4], [MX + 5, MZ - 19.6, MX + 5, MZ - 14.6]],
  put: [['white-rose-spire', 197.6, 136], ...at(GUARDS, 205, 148), ...at(SILK, 199.4, 152.4), ...at(ANGELS, 205.6, 126.9 + 1.4), ...at(HOARD, 195.6, 146.6), ...at(PRAYERS, 181.6, 177.2).filter(p => p[2] < 177.4), ...row('court-cypress', 192.6, 156.4, 4, 4.8), ...row('laurel-urn', 150.2, 127.2, 8, 5.2), ...row('laurel-urn', 150.4, 177.2, 5, 5.2), ...lamps('=candelabra', [149.6, 149], [149.6, 155], [187, 131.8], [187, 171.8], [150, 171.8]), ...lamps('=lantern_tassel', [156, 140], [180, 164], [160.6, 161.6], [175.4, 142.4])],
  breaks: [...heap(151.4, 135, 'crate', 'kneeler'), ...heap(184.6, 148, 'crate', 'crate', 'barrel'), ...heap(164, 169.2, 'kneeler', 'ropecoil'), ...heap(193, 150, 'barrel', 'crate'), ...heap(171, 138.8, 'crate', 'barrel'), ['chest', 156, 164.2], ['chest', 180.2, 139.6], ['chest', 206.6, 143.4]],
  packs: [{ at: [147.2, 162], of: [['roper', 2]] }, { at: [151, 166], of: [['hourling', 4]] }, { at: [185, 140], of: [['toller', 2]] }, { at: [168, 135], of: [['spout', 2]], lead: 'ringing' }, { at: [156, 148], of: [['regent', 1]] }, { at: [180.2, 158], of: [['hourling', 5]] }, { at: [189.4, 146], of: [['seraph', 2]] }, { at: [176, 174.2], of: [['toller', 3]] }, { at: [MX, MZ], of: [['regent', 1], ['roper', 2]], lead: 'clinging' }, { at: [199, 168], of: [['regent', 2], ['toller', 1]], lead: 'stubborn' }],
  woods: MB.woods, open: [{ r: [146, 126, 210, 179], small: ['royal-roses', 'w/lupins', 'w/foxgloves', 'w/meadow-daisies'], ground: ['rose-petals', 'loose-keys'], much: 0.24 }], spots: [['rose-maze', 158.6, 152, 7], ['empty-court', 198, 163, 8]],
};
const GB = beds('dawn-lilies', [184, 97, 192, 99.2], [202, 97, 210, 99.2], [184, 115.6, 192, 117.8], [202, 115.6, 210, 117.8]);
/** Past the cypresses: two long lawns with a wall round them, scratched at a height nobody likes to measure. */
const GRIFFINS: Wider = {
  ground: { wild: wild(178, 94, 238, 121, 57), under: [{ r: [178, 94.4, 238, 121], t: L }, { r: [220.6, 98.4, 236.6, 117.6], t: T }], floor: [{ r: [170.2, 110.2, 180.2, 113.4], t: T }, { r: [176.8, 106, 180.2, 113.4], t: T }, { r: [179, 106, 221.6, 109.4], t: T }, { r: [195.4, 95.4, 198.6, 120], t: T }, { c: [197, 107.7, 4.4], t: T }, ...GB.floor] },
  hedges: [...hedged([181.4, 95.8, 193.4, 104.6], 's'), ...hedged([200.6, 95.8, 212.6, 104.6], 's'), ...hedged([181.4, 110.8, 193.4, 119.4], 'n'), ...hedged([200.6, 110.8, 212.6, 119.4], 'n')],
  put: [...at(GUARDS, 216.6, 102.6), ...at(GUARDS, 216.6, 115, true), ...at(TOPPLED, 187, 102.6).slice(0, 3), ...at(MASONS, 207, 102.4), ...at(HOARD, 206.6, 114), ['sun-laurel', 186.4, 113.6, { near: 1 }], ['beacon-lens', 197, 107.7, { near: 1 }], ...at(ANGELS, 234, 96.9).slice(0, 4), ...row('court-cypress', 222.4, 96.6, 3, 4.6), ...lamps('=brazier_gold', [194.2, 105.2], [199.8, 110.2], [180.6, 105.2], [219.4, 105.2], [219.4, 110.2])],
  breaks: [...heap(183.4, 114.4, 'crate', 'barrel'), ...heap(210.8, 101.4, 'kneeler', 'crate'), ...heap(215.4, 108.8, 'barrel', 'crate', 'crate'), ['chest', 191.6, 101], ['chest', 235.6, 119.6]],
  packs: [{ at: [188.6, 107.7], of: [['toller', 2], ['hourling', 3]] }, { at: [204, 107.7], of: [['gargoyle', 1]] }, { at: [187.4, 116.4], of: [['bellbat', 4]] }, { at: [197, 99], of: [['seraph', 1], ['spout', 1]] }, { at: [228, 108], of: [['gargoyle', 2], ['hourling', 3]], lead: 'restless' }],
  woods: GB.woods, open: [{ r: [178, 94, 238, 122], small: ['royal-roses', 'w/meadow-daisies', 'w/fern-bank'], ground: ['rose-petals', 'stone-cracks'], much: 0.28 }], spots: [['griffin-lawns', 197, 108, 8], ['the-mews', 226, 108, 7]],
};
// ---------------------------------------------------------------- the Astronomer's Walk
const SB = beds('golden-fern', [255, 70.4, 263, 72.6], [268, 70.4, 276, 72.6], [260, 84.4, 270, 86.6]), SM = beds('moon-grass', [256.4, 54.2, 265.6, 56.4], [292.4, 80, 294.6, 87]);
/** East, over the black lawn: a dial for every hour, and not two of them agree. */
const DIALS: Wider = {
  ground: { wild: wild(232, 50, 300, 89, 59), under: [{ r: [231.4, 50.4, 300, 89], t: L }, { r: [280.6, 51.6, 299, 70.4], t: T }, { r: [232.6, 71.6, 246.6, 88], t: T }], floor: [{ r: [226, 62.4, 236, 65.8], t: T }, { r: [235, 62.4, 281.4, 65.8], t: T }, { r: [248.8, 65, 252.2, 87.6], t: T }, { r: [251.6, 75, 290.4, 78.2], t: T }, { c: [266, 76.6, 4.6], t: T }, { r: [287.2, 69.6, 290.4, 87.6], t: T }, { r: [251.6, 78, 254.6, 87.6], t: T }, ...SB.floor, ...SM.floor] },
  hedges: [...hedged([257.6, 80.4, 273, 88], 'n'), ...hedged([254.6, 51.6, 267.6, 60.2], 's'), ...hedged([275.4, 80.4, 285.6, 88], 'n')],
  put: [...at(SUNDIAL, 266, 76.9), ...at(SUNDIAL, 242.4, 56), ...at(SUNDIAL, 297, 76, true), ...at(CLOCKS, 239.6, 68.4), ...at(CLOCKS, 280.4, 83.6), ...at(LENSES, 274, 56), ...at(HOARD, 265, 82.9), ...at(MASONS, 284, 73), ...at(ANGELS, 261.4, 58.6).slice(0, 3), ...row('sun-laurel', 254.4, 68.8, 4, 7.4), ...row('court-cypress', 234.6, 53, 3, 4.6), ...lamps('=lantern_tassel', [237, 61.4], [253.2, 66.8], [253.4, 74.2], [278.8, 74.2], [286.2, 79.4], [247.6, 82])],
  breaks: [...heap(247, 59.6, 'crate', 'barrel'), ...heap(256.4, 82, 'crate', 'kneeler'), ...heap(293, 73.4, 'barrel', 'crate', 'crate'), ...heap(271, 59, 'ropecoil', 'crate'), ['chest', 270.6, 85], ['chest', 298, 87], ['chest', 236, 59.4]],
  packs: [{ at: [244, 64], of: [['toller', 2], ['roper', 1]] }, { at: [262, 64], of: [['hourling', 9]] }, { at: [250.5, 72.6], of: [['seraph', 2]] }, { at: [276, 76.6], of: [['regent', 1], ['toller', 1]], lead: 'ringing' }, { at: [288.8, 78], of: [['bellbat', 4]] }, { at: [253, 84.6], of: [['gargoyle', 1], ['hourling', 4]] }, { at: [290, 61], of: [['sexton', 1], ['seraph', 2]], lead: 'restless' }, { at: [239.6, 80], of: [['gargoyle', 2], ['toller', 2]], lead: 'stubborn' }],
  woods: [...SB.woods, ...SM.woods], open: [{ r: [231, 50, 300, 90], small: ['golden-fern', 'moon-grass', 'w/barley-clump', 'w/lupins'], ground: ['gold-leaf-fall', 'clock-runes', 'stone-cracks'], much: 0.3 }], spots: [['dial-terraces', 264, 76, 8], ['stopped-clock', 287, 62, 8], ['noon-lawn', 242, 79, 8]],
};
const WB = beds('moon-grass', [136, 29, 146, 31.2], [136, 46.6, 146, 48.8]), WG = beds('golden-fern', [150, 29, 158, 31.2], [150, 46.6, 158, 48.8]);
/** West, off the observatory: where they stood in the evening to see the last of the sun, until it stopped going. */
const EVENING: Wider = {
  ground: { wild: wild(112, 25, 163, 53, 61), under: [{ r: [112.4, 25.4, 163.4, 52.6], t: L }, { r: [113.6, 28.4, 132.4, 49.4], t: T }], floor: [{ r: [162.6, 37, 168, 40.4], t: T }, { r: [131.4, 37, 163.4, 40.4], t: T }, { c: [147.6, 38.7, 4.6], t: T }, { r: [146, 26.4, 149.2, 52], t: T }, ...WB.floor, ...WG.floor] },
  hedges: [...hedged([134.6, 27.8, 144.6, 35.4], 'e'), ...hedged([150.6, 27.8, 159.4, 35.4], 'w'), ...hedged([134.6, 42, 144.6, 49.8], 'e'), ...hedged([150.6, 42, 159.4, 49.8], 'w')],
  put: [...at(LENSES, 147.6, 38.4).slice(0, 1), ...at(SUNDIAL, 139.6, 33.2).slice(0, 1), ...at(CLOCKS, 139.8, 44.6).slice(0, 1), ...at(ANGELS, 155, 33.4).slice(0, 4), ...at(HOARD, 155, 45), ...row('sun-laurel', 134, 52, 1, 5), ...row('sun-laurel', 161.4, 26.8, 1, 1), ...at(TOPPLED, 116.6, 51).slice(0, 2), ...row('court-cypress', 114.4, 27, 4, 5), ...lamps('=candelabra', [144.4, 36.6], [150.8, 41], [161.6, 41.2], [133.4, 36], [133.4, 41.4])],
  breaks: [...heap(140, 29 + 5.4, 'crate', 'barrel').slice(1), ...heap(151, 51.4, 'crate', 'ropecoil'), ['chest', 136.6, 33.8], ['chest', 157.6, 51.2]],
  packs: [{ at: [155.6, 38.7], of: [['toller', 2], ['hourling', 3]] }, { at: [140, 38.7], of: [['seraph', 2]] }, { at: [147.6, 47], of: [['regent', 1]], lead: 'clinging' }, { at: [122.6, 39], of: [['sexton', 1], ['regent', 1]], lead: 'ringing' }],
  woods: [...WB.woods, ...WG.woods], open: [{ r: [112, 25, 164, 53], small: ['moon-grass', 'golden-fern', 'w/bluebells'], ground: ['gold-leaf-fall', 'clock-runes', 'stone-cracks'], much: 0.28 }], spots: [['evening-terrace', 148, 39, 8], ['long-shadow', 125, 39, 8]],
};
export const WIDER: Wider[] = [belong('dawn3a', RINGERS), belong('dawn3b', TUNING), belong('dawn2a', MAZE), belong('dawn2b', GRIFFINS), belong('dawn1a', DIALS), belong('dawn1a', EVENING)];

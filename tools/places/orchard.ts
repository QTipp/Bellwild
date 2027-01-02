// The Orchard. Press Hill begins under the mill's sails: a loaded wain stands across the road, and wheel ruts turn off it to Aunt Brill's hives on one side and the cider
// press on the other. Past the Old Bridge the way forks beneath the votive oak, right to the bell and left through the reeds to the Drowned Row. Beyond the bell, white
// petals lead off the road to a chapel without a roof, and the arbour and the stag's tomb stand watch before the Root Court.
//
// The valley floor lies a little lower than the road and goes on to the edge of the screen: apple rows and woods on the uphill side, where nothing is hidden by them, and low crops
// on the near side. Two rivers cross it, at the Old Bridge and under the votive oak, and the brooks that feed them pass below every plank. Past the oak the ground has gone under.
import { brook } from './shapes.ts';
import { widen } from './scenes.ts';
import type { Place } from './types.ts';
import { WIDE, WIDER } from './orchard-wider.ts';
type F = NonNullable<NonNullable<Place['ground']>['wild']>[number];
/** The brooks. Each winds through the points given. */
const BROOKS: F[] = [
  /* past Aunt Brill's, under the press-side planks, and out by the landing */ ...brook(2.5, 1, [53, 162], [50.4, 176], [49.7, 186], [49.9, 196], [57.6, 205], [58.8, 217], [54, 227], [47, 237]),
  /* the mill pond */ ...brook(2.7, 2, [31.4, 217.6], [31.4, 226.4], [24, 235], [26, 246]),
  /* round the apple terrace */ ...brook(2.6, 3, [58.6, 95], [57.4, 105], [58, 112], [58.4, 127], [55.2, 136], [55, 150], [60, 161]),
  /* the flooded furrow below the terrace, where a ladder will do for a bridge */ ...brook(1.9, 5, [57.4, 133.4], [63.4, 133.9], [70, 132.8], [77, 134.6], [88, 133.2]),
  /* under the fallen log */ ...brook(2.3, 4, [28.6, 103], [28.9, 111], [24, 126], [22, 142], [30, 161]),
];
/** Meadow. */
const field = (...f: F[]): F[] => f.map(q => ({ ...q, t: 'grass' })), /** a wandering bank: rounded ends along a river */ bank = (z: number, r: number, ...xs: number[]): F[] => field(...xs.map((x, i) => ({ c: [x, z + [0, 1.2, -0.7, 0.6, -1.1][i % 5], r + [0, 0.7, -0.6, 0.4][i % 4]] }) as F));
export const ORCHARD: Place = widen({
  key: 'orchard', map: 'orchard', bank: 'grass', sunk: 0.45, verge: { t: 'grass', r: [1.5, 3], much: 0.86, not: [[36, 224, 50, 232], [36, 22, 44, 74], [14, 10, 36, 32]] },
  districts: {
    'press-hill': { areas: ['orchard1'], at: [41.5, 196], views: [[41.9, 224, 'cider-mill'], [32, 213.4, 'cider-mill'], [47.5, 187.6, 'brill-cottage']] },
    'red-orchard': { areas: ['orchard2', 'wayside', 'sidepath'], at: [43, 116], views: [[43.6, 113, 'votive-oak'], [47, 104.6, 'votive-oak'], [62.4, 112.4, 'harvest-wain'], [27.4, 27.4, 'lightning-tree']] },
    'deer-sanctuary': { areas: ['court', 'wayside'], /* the chapel meadow, the tomb path, the lawns and the King's Wood, counted from the wayside's own corner */ rects: [[22, -46, 126, 52]], at: [86.8, 62.8], views: [[66, 74, 'rose-chapel'], [56, 79.6, 'rose-chapel'], [72.4, 73.6, 'kings-rest']] },
  },
  ground: {
    holes: BROOKS, wild: [
      // south of the Old Bridge, down to the landing
      ...field({ r: [-62, 171, 156, 224] }, { c: [20, 230, 13] }, { c: [4, 236, 15] }, { c: [64, 228, 9.5] }, { c: [80, 233, 13] }, { c: [102, 238, 17] }, { c: [-10, 228, 14] }, { c: [-30, 232, 15] }, { c: [-50, 230, 13] }, { c: [124, 236, 16] }, { c: [144, 230, 13] }), ...bank(171, 5, -58, -50, -41, -33, -24, -16, -8, 1, 10, 19, 28, 50, 58, 67, 76, 85, 95, 105, 116, 124, 133, 142, 151),
      // between the rivers
      ...field({ r: [-62, 106, 156, 153] }), ...bank(153, 5, -58, -49, -40, -31, -23, -14, -5, 5, 14, 23, 32, 48, 56, 66, 75, 84, 94, 104, 114, 123, 132, 141, 150), ...bank(106, 4.6, -58, -50, -42, -33, -25, -16, -7, 2, 11, 20, 29, 40, 62, 71, 80, 90, 100, 110, 120, 129, 138, 147),
      // the north bank: woods round the Wayside Bell and the sanctuary
      ...field({ r: [53, 8, 156, 88] }, { c: [56, 56, 7] }, { c: [64, 46, 9] }, { c: [80, 42, 11] }, { c: [100, 42, 13] }, { c: [44.5, 84, 3] }), ...bank(87.4, 4.4, 57, 66, 75, 84, 94, 104, 114, 123, 132, 141, 150), { c: [90, 90, 9] }, { c: [104, 92, 9] }, { c: [118, 92, 10] }, { c: [132, 91, 9] },
      // what is left above water west of the Drowned Row, and the high ground behind it
      ...field({ r: [-62, 10, 24, 84] }, { c: [24, 52, 5] }, { c: [26, 63, 5.4] }, { c: [25, 75, 6] }, { c: [20, 86, 7] }, { c: [4, 88, 7] }, { c: [-10, 87, 8] }, { c: [6, 38, 10] }, { c: [-8, 30, 12] }, { c: [2, 12, 10] }, { c: [16, -2, 11] }, { c: [34, -4, 10] }, { c: [52, 2, 9] }, { c: [54, 14, 7] }, { c: [47, 8, 6.5] }, { c: [46, 17, 6] }, { c: [60, 26, 8] }, { c: [58, 40, 6] }),
    ],
    land: [/* the meadow between the mill road and the press yard, and the slope up to the sanctuary */ { c: [35, 204, 3.6], t: 'grass' }, { c: [52, 199, 3.4], t: 'grass' }, { c: [60.6, 64.6, 3], t: 'grass' }, { c: [67, 91, 3.4], t: 'grass' }, { c: [73.6, 89.6, 3], t: 'grass' }, { c: [43.6, 96, 2.6], t: 'grass' },
      /* rings for the chiefs: the flower strip below the hives, the verge behind the cart, the clearing past the lightning tree, the chapel's outer lawn, the old tomb path, and the thicket behind the chapel */ { c: [63, 198, 6.5], t: 'grass' }, { c: [54.6, 214.6, 3.9], t: 'grass' }, { c: [39.5, 12.5, 6.5], t: 'grass' }, { c: [83.5, 84, 7.2], t: 'grass', of: 'wayside' }, { c: [68.5, 59, 5.5], t: 'grass' }, { r: [62, 57.4, 66, 64], t: 'grass' }, { c: [67.6, 95.2, 5.9], t: 'grass' }],
    floor: [
    /* the mill yard, the press yard and its two ways in */ { r: [29, 227, 37.5, 234.6], t: 'grass' }, { r: [23.4, 202, 34.4, 215], t: 'grass' }, { r: [33.8, 211.6, 37, 215], t: 'cobblemoss' }, { r: [29.6, 199.4, 33.6, 203], t: 'cobblemoss' },
    /* Aunt Brill's garden, over a plank */ { r: [50.8, 181.6, 62.4, 194.4], t: 'grass' }, { r: [48.5, 186, 51, 189], t: 'planks' }, { r: [48.6, 192.4, 55.4, 195.3], t: 'cobblemoss' },
    /* the apple terrace beside the Old Bridge */ { r: [59, 102.4, 63, 129.4], t: 'grass' }, { r: [62.5, 105.2, 75, 129.4], t: 'grass' }, { r: [53.4, 102, 59.2, 105], t: 'planks' }, { r: [52.6, 126.8, 57.4, 129.8], t: 'cobble' }, { r: [57.2, 126.4, 60.4, 129.4], t: 'planks' },
    /* under the oak, and the reed path */ { c: [40.8, 92.4, 5], t: 'grass' }, { r: [43.6, 90.4, 46.6, 94.6], t: 'cobblemoss' }, { p: [38.6, 89, 37.4, 77, 3], t: 'cobblemoss' }, { p: [37.4, 77, 39.6, 68.6, 3], t: 'cobblemoss' },
    /* by the lightning tree */ { c: [29, 19.4, 3.9], t: 'grass' }, { p: [31.5, 18, 35.5, 15, 3], t: 'cobblemoss' }, { p: [24.8, 24.8, 28.8, 20.6, 3.2], t: 'cobblemoss' },
    /* the sanctuary: a strip behind the road, and the chapel meadow */ { r: [60.4, 65.6, 75.2, 71.2], t: 'grass' }, { r: [60.4, 76.4, 76.6, 89.4], t: 'grass' }, { p: [63, 77, 65.4, 82, 2.6], t: 'cobblemoss' }, { r: [74.6, 80.6, 79, 87], t: 'grass', of: 'wayside' }, { p: [71, 82.6, 80, 84, 2.4], t: 'cobblemoss', of: 'wayside' },
  ], uncut: [[49.6, 215.8]] },
  /* each at the far end of somewhere, and never two in sight of one another */ sites: { millwife: [133, 186, 6, 'orchard1'], husker: [-27, 198, 4.8, 'orchard1'], queenbee: [90, 214, 5.6, 'orchard1'], graftking: [-25, 131, 7, 'orchard2'], hookjaw: [123, 118, 5, 'orchard2'], scarecrow: [39.5, 12.5, 5.6, 'sidepath'], prioress: [123, 84, 6.2, 'wayside'], hartguard: [63, 34.6, 4.6, 'wayside'], thornchoir: [121.6, 23.6, 5, 'wayside'] },
  houses: [
    // farms on the slopes
    { r: [8, 196, 14, 203], walls: 'stone', roof: 'rust', h: 2.75, up: 2.7, ridge: 'z' }, { r: [1, 186, 8.4, 191.4], walls: 'timber', roof: 'slate', h: 2.7, up: 2.6 }, { r: [16, 176, 22, 181.4], walls: 'lime', roof: 'teal', h: 2.72, up: 2.7 }, { r: [66, 174, 72.6, 179.6], walls: 'stone', roof: 'teal', h: 2.75, up: 2.7 },
    { r: [12, 128, 18, 134.6], walls: 'stone', roof: 'rust', h: 2.75, up: 2.7, ridge: 'z' }, { r: [6, 114, 13, 119.4], walls: 'timber', roof: 'slate', h: 2.7, up: 2.6 }, { r: [81.4, 112.6, 87.8, 118.2], walls: 'lime', roof: 'rust', h: 2.72, up: 2.7 },
    // the Drowned Row: cottages up to their sills, and to their ridges on the near side
    { r: [27.4, 40, 33, 45.6], walls: 'old', roof: 'slate', h: 3.1, up: 2.5, ridge: 'z', dip: 1.5 }, { r: [26.6, 50.6, 32.6, 56.4], walls: 'timber', roof: 'rust', h: 3.1, up: 2.6, ridge: 'z', dip: 1.9 }, { r: [45.4, 46, 50.8, 51.8], walls: 'old', roof: 'slate', h: 2.9, up: 2.4, ridge: 'z', dip: 3.3 }, { r: [45.8, 35.4, 51.6, 41], walls: 'timber', roof: 'teal', h: 2.9, up: 2.5, dip: 3.1 }, { r: [52.2, 26.4, 58, 32.2], walls: 'old', roof: 'rust', h: 3, up: 2.5, ridge: 'z', dip: 1.9 }, { r: [30.6, 62.6, 35.4, 67.6], walls: 'old', roof: 'rust', h: 2.9, up: 2.4, dip: 2.7 },
  ],
  woods: [
    // apple rows, and woods further off. Nothing tall stands between you and the road
    { on: { r: [-62, 170, 34, 224] }, rows: [7.6, 7.6], per: 0.82, of: ['=appletree', '=orchard/apple-tree'], apart: 5 }, { on: { r: [50, 168, 156, 232] }, rows: [7.6, 7.6], per: 0.82, of: ['=appletree', '=orchard/apple-tree'], apart: 5 }, { on: { r: [-62, 104, 156, 156] }, rows: [7.6, 7.6], per: 0.8, of: ['=appletree', '=orchard/apple-tree', '=cherry'], apart: 5 },
    { on: { r: [53, 4, 156, 98] }, per: 3.4, of: ['w/birch-copse', 'w/windbreak-pines', 'w/coppice', '=cherry', 'w/crimson-maple'], apart: 7 }, { on: { r: [-62, -12, 30, 96] }, per: 3, of: ['w/windbreak-pines', 'w/coppice', 'w/birch-copse', '=deadtree'], apart: 8 }, { on: { r: [30, -14, 62, 46] }, per: 3, of: ['w/windbreak-pines', 'w/coppice', '=deadtree'], apart: 8 },
    // crops and hay on the near side
    { on: { r: [-62, 176, 34, 226], not: WIDE }, rows: [2.3, 2.3], per: 0.5, of: ['w/barley-clump', 'w/barley-clump', 'w/grass-wind'], apart: 1.9, off: 1.4, not: WIDE }, { on: { r: [60, 184, 156, 226], not: WIDE }, rows: [2.3, 2.3], per: 0.62, of: ['w/barley-clump', 'w/grass-wind'], apart: 1.9, off: 1.4, not: WIDE }, { on: { r: [60, 110, 156, 152], not: WIDE }, rows: [2.3, 2.3], per: 0.6, of: ['w/barley-clump', 'w/grass-wind'], apart: 1.9, off: 1.4, not: WIDE }, { on: { r: [-62, 110, 34, 152], not: WIDE }, rows: [2.3, 2.3], per: 0.6, of: ['w/barley-clump', 'w/grass-wind'], apart: 1.9, off: 1.4, not: WIDE },
    // hedges and wild flowers along the verges, and reeds by the water
    { on: { r: [-62, 166, 156, 236], not: WIDE }, per: 20, of: ['=bush', '=bushw', '=bush', 'w/fern-bank', 'w/meadow-daisies', 'red-poppies', 'w/lupins', 'w/bramble-patch', '=bushp', 'w/thistles'], by: 3.2, off: 0.5, not: WIDE }, { on: { r: [-62, 100, 156, 158], not: WIDE }, per: 20, of: ['=bush', '=bushw', 'w/fern-bank', 'w/meadow-daisies', 'red-poppies', 'w/foxgloves', 'blackberries', '=bushp', 'nettles', 'w/moss-boulder'], by: 3.2, off: 0.5, not: WIDE },
    { on: { r: [52, 4, 156, 98], not: WIDE }, per: 18, of: ['=bush', 'w/fern-bank', 'w/bluebells', 'w/foxgloves', '=bushw', 'bellflowers', 'w/stump-shelf', 'w/moss-boulder', 'w/red-toadstools'], by: 4, off: 0.5, not: WIDE }, { on: { r: [-62, -12, 34, 96], not: WIDE }, per: 9, of: ['=bush', 'w/fern-bank', 'w/marsh-iris', 'w/thistles', 'w/stump-shelf', 'w/old-roots'], off: 0.5, not: WIDE },
  ],
  put: [
    // ---- Press Hill: the landing and the mill road
    ['cider-mill', 33.2, 230.6], ['mill-sign', 46.8, 223.4], ['farm-cart', 43.2, 214], ['broken-cart-trail', 43.6, 219.7], ['broken-cart-trail', 51.8, 220.7, { near: 1 }], ['flattened-straw', 41.9, 217.9], ['flattened-straw', 35.6, 225.4], ['windsock', 30, 233.4], ['straw-bales', 36.4, 233.6], ['w/barley-clump', 30.3, 228.1], ['w/grass-wind', 29.9, 230.9],
    // ---- the press yard
    ['great-press', 27.6, 206.4], ['pear-tree', 31.6, 207.9], ['woodpile', 24.8, 203.4], ['water-wheel', 25.1, 210.6], ['broken-plough', 26.2, 214], ['straw-bales', 32, 203.6, { near: 1 }], ['pollen-dust', 29.8, 212.8], ['w/autumn-leaves', 31.9, 210.6], ['flattened-straw', 28.9, 209.6], ['w/barley-clump', 24.6, 214.2], ['red-poppies', 30.1, 214.3],
    // ---- Aunt Brill's hives
    ['brill-cottage', 57, 185.4], ['beekeeper-bench', 53, 183.8], ['hive-stack', 61, 189.2], ['pollen-hive', 60.9, 184.6], ['pumpkin-patch', 52.6, 191.3], ['scarecrow', 57.4, 192.3], ['pollen-dust', 58.6, 189.7], ['honey-jars', 54.4, 188.4], ['seedling-tray', 52, 187.4], ['red-poppies', 56.4, 194], ['w/grass-wind', 60.9, 182.6], ['woodpile', 51.9, 185.3],
    // ---- the apple terrace
    ['harvest-wain', 68.4, 108.2], ['=orchard/apple-tree', 60.6, 107.6], ['=orchard/apple-tree', 60.9, 121.4], ['apple-ladder', 64.9, 109.9], ['orchard-panniers', 71.6, 109.3], ['quince-buckets', 60.1, 115.9], ['pruning-tools', 62.6, 109.6], ['scattered-apples', 66.2, 110.4], ['scattered-apples', 64.4, 122.9], ['apple-fall', 61.4, 110.2], ['harvest-scythes', 73.6, 107], ['split-rail-fence', 73.6, 110.4], ['split-rail-fence', 69.6, 128.7], ['root-stile', 61.9, 125.6], ['painted-butterflies', 62.2, 117.6], ['w/coppice', 72.9, 127.4], ['wild-strawberries', 60.2, 122.6], ['blackberries', 61.6, 103.6],
    // ---- round the Old Bridge itself
    ['votive-oak', 36.6, 104.9, { back: 1 }], ['acorn-fall', 37.4, 108.9], ['w/log-over-stream', 30.1, 113.6], ['w/trail-ribbons', 67.4, 104.4], ['quince-buckets', 46.6, 101.9], ['nettles', 31.9, 128.5], ['w/fern-bank', 52.9, 102.1],
    // ---- beneath the oak, and the reeds
    ['w/crimson-maple', 38.6, 90.2], ['w/stump-shelf', 37.9, 93.2], ['w/old-roots', 41.2, 95.6], ['acorn-fall', 41.4, 91.9], ['scattered-apples', 44.9, 91.6], ['w/fern-bank', 36.9, 95.1], ['w/puddle', 42.2, 88.9], ['root-stile', 45.3, 93.7], ['w/marsh-iris', 36.1, 84.4, { y: -0.4 }], ['w/marsh-iris', 38.9, 74.2, { near: 1 }], ['nettles', 38.6, 80.6],
    // ---- the Drowned Row. Thorns until Lio has the seed again, then green
    /* the field he missed: what is left of it stands all round his clearing */ ['w/barley-clump', 45.8, 8.2, { near: 1 }], ['w/barley-clump', 47, 11.3, { near: 1 }], ['w/barley-clump', 46.6, 14.8, { near: 1 }], ['w/barley-clump', 44.4, 18.7, { near: 1 }], ['w/barley-clump', 40.9, 6.5, { near: 1 }], ['w/barley-clump', 43.6, 5.8, { near: 1 }], ['straw-bales', 48.1, 8.9], ['harvest-scythes', 46.9, 17.3], ['flattened-straw', 42.9, 18.9], ['flattened-straw', 46.2, 12.8, { near: 1 }], ['orchard-panniers', 41.6, 20.1], ['lightning-tree', 29.2, 19], ['rose-brake', 43.3, 58.4, { y: -0.3 }], ['w/bramble-patch', 38, 55, { when: '!seed', soft: 1 }], ['w/bramble-patch', 42, 41.6, { when: '!seed', soft: 1, near: 1 }], ['w/bramble-patch', 31.9, 29.4, { when: '!seed', soft: 1 }], ['w/fern-bank', 38, 55, { when: 'seed', soft: 1, near: 1 }], ['w/meadow-daisies', 42, 41.6, { when: 'seed', soft: 1, near: 1 }], ['w/fern-bank', 31.9, 29.4, { when: 'seed', soft: 1, near: 1 }], ['w/lupins', 41.9, 63.4, { when: 'seed', soft: 1 }], ['w/foxgloves', 25.4, 29.9, { when: 'seed', soft: 1 }], ['w/marsh-iris', 36.6, 46.9, { y: -0.4, near: 1 }], ['w/marsh-iris', 31.4, 34.2, { y: -0.4, near: 1 }], ['w/puddle', 40.6, 49.6], ['w/cairn', 17.6, 20],
    // ---- the Deer Sanctuary
    ['grape-arbour', 64.2, 68.3], ['kings-rest', 71.6, 67.9], ['mourning-tree', 74, 78.9], ['rose-chapel', 66.4, 85.2], ['rose-trellis', 61.3, 69.4], ['thorn-hedge', 76.4, 88.6], ['rose-trellis', 62.6, 88.3], ['white-petals', 61.3, 75.6], ['white-petals', 64.4, 79.6, { near: 1 }], ['white-petals', 67.9, 81.7, { near: 1 }], ['hoofprints', 70, 74.9], ['hoofprints', 77.6, 72.4, { near: 1 }], ['w/crimson-maple', 72.6, 84.6], ['w/birch-copse', 62.2, 84], ['crimson-leaves', 71.4, 86.6], ['w/cairn', 76.2, 79.4], ['bonfire', 70, 80.4], ['chanterelles', 61.4, 80], ['bellflowers', 68.2, 69.8], ['bellflowers', 72.9, 88.6], ['w/drifting-leaves', 74.2, 84], ['crimson-leaves', 61.6, 66.9],
    ['fireflies', 63.9, 86.9, { when: '!clear:court' }], ['fireflies', 78.2, 68.6, { when: 'clear:court', near: 1 }], ['fireflies', 81.4, 71.4, { when: 'clear:court', near: 1 }],
  ],
  packs: [
    // Press Hill is the first place anybody fights, so everything comes in twos and threes with room to breathe between: Pickers and Windfalls round the cart, then the first Sail Thresher past the Millwife's yard with two of the hands, and a Skep by itself on the cottage lane
    { at: [40.6, 186.6], of: [['thresher', 1], ['windfall', 1]] }, { at: [42.4, 177.4], of: [['thresher', 1], ['windfall', 2]] }, { at: [53.4, 193.8], of: [['skep', 1], ['windfall', 1]] }, { at: [41, 201], of: [['picker', 1], ['windfall', 2]] },
    // the Red Orchard: one Briarback with a clear run, and after that in company, down the rows either side of the oak
    { at: [46.4, 131], of: [['briarback', 1]] }, { at: [33.4, 121.6], of: [['briarback', 1], ['picker', 1]] }, { at: [61.4, 125.4], of: [['withy', 1], ['briarback', 1]] }, { at: [61.4, 106.6], of: [['picker', 1], ['withy', 1]], lead: 'stubborn' }, { at: [42.6, 112.6], of: [['withy', 1], ['picker', 2]] },
    // the Deer Sanctuary: a quiet arbour, then moths over the meadow. The Warden and his hands keep to the walk outside
    { at: [67.6, 75.8], of: [['vesper', 1]] }, { at: [64.8, 79.9], of: [['vesper', 1], ['picker', 1]] }, { at: [72.9, 89.4], of: [['warden', 1], ['picker', 2]], lead: 'stubborn' }, { at: [70.4, 78.4], of: [['vesper', 2]] },
  ],
  quiet: [[86.8, 62.8, 9.5], [37.6, 80, 4], [28, 206, 5]],
}, ...WIDER);

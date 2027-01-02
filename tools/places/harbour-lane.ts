// Harbour Lane, the way home to Hearth Quay. Every new story starts at its far end, by the boatmen's cottages, and it teaches as it goes: past the barrels, over the brook,
// through three clearings along the shore, and in by the harbour gate to Back Street. It belongs to no region's chart.
import { brook } from './shapes.ts';
import type { Place, Put, Wood } from './types.ts';
/** Flowers of one kind growing together: thick in the middle of the lane's verges, and gone a few steps on. */
const drift = (x: number, z: number, r: number, ...of: string[]): Wood => ({ on: { c: [x, z, r] }, per: 62, of, apart: 0.85, off: 0.35 });
const ALL: [number, number, number, number] = [-34, -34, 116, 122];
/** A run of fence, panel after panel, towards more x. */
const rail = (x: number, z: number, n: number): Put[] => Array.from({ length: n }, (_, i) => ['orchard/split-rail-fence', +(x + i * 2.02).toFixed(2), z, { near: 1 }]);
export const LANE: Place = {
  key: 'hearth-quay', map: 'lane', side: 1, bank: 'sand', sunk: 0.45, never: ['torn-net', 'fish-scales'],
  districts: { 'netmakers-row': { areas: ['lane'], at: [36, 48], views: [] } },
  ground: {
    wild: [{ r: ALL, t: 'grass' }],
    holes: [/* the sea, coming in along the near side */ { c: [53, 87, 28] }, { c: [30, 100, 23.6] }, { c: [80, 62, 20] }, { c: [99, 46, 21] }, { c: [6, 112, 22] }, { c: [112, 24, 20] }, /* and the brook */ ...brook(3.5, 7, [27, 4], [23, 20], [20.4, 34], [24.1, 46], [24.1, 54], [28, 63], [34, 74])],
    plinths: [/* the street going on beyond the gate */ [55.8, -0.6, 64.6, 6, -0.02, 'cobble']],
  },
  houses: [
    /* the boatmen's cottages */ { r: [-0.6, 57.6, 5.8, 64.2], walls: 'stone', roof: 'thatch', h: 2.72, up: 2.8, ridge: 'z' }, { r: [-4.4, 68.4, 2.2, 75.2], walls: 'lime', roof: 'rust', h: 2.72, up: 2.7, ridge: 'z' }, { r: [26.9, 34.2, 32.5, 40.4], walls: 'lime', roof: 'thatch', h: 2.72, up: 2.7, ridge: 'x' },
    /* a farm up the hill */ { r: [44.6, 7.4, 51.4, 13.6], walls: 'timber', roof: 'thatch', h: 2.9, up: 3, ridge: 'x' }, { r: [-9, 42.4, -2.6, 48.6], walls: 'timber', roof: 'thatch', h: 2.9, up: 2.9, ridge: 'z' },
    /* the first houses of the town, either side of the gate and behind it */ { r: [49.6, 1.4, 56.4, 7.4], walls: 'lime', roof: 'teal', ridge: 'z', uz: 2, h: 4.9, up: 2.6 }, { r: [66, -3, 73, 3.4], walls: 'shop', roof: 'rust', ridge: 'x', h: 2.62, up: 2.9 }, { r: [74, 0.4, 80.6, 7], walls: 'stone', roof: 'teal', ridge: 'z', h: 4.9, up: 2.6 }, { r: [55, -7.6, 62.4, -0.9], walls: 'stone', roof: 'slate', ridge: 'x', h: 4.9, up: 2.7 }, { r: [42, -2, 49, 4.4], walls: 'shop', roof: 'rust', ridge: 'x', h: 2.62, up: 2.9 }, { r: [63, -11.4, 70, -4.8], walls: 'lime', roof: 'teal', ridge: 'z', h: 4.9, up: 2.7 }, { r: [46, -11, 53, -4.4], walls: 'lime', roof: 'rust', ridge: 'z', h: 4.9, up: 2.7 }, { r: [72, -9.6, 79, -3.2], walls: 'lime', roof: 'slate', ridge: 'x', h: 4.9, up: 2.7 },
  ],
  hedges: [[7.85, 57.6, 7.85, 71.2], [18.9, 47.85, 20.1, 47.85], [28.1, 47.85, 30.4, 47.85], [34.5, 32.6, 34.5, 41.4], [46, 23.85, 54, 23.85]],
  woods: [
    /* barley, and what stands at the end of it */ { on: { r: [-1, 29.4, 13.4, 39.6] }, per: 0.94, rows: [0.98, 1.25], of: ['w/barley-clump'], off: 1.2 }, { on: { r: [41.6, 14.6, 53.6, 20.6] }, per: 0.9, rows: [1.6, 1.9], of: ['orchard/pumpkin-patch', 'w/barley-clump', 'w/barley-clump'], off: 1.2 },
    /* drifts of flowers along the verges */ drift(15.8, 58.4, 2.6, 'w/lupins', 'w/lupins', 'w/foxgloves'), drift(15.4, 68.6, 3.1, 'w/meadow-daisies', 'w/meadow-daisies', '=bushw'), drift(6, 54.4, 1.9, 'w/bluebells', 'w/fern-bank'), drift(19.8, 57, 2.3, 'sea-lavender', 'beach-grass'), drift(16.6, 42.2, 2.4, 'w/fern-bank', 'w/bluebells', 'w/bluebells'), drift(30.2, 56, 2.5, 'sea-lavender', 'sea-lavender', 'beach-grass'), drift(44.6, 50.6, 2.7, 'w/meadow-daisies', 'w/lupins'), drift(41.6, 40.4, 2.5, 'w/bluebells', 'w/bluebells', 'w/fern-bank'), drift(41.8, 34.4, 2, '=bushp', 'w/foxgloves'), drift(29.6, 18.8, 2.6, 'w/foxgloves', 'w/fern-bank', 'w/lupins'), drift(46.4, 31.8, 2.7, 'w/meadow-daisies', '=bushw', 'w/meadow-daisies'), drift(53.4, 32.4, 2.4, 'sea-lavender', 'beach-grass'), drift(71.4, 27.2, 2.7, 'w/lupins', 'w/lupins', '=bushp'), drift(67.2, 14.4, 2.2, 'w/meadow-daisies', 'w/bluebells'), drift(54.4, 14.4, 2.3, 'w/foxgloves', '=bushw', 'w/fern-bank'), drift(13.4, 80.4, 2.2, 'beach-grass', 'sea-lavender'),
    /* inland, woods; down by the water, pines bent by the wind */ { on: { r: [-34, -34, 19, 122] }, per: 5.4, of: ['w/birch-copse', 'w/coppice', 'w/birch-copse', 'w/windbreak-pines'], apart: 5.5, off: 2.2 }, { on: { r: [19, -34, 46, 58] }, per: 4.6, of: ['w/coppice', 'w/windbreak-pines', 'w/birch-copse', 'orchard/pear-tree'], apart: 6.5, off: 2.2 }, { on: { r: [46, -34, 116, 22] }, per: 4.4, of: ['w/birch-copse', 'orchard/pear-tree', 'w/coppice', 'w/windbreak-pines'], apart: 6.5, off: 2.2 }, { on: { r: [19, 44, 116, 122] }, per: 3.4, of: ['sea-pine', 'w/windbreak-pines', 'sea-pine', 'w/coppice'], apart: 7.5, off: 2.6 },
    /* and the meadow between */ { on: { r: ALL }, per: 11, of: ['=bush', 'w/fern-bank', 'w/meadow-daisies', 'w/nettle-clump', 'w/small-boulder', 'beach-grass', 'w/thistles', 'w/grass-wind', 'w/dandelion-seeds', 'marsh-fern', 'w/meadow-daisies', 'w/lupins'], by: 20, off: 0.7, apart: 2.3 },
  ],
  put: [
    // ---- by the cottages
    ['=lantern_post', 7.1, 74], ['ferry-sign', 12.9, 72.6], ['lobster-creels', 7.5, 77.7], ['rope-spools', 12.7, 77.6], ['w/campfire', 10.4, 78.5, { soft: 1 }], ['fresh-laundry', 3.9, 67.2], ['wash-tub', 5.2, 66.1], ['=lantern_post', 12.1, 64.6], ['bootprints', 10.4, 68.8], ['w/pale-mushrooms', 8.9, 65.2], ['=potw', 8.9, 62.6], ['orchard/woodpile', 6.9, 59.3], ['orchard/hive-stack', 1.1, 66.6], ['orchard/pumpkin-patch', 6.5, 70], ['ship-ribs', 15.4, 81.4], ['net-fence', 4.4, 78.2], ['w/worn-path', 10.2, 71.6],
    // ---- the barley field, the first clearing, and the brook
    ['orchard/scarecrow', 6.4, 38.2], ...rail(0.6, 41.3, 6), ['orchard/straw-bales', 13.9, 40], ['=lantern_stone', 6.4, 45.6], ['w/stump-shelf', 15.9, 45.6], ['w/cairn', 5.5, 52.9], ['w/boundary-stones', 13.6, 55.6], ['w/autumn-leaves', 8.6, 52.4], ['=lantern_post', 18.9, 51.9], ['w/pond-rings', 24.5, 58.4], ['w/marsh-iris', 20.9, 54.5], ['w/marsh-iris', 27.9, 45, { near: 1 }], ['river-willow', 18.6, 40.4], ['w/marsh-iris', 24.6, 39.6, { near: 1 }], ['orchard/apple-ladder', 15.8, 37.4],
    // ---- the second and third
    ['=lantern_post', 31.9, 44.4], ['net-fence', 42, 45.6], ['w/moss-boulder', 41.4, 53.3], ['strewn-shells', 38.6, 54], ['w/puddle', 33.6, 50.6], ['driftwood-barrier', 34.6, 57.4], ['harbour-gulls', 40, 59.4], ['bobbing-buoy', 46, 64.6], ['=lantern_post', 38.5, 38.2], ['w/worn-path', 36.6, 35], ['=potw', 33.2, 41.6], ['orchard/seedling-tray', 33.4, 36.4], ['=lantern_stone', 32, 21.9], ['w/stump-shelf', 41.8, 20.9], ['mending-bench', 32.3, 29.7], ['harpoon-stand', 42.9, 30.9], ['w/scree', 38.9, 21.8], ['w/crimson-maple', 35.4, 13.8], ['w/old-roots', 30.6, 25],
    // ---- the last, under the houses
    ['=lantern_post', 55.9, 19.6], ['=lantern_post', 68.3, 20.9], ['salt-sacks', 67.3, 29], ['quay-crates', 56.4, 29.6], ['guild-pennants', 54.2, 21.4], ['rope-spools', 69, 25.2, { near: 1 }], ['scattered-coins', 62.2, 30.2], ['orchard/broken-plough', 48.9, 21],  ['harbour-gulls', 66.6, 36.4], ['ship-ribs', 62.4, 35.4, { near: 1 }],
    /* the harbour gate, square across the lane, and the town's wall going off on both sides of it */ ['harbour-gate', 61.6, 12], ['town-wall', 54.72, 12, { near: 1 }], ['town-wall-east', 64.46, 12, { near: 1 }], ['lemon-pot', 58.5, 14.1, { near: 1 }], ['lemon-pot', 64.8, 14.1, { near: 1 }], ['guild-pennants', 66.6, 15.4, { near: 1, soft: 1 }], ['flour-traces', 61.4, 15.6], ['=planter', 64.3, 8.3], ['market-scales', 66.4, 5.2],
  ],
  quiet: [[11.2, 50, 3], [36.6, 49, 3], [37.2, 26, 3.4], [61.6, 24.6, 4]],
};

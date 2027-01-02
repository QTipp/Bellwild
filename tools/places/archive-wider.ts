// The Archive away from its halls. East of the aquarium the kelp has grown up over whole rooms; below the long stacks the floor has gone, and left pools with pages in them. Past the
// book stair the coral keeps itself in order, and behind the forgotten shelf the old aisles stand in sand as they were left. Beyond the last mooring lie the boats
// that came to fetch the books. Each joins the halls in one place only. Coordinates as in archive.ts.
import type { Floor } from '../../src/sim/level.ts';
import { brook } from './shapes.ts';
import { at, belong, fringe, glade, grove, heap, ragged, way, type Scene, type Wider } from './scenes.ts';
import type { Put } from './types.ts';
const S = 'sand', H = 'archive', P = 'planks', LOW = ['tidal-stain', 'waterlogged-pages', 'wet-footsteps', 'lost-pearls', 'w/moss-patch'];
// ---------------------------------------------------------------- scenes
const KELP: Scene = [['kelp-bed', 0, -1], ['kelp-bed', -2.3, 0.5], ['ribbon-kelp', -0.7, 1], ['ribbon-kelp', 1.6, 0.6], ['ribbon-kelp', 2.4, -1], ['rising-bubbles', 1.1, -2.1], ['tidal-stain', 0.3, 2]];
const REEF: Scene = [['pearl-reef', 0, -1], ['deep-sea-coral', -2.3, 0.3], ['violet-fan', 1.8, 0.5], ['pearl-clam', 0.3, 1.3], ['=coral_v', 2.6, -1.5], ['anemones', -1.1, 1.6], ['=coral_p', -2.2, -2]];
const CAPS: Scene = [['mooncaps', 0, -0.7], ['w/glowcaps', -1.9, 0.7], ['w/glowcaps', 1.7, 1], ['azure-crystal', 2.2, -0.8], ['moon-jellies', 0.6, -2.1], ['w/moss-patch', -0.4, 1.4]];
const READING: Scene = [['=desk_on', 0, 0], ['quill-stand', 2, -0.6], ['=lamp_brass', -1.7, -1], ['ink-pots', -1.6, 0.7], ['waterlogged-pages', 0.4, 1.5], ['sealed-scrolls', 1.9, 1]];
const READER: Scene = [['=statue_reader', 0, -0.7], ['=candles_tall', -1.8, 0.5], ['=candles_tall', 1.6, 0.7], ['chalk-runes', 0, 1.5], ['=column_broken', 2.8, -1.4], ['=column_broken', -2.9, -1.2]];
const WRECK: Scene = [['tangled-anchor', -2, 0.4], ['open-coffer', 1.7, 0.7], ['oyster-breakwater', 0, -1.9], ['lost-pearls', 0.2, 1.6], ['tube-sponges', -2.6, -1.2], ['ribbon-kelp', 2.6, -0.9]];
const LAB: Scene = [['specimen-cabinet', -1.3, -1.3], ['specimen-jars', 1.2, -1.1], ['fossil-stand', 2.6, 0.6], ['specimen-box', -2.5, 0.6], ['glass-shards', 0.2, 1.2]];
const POOLSIDE: Scene = [['listening-pool', 0, -0.2], ['anemones', -1.7, 0.7], ['violet-fan', 1.7, 0.4], ['w/night-moths', 0.5, -1.8], ['wet-footsteps', 0.3, 1.8]];
const WHEEL: Scene = [['tide-wheel', 0, -0.6], ['tidal-siphon', 2.1, 0.1], ['chart-tubes', -2, 0.3], ['book-planks', 0.2, 1.6], ['ribbon-kelp', -1.2, -2]];
const POST: Scene = [['dispatch-cases', -1.1, -0.6], ['stacks-sign', 1.6, 0], ['ink-pots', 0.2, 0.9], ['wet-footsteps', -1.5, 1.6]];
const SINGERS: Scene = [['ghost-censer', 0, 0], ['=candles_tall', -1.5, -0.8], ['=candles_tall', 1.4, -0.9], ['=candles_tall', 0, -1.8], ['chalk-runes', 0.1, 1.5]];
/** Bookcases end to end, as they stood when there was a floor: `n` of them towards more x. */
const cases = (x: number, z: number, n: number): Put[] => Array.from({ length: n }, (_, i) => ['=shelf_z', Math.round((x + i * 1.92) * 100) / 100, z, { near: 1 }]);
const lamps = (...q: [number, number][]): Put[] => q.map(([x, z]) => ['=lamp_brass', x, z, { near: 1 }]);
type Pool = [number, number, number]; const sunk = (f: Floor[], p: Pool[]): Floor[] => f.map(q => ({ ...q, cut: p.map(c => ({ c })) })), wet = (p: Pool[]): Floor[] => p.map(c => ({ c: [c[0], c[1], c[2] + 0.5] }));

// ---------------------------------------------------------------- the Star Gallery
const KELP_POOLS: Pool[] = [[84, 200, 3.6], [87.6, 202, 2.6], [106, 186, 3], [103.4, 184.6, 2.2], [96, 215, 2.8], [72, 194, 2.2], [122, 197, 2.6]];
/** Over the planks from the ray's pool: reading rooms under a forest. */
const KELPWOOD: Wider = {
  ground: { wild: fringe(S, 67, 174, 130, 222, 20, 41), land: sunk(glade(S, 67, 174, 130, 222, 5.5, 91), KELP_POOLS), holes: [...wet(KELP_POOLS), ...brook(5.4, 21, [65, 170], [65.4, 184], [65.8, 198], [66, 206], [65, 218], [62, 232])], floor: [{ r: [62.2, 204.2, 69.8, 207.6], t: P }, ...way(H, 2.9, [69, 206], [77, 205.4], [80, 195], [90, 191.4]), { r: [89, 185.6, 101, 195], t: H }, ...way(H, 2.7, [100, 192.6], [110, 196.4], [112.6, 205], [116, 211]), { c: [120, 213.4, 7.2], t: H }, ...way(H, 2.5, [80, 195], [77.4, 186], [76.4, 181]), { c: [76, 180.4, 6.6], t: H }, ...way(H, 2.5, [77, 205.4], [88, 210.6], [101, 208], [112.6, 205])] },
  put: [...cases(90.6, 186.5, 5), ...cases(91, 190.4, 2), ...at(READING, 97.4, 191), ...at(KELP, 71.6, 200), ...at(KELP, 86, 181), ...at(KELP, 108.4, 190.6), ...at(KELP, 102, 202.6), ...at(KELP, 90, 217), ...at(KELP, 126, 203), ...at(CAPS, 114, 180.6), ...at(CAPS, 72.6, 214.6), ...at(REEF, 95.6, 180.4), ...at(REEF, 109.4, 215.4), ...at(READER, 124.4, 189.6), ...at(WRECK, 82.4, 215), ...at(LAB, 104.6, 179.6), ...at(WHEEL, 83.6, 188.6), ...lamps([70.4, 203.6], [79, 192.4], [89.6, 196.4], [101.4, 189.6], [111.6, 200.6], [113, 210.4], [72.4, 186.6], [95, 210.6])],
  breaks: [...heap(75, 203, 'books', 'scrolls'), ...heap(99.4, 196.4, 'books_tall', 'books', 'pages_pile'), ...heap(107, 199.6, 'pages_pile', 'books'), ...heap(84, 210.6, 'scrolls', 'books_tall'), ...heap(117.4, 199, 'books', 'books'), ...heap(91.6, 200.6, 'books_tall', 'scrolls'), ['chest', 127, 184], ['chest', 69.6, 188.6], ['chest', 103.4, 219]],
  packs: [{ at: [78, 200.4], of: [['clerk', 2], ['silverfish', 3]] }, { at: [93, 194], of: [['scribe', 2], ['clerk', 1]] }, { at: [108, 202], of: [['blot', 2]] }, { at: [96, 205.4], of: [['silverfish', 7]], lead: 'restless' }, { at: [116, 192.6], of: [['folio', 3]] }, { at: [88, 207.6], of: [['nautilus', 2]] }, { at: [112, 186.4], of: [['quillspine', 1], ['clerk', 1]], lead: 'ringing' }, { at: [120, 213.4], of: [['proof', 1], ['clerk', 2]], lead: 'stubborn' }],
  woods: [grove(67, 174, 130, 222, 2.6, 4.6, 0.5, 'kelp-bed', 'kelp-bed', 'pearl-reef', 'mooncaps', 'deep-sea-coral')],
  open: [{ r: [65, 172, 132, 224], small: ['ribbon-kelp', 'ribbon-kelp', 'violet-fan', 'anemones', 'tube-sponges'], ground: LOW, much: 0.52 }], spots: [['kelp-forest', 83, 197, 9], ['bottom-shelf', 118, 211, 9]],
};
const PAGE_POOLS: Pool[] = [[88, 158, 3.4], [92.4, 159.6, 3], [103, 155.4, 2.7], [110.4, 161.6, 3.3], [107.4, 163.4, 2.3], [80, 163.4, 2.3], [119, 153.6, 2.1]];
/** Below the long stacks: what is left of a reading room, lying in water. */
const PAGES: Wider = {
  ground: { wild: fringe(S, 74, 149.6, 130, 168, 12, 43), land: sunk(glade(S, 74, 149.6, 130, 168.6, 4.6, 93), PAGE_POOLS), holes: wet(PAGE_POOLS), floor: [...way(H, 2.8, [84.2, 148], [83.6, 153.6], [96, 153.4], [98.6, 160.6], [104, 167]).slice(0, 7), ...way(H, 2.6, [98.6, 160.6], [114, 157], [119.6, 160.4]), { c: [122.6, 160.6, 5.7], t: H }] },
  put: [...at(READING, 78.4, 155), ...at(POOLSIDE, 97.6, 165.4), ...at(READER, 109, 153), ...at(CAPS, 87, 164.6), ...at(LAB, 116.4, 166.4), ...lamps([85.8, 151], [94.4, 155.4], [101, 161.6], [115.6, 154.8])],
  breaks: [...heap(81, 157.6, 'books', 'pages_pile'), ...heap(104.6, 159, 'scrolls', 'books'), ...heap(113, 164, 'books_tall', 'books', 'scrolls'), ['chest', 127.4, 153], ['chest', 76, 166]],
  packs: [{ at: [90, 153.6], of: [['blot', 2], ['blotling', 2]] }, { at: [105, 158.6], of: [['folio', 3]] }, { at: [93.4, 164.6], of: [['silverfish', 6]] }, { at: [122.6, 160.6], of: [['scribe', 2], ['quillspine', 1]], lead: 'clinging' }],
  woods: [grove(74, 149, 130, 169, 1.4, 5, 0.36, 'mooncaps', 'deep-sea-coral', 'kelp-bed')],
  open: [{ r: [72, 147, 132, 171], small: ['violet-fan', 'azure-crystal', 'anemones', 'w/pale-mushrooms'], ground: ['waterlogged-pages', 'tidal-stain', 'glass-shards', 'wet-footsteps'], much: 0.46 }], spots: [['reading-pools', 95, 157, 8], ['lamp-ledge', 120, 160, 8]],
};
// ---------------------------------------------------------------- the Drowned Stacks
const REEF_POOLS: Pool[] = [[158, 124, 3.4], [161.4, 126, 2.6], [176, 113, 3], [172.6, 138, 3.2], [169.4, 139.4, 2.4], [150, 138.6, 2.6], [190, 122, 2.7]];
/** Past the book stair: coral, in rows, in order of size. */
const CORAL: Wider = {
  ground: { wild: fringe(S, 143, 107.6, 202, 151, 20, 45), land: sunk(glade(S, 143, 107.6, 202, 151, 5.5, 95), REEF_POOLS), holes: [...wet(REEF_POOLS), ...brook(5, 23, [139.6, 101], [139.4, 112], [139.8, 124.6], [139, 136], [136, 150], [130, 164])], floor: [{ r: [135.4, 123, 145, 126.2], t: P }, ...way(H, 2.9, [144.4, 124.6], [151, 120], [163, 117.6]), { r: [162, 112.6, 172, 121.6], t: H }, ...way(H, 2.7, [170.6, 119.4], [179, 127], [184, 135], [188, 139]), { c: [191.4, 140.6, 7], t: H }, ...way(H, 2.5, [151, 120], [152.6, 131], [159.4, 136], [161.4, 145.4], [175, 146.6], [184.6, 142])] },
  houses: [{ r: [157, 96.6, 164.6, 102.6], walls: 'stacks', roof: 'lead', h: 4.94, up: 2.3, attic: 0, chimney: 0 }, { r: [165.6, 96, 174, 102.2], walls: 'stacks', roof: 'slate', h: 2.86, up: 2.5, attic: 0, chimney: 0, ridge: 'z' }],
  put: [['archive/drowned-spire', 178.6, 99.4, { back: 1, soft: 1 }], ...cases(163, 113.6, 4), ...at(READING, 168.4, 118.4), ...at(REEF, 149, 112), ...at(REEF, 154.6, 144.6), ...at(REEF, 181, 117.4), ...at(REEF, 167, 130.6), ...at(REEF, 196, 129), ...at(CAPS, 155.4, 112), ...at(CAPS, 184.4, 148), ...at(READER, 187.6, 113), ...at(POOLSIDE, 166.6, 147.4), ...at(WRECK, 146.6, 130.4), ...at(LAB, 179.6, 134.6), ...at(SINGERS, 197, 115.6), ...at(WHEEL, 161.6, 130.4), ...lamps([146.4, 122.4], [161.4, 119.8], [172.6, 116], [180.4, 129.6], [154.4, 133.6], [162.8, 142.6], [184.6, 137.8])],
  breaks: [...heap(147.6, 126.6, 'books', 'books_tall'), ...heap(171, 123, 'pages_pile', 'scrolls', 'books'), ...heap(157, 128.6, 'books', 'scrolls'), ...heap(177, 142.6, 'books_tall', 'books'), ...heap(191, 133.4, 'scrolls', 'pages_pile'), ...heap(150.6, 146.6, 'books', 'books'), ['chest', 199, 112.4], ['chest', 146.6, 145.8], ['chest', 198.6, 147]],
  packs: [{ at: [155, 120.4], of: [['clerk', 2], ['folio', 1]] }, { at: [167, 124.4], of: [['blot', 2], ['blotling', 2]] }, { at: [176, 123.6], of: [['widow', 1], ['silverfish', 3]] }, { at: [153.6, 135], of: [['quillspine', 2]], lead: 'restless' }, { at: [170, 143.6], of: [['nautilus', 3]] }, { at: [187, 128.6], of: [['scribe', 2], ['clerk', 2]], lead: 'ringing' }, { at: [185.6, 115.6], of: [['folio', 3]] }, { at: [191.4, 140.6], of: [['proof', 1], ['quillspine', 1]], lead: 'stubborn' }],
  woods: [grove(143, 107, 202, 151, 2.4, 4.6, 0.46, 'pearl-reef', 'deep-sea-coral', 'pearl-reef', 'kelp-bed', 'mooncaps')],
  open: [{ r: [141, 103, 204, 153], small: ['violet-fan', 'anemones', 'tube-sponges', 'pearl-clam', 'azure-crystal'], ground: LOW, much: 0.52 }], spots: [['coral-garden', 158, 119, 9], ['binders-yard', 189, 139, 9]],
};
const AISLE_POOLS: Pool[] = [[198, 96.2, 2.7], [201, 97.2, 2], [216.4, 79.4, 2.4], [207, 88.4, 2.1]];
/** Behind the forgotten shelf: aisle after aisle, standing in sand. */
const AISLES: Wider = {
  ground: { wild: fringe(S, 184, 72, 227, 100, 12, 47), land: sunk(glade(S, 184, 72.6, 227, 101, 5, 97), AISLE_POOLS), holes: [...wet(AISLE_POOLS), ...brook(4.4, 25, [181.8, 66], [181.6, 75], [181.8, 86], [180, 98], [178, 108])], floor: [{ r: [178.4, 73, 186, 76.2], t: P }, ...way(H, 2.8, [185.4, 74.6], [192, 78], [202, 78.6], [210, 82]), ...way(H, 2.6, [192, 78], [191, 88], [201, 92.4], [212, 92.6]), ...way(H, 2.7, [210, 82], [212, 92.6], [219, 94]), { c: [220.4, 94.4, 5.7], t: H }] },
  put: [...cases(195, 75.4, 4), ...cases(205, 75.6, 3), ...cases(195.4, 82.4, 4), ...cases(213.6, 84.6, 4), ...cases(200.4, 88.6, 2), ...cases(188.6, 93.4, 3), ...at(READING, 205.4, 95.8), ...at(READER, 187.4, 82.6), ...at(KELP, 223, 76.4), ...at(LAB, 190, 97.6), ...at(SINGERS, 210.4, 98), ...at(CAPS, 222.6, 85.4), ...lamps([187.4, 76.6], [203.4, 80.4], [193, 90.6], [214, 89.8], [214.4, 95.6])],
  breaks: [...heap(199, 79.6, 'books', 'books_tall', 'books'), ...heap(209.4, 86.6, 'pages_pile', 'scrolls'), ...heap(190.6, 97.4, 'books', 'books'), ...heap(214.6, 78, 'scrolls', 'books_tall'), ...heap(206.4, 99, 'books', 'pages_pile'), ['chest', 224.6, 82], ['chest', 186.6, 89.6]],
  packs: [{ at: [197, 79.4], of: [['clerk', 3]] }, { at: [207, 79.6], of: [['folio', 3]] }, { at: [196.6, 92], of: [['widow', 1], ['silverfish', 4]], lead: 'clinging' }, { at: [212.6, 88.6], of: [['blot', 2], ['blotling', 2]] }, { at: [220.4, 94.4], of: [['quillspine', 1], ['scribe', 2]], lead: 'restless' }],
  woods: [grove(184, 72, 227, 101, 1.2, 5, 0.34, 'deep-sea-coral', 'kelp-bed', 'mooncaps')],
  open: [{ r: [182, 70, 229, 103], small: ['violet-fan', 'ribbon-kelp', 'azure-crystal', 'w/pale-mushrooms'], ground: ['waterlogged-pages', 'book-planks', 'ink-spill', 'tidal-stain'], much: 0.44 }], spots: [['sunken-aisles', 200, 80, 9], ['blank-end', 219, 93.4, 8]],
};
// ---------------------------------------------------------------- the Tidal Vault
const WRECK_POOLS: Pool[] = [[250, 62, 3.6], [254, 60.4, 2.8], [270, 72, 3.4], [273.4, 73.6, 2.6], [248, 82, 3], [284, 84, 3.2], [266, 94.6, 2.7], [262, 49.6, 2.2]];
/** Past the last mooring: every boat that came to fetch the books. */
const WRECKS: Wider = {
  ground: { wild: fringe(S, 235, 45, 294, 102, 20, 49), land: sunk(glade(S, 235, 45, 294, 102, 5.6, 99), WRECK_POOLS), holes: [...wet(WRECK_POOLS), ...brook(4.6, 27, [231.6, 40], [231.8, 51], [231.8, 60], [231.6, 72], [230, 88], [229, 104])], floor: [{ r: [227.6, 58.2, 236.6, 61.4], t: P }, ...way(H, 2.8, [236, 59.8], [243, 62.4], [246, 71], [257, 76]), { r: [256, 71, 265, 80], t: H }, ...way(H, 2.7, [262, 79], [259, 88], [256, 92.6]), { c: [254.6, 95, 7.2], t: H }, ...way(H, 2.6, [264, 75], [277, 67], [282.4, 59]), { c: [284.4, 55.4, 5.8], t: H }, ...way(H, 2.4, [264, 78], [276, 83], [279, 94], [266, 99.4], [259.6, 97.6])] },
  put: [...at(WRECK, 241.4, 68.4), ...at(WRECK, 276, 90), ...at(WRECK, 272.4, 61.6), ...at(WRECK, 288.6, 72), ...at(WRECK, 243.4, 91.4), ...at(KELP, 240, 52.6), ...at(KELP, 268.6, 86), ...at(KELP, 287, 94.6), ...at(KELP, 259, 66), ...at(REEF, 251.6, 69), ...at(REEF, 280, 76.6), ...at(CAPS, 269, 54), ...at(CAPS, 246.4, 76.4, true), ...at(WHEEL, 261, 73.4), ...at(POST, 263.6, 82.6), ...at(READER, 252, 51), ...at(SINGERS, 290.6, 84), ...lamps([237.4, 57.8], [244.4, 66.4], [255.4, 80.8], [265.8, 73], [275, 70.6], [281.6, 63], [261.4, 90.4], [277.4, 86.6]), ['=quay/mooring-post', 238.6, 62.6, { near: 1 }], ['=quay/mooring-post', 246.4, 86.6, { near: 1 }], ['=quay/mooring-post', 274, 79.4, { near: 1 }]],
  breaks: [...heap(247, 65.6, 'books', 'scrolls'), ...heap(266, 69, 'books_tall', 'pages_pile', 'books'), ...heap(273.6, 84.6, 'scrolls', 'books'), ...heap(248, 89, 'pages_pile', 'books_tall'), ...heap(286.6, 64.4, 'books', 'books', 'scrolls'), ...heap(256.6, 54.6, 'scrolls', 'pages_pile'), ['chest', 240.6, 98], ['chest', 290.6, 49.4], ['chest', 288.4, 99]],
  packs: [{ at: [246, 73], of: [['widow', 1], ['clerk', 1]] }, { at: [260.6, 77.4], of: [['scribe', 2], ['clerk', 2]], lead: 'ringing' }, { at: [268.6, 66], of: [['nautilus', 3]] }, { at: [277.6, 74], of: [['silverfish', 7]] }, { at: [260, 86.4], of: [['blot', 2], ['blotling', 3]] }, { at: [282.4, 89.6], of: [['quillspine', 2]] }, { at: [272, 97], of: [['folio', 4]], lead: 'restless' }, { at: [284.4, 55.4], of: [['widow', 2], ['clerk', 1]], lead: 'clinging' }, { at: [254.6, 95], of: [['proof', 1], ['widow', 1], ['scribe', 1]], lead: 'stubborn' }],
  woods: [grove(235, 45, 294, 102, 1.8, 5, 0.42, 'kelp-bed', 'deep-sea-coral', 'pearl-reef', 'oyster-breakwater')],
  open: [{ r: [233, 43, 296, 104], small: ['ribbon-kelp', 'pearl-clam', 'tube-sponges', 'anemones', 'violet-fan'], ground: LOW, much: 0.48 }], spots: [['paper-fleet', 257, 77, 9], ['admirals-berth', 256, 93, 8], ['divers-bank', 283, 57, 8]],
};
/** West of the long hall, over the planks: still water, and somebody humming. */
const STILL_POOLS: Pool[] = [[163, 24, 3.6], [166.6, 25.6, 2.6], [153.6, 15.4, 2.8], [154, 30.4, 2.9], [172.6, 15.4, 2.4], [142, 28.6, 2.2]];
const STILL: Wider = {
  ground: { wild: fringe(S, 134, 11, 172, 34, 12, 51), land: sunk([...glade(S, 134, 10.6, 178, 34.4, 4.8, 103), { c: [176.6, 29, 5], t: S }], STILL_POOLS), holes: wet(STILL_POOLS), floor: [...way(H, 2.6, [176, 32.4], [170, 30.4], [159.6, 29.4], [158, 20.6], [149, 21.4]), { c: [143.4, 20.6, 6.8], t: H }] },
  put: [...at(SINGERS, 167.6, 18.4), ...at(CAPS, 148, 30.6), ...at(CAPS, 160.6, 14), ...at(POOLSIDE, 172.4, 24.4), ...at(REEF, 137.6, 28.8), ...lamps([172.4, 28.4], [161.6, 27.4], [151, 18.6])],
  breaks: [...heap(165.6, 32.4, 'books', 'scrolls'), ...heap(156.4, 24.6, 'pages_pile', 'books'), ['chest', 136.4, 13.4], ['chest', 175.4, 18.6]],
  packs: [{ at: [167.4, 29.6], of: [['nautilus', 2]] }, { at: [158.6, 24.4], of: [['blot', 2], ['blotling', 2]], lead: 'clinging' }, { at: [143.4, 20.6], of: [['widow', 1], ['folio', 2]], lead: 'ringing' }],
  woods: [grove(134, 10, 178, 35, 1.4, 5, 0.36, 'mooncaps', 'kelp-bed', 'deep-sea-coral')],
  open: [{ r: [132, 9, 180, 36], small: ['azure-crystal', 'violet-fan', 'anemones', 'w/pale-mushrooms'], ground: ['tidal-stain', 'lost-pearls', 'wet-footsteps', 'w/moss-patch'], much: 0.48 }], spots: [['still-water', 157, 25, 8]],
};
export const WIDER: Wider[] = ([['stacks1', KELPWOOD], ['stacks2', PAGES], ['script1', CORAL], ['script2', AISLES], ['index1', WRECKS], ['index1', STILL]] as [string, Wider][]).map(([a, w], i) => belong(a, { ...w, ground: { ...w.ground, floor: ragged(w.ground!.floor as Floor[], 41 + i * 5) } }));
export const WIDE: number[][] = WIDER.flatMap(w => (w.open ?? []).map(o => o.r));

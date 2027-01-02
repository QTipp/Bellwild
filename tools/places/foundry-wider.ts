// The Foundry away from its halls. Over the canal from the pit yard lie the Cinder Fields, where everything burnt is tipped; below the second hall is the coke yard. Past the
// way bell the Bell Graves hold every casting that came out wrong, and the Ingot Wharf lies under the long hall. Beyond the mill yard the moorings have gone under,
// and behind the hoist somebody still walks between the settling ponds. Each joins the halls in one place only. Coordinates as in foundry.ts.
import type { Floor } from '../../src/sim/level.ts';
import { brook } from './shapes.ts';
import { at, belong, fringe, glade, grove, heap, ragged, way, type Scene, type Wider } from './scenes.ts';
import type { Put } from './types.ts';
const A = 'ash', F = 'foundry', G = 'grate', P = 'planks', LOW = ['cinder-patch', 'soot-tracks', 'iron-shavings', 'bolts-and-nuts', 'w/scree'], SMALL = ['brass-ore', 'chimney-bricks', 'copper-scrap', 'w/thistles', 'w/small-boulder', 'bent-pins', 'w/nettle-clump'];
// ---------------------------------------------------------------- scenes
const COAL: Scene = [['=coal', -0.8, -0.4], ['=coal', 0.8, -1.1], ['=coal', 0.5, 0.7], ['coal-shovels', -2.4, 0.3], ['clinker-tub', 2.4, 0.4], ['soot-tracks', -0.9, 1.9]];
const BELLS: Scene = [['=bell_large', -0.2, -0.9], ['=bell_small', -2.5, 0.4], ['=bell_broken', 2.4, 0.2], ['=bell_small', 1.4, -2.7], ['bolts-and-nuts', 0.2, 1.5], ['=bell_broken', -2.2, -2.4]];
const GRAVES: Scene = [['=bell_broken', -2.6, -1.5], ['=bell_small', 0, -1.7], ['=bell_broken', 2.6, -1.3], ['=bell_small', -2.4, 1.3], ['=bell_broken', 0.2, 1.1], ['=bell_small', 2.7, 1.5], ['w/thistles', -1.2, 0], ['w/night-moths', 1.3, 0]];
const SMITHS: Scene = [['w/campfire', 0, 0, { soft: 1 }], ['anvil-block', -2, -0.5], ['rivet-bucket', 1.7, 0.8], ['=barrel', 2.1, -1.1], ['=ingots', -0.3, -2.3], ['=toolrack', -2.9, 1.5], ['iron-shavings', 0.5, 1.9]];
const SCRAP: Scene = [['scrap-bin', -1.7, -1.2], ['scrap-bin', 1, -1.9], ['cast-wheels', 2.5, 0.2], ['=gear_up', -2.6, 0.9], ['copper-scrap', 0, 0.3], ['bent-pins', 1.1, 1.4], ['copper-scrap', -0.9, 1.7], ['iron-spikes', 2.9, -1.8]];
const CRANE: Scene = [['=crane', 0, -0.8], ['chain-drum', 2.3, 0.5], ['ingot-skid', -2.3, 0.6], ['=castings', 1.1, -2.9], ['bolts-and-nuts', 0.2, 1.4]];
const VENTS: Scene = [['basalt-fissure', 0, -0.9], ['slag-vent', -2.2, 0.8, { soft: 1 }], ['slag-vent', 2.2, 0.5, { soft: 1 }], ['heat-crystals', 1.1, -2.9, { soft: 1 }], ['molten-seams', 0.2, 1.4], ['slag-caps', -2.1, -2, { soft: 1 }]];
const SULPHUR: Scene = [['sulphur-crag', 0, -0.8], ['slag-caps', -2.4, 0.6, { soft: 1 }], ['slag-caps', 2.1, 0.9, { soft: 1 }], ['w/scree', -0.5, 1.6], ['brass-ore', 1.2, 1.5], ['w/moss-boulder', -2.5, -1.8]];
const PIPES: Scene = [['cooling-manifold', -1.6, -1], ['pipe-elbow', 0.8, -1.9], ['burst-pipe', 2.4, -0.2], ['quenching-oil', -2.6, 0.8], ['oil-stain', 0.3, 0.9]];
const KILN: Scene = [['=furnace', 0, -1.2], ['ingot-skid', 2.9, 0.1], ['=coal', -2.5, 0.2], ['mould-table', -2.7, -2], ['slag-spill', 0.2, 1.3]];
const COLD: Scene = [['=furnace_cold', 0, -1.2], ['chimney-bricks', 2.2, 0], ['chimney-bricks', -2, 0.6], ['w/thistles', 2.7, -1.3], ['cinder-patch', 0, 1.2], ['w/old-roots', -2.8, -1.4]];
const SHRINE: Scene = [['chained-oak', 0, -0.4], ['w/cairn', -2.5, 0.6], ['=candles', 1.5, 0.7], ['=candles', 2, -0.6], ['w/moss-patch', -0.6, 1.5], ['w/night-moths', 1, -1.6]];
const CRUSHER: Scene = [['ore-crusher', 0, -0.6], ['brass-ore', 2, 0.1], ['brass-ore', 1.5, 1.3], ['scrap-bin', -2.2, 0.3], ['coal-shovels', -1.6, -2], ['soot-tracks', 0.2, 1.7]];
const CROSSING: Scene = [['signal-coil', 0, 0], ['riveted-fence', 2, 0.4], ['kiln-sign', -2, 0.5], ['w/wolf-tracks', 0.6, 1.8]];
/** Rails across open ground: one tile every 1.42 m towards less z, or every 1.12 m of hot ones towards more x. */
const rails = (x: number, z: number, n: number): Put[] => Array.from({ length: n }, (_, i) => ['sleepers', x, Math.round((z - i * 1.42) * 100) / 100, { near: 1 }]);
const lamps = (...q: [number, number][]): Put[] => q.map(([x, z]) => ['=lantern_iron', x, z, { near: 1 }]);
const bollards = (x0: number, x1: number, z: number): Put[] => Array.from({ length: Math.floor((x1 - x0) / 3.2) + 1 }, (_, i) => ['=bollard', x0 + i * 3.2, z, { near: 1 }]);

// ---------------------------------------------------------------- Kiln Alley
/** Over the canal from the pit yard: where the ash goes. Old rails, cold kilns, one warm one, and a tip at the far end big enough to sleep in. */
const PONDS = [[84.6, 198, 3.1], [87.6, 199.6, 2.4], [109, 195.4, 2.6], [63.6, 200.6, 2.3]] as [number, number, number][];
const CINDERS: Wider = {
  ground: { wild: fringe(A, 60, 179, 132, 219, 20, 31), land: glade(A, 60, 179, 132, 219, 5.5, 71).map(f => ({ ...f, cut: PONDS.map(c => ({ c })) })), holes: PONDS.map(c => ({ c: [c[0], c[1], c[2] + 0.5] as [number, number, number] })), floor: [{ r: [45.6, 185.4, 61.6, 188.6], t: P }, { r: [61, 183, 78.6, 192.6], t: F }, ...way(F, 3, [78, 187], [88, 185.6], [96, 185.8]), { r: [95, 181.4, 113.4, 190.6], t: F }, ...way(F, 2.8, [104, 190], [103, 199], [110, 206.4], [116, 207.6]), ...way(G, 2.6, [70, 192], [71.4, 203], [76, 209.6]), ...way(F, 2.6, [76, 209.6], [90, 211.4], [103, 207], [103, 199]), { c: [123, 207.4, 7.3], t: F }] },
  houses: [{ r: [99, 170.8, 106, 176.8], walls: 'stone', roof: 'slate', h: 2.72, up: 2.4, ridge: 'x' }, { r: [107, 170.8, 113.6, 176.8], walls: 'stone', roof: 'iron', h: 2.72, up: 2.4, ridge: 'x' }, { r: [114.6, 171.4, 121.4, 177.4], walls: 'stone', roof: 'slate', h: 2.72, up: 2.4, ridge: 'x' }],
  put: [['foundry/chimney', 126.4, 173.6, { back: 1, soft: 1 }], ...rails(73.4, 192, 7), ...at(COAL, 66, 185.4), ...at(KILN, 99.4, 184.6), ...at(COLD, 108.4, 184.4), ...at(SCRAP, 86, 191), ...at(SMITHS, 92.4, 205), ...at(VENTS, 83.4, 214.8), ...at(SULPHUR, 117, 197), ...at(SHRINE, 124, 185.6), ...at(CRUSHER, 96.4, 215), ...at(BELLS, 108.6, 214.4), ...at(CROSSING, 82, 205.4), ...at(SULPHUR, 63.4, 206.4, true), ...lamps([62.4, 184], [78, 184.2], [96.4, 190], [112.4, 190], [104.8, 197.6], [115.4, 203.8], [72.8, 205.4], [88.8, 209.4])],
  breaks: [...heap(75.6, 185, 'crate', 'barrel'), ...heap(90, 188.4, 'barrel', 'sack', 'barrel'), ...heap(110, 200.4, 'crate', 'crate'), ...heap(68.6, 197, 'sack', 'crate'), ...heap(84, 209, 'barrel', 'crate'), ...heap(118, 192.6, 'crate', 'barrel', 'sack'), ['chest', 63.4, 214.6], ['chest', 126.6, 190.6], ['chest', 101.6, 217]],
  packs: [{ at: [70, 189.4], of: [['bellhand', 1], ['clinker', 4]] }, { at: [84, 188], of: [['hound', 2]] }, { at: [104, 187.4], of: [['stoker', 2], ['bellhand', 1]] }, { at: [72, 199], of: [['flue', 2]] }, { at: [97, 200.4], of: [['bellows', 1], ['clinker', 4]] }, { at: [93, 210.4], of: [['hound', 3]], lead: 'restless' }, { at: [112, 211], of: [['bellhand', 3]] }, { at: [118, 189], of: [['flue', 2], ['stoker', 1]], lead: 'ringing' }, { at: [123, 207.4], of: [['casting', 1], ['bellhand', 2]], lead: 'stubborn' }],
  woods: [grove(60, 179, 132, 219, 1, 7, 0.4, 'slag-barricade', 'cast-wheels', 'iron-spikes', 'pipe-elbow', 'w/moss-boulder')],
  open: [{ r: [58, 177, 134, 221], small: SMALL, ground: LOW, much: 0.4 }], spots: [['cinder-fields', 82, 192, 9], ['the-tip', 121, 206, 9]],
};
/** Below the second hall: coke in heaps, and the sidings it came in on. */
const COKE: Wider = {
  ground: { land: glade(A, 60, 159.4, 99, 175, 4, 73), floor: [...way(F, 2.8, [84, 168], [76, 167.6], [71, 167.2]), { c: [67, 167.2, 5.4], t: F }] },
  put: [...at(COAL, 75.6, 172.4), ...at(SCRAP, 96, 164.4), ...at(CROSSING, 77.4, 162.6), ...at(CRUSHER, 95.4, 171.6), ...lamps([73, 164.6], [72.6, 170])],
  breaks: [...heap(80, 171.4, 'crate', 'barrel', 'crate'), ...heap(91, 166.4, 'sack', 'sack'), ['chest', 62.4, 172.6]],
  packs: [{ at: [78, 167.4], of: [['clinker', 5]] }, { at: [67, 167.2], of: [['stoker', 2], ['hound', 1]], lead: 'clinging' }],
  open: [{ r: [58, 157, 101, 177], small: SMALL, ground: LOW, much: 0.42 }], spots: [['coke-yard', 70, 167, 8]],
};
// ---------------------------------------------------------------- the Hammer Line
/** Behind the way bell: every bell that came out wrong, in rows, mouth down. */
const GRAVE_PONDS = [[160, 152, 2.8], [163, 153.4, 2.2], [176, 142.6, 2.6]] as [number, number, number][];
const BELL_GRAVES: Wider = {
  ground: { wild: fringe(A, 137, 117, 192, 161, 20, 32), land: glade(A, 137, 117, 192, 161, 5, 75).map(f => ({ ...f, cut: GRAVE_PONDS.map(c => ({ c })) })), holes: [...GRAVE_PONDS.map(c => ({ c: [c[0], c[1], c[2] + 0.5] as [number, number, number] })), /* the cut between the way bell and the field */ ...brook(5.4, 11, [134.6, 120], [134.6, 131], [134.8, 139.5], [134.6, 150], [132, 164], [122, 180])], floor: [{ r: [130.4, 137.8, 139.4, 141.2], t: P }, { r: [138.6, 134.4, 152, 145.4], t: F }, ...way(F, 2.8, [151.6, 138], [160, 133.6], [168, 129.4]), { c: [178, 127.6, 7], t: F }, ...way(G, 2.6, [145.6, 145], [147, 152], [155, 156.4], [168, 155.6], [181, 151.6], [184.6, 141], [182, 133])] },
  put: [...at(GRAVES, 159.4, 125.6), ...at(GRAVES, 153, 128.6, true), ...at(GRAVES, 168, 140.4), ...at(GRAVES, 173.4, 149.4, true), ...at(GRAVES, 158.6, 146), ...at(CRANE, 145.6, 138.6), ...at(BELLS, 143.4, 127.6), ...at(SHRINE, 187, 154), ...at(SMITHS, 149, 156.4), ...at(KILN, 186.4, 120.6), ...at(VENTS, 141.8, 152.4), ...at(SCRAP, 172.4, 156.8), ...lamps([139.6, 136], [150.8, 144.2], [161.6, 131.4], [170.4, 124.6], [184.4, 133.6], [153, 153.6], [179.4, 154.4])],
  breaks: [...heap(141, 143.8, 'crate', 'barrel'), ...heap(165.4, 133, 'barrel', 'barrel', 'crate'), ...heap(162, 158, 'sack', 'crate'), ...heap(186, 147.6, 'crate', 'barrel'), ...heap(150.6, 121.6, 'crate', 'sack'), ['chest', 142.4, 121.4], ['chest', 187.6, 158.2], ['chest', 164.6, 147]],
  packs: [{ at: [148, 141.6], of: [['bellhand', 2], ['clinker', 4]] }, { at: [160, 136.4], of: [['rivet', 1], ['stoker', 1]] }, { at: [150, 149.6], of: [['hound', 3]] }, { at: [164, 120.6], of: [['bellows', 1], ['bellhand', 2]], lead: 'ringing' }, { at: [180, 146.6], of: [['rivet', 2]] }, { at: [167, 153], of: [['clinker', 7]] }, { at: [178, 127.6], of: [['casting', 1], ['rivet', 1], ['stoker', 2]], lead: 'stubborn' }],
  woods: [grove(137, 117, 192, 161, 0.9, 7, 0.4, 'slag-barricade', 'w/moss-boulder', 'iron-spikes', 'cast-wheels')],
  open: [{ r: [135, 115, 194, 163], small: ['w/thistles', 'w/nettle-clump', 'brass-ore', 'chimney-bricks', 'w/pale-mushrooms'], ground: ['cinder-patch', 'w/moss-patch', 'bolts-and-nuts', 'w/wolf-tracks'], much: 0.44 }], spots: [['bell-graves', 156, 132, 9], ['last-pour', 177, 128, 8]],
};
/** Under the long hall, over the cut: where the ingots went out, when there were boats. */
const WHARF: Wider = {
  ground: { wild: fringe(A, 192.4, 80, 226, 113, 18, 33), holes: [/* the dock */ { c: [203, 124, 9] }, { c: [214, 127, 8] }, { c: [192, 125, 8] }], land: glade(A, 192.4, 80, 226, 113, 4.6, 77), floor: [{ r: [184.2, 78.6, 194.4, 81.8], t: G }, ...way(F, 3, [193.6, 82], [200, 85], [209, 90]), { r: [203.6, 85, 220.6, 97.4], t: F }, ...way(F, 2.8, [212, 97], [213, 104]), { c: [214, 105.6, 5.6], t: F }, { r: [197, 111.4, 208, 117], t: P }, ...way(G, 2.6, [204, 96.6], [202.4, 104], [202.4, 112])] },
  put: [...at(CRANE, 212, 89.4), ...at(CRANE, 217.4, 94, true), ...at(PIPES, 198.6, 91.6), ...at(COAL, 222, 101.6), ...at(SCRAP, 198.4, 105.4), ...at(SMITHS, 222.6, 86.6), ...at(CROSSING, 200.6, 80.9), ...bollards(198, 207, 116.2), ['=ingots', 206, 87.2, { near: 1 }], ['=ingots', 207.6, 86.9, { near: 1 }], ['=ingots', 205.4, 89.2, { near: 1 }], ['ingot-skid', 205.8, 93.4, { near: 1 }], ['ingot-skid', 208.4, 93.8, { near: 1 }], ...lamps([195.6, 84.6], [203.9, 96.8], [220, 86.2], [209.2, 101.6], [200.4, 111])],
  breaks: [...heap(217.6, 99.4, 'quay/crate', 'quay/barrel', 'quay/crate'), ...heap(206.6, 100.4, 'crate', 'sack'), ...heap(204, 114, 'quay/barrel', 'quay/crate'), ['chest', 223.4, 109.4], ['chest', 198.4, 99]],
  packs: [{ at: [201.6, 88.6], of: [['bellhand', 2], ['rivet', 1]] }, { at: [212.6, 94.6], of: [['clinker', 6]] }, { at: [203.6, 106.6], of: [['hound', 3]], lead: 'restless' }, { at: [221, 96.4], of: [['flue', 2]] }, { at: [214, 105.6], of: [['rivet', 2], ['bellhand', 1]], lead: 'clinging' }],
  open: [{ r: [190, 78, 228, 115], small: SMALL, ground: LOW, much: 0.38 }], spots: [['ingot-wharf', 208, 92, 8]],
};
// ---------------------------------------------------------------- Blackwater Works
/** Past the chained landing: quays that have gone under at every other step, and a captain at the end of them. */
const MOORS = [[246.4, 78, 3.2], [249.6, 80, 2.4], [268, 84, 3], [265.6, 82, 2.3], [248, 97, 2.6], [271, 63, 2.4], [245, 58.6, 2.2], /* and what the quays stand in */ [247.2, 89, 4.3], [252.4, 88.8, 3.8], [268.6, 96.4, 4.2], [272, 97.6, 3.4]] as [number, number, number][];
const MOORINGS: Wider = {
  ground: { wild: fringe(A, 240.4, 47, 277, 119, 20, 34), land: glade(A, 240.4, 47, 277, 119, 5.4, 79).map(f => ({ ...f, cut: MOORS.map(c => ({ c })) })), holes: [...MOORS.map(c => ({ c: [c[0], c[1], c[2] + 0.5] as [number, number, number] })), ...brook(5, 12, [238.6, 40], [238.4, 55], [238.8, 67], [238, 82], [236, 98], [230, 116]), ...brook(5, 9, [290, 70], [281, 80], [283, 96], [280, 112], [268, 127], [250, 126], [236, 130])], floor: [{ r: [235, 65.6, 243, 68.6], t: G }, ...way(F, 2.8, [242, 67], [252, 67.4], [257.4, 73], [258, 86], [256, 97], [257.4, 104]), ...way(G, 2.6, [252, 67.4], [257, 60], [261, 55]), { c: [262, 54, 5.6], t: F }, { c: [258, 108.6, 7.4], t: F }, { r: [243.4, 87.2, 256.8, 90.6], t: P }, { r: [262.6, 94.8, 274.6, 98], t: P }] },
  put: [...at(PIPES, 250, 72.4), ...at(SMITHS, 251.6, 60.4), ...at(CRANE, 266, 74.4), ...at(SULPHUR, 273, 90), ...at(SHRINE, 246, 108.4), ...at(COLD, 268.4, 105.6), ...at(SCRAP, 250.6, 52), ...at(CRUSHER, 272.4, 70.6), ...bollards(244.6, 254, 90.1), ...bollards(264, 274, 97.5), ['=desk', 265.4, 104.4, { near: 1 }], ['=lantern_iron', 264.4, 103.2, { near: 1 }]],
  breaks: [...heap(246.8, 69.6, 'quay/barrel', 'quay/crate'), ...heap(262.4, 79, 'crate', 'barrel', 'crate'), ...heap(245.4, 88.2, 'quay/crate', 'quay/barrel', 'quay/barrel'), ...heap(272.6, 96, 'quay/barrel', 'quay/crate'), ...heap(252, 101.6, 'sack', 'crate'), ...heap(267, 60.6, 'crate', 'barrel'), ['chest', 273.4, 54.4], ['chest', 244.6, 112.6], ['chest', 273, 110.6]],
  packs: [{ at: [250.6, 64.6], of: [['rivet', 1], ['bellhand', 2]] }, { at: [261, 69], of: [['hound', 3]] }, { at: [256, 80], of: [['anchorite', 1], ['clinker', 4]], lead: 'ringing' }, { at: [250, 89], of: [['flue', 2]] }, { at: [263.6, 91], of: [['bellows', 2]] }, { at: [268, 108], of: [['anchorite', 1], ['rivet', 1]] }, { at: [262, 54], of: [['casting', 1], ['bellhand', 2]], lead: 'restless' }, { at: [258, 108.6], of: [['anchorite', 2], ['hound', 2]], lead: 'stubborn' }],
  woods: [grove(240, 47, 277, 119, 1, 7, 0.4, 'slag-barricade', 'w/moss-boulder', 'iron-spikes', 'w/old-roots')],
  open: [{ r: [238, 45, 279, 121], small: ['w/marsh-iris', 'w/nettle-clump', 'chimney-bricks', 'w/thistles', 'brass-ore'], ground: ['oil-stain', 'w/puddle', 'soot-tracks', 'w/moss-patch'], much: 0.44 }], spots: [['drowned-moorings', 255, 76, 9], ['captains-rest', 258, 105, 9]],
};
/** Behind the hoist: ponds where the water is left to clear, with a grating from one to the next. */
const SETTLE = [[172, 22, 3.4], [162.6, 30, 3.2], [161, 19, 2.9], [150.6, 32.6, 2.7], [174.6, 33.6, 2.4]] as [number, number, number][];
const SETTLING: Wider = {
  ground: { wild: fringe(A, 139, 11.6, 183, 38, 16, 35), land: glade(A, 139, 11.6, 183, 38, 4.4, 81).map(f => ({ ...f, cut: SETTLE.map(c => ({ c })) })), holes: SETTLE.map(c => ({ c: [c[0], c[1], c[2] + 0.5] as [number, number, number] })), floor: [...way(G, 2.6, [176, 29], [167.4, 25.6], [156, 25], [149, 22.6]), { c: [146.6, 22, 5.2], t: F }, ...way(G, 2.4, [167.4, 25.6], [167, 16], [156, 14.6])] },
  put: [...at(PIPES, 168.6, 34), ...at(COLD, 154.4, 16.6), ...at(SHRINE, 142.6, 32), ...at(SULPHUR, 178, 17), ...lamps([176.6, 26.4], [158, 22.8], [151.4, 19.2], [168.6, 14.4])],
  breaks: [...heap(156.6, 34.6, 'crate', 'barrel'), ...heap(170.6, 14.2, 'sack', 'barrel', 'crate'), ['chest', 142.4, 14.8], ['chest', 167.4, 29.6]],
  packs: [{ at: [167.4, 19], of: [['hound', 3]] }, { at: [155.6, 27.6], of: [['flue', 2], ['clinker', 3]], lead: 'clinging' }, { at: [146.6, 22], of: [['rivet', 2], ['bellhand', 2]], lead: 'ringing' }],
  open: [{ r: [137, 9, 185, 40], small: ['w/marsh-iris', 'w/thistles', 'chimney-bricks', 'w/nettle-clump', 'w/pale-mushrooms'], ground: ['oil-stain', 'w/puddle', 'w/moss-patch', 'w/scree'], much: 0.46 }], spots: [['settling-ponds', 160, 25, 8]],
};
const worn = (w: Wider, n: number): Wider => ({ ...w, ground: { ...w.ground, floor: ragged(w.ground!.floor as Floor[], n) } });
export const WIDER: Wider[] = ([['sluice1', CINDERS], ['sluice2', COKE], ['casting1', BELL_GRAVES], ['casting2', WHARF], ['mould1', MOORINGS], ['mould1', SETTLING]] as [string, Wider][]).map(([a, w], i) => belong(a, worn(w, 11 + i * 5)));
export const WIDE: number[][] = WIDER.flatMap(w => (w.open ?? []).map(o => o.r));

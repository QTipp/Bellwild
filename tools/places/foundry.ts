// Brasswater. Coal rails run from the landing up Kiln Alley, past the pit mouth, to the Three Stacks. On the Hammer Line the great press beats beside the way bell, a hot rail
// follows the high side of the casting floor, and the bull pours into the pit below it. Blackwater Works shows its wheel door over the last bridge; behind it a broken mill
// and the anchor hoist stand on either side of the Bell Store.
import { widen } from './scenes.ts';
import type { Place, Put } from './types.ts';
import { WIDE, WIDER } from './foundry-wider.ts';
/** The rails: one tile every 1.42 m, which is how long the drawing is. */
const rails: Put[] = Array.from({ length: 24 }, (_, i) => ['sleepers', 17.5, Math.round((191.6 - i * 1.42) * 100) / 100, { near: 1 }]), hot: Put[] = Array.from({ length: 6 }, (_, i) => ['hot-rails', 138.7 + i * 1.12, 90.3, { near: 1, still: 'st:casting2.v2' }]);
export const FOUNDRY: Place = widen({
  key: 'foundry', map: 'foundry', bank: 'ash', sunk: 0.45, around: { t: 'ash', out: 27, canal: 7.4 }, verge: { t: 'ash', r: [1.3, 2.5], much: 0.5 },
  // where the yards had bare walls behind them there are works now: brick halls and sheds, and stacks standing up between
  rows: { walls: 'works', roofs: ['iron', 'slate', 'iron', 'rust'], h: [2.72, 4.9], up: [1.5, 2.4], deep: [5, 6.4], wide: [6, 10.6], tall: ['foundry/chimney', 17], behind: 0.6 },
  districts: {
    'kiln-alley': { areas: ['sluice1', 'sluice2'], at: [44, 153], views: [[19, 191, 'pit-mouth'], [20, 155, 'three-stacks'], [33, 156.6, 'three-stacks']] },
    'hammer-line': { areas: ['casting1', 'casting2'], at: [131, 93], views: [[110, 140, 'titan-press'], [136, 96.4, 'bull-ladle'], [130, 110, 'bull-ladle']] },
    'blackwater-works': { areas: ['mould1', 'foreman'], at: [210, 29], views: [[194.4, 67, 'gate-vault'], [202.6, 66, 'broken-mill'], [203.6, 50, 'anchor-hoist']] },
  },
  ground: { floor: [
    /* the pit yard, and a grating back to the side passage */ { r: [23.6, 180.8, 46.2, 193.6], t: 'foundry' }, { r: [29, 171.2, 32, 181.6], t: 'grate' },
    /* the cold tramway under the stacks, and the siding where the tea trolley stopped */ { r: [32, 160.6, 46, 164.4], t: 'foundry' }, { r: [31.6, 167.2, 41.2, 176.4], t: 'foundry' },
    /* the press yard beside the way bell, with planks up to the casting floor */ { r: [116.4, 133.6, 131, 146.6], t: 'foundry' }, { r: [121, 120.8, 124.2, 133.8], t: 'planks' },
    /* the lower gallery, and the filings yard behind the tank */ { r: [125.8, 113.6, 136.4, 125], t: 'foundry' }, { r: [149.6, 99, 161, 110.6], t: 'foundry' }, { r: [147.8, 102.6, 150, 106.8], t: 'grate' },
    /* the pouring pit, joined to the pipe gallery */ { r: [134, 98.4, 148.4, 113.4], t: 'foundry' }, { r: [132.2, 104.4, 134.2, 107.6], t: 'grate' },
    /* the vault's step, the mill yard, the hoist yard and its way round */ { r: [190, 55.2, 200.2, 63.3], t: 'foundry' }, { r: [207.5, 60.4, 221.6, 72.6], t: 'foundry' }, { r: [207.3, 43.8, 220.6, 56.6], t: 'foundry' }, { r: [217.6, 42.4, 224.6, 46.6], t: 'grate' },
    /* the captain's basin beside the hoist, the chained landing below it, and the settling pool */ { c: [230.4, 52.2, 6.9], t: 'foundry' }, { r: [219.8, 50, 225.6, 54], t: 'grate' }, { r: [225, 61.8, 235.6, 72.6], t: 'foundry' }, { r: [220.8, 64.6, 226, 68.6], t: 'grate' }, { c: [181.4, 31.6, 6.6], t: 'foundry' }, { r: [186.6, 29.6, 191.4, 33.8], t: 'grate' },
  ], plinths: [/* the far works */ [97.4, 148.6, 106.4, 151.6, -0.1], /* beside the boat home */ [257.4, 28.4, 263, 32, -0.1]] },
  /* each well away from the landing and from one another */ sites: { kilnfather: [123, 207.4, 6, 'sluice1'], grate: [67, 167.2, 4.4, 'sluice2'], coalwyrm: [72, 212, 5.8, 'sluice1'], presslord: [178, 127.6, 5.5, 'casting1'], tongsmith: [214, 105.6, 4.4, 'casting2'], magnet: [155.3, 104.8, 5.6], undertow: [258, 108.6, 6.2, 'mould1'], chainman: [262, 54, 4.5, 'mould1'], ballast: [146.6, 22, 4.6, 'mould1'] },
  packs: [/* one Anchorite by the mill wheel, and another under the hoist */ { at: [211.4, 69.4], of: [['anchorite', 1], ['bellhand', 2]] }, { at: [212, 46.8], of: [['anchorite', 1], ['hound', 2]], lead: 'stubborn' }, /* the pit yard */ { at: [29, 191], of: [['bellhand', 1], ['flue', 1]] }],
  houses: [/* the casting house over the Bell Mould */ { r: [236.4, -3.4, 245.6, 3], walls: 'works', roof: 'iron', h: 4.9, up: 2.4, attic: 0, chimney: 0 }, { r: [246, -4.2, 256.4, 2.4], walls: 'works', roof: 'slate', h: 4.9, up: 2.6, attic: 0, chimney: 0, ridge: 'z' }, { r: [256.8, -3, 266, 3.2], walls: 'works', roof: 'iron', h: 4.9, up: 2.2, attic: 0, chimney: 0 }, { r: [225.6, 4, 231.6, 12.6], walls: 'works', roof: 'rust', h: 2.72, up: 2, attic: 0, chimney: 0, ridge: 'z' }],
  woods: [/* what a works throws out, along the edges of its yards */ { on: { r: [-20, -14, 300, 232] }, per: 11, of: ['scrap-bin', 'clinker-tub', 'brass-ore', 'chimney-bricks', 'iron-spikes', 'copper-scrap', 'slag-caps', 'cast-wheels', 'chain-drum', 'coal-shovels', 'ingot-skid', 'w/small-boulder', 'w/moss-boulder', 'pipe-elbow', 'heat-crystals'], by: 9, off: 1.1, apart: 11, not: WIDE }, { on: { r: [-20, -14, 300, 232] }, per: 0.55, of: ['=lantern_iron'], by: 5, off: 1.3, apart: 13, not: WIDE }],
  put: [
    // ---- the skyline
    ['foundry/chimney', 234.4, -1.6, { back: 1, soft: 1 }], ['foundry/chimney', 268.4, -0.6, { back: 1, soft: 1 }],
    // ---- Kiln Alley
    ...rails, ['pit-mouth', 28.9, 185.6], ['ore-trolley', 17.6, 178.6], ['three-stacks', 28.4, 150.9], ['basalt-fissure', 44.7, 181.5], ['w/cave-mouth', 33.6, 182.2], ['kiln-sign', 21.6, 189.4], ['coal-shovels', 24.9, 183], ['slag-caps', 25.4, 191.9], ['scrap-bin', 30.6, 192.2], ['slag-vent', 31.9, 189.3], ['cinder-patch', 27.6, 189.4], ['soot-tracks', 20.6, 183.6], ['soot-tracks', 30.4, 176.4], ['steam-stack', 50.4, 149.9], ['signal-coil', 21.9, 157.2, { still: 'st:sluice2.v1' }], ['cinder-patch', 30.9, 155.4], ['clinker-tub', 15.2, 158.4], ['brass-ore', 27.4, 192.3], ['w/scree', 45, 192.4],
    ['scrap-bin', 92.6, 133.6], ['coal-shovels', 73.4, 132.2], ['slag-caps', 81.9, 155.2], ['signal-coil', 69.8, 148.4, { still: 'st:sluice2.v1' }], ['signal-coil', 91.7, 150.5, { still: 'st:sluice2.v1', near: 1 }], ['slag-vent', 88, 133.4, { still: 'st:sluice2.v1' }], ['steam-stack', 68.6, 131.8], ['cinder-patch', 80.6, 149.6], ['soot-tracks', 86.9, 146.4],
    ['hot-rails', 99.2, 150.2, { near: 1 }], ['hot-rails', 101.6, 150.2, { near: 1 }], ['hot-rails', 104, 150.2, { near: 1 }],
    // ---- the Hammer Line
    ['titan-press', 123, 139.6], ['bull-ladle', 141.2, 108.4], ['counterpressure-tank', 145.7, 101.4], ['chained-oak', 137.2, 101.6], ...hot, ['rocker-hammer', 119.2, 145.2, { still: 'st:casting2.v2' }], ['anvil-block', 128.6, 136.4], ['rivet-bucket', 129.4, 143.9], ['ingot-skid', 126.4, 145.6], ['iron-shavings', 125.4, 142.6], ['riveted-fence', 130.6, 140.2], ['quenching-oil', 118, 135], ['bolts-and-nuts', 120.4, 142.6],
    ['cooling-manifold', 134.9, 112.6], ['pipe-elbow', 147.5, 106.4], ['slag-spill', 138.2, 111.4], ['heat-crystals', 136, 109.4], ['flying-embers', 139.2, 106.6], ['burst-pipe', 131.9, 102.4], ['copper-scrap', 147.3, 111.9], ['iron-shavings', 142.6, 104.2], ['w/moss-boulder', 146.9, 99.6, { soft: 1 }],
    ['anvil-block', 153.2, 78.9], ['rivet-bucket', 166.6, 60.2], ['ingot-skid', 152.7, 86.6], ['riveted-fence', 147.8, 108.9], ['rocker-hammer', 186, 64.4, { still: 'st:casting2.v2' }], ['pipe-elbow', 152.6, 66.2], ['burst-pipe', 171.4, 59.8], ['cooling-manifold', 160.4, 86.2], ['bolts-and-nuts', 158.6, 80.6], ['slag-spill', 169.4, 73.9], ['flying-embers', 178.6, 63.4, { still: 'st:casting2.v2' }], ['w/campfire', 155.6, 82.4], ['copper-scrap', 183.9, 80.4], ['heat-crystals', 170.3, 76.7],
    // ---- Blackwater Works
    ['gate-vault', 194.8, 58.8], ['broken-mill', 214.4, 64.2], ['anchor-hoist', 213.8, 50.2], ['sulphur-crag', 219.2, 70], ['mould-table', 210, 71.2], ['cast-wheels', 198.9, 62.3], ['chain-drum', 191.4, 62.2], ['molten-seams', 211.9, 68.2], ['oil-stain', 205.4, 63.2], ['forge-pennant', 208.6, 61.6], ['slag-barricade', 215.6, 71.4], ['w/old-roots', 220.3, 62.4], ['iron-spikes', 217.6, 66.9], ['w/thistles', 210.4, 62.6], ['w/wolf-tracks', 213, 69.6],
    ['ore-crusher', 219.2, 54.6], ['safety-cage', 209, 55.4], ['chain-drum', 218.9, 49.4], ['oil-stain', 211.4, 54.2], ['bent-pins', 210, 46], ['cast-wheels', 216, 45.2], ['forge-pennant', 223.8, 45.6], ['mould-table', 229.4, 40.6], ['safety-cage', 192.2, 24.6], ['slag-barricade', 192.6, 54.5], ['ore-crusher', 203.4, 24.6], ['molten-seams', 212.6, 24.2], ['iron-spikes', 191.4, 27.2],
    ['mould-table', 260.4, 30.2, { when: 'clear:foreman', soft: 1 }], ['cast-wheels', 258.6, 30.9, { soft: 1 }],
  ],
  quiet: [[250.5, 20.5, 9.4], [28, 188, 4], [195, 59, 5]],
}, ...WIDER);

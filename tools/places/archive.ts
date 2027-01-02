// The Drowned Archive. The diving bell lands beneath a dome with its telescope still pointed at the sky; a dry balcony runs on past it to the aquarium and back over planks.
// The Scriptorium is framed by a portal full of coral, with the pavilion's dry terrace beside it. A skiff that never got home lies below the Hall of Names, and the Witness
// Book stands open behind the register.
import { widen } from './scenes.ts';
import type { Place } from './types.ts';
import { WIDE, WIDER } from './archive-wider.ts';
export const ARCHIVE: Place = widen({
  key: 'archive', map: 'archive', bank: 'sand', sunk: 0.42, around: { t: 'sand', out: 27, canal: 8.4, pools: { r: [2.6, 5.4], much: 0.62 } },
  // book halls on every side, green-leaded and lit, with drowned spires behind them
  rows: { walls: 'stacks', roofs: ['lead', 'slate', 'lead', 'green'], h: [2.86, 4.94], up: [1.9, 2.8], deep: [5, 6.4], wide: [6.4, 11], tall: ['archive/drowned-spire', 20], behind: 0.55 },
  districts: {
    'star-gallery': { areas: ['stacks1', 'stacks2'], at: [37, 165], views: [[24.5, 200, 'eye-of-the-tide'], [42.4, 196.6, 'eye-of-the-tide'], [24.5, 200, 'nautilus-dais'], [37.4, 194, 'moon-tank']] },
    'drowned-stacks': { areas: ['script1', 'script2'], at: [115, 98], views: [[106, 132, 'coral-portal'], [105.8, 118, 'coral-portal'], [112, 112, 'vellum-pavilion'], [149, 81, 'index-drawers']] },
    'tidal-vault': { areas: ['index1', 'index'], at: [212, 30], views: [[194, 59, 'lost-skiff'], [194, 42.6, 'song-fountain'], [254, 15.6, 'witness-book']] },
  },
  ground: { floor: [
    /* the landing filled out, the balcony, and planks on to the little island */ { r: [26.6, 192.8, 31.9, 198.3], t: 'archive' }, { r: [31.5, 188.4, 47, 198.8], t: 'archive' }, { r: [40.4, 198.6, 44, 200.3], t: 'planks' },
    /* the bay beside the long aisle, and the low path down to it; the aquarium stairs; the low landing */ { r: [27.5, 170, 37.8, 184.4], t: 'archive' }, { r: [33, 182.4, 37.8, 189.6], t: 'archive' }, { r: [48, 185, 59, 196], t: 'archive' }, { r: [46.5, 188.6, 49, 192.4], t: 'planks' }, { c: [56.5, 206, 6.6], t: 'archive' }, { r: [46.6, 204, 51, 208], t: 'planks' },
    /* the portal's step, and the pavilion's terrace below the desks */ { r: [107.6, 121, 121, 129], t: 'archive' }, { r: [111.4, 109.8, 136, 121.2], t: 'archive' },
    /* the low book stair, round behind the pavilion; the drawer alcove; the forgotten shelf */ { r: [120.6, 122.6, 136, 126.6], t: 'planks' }, { r: [131.8, 120.8, 136, 123], t: 'planks' }, { r: [132.6, 71, 143.4, 82], t: 'archive' }, { r: [142.6, 70.6, 145.8, 74.4], t: 'planks' }, { r: [166.6, 68.4, 179, 80.8], t: 'archive' }, { r: [164.6, 72.6, 167.4, 76.6], t: 'planks' },
    /* where the skiff lies, and the fountain court */ { r: [199.4, 52.8, 212.4, 63.2], t: 'archive' }, { r: [197.8, 37.8, 213.4, 49.4], t: 'archive' },
    /* the outer mooring, the diver's ledge, and the overflow */ { c: [221.6, 59.8, 6.9], t: 'archive' }, { r: [211.8, 56.4, 215.6, 60.4], t: 'planks' }, { r: [216.4, 39, 227, 50], t: 'archive' }, { r: [212.6, 42.4, 217.4, 46.4], t: 'planks' }, { c: [178.4, 35, 6.5], t: 'archive' }, { r: [183.6, 33, 188, 37], t: 'planks' },
  ], uncut: [[29.2, 195.6], [29.2, 172]], plinths: [/* the Witness Book's dais */ [246.9, 5.6, 252.3, 10.6, -0.1]] },
  /* each well away from the landing and from one another */ sites: { atlas: [120, 213.4, 6, 'stacks1'], stargazer: [122.6, 160.6, 4.5, 'stacks2'], moonray: [76, 180.4, 5.8, 'stacks1'], binder: [191.4, 140.6, 5.8, 'script1'], eraser: [220.4, 94.4, 4.5, 'script2'], palimpsest: [172.8, 74.6, 5.8], admiral: [254.6, 95, 6.2, 'index1'], diver: [284.4, 55.4, 4.5, 'index1'], siren: [143.4, 20.6, 5.6, 'index1'] },
  packs: [/* the first Star Nautilus hangs by itself over the low path */ { at: [35.4, 181], of: [['nautilus', 1]] }, { at: [23.6, 163.8], of: [['nautilus', 1], ['clerk', 2]] }, /* leaves loose on the book stair */ { at: [130, 124.6], of: [['folio', 2], ['clerk', 1]] }, /* by the skiff */ { at: [203.4, 55.6], of: [['widow', 1], ['silverfish', 4]] }],
  houses: [/* the reading halls round the Register */ { r: [243, -3.6, 251.4, 2.6], walls: 'stacks', roof: 'lead', h: 4.94, up: 2.6, attic: 0, chimney: 0 }, { r: [252, -4.4, 261, 2], walls: 'stacks', roof: 'slate', h: 4.94, up: 2.9, attic: 0, chimney: 0, ridge: 'z' }, { r: [261.6, -3.4, 271, 2.8], walls: 'stacks', roof: 'lead', h: 4.94, up: 2.4, attic: 0, chimney: 0 }],
  woods: [/* what the sea has brought in, and what it has left standing */ { on: { r: [-20, -14, 306, 244] }, per: 10, of: ['ribbon-kelp', 'pearl-clam', 'violet-fan', 'anemones', 'azure-crystal', 'tube-sponges', 'ink-pots', 'oyster-breakwater', 'flooded-books', 'w/small-boulder', 'deep-sea-coral', 'open-coffer', 'kelp-bed', 'tangled-anchor'], by: 9, off: 1, apart: 11, not: WIDE }, { on: { r: [-20, -14, 306, 244] }, per: 0.5, of: ['=lamp_brass', 'mooncaps', 'pearl-reef'], by: 6, off: 1.4, apart: 14, not: WIDE }],
  put: [
    // ---- the skyline
    ['archive/drowned-spire', 240, -1.4, { back: 1, soft: 1 }], ['archive/drowned-spire', 236, 3.4, { back: 1, soft: 1 }],
    // ---- the Star Gallery
    ['eye-of-the-tide', 35, 193.4], ['moon-tank', 44.4, 190.6], ['nautilus-dais', 29.4, 194.6], ['kelp-bed', 45.4, 197.2],
    ['prism-orb', 39.8, 197.6], ['specimen-jars', 40.6, 189.6], ['chart-tubes', 32.5, 190.1], ['fossil-stand', 46.2, 193.9], ['deep-sea-coral', 32.4, 197.9], ['tidal-stain', 41.6, 194], ['glass-shards', 38.3, 190.3], ['moon-jellies', 49, 193.2], ['moon-jellies', 12.6, 196.6], ['rising-bubbles', 48.8, 187.6], ['w/glowcaps', 46.4, 189], ['specimen-box', 42.6, 189.3], ['azure-crystal', 31.3, 197.4],
    ['rising-bubbles', 23.4, 208.6, { when: 'clear:stacks2', near: 1 }], ['w/glowcaps', 26.9, 206.9, { when: 'clear:stacks2' }],
    ['specimen-cabinet', 20.2, 168.4], ['chart-tubes', 44.8, 161.2], ['deep-sea-coral', 33.9, 170], ['fossil-stand', 26.2, 186.2], ['tidal-stain', 46.4, 166], ['glass-shards', 35.6, 173.2], ['ribbon-kelp', 48.6, 170.2], ['violet-fan', 55, 167.2], ['prism-orb', 47.6, 160.6],
    ['specimen-cabinet', 60, 154.8], ['specimen-jars', 84.2, 145.4], ['fossil-stand', 66.9, 127.4], ['deep-sea-coral', 74.6, 142.4], ['chart-tubes', 91.6, 128], ['prism-orb', 90.1, 144.6], ['tidal-stain', 76.4, 138.4], ['glass-shards', 64.6, 139.6], ['moon-jellies', 77, 147.8], ['ribbon-kelp', 87.2, 151],
    // ---- the Drowned Stacks
    ['coral-portal', 114, 125.4], ['vellum-pavilion', 129, 115.4], ['index-drawers', 145.9, 78.4], ['mooncaps', 134.2, 119.6],
    ['stacks-sign', 110.9, 129.1], ['cloister-rail', 124.4, 121.4], ['quill-stand', 126.2, 111.2], ['sealed-scrolls', 125.6, 119], ['tidal-lectern', 133, 117.4], ['flooded-books', 119.6, 127.6], ['book-planks', 117.6, 124.3], ['chalk-runes', 110.2, 122.6], ['waterlogged-pages', 130.4, 119.2], ['tube-sponges', 109.2, 127.9], ['ink-pots', 133.6, 112], ['tide-wheel', 120.2, 122.3], ['tide-streamer', 112.1, 111.4], ['w/night-moths', 127.6, 118.9],
    ['flying-folios', 130.9, 90.2, { still: 'st:script1.d0', near: 1 }], ['flying-folios', 106.3, 90.2, { still: 'st:script1.d1', near: 1 }], ['flying-folios', 116.5, 90.2, { still: 'st:script1.d2', near: 1 }], ['waterlogged-pages', 126.9, 94.4], ['waterlogged-pages', 110.9, 94.3], ['quill-stand', 100.1, 90.6], ['chalk-runes', 118.6, 97.4],
    ['sealed-scrolls', 145, 53.8], ['quill-stand', 151.6, 83.4], ['flooded-books', 153.3, 56.8], ['stacks-sign', 148.2, 84], ['cloister-rail', 158, 65.4], ['tidal-lectern', 177.6, 53.6], ['tide-streamer', 165.2, 65.6], ['book-planks', 149.2, 71.4], ['waterlogged-pages', 168.6, 58.4], ['tube-sponges', 165.4, 76.8], ['w/stump-shelf', 155.6, 77.4], ['w/nettle-clump', 146, 83.6], ['w/night-moths', 158.8, 67.6],
    // ---- the Tidal Vault
    ['lost-skiff', 205.4, 57.4], ['song-fountain', 206.2, 44.4], ['witness-book', 249.7, 8.3, { soft: 1 }], ['pearl-reef', 210.4, 61],
    ['tangled-anchor', 201.6, 54.2], ['oyster-breakwater', 211.2, 54], ['lost-pearls', 208.6, 59], ['wet-footsteps', 200.4, 59.8], ['pearl-clam', 203, 61.9], ['anemones', 211.4, 57.6], ['open-coffer', 206.6, 61.9], ['w/spring', 210.9, 47.9],
    ['listening-pool', 200.4, 47.2, { still: 'clear:index' }], ['tidal-siphon', 199, 39.8], ['oyster-breakwater', 212.6, 44.6, { near: 1 }], ['ghost-censer', 204.6, 48.4], ['dispatch-cases', 188, 27.2], ['ink-spill', 202.9, 41.2], ['open-coffer', 236.5, 37.3], ['tidal-siphon', 236.1, 24], ['dispatch-cases', 215.6, 23.9], ['lost-pearls', 224.9, 34.6], ['wet-footsteps', 192.4, 49.6], ['tangled-anchor', 231.2, 36.4], ['listening-pool', 219.1, 36, { still: 'clear:index' }], ['ink-spill', 241.2, 29.4], ['w/moss-patch', 196.6, 61.2], ['w/red-toadstools', 199, 46.4],
  ],
  quiet: [[257.2, 20.8, 9.5], [121, 116, 5], [40, 194, 4]],
}, ...WIDER);

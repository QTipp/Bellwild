// The Crown Tower. Yesterday's rain falls on the Carillon: its steeple stands on a bastion of its own off the first landing, and the rose window burns above the turn of the
// stair. Between the griffins and the bronze king's fallen head the way climbs into Crown Court, where the throne is empty. On the Astronomer's Walk the orrery and the
// broken hour come before the gold landing, and the last stair turns beside the hatch.
import { widen } from './scenes.ts';
import type { Place } from './types.ts';
import { WIDER } from './crown-wider.ts';
type Rect = [number, number, number, number];
/** The lawns between the galleries, by neighbourhood. They lie under the older paths. */
const LAWNS: Record<'carillon' | 'court' | 'walk', Rect[]> = { carillon: [[6.4, 199.2, 17.4, 211.2], [28.2, 201.4, 52.4, 216.4], [69.8, 169.4, 94, 184.4]], court: [[89.4, 120.4, 100.4, 132.8], [114.6, 123, 130.4, 145.8], [152.8, 91, 167.8, 97.8], [151, 103.2, 170.8, 118.4]], walk: [[171.4, 46.6, 182.2, 58.8], [196.2, 51, 214, 76.2]] };
/** Flower beds, and what each is planted with. */
const BEDS: [string, Rect][] = [
  ['dawn-lilies', [46, 203.75, 51.5, 205.5]], ['royal-roses', [46, 210.5, 51.5, 212.25]], ['dawn-lilies', [72, 171.5, 76, 173.25]], ['royal-roses', [78.5, 171.5, 82.5, 173.25]], ['dawn-lilies', [84.5, 181, 91.5, 182.75]], ['royal-roses', [7, 209, 11, 210.5]],
  ['royal-roses', [116, 141.75, 118.75, 144.5]], ['dawn-lilies', [126.5, 141.75, 129.25, 144.5]], ['royal-roses', [126.5, 135.75, 129.25, 140.5]], ['royal-roses', [154.25, 92.75, 158, 96.5]], ['royal-roses', [162.75, 92.75, 166.5, 96.5]], ['royal-roses', [90, 129.5, 91.75, 132.25]], ['dawn-lilies', [156, 103.75, 158, 107.5]],
  ['golden-fern', [197.75, 70.5, 201.75, 74.25]], ['moon-grass', [210.9, 53.25, 212.25, 62.5]], ['golden-fern', [172, 56.25, 176, 58.25]],
];
export const TOWER: Place = widen({
  key: 'crown-tower', map: 'tower',
  // halls where there were bare walls, and the lower ward at the foot of the ramparts
  rows: { walls: 'crown', roofs: ['green', 'slate', 'green', 'lead'], h: [2.9, 4.96], up: [2, 3], deep: [5, 6.2], wide: [6.2, 10.6], tall: ['crown-tower/turret', 19], behind: 0.5, base: 9 },
  below: { walls: 'crown', roofs: ['green', 'green', 'slate', 'lead'], much: 0.72, turret: 'crown-tower/turret' },
  districts: {
    carillon: { areas: ['dawn3a', 'dawn3b'], at: [25, 204], views: [[21, 206.2, 'singing-steeple'], [20.6, 199, 'singing-steeple'], [56, 195, 'rose-window'], [66, 171.4, 'king-organ']] },
    'crown-court': { areas: ['dawn2a', 'dawn2b'], at: [108, 140], views: [[105, 158.6, 'guardian-griffins'], [106, 160, 'fallen-king'], [126, 116, 'empty-throne']] },
    'astronomers-walk': { areas: ['dawn1a', 'belfry', 'hatch'], at: [204, 44], views: [[186, 53, 'great-orrery'], [185, 48, 'great-orrery'], [187, 83, 'broken-hour'], [260, 29, 'last-stair']] },
  },
  // one castle on one terrace: between the galleries lie lawns and courts at their own level, and only the outside of it all drops to the lower ward
  sunk: 9, fill: { t: 'lawn', of: ['royal-roses', 'dawn-lilies', 'w/lupins', 'golden-fern', 'w/foxgloves', 'moon-grass'], stand: ['court-cypress', 'sun-laurel'] }, bank: 'grass', around: { t: 'grass', out: 34, canal: 0 },
  ground: { under: [
    /* the steeple's garden, the carillon garth, and the lawn below the rain gallery */ ...LAWNS.carillon.map(r => ({ r, t: 'lawn' })), /* the old striker's yard under it, and the still lawn below the rose window */ { r: [6.4, 211, 17.6, 221.6], t: 'tower' }, { r: [69.6, 184, 83.4, 198.2], t: 'lawn' }, { r: [55.8, 184, 69.8, 198], t: 'tower' }, /* beside the red carpets, where one flight ends and the next begins */ { r: [17.2, 201.4, 31.6, 208.4], t: 'tower' }, { r: [100.2, 123, 114.8, 130], t: 'tower' }, { r: [182, 51, 196.4, 54.8], t: 'tower' },
    /* the white rose's garden, the coronation garden, the rose walk and the cypress lawns */ ...LAWNS.court.map(r => ({ r, t: 'lawn' })), /* one broad court before the griffins and the king, and the end of the Lamplit Gallery */ { r: [95.4, 150.8, 130.4, 161.4], t: 'tower' }, { r: [114.6, 145.6, 130.4, 151], t: 'tower' }, { r: [100.8, 161, 120, 167.2], t: 'tower', of: 'dawn2a' }, { r: [167.4, 91, 177.2, 103.4], t: 'tower' },
    /* the servants' stair round the audience hall, the griffin's gate, and the fool's lawn */ { r: [129.4, 122.4, 135.6, 131.6], t: 'tower' }, { r: [130, 150.6, 142, 161.4], t: 'tower', of: 'dawn2a' }, { r: [101.4, 166.8, 114.8, 179.8], t: 'lawn', of: 'dawn2a' },
    /* the orrery's garden and the gold garden */ ...LAWNS.walk.map(r => ({ r, t: 'lawn' })), /* the observatory's balcony, the pendulum's court, and the lawn of the black sun */ { r: [167.4, 31.6, 181.8, 45.8], t: 'tower', of: 'dawn1a' }, { r: [171.4, 44.8, 182.6, 47], t: 'tower', of: 'dawn1a' }, { r: [194, 78.2, 206.8, 89.6], t: 'tower', of: 'dawn1a' }, { r: [213.6, 57.6, 226.8, 70.4], t: 'lawn', of: 'dawn1a' }, /* the ledge of the broken hour, and beside the hatch */ { r: [180, 73.4, 194.2, 88.8], t: 'tower', of: 'dawn1a' }, { r: [192.6, 73.4, 196.4, 76.2], t: 'tower', of: 'dawn1a' }, { r: [257.2, 21.8, 271.2, 32.4], t: 'tower' },
  ], floor: [
    /* the steeple's round, and the way out to it */ { c: [12.2, 204.8, 4.4], t: 'tower' }, { r: [15.4, 203, 21, 206.8], t: 'tower' }, /* two ways on to the round terrace, and one across the garth */ { r: [31.2, 206.5, 35.4, 209.5], t: 'tower' }, { r: [37.25, 201.2, 40.25, 204.4], t: 'tower' }, { r: [42, 206.75, 52.5, 209.25], t: 'tower' },
    /* the white rose, and the way out to it */ { c: [95.2, 126.6, 4.2], t: 'tower' }, { r: [98, 124.6, 104, 128.2], t: 'tower' }, /* the fountain's round in the coronation garden, and its paths */ { c: [122.4, 138.2, 3.6], t: 'tower' }, { r: [114.4, 137, 119.8, 139.5], t: 'tower' }, { r: [121.25, 133, 123.75, 135.4], t: 'tower' }, { r: [121.25, 141, 123.75, 146], t: 'tower' },
    /* stepping through the rose walk */ { r: [159.25, 91, 161.5, 97.8], t: 'tower' }, /* the orrery's round, its way out, and a path through the gold garden */ { c: [177, 52.8, 4.4], t: 'tower' }, { r: [179.6, 51.4, 184.6, 54.2], t: 'tower' }, { r: [196.2, 66.5, 204, 69], t: 'tower' },
    /* flower beds */ ...BEDS.map(([, r]) => ({ r, t: 'loam' })),
  ], plinths: [/* ground between two areas that only the gate joins: hedged off */ [52.2, 183.8, 56, 192.2, 0, 'lawn'], [93.8, 150.8, 95.6, 159.2, 0, 'lawn'], [135.6, 105.4, 145.2, 113.8, 0, 'lawn'], [177, 74, 180.2, 80.8, 0, 'lawn'], [93.8, 164.4, 101, 167.2, 0, 'lawn'], [177, 86.4, 180.2, 88.8, 0, 'lawn'], /* the sunk garden that the little stair goes over */ [93.6, 168, 101.8, 185, -1.15, 'loam'], /* and beside the two ways that only open once somebody has been sent off duty: the griffin's gallery, and the passage under the grille */ [130.3, 131.5, 131.8, 150.7, 0, 'lawn'], [194, 76.1, 203.3, 78.3, 0, 'lawn'], /* and the bell's own garden, behind its ring */ [231.6, 21.4, 257.3, 36.4, -0.12, 'lawn'], [225.1, 30.8, 237.4, 42.1, -0.12, 'lawn']] },
  /* each well away from every landing and from one another */ sites: { cantor: [133, 200, 5.9, 'dawn3b'], clapper: [111, 239, 4.5, 'dawn3a'], hush: [65.4, 245.6, 5.7, 'dawn3a'], usurper: [199, 168, 5.9, 'dawn2a'], griffin: [228.4, 108, 4.7, 'dawn2b'], jester: [168, 152, 5.7, 'dawn2a'], meridian: [122.8, 38.9, 6.2, 'dawn1a'], pendulum: [290, 61, 4.6, 'dawn1a'], eclipse: [239.6, 79.8, 5.7, 'dawn1a'] },
  houses: [/* halls behind the Belfry */ { r: [231.9, 14.8, 240.9, 21.2], walls: 'crown', roof: 'green', h: 4.96, up: 2.6, attic: 0, chimney: 0, dip: 0, base: 9 }, { r: [241.1, 14.2, 249.7, 21.2], walls: 'crown', roof: 'slate', h: 4.96, up: 2.8, attic: 0, chimney: 0, ridge: 'z', dip: 0, base: 9 }, { r: [249.9, 15, 256.9, 21.2], walls: 'crown', roof: 'lead', h: 4.96, up: 2.3, attic: 0, chimney: 0, dip: 0, base: 9 }, { r: [225.3, 21.2, 231.5, 30.6], walls: 'crown', roof: 'green', h: 2.9, up: 2.3, attic: 0, chimney: 0, ridge: 'z', dip: 0, base: 9 }],
  hedges: [
    /* round the four pieces of ground nobody walks on */ [55.3, 184.4, 55.3, 191.6], [52.9, 189.4, 52.9, 191.6], [95, 151.4, 95, 158.4], [94.2, 154.2, 94.2, 158.4], [136.4, 112.9, 144.4, 112.9], [144.4, 106.2, 144.4, 112.4], [136.4, 110.6, 136.4, 112.4], [177.6, 75.4, 177.6, 80], [179.6, 74.6, 179.6, 80], [178.2, 80.2, 179, 80.2], [94.6, 165.2, 100.4, 165.2], [177.6, 87.2, 179.6, 87.2], [131.05, 132.4, 131.05, 149.8], [195, 77.2, 202.4, 77.2],
    /* the garth */ [46.2, 203, 51.2, 203], [46.2, 213, 51.2, 213], [33.6, 215.2, 41.4, 215.2],
    /* under the rain gallery */ [72, 170.9, 76, 170.9], [78.4, 170.9, 82.4, 170.9], [72, 183.2, 80.4, 183.2], [84.4, 180.4, 91.6, 180.4],
    /* the coronation garden, in quarters */ [116, 135.2, 118.8, 135.2], [126.4, 135.2, 129, 135.2], [116, 141.2, 118.8, 141.2], [126.4, 141.2, 129, 141.2], 
    /* the rose walk */ [154.2, 92, 158, 92], [162.8, 92, 166.6, 92],
    /* the cypress lawns */ [152.1, 106.6, 152.1, 116.6], /* open to the griffins' lawns */ [169.9, 105.2, 169.9, 109.4], [169.9, 114.2, 169.9, 116.6],
    /* the gold garden */ [197.6, 74.9, 201.8, 74.9], [212.9, 53, 212.9, 58.8], [198.2, 65, 204.4, 65],
  ],
  packs: [
    { at: [48.6, 207.9], of: [['hourling', 6], ['toller', 1]] }, { at: [77.2, 176.8], of: [['spout', 2], ['toller', 1], ['bellbat', 1]], lead: 'ringing' }, { at: [88.4, 158.2], of: [['spout', 1], ['toller', 2]] }, /* the first Hollow Regent keeps the long gallery by himself */ { at: [106.8, 129.6], of: [['regent', 1]] }, { at: [117.6, 131], of: [['roper', 2], ['toller', 2]] }, { at: [160.4, 94.4], of: [['hourling', 6]] }, { at: [167.4, 111], of: [['regent', 1], ['bellbat', 2]] }, { at: [200.2, 70.8], of: [['sexton', 1], ['toller', 3]], lead: 'stubborn' }, { at: [204.4, 62.2], of: [['seraph', 2], ['roper', 1]] },
  ],
  woods: [
    /* the beds, each planted in rows */ ...BEDS.map(([k, r]) => ({ on: { r }, per: 1, rows: [0.92, 0.74] as [number, number], of: [k], apart: 0.6, off: 0.1 })),
    /* what grows by itself on the lawns */ ...(['carillon', 'court', 'walk'] as const).flatMap(d => LAWNS[d].map(r => ({ on: { r }, per: 15, of: { carillon: ['dawn-lilies', 'w/bluebells', 'w/meadow-daisies', 'dawn-lilies', 'w/fern-bank'], court: ['royal-roses', 'w/lupins', 'w/meadow-daisies', 'royal-roses', 'w/foxgloves'], walk: ['golden-fern', 'moon-grass', 'w/barley-clump', 'golden-fern', 'w/lupins'] }[d], apart: 3.2, off: 0.5 }))),
    /* the sunk garden under the little stair, planted in rows */ ...([['moon-grass', 168.6, 175.4], ['royal-roses', 179, 184.4]] as const).map(([k, z0, z1]) => ({ on: { r: [94.3, z0, 101, z1] as [number, number, number, number] }, per: 1, rows: [1, 0.86] as [number, number], of: [k], apart: 0.7, off: -2, low: 1 as const })),
    /* and the trees of the lower ward */ { on: { r: [-34, -34, 320, 270] }, per: 0.8, of: ['w/birch-copse', 'w/coppice', 'w/windbreak-pines', 'court-cypress'], front: 1, off: 2.2, apart: 9, low: 1 },
  ],
  put: [
    // ---- the Carillon
    ['singing-steeple', 11.2, 203.8], ['rose-window', 58.4, 187.2], ['king-organ', 61.6, 155.4], ['court-cypress', 14.4, 207.4], ['rope-bollards', 57.9, 191], ['court-cypress', 61.6, 185.4, { near: 1 }],
    ['chime-tree', 13.8, 200.9, { still: 'clear:dawn3b' }], ['clock-pendulum', 41.4, 206, { still: 'clear:dawn3b' }], ['beacon-lens', 36.2, 210.9], ['music-rolls', 69.2, 177.4], ['choir-screen', 24.4, 190.4], ['kneeler', 10.8, 208], ['broken-balustrade', 42.9, 208.9], ['spire-sign', 30, 200.7], ['chime-tree', 92.4, 161.4, { still: 'clear:dawn3b' }], ['broken-balustrade', 67.2, 192.6], ['choir-screen', 60.8, 173.9], ['music-rolls', 86.4, 176.6], ['beacon-lens', 66.6, 195.9], ['clock-pendulum', 70.4, 155.2, { still: 'clear:dawn3b' }],
    ['marble-steps', 18.4, 204.8], ['stone-cracks', 9.8, 207], ['rope-skein', 39.8, 210.6], ['stone-cracks', 57.8, 189.6], ['chime-box', 9.2, 205.6], ['votive-cluster', 60.3, 188.2], ['dawn-lilies', 56.9, 185.2], ['oil-jars', 65.9, 191.9], ['votive-cluster', 62.9, 177.4], ['dawn-lilies', 15.9, 202.9],
    ['court-cypress', 50.8, 214.9], ['court-cypress', 30.4, 203.6, { near: 1 }], ['court-cypress', 71.4, 181.4], ['court-cypress', 82.6, 181.4, { near: 1 }],
    // ---- Crown Court
    ['fountain', 122.4, 138.2], ['court-cypress', 128, 133.4], ['court-cypress', 116.9, 133.6, { near: 1 }], ['court-cypress', 153.7, 108.4], ['court-cypress', 153.7, 113.4, { near: 1 }], ['court-cypress', 167.6, 107.2, { near: 1 }], ['court-cypress', 167.6, 115.4, { near: 1 }], ['court-cypress', 140.4, 109.2],
    /* once the second dawn is behind her, the far wall of the court goes from rose to gold */ ['golden-motes', 116.3, 111.4, { when: 'done_dawn2', soft: 1, near: 1 }], ['golden-motes', 129.2, 111.3, { when: 'done_dawn2', soft: 1, near: 1 }], ['gold-leaf-fall', 115.6, 113.8, { when: 'done_dawn2', soft: 1, near: 1 }], ['gold-leaf-fall', 130.2, 115.2, { when: 'done_dawn2', soft: 1, near: 1 }], ['guardian-griffins', 98.6, 154.4], ['fallen-king', 115.9, 158.2], ['empty-throne', 131.7, 113.2], ['white-rose-spire', 95.4, 126.6],
    ['tumbled-spire', 111.4, 160], ['honour-guard', 102.9, 156.9], ['coronation-silk', 106.6, 113], ['laurel-urn', 98.6, 128.9], ['mason-bench', 118.6, 155], ['treasury-cases', 113.6, 118.4], ['white-doves', 117.4, 156.4], ['incense-bowl', 127.8, 112], ['honour-guard', 129.6, 121.7], ['laurel-urn', 114, 111.9], ['rose-petals', 131.6, 116.2], ['rose-petals', 104, 153.2], ['loose-keys', 113.6, 155.2], ['splintered-marble', 118.2, 160.3], ['royal-roses', 96.6, 156.6], ['royal-roses', 93.4, 123.8], ['rose-petals', 97.6, 125.2, { near: 1 }], ['honour-guard', 92.6, 129.4, { near: 1 }],
    ['treasury-cases', 175.6, 94], ['coronation-silk', 172.2, 78.2], ['votive-crowns', 172.4, 91.7], ['mason-bench', 161.6, 116.4], ['incense-bowl', 158.4, 77.6], ['laurel-urn', 151.9, 104.6], ['tumbled-spire', 164.2, 110.2], ['rose-petals', 148, 80.6], ['rose-petals', 170.9, 84.4], ['splintered-marble', 163.9, 116.8], ['royal-roses', 143.2, 89.9], ['white-doves', 156.2, 94.6], ['loose-keys', 170.6, 95.4],
    // ---- the Astronomer's Walk
    ['sun-laurel', 199.2, 62.6], ['sun-laurel', 205.6, 63, { near: 1 }], ['sun-laurel', 198.4, 53.2], ['court-cypress', 238.6, 20.4, { soft: 1 }], ['court-cypress', 250.4, 21.2, { soft: 1, near: 1 }], ['court-cypress', 229.4, 33.2, { soft: 1 }], ['sun-laurel', 254.6, 25.6, { soft: 1 }],
    ['great-orrery', 176.2, 52.2], ['broken-hour', 183.2, 77], ['last-stair', 266.2, 29.2], ['sun-laurel', 174.6, 55.8], ['sun-laurel', 263.6, 31.3], ['sun-laurel', 181.4, 79.5],
    ['star-wheel', 178.8, 49.7], ['star-wheel', 212, 73.8], ['golden-motes', 178.4, 55], ['golden-motes', 266.6, 26.9], ['sun-dial', 174.3, 49.9], ['pendulum-rack', 193.6, 37.9], ['gilded-rail', 185.9, 75.4], ['reliquary', 222.6, 48.4], ['reliquary', 183.6, 60.4], ['sun-dial', 224, 41.4],
    ['brass-inlay', 177.9, 52.8], ['clock-runes', 183.4, 79], ['gold-leaf-fall', 264.4, 28.2], ['gold-leaf-fall', 200.4, 48.6], ['clock-runes', 214.6, 48], ['golden-fern', 180.6, 75.1], ['moon-grass', 173.8, 53.4], ['golden-fern', 268.3, 31.7], ['moon-grass', 183, 65],
  ],
  quiet: [[244.3, 35.6, 9.6], [263.4, 18.6, 6], [186, 69, 4], [25, 226, 4]],
}, ...WIDER);

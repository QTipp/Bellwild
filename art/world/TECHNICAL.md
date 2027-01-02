# Bellwild • scenery integration

This add-on contains 301 individually named assets. There are 253 static sprites and 48 twelve-frame ambient loops, giving 829 distinct drawings. All sheets have transparent backgrounds. The game supplies shadows, lighting and collision. Keep the world camera’s 2:1 isometric ground projection and the existing 98 px adult scale.

## Files

| Path | Purpose |
| --- | --- |
| Atlas.html | Open locally with the extracted folders in place. Browse each district and inspect loops. |
| WORLD-GUIDE.md and zones.json | Story notes, local art palettes, map illustration pins and earlier encounter keys. Section names share the same order across both files. |
| map/Bellwild-World-Map.png | Finished overview for review with all regions revealed. |
| map/sea-chart.webp | Clean map art without typography, routes or interface. |
| map/map.json | Pin centres, plate rectangles, chapter paths and the 15 neighbourhood pins, in a 1672 × 941 reference space. |
| map/ornament.svg, map/routes.svg, map/labels.svg | Independently editable overview layers. Use the clean chart, then routes, labels and ornament. The reference uses Cormorant Garamond Bold and Inter Bold. Use licensed local fonts or render the text with your UI. |
| map/zones | Fifteen illustrated placement studies. Each is a design reference with an inset map, not a playable layout. |
| manifest.json | All fully qualified asset IDs, source rectangles, local visible bounds, trimmed atlas lookups, frame order and timing. All paths start at the pack root. |
| runtime | 18 compact, transparent atlas PNG and JSON pairs in the earlier game’s trimmed format. Ship only the runtime assets and data needed in the current build. |
| sheets | Full-size authoring pages. These are the same drawings as the runtime atlases. |
| world-tools.mjs | Optional JavaScript examples of frame lookup, map placement and repeatable dressing of pre-cleared sites. |

## Reading a sprite

An ID such as `orchard/water-wheel` is the key under `manifest.sprites`. Use the existing world clock in milliseconds. The included sampler selects a frame from the sequence and gives each placement a stable phase.

```js
import { sample } from './world-tools.mjs'
const pick = sample(manifest, 'orchard/water-wheel', 'mill-west-bank', elapsedMs, reducedMotion)
const atlas = manifest.atlas[pick.atlas]
const [sx, sy, w, h, px, py] = loadedAtlasJson[pick.atlas].frames[pick.frameKey]
ctx.imageSmoothingEnabled = false
ctx.drawImage(loadedImages[atlas.file], sx, sy, w, h,
  Math.round(screenX - px * zoom), Math.round(screenY - py * zoom), w * zoom, h * zoom)
```

The trimmed pivot can sit outside the visible pixels, for example when a gull is overhead. Keep the pivot from each trimmed frame. Keep one ground location for the whole loop. The untrimmed alternative is `pick.fullSheet`, `pick.fullRect` and `pick.fullPivot`. Use only one format per draw. Frame names count from 01, and source indices begin at zero.

| Source page | Cell | Layout | Ground pivot |
| --- | --- | --- | --- |
| large | 512 × 512 | 2 × 2 | 256, 440 |
| small | 256 × 256 | 4 × 4 | 128, 216 |
| motion | 256 × 256 | 4 × 3 | 128, 216 |

Read left to right then down. Some pages have unused cells. The manifest lists only populated cells. Play each loop once per durationMs, wrapping without an extra hold. The first frame works for reduced motion. Cull off-screen objects. Keep animation phases when the camera returns. Do not apply additional vertex sway to a moving drawing. Mark ground art for the floor pass. Place water details on approved water surfaces. Set occlusion and footprint independently from transparent extents.

## Population and performance

Use the current region plus the shared wilds set. Group uploads by atlas and avoid loading the full set at launch. Load the next area near its approach. Keep positions and choices when unloading textures. The largest new runtime atlas has a 1536 px long edge. Test the latest renderer on phones, especially the fill rate of layered canopies and tall props.

Each district has three hand-placed landmarks and a characteristic nature sprite. Shared assets belong to the wilds pool. The helper accepts pre-vetted sites with a unique string key, district name, x and z in world metres, radius, layer and optional allowed ID list. Restrict allowed IDs by the terrain and the space a prop needs. An empty list deliberately places nothing. Reserve authored paths and collision before generation. The helper is a reference for decoration only. It does not generate terrain, alter navigation or create encounter flags.

Generate once over the full candidate set so boundaries stay consistent. The sample rejects repeated props within 14 m, identical motion within 18 m and identical small details within 8 m. These values are starting points. Some motion drawings sit high above ground, so test obscured characters, interactive silhouettes and foreground fades.

## Validation scope

The saved source pages and runtime atlases were decoded with the earlier Bellwild PNG reader. Each trimmed frame was reconstructed and checked against its source, including pivot and transparency. The full pack was checked for duplicate drawings and edge contact. The atlas viewer was tested locally across all 15 neighbourhoods. The expanded game, its live geometry and its current save system were not available for an in-game test.

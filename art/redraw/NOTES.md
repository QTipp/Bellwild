# Bellwild • art and motion handoff

## Request for Claude

Merge this art pack into the latest Bellwild project. Start by comparing the current sprite readers, atlas keys, art build scripts and UI dimensions against the supplied JSON files. Work in a copy of the latest project. Keep the existing story, save format, movement, hitboxes, attack speeds, input, game balance and level layouts. Preserve the supplied heroes, Pip, townspeople and original enemies. The thirteen additional enemies are the ones to replace here.

First install and test Windfall, including the two diagonal attack directions. Then integrate the remaining enemies, interface, loot, environmental effects and scenery. Keep the PNGs in the art pipeline so the next rebuild retains them. Report the changes and any assets still unused. Run the current tests and return the updated project as a ZIP.

## Enemy motion

Read `art/new-mobs/clips.json`. File paths are relative to the pack root. Actor IDs use the existing folder names. There are 13 actors, 52 PNGs and 338 named sequences. Each actor has 156 drawings. Use nearest-neighbour sampling and a shared pivot of (64, 108) in each 128 × 128 cell. Keep the original game scale. Shadows and displacement belong to the engine.

| File | Size | Rows from the top |
| --- | --- | --- |
| idle.png | 768 × 768 | S, W, NW, N, NE, E |
| walk.png | 768 × 768 | S, W, NW, N, NE, E |
| combat-se.png | 768 × 896 | Windup, strike, hurt, defeat, stagger, walk, idle |
| combat-sw.png | 768 × 896 | Windup, strike, hurt, defeat, stagger, walk, idle |

All rows have six drawings in playback order. Indices start at zero. Names end in 01–06 for people reading the files. Both southern diagonals have their own idle and walk rows. Use the existing locked attack side for combat. Do not flip or interpolate frames.

The strike lands on drawing **03**, index **2**. Show its two lead-in drawings during the final part of the existing warning. The simulation already knows the exact instant of impact. Keep damage there. The contact flag is a visual cue only and can be true for multiple display updates. Freeze the last windup drawing for longer warnings. Hold the final defeat drawing until removal. Advance walking from ground distance and retain phase through turns. Suggested clip durations are fallbacks for previews. Keep existing enemy-specific timing where present.

`sample-frame.mjs` contains three optional, dependency-free routines. For example, given the parsed catalog and time measured relative to impact, the following selects the Cinder Hound's contact drawing.

```js
import { mobFrame, strikePhase } from './sample-frame.mjs'
const pose = mobFrame(catalog, 'hound', 'strike', 'se', strikePhase(0))
// source [256, 128, 128, 128] and pivot [64, 108]
```

| Region | Animation cues |
| --- | --- |
| Orchard | Windfall compresses then bites. Skep shakes the hive and casts the swarm. Withy draws its neck back and spears down the lane. |
| Foundry | Clinker spreads its tongs. Trigger its burst on the existing delayed explosion. Cinder Hound crouches and leaps. Bellows expands before the fire cone. |
| Archive | Silverfish nips. Folio opens and snaps shut. Blot splits on the existing spawn event. Blotling uses its own smaller drawings. |
| Crown Tower | Hourling thrusts on the beat. Bellbat tips back and rings. Gargoyle raises both fists before the slam. |

## Interface and pickups

- `assets/ui/icons.png` contains 12 columns and 11 rows of 96 px squares. Use `icons.json` for labels, group, zero-based index and source rectangle. Index ranges are skills 0–12, Ada 13–21, Kit 22–30, Sera 31–39, Ren 40–48, tempering 49–52, finds 53–76, keepsakes 77–96, memories 97–100 and menus 101–131.
- `assets/ui/kit/` has 37 separate controls. Render at two source pixels per logical point. Read `kit.json` for native sizes and suggested slicing. Preserve corners, original control hit areas, safe areas and live text. Leave fixed circular controls proportional. Clip fills to the live gauge.
- `assets/ui/marks.png` has 16 map marks. The loose PNGs in `assets/ui/marks/` are alternatives for an existing atlas builder. `assets/sprites/bits.png` has 58 entries, including small copies of all 44 finds and keepsakes. Read `drop-clips.json` for crown spin and heart pulse. Brass has three variants.
- The new marks and drops use their supplied coordinates. Compare names and remap the current lookup table or repack them into the existing positions. Preserve newer entries. Never install a packed PNG over a sheet that still uses different coordinates.

## Effects, maps and earlier scenery

`assets/fx/clips.json` describes 20 transparent sheets. Each has 12 drawings in four columns by three rows. Draw from the listed pivot. Sync warnings to the existing shape, reach, direction and duration. The cone points right from the centre, the lane is centred, and circular effects use the ground projection. Use the game's geometry as the clipping boundary. Keep live warning edges and the true Tower hand angle if a sampled drawing is less precise. The first hand points right and subsequent samples run clockwise. Keep damage, knockback, projectiles, spawns and splits in game code. Disable duplicate decorative effects where the new art is active.

`merge/legacy/` is a separate source set built against the earlier Bellwild project. Merge these entries by name in the current project. The atlas format is [x, y, width, height, pivotX, pivotY]. Use each PNG and JSON together.

- `scene` contains 84 scenery entries, including the quay, orchard, trees, goods, stalls and two paving medallions. Preserve depth sorting, collision footprints, interactive IDs and newer scenery from other packs.
- `animals` includes the earlier six lookup keys and 48 six-frame clips for the bakery cat, duck and duckling. See `animal-clips.json` for eight headings and idle, walk or swim. Use the atlas pivots after trimming.
- `floor` and `floorlow` are 13-layer vertical strips. Read the layer height and order from the matching JSON. Use the same world coverage for the half-resolution strip. `arenas` contains four optional round inlays. Slice by name before GPU upload on devices with small texture limits.
- Regenerate the in-game maps from current zone floors and the new markers. Keep current room geometry, visited areas, exits and player tracking. The engine draws the maps dynamically.

## Acceptance checks

Verify all directions, one-shot attacks, recoil, death, telegraphs, correct item pictures, active and disabled buttons, and readability at phone size. Check the original browser and phone tests, including a load from an existing save. The pack was checked against the earlier project's PNG reader. It still needs testing in the current build.

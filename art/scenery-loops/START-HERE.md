# Bellwild • Scenery in motion

This pack contains 14 loops and 272 transparent frames. It works alongside the Bellwild game source. Send Claude this ZIP with the latest project.

## Message for Claude

Integrate the Bellwild ambient scenery loops into the existing renderer. Use the packed PNG and JSON files in runtime for the game and keep the untrimmed sheets outside the shipped assets. Match both the source atlas and the current prop name. Preserve all room layouts, placement, depth, collisions, station logic, story, existing lighting, controls and saves. Do not add extra halos or interpolate the frames. The scene already provides the lights.

Use the supplied TypeScript helper and review the scene patch against the current code. Keep any newer renderer changes. Play each sequence forward at its specified rate, with the existing scene clock and a stable phase per world position. The new sprite replaces the whole static sprite for that draw. Turn off additional vertex sway for animated props. Use the original sprite if the motion is unavailable. Check the desk before and after activation, the furnace before and after cooling, adjacent candle stands and the moving cogs in the Tower. Confirm nothing slides at the base and that passing behind a prop still works. Run the project checks and return the merged source.

## Integration

1. Copy the eight files inside `runtime/` into `assets/sprites/`. Preserve the original scene atlases. The new names are env, env2, env3 and env4.
2. Copy `extras/scenery-motion.ts` to `src/render/scenery-motion.ts`.
3. From the game root run `git apply --check /path/to/extras/scene.patch` and then `git apply /path/to/extras/scene.patch` if it matches. The patch targets the Bellwild dialogue revision. If the source has changed, merge its three edits by hand. Import sceneryFrame, pair each loaded scene atlas with its matching env atlas, and select the animated frame in the placed-scenery draw loop. Do not edit room data.
4. Run `npm run check` and `npm test`. Verify animation timing and memory on a target phone. The largest atlas is 1610 × 1810. All four together use about 24 MiB of decoded RGBA texture memory before mipmaps. Only load the pairs the scene requests.

## Reading the files

- `manifest.json` gives the ordered frames, IDs, precise source keys, loop duration, fps, sheet rectangles and fixed anchors. All clip names end in the action. Frame numbers start at 00. The last frame advances straight to 00.
- `sheets/` contains 15 full-size transparent PNGs in row order. The clockwork spans two sheets, frames 00–11 followed by 12–23. Small cells are 256 × 256 with anchor (128, 216). Large cells are 512 × 512 with anchor (256, 440). Coordinates start at the top left. No ground shadow is baked in.
- Each runtime JSON record is [x, y, width, height, pivotX, pivotY]. The pivot belongs to the trimmed frame. Draw its upper left at the world anchor minus that pivot. Do not recentre trimmed rectangles.
- The Crown Tower uses a new support frame and moving brass wheels. The entire assembly occupies one sprite. The three wheels advance four teeth per loop, with the central driven wheel turning the opposite way. No extra overlay is required.
- Only the lit Archive desk and hot Foundry furnace animate. The original desk, furnace_cold, gear_flat and generic scene brazier stay unchanged. The shared candles clip is available wherever the base scene uses candles.

## Loop index

| Sequence | Frames | FPS | Seconds |
| --- | ---: | ---: | ---: |
| tower.clockwork.turn | 24 | 12 | 2 |
| tower.candelabra.flicker | 16 | 16 | 1 |
| tower.brazier_gold.burn | 24 | 24 | 1 |
| tower.banner_green.flutter | 24 | 12 | 2 |
| tower.lantern_tassel.sway | 24 | 12 | 2 |
| foundry.gear_up.turn | 24 | 12 | 2 |
| foundry.brazier.embers | 16 | 16 | 1 |
| foundry.banner_red.flutter | 24 | 12 | 2 |
| foundry.lantern_iron.flicker | 16 | 16 | 1 |
| foundry.furnace.blaze | 16 | 16 | 1 |
| archive.candles_tall.flicker | 16 | 16 | 1 |
| archive.lamp_brass.flicker | 16 | 16 | 1 |
| archive.desk_on.flicker | 16 | 16 | 1 |
| common.candles.flicker | 16 | 16 | 1 |


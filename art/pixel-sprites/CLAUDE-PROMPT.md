# Bellwild · Enemy art replacement

Please integrate these pixel sprites into the current mobile game. This is an art-only replacement. Keep the current enemy names and IDs, world, spawns, stats, movement, hitboxes, damage, attack windows, interrupts, drops and saves. Do not change Kit, Pip, any other heroes, villagers or scenery.

## Match by source and ID

Use roster.json for paths, IDs, cell sizes and pivots. Cross-check the 78 entries against the live game. Leave any later additions intact and report names you cannot match. Use FRAME-INDEX.csv to look up any of the named clips by action and direction.

- The original 17 characters use art/animations. Their six-column layout, paths, sequence names, per-frame times and gameplay cues match the supplied baseline. The adjacent JSON atlases are provided for reference. The base folder contains only these 17 entries. Keep the game's full manifest, sequence file and aliases. Never copy a subset over a full manifest.
- The 61 expansion characters use art/new-mobs and art/new-bosses. Read art/clips.json from this package and merge by actor and action.direction. Keep any other live actors. The existing twelve-column layout is intentional. Each drawing occupies two consecutive exposures. Play the supplied timing once, without doubling the duration. If the game already supports a twelve-column clip, use it as it is.
- Two different characters are named knight internally. Casting Knight uses art/animations/Foundry/knight. Crown Griffin uses art/new-bosses/Tower/knight. Keep the two lookup tables separate or use fullKey from the roster. The original alias casting belongs to Casting Knight. Retain the other original aliases, including picker_a, picker_b, picker_c, proof and bell.

## Integration

From the extracted package run `node stage.cjs /path/to/Bellwild /path/to/new-folder` using Node 22 or newer. This reads the project, checks its layouts and writes an overlay in a separate new folder. Review the overlay and merge its art directory over a copy of the game. Keep unrelated files. The helper refreshes existing PNG integrity entries for the original game. It preserves existing clip timings. If the current project has a different layout, map using the roster and frame index instead. Include new directories in the asset bundler and offline cache. Invalidate old textures and test on a clean load.

The original timing system needs no conversion. If a previous experimental pass changed the original actors to twelve columns, restore only those 17 six-column records from base and the matching atlas sidecars in art/animations. Check the live aliases and timing before doing so.

## Playback

Use the PNGs directly, with each sheet's own palette, nearest-neighbour filtering and a stable ground pivot. These are 2D pixel drawings. Do not animate by deforming the pictures. Do not add interpolation, crossfades, skeletal rotations, runtime mirroring, resizing between frames, character bobbing or artificial motion blur. The left-facing sheets are pre-flipped from the matching right-facing pixel drawings. Both sides are already exported. Let the game draw shadows, particles and attack warnings.

Rows and columns below are zero-based. Frame suffixes start at .01.

| Files | Rows in order |
| --- | --- |
| idle.png and walk.png | s, w, nw, n, ne, e |
| combat-se.png and combat-sw.png | windup, strike, hurt, defeat, stagger, walk, idle |
| Expansion bosses only, rows 7 and 8 of combat sheets | specialWind, specialStrike |

All actors have eight idle and movement directions, plus two attack facings. Choose the combat facing from projected horizontal aim when the action commits, retaining the last side on a vertical tie. Keep that facing until recovery. Preserve true world-space aiming.

- Loop idle, walk and stagger. Advance walking by distance travelled and preserve gait phase across turns. The stagger loop reuses recoil drawings in a rocking sequence. The Fool in Red and The Pendulum hold the middle drawing a little longer in their non-combat idle sheets. Their attack cadence is unchanged. Let defeat settle on the last frame.
- Join windup directly to strike. Likewise join specialWind to specialStrike. The simulation decides hits. For original actors use the original cueMs. For expansion actors the impact begins on .05, zero-based column 4. Default strike contact is 180 ms into the strike, or 220 ms for a special. Fit playback to the existing impact time. Do not add a second damage event.
- Use exact pivots in the roster, including (64,119) for the four original elites, (64,108) for regular cells and (128,216) for bosses. Stream the current encounter and its nearby enemies. Release textures when no longer needed. The largest atlas is 3072 × 2304.

Verify the Picker's sickle, Row Warden's two-handed grip, the Hollow Hart's charge and recovery, one airborne enemy, both knights and one secret-boss special at gameplay scale. Check mobile loading, clip names, contact timing, pivots, interruption and the final resting pose. Keep the original motion tests intact. Report any unmatched actors or incompatible paths.

## Optional transfer split

If a transfer service has a file limit, the optional split-for-transfer.py utility groups the existing files by region without changing any assets. Reassemble all parts in one directory before running stage.cjs.

# Bellwild • Pip

Use these eight sheets for Kit’s stoat. Preserve the existing sleep artwork, movement, pathfinding, attack queue, damage, perks and saves. Scratch is a visual alternative for an existing attack. The two swipes cause one hit.

## Files and timing

Each transparent PNG in `pip/` is 384 × 256. Read six 64 × 64 cells across, left to right. Position the ground point (32, 52) at Pip’s projected world position, including during leaps. Render whole frames with nearest-neighbour sampling. The poses already include the jump and follow-through.

| Row | Sequence | Duration | Playback |
| --- | --- | --- | --- |
| 1 | sit | 1,000 ms | Loop as idle |
| 2 | run | 420 ms | Loop, six steps of 70 ms |
| 3 | bite | 430 ms | Play once, contact at frame 4, 190 ms |
| 4 | scratch | 450 ms | Play once, contact at frame 3, 160 ms |

The table and `sequences.json` count frames from 1. The engine fields `row` and `cueFrame` in `pip-clips.json` count from 0. For example, `pip.bite.ne.04` is the bite contact drawing. The original approved NE PNG is included unchanged.

## Merge into Bellwild

1. Copy the entire `pip/` folder to `art/footwork/pip/` in the supplied project. This keeps the new runtime paths distinct from the original `Companion/pip/` sheets. The existing build copies PNGs from that directory into the animation assets.
2. In the renderer, merge the new clip definitions from `pip-clips.json` over Pip’s original clips. Retain the original sleep clip and its files. Keep the supplied pack and hashes intact. The new idle clip is named sit in the frame index. Load all eight views for Kit.
3. In PipMotion, use the existing eight-way facing helper with both components of the projected look vector. Keep the last heading when stationary. Carry run phase through turns. Directions in order are down, down-left, left, up-left, up, up-right, right and down-right.
4. Choose bite or scratch once at the beginning of an attack. Synchronise the chosen clip’s contact with the existing simulation hit. Play the remaining frames as recovery. Scratch frame 4 is follow-through only. Neither the animation nor its cue should apply extra damage.
5. Check turns, close and distant attacks, queued targets, returning to Kit and the transition to the existing sleep animation. Test the character at phone scale. Retain the original game rules.

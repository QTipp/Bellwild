# Bellwild • Footwork

Give Claude this ZIP with your latest project and paste CLAUDE-PROMPT.txt. To review the update first, open Review.html in a browser. It contains the previous retimed run alongside the new cycle. Pause and use Back or Next to track one boot at a time. Gold marks the right foot, mint the left. Turn off the markers for an unobstructed view.

## The stride

This version keeps moving costume drawings from the original runs. It assembles the two legs independently using the original boot and clothing artwork, with a half-cycle between them. The leg silhouettes change to create the missing opposite step. The source colours are preserved. For Ren's two downhill directions, four upper-body drawings avoid the raised knee overlapping his coat. The other sequences use six costume drawings each.

| Frames | Action |
|---|---|
| 01–03 | Right boot lands and carries the weight |
| 04–06 | Right boot leaves the floor as the left reaches forward |
| 07–09 | Left boot lands and carries the weight |
| 10–12 | Left boot leaves the floor as the right reaches forward |

## Runtime files

The four transparent 1536 × 512 PNGs in DiagonalRun/ have matching atlas JSON. The combined diagonal-runs.json contains named rectangles and stance data. Use diagonal-run.js as an optional reference sampler. Each 128 px cell has its origin at (64,108). The 12 frames are spaced at 36 ms for a 432 ms preview cycle.

| Row | Facing | Ada | Kit | Ren | Sera |
|---|---|---|---|---|---|
| 0 | Down-left | ada.run.sw | kit.run.sw | ren.run.sw | sera.run.sw |
| 1 | Up-left | ada.run.nw | kit.run.nw | ren.run.nw | sera.run.nw |
| 2 | Up-right | ada.run.ne | kit.run.ne | ren.run.ne | sera.run.ne |
| 3 | Down-right | ada.run.se | kit.run.se | ren.run.se | sera.run.se |

Frame names add .01 through .12. The sampler uses zero-based indices. The sole coordinates are local pixel positions of the planted boot. They are null when there is no support. The outfitPose field references the original upper-body drawing. All offsets and rotations are baked into the PNGs.

## Verification

All 192 frames were checked for visible palette membership against the original right-facing sources, connected silhouettes, cell margins, frame lookup and mirrored timing. All 32 landings were checked at the three sample positions for each stance. At the reference motion of 8 horizontal and 4 vertical pixels per sample, the planted sole stays at one ground point and retains the same row of contact pixels. The game may move continuously between sprite samples. The live project still needs an in-game playback check.

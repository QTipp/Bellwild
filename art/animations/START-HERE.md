# Bellwild • Character motion library

Extract the ZIP before opening **Preview.html** in a desktop browser. Select a character, a move and a direction. Tap a thumbnail to freeze it. Use Pivot to see the ground point and 0.25× to inspect anticipation. The viewer repeats one-shot actions for review. In game a one-shot holds its last frame until the state changes.

For Claude, attach this ZIP and the current game project. Paste **CLAUDE-PROMPT.txt**. This is a character art and playback pack. It contains no project code from your existing game.

## Find an action

Use lowercase IDs. **sequence-list.csv** is the human-readable index. **sequences.json** lists every named sequence, its spritesheet path, frames in order, timing, cue, pivot and loop setting. Look up a key in aliases first, then in sequences. **manifest.json** holds the compact actor and clip data used by **player.js**. The JSON beside each PNG also exposes named frames and animations for atlas importers.

| Actor | Basic attack | Technique | Finisher |
| --- | --- | --- | --- |
| ada | strike | brace | peal |
| kit | shoot | snare | volley |
| sera | spark | pool | flare |
| ren | cut | slip | reap |

A specific move and its slot are interchangeable. For example, ren.reap.nw and ren.finisher.nw point to the same six frames. Frame names use a two-digit, one-based suffix. The first frame is ren.reap.nw.01. Row and column coordinates and the runtime frame index start at zero. The preview labels rows and frames from one.

## Coverage

| Actors | Sequences | Directions | Frames per sequence |
| --- | --- | --- | --- |
| 4 heroes | idle, run, attack, technique, finisher, dodge, hurt, defeat | all eight | 6 |
| 17 foes, including bosses | idle, walk | all eight | 6 |
| 17 foes, including bosses | windup, strike, stagger, hurt, defeat | se and sw | 6 |
| 12 residents | idle, walk, talk | all eight | 8 |
| Pip | idle, run, bite, sleep | se and sw | 6 |

The pack contains 994 named sequences and 6,540 frame cells in 138 transparent PNG atlases. The 96 hero move aliases share their frames with the underlying actions. Counts include mirrored artwork, shared poses and recovery frames. Each hero sheet uses one direction. Each enemy combat sheet also carries idle and walk for that side. For NPCs, the sheet is named for the action. Always read the view's file and row from the index.

**Screen directions** are s, sw, w, nw, n, ne, e, se in clockwise order from down. Heroes use five source views, with sw, w and nw mirrored from se, e and ne. Enemy combat and Pip use se plus its sw mirror. Gear handedness swaps in mirrored views. Some poses have small changes in costume, weapon detail or proportions. Breathing and NPC movement use articulated variations of the original art. Talk is a conversational gesture without lip sync. The animation cells are already baked. There are no separate projectile, spell, scenery, sound or UI effects here.

## Placement and timing

| Family | Cell | Foot pivot in pixels |
| --- | --- | --- |
| Heroes, town and regular foes | 128 × 128 | 64, 108 |
| Elite foes | 128 × 128 | 64, 119 |
| Bosses | 256 × 256 | 128, 216 |
| Pip | 64 × 64 | 32, 52 |

Use the same pixel-to-world scale for all families. Start near half-size for an adult about 48 screen pixels tall. Keep the entire transparent square. Do not trim frames or add root motion based on the drawing. Runtime movement controls displacement. The largest sheet is 1,536 × 1,792. Load only the assets needed for the current scene.

The default attack cycle lasts 550 ms. The dodge drawing continues into landing after the brief's 220 ms protection window. Suggested wind-ups last 700 ms for regular enemies, 800 ms for elites, 900 ms for the Hart and 1,000 ms for the other bosses. A tell cue marks the start of the final held warning pose. It never means damage. Use strike for the lunge and recovery, scale the timing to the actual gameplay and hold stagger for the stun duration. A cue is a visual editing suggestion. Preserve combat timing from the game.

## JavaScript example

Load player.js as a regular script and parse manifest.json once into data. Preload each referenced image into a cache keyed by its relative file path. The viewer embeds its own copy of the manifest for offline use.

```js
const s = Bellwild.sampleNamed(data, 'ada.brace.se', elapsedMs)
Bellwild.draw(ctx, images[s.file], s, groundX, groundY, 0.5)
```

Use sampleNamed for an exact sequence. For dynamic game states, sample accepts a generic action, chooses the closest supported horizontal view for restricted clips and optionally rescales the total duration.

```js
const actor = data.actors.grey
const dir = Bellwild.facing(screenDX, screenDY, lastDirection)
const pose = Bellwild.sample(actor, 'windup', dir, elapsedMs, 700)
Bellwild.draw(ctx, images[pose.file], pose, groundX, groundY, 0.5)
```

For this example, start strike only when gameplay releases the attack. A missing exact name throws an error. This helps catch spelling mistakes during integration.


## Optional individual PNGs

For engines that want one horizontal PNG per sequence, the included export-strips.cjs uses Node.js 18+ with the sharp package. Run `node export-strips.cjs ada.brace.se kit.attack.se` to create two named files in strips/. Run `node export-strips.cjs all` for all 994 primary names. This step is optional. Atlas playback and the viewer have no package dependencies.

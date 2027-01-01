# What changed since the last ZIP

> Historical notes from the supplied build. For the current redesign and verification see [CLAUDE-HANDOFF.md](../CLAUDE-HANDOFF.md).

The last ZIP held build `882b1a82de57`. Items, saves and controls (`src/sim/rules.ts`, `src/save`, `src/input`) are the same files as before. Two habits in fights changed, one enemy's and Pip's. Both are listed below.

## Animations

**New**

| File | What it does |
| --- | --- |
| `art/animations/` | Your animation pack, untouched. The game reads its `manifest.json`, `player.js` and 138 sheets at their own paths |
| `art/animations.sha256` | Checksums for every file in it |
| `src/render/motion.ts` | Reads the fight and picks the clip, direction and moment for heroes, enemies, bosses and Pip |
| `src/render/png.ts` | Opens the sheets as they were saved, one byte per pixel with a colour table |
| `assets/sprites/animals.*`, `fight3.*`, `fight4.*` | The cat and ducks, the Index's mirrors and the last boss's cords, which used to share the old character sheets |
| `tests/motion.test.ts`, `tests/browser/motion.mjs` | Tests for every rule in the animation prompt |

**Changed**

| File | Why |
| --- | --- |
| `src/data/animations.json` | Now holds which name is which, and when each move takes effect |
| `src/render/scene.ts` | Draws whole supplied cells. The old hops, leans, hovering, blends and two-key cycles are gone. The slash effect now arrives with the drawn swing |
| `src/render/gl.ts`, `shaders.ts`, `assets.ts` | Draw sheets that use a colour table |
| `src/main.ts` | Loads each room's people before it shows, lets the last room's go, and runs talking, strolling and the hero cards |
| `src/sim/game.ts` | Two townsfolk have short rounds to walk, and the cat sits clear of the bread basket |
| `src/ui/ui.ts`, `lab.ts`, `stage.ts` | Who is speaking, and the sprite test screen |
| `tools/build.mjs`, `tools/art.ts`, `tools/needed.ts`, `tools/report.mjs` | Copy the pack into the build unchanged, and report on it |

**Diagonal runs and Pip**

| File | Why |
| --- | --- |
| `art/footwork/`, `art/footwork.sha256` | Your footwork pack, untouched. The four sheets and `diagonal-runs.json` are used; `Review.html` stays out of the build |
| `src/render/motion.ts` | Plays the sixteen new runs, moves the stride by ground covered, carries it through turns, and picks directions that stay put when your thumb wobbles |
| `src/render/png.ts`, `gl.ts` | Read sheets with more than 256 colours |
| `src/ui/lab.ts` | The sprite test shows the new runs on a visible floor. Drag to run, and push halfway for half speed |
| `tools/build.mjs` | Copies the four new sheets into the game |
| `src/render/scene.ts` | The camera and the hero share the same pixel, so she no longer trembles |
| `src/sim/world.ts` | Pip follows at Kit's pace, and no longer crosses the room in a quarter of a second to bite |

**Removed**, because the pack replaces them: the packed `hero-*`, `hero64-*`, `cast*`, `boss*` and `town` sheets, `src/render/hero.ts`, `src/render/foe.ts`, `tests/sprites.test.ts`, `tools/forge/pack.ts`, the generated in-between tool in `tools/tweens`, and the earlier hero and cast packs in `art/`.

## Scenery

| File | Why |
| --- | --- |
| `art/scenery/`, `art/scenery.sha256`, `art/scenery-extra/` | Your scenery pack, untouched, and a folder for single replacements |
| `src/data/rooms2.json`, `rooms3.json`, `rooms4.json` | Foundry, archive and tower rooms laid out for your pieces, with ground under everything. Lamps don't stand in front of you as you enter a boss arena, and every archive exit has its diving bell beside it |
| `src/data/rooms1.json` | Three lanterns moved off the edge of the Root Court, and two trees in the side path now stand at the waterline |
| `src/render/room.ts`, `looks.ts`, `shaders.ts` | Bases can't be cut by the floor, floors end where walking ends, linked pieces swap in place, and lamps, desks and the mould go see-through while you are behind them |
| `src/sim/level.ts` | Solid shapes measured from your pieces |
| `src/data/story.json` | One line about the furnace, now that it goes cold |
| `tools/forge/scenery.ts`, `regions.ts`, `tiles.ts`, `png.ts` | Read your pack, draw matching carpets, and store sheets more tightly |
| `assets/sprites/scene*.png`, `floor.*`, `wall.png` | Rebuilt from the pack |
| `tests/scenery.test.ts`, `tests/browser/art.mjs` | Tests for the scenery rules, for cropping, and that nothing hides you as you arrive |

## Fights

| File | Why |
| --- | --- |
| `src/sim/foes.ts` | Scribes and Proofreaders could back away over the water, where Ada and Ren couldn't reach them, and the room never ended. They now keep to the floor. The last ZIP had this fault too. Their health, damage, speed and warnings are the same |
| `src/data/rooms3.json` | A lamp that half blocked a corner of the Scriptorium now stands in the next corner |
| `tests/rooms.test.ts` | All four heroes must finish every ordinary fight, and nothing with wings may hang over the water |
| `tests/bot.ts` | The test player walks round columns to reach something flying, and takes gaps a hero fits through |

## Open points

- The diagonal runs now have twelve drawings and both feet. Running straight up, down, left or right still has the earlier six, so those look less smooth beside them.
- Enemies fight from two drawn sides, as the pack intends. Facing up or down the screen, they show the nearer side.
- Kit's Snare is drawn as a trap set at his feet, while the rules throw it up to 7 metres. The throw effect shows where it lands.
- The orchard and quay pieces from the scenery pack are registered as extras and not placed, as that prompt asks.
- Nothing here has been tried on a real phone yet. `docs/TEST_RESULTS.md` lists what to check.

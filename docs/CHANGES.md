# What changed

## Wider regions, later bosses and redrawn riddles (newest)

The four regions have two to four times as much ground. No optional boss can be met before the Hollow Hart is beaten, and none stands near a landing or near another. The riddles have new pictures and new boards.

| | Before | Now |
| --- | --- | --- |
| Ground to walk on, in m² | Orchard 5,300, Brasswater 6,900, Archive 6,400, Tower 8,300 | 20,700, 16,000, 16,700 and 18,900 |
| First optional boss in the Orchard | 12 m from the landing, from the first visit | 104 m, from chapter 5. The next is 115 m, from chapter 6 |
| Shortest walk between two bosses | 17 m | 48 m |
| Places to come across | None | 46 quiet corners, each with a name, a line and a little XP |

| | |
| --- | --- |
| `tools/places/*-wider.ts`, `scenes.ts` | The new ground, region by region, and the small scenes and helpers it is laid out with. Everything that was there before is where it was |
| `fill` in `tools/places/crown-tower.ts`, `tools/dress.ts` | In the Tower, whatever lies between two gardens is lawn at the same height with a hedge round it, so there is no wall in the middle of the map |
| `from` in `src/data/chiefs.json`, `about()` in `src/sim/sites.ts` | The chapter each optional boss comes in. `stirs` in `story.json` is what is said when new ones have moved in |
| `chapter` and `when` in `src/data/quests.json` | The quests with a boss in them come in the same chapter |
| `src/sim/corner.ts`, `moved` in `world.json` | New ground past the top or left edge moves a map's corner. Quest spots stay in the coordinates they were written in, and are moved as they are read |
| `nooks()` in `src/sim/places.ts`, `nooks` in `story.json` | The quiet corners |
| `outgrown` in `tuning.json` | Ordinary enemies teach less to somebody who has outgrown a region, so clearing everything puts her a level or two ahead and no more |
| `tools/forge/gate.ts`, `look: 'doors'` in `rooms1.json` | The harbour gate: a gatehouse in the town wall, with doors that swing open after the last lesson |
| `tools/forge/pix.ts`, `pictures.ts`, `benches.ts` | The riddles' 172 pictures at twice the size, in the manner of the supplied icons, a bench for each region, and the boat, the oven, the scales and the rest |
| `src/ui/riddles.ts`, `errands.ts` | The boards. Charts, gauges and gutters turn under a finger, petals and charcoal go down in one stroke, weights and chimes swing, and the fountain plays its tune. Right answers light up and wrong ones shake. Each decision shows two cards |
| `signs()` in `src/render/scene.ts` | What the quest she is following wants looked at has a brighter glint, with motes going up from it |
| `squares()` in `src/sim/level.ts`, `thin` houses in `src/render/scene.ts` | Regions open as fast as the small ones did. A house only thins out when somebody is right behind it |
| `tests/wide.test.ts`, `tests/browser/errands.mjs` | Who may be met and when, how far apart, every quiet corner within reach, and the riddles with a real finger |

## Shooting where you point

Hold the attack button as Kit or Sera and pull on it, and the shots go the way the thumb points. Chevrons on the ground show where. With the thumb back in the middle, or let go and pressed again, they find the nearest by themselves as before.

| | |
| --- | --- |
| `src/input/input.ts` | `pulling()` is the way the attack button is being pulled. Its middle follows a thumb that goes far, as the stick's does, so turning round is quick. With "Tap to keep attacking" on, a pull is not a tap |
| `src/sim/world.ts` | `to` in the intent. `along()` leans a shot up to 12 degrees towards whoever stands close to the line, if aim assist is on. `find()` now looks behind them too, when nobody is in front: they can back away from a fight and shoot into it |
| `src/data/heroes.json`, `tuning.json` | `aim` on a plain attack says that it can be pointed, and `lean` is how far a shot may lean |
| `src/render/shaders.ts` | Kind 25, the chevrons |
| `tests/more.test.ts`, `tests/browser/controls.mjs` | Sixteen directions each, leaning, turning in mid-shot, and real thumbs: right-handed, left-handed, sideways and walking meanwhile |

## Playing it from a web address

GitHub Pages can serve this repository as it is. `README.md` has the steps.

| | |
| --- | --- |
| `index.html` in the top folder | Leads to the game in `dist/web/` |
| `src/begin.js`, `src/sw.js` | Starting the game, and the copy kept for playing offline. The first visit fetched all 149 MB. Now it is 12 MB to the title and 26 MB to the first steps, and the rest comes as it is needed, or in the background once the game is on the Home Screen. A newer version fetches only the files that have changed |
| `assets/ui/home-*.png` | A Home Screen icon of its own: the cracked bell from the title picture in front of a low sun. One has room to spare, for phones that cut icons round. `tools/icon.py` makes them, and `art/icon/home-1024.png` is the full size |
| Settings | On the Home Screen it shows how much of the game is on the device. The music and sound sliders no longer have a white box behind them |
| `edges()` and `resize()` in `src/main.ts` | Full screen on an iPhone, the menus are laid out by the room that the island, the rounded corners and the home bar leave. Before, they went by the whole screen, so the labels over the bag and on the hero page ran onto their frames |
| `near()` in `src/sim/game.ts` | With a full bag, something lying at her feet could take the gold button from a way out or a person. Now it waits its turn |
| `tests/browser/offline.mjs` | A first visit, the Home Screen, a newer version and a server that has gone |
| `tests/browser/layout.mjs` | Three iPhones held sideways as well, and a check that every label keeps inside its frame |

## Every enemy redrawn

All 78 enemies and bosses have new drawings: the 17 from the first animation pack and the 61 of the bestiary. Only the art changed. Names, places, health, speed, reach, damage, warnings, interrupts, drops and saves are as they were, and so is everything about the heroes, Pip, the townspeople and the scenery.

| | |
| --- | --- |
| `art/animations/`, `art/bestiary/` | The new sheets, byte for byte as supplied. Same cells, rows, timing and ground points as the ones they replace. Checksums brought up to date |
| `art/pixel-sprites/` | The pack's own instructions, roster and index of frames |
| `art/bestiary-tidy/` | Twelve small black and white pictures. White marks scraps of background that were still round a figure on seven bosses. `tools/bestiary.ts` takes those pixels away as it packs a sheet. It recolours nothing and never writes to the sheet |
| `stands` in `src/data/bestiary.json` | The Hourling, the Stargazer and the Pendulum walk, but are drawn 16 to 31 pixels above their ground point. They are let down onto it |
| `plain` in `src/data/bestiary.json` | In the two rows of its special blow the Eraser has no antlers and most of its legs are missing. Until they are drawn again, it uses its ordinary blow for both |
| `assets/ui/masks.png` | The journal's pictures of all of them, from the front |
| `src/data/story.json`, `quests.json` | Husker is an ox now, so the journal and one clue no longer call it a sow with tusks |
| `tests/bestiary.test.ts` | Checks every drawing of all 78 for its height off the ground, and that nothing but the marked scraps is missing |

## The redraw, five regions, sixty-one creatures and the campaign

Everything here came after the joined zones below. `CLAUDE-HANDOFF.md` explains how it fits together, `docs/DECISIONS.md` says why, and `docs/QUESTS.md` lists every quest with its answers.

| | Before | Now |
| --- | --- | --- |
| The world | 4 joined zones, 20,660 m² | The same four and Hearth Quay, grown to 30,540 m² outside the town. 15 neighbourhoods and 45 landmarks |
| Maps | One page to a zone | A sea chart, a map of each region and the round chart |
| Kinds of enemy | 24 and 4 bosses | 36 and 4 bosses, with 12 new ones each living in a neighbourhood of its own |
| Optional bosses | None | 36: one for each district, one that roams it and one that is hidden |
| Optional quests | None | 46: 18 neighbours, 12 shortcuts, 12 secrets and 4 off the path, with 36 riddles |
| The story | Quests | The same quests, told as twenty chapters with a journal, and twelve waymarks for the rhyme |
| The start | In the square | A walk into town that teaches each hero's own moves |

**Supplied, and used as it came**

| Folder | What it is |
| --- | --- |
| `art/redraw/` | The overhaul: thirteen creatures, icons, frames, map marks, drops, scenery, floors, arenas, animals and effects. `tools/redraw.ts` brings it in |
| `art/world/` | The world expansion: 301 pieces on 18 sheets, the sea chart and its notes. `tools/world.ts` brings it in |
| `art/bestiary/` | 61 creatures with their timing and clips. `tools/bestiary.ts` brings it in |
| `art/redraw-fixes/` | The bow for the Shoot button, as sent |

**New files**

| File | What it does |
| --- | --- |
| `src/sim/places.ts`, `src/data/world.json` | The five regions, their neighbourhoods and everything that stands in them |
| `tools/places/`, `tools/dress.ts` | Where each landmark and scene was set by hand, and the tool that checks the ground, fills in the small growth and writes `world.json` |
| `tools/forge/buildings.ts`, `facade.ts`, `walls.ts`, `src/render/crates.ts` | The houses, halls, hedges and walls, all drawn for this game in one style |
| `src/ui/maps.ts` | The sea chart, the regional maps and the round chart's zoom |
| `src/sim/lane.ts` | The walk into town and its seven lessons |
| `src/sim/sites.ts`, `src/data/bestiary.json`, `chiefs.json` | Where the 36 optional bosses stand and how they fight |
| `src/render/crowd.ts`, `src/ui/loading.ts` | Loads a creature's drawings only when it is near. The loading page between places |
| `src/sim/quests.ts`, `src/sim/errands.ts`, `src/data/quests.json` | The optional quests: what they are, and how they play |
| `src/sim/chapters.ts`, `src/sim/leavings.ts` | The twenty chapters and the rhyme's waymarks, and what the quests leave standing in the world |
| `src/ui/errands.ts`, `src/ui/riddles.ts` | An offer, a decision, a keepsake, the journal, and ten kinds of riddle |
| `tools/forge/tokens.ts`, `trinkets.ts` | The riddles' small pictures, and the notes, gates, ladders and oddments in the world |
| `tools/questbook.ts`, `docs/QUESTS.md` | The list of quests with their answers, written from the data |
| `tests/lane`, `ease`, `world`, `maps`, `redraw`, `bestiary`, `errands`, `hatch` | Tests for each of these. `tests/stages.ts` starts a story at any chapter |

**Changed since the first look on a phone**

- Losing the focus no longer pauses the game. Only leaving the app does.
- Small plants no longer stop anybody. Trees, walls and furniture still do.
- Early crowds are smaller, and hearts are scarcer.
- Portraits, maps and menu pictures are ready before the title screen opens.
- Boss rings are wider, most of all for Kit and Sera, and bosses hurry when she is a long way off.

**Removed:** `art/new-mobs/`, `tools/kit/` and `tools/mobs/`. The redraw replaced everything they drew.

## Joined zones, packs, tempering and a new interface

Compared with the last push to GitHub (commit `5162baf`).

| | Before | Now |
| --- | --- | --- |
| Maps | 24 separate rooms, 7,060 m² | 4 joined zones, 20,660 m² with side paths |
| Enemies | 105 | 722: the same 105 open the gates, and 617 wander in packs, 36 of them with a leader |
| Kinds of enemy | 11 and 4 bosses | 24 and 4 bosses |
| Things to break | None | 495, 11 of them chests |
| Getting stronger | Weapons, coats, boots, gloves and charms | Nine steps of tempering in four tracks, and 20 keepsakes |

**New files**

| File | What it does |
| --- | --- |
| `src/sim/zones.ts`, `src/data/zones.json` | Joins the areas of each region into one map: where each one sits, the passages between them, and the gates |
| `src/data/fill.json`, `tools/fill.ts` | The side paths, wandering packs, breakable things and chests. The tool writes the file and keeps clear of walls, passages and everything already there |
| `art/new-mobs/`, `tools/mobs/` | Twelve new masked things and the small one a Blot leaves behind, in the animation pack's layout |
| `docs/NEW_ART.md`, `docs/previews/new-*.png`, `tools/kit/list.py` | The list, with pictures, of everything drawn for the game rather than supplied |
| `art/footwork/pip/`, `art/pip.sha256` | Pip's supplied sheets, untouched, with checksums: eight directions, sitting, running, biting and scratching |
| `docs/New mobs request.txt`, `docs/Icons and interface request.txt` | What to ask an artist for, with sizes and layouts, to replace everything drawn for the game |
| `src/render/shade.ts` | Ambient occlusion: soft shade where walls, scenery and corners keep light off the floor |
| `src/core/view.ts` | The view angle of each region, in one place |
| `src/ui/hud.ts` | What stays on screen: health, purse, fight buttons, the round chart with its gold arrow |
| `src/ui/chart.ts` | Draws each zone's map, for the round chart and the page in the book |
| `src/sim/rooms.ts` | The room files, read in one place |
| `src/audio/layers.ts` | The drums, strings and other sounds that join the boss music with each phase, and the beat they keep to |
| `src/ui/show.ts` | The 36 talent previews. Each is a real fight, played behind a window in the page |
| `src/ui/icons.json`, `assets/ui/kit/`, `icons.png`, `marks.*`, `tools/kit/` | 132 icons, 37 frames and 17 map marks, and the tools that draw them |
| `assets/sprites/bits.*` | Coins, hearts, brass and every find and keepsake, as they lie on the ground |
| `assets/fonts/cardo*.woff`, `lora*.woff`, `licences/Cardo-OFL.txt` | The new lettering |
| `tests/zones.test.ts`, `tests/view.test.ts`, `tests/more.test.ts`, `tests/music.test.ts` | Tests for the joined maps, the view angle and shade, the boss music, and everything else in this section |

**Changed**

| File | Why |
| --- | --- |
| `src/sim/rules.ts`, `types.ts`, `src/data/items.json`, `tuning.json` | Gear is gone. Tempering, keepsakes, finds, the bag, bell brass and the new level table |
| `src/save/save.ts` | Old saves open. What a hero wore becomes tempering, Relics become keepsakes, and Oren buys the rest |
| `src/sim/world.ts` | Areas, gates, packs and their leaders, breakable things, drops, the wave a new level sends out |
| `src/sim/foes.ts`, `src/data/enemies.json` | Every boss in three parts with new attacks, more damage and shorter rests. The new enemies |
| `src/sim/game.ts` | Runs that last for a whole zone, the waypoint, the forge, the bag |
| `src/data/story.json` | Lines about gear now speak of the forge. Whose memory each new mask holds |
| `src/ui/ui.ts`, `icons.ts`, `style.css`, `src/main.ts` | Every menu, redrawn: a book with Map, Satchel, Talents, Journal and Settings |
| `src/sim/level.ts`, `routes.ts` | Ground, paths and solids for long maps, with gates and breakable things |
| `src/input/input.ts` | The stick follows the angle of the region in view, so up and down are as quick as sideways |
| `src/render/scene.ts`, `room.ts`, `gl.ts`, `shaders.ts`, `motion.ts` | Long maps, the floor angle, shade, drops, effects, and wind-ups timed to the first blow they are for. Pip turns all eight ways, and scratches as well as bites |
| `assets/sprites/floorlow.*`, `scene2.*`, `tools/forge/tiles.ts`, `scenery.ts`, `props.ts` | Foundry, archive and tower floors drawn once more, at the lower angle their scenery was drawn at |
| `src/audio/audio.ts`, `recordings.ts` | Sounds for breaking, tempering, coins and the level wave. Boss music that builds with every phase |
| `tools/build.mjs`, `art.ts`, `needed.ts`, `report.mjs` | Ship the new sheets and the scenery each zone asks for, and keep the notes up to date |
| `tests/*` | Brought up to date with all of the above. `tests/browser/art.mjs` also checks that no new enemy or icon is cut by the edge of its own cell |

**Removed:** the gear pictures (`assets/ui/gear-*.jpg`), and the Crimson Pro, Inter and Outfit fonts with their licences.

## Moving scenery

Fourteen supplied loops now play wherever their prop already stood: 131 pieces in 20 rooms, and the three Scriptorium desks once they are lit. No room layout, collision, light, story line, control or save changed.

| File | What it does |
| --- | --- |
| `art/scenery-loops/`, `art/scenery-loops.sha256` | The supplied pack, untouched, with checksums. The full-size sheets stay here and never reach the game |
| `assets/sprites/env*.png`, `env*.json` | The pack's packed sheets, copied as they are |
| `src/render/scenery-motion.ts` | The supplied helper, as it is. Picks the drawing from the scene clock and the prop's own spot |
| `src/render/scene.ts` | The supplied patch: each region's loops load with its scenery, and a loop takes the place of the whole still drawing with no sway of its own. Added: if a loop sheet can't be read, the room still opens and the still drawing stays |
| `tools/art.ts` | `npm run art` copies the loops from the pack |
| `tests/loops.test.ts`, `tests/browser/loops.mjs`, `tests/browser/art.mjs`, `tests/touch.mjs`, `tools/report.mjs` | Tests for every rule in the loops prompt, and their names in the report |
| `README.md`, `CLAUDE-HANDOFF.md`, `docs/CREDITS.md`, `docs/DECISIONS.md` | Notes on the above |

## Earlier versions

> Historical notes from the supplied build. For the current redesign and verification see [CLAUDE-HANDOFF.md](../CLAUDE-HANDOFF.md).

The last ZIP held build `882b1a82de57`. Items, saves and controls (`src/sim/rules.ts`, `src/save`, `src/input`) are the same files as before. Two habits in fights changed, one enemy's and Pip's. Both are listed below.

### Animations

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

### Scenery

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

### Fights

| File | Why |
| --- | --- |
| `src/sim/foes.ts` | Scribes and Proofreaders could back away over the water, where Ada and Ren couldn't reach them, and the room never ended. They now keep to the floor. The last ZIP had this fault too. Their health, damage, speed and warnings are the same |
| `src/data/rooms3.json` | A lamp that half blocked a corner of the Scriptorium now stands in the next corner |
| `tests/rooms.test.ts` | All four heroes must finish every ordinary fight, and nothing with wings may hang over the water |
| `tests/bot.ts` | The test player walks round columns to reach something flying, and takes gaps a hero fits through |

### Open points

- The diagonal runs now have twelve drawings and both feet. Running straight up, down, left or right still has the earlier six, so those look less smooth beside them.
- Enemies fight from two drawn sides, as the pack intends. Facing up or down the screen, they show the nearer side.
- Kit's Snare is drawn as a trap set at his feet, while the rules throw it up to 7 metres. The throw effect shows where it lands.
- The orchard and quay pieces from the scenery pack are registered as extras and not placed, as that prompt asks.
- Nothing here has been tried on a real phone yet. `docs/TEST_RESULTS.md` lists what to check.

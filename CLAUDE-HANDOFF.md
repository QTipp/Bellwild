# Bellwild · The Thirteenth Toll

## Start here

This directory contains the revised game source and all runtime assets. The changes are implemented. If you have a newer branch, compare it against this directory before merging. Preserve later gameplay and save changes. Build locally with Node 22.18 or newer.

```sh
npm ci
npm run all
```

The repository has the built game in `dist/web/`, which is what GitHub Pages serves, so build and commit it with every change. The one-file form is too large for GitHub, and the build tool makes it locally. The original asset packs and their checksums are included. The opening art and audio are runtime assets and should travel with the source.

## The regions, the optional bosses and the campaign (newest)

`docs/CHANGES.md` lists the files, and `docs/DECISIONS.md` says why.

### The regions

- Each region's wider ground is in a file of its own, such as `tools/places/orchard-wider.ts`, made of `Wider` pieces that `widen()` adds to the region. `scenes.ts` has the scenes and helpers. Coordinates are metres on the joined map as it was before any of this. New ground past the top or left edge moves the map's corner, and `dress.ts` writes by how much to `moved` in `world.json`. `src/sim/corner.ts` applies it to quest spots and verses, and the save keeps nothing that depends on it.
- `spots` are the quiet corners. Each needs a name and a line under `nooks` in `story.json`. `sites` gives an optional boss its place and the area it belongs to.
- Where the ground stands high, `fill` closes the gaps between gardens with lawn and hedges.
- `tools/places/*.ts` is the world as it was set out by hand, one file to a region, in metres on the joined map: ground, houses, hedges, landmarks, scenes, packs and the rings of the optional bosses. `node tools/dress.ts` checks it, adds the small growth and writes `src/data/world.json`. Run it with no names after any change there or to the quests' pieces. It reports anything that stands on nothing, blocks a path or lets somebody walk round a gate.
- A piece can answer to what has happened: `when` (it is only there then), `still` (it stops moving) and `lit`. Each takes a fact from `facts()` in `src/sim/places.ts`, such as `seed`, `done_dawn2`, `clear:court`, `st:sluice2.v1`, `q:S19` or `q:S04:1`. `!` turns one round and `&` joins two.
- Supplied sheets are never written to. `tools/redraw.ts`, `tools/world.ts` and `tools/bestiary.ts` copy them and write only the lookups.

### The optional bosses

- `from` in `chiefs.json` is the chapter each comes in, and `about()` in `sites.ts` reads it. A story that already has a record of its quest may meet it earlier.
- `src/data/bestiary.json` is the pack's own layout, `chiefs.json` the 36 and how each fights, and `sites` in each file of `tools/places` says where they stand. `src/sim/sites.ts` seats them.
- One wakes when she steps into its ring. `roomy()` in `src/sim/foes.ts` opens the ring as the fight starts, wider for Kit and Sera. Hidden ones have no body until their trace is solved (`key_<id>`) and she calls them.
- Beating one writes `enc_<id>` once, in the same save as what it drops. None of them opens a gate or counts towards clearing an area.

### The campaign

- The riddles' pictures are drawn in `tools/forge/pictures.ts` on the table in `pix.ts`, and the benches and wide pieces in `benches.ts`. `node tools/art.ts tokens` packs them into `assets/ui/tokens.png`, `boards.png` and five `bench-*.png`. `src/ui/riddles.ts` has one board for each kind of riddle. A name that starts with `c-` is one side of a decision, `g-` a keepsake and `v-` a sign of the rhyme.
- **Chapters** are in `src/sim/chapters.ts`. `chapterOf(p)` works out the chapter from the flags and quests in the save, so there is nothing to keep in step. The words are in `src/data/quests.json` under `chapters`, `verses` and `asides`.
- **The optional quests** are the rest of that file. Each has a `kind`, a `district`, the `chapter` it starts with, a `giver` or a `note`, its `steps`, and what it leaves. A step is a spot (`at`), several (`each`), somebody to beat (`foe`), somebody to talk to (`who`) or the seed (`memory`). It can hold a `puzzle` or the quest's `choice`. `src/sim/quests.ts` has every field with its meaning.
- `src/sim/errands.ts` plays them: what is near, who wants a word, what follows an answer, and `finish()`, which pays and saves once. `Game` only asks it once the story has nothing to say.
- A quest's record is `p.side['bw_s19']`. Keep those names and the order of the two choices.
- **Shortcuts** are `way`: a bar that stays until the quest is done, and ground that is drawn from the start or only afterwards (`g`). `behind` names a story flag when the way crosses one of the story's gates. Both bars have to go.
- **Riddles** have ten boards in `src/ui/riddles.ts`. To add one, give it a `kind` in `quests.ts`, an answer in `solution()` and a board. `tests/browser/errands.mjs` solves every one with a thumb on two sizes of phone.
- **What is left in the world** is `left` and `way.props`, read by `src/sim/leavings.ts`. The pictures are in `tools/forge/trinkets.ts`.
- `docs/QUESTS.md` is the whole list with its answers. `node tools/questbook.ts` writes it.
- **The hatch**: `Game.answered()` after the last note, then `review()`, then the page with the three endings. `witnesses()` says whose memory is missing and where it is. `endingLines()` in `conversations.ts` puts in what she did for the neighbours. The last line of each ending always stays last.

### The walk into town

`src/sim/lane.ts` runs seven lessons along `tools/places/harbour-lane.ts`. What each asks goes by the hero's own moves. A new story starts there and comes back there until it has been walked.

## Zones, packs, tempering, bosses and the interface

### One map to a region

- `src/data/rooms*.json` still hold each area in its own coordinates, starting at 0, 0. `src/data/zones.json` says where each one sits, and lists the passages between them. `src/sim/zones.ts` joins them into `ZONES` when the game loads. `ROOMS[id]` and `ZONES[zone].areas` are the same area in the two sets of coordinates.
- `World` takes a zone, the area to start in and the areas already clear. It keeps `areas`, `gates` and `here`. An area wakes when she comes near it, and its gate opens when everything in it that isn't `free` is down. A `free` enemy belongs to a pack and never holds a gate.
- A run (`Profile.run`) lasts for a whole zone. `Game.enter` opens the map an area belongs to and sets her down at its start.
- `tools/fill.ts` writes `src/data/fill.json`: side paths, packs, leaders, breakable things and chests. It is seeded, so it gives the same file each time. Change the tool and run `node tools/fill.ts`, then `node --test tests/zones.test.ts`, which checks that everything can be reached.

### New enemies

Twelve kinds, three to a region, and the small one a Blot leaves. Twelve more came with the bestiary. All of them, and the 36 optional bosses, are drawn on the sheets in `art/bestiary`, with twelve drawings to a row. The first 17 enemies are in `art/animations`, with six. All 78 were redrawn together: `art/pixel-sprites` has the pack's instructions, roster and index of frames.

After changing a sheet in `art/bestiary`, run `node tools/bestiary.ts` and `node tools/art.ts masks`, then `node --test tests/bestiary.test.ts`. Three lists at the top of that tool put right what the sheets can't: `art/bestiary-tidy` marks scraps of background to leave out, `STANDS` names those who walk but are drawn above the ground, and `PLAIN` whose special blow shouldn't be seen. Take a name off once its sheet is redrawn. Numbers are in `src/data/enemies.json`. Fields worth knowing: `swarm`, `split`, `boom`, `asleep`, `chorus`, and on an attack `fan`, `times`, `jump`, `leaves`. Whose memory each one holds is under `masks` in `src/data/story.json`. Any sheet can be swapped for another of the same size.

### Getting stronger

- There is no gear. `temper` has four tracks of nine steps, `keeps` and `worn` are keepsakes, `bag` and `sack` are finds and the bag they are in, and `brass` is bell brass. The numbers are in `src/data/items.json` and the rules in `src/sim/rules.ts`.
- Saves are version 2. `src/save/save.ts` turns a version 1 save's gear into tempering, keepsakes, crowns and brass. Keep that step.
- A new level calls `World.surge()`. Its size, damage and push are under `surge` in `src/data/tuning.json`.

### Bosses

Each fight script in `src/sim/foes.ts` reads `phaseOf(f)` and picks from a longer list of moves as it goes. `due(f)` is true at the end of a part, `turnOver` changes over, and health can't drop past the end of a part before that. Warnings, damage, speeds and gaps are in `src/data/enemies.json`. `tests/more.test.ts` holds them to three parts, each pressing harder than the first.

### The interface

- `src/ui/hud.ts` is what stays on screen, `src/ui/ui.ts` the menus, `src/ui/chart.ts` the maps. The waypoint comes from `Game.guide()` and is only ever drawn on the round chart.
- Frames are pictures in `assets/ui/kit/`, used as `border-image`. `dress()` in `src/ui/icons.ts` hands them to the style sheet as `--k-...`, so that the single-file build works. Icons are one sheet. Both come from `art/redraw/ui` through `tools/redraw.ts`.
- `src/ui/show.ts` scripts the 36 talent previews. Each is a small real fight, played behind a hole cut in the page.
- The rules from the brief still hold and are tested in seven layouts: buttons of 48 px, 8 px between them, text of 16 px.

## Dialogue update

This revision includes the earlier menu, world, opening, audio and movement redesign. Retain the existing saves.

### How to play it

Choose **Talk** on a quest, conversation, memory or forge screen to ask optional questions. At the hatch, choose **Talk to Nell**. Back returns to the original screen, so opening a conversation does not accept a quest, pay another reward or buy anything. On a decision screen, Back defers the decision. Tapping one of the two answers records it for this save. The Journal lists the answers under **Promises**.

A short route through the new material is to play as Sera and ask Mara where the extra loaf goes. Split it between the children, then speak to Pell. His next greeting changes. The basket appears by the steps on the next visit to Hearth Quay. Kit presents the Archive quest when Sera is the player. For the other three heroes Sera presents it.

| Who | When the question opens | Who responds to the two answers |
| --- | --- | --- |
| Mara | First visit | Pell or Tobin |
| Tobin | First visit | Minnow or Harl |
| Lio | Return the brass seed | Harl or Mara |
| Oren | Hand in the Foundry casting | Tobin or Wenna |
| Wenna | Clear the Scriptorium | Lio or Mara |
| Nell | Meet her at the hatch | Vale, with a change to the opening of each ending |

The consequences are narrative. Some answers also place props on the next visit, change supper scenes or add a detail to the ending. They do not award items, alter stats or unlock endings. Returning the same three witness memories still opens the gates. Keeping the log now continues to Nell’s tune and the hatch. Talk to her again to return it later.

### Editing the writing

- `src/data/story.json` contains the revised quest offers, memory exchanges, supper and main story scenes.
- `src/sim/conversations.ts` contains all ten named NPCs, all four possible siblings, hero reactions, short market lines, topics, the six decisions and their consequences. Each save uses the existing numeric flags map with keys such as `word_mara`. Values 1 and 2 refer to the saved answer order. Preserve this order when editing. Old saves with no flags start undecided.
- `src/sim/game.ts` controls normal greetings, story priority, save calls and which props appear on a return visit. The same choice cannot be committed twice. `src/ui/ui.ts` handles the optional panels and Journal. Keep the visible warning above the two answers.
- The **Market chatter** setting in `src/save/save.ts` defaults to on. It shows nearby speech as short text on the quay. These lines have no voice recordings. `src/main.ts` hides them during menus, supper and combat.
- `tests/conversations.test.ts` checks all 52 speaker and hero pairings, twelve outcomes, save recovery, progression, endings and ambient timing. `tests/browser/dialogue.mjs` exercises the interaction with large text on a 667 × 375 touch viewport.


## What to review

- **Title and menus** — New journey opens the save ledger. Selecting a hero shows their portrait, full figure and combat style. Tapping a skill plays its own animation. Pause leads to the map, satchel, talents, journal and settings, which are five pages of one book. See `src/ui/ui.ts` and `src/ui/style.css`.
- **In play** — Check the level badge, health, charges, crowns and brass, the round chart and its arrow, boss health, action labels and cooldowns. The mobile interface retains left-handed controls and large text. See `src/ui/hud.ts`.
- **Opening** — Four illustrations dissolve through five captions in about 17 seconds. The final line depends on the selected hero. The opening supports Skip, Escape, Enter and reduced motion. It loads hero sheets in the background. The image in `assets/ui/prologue.jpg` is a two-by-two sheet. The first four captions live in `src/data/story.json` and the last in `src/ui/prologue.ts`.
- **Running** — The four heroes keep their original sprites. A stride straight up or down the screen covers more ground (`VERTICAL_RUN`), and the hero also runs about half as fast again that way (`move.even` in `src/data/tuning.json`), so a vertical cycle takes about 410 ms and looks three quarters as fast as sideways. Sideways speed is unchanged. Actual displacement drives phase. Check a turn from vertical into diagonal movement without stopping. Dust and footsteps follow the two halves of the sampled frame sequence. The tuning point is `VERTICAL_RUN` in `src/render/motion.ts`. The diagonal and horizontal stride distances are unchanged.
- **Pip** — His eight sheets are in `art/footwork/pip/`, as supplied. `src/render/motion.ts` lays their clips over the animation pack's, which keeps only his sleep. He faces any of eight ways with the same helper as the heroes, keeps his stride through a turn and holds his heading when he stops. Each attack is settled as it starts: a leaping bite, or a scratch every other time when his target is within `pip.beside` metres (`src/data/animations.json`). The contact drawing of either lands on the fight's own hit, and there is only ever one hit.
- **World** — Check the boardwalk below Hearth Quay’s market, both Orchard detours, the sluice and casting catwalks, the Archive reading loop, and the bridges on the later Tower climbs. Approach the clockwork arenas and check the warnings against the new floors. The four `src/data/rooms*.json` files define geometry and dressing. The renderer bakes brass borders and thirteen-division dials into the floor mesh in `src/render/room.ts`. Each region has its own lighting and water in `src/render/looks.ts`.

## Playing from a web address

The pack in `dist/web` is meant for any https host. `src/begin.js` goes into its `index.html` and starts the game. `src/sw.js` becomes its service worker, and `tools/build.mjs` gives it a list of every file with a hash of its contents.

- A first visit plays at once. The worker keeps the program, and from then on whatever the game fetches
- `?keep` in the address does what the Home Screen does: it goes on to keep everything. `document.documentElement.dataset.left` counts down to 0
- On later launches it looks for a newer worker for up to five seconds, lets it take over and reloads before anything has begun
- The page on Claude and the one-file game have neither. Neither needs them

## Audio

The seven instrumental loops use local MP3s. The title, opening, rest stops and ending share **home**. Each region uses its own music and all bosses share **hunt**, with layers over it that differ for each boss (below). Eleven WAVs supply the bell, blade sounds, impacts, three footsteps, lock, coin and chime. Music crossfades when cues change. The original Web Audio code supplies other cues, water, voices and a fallback for unavailable recordings. Audio starts with user interaction.

**The boss music builds with the fight.** `src/audio/layers.ts` holds what joins the recording and when. The recording is never altered.

| Part | What you hear |
| --- | --- |
| Before the first blow | The recording, muffled, as if behind a door |
| Phase 1 | The door opens, and the boss's own sound begins: the Hart's hooves and horn, the Foreman's anvil, the Index's clock, the tower bell |
| Phase 2 | A crash on the beat, then war drums and a low pulse, and more of the boss's own sound |
| Phase 3 | Everything at once, a semitone higher and 6% faster, with strings, or six bells ringing a plain hunt in the tower |
| She falls | The layers stop and the recording drops back behind the door |
| The boss falls | The rest music |

The layers are counted on the recording's own beat (132 a minute, in A minor), through its loop and the change of speed. If `hunt.mp3` is ever replaced, set its tempo, length and first beat in `HUNT`, and keep to A minor or move the notes. Changes land on the next half bar. With the fallback synthesis only the drums and other unpitched sounds join in, because each fallback tune has a key of its own. Warnings grow louder along with the music.

Keep `src/audio/layers.ts`, `src/audio/recordings.ts`, `src/audio/audio.ts`, `assets/audio/` and the asset inclusion and MIME changes in `tools/build.mjs` together. Check music and effect volumes separately on phone speakers, especially during a boss wind-up.

## Moving scenery

Added after the dialogue revision. Fourteen supplied loops replace the still drawing of banners, lanterns, candles, braziers, furnaces, mounted gears, lit desks and the tower clockwork. The pack is in `art/scenery-loops/` with its own `START-HERE.md`. The packed sheets are `assets/sprites/env.png` and `env2` to `env4`, each loaded with the matching `scene` sheet.

`src/render/scenery-motion.ts` is the supplied helper and matches by sheet and prop name, so `scene2` brazier moves and the orchard's `scene` brazier does not. Cold furnaces, unlit desks and the flat gear stay still. To move another prop, add its frames to an `env` sheet and one `add(...)` line to the helper. If a loop sheet can't load, the still drawing is used. Run `node tests/touch.mjs loops art` after a change.

## Verification

The source passed the type check, a clean local build and 207 automated tests, including all heroes through all endings. Two timing expectations in `tests/motion.test.ts` now check the new vertical stride. The existing horizontal, diagonal, collision and campaign checks remain. `tests/crossings.test.ts` checks nine routes and verifies the engraved dials stay on the floor.

Browser checks use Chromium with software graphics and emulated touch. The dialogue revision covered 29 panels in seven configurations and the optional conversation flow with large text. The previous redesign also covered targeted two-thumb aiming, the complete opening with Ren, offline launch, save and resume, blocked storage and decoding every new audio asset in both packaging modes. The command below includes the wider set of browser checks.

The offline test now shuts down the local server while checking the cache. Two aiming checks use a quarter second of simulation time after release so a slow software renderer cannot consume the wait before the cast resolves. The spell still has its original 200 ms delay and the placement checks are unchanged.

See `docs/browser-results.json` for the groups run on this revision. Earlier checkpoint and test reports are historical. To repeat the mobile checks with Playwright and Chrome available, use the following command after building.

```sh
node tests/touch.mjs layout dialogue controls offline recordings opening
```

Physical iPhone and Android testing is still needed for frame pacing, audio balance, safe areas and thumb reach. The dialogue revision keeps the combat rules, item balance, save version and original character sheets.

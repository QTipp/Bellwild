# Bellwild · The Thirteenth Toll

## Start here

This directory contains the revised game source and all runtime assets. The changes are implemented. If you have a newer branch, compare it against this directory before merging. Preserve later gameplay and save changes. Build locally with Node 22.18 or newer.

```sh
npm ci
npm run all
```

The archive omits `dist/` and `node_modules/`. The build tool regenerates both forms of the game locally. The original asset packs and their checksums are included. The opening art and audio are runtime assets and should travel with the source.

## Dialogue update

This ZIP already includes the complete menu, world, opening, audio and movement redesign. Use this revision as the source for the next build. Retain the existing saves.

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

- **Title and menus** — New journey opens the save ledger. Selecting a hero shows their portrait, full figure and combat style. Tapping a skill plays its own animation. Pause shows the current room and objective. The shop, talents, dialogue, journal and settings share the new theme. See `src/ui/ui.ts` and `src/ui/style.css`.
- **In play** — Check the level badge, health, charges, crowns, objective, boss health, action labels and cooldowns. The mobile interface retains left-handed controls and large text. See `src/main.ts`.
- **Opening** — Four illustrations dissolve through five captions in about 17 seconds. The final line depends on the selected hero. The opening supports Skip, Escape, Enter and reduced motion. It loads hero sheets in the background. The image in `assets/ui/prologue.jpg` is a two-by-two sheet. The first four captions live in `src/data/story.json` and the last in `src/ui/prologue.ts`.
- **Running** — The four heroes keep their original sprites and movement speed. Screen up and down use 70% of the previous animation rate at the same travel speed. The normal 432 ms cycle now takes about 617 ms vertically. Actual displacement drives phase. Check a turn from vertical into diagonal movement without stopping. Dust and footsteps follow the two halves of the sampled frame sequence. The tuning point is `VERTICAL_RUN` in `src/render/motion.ts`. The diagonal and horizontal stride distances are unchanged.
- **World** — Check the boardwalk below Hearth Quay’s market, both Orchard detours, the sluice and casting catwalks, the Archive reading loop, and the bridges on the later Tower climbs. Approach the clockwork arenas and check the warnings against the new floors. The four `src/data/rooms*.json` files define geometry and dressing. The renderer bakes brass borders and thirteen-division dials into the floor mesh in `src/render/room.ts`. Each region has its own lighting and water in `src/render/looks.ts`.

## Audio

The seven instrumental loops use local MP3s. The title, opening, rest stops and ending share **home**. Each region uses its own music and all bosses share **hunt**. Eleven WAVs supply the bell, blade sounds, impacts, three footsteps, lock, coin and chime. Music crossfades when cues change. The original Web Audio code supplies other cues, water, voices and a fallback for unavailable recordings. Audio starts with user interaction.

Keep `src/audio/recordings.ts`, `src/audio/audio.ts`, `assets/audio/` and the asset inclusion and MIME changes in `tools/build.mjs` together. Check music and effect volumes separately on phone speakers, especially during a boss wind-up.

## Verification

The source passed the type check, a clean local build and 207 automated tests, including all heroes through all endings. Two timing expectations in `tests/motion.test.ts` now check the new vertical stride. The existing horizontal, diagonal, collision and campaign checks remain. `tests/crossings.test.ts` checks nine routes and verifies the engraved dials stay on the floor.

Browser checks use Chromium with software graphics and emulated touch. The dialogue revision covered 29 panels in seven configurations and the optional conversation flow with large text. The previous redesign also covered targeted two-thumb aiming, the complete opening with Ren, offline launch, save and resume, blocked storage and decoding every new audio asset in both packaging modes. The command below includes the wider set of browser checks.

The offline test now shuts down the local server while checking the cache. Two aiming checks use a quarter second of simulation time after release so a slow software renderer cannot consume the wait before the cast resolves. The spell still has its original 200 ms delay and the placement checks are unchanged.

See `docs/browser-results.json` for the groups run on this revision. Earlier checkpoint and test reports are historical. To repeat the mobile checks with Playwright and Chrome available, use the following command after building.

```sh
node tests/touch.mjs layout dialogue controls offline recordings opening
```

Physical iPhone and Android testing is still needed for frame pacing, audio balance, safe areas and thumb reach. The dialogue revision keeps the combat rules, item balance, save version and original character sheets.

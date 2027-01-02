# Checkpoint

Where the game stands. [CLAUDE-HANDOFF.md](CLAUDE-HANDOFF.md) explains how it works, and [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md) has the last measurements.

## Done

- **The whole story is playable**: a walk into town that teaches each hero's moves, twenty chapters, the hatch, three endings, credits, album and harder routes
- **Five regions, 15 neighbourhoods and 45 landmarks**, with a sea chart, regional maps and the round chart. The four outside town have 16,000 to 21,000 m² of ground each and 46 quiet corners between them
- **46 optional quests** with 36 riddles. Each leaves something behind: a keepsake, a way that stays open, or a change in the world
- **Every boss of the story in three parts**, and 36 optional ones that stand in rings of their own, far apart, and come chapter by chapter once the Hart is beaten
- All four heroes, 36 talents with live previews, tempering, 20 keepsakes, finds and the bag, memories and respec
- **Supplied art, used untouched**: every character, creature, icon, frame, effect and piece of scenery. Checksums are in `art/`
- Offline build, single-file build, saves with recovery, settings, large text, left-handed layout, and play on a screen that won't rotate

## Still open, labelled honestly

- **Nobody has run it on a real phone here.** The list of what to look at is in `docs/TEST_RESULTS.md`
- **The campaign asks for clothes as rewards.** The heroes have one look each, so these are pages in the journal
- **A few of the newest enemy sheets have small faults**, which the game works round. `docs/FOR_ASTRA.md` lists what to send again
- **Houses, halls, walls and the quests' oddments are drawn for the game.** `docs/ART_NEEDED.md` lists them, in case they should be redrawn
- **Fights are drawn from two sides**, as supplied

## Where things are

| | |
| --- | --- |
| Rules, fights, bosses, quests | `src/sim/` |
| Areas, enemies, items, story, quests, tuning | `src/data/` |
| Drawing | `src/render/` |
| Menus, maps, riddles and touch | `src/ui/`, `src/input/` |
| The world, set out by hand | `tools/places/`, `tools/dress.ts` |
| Animations | `art/animations/`, `art/footwork/`, `art/redraw/`, `art/bestiary/`, `src/render/motion.ts` |
| Everything drawn for the game | `tools/forge/` |
| Tests | `tests/` |

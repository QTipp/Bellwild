# Checkpoint

> Historical notes from the supplied build. For the current redesign and verification see [CLAUDE-HANDOFF.md](CLAUDE-HANDOFF.md).

## Done

- **Every milestone in the brief is playable**: the opening, foundry, archive, tower, hatch, three endings, credits, album and harder routes
- All four heroes, 36 talents, 12 relic effects, loot, shop, buy back, loft, comparison, quests, memories and respec
- **Supplied animations: all 138 sheets, 994 sequences and 6,540 frames**, played through the pack's own `player.js`. Heroes move and fight in eight directions, enemies wind up, strike, stagger and fall, townspeople talk, and Pip runs, bites and naps
- **Supplied footwork: all sixteen diagonal runs**, twelve drawings each. Planted boots stay on their spot of floor at any speed
- Pip keeps to Kit's pace
- **Supplied scenery: all 60 foundry, archive and tower pieces, with their floors and walls.** Linked drawings swap with the game: valves and furnaces, desks and mirrors, winches, cords and the hatch
- Nothing is cut off by the floor. A test draws all 6,540 character frames and every placed object on the ground and counts the pixels
- Nothing stands on open water or hangs over an edge, and later-act floors end exactly where walking ends
- Offline build, single-file build, saves with recovery, settings, large text, left-handed layout, and play on a screen that won't rotate
- Test suites and `docs/TEST_RESULTS.md`

## Still open, labelled honestly

- **Orchard and quay pieces** (40) are registered as extras, as their prompt asks. Those two areas keep the scenery they had, drawn in code. The foundry uses the quay's barrels and gondola
- **Fights are drawn from two sides**, as supplied. `docs/ART_NEEDED.md` lists optional extras
- The round boss arenas, carpets, grates, planks and mossy floor edges are drawn in code, using shades taken from the supplied floors
- The cat and the ducks are lifted from the brief's paintings

## Next

1. Decide whether the orchard and quay should use the supplied pieces too
2. Test on real phones. The list is in `docs/TEST_RESULTS.md`

## Where things are

| | |
| --- | --- |
| Rules, fights, bosses | `src/sim/` |
| Rooms, enemies, items, story, tuning | `src/data/` |
| Drawing | `src/render/` |
| Menus and touch | `src/ui/`, `src/input/` |
| Animations | `art/animations/`, `art/footwork/`, `src/render/motion.ts`, `src/data/animations.json` |
| Scenery importer | `tools/forge/scenery.ts` |
| Tests | `tests/` |

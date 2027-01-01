# Decisions made about gaps in the brief

> Historical notes from the supplied build. For the current redesign and verification see [CLAUDE-HANDOFF.md](../CLAUDE-HANDOFF.md).

## Look

- **The animation pack is played exactly as supplied.** The game reads the pack's own sheets, `manifest.json` and `player.js`, unchanged and at their own paths. Whole cells are drawn on whole pixels, on the supplied foot points. Nothing is turned, stretched, blended or mirrored in code.
- **The four heroes' diagonal runs come from the footwork pack**: twelve drawings each, read from its own `diagonal-runs.json`. They are looked up first, and everything else falls back to the animation pack.
- **Only ground covered on foot moves the stride.** One full diagonal stride is 96 by 48 pixels of floor, as the pack asks, so a planted boot stays on its spot. Time, the camera, dodges, attacks, blows and room changes don't move it. One stride carries through every turn, and straight runs keep their own pace.
- **Pushing at a wall, a hero stands** after a tenth of a second instead of running on the spot, and the stride goes on from where it stopped.
- **Directions suit this view.** Paths slope 27 degrees on screen and a thumb pushed to a corner points 45. Both now count as the same diagonal, with room to spare, so a wobbling thumb never swaps the drawing.
- **The camera shares the hero's rounding to whole pixels** while it follows her, so she holds still on screen instead of trembling.
- **The fight keeps the time, and the drawings follow it.** Each move's contact frame is on screen on the tick the blow lands. The frames before and after are spread to fit. `src/data/animations.json` holds those moments, and a test measures them against real fights.
- **The two swing frames before an enemy's contact play inside the end of its warning**, which is 0.11 seconds. Contact is then drawn as the damage lands, not after it. The raised pose is still held for at least 0.2 seconds, and the ground warning is untouched.
- **A rush repeats its three travelling frames until it stops**, then plays the recovery frame. The Hart, the Index, the Row Warden, the Scribe and the Proofreader all do this, because their rushes last as long as the ground they cover.
- **Fights are drawn from two sides**, as supplied. An enemy attacking up or down the screen shows the nearer side, and its aim and ground warning stay true.
- **Ren's Slip has no wind-up in the rules**, so its crouch takes the first 0.05 seconds. **Kit's Snare** is drawn as a trap being set down, while the rules throw it. The throw effect still shows where it lands.
- **Bosses flinch only at heavy blows**, and no blow ever interrupts a warning.
- **A line of talk lasts as long as it takes to say**, then the speaker listens. The two townsfolk with no fixed place walk short rounds on the quay. Everyone at a counter, stall or step stays there.
- **Pip keeps about two metres behind Kit**, starts when Kit is well ahead and eases to a stop. A bite on a far target takes up to 0.7 seconds instead of always 0.26, so you can follow him. Two marks at once mean two bites, one after the other. He naps after nine quiet seconds.
- **Heroes are about 96 px tall on a 738-line view**, which is 13% of its height.
- **Foundry, archive and tower use the supplied scenery** at its own scale, on its own ground points. Rooms were laid out again to fit: bookcases, furnaces and desks stand with their backs to a wall, and each solid matches the object's real footprint.
- **Orchard and quay keep the scenery they had**, as the scenery prompt asks. Their 40 pieces are registered as extras, and the foundry borrows the barrels and the gondola.
- **The clock hangs in the gothic arch.** The dial was drawn without a stand and fits the opening exactly. The arches stand in back corners, where they never hide a fight, and you can walk through them.
- **Turning a valve puts out that room's furnaces.** The cold furnace drawing needed a moment in the story, so the line about the furnace was reworded to match.
- **The hatch opens when Nell asks you to open it**, and stays open.
- **The taut cord runs on upward.** The supplied piece stops at head height, so its own top rows repeat until they fade out of sight.
- **Later-act floors end exactly where walking ends**, so arenas are round and slanting bridges are straight. Cranes, gears, statues and bookcases that stood in open water now have stone islands.
- **Paintings from the brief** appear only as the title picture, portraits, hero line-up and gear icons. The playable world never uses them, apart from the cat and the ducks, which are cut-outs from the paintings.
- **Fonts:** Crimson Pro and Outfit stand in for Cormorant and Jost.

## Fights

- The warning on the ground and the damage test are the same shape in the code, so they can't disagree.
- An exposed Hart or Foreman takes 1.6 times damage, and the Index 1.35.
- **Brace, Peal and Reap** act on press. Aimed skills act on release.
- **Slip** does no damage by itself. Its value is crossing a target and the talents that build on it.
- Two regular enemies at most wind up together.
- Auto-aim prefers mirrors and cords while a boss is sealed.
- **Winged enemies cross water to reach you, but never rest beyond it.** They back away, circle and swoop only over the floor, so a hammer or daggers can always follow.
- **Tuned after timing every fight with keen, average and clumsy autopilots:** below half health, the Foreman now waits 0.4 s before a second slam and warns for 0.95 s. Tower guards gained about 30% health and 20% damage.

## Loot and money

- At level 3, gloves cost 60 and charms 75. A Relic costs three times a Fine item.
- Crowns stay at 6, 8 and 25 per kill in every act. Only XP is multiplied by the act number.
- Oren's first stock is fixed, so page 11's prices and page 12's comparison are exactly what you see.
- The wayside chest always holds a Fine level 2 weapon with +12 HP. Mara's coat is a Rare level 3 with +4 armour and +5% speed.
- Drops go straight to your pack, or to the loft when it's full. A marker stays on the floor so you can compare them.

## Structure

- Each later region has three routes, two rooms each. Every route ends with a boat home and a supper.
- Valves, winches, pages and desks work by standing in a ring, so they need no extra button.
- Page marks are shapes (moon, key, leaf) as well as colours.
- You start a few steps from Mara instead of at the far end of the quay.
- Harder routes unlock after your first ending. They add pulsing vents and a guaranteed Rare from the boss.

## Technical

- The renderer is written for this game in WebGL2 instead of using a library. That keeps the whole program under 0.4 MB, including the animation index, and gives exact control over pixels.
- Character sheets stay as the pack saved them, one byte per pixel plus a colour table. That needs a quarter of the usual graphics memory, at most about 42 MB in the busiest room. Each room loads its own people and lets the last room's go.
- On a phone held upright the game pauses with a rotate hint, as the brief asks. A button there lays the game on its side for apps and phones whose screen won't turn.
- Fights run at a fixed 60 steps per second and are repeatable from a seed.
- Each save slot keeps two checksummed copies. A damaged one is skipped.
- If a phone can't keep up, resolution and particles drop first, then bloom. The art stays the same.

# Decisions made about gaps in the brief

## The campaign

- **Nothing optional is ever needed, and nothing optional waits.** The story's own hand-ins come before anything a neighbour asks. Each neighbour brings up one thing a visit, and can be turned down without it going away.
- **A chapter is worked out, never stored.** `chapterOf()` looks at what has already happened, so an old save opens the journal at the right page and nothing is paid twice.
- **Each quest keeps one record**: its state, step, choice, puzzle, win and reward, and whether the last word has been said. The record, its reward and the change in the world are saved together.
- **Beating somebody early counts.** The quest picks up at the step after.
- **Shortcuts never pass a gate the story has shut.** One of them, the little stair, crosses such a line. It keeps a grille of its own until that gate has been opened.
- **Side quests still give no XP or power of their own**, as the campaign asks. Their boss fights do.
- **No riddle can be failed.** A wrong try costs nothing and brings up **Show me**. Nothing depends on sound or on quick hands, and the swinging chimes wait to be caught.
- **Keepsakes from quests are only pages in the journal.** The campaign asks for clothes to wear, and the supplied heroes have one look each. So they are named, drawn and described there instead. One quest pays with a working keepsake.
- **The next step of one quest at a time is on the round chart.** The story takes the arrow back when that quest is done.
- **Endings keep their own words and last lines.** What she did for the neighbours goes in before the last line. Each ending then closes on a spoon put down beside a cup.
- **Coming back from the credits** restores the save from just before the choice, with every quest as it was.

## Regions and optional bosses

- **The paths and fights of the old rooms are still there.** The neighbourhoods were built around them, on ground that was empty.
- **Supplied pieces are never altered.** The supplied buildings were replaced, at the owner's request, by houses drawn for this game so that every street matches. Landmark names stay.
- **Walls stand only round the edge of a map.** Inside it there are hedges, rails and steps. The Tower's gardens stand 9 m above the lower town, so the gaps between them are filled with lawn.
- **The new ground joins the old in one place only for each area**, so that no gate can be walked round.
- **An optional boss stands in its own ring and never leaves it.** Nothing starts until she steps in, and she can walk out again. Its ring opens wider for the two heroes who fight from a distance.
- **Hidden ones are only there once their trace has been followed.** Their names stay out of the journal until then.
- **None of them is about before the Hart is beaten.** The first region belongs to the story's own first boss. From chapter 5 they come a few at a time, each in its own chapter, and somebody says so the next time she lands.
- **They keep their distance.** At least 64 m from a landing by the way she would walk, and 44 m from any other boss. `tests/wide.test.ts` holds them to it.
- **Quiet corners pay a little XP and nothing else.** They are for somebody who likes to look round, so nobody who doesn't is any worse off.
- **How many come at once grows with the story**: six in the orchard, ten in Brasswater, thirteen in the archive and fourteen in the tower. The rest hold back until there is room.
- **A creature's drawings are fetched when it is near**, so a phone never holds all 61.

## Maps and packs

- **Each region is one map.** The old rooms keep their layouts and sit side by side, joined by passages wide enough to fight in. A gate shuts behind each area until the enemies that belong to it are down. Boss rings shut while the fight lasts.
- **A run lasts for a zone.** What you clear stays clear until you choose an earlier landing. Falling starts only the area you fell in. Way bells heal, and bring you back to the stretch they stand before.
- **Only the original enemies open gates.** The wandering packs are extra: fight them, or outrun them. They wake when you come near or when a neighbour is hit.
- **At most three enemies wind up at once**, however large the crowd, so every warning can still be read. It was two before the packs came.
- **Pack leaders** have a gold ring and a habit. Restless ones are quick, Stubborn ones shield their pack, Ringing ones answer a fall with a ring of sound, and Clinging ones hold your feet.
- **Every new enemy is somebody's memory**, like the ones in the brief, and wears a blank white mask. The journal keeps a page of them under **Masks**.
- **Level 20 is reached at the top of the tower** by clearing each zone once, packs included. The level table climbs faster than the brief's to allow for five times the kills.
- **The waypoint is on the round chart, never in the world.** A gold arrow runs round the rim. Once the place is close enough to show, it becomes a pulsing pip that sits on the spot.

## Getting stronger

- **Faults in the newest enemies' sheets are worked round, not painted over.** Three who walk are let down onto the ground, and the Eraser's damaged special blow isn't shown. Where scraps of background were left, only those pixels are left out. The supplied sheets stay as they came, so a corrected one can go straight in.
- **Tempering replaces gear**, so nobody has to be redrawn to get stronger. Oren has four tracks of nine steps: Power, Armour, Health and Pace. His fire gets hotter as the story goes on and allows 2, 4, 7 and then all 9 steps.
- **Keepsakes do what Relics did.** There are twelve for everybody and two for each hero. Three are carried at once, and none of them shows on the hero.
- **Finds are only for selling.** The bag starts at ten slots and Oren sells four larger ones. When it is full, a find waits on the ground, and standing by it offers a swap. Anything you put by is never sold.
- **Coins, brass and hearts never take a slot.** Hearts stay on the ground until you need them. A beaten boss leaves five, so the walk to the boat isn't made on a sliver of health.
- **The arrow goes by way of the forge** once after each trip, if you can afford a step there.
- **Saves from before open as they should.** Nobody ends up weaker than the gear they wore.

## Bosses

- **Three parts each**, at two thirds and one third of their health. Nothing can take a boss past the end of a part in one go, and a roll falls between parts.
- **Each part adds attacks, and rests get shorter.** Warnings come between 1.5 and 5 times as often in the last part as in the first.
- **Damage went up by about a half.** Without tempering, the heaviest blow takes at least a quarter of a hero's health.
- **No warning is shorter than 0.65 seconds.**
- Measured with a test player who misses a quarter of the warnings and sees the rest 0.3 seconds late. See `docs/TEST_RESULTS.md`.

## Look

- **The floor in the foundry, archive and tower lies a little flatter**: a metre of it is drawn 18 pixels up the screen instead of 22. Those scenery pieces were drawn from lower down, and their far corners seemed to lift off the ground. The pieces are untouched.
- **Shade is worked out once as a room opens** and costs one extra look-up per pixel. It darkens the floor by a third at most.
- **The interface is brass, blue enamel, red cloth and paper**, after the brief's paintings. It is drawn at two pixels to a point, the same grain as the game.
- **A talent preview is the real thing**: the same simulation, hero and effects, with the talent learnt, playing behind a window in the page.
- **The animation pack is played exactly as supplied.** The game reads the pack's own sheets, `manifest.json` and `player.js`, unchanged and at their own paths. Whole cells are drawn on whole pixels, on the supplied foot points. Nothing is turned, stretched, blended or mirrored in code.
- **The four heroes' diagonal runs come from the footwork pack**: twelve drawings each, read from its own `diagonal-runs.json`. They are looked up first, and everything else falls back to the animation pack.
- **Only ground covered on foot moves the stride.** One full diagonal stride is 96 by 48 pixels of floor, as the pack asks, so a planted boot stays on its spot. Time, the camera, dodges, attacks, blows and room changes don't move it. One stride carries through every turn, and straight runs keep their own pace.
- **Running is evened out on screen.** The view shows ground at half size up and down, so one speed everywhere looked half as fast that way and felt heavy. Straight up or down now looks three quarters as fast as sideways instead of half, and the legs run at full rate with it. Sideways, dodges, enemies and every warning are as they were. The dial is `move.even` in `src/data/tuning.json`: 0 is the old way, 1 is the same speed in every direction.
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
- **Pip keeps about two metres behind Kit**, starts when Kit is well ahead and eases to a stop. A bite on a far target takes up to 0.7 seconds instead of always 0.26, so you can follow him. Two marks at once mean two bites, one after the other. He leaps in to bite, and when he is already beside his target he takes turns between a scratch and a bite. Each is one blow for the same damage. He naps after nine quiet seconds.
- **Heroes are about 96 px tall on a 738-line view**, which is 13% of its height.
- **Foundry, archive and tower use the supplied scenery** at its own scale, on its own ground points. Rooms were laid out again to fit: bookcases, furnaces and desks stand with their backs to a wall, and each solid matches the object's real footprint.
- **The scenery loops play exactly as supplied**: whole drawings, forward, at each loop's own rate, starting at a point set by where the prop stands, so neighbours don't pulse together. The game's existing lights are unchanged and no glow was added. The tower clockwork's new support frame stands within 8 pixels of the old feet, so walking round it is the same.
- **Orchard and quay keep the scenery they had**, as the scenery prompt asks. Their 40 pieces are registered as extras, and the foundry borrows the barrels and the gondola.
- **The clock hangs in the gothic arch.** The dial was drawn without a stand and fits the opening exactly. The arches stand in back corners, where they never hide a fight, and you can walk through them.
- **Turning a valve puts out that room's furnaces.** The cold furnace drawing needed a moment in the story, so the line about the furnace was reworded to match.
- **The hatch opens when Nell asks you to open it**, and stays open.
- **The taut cord runs on upward.** The supplied piece stops at head height, so its own top rows repeat until they fade out of sight.
- **Later-act floors end exactly where walking ends**, so arenas are round and slanting bridges are straight. Cranes, gears, statues and bookcases that stood in open water now have stone islands.
- **Paintings from the brief** appear only as the title picture, portraits, hero line-up and the bell on the Home Screen icon. The playable world never uses them, apart from the cat and the ducks, which are cut-outs from the paintings.
- **Fonts:** Cardo for titles and buttons, and Lora for reading.

## Fights

- The warning on the ground and the damage test are the same shape in the code, so they can't disagree.
- An exposed Hart or Foreman takes 1.6 times damage, and the Index 1.35.
- **Brace, Peal and Reap** act on press. Aimed skills act on release.
- **Slip** does no damage by itself. Its value is crossing a target and the talents that build on it.
- Auto-aim prefers mirrors and cords while a boss is sealed.
- **Kit and Sera can be steered, Ada and Ren can't.** Somebody who shoots may want to hit what isn't nearest, or lead a runner. A hammer only needs to turn to whoever is in reach.
- A pulled shot takes no longer and hits no harder than one that aims itself. It leans a little towards anybody close to the line, because a thumb on glass is only so exact. Turning aim assist off stops that.
- **Winged enemies cross water to reach you, but never rest beyond it.** They back away, circle and swoop only over the floor, so a hammer or daggers can always follow.

## Structure

- Each later region has three stretches, each with its own landing for the ferry, a boat home at its end and a supper.
- Valves, winches, pages and desks work by standing in a ring, so they need no extra button.
- Page marks are shapes (moon, key, leaf) as well as colours.
- You start a few steps from Mara instead of at the far end of the quay.
- Harder routes unlock after your first ending. They add pulsing vents, and everything pays half as much again.

## Technical

- The renderer is written for this game in WebGL2 instead of using a library. That keeps the whole program to 1.4 MB, with every quest, line of dialogue and the animation index in it, and gives exact control over pixels.
- Character sheets stay as the pack saved them, one byte per pixel plus a colour table. That needs a quarter of the usual graphics memory, at most about 60 MB in the busiest room. Each room loads its own people and lets the last room's go.
- On a phone held upright the game pauses with a rotate hint, as the brief asks. A button there lays the game on its side for apps and phones whose screen won't turn.
- Fights run at a fixed 60 steps per second and are repeatable from a seed.
- On a web address of its own, the game keeps a copy of itself for playing offline. It fetches what a place needs when she gets there, and only on the Home Screen does it go on to keep the rest: somebody having a look in a browser tab shouldn't pay for 149 MB. Each file is kept by its own contents, so a newer version fetches only what has changed.
- A newer version takes over before the game begins, never in the middle. If it can't be had within five seconds, the copy on the phone opens instead.
- Each save slot keeps two checksummed copies. A damaged one is skipped.
- If a phone can't keep up, resolution and particles drop first, then bloom. The art stays the same.

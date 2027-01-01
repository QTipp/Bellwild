# Test results

Build `b293e5301e16`, 2027-01-01. Written by `node tools/report.mjs` from the runs themselves.

| Suite | Result |
| --- | --- |
| Type check | pass |
| Rules, fights, rooms, campaigns, conversations, animations, scenery | 207 of 207 pass |
| Browser: art, animations, layout, touch, offline, sound, opening, conversations, full playthrough | 37 of 37 pass |

Machine: Intel(R) Xeon(R) Processor @ 2.10GHz, 2 cores, Linux 6.18.44, Node v22.24.0. Browser: headless Chrome with software graphics.

## Performance

Measured for 60 seconds in The Hall of Names (`index1`), with nine enemies and constant effects, at 844 × 390.

| | |
| --- | --- |
| Graphics | **Software only, with no graphics chip** (llvmpipe) |
| Frame time | median 66.7 ms, 95th percentile 116.6 ms, worst 133 ms (15 fps median) |
| Game logic | 0.44 ms a frame |
| Drawing calls | 0.70 ms a frame |
| Quality step chosen | lightest |
| Memory | 5 MB at the start, 10 MB after |

These numbers say the logic is cheap and memory holds steady. They are **not** a phone frame rate. That needs a real phone.

## Not tested, still to do on real devices

- iPhone and Android frame rate over 60 seconds in a busy room
- Safari on iPhone. Everything here ran in Chrome
- Heat and battery over a 20 minute session
- Thumb reach, vibration, sound balance and silent-switch behaviour
- Notches, the home indicator and Dynamic Island in both landscape directions
- Add to Home Screen, then a launch in flight mode
- A phone call or notification in the middle of a fight
- Readability by people, especially warnings for colour-blind players

## Browser tests

**Layout at the three brief sizes**

- Pass: 667×375: every menu and control fits (29 menus, 117 buttons)
- Pass: 667×375, large text: every menu and control fits (29 menus, 116 buttons)
- Pass: 844×390: every menu and control fits (29 menus, 124 buttons)
- Pass: 844×390, large text: every menu and control fits (29 menus, 120 buttons)
- Pass: 932×430: every menu and control fits (29 menus, 129 buttons)
- Pass: 932×430, large text: every menu and control fits (29 menus, 128 buttons)
- Pass: 390×844, laid on its side: every menu and control fits (29 menus, 132 buttons)

**Conversations**

- Pass: talk, decline, make a promise, check the journal, reload and hear from Pell (Large text, 667×375, Sera. Quest, Journal, Pell, Kit, shop and hatch verified.)

**Nothing cropped**

- Pass: No character is cut by the floor, in any frame of any animation (6732 frames on 142 sheets, every pixel showing)
- Pass: No scenery is cut by the floor, in any room (101 different pieces from 985 placed in 25 rooms)
- Pass: Nothing stands in front of a hero as she arrives, in any room (27 rooms, never less than 100% of her showing)

**Animations in the running game**

- Pass: All four heroes run, strike, use both skills and dodge in all eight directions (160 moves seen on screen)
- Pass: Running any way, she holds still on the screen: the camera and her pixels move as one (at most 0.02 of a pixel between pictures)
- Pass: Mara gestures while she speaks, then listens; everyone else waits
- Pass: Townsfolk with no fixed place stroll; everyone at a counter stays put (both townsfolk walked)
- Pass: Every room loads the people it needs before it shows them, and lets the last room’s go (most 45 MB (quay), slowest load 610 ms here)
- Pass: On a phone six times slower the same fight plays, with whole moves and nothing missed (8 pictures a second, 7 of 7 swings landed)

**Real multi-touch**

- Pass: move while aiming a skill, and it lands where the thumb pointed
- Pass: drag back to cancel: no cast and no cooldown
- Pass: swapping fingers never leaves a control stuck
- Pass: leaving the app in the middle of a dodge pauses, forgets the fingers and casts nothing
- Pass: portrait pauses behind a hint and turning back resumes safely
- Pass: a phone that won’t turn can play sideways: stick, buttons and aiming all follow
- Pass: a double tap buys one hammer
- Pass: attack toggle, left-handed layout and large text

**Offline and saving**

- Pass: the installed site starts a new journey with the network and the server gone (227 files stored on the first visit)
- Pass: the single file opens from disk, plays, saves and continues (46.9 MB)
- Pass: blocked storage still plays, and says so

**Music and sound effects**

- Pass: the score and sound effects decode on mobile web (home, quay, wild, forge, abyss, crown, hunt and 11 effects)
- Pass: the score and sound effects decode offline (home, quay, wild, forge, abyss, crown, hunt and 11 effects)

**The illustrated opening**

- Pass: the complete prologue leads into Hearth Quay with the selected hero (Four illustrations, five captions, Ren in Hearth Quay)

**Played through the interface**

- Pass: the first defeat plays the good side of the loaf, then restarts the room at full health
- Pass: pack, locks, loft and memory cases by touch
- Pass: Ada: the whole story, every ending, credits and album (348 real taps, 18 minutes of game time, level 20, 1511 crowns)
- Pass: Kit: a new save, title to the changed bakery, closed and reopened (32 real taps)
- Pass: Sera: a new save, title to the waiting bakery, closed and reopened (34 real taps)
- Pass: Ren: a new save, title to the waiting bakery, closed and reopened (32 real taps)

**Busy room**

- Pass: a busy archive room for a minute, nine enemies at once

## Rules, fights, rooms and campaigns

**Whole campaigns** (`tests/campaign.test.ts`)

- Pass: Ada: a new save, title to all three endings
- Pass: Kit: a new save, title to all three endings
- Pass: Sera: a new save, title to all three endings
- Pass: Ren: a new save, title to all three endings
- Pass: keeping every memory still reaches the hatch, and a late return of all three opens the gates
- Pass: every hero can also finish on basic attacks alone
- Pass: an average player, who misses a quarter of the warnings, wins every boss more often than not
- Pass: declining leaves the offer open, and accepting pins one objective
- Pass: reload at the turn-in: one coat, one payout, and the right words afterwards
- Pass: defeat keeps items and XP, restarts the room at full health, and never pays twice
- Pass: closing the game mid-route returns to the last safe room with nothing lost
- Pass: replaying a boss gives loot but never a second memory, quest or payout
- Pass: harder routes add a visible hazard and a guaranteed Rare
- Pass: Oren’s map pays on the ferry, his foundry once, and the workshop once
- Pass: town conversation follows the state of the quests

**Fights, every talent and relic, and every warning** (`tests/combat.test.ts`)

- Pass: holding attack swings every 0.55 s and each swing earns one pip, up to five
- Pass: a finisher costs three pips and does nothing without them
- Pass: dodge: free, 1.2 s recharge, 0.22 s of safety
- Pass: base kits match pages 14 to 17
- Pass: Brace: perfect inside 0.25 s, an ordinary block until 0.6 s, then nothing
- Pass: talent Broad rim: Brace lasts 0.3 s longer.
- Pass: talent True pitch: Perfect timing window grows to 0.4 s.
- Pass: talent Gatekeeper: Perfect blocks repeat the counter after 0.5 seconds.
- Pass: talent Clapper: Third Strike deals 40% more damage.
- Pass: talent Heavy hand: Third Strike staggers normal foes for 1 s.
- Pass: talent Bellsmith: Every third Strike emits a free 60% power wave.
- Pass: talent Far chime: Peal reaches 30% farther.
- Pass: talent Deep note: Peal slows by 30% for 3 s.
- Pass: talent Cantor: Peal pulls foes in, then hits again at half strength.
- Pass: talent Fletching: Arrows pierce one extra target.
- Pass: talent Long draw: Deal +25% beyond 5 metres.
- Pass: talent Deadeye: A hit on a marked foe sends a 75% arrow back.
- Pass: talent Red ribbon: Marks last 2 s longer.
- Pass: talent Sharp teeth: Pip’s bite deals 90% power.
- Pass: talent Packmaster: Pip bites marked foes every 1.5 s until the mark fades.
- Pass: talent Wide net: Snare gains 40% radius.
- Pass: talent Barbs: Snare deals 80% power on contact.
- Pass: talent Trapper: Volley plants a second Snare at the impact point.
- Pass: talent Blue oil: Pool lasts 2 s longer.
- Pass: talent Undertow: Pool slows by 30%.
- Pass: talent Tidecaller: A second Pool mirrors the first beneath Sera. Overlap hits once.
- Pass: talent Prism: Every third Spark forks at 50% power.
- Pass: talent Glass wick: Forks bounce to one more foe.
- Pass: talent Lamplighter: Flare fires three 65% Sparks at nearby foes.
- Pass: talent Salt ring: Casting Flare shields 8% HP for 3 s.
- Pass: talent Steady fire: While shielded, Spark gains 25% damage.
- Pass: talent Vesper: An intact expiring shield bursts for 180% power.
- Pass: talent Slipstream: Slip travels 25% farther.
- Pass: talent Back cut: Slip applies two bleed stacks.
- Pass: talent Ferryman: Reap at five stacks resets Slip instantly.
- Pass: talent Deep nick: Bleeds last 2 s longer.
- Pass: talent Open vein: Each stack deals 15% power per second.
- Pass: talent Harvester: Reap spreads consumed stacks to nearby foes.
- Pass: talent Hard turn: Dodging grants 20% speed for 2 s.
- Pass: talent Wake: Next Cut after a dodge strikes a wider arc.
- Pass: talent Privateer: Dodge through a hit to prime a free 120% Cut.
- Pass: relic The Bellfounder: Repeats Peal once at half power.
- Pass: relic The Long Answer: A perfect Brace also fills two pips.
- Pass: relic Second Thought: Volley fires again at half power after 0.5 s.
- Pass: relic Pip’s Ribbon: Pip’s bite also slows by 30% for 2 s.
- Pass: relic Borrowed Light: Flare leaves a small Pool for 2 s.
- Pass: relic Small Voices: Every fourth Spark fills an extra pip.
- Pass: relic The Last Boat: Reap heals 3% HP per stack consumed.
- Pass: relic Two Tides: Slip can be used twice before it recharges.
- Pass: relic The Second Door: The first hit in each room deals half damage.
- Pass: relic Wetfooted: Dodge recharges 0.3 s sooner.
- Pass: relic Warm Hands: Start each room with one pip.
- Pass: relic The End Piece: Finishers heal 4% HP.
- Pass: memories: breakfast, blueprint, test log, seed and Mara’s loaf
- Pass: every enemy attack hurts inside its warning, and only there
- Pass: every warning lasts at least 0.65 s and nothing hurts before it ends
- Pass: at most two regular enemies wind up at once
- Pass: Ada beats the Hart with basic attacks alone
- Pass: Ada beats the Hart after every pillar has gone
- Pass: Kit beats the Hart with basic attacks alone
- Pass: Kit beats the Hart after every pillar has gone
- Pass: Sera beats the Hart with basic attacks alone
- Pass: Sera beats the Hart after every pillar has gone
- Pass: Ren beats the Hart with basic attacks alone
- Pass: Ren beats the Hart after every pillar has gone
- Pass: a struck pillar opens the heart for two seconds; without one it tires after two patterns
- Pass: fights are deterministic

**Conversations and promises** (`tests/conversations.test.ts`)

- Pass: all residents and off-duty siblings have a story and a personal reaction for each playable pairing
- Pass: six decisions, twelve consequences, speech, local decoration and save recovery
- Pass: hidden choices and information stay locked until the right story beats
- Pass: keeping the log leads into the final note, with a later option to return it
- Pass: supper and all three endings reflect earlier answers without changing the base script
- Pass: market lines are proximity gated, rate limited and independent of combat randomness

**Bridges, boardwalks and dials** (`tests/crossings.test.ts`)

- Pass: new crossings have clearance for the hero along their length
- Pass: engraved dials stay on solid floors

**Supplied animations** (`tests/motion.test.ts`)

- Pass: every supplied file is byte for byte as it arrived
- Pass: all 138 sheets reach the screen with the supplied pixels: same shape, same colours, hard edges
- Pass: the game plays exactly the cells the pack lists: 994 sequences, 6,540 frames, by name and by alias
- Pass: nobody is missing: every hero, enemy, boss, resident and Pip has the clips the game asks for
- Pass: previews and notes stay out of the game
- Pass: the old two-key drawings, blends and bobbing are gone
- Pass: facing follows movement on screen, holds inside the dead zone, and doesn’t flicker on a boundary
- Pass: a wobbling thumb keeps one drawing, along a path and pushed to a corner
- Pass: the four footwork sheets reach the screen pixel for pixel, with hard edges, and only the sixteen diagonal runs use them
- Pass: each diagonal run shows its own twelve drawings by name, never a mirror, a repeat or another row
- Pass: at full speed all sixteen runs keep the planted boot on its spot of floor, both feet, drawing by drawing
- Pass: at half speed all sixteen runs keep the planted boot on its spot of floor, both feet, drawing by drawing
- Pass: one stride covers 96 by 48 pixels on a diagonal, and the straight runs keep their own pace
- Pass: turning carries the stride over: no restart, no half step, no jump
- Pass: at a wall the stride waits and she stands; it goes on from there when she does
- Pass: only ground covered on foot moves the stride: not time, a dodge, a blow, a skill or a change of room
- Pass: ada: every move, in all eight directions, lands its drawn contact as the fight lands the blow
- Pass: kit: every move, in all eight directions, lands its drawn contact as the fight lands the blow
- Pass: sera: every move, in all eight directions, lands its drawn contact as the fight lands the blow
- Pass: ren: every move, in all eight directions, lands its drawn contact as the fight lands the blow
- Pass: a held attack plays the whole swing each time and hits once per swing
- Pass: a dodge cuts a swing short: the swing never lands and never comes back
- Pass: running covers the ground it draws, stopping keeps the way she faced, and falling holds the last frame
- Pass: a knock plays its flinch to the end if she stands, and gives way at once if she runs
- Pass: Picker: warns, holds the pose, then strikes as the blow lands
- Pass: Row Warden: warns, holds the pose, then strikes as the blow lands
- Pass: Bellhand: warns, holds the pose, then strikes as the blow lands
- Pass: Stoker: warns, holds the pose, then strikes as the blow lands
- Pass: Casting Knight: warns, holds the pose, then strikes as the blow lands
- Pass: Scribe: warns, holds the pose, then strikes as the blow lands
- Pass: Clerk: warns, holds the pose, then strikes as the blow lands
- Pass: Proofreader: warns, holds the pose, then strikes as the blow lands
- Pass: Toller: warns, holds the pose, then strikes as the blow lands
- Pass: Roper: warns, holds the pose, then strikes as the blow lands
- Pass: Sexton: warns, holds the pose, then strikes as the blow lands
- Pass: The Hollow Hart: warns, holds the pose, then strikes as the blow lands
- Pass: The Brass Foreman: warns, holds the pose, then strikes as the blow lands
- Pass: The Index: warns, holds the pose, then strikes as the blow lands
- Pass: The Thirteenth Toll: warns, holds the pose, then strikes as the blow lands
- Pass: a Picker’s warning reads: raised by 0.4 s, held, and the sickle comes down on the beat
- Pass: the Hart’s rush: head down for the warning, leaps as it goes, gallops until it stops, then recovers
- Pass: stunned enemies sway until the stun ends; beaten ones fall once and stay down
- Pass: a blow makes a free enemy flinch once; it never interrupts a warning
- Pass: Pip’s bite closes as the fight counts it, then he trots back, and naps when Kit stands still
- Pass: Pip trots at Kit’s own pace, rests when he rests, and never fidgets or flashes across the room
- Pass: two marks at once mean two bites, one after the other
- Pass: a slow phone shows fewer frames of the same fight: same blows, same moments
- Pass: no room keeps more than 60 MB of character art in memory

**Rooms, routes and levelling** (`tests/rooms.test.ts`)

- Pass: quay: Hearth Quay
- Pass: orchard1: Orchard Causeway
- Pass: orchard2: The Old Bridge
- Pass: wayside: The Wayside Bell
- Pass: sidepath: The Drowned Row
- Pass: court: The Root Court
- Pass: kitchen: The bakery table
- Pass: shore: The far shore
- Pass: sluice1: Sluice Row
- Pass: sluice2: The First Furnace
- Pass: casting1: The Casting Floor
- Pass: casting2: The Second Furnace
- Pass: mould1: The Bell Store
- Pass: foreman: The Bell Mould
- Pass: stacks1: The Flooded Stacks
- Pass: stacks2: The Reading Room
- Pass: script1: The Scriptorium
- Pass: script2: The Copy Hall
- Pass: index1: The Hall of Names
- Pass: index: The Register
- Pass: dawn3a: Yesterday’s Dawn
- Pass: dawn3b: The Rain Gallery
- Pass: dawn2a: The Dawn Before
- Pass: dawn2b: The Lamplit Gallery
- Pass: dawn1a: The First Dawn
- Pass: belfry: The Belfry
- Pass: hatch: The Hatch
- Pass: whatever falls, even over water, its loot lands where you can reach it
- Pass: every hero can finish every ordinary fight, and nothing with wings stays out over the water
- Pass: each later region has three routes, each ends at the quay, and the last holds the boss
- Pass: first clears reach each act’s levels without repeating a route
- Pass: every spoken line has a speaker with a portrait or no name at all

**Rules, loot, shop, talents and saves** (`tests/rules.test.ts`)

- Pass: levels: 100 + 20 per level, excess carries, level 20 ends XP
- Pass: talent points arrive at 2, 4, 7, 10, 14 and 18, six in all
- Pass: talents need the node to the left, one trade only, and level 10 for a trade
- Pass: every level 18 build in the brief is legal, refunds in full, and can be rebuilt
- Pass: grade rolls follow 55, 30, 13 and 2 per cent at their exact edges
- Pass: modifiers: Plain none, Fine one, Rare two distinct, Relic two and a named effect
- Pass: the same seed gives the same loot
- Pass: nine dry kills force gear on the tenth
- Pass: drop rates: regular 12%, elite 50%, boss two pieces with one Rare or better
- Pass: a kill pays once
- Pass: a full pack sends the 25th item to the loft
- Pass: Oren’s shelf matches page 11: 120, 90 and 45
- Pass: comparison shows the whole change: power 12 to 16, HP 152 to 140
- Pass: buy and equip: 180 − 120 = 60, one new hammer, the old one kept, once only
- Pass: no purchase without funds or room, and nothing changes
- Pass: a bigger maximum never heals
- Pass: sell at a quarter, rounded down, and buy back at the same price
- Pass: equipped, quest and locked gear can’t be sold
- Pass: one active memory, and a returned one is gone for good
- Pass: saves: a failed write leaves the last safe one
- Pass: saves: a damaged newest snapshot falls back to the one before
- Pass: saves: every single byte of damage is caught or harmless
- Pass: saves: older formats step forward, newer ones are refused
- Pass: saves: slots are separate and export codes restore

**Supplied scenery** (`tests/scenery.test.ts`)

- Pass: every supplied scenery file is byte for byte as it arrived
- Pass: all 100 pieces are packed pixel for pixel, on their own ground points
- Pass: linked drawings swap with the state the game already keeps
- Pass: a changed piece keeps its place, and the ground under it is lit again
- Pass: every arch can be walked through
- Pass: the open ground around each boss stays open
- Pass: everything with a job has room to stand beside it
- Pass: the supplied floor and wall are on the ground and the walls of every later room
- Pass: the finished areas keep their own scenery, and previews never reach the game
- Pass: one adult is 98 px tall in every region
- Pass: nothing stands on open water or hangs over an edge: every object has ground under it
- Pass: later-act floors are drawn exactly as far as you can walk: round arenas, straight bridges, square corners

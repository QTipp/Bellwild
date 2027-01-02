# Test results

Build `cfebe9013abc`, 2027-01-02. Written by `node tools/report.mjs` from the runs themselves.

| Suite | Result |
| --- | --- |
| Type check | pass |
| Rules, fights, rooms, quests, campaigns, conversations, animations, scenery | 380 of 380 pass |
| Browser: art, moving scenery, animations, layout, touch, maps, quests, offline, sound, opening, conversations, full playthrough | 71 of 71 pass (56 on an earlier build) |

Machine: Intel(R) Xeon(R) Processor @ 2.30GHz, 2 cores, Linux 6.18.44, Node v22.24.0. Browser: headless Chrome with software graphics.

## Performance

Measured for 60 seconds in The Hall of Names (`index1`), with nine enemies and constant effects, at 844 × 390.

| | |
| --- | --- |
| Graphics | **Software only, with no graphics chip** (llvmpipe) |
| Frame time | median 116.8 ms, 95th percentile 150.1 ms, worst 183 ms (9 fps median) |
| Game logic | 1.75 ms a frame |
| Drawing calls | 2.77 ms a frame |
| Quality step chosen | lightest |
| Memory | 19 MB at the start, 22 MB after |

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

- Pass: 667×375: every menu and control fits (33 menus, 247 buttons)
- Pass: 667×375, large text: every menu and control fits (33 menus, 241 buttons)
- Pass: 844×390: every menu and control fits (33 menus, 252 buttons)
- Pass: 844×390, large text: every menu and control fits (33 menus, 247 buttons)
- Pass: 932×430: every menu and control fits (33 menus, 259 buttons)
- Pass: 932×430, large text: every menu and control fits (33 menus, 258 buttons)
- Pass: 814×352: every menu and control fits (33 menus, 248 buttons)
- Pass: 814×352, large text: every menu and control fits (33 menus, 246 buttons)
- Pass: 734×315: every menu and control fits (33 menus, 238 buttons)
- Pass: 734×315, large text: every menu and control fits (33 menus, 235 buttons)
- Pass: 390×844, laid on its side: every menu and control fits (33 menus, 252 buttons)
- Pass: 852×393 full screen on an iPhone: every menu and control fits (33 menus, 246 buttons)
- Pass: 852×393 full screen on an iPhone, large text: every menu and control fits (33 menus, 245 buttons)
- Pass: 812×375 full screen on an iPhone: every menu and control fits (33 menus, 245 buttons)
- Pass: 812×375 full screen on an iPhone, large text: every menu and control fits (33 menus, 241 buttons)
- Pass: 956×440 full screen on an iPhone: every menu and control fits (33 menus, 254 buttons)
- Pass: 956×440 full screen on an iPhone, large text: every menu and control fits (33 menus, 254 buttons)

**Conversations**

- Pass: talk, decline, make a promise, check the journal, reload and hear from Pell (Large text, 667×375, Sera. Quest, Journal, Pell, Kit, forge and hatch verified.)

**Nothing cropped**

- Pass: No character is cut by the floor, in any frame of any animation (27600 frames on 394 sheets, every pixel showing)
- Pass: No drawing made for the game is cut by the edge of its own cell (20760 drawings of enemies and 132 icons, each with clear space all round)
- Pass: No scenery is cut by the floor, in any room (429 different pieces from 5183 placed on six maps, and 272 drawings of the ones that move)
- Pass: Nothing stands in front of a hero as she arrives, in any room (27 rooms, never less than 100% of her showing)

**Animations in the running game**

- Pass: All four heroes run, strike, use both skills and dodge in all eight directions (160 moves seen on screen)
- Pass: Running any way, she holds still on the screen: the camera and her pixels move as one (at most 0.03 of a pixel between pictures)
- Pass: Pip runs all eight ways, leaps in to bite, scratches what is beside him, and still sleeps (1,1 s  0,1 sw  -1,1 w  -1,0 nw  -1,-1 n  0,-1 ne  1,-1 e  1,0 se)
- Pass: Mara gestures while she speaks, then listens; everyone else waits
- Pass: Townsfolk with no fixed place stroll; everyone at a counter stays put (both townsfolk walked)
- Pass: Every room loads the people it needs before it shows them, and lets the last room’s go (most 59 MB (court), slowest load 3020 ms here)
- Pass: On a phone six times slower the same fight plays, with whole moves and nothing missed (7 pictures a second, 11 of 11 swings landed)

**Real multi-touch**

- Pass: attack, skill, finisher and dodge are on screen wherever she is, whichever way the phone is held, and work in town too (844×390, 667×375, 390×760)
- Pass: move while aiming a skill, and it lands where the thumb pointed
- Pass: Kit and Sera shoot where the thumb on the attack button points, find the nearest again when it rests in the middle, and walk all the while (kit 844×390, sera 667×375, kit 390×844)
- Pass: drag back to cancel: no cast and no cooldown
- Pass: swapping fingers never leaves a control stuck
- Pass: leaving the app in the middle of a dodge pauses, forgets the fingers and casts nothing
- Pass: losing the focus for a moment, as a page inside an app does all the time, neither pauses nor lets go of a finger
- Pass: going somewhere else shows the chart, the name of the place and a bar that only fills up, and then makes way by itself (17 looks)
- Pass: nothing that opens on a tap has to wait for its picture: maps, portraits, pages and faces are all there already (21 pages and nothing fetched)
- Pass: the sprite viewer shows whoever is picked, whole, on a small phone, and has a way out
- Pass: portrait pauses behind a hint and turning back resumes safely
- Pass: a phone that won’t turn can play sideways: stick, buttons and aiming all follow
- Pass: a double tap at the forge pays once, and so does one on the counter
- Pass: attack toggle, left-handed layout and large text

**Offline and saving**

- Pass: a first visit keeps what the game needs and whatever she has used, and that much plays again with the server gone (202 of 422 files kept)
- Pass: on the Home Screen all of it is kept, a few files at a time, and then a new journey starts with the network and the server gone (422 files kept)
- Pass: a newer version takes over before the game begins and fetches only what has changed, and one that can’t be reached keeps nobody waiting (opens alone in 0.7 s, 1 file fetched for the newer version)
- Pass: the single file opens from disk, plays, saves and continues (198.0 MB)
- Pass: blocked storage still plays, and says so

**Music and sound effects**

- Pass: the boss music builds with every phase, and lets go when she falls or the boss does (loudness 0.036, 0.050, 0.079 in phases 1, 2 and 3)
- Pass: the score and sound effects decode on mobile web (home, quay, wild, forge, abyss, crown, hunt and 11 effects)
- Pass: the score and sound effects decode offline (home, quay, wild, forge, abyss, crown, hunt and 11 effects)

**The illustrated opening**

- Pass: the complete prologue leads on to Harbour Lane with the selected hero (Four illustrations, five captions, Ren on Harbour Lane)

**Played through the interface**

- Pass: the first defeat plays the good side of the loaf, then restarts the room at full health
- Pass: the bag, keepsakes, memories and the loft by touch
- Pass: Ada: the whole story, every ending, credits and album (247 real taps, 30 minutes of game time, level 20, tempering 8/8/7/7, 11 keepsakes)
- Pass: Kit: a new save, title to the changed bakery, closed and reopened (23 real taps)
- Pass: Sera: a new save, title to the waiting bakery, closed and reopened (23 real taps)
- Pass: Ren: a new save, title to the waiting bakery, closed and reopened (23 real taps)

**Busy room**

- Pass: a busy archive room for a minute, nine enemies at once

**Moving scenery**

- Pass: Every moving piece in every room plays whole drawings, forward, at its own rate, and never leaves its spot (281 moving pieces on 7 maps)
- Pass: A desk is still until it is lit, and a furnace burns until its valve turns (3 desks and 2 furnaces)
- Pass: A hero behind a moving piece shows just as well as behind the still one (lantern_iron 94%, banner_red 80%, gear_up 95%, furnace 53%, lamp_brass 91%, candles_tall 98%, lantern_tassel 86%, banner_green 96%, candelabra 88%, brazier_gold 89%, clockwork 89%)
- Pass: Each region loads only its own loops, and they stay small (23.5 MB with every region visited)
- Pass: If the loop sheets can’t load, the still scenery is drawn and the room opens as usual (280 pieces standing still in three rooms)

**The walk into town**

- Pass: Ada walks in with both thumbs, and the next story may skip it (79 s at six tenths of the speed; 1 dodges, 1 braces, 1 peals)
- Pass: Sera does the same left-handed on a small phone (76 s; 1 dodges, 1 pools, 1 flares)

**The three maps**

- Pass: the chart names only what she has found, and picking a region takes her nowhere (5 regions, 1 open, nothing changed)
- Pass: a finger moves the chart, two pinch it, and a pull that starts on a name doesn’t pick it (814×352: 389, 756, 1134, 1672; 390×844: 446, 782, 1173, 1720)
- Pass: 814×352: in all five regions every name has room of its own (107 names)
- Pass: 734×315, large text: in all five regions every name has room of its own (104 names)

**The optional quests and their riddles**

- Pass: a favour from the first word to the keepsake, with the arrow and the journal keeping up (asked, solved, decided, kept)
- Pass: every riddle fits two sizes of phone and can be solved with a thumb (36 riddles of 10 kinds)

## Rules, fights, rooms and campaigns

**The bestiary and the 36 optional bosses** (`tests/bestiary.test.ts`)

- Pass: all 244 sheets and their manifest are byte for byte as they arrived
- Pass: they travel one file to a creature, and every pixel of every sheet comes out of it as it was drawn, but for the scraps of background round six of them
- Pass: every clip the pack lists is played with all twelve of its drawings, from the same file, row, cell and ground point, for as long as it says
- Pass: whoever walks has both feet on the ground in every drawing, and whoever flies stays the same height off it until it falls
- Pass: on both blows of every chief, and on the blow of every field creature, the contact drawing is up at the moment it lands
- Pass: twelve to each part, one of each to a neighbourhood, with the warnings the brief asks for
- Pass: the Sail Thresher reaps a wide band and misses whoever steps inside it
- Pass: every ring is whole, nobody the way forward waits for stands in it, and the road goes round all of them at once
- Pass: each neighbourhood outside the quay has the three that belong to it
- Pass: nobody wanders about in a ring while its chief stands, and secrets are not on the map at all until they are called
- Pass: a fight starts when she steps into the ring, and she can walk out of it: then it goes home, mends and waits again
- Pass: it never leaves its ring, and nobody else comes into it: whoever had followed her in goes out again
- Pass: every blow of all thirty-six can be dodged on foot and with one roll, by every hero, in both halves of the fight
- Pass: they last about as long as the brief asks: twenty seconds, forty-five, sixty
- Pass: beating one pays once, is saved, puts a tick on the map, and leaves every story flag, memory and quest alone
- Pass: what the three kinds leave behind: a keepsake from whoever leads, finds from the rest, and never a second helping
- Pass: the four great fights, the gates and a save from before all this go on as they were

**Whole campaigns** (`tests/campaign.test.ts`)

- Pass: Ada: a new save, title to all three endings
- Pass: Kit: a new save, title to all three endings
- Pass: Sera: a new save, title to all three endings
- Pass: Ren: a new save, title to all three endings
- Pass: keeping every memory still reaches the hatch, and a late return of all three opens the gates
- Pass: every hero can also finish on basic attacks alone
- Pass: an average player, who misses a quarter of the warnings, has a fair fight with every boss
- Pass: declining leaves the offer open, and accepting pins one objective
- Pass: reload at the turn-in: one tempering, one payout, and the right words afterwards
- Pass: defeat keeps finds and XP, starts the area again at full health, and never pays twice
- Pass: closing the game mid-route returns to the last safe room with nothing lost
- Pass: replaying a boss gives loot but never a second memory, quest or payout
- Pass: harder routes add a visible hazard and pay half as much again
- Pass: Oren’s map pays on the ferry, his foundry once, and the workshop once
- Pass: town conversation follows the state of the quests

**Fights, every talent and keepsake, and every warning** (`tests/combat.test.ts`)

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
- Pass: keepsake Warm Hands: Begin each stretch with one pip.
- Pass: keepsake The Second Door: The first hit in each stretch does half damage.
- Pass: keepsake Wetfooted: Dodge is ready 0.3 s sooner.
- Pass: keepsake The End Piece: Finishers heal 4% of your health.
- Pass: keepsake Magpie’s Eye: Enemies drop a quarter more crowns.
- Pass: keepsake Cold Iron: Leaders, elites and bosses take 15% more damage.
- Pass: keepsake Tally Stick: Every tenth enemy you put to rest fills two pips.
- Pass: keepsake Bell Wire: Anything your finisher puts to rest bursts, and hurts whatever stands near it.
- Pass: keepsake Running Stitch: Put an enemy to rest and run 20% faster for 3 s.
- Pass: keepsake Night Light: Below two fifths of your health, take 20% less damage.
- Pass: keepsake Crust for Later: Health you pick up heals twice as much.
- Pass: keepsake Loose Thread: Things you break give up crowns and health twice as often.
- Pass: keepsake The Bellfounder: Repeats Peal once at half power.
- Pass: keepsake The Long Answer: A perfect Brace also fills two pips.
- Pass: keepsake Second Thought: Volley fires again at half power after 0.5 s.
- Pass: keepsake Pip’s Ribbon: Pip’s bite also slows by 30% for 2 s.
- Pass: keepsake Borrowed Light: Flare leaves a small Pool for 2 s.
- Pass: keepsake Small Voices: Every fourth Spark fills an extra pip.
- Pass: keepsake The Last Boat: Reap heals 3% of your health for every stack it uses.
- Pass: keepsake Two Tides: Slip can be used twice before it recharges.
- Pass: memories: breakfast, blueprint, test log, seed and Mara’s loaf
- Pass: every enemy attack hurts inside its warning, and only there
- Pass: every warning lasts at least 0.65 s and nothing hurts before it ends
- Pass: at most three regular enemies wind up at once, however many there are, and only two in the Orchard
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
- Pass: a neighbour’s word about a promise comes before anything they would like done, and is only put first once

**Bridges, boardwalks and dials** (`tests/crossings.test.ts`)

- Pass: new crossings have clearance for the hero along their length
- Pass: engraved dials stay on solid floors

**Getting about without being caught on things** (`tests/ease.test.ts`)

- Pass: plants, stumps, pots and litter never stop her
- Pass: walking straight at anything no wider than a cart takes her round it, from every side
- Pass: a wall is still a wall: she stays where she is instead of sliding along it
- Pass: a roll goes through a barrel and leaves a chest alone
- Pass: the first fights leave room to breathe, and it gets busier from there

**The 46 optional quests and the twenty chapters** (`tests/errands.test.ts`)

- Pass: every quest: taken, followed step by step with the game put down in between, paid once, and ended with the right last word
- Pass: the story always comes first, and nobody has more than one new thing to ask at a visit
- Pass: whoever is beaten before anybody asks still counts, and a secret’s riddle stays solved after a defeat
- Pass: the ways that open are shut until then, and open for good afterwards
- Pass: every riddle has an answer, every picture exists, and everything said fits a phone
- Pass: the chapters follow from what has happened, one after another, in any save
- Pass: a story from before any of this opens with nothing owed and nothing lost
- Pass: the ferry and the sea chart point where the followed quest goes, and back to the story afterwards

**The hatch, the three endings and coming back from them** (`tests/hatch.test.ts`)

- Pass: Nell is met, answered and listened to in that order, whatever becomes of the log
- Pass: every mix of memories says who is still missing theirs and where it is, and the two other endings never wait for it
- Pass: the leaf can be raced with the log held, kept or given back, with or without Harl’s map
- Pass: each ending keeps its own words and its last line, with what was done for the neighbours before it
- Pass: a name that Lio has already given back isn’t news when the register is read
- Pass: after each ending she comes back to the moment before it, with everything she had and everything still to do
- Pass: a story that had met Nell before any of this isn’t asked for the note again
- Pass: a hand-in that is put down half way through is paid once, and whatever was still to be said comes back

**The walk into town** (`tests/lane.test.ts`)

- Pass: ada learns everything she has on the way into town
- Pass: kit learns everything she has on the way into town
- Pass: sera learns everything she has on the way into town
- Pass: ren learns everything she has on the way into town
- Pass: holding the big button and nothing else never finishes a lesson about something else, and never loses either
- Pass: there is no way round a gate, and none of it is out of reach
- Pass: leaving half way starts her at the top of the lane again, and nothing is paid twice
- Pass: every lesson has its words for every hero, short enough to read on the move
- Pass: a story that is already in town never goes back to the lane

**Moving scenery** (`tests/loops.test.ts`)

- Pass: every supplied loop file is byte for byte as it arrived, and only the packed ones reach the game
- Pass: the 272 packed frames are the full-size drawings, pixel for pixel, on the same ground points
- Pass: each loop stands exactly where the still drawing stood, and nothing slides at the base
- Pass: every loop runs forward at its own rate on the scene clock, and the last drawing leads straight into the first
- Pass: only the right drawings move: cold furnaces, unlit desks, the flat gear and the orchard brazier stay still
- Pass: a lit desk starts its lamp and a shut valve stops its furnaces, with everything else left as it was
- Pass: every loop has a place in the game, and no two neighbours move in step

**The sea chart, the regional maps and the round chart** (`tests/maps.test.ts`)

- Pass: every landmark has a proper name, every region says how to get there and why she can’t
- Pass: she is told a neighbourhood of the town when she first walks into it, and a landmark when she is close enough to know it
- Pass: the lane into town is no region: nothing there counts, and nothing in town does until she arrives
- Pass: a story from before the charts knows wherever it has been, once, and hears nothing about it
- Pass: a closed region has no crossing, and looking at the chart opens none

**The level wave, breakable things, pack leaders, the bag and three-part bosses** (`tests/more.test.ts`)

- Pass: a new level: light gathers, then a wave hurts everything within seven metres once, throws it back and leaves it reeling
- Pass: the wave is set off by the level itself, wherever the experience came from
- Pass: barrels, crates and the rest break at one blow, give no pips, and stop being in the way
- Pass: aim assist takes an enemy before a barrel
- Pass: a chest opens to somebody who walks up in peace, and waits while there is a fight on
- Pass: every zone has plenty to break and a few chests, and each kind has a picture and a sound
- Pass: little hearts heal 6%, stay on the ground while she is well, and come to her when she is not
- Pass: leaders: tougher, named for their habit, and each changes how the pack fights
- Pass: every new mask belonged to somebody: a name, a line for the journal, and a blank white face in the story’s words
- Pass: with a full bag a find stays where it fell, can be swapped for, and comes along once there is room
- Pass: something she has no room for never takes the gold button from the way out, or from somebody to talk to
- Pass: coins count as they land, and nothing that fell is lost by leaving
- Pass: The Hollow Hart: three parts, each pressing harder than the first, with something to eat in between
- Pass: The Brass Foreman: three parts, each pressing harder than the first, with something to eat in between
- Pass: The Index: three parts, each pressing harder than the first, with something to eat in between
- Pass: The Thirteenth Toll: three parts, each pressing harder than the first, with something to eat in between
- Pass: a beaten boss leaves five hearts, and falling afterwards doesn’t bring it back
- Pass: a boss hits hard: no hero at the level she meets it, untempered, stands four of its heaviest blows
- Pass: Kit and Sera shoot the way they’re told, whoever is standing behind them
- Pass: a shot leans to whoever stands within 12 degrees of the line, and aim assist decides whether it does
- Pass: between two on the line it takes the nearer, and it never leans to a barrel
- Pass: turning the thumb turns the very next shot, even one whose bow is already up
- Pass: with the thumb back in the middle they find the nearest again, and the others take no notice of it
- Pass: a pulled shot is a plain shot: same pace, same damage, same pips
- Pass: backing away from a fight, Kit and Sera turn and shoot into it

**Animations, supplied and new** (`tests/motion.test.ts`)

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
- Pass: Windfall: warns, holds the pose, then strikes as the blow lands
- Pass: Skep: warns, holds the pose, then strikes as the blow lands
- Pass: Withy: warns, holds the pose, then strikes as the blow lands
- Pass: Clinker: warns, holds the pose, then strikes as the blow lands
- Pass: Cinder Hound: warns, holds the pose, then strikes as the blow lands
- Pass: Bellows: warns, holds the pose, then strikes as the blow lands
- Pass: Silverfish: warns, holds the pose, then strikes as the blow lands
- Pass: Folio: warns, holds the pose, then strikes as the blow lands
- Pass: Blot: warns, holds the pose, then strikes as the blow lands
- Pass: Blotling: warns, holds the pose, then strikes as the blow lands
- Pass: Hourling: warns, holds the pose, then strikes as the blow lands
- Pass: Bellbat: warns, holds the pose, then strikes as the blow lands
- Pass: Gargoyle: warns, holds the pose, then strikes as the blow lands
- Pass: Sail Thresher: warns, holds the pose, then strikes as the blow lands
- Pass: Briarback: warns, holds the pose, then strikes as the blow lands
- Pass: Vesper Moth: warns, holds the pose, then strikes as the blow lands
- Pass: Flue Imp: warns, holds the pose, then strikes as the blow lands
- Pass: Rivet Ram: warns, holds the pose, then strikes as the blow lands
- Pass: Anchorite: warns, holds the pose, then strikes as the blow lands
- Pass: Star Nautilus: warns, holds the pose, then strikes as the blow lands
- Pass: Quillspine: warns, holds the pose, then strikes as the blow lands
- Pass: Pearl Widow: warns, holds the pose, then strikes as the blow lands
- Pass: Rainspout: warns, holds the pose, then strikes as the blow lands
- Pass: Hollow Regent: warns, holds the pose, then strikes as the blow lands
- Pass: Dial Seraph: warns, holds the pose, then strikes as the blow lands
- Pass: The Hollow Hart: warns, holds the pose, then strikes as the blow lands
- Pass: The Brass Foreman: warns, holds the pose, then strikes as the blow lands
- Pass: The Index: warns, holds the pose, then strikes as the blow lands
- Pass: The Thirteenth Toll: warns, holds the pose, then strikes as the blow lands
- Pass: a Picker’s warning reads: raised by 0.4 s, held, and the sickle comes down on the beat
- Pass: the Hart’s rush: head down for the warning, leaps as it goes, gallops until it stops, then recovers
- Pass: stunned enemies sway until the stun ends; beaten ones fall once and stay down
- Pass: a blow makes a free enemy flinch once; it never interrupts a warning
- Pass: Pip’s eight sheets reach the screen pixel for pixel, and every cell is drawn, whole and different
- Pass: Pip’s blow lands on its own drawing, bite or scratch, then he trots back, and naps when Kit stands still
- Pass: beside his target Pip takes turns with teeth and claws, and a scratch is still one blow
- Pass: Pip faces all eight ways, keeps his stride through a turn, and stays as he was when he stops
- Pass: Pip trots at Kit’s own pace, rests when he rests, and never fidgets or flashes across the room
- Pass: running up or down the screen looks three quarters as fast as running across it, with legs to match
- Pass: outdoors, where the floor is seen from lower down, she runs up and down as fast to the eye, and her legs keep time
- Pass: two marks at once mean two bites, one after the other
- Pass: a slow phone shows fewer frames of the same fight: same blows, same moments
- Pass: what is kept in memory is what stands near: one chief’s whole set at a time, and never everybody on the map

**The boss music and its beat** (`tests/music.test.ts`)

- Pass: the beat runs on evenly through every repeat of the recording, and never skips a stroke
- Pass: a change of speed lands on its beat, and everything after it keeps time
- Pass: silence at the front of a decoded file moves the beat with it
- Pass: every boss has layers, and each phase is fuller than the last without losing what was there
- Pass: everything with a pitch belongs to A minor, and the strings fill their bar exactly
- Pass: the tower rings a true plain hunt: every bell once a row, no bell moving more than a place, and round again after twelve
- Pass: patterns of one and two bars both line up with the bar

**The supplied redraw** (`tests/redraw.test.ts`)

- Pass: every redrawn file is byte for byte as it arrived
- Pass: the sheets the game can read as they are go in untouched
- Pass: every picture is under the right name: finds, keepsakes, skills and talents
- Pass: map marks and drops keep the coordinates they were supplied with
- Pass: every frame is cut where its own sheet says, so no corner is ever stretched
- Pass: ten floors are the redrawn ones, three are the scenery pack’s, and the lower view adds no colours
- Pass: each boss stands on a round floor of its own, and only its rim has the thirteen hours
- Pass: every effect drawing is on the sheet, pixel for pixel, on the ground point it came with
- Pass: a warning follows the live timing: the drawing moves on with it, and its inner line with the drawing
- Pass: an effect plays once, in order, for its own time, and stays where it was put
- Pass: a wave runs out to exactly as far as the blow reaches
- Pass: fire, ink and roots stand on the struck ground and nowhere else
- Pass: the cat, the duck and the ducklings have a drawing for every way they can face

**Rooms, routes and levelling** (`tests/rooms.test.ts`)

- Pass: lane: Harbour Lane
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
- Pass: whatever falls or breaks, even over water, what drops lands where you can reach it
- Pass: every hero can finish every ordinary fight, and nothing with wings stays out over the water
- Pass: each later region has three routes, each ends at the quay, and the last holds the boss
- Pass: clearing each part of the city once is enough for the next, without repeating a route
- Pass: every spoken line has a speaker with a portrait or no name at all

**Rules, tempering, keepsakes, finds, talents and saves** (`tests/rules.test.ts`)

- Pass: levels: the table climbs, excess carries, each level adds 10 health and 2% power, level 20 ends XP
- Pass: talent points arrive at 2, 4, 7, 10, 14 and 18, six in all
- Pass: talents need the node to the left, one trade only, and level 10 for a trade
- Pass: every level 18 build in the brief is legal, refunds in full, and can be rebuilt
- Pass: tempering: four tracks of nine steps, each one dearer and worth having
- Pass: the forge shows exactly what a step will give
- Pass: the fire gets hotter as the story goes on: 2, 4, 7 and then all 9 steps
- Pass: no tempering without the crowns and the brass, and nothing changes
- Pass: more health is added to what she has, and nothing else heals
- Pass: the arrow goes by way of the forge only when a visit would do some good
- Pass: keepsakes: twelve for everybody, two for each hero, three carried at once
- Pass: finds: six for each part of the city, and grades fall 72, 24 and 4 times in a hundred
- Pass: the bag holds ten until Oren sells her a bigger one, and a full one takes nothing more
- Pass: selling pays once, never touches what is put by, and can clear the bag in one go
- Pass: a kill pays once a run, leaders pay more, and bosses always leave something good
- Pass: nobody goes more than fourteen kills without finding something, and no more than eight in the Orchard, where there are fewer to beat
- Pass: broken things: usually nothing, sometimes coins, seldom a little health, now and then a find, and a chest is always worth it
- Pass: the same seed gives the same drops
- Pass: one active memory, and a returned one is gone for good
- Pass: saves: a failed write leaves the last safe one
- Pass: saves: a damaged newest snapshot falls back to the one before
- Pass: saves: every single byte of damage is caught or harmless
- Pass: saves: one made with the old gear opens with it turned into tempering, keepsakes and crowns
- Pass: saves: the very first format steps forward too, and newer ones are refused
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

**The view, the floor angle and shade** (`tests/view.test.ts`)

- Pass: in every region the floor is seen from the angle its scenery was drawn at, so square pieces sit flat on it
- Pass: the lower floors are the same tiles at the lower angle, and both sets have the layers their rooms ask for
- Pass: only the picture changes with the angle: rooms, collision and the supplied drawings stay as they were
- Pass: shading is half the sky right against a long wall, fades within a few steps, and never builds up in the open
- Pass: every room is shaded from its own walls and scenery, and no floor you fight on goes dark
- Pass: when a pillar falls its shade goes with it, and the rest of the map stays exactly as it was

**The five regions, their landmarks and packs** (`tests/world.test.ts`)

- Pass: five regions of three neighbourhoods, and each of the forty-five landmarks stands in the world exactly once
- Pass: every piece of scenery has a drawing, and you can walk right up to every landmark
- Pass: the Tower is one terrace: there is no drop anywhere inside it, only round the outside
- Pass: the high walls have no windows, and inside a map the ground slopes down instead of ending at a wall
- Pass: every pack on the new ground stands on it, with room to move, and none waits by a landing

**Joined zones, gates, packs and the waypoint** (`tests/zones.test.ts`)

- Pass: the four zones hold every area but the quay, the lane into it and the two scene rooms
- Pass: moving an area moves everything in it, and nothing else about it
- Pass: you can walk from the first landing to every area, with room to fight your way through each passage
- Pass: a shut gate seals its passage and opens the moment its area is clear
- Pass: every area on a run is fought once: what is already clear stays quiet, open and empty
- Pass: enemies further on stand where they are until you get there
- Pass: a boss waits in its ring, untouchable, until you step in. Then the way shuts behind you, and opens when it falls
- Pass: a fight crosses bridges, but the hero’s own pace, pips and cooldowns carry on from area to area
- Pass: no scenery, wall or boat from one area stands on another’s ground, and no two areas overlap
- Pass: the floor is drawn without a gap or a seam from one area into the next
- Pass: one trip: with nothing but the waypoint to follow, a new player gets from the first scene to the hatch without once going home between stretches
- Pass: way bells heal, and bring you back to the stretch they stand before
- Pass: after a fall the area you fell in starts again and the ones behind you stay clear
- Pass: landing further on leaves the way back open, and choosing an earlier landing fills the zone again
- Pass: saves made in the old separate rooms open on the joined maps
- Pass: the ground under every gate, bell and landing is solid
- Pass: everybody has room to stand, and every chest and breakable thing can be reached

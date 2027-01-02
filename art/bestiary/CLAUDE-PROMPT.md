# Bellwild • Enemy art and encounter brief

Please integrate the supplied HD-2D enemy sprites into our latest mobile build. Use the current connected maps, movement and combat simulation. Read art/clips.json first. It is authoritative for the artwork in this pack. Keep existing characters, items, story flags, controls, saves and act bosses intact. This is an art drop with proposed encounter designs. Implement the game logic yourself against the latest code.

## Integrate the animation first

Start with the Sail Thresher and Millwife at Press Hill. Make both readable on a phone, then expand by region. If working from separate regional ZIPs, union the actors by ID. Resolve PNG paths relative to the extracted pack root. Install the updated atlas entries and animation reader together. A six-column reader will play only half of these drawings. Replace entries for overlapping actor IDs, never overwrite the whole base manifest. Keep the game’s existing asset build in sync.

• Every PNG is transparent, indexed and in playing order with 12 columns. All twelve frames are drawn, including the intermediate poses. No automatic tweening, frame blending, warping, mirrored attacks or generated replacements. Use nearest-neighbour filtering and integer camera-relative pixel snapping at the last rendering step. Draw shadows and floor warnings in game.
• Field creatures use 128 × 128 cells with feet at (64,108). All three boss types use 256 × 256 cells with pivot (128,216). The smaller sub-boss is intentional. Crop x = column × cell width, y = row × cell height. Both indices start at zero. Keep this pivot stable through attacks and defeat. The simulation owns displacement.
• Use actor → clips → action.direction. Frame names end in .01 to .12. idle.png and walk.png each contain S, W, NW, N, NE, E in that row order. The other two directions are in combat-se.png and combat-sw.png. Their rows 0–6 are windup, strike, hurt, defeat, stagger, walk and idle. Boss sheets have two more rows, specialWind and specialStrike. Those are case-sensitive. Each actor has eight travel facings and two combat facings. These directions are screen directions after isometric projection. Choose SE or SW by projected horizontal aim at commitment. Use the last non-zero side for a vertical tie, lock it until recovery and keep floor aim accurate in all directions.
• Loop idle, walk and stagger. Advance by elapsed time. Scale walk cycle rate with actual ground speed and retain phase when changing direction. Return to idle at rest. Play hurt once. Freeze the last defeat pose before despawn. Resume the correct state after a stun.
• Treat windup + strike as one continuous move. Follow specialWind with specialStrike. Strike frame .05 (column 4) is contact on both attacks. To sync an existing simulation with an impact deadline, play the 12 wind-up drawings across the warning minus four strike-frame times. Begin strike early enough that frame .05 starts on that deadline. At the default 540 ms strike, lead by 180 ms. At 660 ms specialStrike, lead by 220 ms. Scale the animation if the warning is short. Avoid doubling damage from a visual cue. Start a lane move or release a projectile at contact. Let the actual hit test determine damage. Cancelling a move cancels its cue.
• Durations in the manifest are preview defaults. Existing attack windows, interruptions and cooldowns take priority. Preload only the nearby actors and the next encounter, then release unused sheets on mobile. Largest sheet is 3072 × 2304. Check texture limits and split by row during import if necessary. For indexed rendering use each PNG's own palette.

## Fit and pacing

Retain the three Picker looks, Row Warden and Hollow Hart, the foundry crew and Brass Foreman, the archive staff and Index, and the tower attendants and Thirteenth Toll. Their occupations already tell us where we are. Keep their current art and behaviour. The following replacement sheets bring the later additions closer to that cast with inked edges, bone masks and more weathered local materials.

• The Orchard keeps Windfall’s crouch and bite, Skep’s swarm and Withy’s long beak thrust. Introduce each separately. Brasswater keeps Clinker’s delayed blast, Cinder Hound’s leap and Bellows’ fire cone. Give every death blast a floor cue.
• Drowned Archive keeps Silverfish in small schools, Folio’s snap and Blot’s split. Spawn two Blotlings only through that split. Crown Tower keeps Hourling’s timed thrust, Bellbat’s pulse and Gargoyle’s fist slam. Avoid overlapping two forced dodges in a narrow lane.
• Hearth Quay stays safe at Netmakers’ Row, Lantern Square and The Dry Dock. Use returning NPC dialogue there to hint at secrets. Never spawn an ambush around a shop or quest giver.
• Use the district field species below as a visual landmark. Mix a local worker with one specialist, leave a stretch of quiet path and vary patrol direction, grouping, cover and open space on the next approach. Never paste one formation along the entire route. Keep the combat zone connected. Players should see the next landmark beyond the fight. Keep telegraphs clear of columns, doors, map pins and touch controls. Use outlined shapes and sound cues as well as colour.

## Boss rules

Each district contains a main local threat, a roaming sub-boss and a secret fight. Use the main encounter on a broad landmark approach. In the last district of each act put it on an optional outer loop so there is a rest before the original finale. Guard a useful shortcut or cache with the sub-boss. Never require all three fights to progress. Keep each encounter independent. No mob spawns or patrols inside an active boss boundary. Leave one escape line. Never replace an existing objective or add a story gate to an old save.

The first move below uses windup and strike. The second uses specialWind and specialStrike. Introduce the primary on its own, then alternate. Below half health a main boss can change the order. Always show a separate warning for every additional hazard. Give the player a recovery opening after specials. Aim for an initial 1.0–1.2 second warning and 1.25–1.5 seconds for specials. Tune health against the act’s local damage on a phone, targeting roughly 20 seconds for a sub-boss, 45 for a district boss and 60 for a secret on an appropriately levelled character. Keep a dodge path at every phase.

Secrets use persistent clue flags. After solving one, show a prompt to challenge the creature at the indicated side landmark. Let players decline or retry after a wipe without repeating the puzzle. Give each boss a stable independent save ID under a district encounter namespace. Never call the four finale completion handlers for these IDs. Keep secrets off the map until discovered. Reveal the local symbol on discovery, show a tick after victory and restore it on load. A first clear can award a local equipment roll, a shortcut for a sub-boss or a cosmetic trophy for a secret. No ending or mandatory quest depends on secret loot.

## The Orchard

### Press Hill

**Field · Sail Thresher** (thresher)  
Mix grey Pickers and Windfalls around the wagon. Beyond the sails a Sail Thresher pulls both arms back for a broad reaping arc. Step inside its reach or retreat. Keep Skep on the cottage lane.

**District boss · The Millwife** (millwife)  
The mill still counts every family’s share. At the great press she pulls her sickles together in a front sweep. On the second move the turning sails mark four radial lanes. Leave the diagonal wedges clear.

**Sub-boss · Husker** (husker)  
It noses through a ruined grain sack behind the wagon. It dips its tusks for a straight rush, then shakes chaff in a small circle. Bait it past the sacks to reach the side path.

**Secret boss · Queen of the Skep** (queenbee)  
Aunt Brill mentions three hives humming out of time. Tap the hives from lowest pitch to highest, with matching one, two and three notch marks. Challenge her in the flower strip. She dives along a marked lane, then sends a swarm around a hollow centre.

### The Red Orchard

**Field · Briarback** (briarback)  
A straw Picker and Withy patrol alternating rows. Give Briarback an unbroken run between trees. It lowers its tusks and charges down one row. The bridge approach stays clear.

**District boss · The Graft King** (graftking)  
An old keeper grafted the last fruit onto a dead trunk. Beneath the votive oak his fists slam the ground. Roots then cross two marked orchard rows with a clear strip between them.

**Sub-boss · Hookjaw** (hookjaw)  
Let the apple on its shell betray it beside the harvest wain. Its hooks snip directly ahead. It then catches two outside arcs, leaving a safe pocket in the middle.

**Secret boss · The Last Scarecrow** (scarecrow)  
Follow crooked ribbons to three empty stakes and straighten them. Challenge the scarecrow in the clearing beyond the lightning tree. Its sickle cuts across a marked side, then black ribbons lash the outer ring. Leave the unmarked grave, brass seed and Lio’s reveal untouched.

### The Deer Sanctuary

**Field · Vesper Moth** (vesper)  
Move red Pickers and the Row Warden to the outer paths. Vesper Moths fold their wings before a broken pulse. Show the gap clearly. The grape arbour remains a quiet threshold.

**District boss · Prioress of Petals** (prioress)  
Her order once kept the chapel roof in bloom. On the outer chapel lawn she snaps both wing fans shut. A petal ring follows with a marked way out. Reward the player for staying near her unguarded back.

**Sub-boss · Hartguard** (hartguard)  
It patrols a disused tomb path. A sword thrust marks a narrow strip. The shield then drives a short frontal shove. A flanking dodge exposes its unguarded side.

**Secret boss · The Thorn Choir** (thornchoir)  
Replant a fallen white blossom at each of three cracked kneelers. Meet the three masks behind the chapel. They sing a frontal cone, then send a pulse through two thirds of the clearing. The silent mask marks safety. Preserve the Hollow Hart’s pillars, charge lanes and Mara’s stamp.

## Brasswater

### Kiln Alley

**Field · Flue Imp** (flue)  
A Bellhand crosses the rails. Keep Clinkers on open ground. The Flue Imp’s chimney flares before a soot bomb drops at the hero’s previous position. Move after the target locks.

**District boss · Father Furnace** (kilnfather)  
A furnace made to run without workers waits at Three Stacks. It pounds the loading apron, then vents parallel strips with one cool lane. The first valve and Casting Knight retain their triggers.

**Sub-boss · Gratekeeper** (grate)  
Guard the ore trolley bypass with a glowing grate. It chops with both blades and follows with a short cone of sparks. The dark side is safe.

**Secret boss · The Coal Wyrm** (coalwyrm)  
Find a cold coal in the waste chute and put it into the unused pit brazier. At the pit mouth the wyrm charges low, then beats its wings to blow embers into a marked fan. The coal is a new local token.

### The Hammer Line

**Field · Rivet Ram** (rivet)  
Pair a Stoker with a Cinder Hound on the rail. Introduce the Rivet Ram alone. Its two horns drop in line before a rush. Show a long warning strip across the open floor.

**District boss · Lord of the Press** (presslord)  
The press operator has become part of his machine. On the casting apron twin hammers crash into a forward rectangle. A second attack stamps two separated squares. The scenery press never deals damage.

**Sub-boss · Tongs** (tongsmith)  
This smith guards the lower pipe gallery. It closes hooked tongs across a narrow cone, then turns them outward to clip the flanks. Cross to the safe centre on the second tell.

**Secret boss · The Lodestone** (magnet)  
Follow iron filings that point uphill. Set three auxiliary gauges to their etched marks and challenge the magnet beside the counterpressure tank. It swings a steel arc, then draws loose metal down opposing lanes. No forced player movement. Keep the second valve and Casting Knight unchanged.

### Blackwater Works

**Field · Anchorite** (anchorite)  
Give Bellows an open platform. One Anchorite hauls up its anchor for a heavy overhead impact near the wheel. Keep the route from the broken mill readable.

**District boss · Captain Undertow** (undertow)  
The old shift captain still holds the flood line in a side basin near the hoist. His diving fists rake a wide arc, then two pressure waves converge on a marked centre strip. Escape to either bank.

**Sub-boss · The Chainman** (chainman)  
A chain rattles at the winch bypass. A hammer falls in one short lane, then the chain draws a circle with a safe central eye.

**Secret boss · Living Ballast** (ballast)  
Match three broken chain links to sockets on the dry wall. Challenge the ballast in the settling pool. It lunges with its shell and then rolls a surge out from its ring. Spare the Bell Store, the Foreman’s mould and Oren’s casting.

## Drowned Archive

### Star Gallery

**Field · Star Nautilus** (nautilus)  
Let Silverfish move in one loose school before showing a Scribe. The Star Nautilus gathers light in its shell and drops a star at a locked point. Keep the first dry balcony clear around the dive.

**District boss · Atlas of the Deep** (atlas)  
The Archive once used this figure to chart lost ships. By the telescope it casts one falling star, then draws two intersecting lines between stars. Show the complete path before the flash.

**Sub-boss · The Stargazer** (stargazer)  
A lone watcher keeps the aquarium stairs. A brass lens sights a narrow beam, then the watcher's staff sweeps anyone lingering close.

**Secret boss · Moonray** (moonray)  
Look through the optional telescope and align the moon tank reflection with the crescent on the dais. Meet Moonray on the low landing. It glides down a wide lane, then sweeps both fins outward. Its wake is safe after it passes.

### Drowned Stacks

**Field · Quillspine** (quillspine)  
Place Clerks in the long aisles with a Folio above. Quillspine raises its pen nibs before a close radial burst. Let the hero retreat. The moon, key and leaf desks must be usable in peace.

**District boss · The Binder** (binder)  
This keeper stitches loose records into a single unending book. At the vellum pavilion a pen thrust pins a lane. The opened covers then project two inward-closing rectangles with a central seam.

**Sub-boss · The Eraser** (eraser)  
Guard a drawer alcove with this walking ink brush. A short lunge leaves a clearly marked ink patch. Raised quills signal a wider circle. Fade the patch before the next attack.

**Secret boss · The Palimpsest** (palimpsest)  
Find three loose margins showing half-letters. Assemble them on the side shelf to read a forgotten shelf number. Challenge the creature at that shelf. One tentacle sweeps the floor. Its second move repeats the previous footprint after a fresh warning. Never erase HUD elements or save flags.

### The Tidal Vault

**Field · Pearl Widow** (widow)  
Leave room for a Proofreader and a Blot to take separate turns. A Pearl Widow draws both claws wide before a narrow pinch. Lead it away from the register.

**District boss · The Paper Admiral** (admiral)  
The lost skiff still takes orders. In its outer mooring the admiral slices a hooked arc, then orders parallel broadsides across a marked strip of water. Leave a gap at the broken oar.

**Sub-boss · Last Diver** (diver)  
A salvage diver guards a dry side ladder. The gauntlets pummel a small circle, then the helmet vents a forward pressure cone.

**Secret boss · The Unwritten Siren** (siren)  
Listen to the fountain and reproduce the three notes on separate shell basins. Light the basins in sequence for muted play. Challenge the Siren at the overflow. She sings a cone, then sends an expanding pulse with two gaps. Keep the mirrors, Index fight, register, test log and Nell’s reveal unchanged.

## Crown Tower

### The Carillon

**Field · Rainspout** (spout)  
Let a Toller pass under the hanging chimes before a Bellbat enters. Rainspout folds its stone wings and points its gilded beak along the rush lane. Leave a free side step by the parapet.

**District boss · Cantor of Rain** (cantor)  
The organ remembers every missed call to supper. At the base of the steeple the cantor sweeps its baton, then sounds alternating organ pipes. Mark the safe lanes by the unlit mouths. Preserve the supper memory.

**Sub-boss · Old Clapper** (clapper)  
A brass striker stands beside the old stair. Its paired hammers slam a shallow cone. The bell then sends a single expanding ring split at the handle.

**Secret boss · The Hush** (hush)  
Catch three swaying chimes at rest by tapping when their cords align with the fixed marks. Offer a generous window and retry. Challenge the Hush below the rose window. It folds both wings into a diving cut, then casts a silent pulse. A pale gap stays visible even with sound disabled.

### Crown Court

**Field · Hollow Regent** (regent)  
Route Hourlings through the long gallery and Ropers along the edge. Hollow Regent lifts its red orb for a short cone. Give it space between patrols so the player can flank it.

**District boss · The Usurper** (usurper)  
The throne has grown its own claimant. In the audience hall the sword marks a narrow line. The second move sends an edict across the outer court, safe close to the throne. Keep the original memory trigger clear.

**Sub-boss · Crown Griffin** (knight)  
A griffin leaves the plinth by the lower gate. Its beak points down a charge lane. Its wings then buffet the sides while the tail is safe.

**Secret boss · The Fool in Red** (jester)  
Inspect the fallen bronze head from behind. Return its loose smile to a side mask and accept the fool’s invitation. One rattle strikes a short arc. The bells then mark two circles in sequence. Resolve each in the order shown.

### The Astronomer’s Walk

**Field · Dial Seraph** (seraph)  
A Sexton and a Gargoyle guard separate landings. Dial Seraph spreads its white wings to show the breaks in a gold pulse. Keep every landing wide enough for a dodge.

**District boss · High Meridian** (meridian)  
The last observatory still measures daylight against the wrong sky. On an optional balcony High Meridian crosses two clock hands in front. Then the dial projects a rotating danger sector. Preview the direction and leave an open wedge.

**Sub-boss · The Pendulum** (pendulum)  
The damaged pendulum guards the broken hourglass bypass. Its bob swings to one side. The second attack reverses through a marked strip. Leave time to recross.

**Secret boss · The Black Noon** (eclipse)  
At the side orrery line up the sun, moon and empty socket so the arm casts no shadow. Confirm at the black disc. The eye traces one ray, then the corona bursts outwards with a safe dark spoke. Keep the last stair, winches, red cords, pale gaps, inspection hatch, Nell’s rhyme and three ending choices exactly as before.

## Before handing back the build

Check all 12 columns and both attack sides at slow speed. Verify contact on .05, interruption, looping, death, orientation changes, save restoration, secret retries, mobile texture limits, audio-off cues and every original ending. Keep saved quest progress intact and report any unimplemented encounters.

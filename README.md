# SHELLBOUND 9.1.2

Gravity rounds and gravity impacts group targets sideways without dragging them toward the player. Rapid fire cannot stack the pull. Normal enemies keep their approach speed when firing.

Pip is the starter. Each new Campaign or Endless gate, hall or crypt has a 3% chance to hold an undiscovered companion. Look for the glowing companion and press E nearby to befriend it. This permanently unlocks it without replacing your follower or changing your selected starter. Pick a starter in Companions or use B to manage the current companion.

Start a Campaign or Endless run with an unawakened companion. Damage the same enemy together and defeat it to earn one assist. Both must deal damage. Either can land the final hit. Ten shared kills in one run permanently awaken that starter. Checkpoints retain progress. A new run resets unfinished progress. Old unlocks and completed awakenings are kept, but old partial goals and pre-update checkpoints cannot earn shared kills retroactively. Training, Arena and fixed challenges do not unlock or awaken companions. See Companions.csv for attacks and buffs.

Guardians have 2.5 to 3.5 times their previous health, move faster and alternate six- and eight-shot rage volleys. Gear projects a beam in its rarity color. Spent brass stays until you leave the room, and tracks fade after four seconds. At 30% health or less a double heartbeat and red edge pulse warn you. Sound follows the game audio setting.

Enemies can trigger plates and weak floors. Lure them into traps, lightning, barrel blasts and spreading fire for normal kill credit and drops. Environmental kills are included in total kills. The death recap tracks the fatal hit, most-used barrel or blade by shots or throws, damage, and remaining boss health across both phases.

Visit the Smith at the Forge or the Keeper at the Library. Each offers one paid service per floor, shared with visits in crypts. The Smith can temper weapons (+10% base damage for 32 gold, five levels), reinforce armor (5% damage reduction for 26 gold, four levels) or restore up to three hearts (15 gold). Upgrades apply to the run, even after changing equipment.

The Keeper opens the hidden passage and identifies the room for free. Study costs 24 gold per level (+15% base stamina recovery, four levels). Last chapter costs 50 gold and automatically revives you once with up to three hearts and 2.5 seconds of protection. Only one ward can be held at a time. Check the pause menu for active upgrades.

The Fortune room has spinning slot machines, roulette and a card table. Talk to Rook to play the prize reel. The Black Market has potion stalls, the Altar has braziers and the Sealed Dial has rotating planetary models.

Rook's Fortune Dealer reel costs 30 gold per spin. The gold pointer marks the winning item. Payment and the prize are saved together. After the reveal, walk up to the item and press E. Vesper displays the three forbidden items at the Black Market. Both merchants, the Keeper, the Smith, Cinder and Iris have animated portraits. Fresh rooms use paired wall layouts with open perimeter routes. Previously visited rooms retain their saved walls.

The main menu has separate buttons for The Sanctuary, Companions, Boss Rematches and Daily Descent. The Sanctuary opens on Personal bests, followed by Run history and the Trophy hall. Best runs are the fastest wins or the deepest attempts per mode. Records start with the available 30-run history and persist as older runs leave the list. Companions shows animated comparisons of base and evolved abilities, including locked pets. Rescue the Keeper in a crypt and the Smith at a guardian in Campaign or Endless. Earn 2 gold per consecutive perfect clear, capped at 20 gold per fight. Taking damage in combat resets the streak.

Daily Descent uses the local date to seed nine encounters and a guardian. Boss rematches unlock through regular floor clears. Select any combination of the three difficulty modifiers. Both modes use the starter gun and basic Pip, preserve the regular checkpoint and end when you leave. Walk east after defeating the boss to record a win. Personal bests use active game time and are stored in the current browser profile.

Open SHELLBOUND.html in a desktop browser. SHELLBOUND.cmd launches the game in Edge on Windows. Both work offline. Keep the same browser profile and file location for saves. Starting a campaign, Endless or Arena run replaces the previous checkpoint. The game saves when you start a floor, clear a room or change equipment in a cleared room. Death ends the run.

## Field Index and new modes

Press **B** during a run to pause and open the illustrated Field Index. Each page has a four-second animation. Click it to pause or resume playback. Select a chapter and entry, or navigate with the arrow keys. Armory leads to the part catalog and Enemies leads to the boss atlas. Companions lists six allies and the conditions to unlock them. Unlocks persist across runs. Pip joins by default. Select a different unlocked ally during play.

Choose **Arena** on New Run for a separate wave mode. Collect drops before pressing **N** after each wave. Pick one of three randomized upgrades to begin the next wave. Every fifth wave has a guardian. Continuing a saved wave restores its draft if already cleared.

Look for labeled north gates to Fortune, Black market, Library, Forge, Altar and Sealed dial. These rooms house Rook, Vesper, the Keeper, the Smith, Cinder and Iris respectively. Cinder offers a permanent run bonus for one maximum heart. Solve the sealed dial to summon a guardian. The starter receiver has no passive. Regular floor guardians drop a signature barrel with a spell every fourth shot. Match two, three or four armor pieces of one school for cumulative perks. After a campaign or Endless death, look for a friendly ghost of that build in the third room of the next descent. Approach it and press E at Talk to ghost. It leaves a single gun part or armor piece. Press E again near the drop to equip it. Only crypt cases and the secret name code grant karambits.

The entrance, guardian, shop and secret rooms contain two trap devices each. Halls and Arena waves have three, crypts have four. Watch for elite auras, storms, saws, poison vents, crushers, collapsing tiles and spreading barrel fires. Breakable containers can trigger a chain reaction. The field guide describes each hazard, its warning and its effect. The long walls leave open paths along the perimeter.

Run node expansion-test.cjs and node mechanics-test.cjs for the new encounters, index, Arena, equipment, weather and hazard checks.

## Secret armory

Click Name or Seed in New Run to type directly. Tab switches fields. Leave Seed empty for a random run.

Type **2wunnei** in Name to open the armory. Hover over any blade for its starting stats and ultimate, then click to choose it. You can enter your own knight name afterward. Change Blade reopens the menu, and Use Starter Gun clears the selection.

![The ten karambits in table order](Karambits.png)

| Blade | Base hit | Throw | Passive | Ultimate | Base total per foe |
| --- | ---: | --- | --- | --- | ---: |
| Daybreak | 205 | Accelerating lance | +75% return damage | Dawn fracture exposes foes to +25% damage | 960 |
| Cinderhook | 164 | Flaming crescent | Ignites nearby foes | Phoenix descent burns the room | 840 |
| Rimefang | 112 | Three-way fan | +60% damage against chilled foes | Absolute winter freezes enemies | 780 |
| Adder | 151 | Serpentine weave | Stacks venom three times | Hydra bloom applies full venom | 820 |
| Tidebinder | 182 | Whirlpool at cursor | Pulls nearby enemies | Crushing depth pulls enemies together | 900 |
| Stormcall | 148 | Chain ricochet | Arcs to a second target for 65% | Thunderhead stuns enemies | 920 |
| Sunwheel | 193 | Expanding orbit | Deflects hostile shots | Solar crown shields you for two seconds | 760 |
| Nightveil | 127 | Twin helix | Delays enemy attacks | Eclipse lattice silences foes | 880 |
| Bloodletter | 174 | Hunting curve | Double damage below 35% enemy health | Crimson pact drains one heart from the room | 810 |
| Starfall | 232 | Meteor arc | Explodes for 85% damage when returning | Heavenfall strikes twice | 1,100 |

Base hits are per blade per pass. Ultimate totals assume all waves connect and exclude additional passive and status damage. Both scale with room progress. The rage shield can block waves. Right click costs five stamina and has a 4.5 second cooldown.

A karambit scatters all eight gun components, including the core, and keeps your armor. Hold left click to throw. A blade can hit once going out and once coming back. Equip any gun part to drop the blade and start rebuilding. Empty sockets give basic gun behavior without item passives. Equip a core to regain your firearm ultimate.

## Controls

Move with WASD. Aim with the mouse. Hold left click to shoot and use R to reload. Right click uses the equipped core or blade. Each of the 100 cores has a distinct pattern and effect combination. Space rolls. Walk over hearts and gold to collect them when needed. Stand near gear to compare it and press E to take or buy it. The previous item drops for free. Tab shows the full loadout. Hover or select a slot to inspect its effects. Esc pauses.

In Training Grounds, press Tab and choose Equip Parts to browse 1,200 gun parts and armor items. Click to equip and press Tab to return to combat. T tests the selected passive. Training leaves the campaign checkpoint intact.

## Room hazards and cover

Stone barricades block movement, ordinary projectiles and lasers. Walk or roll alongside obstacles to slide past. Barrels and crates block movement until destroyed. The pressure plate chevrons point in the arrow's travel direction. Step away from the dashed red line before the launcher fires. Red vents warn of rising spikes. A dashed gold line warns of an incoming laser. Traps stay live after combat and in side rooms. Training keeps the knight invulnerable.

Run node dungeon-test.cjs for collision, gate and trap checks.

## Crypts and loot

Each floor has 49 regular encounters and a guardian in room 50. Five shops, five crypts, six NPC chambers and one secret room are extra. Walk through open gates. East advances, west backtracks and the north shop gate leads to a gear display. Crypt gates can appear along any wall. Shoot cracks in the south wall to reveal a secret.

Clear a crypt, stand beside the purple case and press E. The reel reveals one seeded reward, then one NPC arrives. Each crypt keeps its visitor on return. Press E on the dropped item to equip it. The reward stays in the room until you descend. Returning to a crypt cannot reopen the same case.

| Rarity | Regular gear roll | Crypt case |
| --- | ---: | ---: |
| Common | 52% | 15% |
| Uncommon | 28% | 30% |
| Rare | 13% | 32% |
| Epic | 6% | 18% |
| Legendary | 1% | 4.9% |
| ??? | 0% | 0.1% |

Each item within a tier has equal odds on these rolls. A specific karambit has a 0.01% chance per case. Starter gear is issued at spawn. The equipment panel, codex and Equipment.csv give individual percentages. Regular rolls include room rewards and shop stock. Golden crates separately choose a weapon part (24%), armor (24%), a heart (34%) or gold bag (18%). Gear from golden crates uses the regular rarity weights within the chosen category.

## Combat

Weapon damage increases every main room, adding 11.5% of base power per floor. Monster health grows a little faster. The level above each mob shows progression, with extra levels for crypts. Defeat both guardian bars. Rage has 65% of the first bar's health, a brief transition shield, 28% faster movement, faster attacks and an additional rotating volley. Stay clear of surviving shots after the kill.

Normal and elite enemies have an 8% chance to drop one heart. Regular crates and barrels have a 1 in 30 chance. Each loose coin gives one gold. Bags display their gold value. Clearing a crypt or defeating a boss restores one heart or leaves it on the floor if full. Rolls cost three stamina and ultimates cost five. Stamina recovers after 0.75 seconds at 1.5 units per second.

Siphon yields 12% of its former healing and can trigger once per 0.24 seconds. Power and fire-rate school bonuses cap at 7% and 6%. Coin passives check every fifth pickup event in a room and deal half damage with a 12-second cooldown. Cursed gear adds 8% damage dealt and 35% damage taken per piece.

## Source and verification

Run node build.cjs with TypeScript installed or SHELLBOUND_TS pointing to the compiler. It bundles game.js and SHELLBOUND.html. game.ts coordinates play, vault.ts handles new gear, cases and progression, survival.ts manages rooms and supplies, and combat.ts resolves item abilities. The bundle includes Phaser and Pixelify Sans under their included licenses.

The Node checks use Playwright and Edge. Run blade-test.cjs to check karambit paths and both boss phases, setup-test.cjs for the armory, test.cjs for campaign routing with simulated lethal hits, boss-test.cjs for an invulnerable starter-gun benchmark, vault-test.cjs for throws, core abilities, crypts and saves, verify.cjs for sprites and abilities, survival-test.cjs for resources and gates, and compare-test.cjs for swaps. Run export.cjs to regenerate the item index, Equipment.png, Karambits.png and Bestiary.png. The final ten rows of Equipment.csv use coordinates in Karambits.png.
Combat numbers show damage to enemies in white, ongoing damage in purple, player heart loss in red and healing in green. Rapid hits on one target combine briefly. Run node feedback-test.cjs for combat text checks.
Vault Grid is the original pixel UI font bundled in vault-grid.otf. To regenerate it, run node make-font.mjs with opentype.js installed. The title retains Pixelify Sans.


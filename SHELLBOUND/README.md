# SHELLBOUND
Play in a browser at https://eiqp.github.io/SHELLBOUND/. To play offline, open SHELLBOUND.html directly in a desktop browser. On Windows, SHELLBOUND.cmd opens it in an Edge app window if Edge is in its standard location. Both work offline. Keep the same browser profile and file location for saves. Local storage and IndexedDB availability depend on browser settings.
## First run
Move with WASD. Aim and hold left mouse to fire. Right click uses your underbarrel. R reloads, Space rolls, Tab opens the workbench, M opens the map and Esc pauses. Walk into an open gate to travel. Press E near equipment to take it or buy it. Picking up a new part drops the old one in its place. Press E again to swap back for free. Training retains every item. Red circles warn of incoming hazards. Shoot cracks in the south wall of the Hall to uncover a passage.
Walk over dropped coins to collect gold. Defeated bosses spill five piles. Uncollected gold stays in cleared rooms on this floor until you descend. The east route leads to the guardian. Explore side rooms to shop and collect more parts. Defeat the first ten floors' bosses to expand future loot pools. Cursed parts increase both damage dealt and damage taken. Training offers all 1,200 items without affecting your campaign. Select an item in the workbench, return to play and press T to fire its ability toward your cursor. A seed reproduces the room layouts. Loot can vary with progress and actions.
Campaign and Endless share a checkpoint. The game saves at floor entry and after clearing rooms. Quitting mid-combat returns you to a checkpoint. Death ends your run. Starting another run replaces the checkpoint.
## Survival

Each floor has 49 regular encounters and one guardian in room 50. Five shops, five crypts and one secret room are extra. M shows all 50 main rooms in reading order along the route. Walk east to advance, west to backtrack, north for a shop and south for a crypt. The hidden room opens when you shoot the cracked wall. Final projectiles stay dangerous until impact or expiry.

You start with ten hearts. Damage and healing resolve in half hearts. A cleared crypt or boss restores one heart. If full, you can return for it before leaving the floor. Food and hearts are picked up by contact when needed. Hunger drains in combat and on the first visit to a hostile room. At zero food, you lose half a heart per 12 combat seconds and stamina regenerates more slowly.

The blue meter holds ten stamina. Space costs three, and the right-click ultimate costs five. Recovery begins after 0.75 seconds and restores 1.5 per second when fed, 1 below three food and 0.65 at zero. Ammo displays the round count, magazine capacity and reload progress. Each tick represents one round up to 32 rounds. Larger magazines use 20 proportional ticks.

Mob drops include 6.5% food and 1.2% hearts. Bosses always drop three food. Normal containers roll 4% food, 8% coins and 0.5% hearts. A golden crate can appear in regular encounters (4.5%) or crypts (16%). It always contains one reward. The weights are 24% weapon part, 24% armor, 17% heart, 18% gold bag and 17% food bag.

Older checkpoints retain their loadout and floor and map to the longer route. Run node survival-test.cjs for survival and gate checks.

## The Fifty Vaults
Choose Boss Atlas on the title screen to preview the 50 seals, guardians and attack patterns. Campaign ends at floor 50. Endless repeats the realms with rising difficulty.
Choose Training Grounds and press Tab. Each of the 12 slots has five pages of 20 items. Hover for details and click to equip. Ammunition previews animate on the equipment card. The codex shows all gear with blue marks for discoveries. Helmets boost critical chance, chestplates absorb damage, leggings shorten dodge recovery and boots increase movement speed. Craft schools grant secondary bonuses.
Equipment.png is a transparent sheet of 1,200 original procedural 64 by 64 pixel icons. Equipment.csv maps item IDs to names, categories, schools, effects and pixel coordinates measured from the top left. Items share design families and base mechanics. Their individual silhouettes, decorations, colors and modifiers are assembled in engrave.ts and arsenal.ts. Each ability combines an event, a delivery pattern and an impact. Cards list these in gold and white. Powers have a short cooldown. The combat code shares 10 events, 12 patterns and 10 effects across 1,200 distinct combinations. Run node export.cjs with Playwright and Edge to regenerate the sheet and index.
## Source
The TypeScript source starts at game.ts. combat.ts handles pickups and abilities. creatures.ts and bestiary.ts define guardian portraits, motion and attack scores. visual.ts and player.ts render the game at 1280 by 720 with 24-pixel player art and 16-pixel enemy sprites. mobs.ts provides species and movement. Bestiary.png shows the boss and three native enemies on each floor. Use Node with TypeScript 5.8.3 installed (or set SHELLBOUND_TS to the compiler module path) and run node build.cjs to regenerate game.js and SHELLBOUND.html. index.html loads the unbundled files. Run node test.cjs with Playwright and Microsoft Edge available for a headless smoke test. Automated progression tests apply lethal damage to enemies. Run node verify.cjs to check silhouettes, abilities, enemy rosters, boss attacks, coin pickup and checkpoint recovery.
Phaser and Pixelify Sans are bundled under their included licenses.




Regular enemies have triple the original HP. Bosses start at 2,000 HP and gain 300 per floor. Their volleys accelerate at 50% and 25% HP. Run node boss-test.cjs to check the health curve and repeat the starter gun benchmark with auto-aim, no obstacles and invulnerability.
Stand near a drop or shop item to compare your current build with the swap. Green marks gains and red marks losses. Press E to confirm. Run node compare-test.cjs to check comparison values and shop swaps.

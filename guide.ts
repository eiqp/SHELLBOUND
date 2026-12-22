let chapter=0,leaf=0,bookOrigin='title'
const chapters=[
 ['Journey',[
 ['Controls','Move with WASD. Aim with the mouse and hold left click to fire. R reloads. Space rolls. Right click fires your ultimate.','E buys or swaps nearby equipment. Walk into open gates. Tab shows equipment and B opens this book. Esc pauses or goes back.'],
 ['Side gates','Read the labels at each gate. Fortune, Black market, Library, Forge, Altar and Sealed dial lead to individual NPC rooms. Walk through RETURN to go back.','Gates unlock when enemies fall. The arrow shows the travel direction. The east gate of the guardian room takes you to the next floor.'],
 ['Campaign','Fight through 49 regular rooms and a guardian on each of 50 floors. Side rooms include five shops, five crypts, six NPCs and a hidden cache.','Go east to advance or west to return. Shops open north. Crypt doors can appear on any wall. Shoot a cracked south wall to reveal the secret room.'],
 ['Seeds & saves','Enter a name and optional seed. A seed repeats floor generation when actions match. Campaign, Endless and Arena share one checkpoint.','Floor entry and cleared rooms save automatically. Starting over replaces that save. Training lets you try equipment without spending your run.'],
 ['Endless','Beat floor 50 in Endless and the biomes repeat with stronger enemies. Your loadout and run bonuses carry over.','Death ends your run. See Sanctuary history for your last 30 results. Keep the same browser profile and game location to retain saves.'],
 ['Arena','One room per wave. Each fifth wave has a guardian. Monsters gain 3.5% extra health per wave on top of floor scaling.','After collecting loot, press N to draft one of three rewards and start the next wave. Bonuses last until death. No shops or exits.'],
 ['Sanctuary','The Sanctuary holds personal bests, history and the trophy hall. Clear a crypt to rescue the Keeper. Defeat a guardian to rescue the Smith.','Pick a pet from the main menu under Companions. Press E near a companion to unlock it. Start with it and share 10 kills in one run to awaken it. Both of you must deal damage.'],
 ['Boss rematches','Defeat a guardian in Campaign or Endless to unlock its duel. Add extra health, faster attacks or a five-heart limit. Each combination has a separate personal best.','Start with the base kit. Dodge the last volley and exit east to finish. Rematches and dailies preserve your normal checkpoint.'],
 ['Daily Descent','Nine fights lead to a guardian. Bring the loot you find to the next room. The local date sets the floor and seed at the start. Retry until midnight.','The clock counts active play. Leave through the east gate after the boss. Your best time and depth are saved locally.'],
 ['Training','Training targets recover instantly. You cannot die. Press Tab and choose Equip Parts to test any standard item.','Click to equip. Press Tab to return to combat and T to trigger the selected passive. Training does not replace a checkpoint.']
 ]],
 ['Survival',[
 ['Health','Ten hearts. Red numbers show hearts lost and green numbers show healing. White numbers show direct damage to enemies. Purple tracks ongoing damage.','Walk over hearts. A crypt or guardian restores one heart or leaves it on the ground at full health. Armor reduces damage, with a minimum half heart per hit.'],
 ['Coin bags','Each loose coin gives exactly 1 gold. Walk over a marked bag for the amount shown. Elites drop a 15 gold bag. Guardians drop a 30 gold bag and five coins.','Perfect clears pay a separate streak bonus. Coin-triggered equipment has half normal passive damage and a 12-second cooldown.'],
 ['Stamina','Roll for 3 stamina and brief protection. Ultimate costs 5. You have 10 units. Recovery begins after a 0.75 second delay.','Recover 1.5 stamina per second. Altars and Arena drafts can increase recovery.'],
 ['Gold & crates','Walk over loose coins and bags to collect gold. Gold stays in each room until descent. Lure enemies into traps and barrel blasts for kills and loot.','Normal and elite enemies have an 8% heart chance. Regular crates and barrels have a 1 in 30 heart chance and a 12% coin chance.'],
 ['Golden crates','Golden crates have a 4.5% chance to appear in regular rooms and a 16% chance in crypts. Shoot the gold box to release a reward.','24% gun part, 24% armor, 34% heart, 18% coin bag. Coin bags hold 25 to 50 gold.'],
 ['Perfect clear','Clear a fight without losing health to earn 2 gold. Each consecutive perfect clear adds another 2 gold to the payout, up to 20 per room.','Damage during combat breaks the streak even if you heal. Shops and revisits do not count. Check the Sanctuary for your regular run record.'],
 ['Siphon','Siphon builds healing until it pays out half a heart. It requires missing health. The effect can trigger once every 0.24 seconds.','Bloodletter has a separate heal on its ultimate. Healing can never restore a heart sacrificed at an altar or the market.']
 ]],
 ['Armory',[
 ['Part codex','Browse every standard part, school, drop chance and passive. The blue mark indicates a discovered item.','Compare ground loot by standing near it. E replaces the item in its socket and drops your old part for free. Green shows gains and red shows losses.'],
 ['Gun parts','Barrel controls firing style. Magazine sets ammo and reload. Ammunition adds hit effects. Receiver changes cadence or burst behavior.','Muzzle changes shots and spread. Stock adjusts movement and handling. Underbarrel provides a passive. The core determines the right-click ultimate.'],
 ['Passives','The starter receiver has no passive. Other parts combine an event, a projectile pattern and an effect. Events include rolls, hits, kills, reloading and entering combat.','Coin powers check every fifth pickup event with a 12-second cooldown. Power and fire-rate school bonuses cap at 7% and 6%.'],
 ['Core ultimates','Each core has its own delivery and element. Aim and right click with 5 stamina. Cooldown is 4.5 seconds. Check Tab to see the active ability.','Effects include burning, chilling, shock, pulling, wind bursts, poison, silence, siphon, shattering and a short ward.'],
 ['Guardian weapons','Each floor guardian drops an exclusive Fang barrel. Equip it to keep your other attachments. Every fourth shot releases a signature spell.','There are 50 combinations. The element follows the guardian and the pattern changes every ten floors. Retrieve the drop before descending.'],
 ['Karambits','Only crypt cases and the secret name code grant blades. Equip one to drop all gun parts. Armor stays. Take a gun part to rebuild.','Each blade has its own path, trail, passive and ultimate. One hit per pass per blade. Press right click to strike the whole room.'],
 ['Schools','The ten schools are Foundry, Inferno, Glacier, Grove, Ocean, Tempest, Sun, Moon, Blood and Cosmos. Each offers a secondary stat bonus.','Hover a slot in Tab for the school and bonus. Your most complete armor set and active companion appear below the build summary.'],
 ['Armor sets','Helmet improves critical chance, chestplate reduces damage, leggings improve rolls and boots add speed. Match armor from one school.','Two pieces grant 10% guard. Three also add 14 speed. Four also grant 25% damage. Starter pieces do not count. Check Tab for your strongest set.'],
 ['Cursed gear','Cursed pieces raise gun damage by 8% and damage taken by 35% per item. Check the red warning before equipping.','Your weapon naturally scales with room and floor. Magazines improve sustained fire without decreasing damage per shot.']
 ]],
 ['Trade',[
 ['Shops','Find the north door marked SHOP. Stand by an item to inspect its price. Press E to purchase. The replaced part is free to pick back up.','Shops display three items. Look for the Fortune gate to visit Rook. Visit the Library or Forge for upgrades.'],
 ['Fortune dealer','Spend 30 gold per roll. Odds are 12% Legendary, 33% Epic and 55% Common through Rare. Every roll gives an item.','Watch the reel stop under the gold pointer. Press E at the winning item to equip it. You can roll again as long as you have gold.'],
 ['Rarities','Standard rolls give 52% Common, 28% Uncommon, 13% Rare, 6% Epic and 1% Legendary. Starter gear comes from your starting loadout.','Each item in a tier is equally likely. Special weapons have separate sources. Check the part codex for individual probabilities.'],
 ['Crypt cases','Clear the crypt and press E beside the purple chest. One visitor appears after the roll. Press E at the drop to equip it or at the visitor to talk.','15% Common, 30% Uncommon, 32% Rare, 18% Epic, 4.9% Legendary and 0.1% for a ??? karambit. Each individual blade has a 0.01% chance.'],
 ['Cursed altars','Visit Cinder in the Altar room or after a crypt roll. Press E. Pay one maximum heart for 18% damage or 30% stamina recovery.','Each altar works once. The bonus and heart loss persist for this run only. You must keep at least one heart.'],
 ['Equipment swaps','Stand by a drop and inspect both the incoming and outgoing item. Press E to buy or equip. The difference in each stat appears in green or red.','A free swap leaves the old part in the room. Your equipment persists between floors but uncollected gear stays behind.'],
 ['Black market','Find Vesper at the Black market gate or in a crypt to exchange a maximum heart for forbidden gear. Each item sells once per floor.','Hollow Star doubles core damage. Graveplate reduces incoming damage by 35%. Silent Step halves roll cooldown. Equip purchases from the floor.'],
 ['The Smith','Choose one service per floor, including crypt visits. Temper adds 10% base damage for 32 gold. Reinforce reduces incoming damage by 5% for 26 gold.','Temper stacks five times and reinforcement four. Both last through gear swaps this run. Repairs restore up to three hearts for 15 gold.'],
 ['The Keeper','The free atlas opens the hidden door and tells you its room. Choose one paid service per floor, including crypt visits.','Study adds 15% base stamina recovery for 24 gold, up to four times. Last chapter costs 50 gold and saves you once with up to three hearts.']
 ]],
 ['Enemies',[
 ['Bestiary','Each floor has three native enemy species. The number above a mob reflects floor and room danger. Crypt mobs have extra health.','Open the boss atlas to inspect the 50 guardians and their attack patterns. Watch their windups before rolling.'],
 ['Elites','Elite monsters have a colored aura and 75% more health. Red Rush moves faster. Blue Volley shoots faster. Gold Bulwark takes reduced damage.','Each elite drops an extra 15 gold and has a 32% chance to drop Rare or better equipment.'],
 ['Combat levels','Enemy level rises by five per floor, with increments along the main route. Crypt foes add another five levels. Watch the number above the health bar.','Base weapon power gains 11.5% per floor in small steps. Mobs gain additional health as you advance. Crypt enemies have a further 25% health bonus.'],
 ['Guardian rage','Empty the first bar to trigger a short shield. Rage restores 65% of the first bar and increases movement and attack speed.','Rage volleys alternate between eight and six shots. Shots persist after the kill. Wait for the final volley to expire before advancing.'],
 ['Secret bosses','Find Iris in the Sealed dial room or a crypt. Press E. Read the three signs from right to left and select them in that order.','A mistake resets the dial. Success seals the room and summons a two-phase guardian. Odd floors summon the spiral caster, even floors the glass caster.'],
 ['Death echoes','Fall during a campaign or Endless run and a ghost of that build returns in room three of the next descent. Look for its violet glow.','Press E to talk to the ghost. It leaves one gun part or armor piece. Press E at the drop to equip it. Ghosts never give blades.']
 ]],
 ['Hazards',[
 ['Stone cover','Long walls stop walking, rolling, bullets and outbound blades. Use the outer lanes or switch sides through the center.','Returning blades pass through cover. Crates can be destroyed. Traps stay active after the last enemy falls.'],
 ['Arrow plates','The chevrons show the direction of fire. You or an enemy can start a short delay and a dashed red warning.','Leave the marked lane immediately. A fast arrow launches from the wall. The plate rearms after a short cooldown.'],
 ['Spike beds','Vents glow red before metal spikes rise. A raised bed can damage you until the spikes sink.','Watch their cycle from outside the grate. A roll only protects part of the way, so plan the landing.'],
 ['Laser gates','A dashed gold line previews a laser. The solid pink beam damages anyone in its path.','Stone cover and intact containers interrupt a beam. Breaking a crate can expose a longer beam path.'],
 ['Saw rails','Spinning saws move along narrow tracks. They deal contact damage throughout the sweep.','Wait until the saw passes, then cross behind it. Look for the return swing at the rail ends.'],
 ['Poison vents','Green grates show a warning ring before the cloud rises. Gas damages health and drains stamina.','Keep outside the ring and save a roll for other traps. Smoke fades when the vent goes idle.'],
 ['Crushers','Gold corners mark an impact zone. When the square turns red, a heavy press is about to drop.','Move beyond the marked square. Crushers hit harder than the other mechanical hazards.'],
 ['Weak floors','Fault lines turn red when stepped on. The floor gives way after a brief warning. Falling costs health and stamina.','Keep moving until the gap closes. A broken tile repairs itself, so a gate is never permanently cut off.'],
 ['Explosions & fire','Barrels blast nearby targets and ignite the floor. Nearby crates break, and other barrels can chain into more explosions.','Fire spreads twice in four directions, then burns out. Leave the burning tiles and wait before collecting loot.'],
 ['Weather','Thunder marks a strike at your position. Blizzard reduces movement speed. Blackout darkens the room beyond your light radius.','Weather ends when combat clears. The weather name appears at the upper left. Watch for circular boss attack warnings too.']
 ]],
 ['Companions',pets.map(([name,skill,unlock])=>[name,skill,unlock])]
]
function openGuide(from){
 bookOrigin=from;held=false;mode='guide'
 if(from==='title')gear=slots.map((_,i)=>part(i,0))
}
function bookTab(x,y,w,h,s,active,action){
 let hot=mouse.x>=x&&mouse.x<x+w&&mouse.y>=y&&mouse.y<y+h
 let line=active?'#d9a255':'#8d5743'
 box(x,y,w,h,active?'#872f31':hot?'#67444a':'#38293a',line)
 txt(s,x+w/2,y+h/2,10,active?white:'#ffe5ab','center')
 if(hot)buttons.push(action)
}
function paragraph(str,x,y,width,size,color){
 c.font=size+'px Vault,Pixel,monospace'
 let line=''
 for(let word of str.split(' ')){
 if(c.measureText(line+word).width>width){txt(line,x,y,size,color);line='';y+=size+4}
 line+=word+' '
 }
 txt(line,x,y,size,color)
}
function guide(){
 let [title,entries]=chapters[chapter],entry=entries[leaf],brown='#452a32',wine='#862f30'
 txt('FIELD INDEX',23,19,16,gold)
 bookTab(530,7,86,23,'Esc  Close',false,back)
 chapters.forEach(([name],i)=>bookTab(19+i*86,38,85,24,name,i===chapter,()=>{chapter=i;leaf=0}))
 box(14,60,612,283,'#582e32','#c3895b');gild(14,60,612,283,gold)
 for(let j=0;j<2;j++){
 let x=25+j*295
 for(let k=4;k>0;k--)box(x-k+2*j*k,67+k*2,295,259,'#cda370','#8a573e')
 let g=c.createLinearGradient(x,0,x+295,0)
 g.addColorStop(0,j?'#a66c45':'#dbb67e');g.addColorStop(.12,'#f1d39c');g.addColorStop(.78,'#ffe7af');g.addColorStop(1,j?'#ddba82':'#9e6a49')
 rect(x,66,295,260,g)
 for(let k=0;k<130;k++)rect(x+k*37%290,70+k*53%250,2+k%4,1,'#915a3020')
 gild(x+7,73,281,245,'#9a613f')
 }
 rect(316,65,8,262,'#66382f');for(let y of [84,126,168,210,252,294])box(311,y,18,6,gold,brown)
 txt(title.toUpperCase(),48,88,14,wine);rect(47,100,247,1,'#bc8156')
 indexFilm(entry[0])
 const first=chapter===6?floor(leaf/6)*6:0
 if(chapter===6){
 bookTab(198,79,22,18,'<',false,()=>leaf=first===0?48:first-6)
 bookTab(270,79,22,18,'>',false,()=>leaf=first===48?0:first+6)
 txt(1+first/6+' / 9',246,88,9,wine,'center')
 }
 entries.forEach(([name],i)=>{
 if(chapter===6&&(i<first||i>=first+6))return
 let step=chapter===6?22:entries.length>8?14:17,y=174+(i-first)*step,hot=mouse.x>=45&&mouse.x<292&&mouse.y>=y&&mouse.y<y+step
 if(hot)buttons.push(()=>leaf=i)
 if(i===leaf||hot)rect(44,y,248,step-1,i===leaf?wine:'#dbb178')
 let color=i===leaf?white:brown
 txt(String(i+1).padStart(2,'0'),51,y+step/2,10,color)
 txt(name,82,y+step/2,10,color)
 if(chapter===6)showBuddy(i,275,y+step/2,1.5,guideAwake(i))
 })
 fitText(entry[0],345,92,213,15,wine)
 indexBadge(580,91)
 rect(345,107,246,1,'#bb8554')
 if(chapter===6){
 let owned=(save.pets||[0]).includes(leaf),live=bookOrigin!=='title',fixed=live&&!!run.trial
 disk(466,146,32,'#ba8956');disk(466,146,30,'#483446');showBuddy(leaf,466,146,6,!fixed&&mature(leaf))
 const r=companionRoster[leaf],up=!fixed&&mature(leaf),buff=roleBuffs[r.role]
 fitText((up?r.form:r.species)+' / '+r.role+' / '+r.element,345,187,246,10,wine)
 fitText(flights[up?r.ascended:r.path]+' / '+r.delay+'s / '+affinity[r.element][1],345,202,246,10,brown)
 fitText('+'+buff[up?2:1]+'% '+buff[0]+(leaf<6&&leaf!==0&&leaf!==2?' / '+originalPerk(leaf,up):''),345,217,246,10,brown)
 fitText(fixed?'Challenge kit fixed to base Pip.':owned?bondText(leaf):companionGoal(leaf),345,237,246,10,wine)
 if(!fixed&&!mature(leaf))fitText(owned?'Both must deal damage. Starter only.':'3% in Campaign and Endless halls or crypts.',345,252,246,10,brown)
 bookTab(359,270,216,26,fixed?'Fixed kit':!owned?'Locked':!live?'Unlocked':run.pet===leaf?'Rest companion':'Bring companion',false,()=>{
 if(!fixed&&live&&owned){run.pet=run.pet===leaf?-1:leaf;friend.cd=1;friend.shield=1;friend.flash=0;delete friend.awoke;checkpoint()}
 })
 }else{
 paragraph(entry[1],345,127,246,11,brown);paragraph(entry[2],345,205,246,11,brown)
 if((chapter===2||chapter===4)&&leaf===0)bookTab(357,273,218,24,chapter===2?'Browse 1,200 parts':'Open boss atlas',false,()=>{
 selectSlot(0);origin='guide';mode=chapter===2?'codex':'atlas'
 })
 }
 txt('Page '+(leaf+1)+' of '+entries.length,588,309,9,brown,'right');txt('Arrow keys   /   Browse',345,309,8,brown)
}


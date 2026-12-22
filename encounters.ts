// Version 9.0 saves measured each bond in different units. Only completed
// awakenings carry over. The partial shared-kill counter lives on the run.
const assistGoal=10
function migrateRoster(){
 save.pets??=[0]
 if(!save.pets.includes(0))save.pets.unshift(0)
 if(!save.awakened){
 const old=[5,8,4,12,5,100]
 save.awakened=save.pets.filter(j=>(save.bond?.[j]||0)>=(old[j]??[12,5,8,8,50][(j-6)%5]))
 delete save.bond
 delete save.combatRooms
 }
}
function mature(j){return !!save.awakened?.includes(j)}
function evolved(j){return !run.trial&&mature(j)}
function bondText(j){
 if(mature(j))return 'Awakened   /   '+companionRoster[j].form
 if(mode==='hall'&&save.checkpoint?.run?.starter===j&&save.checkpoint.run.assists)return 'Saved dungeon   /   '+save.checkpoint.run.assists+' of 10 shared kills'
 if(mode==='guide'&&bookOrigin!=='title'&&run?.starter===j)
 return (run.pet===j?'Shared kills':'Bring back '+pets[j][0])+'   '+run.assists+' / 10 this run'
 return 'Start with '+pets[j][0]+' and share 10 kills in one run.'
}
function beginBond(){
 run.starter=training||run.arena||run.trial||mature(run.pet)?-1:run.pet
 run.assists=0
}
// Identity keys keep summoned copies from inheriting their parent's hits.
const contributors=new WeakMap()
function recordContribution(e,companion){
 const j=run.starter
 if(!(j>=0)||mature(j)||training||run.trial||run.arena)return
 let mask=contributors.get(e)||0
 if(companion==null)mask|=1
 else if(companion===j&&run.pet===j)mask|=2
 contributors.set(e,mask)
}
function sharedKill(e){
 const j=run.starter
 if(!(j>=0)||run.pet!==j||mature(j)||contributors.get(e)!==3)return
 contributors.delete(e)
 run.assists++
 const awake=run.assists===assistGoal
 if(awake){
 save.awakened.push(j)
 friend.awoke=run.time;burst(friend,petColors[j],26)
 tone(370,.54,'triangle',.08,980)
 persist()
 }
 // Independent of room-clear and loot messages, including on the last kill.
 friend.bondUntil=run.time+(awake?3:1.4)
 friend.bondNotice=awake?pets[j][0]+' awakened as '+bonds[j][0]:pets[j][0]+'   /   '+run.assists+' of 10 shared kills'
}
function showBondNotice(){
 if(friend?.bondUntil>run.time){
 const w=min(290,friend.bondNotice.length*6.5+18)
 box(320-w/2,86,w,18,ink,gold);mid(friend.bondNotice,95,10,gold)
 }
}
// Keep companion encounters independent of weapon, loot and monster rolls.
function encounterSeed(){
 let key=2166136261
 for(const ch of run.seed+'|friend|'+stage+'|'+room)key=Math.imul(key^ch.charCodeAt(0),16777619)
 key=Math.imul(key^(key>>>16),0x7feb352d)
 key=Math.imul(key^(key>>>15),0x846ca68b)
 return (key^(key>>>16))>>>0
}
function placeStray(){
 const t=rooms[room]
 if(training||run.trial||run.arena||!['Gate','Hall','Crypt'].includes(t.type))return
 if(t.stray&&save.pets.includes(t.stray.id))delete t.stray
 if(t.strayChecked||t.clear)return
 t.strayChecked=true
 const key=encounterSeed()
 if(key/4294967296>=.03)return
 const waiting=new Set(rooms.map(o=>o.stray?.id))
 const choices=pets.map((_,i)=>i).filter(i=>!save.pets.includes(i)&&!waiting.has(i))
 if(!choices.length)return
 const blocks=obstacles()
 // Flood the walkable floor from the actual entrance, then pick a quiet spot.
 const queue=[{x:Math.round(hero.x),y:Math.round(hero.y)}],visited=new Set()
 let best=null,score=-Infinity
 for(let i=0;i<queue.length;i++){
 const p=queue[i],{x,y}=p,id=y*640+x
 if(visited.has(id))continue
 visited.add(id)
 if(blockedBody(x,y,knightBox,blocks))continue
 queue.push({x:x+10,y},{x:x-10,y},{x,y:y+10},{x,y:y-10})
 if(x<104||x>536||y<96||y>274||Math.abs(x-320)<60||dist(p,hero)<64)continue
 if(t.type==='Crypt'&&dist(p,casePos)<90||t.ghost&&dist(p,t.ghost)<88)continue
 const gap=min(100,...t.devices.map(d=>d.kind==='laser'?Math.abs(x-d.x):d.kind==='saw'?hypot(max(0,Math.abs(x-d.x)-64),y-d.y):d.kind==='plate'?Math.abs(y-d.y):dist(p,d)))
 const value=gap+min(50,...props.filter(o=>o.hp>0).map(o=>dist(p,o)))+((Math.imul(id^key,2654435761)>>>0)%20)
 if(value>score){best=p;score=value}
 }
 if(best)t.stray={...best,id:choices[key%choices.length]}
}
function nearStray(){
 const p=rooms[room].stray
 return !!p&&dist(hero,p)<38
}
function showStray(){
 const p=rooms[room].stray
 if(!p)return
 const {id,x,y}=p,col=petColors[id],near=nearStray()
 shadow(x,y+10,14);glow(x,y,30,col+'66')
 for(let k=0;k<7;k++){
 const a=k*2.4+clock*.8
 rect(x+cos(a)*16,y+12-(clock*12+k*6)%31,2,2,k%2?white:col)
 }
 showBuddy(id,x,y,3,false)
 const label=pets[id][0],w=label.length*6.4+14
 if(!near||dist(hero,p)>24){box(x-w/2,y-37,w,16,ink,col);txt(label,x,y-29,10,near?white:col,'center')}
}
function befriend(){
 const t=rooms[room],p=t.stray
 if(!nearStray())return
 delete t.stray
 if(!save.pets.includes(p.id))save.pets.push(p.id)
 // Preserve the last safe checkpoint if the player is still fighting.
 const last=save.checkpoint
 if(last&&last.stage===stage&&last.run.seed===run.seed&&last.rooms[room]){
 last.rooms[room].strayChecked=true
 delete last.rooms[room].stray
 }
 burst(p,petColors[p.id],28);tone(520,.42,'triangle',.08,1040)
 msg(pets[p.id][0]+' unlocked!'+(run.pet>=0?'   /   '+pets[run.pet][0]+' stays with you':''))
 if(t.clear)checkpoint()
 else persist()
}

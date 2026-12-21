let postBattle=false
const BOSS_ROOM=49,SECRET_ROOM=60
function buildFloor(){
 rooms=Array.from({length:61},(_,i)=>({
  clear:training||i>=50&&i<55||i===SECRET_ROOM,seen:false,loot:[],props:[],hazards:[],coins:[],supplies:[],
  exits:[-1,-1,-1,-1],main:i,type:i===49?'Boss':i===60?'Secret':i>=55?'Crypt':i>=50?'Shop':i===0?'Gate':'Hall'
 }))
 for(let i=0;i<=BOSS_ROOM;i++){
 rooms[i].exits[0]=i-1;rooms[i].exits[1]=i===BOSS_ROOM?-2:i+1
 }
 function branch(i,main,dir){
 rooms[main].exits[dir]=i;rooms[i].exits[dir^1]=main;rooms[i].main=main
 }
 for(let j=0;j<5;j++){
 branch(50+j,10*j+2+pick(3),2)
 cryptDoor(10*j+5+pick(4),55+j)
 }
 branch(SECRET_ROOM,1+10*pick(5),3);rooms[SECRET_ROOM].hidden=true
 for(let i=0;i<rooms.length;i++){
 let t=rooms[i];if(t.type==="Crypt")t.prize=rollItem(true);t.pattern=pick(4)
 if(training){roomGeometry(t,i);continue}
 if(t.clear)for(let j=0;j<3;j++)t.loot.push(drop(225+j*95,183,i===SECRET_ROOM?0:20+pick(24)+min(160,stage*4)))
 let rare=(i<49||t.type==='Crypt')&&rand()<(t.type==='Crypt'?.16:.045)?pick(6):-1
 for(let j=0;j<6;j++){
 let golden=j===rare
 let x=124+(j%3)*166+pick(61),y=83+floor(j/3)*169+pick(22)+(j<3?1:-1)*(t.pattern===j%3?35:0)
 // Keep the central aisle and both branch landings open.
 if(Math.abs(x-320)<33)x=x<320?276:364
 t.props.push({x,y,golden,barrel:!golden&&pick(2),hp:golden?45:22})
 }
 roomGeometry(t,i)
 }
 addResidentRooms()
}
// Add branches after generation so legacy seeds and loot rolls stay intact.
const firstResident=61
const chamberNames=['Fortune','Black market','Library','Forge','Altar','Sealed dial']
function addResidentRooms(){
 if(training||run.arena||run.trial)return
 let key=Array.from(run.seed).reduce((v,ch)=>Math.imul(v^ch.charCodeAt(0),16777619),stage+1)>>>0
 const pool=[0,1,2,3,4,5]
 for(let i=55;i<60;i++){
 let t=rooms[i]
 t.visitor??=pool.splice(key%pool.length,1)[0]
 key=(Math.imul(key,1664525)+1013904223)>>>0
 }
 if(rooms[firstResident]){for(let t of rooms.slice(firstResident))furnish(t);return}
 chamberNames.forEach((type,host)=>{
 let id=firstResident+host,main=1+host*8
 // Keep side doors off shop, secret and crypt landings.
 while(rooms[main].exits.slice(2).some(d=>d>=0)||main===2)main++
 let t={type,main,host,clear:true,seen:false,loot:[],props:[],hazards:[],coins:[],supplies:[],exits:[-1,-1,-1,main],pattern:(host+stage)%4}
 rooms[id]=t;rooms[main].exits[2]=id
 roomGeometry(t,id)
 furnish(t)
 t.weather=null
 t.devices=[{kind:'spikes',x:111,y:183,offset:1.2},{kind:'vent',x:529,y:183,offset:2.6}]
 })
}
function links(i){return rooms[i].exits}
function danger(i=room){return min(stage,75)+rooms[i].main/49+(rooms[i].type==='Crypt'?1:0)}
function vitality(kind,i){
 return Math.round((102+kind*6)*basePower(i)*(1+.006*progressAt(i))*(rooms[i].type==='Crypt'?1.25:1))
}
function resources(){
 return {stamina:10,rest:0,healing:0,wounds:0}
}
function restoreSave(){
 const legacy=!rooms[0]?.exits
 hero={...resources(),...hero,hp:clamp(Math.ceil(hero.hp/5)*5,5,100)}
 if(legacy){
 // Carry a v4 loadout to the equivalent point on the longer route.
 const old=rooms,oldRoom=room
 buildFloor()
 const mapping=[0,1,50,3,49,60,2,55]
 for(let i of [0,1,6,3,2,5,7,4]){
 if(!old[i])continue
 let target=rooms[mapping[i]]
 for(let key of ['clear','seen','props','hazards','loot','coins'])if(old[i][key]!=null)target[key]=old[i][key]
 }
 rooms[60].hidden=old[5]?.hidden??true
 room=mapping[oldRoom]??0
 if(room===49)for(let j=0;j<49;j++)rooms[j].clear=rooms[j].seen=true
 }
 addResidentRooms()
 delete hero.hunger;delete hero.starve
 rooms.forEach((t,i)=>{
 t.supplies=(t.supplies||[]).filter(p=>p.kind==='heart')
 for(let p of t.coins||[])if(!p.bag)p.value=1
 if(t.layout===7&&!legacy)spaceTraps(t,i)
 else if(t.layout!==71||legacy){t.hazards=t.hazards.filter(h=>h.expires);roomGeometry(t,i)}
 if(!t.seen&&t.walls?.[0]?.style==null){buildCover(t,i);seatDevices(t)}
 })
}
function consumeStamina(cost){
 if(hero.stamina+1e-7<cost)return false
 hero.stamina=max(0,hero.stamina-cost);hero.rest=.75
 return true
}
function survival(dt){
 let h=hero
 h.rest=max(0,h.rest-dt)
 if(!h.rest)h.stamina=min(10,h.stamina+dt*(1+run.recovery)*1.5*(1+companionBuff('Tender')))
}
function siphon(amount){
 if(hero.hp<=0||hero.hp>=maxLife()||training)return
 if(run.time<(hero.nextLeech||0))return
 hero.nextLeech=run.time+.24
 hero.healing+=amount*.12
 if(hero.healing>=5){hero.healing-=5;changeHealth(5)}
}
function healthDamage(n){
 // Accumulate armor rounding across hits but only break half hearts.
 let amount=(n/8)*stats().armor*(1+.35*stats().curse)*(1+min(.65,danger()*.013))
 let raw=amount+hero.wounds,halves=max(1,floor(raw))
 hero.wounds=max(0,raw-halves)
 changeHealth(-halves*5)
}
function supply(pos,kind,value=1){
 let p={x:clamp(pos.x,52,588),y:clamp(pos.y,65,300),kind,value,age:0}
 for(let o of props)if(o.hp>0&&dist(o,p)<23)p.x=o.x+(p.x<o.x?-24:24)
 safeLoot(p)
 if(kind==='coins')rooms[room].coins.push({...p,bag:value>1})
 else rooms[room].supplies.push(p)
}
function spoils(e){
 if(e.boss)return
 if(rand()<.08)supply({x:e.x+13,y:e.y},'heart')
}
function breakCrate(o){
 if(o.broken||training)return
 o.broken=true
 let r=rand()
 if(o.golden){
 burst(o,gold,26);tone(720,.24,'triangle',.09,1220)
 if(r<.48){
 let item=drop(o.x,o.y)
 item.p=part(r<.24?pick(8):8+pick(4),item.p.j)
 loot.push(safeLoot(item))
 }else if(r<.82)supply(o,'heart')
 else supply(o,'coins',25+pick(26))
 }else if(r<.12)supply(o,'coins')
 else if(r<.12+1/30)supply(o,'heart')
}
function collectSupplies(dt){
 let pile=rooms[room].supplies,changed=false
 for(let i=pile.length-1;i>=0;i--){
 let p=pile[i];p.age+=dt
 if(p.age<.14||dist(hero,p)>19)continue
 if(hero.hp>=maxLife()||hero.hp<=0)continue
 changeHealth(10)
 pile.splice(i,1);changed=true;tone(570,.22,'triangle',.08,920)
 burst(p,red,8)
 }
 if(changed&&rooms[room].clear)checkpoint()
}
function throughGate(dx,dy){
 if(training||run.arena||!rooms[room].clear)return
 let i=nearDoor()
 if(i<0||dist(hero,doorPoint(i))>27||[-dx,dx,-dy,dy][doorSide(i)]<=0)return
 if((room===BOSS_ROOM||rooms[room].awakened)&&shots.some(s=>s.resolving))return
 let dest=links(room)[i]
 if(dest===-2){
 if(run.trial){finish(true);return}
 if(stage%50===49&&!endless){finish(true);return}
 stage++;buildFloor();enter(0)
 }else{
 let side=doorSide(i),portal=rooms[dest].exits[4]===room?rooms[dest].portal:null
 enter(dest,side^1)
 if(portal){
 hero.x=portal.x+[32,-32,0,0][portal.side];hero.y=portal.y+[0,0,32,-32][portal.side];freePoint(hero)
 }
 }
}
function clearRoom(){
 const t=rooms[room];if(t.clear)return;t.clear=true;freePoint(hero)
 if(!t.awakened)loot.push(drop(320,183))
 
 run.clears=(run.clears||0)+1
 if(run.pet===1&&run.clears%(evolved(1)?2:3)===0)changeHealth(5)
 if(run.arena){
 
 let pool=[0,1,2,3,4];t.draft=[0,1,2].map(()=>pool.splice(pick(pool.length),1)[0])
 }
 if(t.type==='Boss'||t.awakened){
 postBattle=shots.length>0;for(let shot of shots)shot.resolving=true
 if(!run.trial&&!run.arena&&!t.awakened)save.unlocks=max(save.unlocks,min(50,stage+1))
 if(!t.awakened)loot.push(drop(390,183))
 }
 if(t.type==='Crypt'||t.type==='Boss'||t.awakened){
 // Bank a heart on the ground if the knight is already at full health.
 if(hero.hp===maxLife())supply({x:254,y:183},'heart')
 else {changeHealth(10);burst(hero,red,12)}
 }
 msg(run.arena?'Wave clear   /   N to draft':t.awakened?'Secret guardian defeated':t.type==='Boss'?'Guardian defeated   /   East gate':t.type==='Crypt'?'Crypt cleared   /   +1 heart':'Room clear   /   Walk through a gate')
 honorClear(t);checkpoint();tone(380,.4,'triangle',.1,950)
}
const lifeGlyph=['01100110','11111111','11111111','11111111','01111110','00111100','00011000']
function lifeIcon(x,y,halves,scale=1){
 for(let j=0;j<7;j++)for(let i=0;i<8;i++)if(lifeGlyph[j][i]==='1'){
 let filled=i<4*halves
 c.fillStyle=filled?(j>4?'#b12b4e':j===1&&i===2?'#ffdbbd':'#ff5168'):'#48334a'
 c.fillRect(x+i*scale,y+j*scale,scale,scale)
 }
}
function meters(){
 const h=hero,t=rooms[room],z=stats()
 let grad=c.createLinearGradient(0,0,0,30)
 grad.addColorStop(0,'#261f36');grad.addColorStop(1,'#100f1e')
 rect(5,4,630,24,grad)
 for(let x of [143,272,401,536,583]){
 rect(x,7,1,17,'#49394d');rect(x,14,1,3,'#ae8156')
 }
 function header(x,end,label,value,col){
 txt(label,x,10,9,col,'left',700)
 txt(value,end,10,9,white,'right',700)
 }
 function segments(x,w,total,amount,col,highlight){
 let width=w/total
 for(let j=0;j<total;j++){
 let left=x+j*width,fill=(width-1)*clamp(amount-j,0,1)
 c.fillStyle='#44384e';c.fillRect(left,17,width-1,7)
 c.fillStyle=col;c.fillRect(left,17,fill,7)
 c.fillStyle=highlight;c.fillRect(left,17,fill,1)
 }
 }
 header(11,136,'HEALTH',h.hp/10+'/'+maxLife()/10,'#ff7a88')
 for(let j=0;j<maxLife()/10;j++)lifeIcon(Math.round(22+j*25.3)/2,17,clamp(h.hp/5-j*2,0,2))
 header(151,264,'STAMINA',floor(h.stamina)+'/10',blue)
 segments(151,113,10,h.stamina,h.stamina>=3?'#43cbc8':'#956fb3','#aafaf2')
 const cap=z.cap,units=cap<=32?cap:20
 if(run.blade){
 let flying=shots.find(s=>s.blade)
 header(280,394,'BLADE',flying?flying.returning?'BACK':'OUT':'READY',colors[6])
 segments(280,115,1,flying?.15:1,colors[6],white)
 }else{
 header(280,394,h.reload?'RELOAD':'AMMO',h.ammo+'/'+cap,gold)
 segments(280,115,units,(h.reload?1-h.reload/z.reload:h.ammo/cap)*units,h.reload?muted:gold,white)
 }
 fitText(training?'TRAINING GROUNDS':floors[stage%50],408,10,121,10,training?blue:atlas[stage%50].col)
 fitText(training?floor(run.damage)+' DAMAGE':run.trial?run.trial.kind+'  '+(run.trial.kind==='Daily'?(room===49?10:room+1)+'/10  ':'')+floor(run.time)+'s':run.arena?'Wave '+run.wave+'   '+t.type:'F'+(stage+1)+'   /   '+(t.main+1)+' of 50   '+t.type,408,21,121,9,white)
 txt('GOLD',559,10,9,gold,'center',700)
 c.save();c.textAlign='center';c.textBaseline='middle';c.font='700 10px Vault,Pixel,monospace';c.fillStyle=white;c.fillText(String(run.gold),559,21,40);c.restore()
 for(let [label,cost,cd,y] of [['ROLL',3,h.roll,10],['ULT',5,h.alt,21]]){
 let color=h.stamina>=cost&&!cd?blue:muted
 txt(label,588,y,8,color,'left',700)
 txt(cd?cd.toFixed(1)+'s':cost,629,y,8,color,'right',700)
 }
}

function drawSupply(p){
 const x=p.x,y=p.y+sin(clock*4+p.x)*1.7
 let col=p.kind==='heart'?red:gold
 shadow(x,p.y+7,8);glow(x,y,20,col+'66')
 if(p.bag){
 box(x-7,y-3,15,11,ink,col);rect(x-5,y-6,11,4,'#b17345');rect(x-3,y-8,7,2,gold)
 coin(x,y+2,3);box(x-13,y-21,27,12,ink,'#a77532');txt(p.value+'G',x,y-15,9,gold,'center')
 }else lifeIcon(x-8,y-7,2,2)
}

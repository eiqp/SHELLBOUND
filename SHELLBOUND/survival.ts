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
 branch(55+j,10*j+5+pick(4),3)
 }
 branch(SECRET_ROOM,1+10*pick(5),3);rooms[SECRET_ROOM].hidden=true
 for(let i=0;i<rooms.length;i++){
 let t=rooms[i];t.pattern=pick(4)
 if(training)continue
 if(t.clear)for(let j=0;j<3;j++)t.loot.push(drop(195+j*125,183,i===SECRET_ROOM?0:20+pick(24)+min(160,stage*4)))
 let rare=(i<49||t.type==='Crypt')&&rand()<(t.type==='Crypt'?.16:.045)?pick(6):-1
 for(let j=0;j<6;j++){
 let golden=j===rare
 let x=124+(j%3)*166+pick(61),y=83+floor(j/3)*169+pick(22)+(j<3?1:-1)*(t.pattern===j%3?35:0)
 // Keep the central aisle and both branch landings open.
 if(Math.abs(x-320)<33)x=x<320?276:364
 t.props.push({x,y,golden,barrel:!golden&&pick(2),hp:golden?45:22})
 }
 if(!t.clear)for(let j=0;j<min(7,1+floor(t.main/16)+floor(stage/4)+(t.type==='Crypt'?1:0));j++)
 t.hazards.push({x:150+pick(340),y:96+pick(160),offset:rand()*4})
 }
}
function links(i){return rooms[i].exits}
function danger(i=room){return min(stage,75)+rooms[i].main/49+(rooms[i].type==='Crypt'?1:0)}
function vitality(kind,i){
 return Math.round(3*(34+stage*3+kind*2)*(1+rooms[i].main/125)*(rooms[i].type==='Crypt'?1.25:1))
}
function resources(){
 return {hunger:10,stamina:10,rest:0,starve:0,healing:0,wounds:0}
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
}
function drainHunger(amount){
 if(training)return
 hero.hunger=max(0,hero.hunger-amount)
}
function consumeStamina(cost){
 if(hero.stamina+1e-7<cost)return false
 hero.stamina=max(0,hero.stamina-cost);hero.rest=.75
 return true
}
function survival(dt){
 let h=hero
 h.rest=max(0,h.rest-dt)
 if(!h.rest)h.stamina=min(10,h.stamina+dt*(h.hunger<=0?.65:h.hunger<3?1:1.5))
 if(!training&&!rooms[room].clear){
 drainHunger(dt*(1+min(.5,stage*.012))/40)
 if(!h.hunger){
 h.starve+=dt
 if(h.starve>=12){h.starve-=12;h.hp-=5;burst(h,red);msg('Starving   /   Find food')}
 }
 }
}
function siphon(amount){
 if(hero.hp<=0||hero.hp>=100||!hero.hunger||training)return
 hero.healing+=amount
 if(hero.healing>=5){hero.healing-=5;hero.hp=min(100,hero.hp+5)}
}
function healthDamage(n){
 // Accumulate armor rounding across hits but only break half hearts.
 let amount=(n/8)*stats().armor*(1+.35*stats().curse)*(1+min(.65,danger()*.013))
 let raw=amount+hero.wounds,halves=max(1,floor(raw))
 hero.wounds=max(0,raw-halves)
 hero.hp=max(0,hero.hp-halves*5)
}
function supply(pos,kind,value=1){
 let p={x:clamp(pos.x,52,588),y:clamp(pos.y,65,300),kind,value,age:0}
 for(let o of props)if(o.hp>0&&dist(o,p)<23)p.x=o.x+(p.x<o.x?-24:24)
 if(kind==='coins')rooms[room].coins.push({...p,bag:value>=15})
 else rooms[room].supplies.push(p)
}
function spoils(e){
 if(e.boss){supply({x:e.x,y:e.y+19},'food',3);return}
 if(rand()<.065)supply({x:e.x-12,y:e.y},'food')
 if(rand()<.012)supply({x:e.x+13,y:e.y},'heart')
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
 loot.push(item)
 }else if(r<.65)supply(o,'heart')
 else if(r<.83)supply(o,'coins',25+pick(26))
 else supply(o,'food',4)
 }else if(r<.04)supply(o,'food')
 else if(r<.12)supply(o,'coins',2+pick(5))
 else if(r<.125)supply(o,'heart')
}
function collectSupplies(dt){
 let pile=rooms[room].supplies,changed=false
 for(let i=pile.length-1;i>=0;i--){
 let p=pile[i];p.age+=dt
 if(p.age<.14||dist(hero,p)>19)continue
 let heart=p.kind==='heart',text=''
 if(heart){
 if(hero.hp>=100||hero.hp<=0)continue
 text=hero.hp===95?'+1/2 HEART':'+1 HEART'
 hero.hp=min(100,hero.hp+10)
 }else{
 if(hero.hunger>=10)continue
 let gain=min(10-hero.hunger,p.value)
 hero.hunger=min(10,hero.hunger+p.value);hero.starve=0
 text=hero.hunger===10?'FULL':'+'+Number(gain.toFixed(1))+' FOOD'
 }
 pile.splice(i,1);changed=true;tone(heart?570:390,.22,'triangle',.08,920)
 burst(p,heart?red:gold,8);fx.push({x:hero.x,y:hero.y-25,vx:0,vy:-18,t:.85,caption:text})
 }
 if(changed&&rooms[room].clear)checkpoint()
}
function throughGate(dx,dy){
 if(training||!rooms[room].clear)return
 let i=nearDoor()
 if(i<0||dist(hero,doors[i])>16||[-dx,dx,-dy,dy][i]<=0)return
 if(room===BOSS_ROOM&&shots.some(s=>s.resolving))return
 let dest=links(room)[i]
 if(dest===-2){
 if(stage%50===49&&!endless){finish(true);return}
 stage++;buildFloor();enter(0)
 }else enter(dest,i^1)
}
function clearRoom(){
 const t=rooms[room];t.clear=true
 loot.push(drop(320,183))
 if(t.type==='Boss'){
 postBattle=shots.length>0;for(let shot of shots)shot.resolving=true
 save.unlocks=max(save.unlocks,min(10,stage+1));loot.push(drop(390,183))
 }
 if(t.type==='Crypt'||t.type==='Boss'){
 // Bank a heart on the ground if the knight is already at full health.
 if(hero.hp===100)supply({x:254,y:183},'heart')
 else {hero.hp=min(100,hero.hp+10);burst(hero,red,12)}
 }
 msg(t.type==='Boss'?'Guardian defeated   /   East gate':t.type==='Crypt'?'Crypt cleared   /   +1 heart':'Room clear   /   Walk through a gate')
 checkpoint();tone(380,.4,'triangle',.1,950)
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
 for(let x of [113,211,305,401,536,583]){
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
 header(11,106,'HEALTH',h.hp/10+'/10','#ff7a88')
 for(let j=0;j<10;j++)lifeIcon(Math.round(22+j*19.4)/2,17,clamp(h.hp/5-j*2,0,2))
 header(120,204,'FOOD',Math.ceil(h.hunger)+'/10','#ffb463')
 segments(120,85,10,h.hunger,h.hunger<3?red:'#ed9237','#ffd484')
 header(218,298,'STAMINA',floor(h.stamina)+'/10',blue)
 segments(218,81,10,h.stamina,h.stamina>=3?'#43cbc8':'#956fb3','#aafaf2')
 const cap=z.cap,units=cap<=32?cap:20
 header(312,394,h.reload?'RELOAD':'AMMO',h.ammo+'/'+cap,gold)
 segments(312,83,units,(h.reload?1-h.reload/z.reload:h.ammo/cap)*units,h.reload?muted:gold,white)
 fitText(training?'TRAINING GROUNDS':floors[stage%50],408,10,121,10,training?blue:atlas[stage%50].col)
 fitText(training?floor(run.damage)+' DAMAGE':'F'+(stage+1)+'   /   '+(t.main+1)+' of 50   '+t.type,408,21,121,9,white)
 txt('GOLD',559,10,9,gold,'center',700)
 c.save();c.textAlign='center';c.textBaseline='middle';c.font='700 10px Pixel,monospace';c.fillStyle=white;c.fillText(String(run.gold),559,21,40);c.restore()
 for(let [label,cost,cd,y] of [['ROLL',3,h.roll,10],['ULT',5,h.alt,21]]){
 let color=h.stamina>=cost&&!cd?blue:muted
 txt(label,588,y,8,color,'left',700)
 txt(cd?cd.toFixed(1)+'s':cost,629,y,8,color,'right',700)
 }
}

function drawSupply(p){
 const x=p.x,y=p.y+sin(clock*4+p.x)*1.7
 let col=p.kind==='heart'?red:p.kind==='coins'?gold:'#9ce877'
 shadow(x,p.y+7,8);glow(x,y,20,col+'66')
 if(p.value>1){
 box(x-7,y-3,15,11,ink,col);rect(x-5,y-6,11,4,'#b17345');rect(x-3,y-8,7,2,gold)
 if(p.kind==='coins'){coin(x,y+2,3);return}
 }
 if(p.kind==='heart'){lifeIcon(x-8,y-7,2,2);return}
 rect(x-1,y-7,2,6,'#c58446');rect(x+1,y-6,5,2,'#94ff96')
 rect(x-5,y-2,11,7,'#64b948');rect(x-4,y-3,8,10,'#91d954')
 rect(x-3,y-1,2,2,white);rect(x-3,y+5,7,2,'#528b40')
}
function floorMap(){
 if(training){mid('Training Grounds',180,18);return}
 const t=rooms[room]
 mid('Floor '+(stage+1)+'   /   '+floors[stage%50]+'   /   Room '+(t.main+1)+' of 50',62,13,gold)
 for(let j=0;j<50;j++){
 let row=floor(j/10),k=j%10,x=66+(row%2?9-k:k)*56,y=96+row*46
 if(k<9)rect(x+(row%2?-56:0),y,56,1,'#806486')
 else if(j<49)rect(x,y,1,46,'#806486')
 for(let side of [2,3]){
 let id=links(j)[side]
 if(id<0||rooms[id].hidden)continue
 let branch=rooms[id],col=branch.type==='Shop'?gold:branch.type==='Crypt'?red:blue
 let off=side===2?-14:14
 let bx=x+(side===2?-10:10)
 box(bx-7,y+off-6,15,12,room===id?col:ink,col)
 txt(branch.type==='Secret'?'?':branch.type[0],bx,y+off,9,room===id?ink:col,'center')
 }
 }
 for(let j=0;j<50;j++){
 let row=floor(j/10),x=66+(row%2?9-j%10:j%10)*56,y=96+row*46
 let r=rooms[j],active=room===j
 box(x-17,y-8,34,16,active?gold:r.clear?'#193943':panel,active?gold:r.clear?blue:j===49?red:'#5a526d')
 txt(j===49?'BOSS':j+1,x,y,10,active?ink:r.clear?blue:white,'center')
 }
 mid('S   Shop       C   Crypt       ?   Secret       Gold   You       Blue   Cleared',312,10)
 mid('Walk east to advance. Use the north and south gates for side rooms.',333,10,muted)
}



let arenaChoice=false,friend=null,ritual=[],deal='',dealNote='',arenaCards=[]
const pets=[
 ['Pip','A brass owl fires a seeking dart every 1.4 seconds.','Available from the start.'],
 ['Thistle','A forest slug restores half a heart every third combat clear.','Find in a dungeon room and press E.'],
 ['Flint','A young drake fires a burning spread every 2.5 seconds.','Find in a dungeon room and press E.'],
 ['Nacre','A pearl jelly restores one stamina every four combat seconds.','Find in a dungeon room and press E.'],
 ['Wisp','A lantern spirit erases one nearby hostile shot every two seconds.','Find in a dungeon room and press E.'],
 ['Mica','A cave bat collects gold within 90 pixels.','Find in a dungeon room and press E.']
]
const petColors=['#ffbe62','#9ced68','#ff7249','#7ae7ff','#da9aff','#ed9ab8']
function updateFriend(dt){companionTick(dt)}
function maxLife(){return hero?.limit??100}
function setCount(g=gear){
 let counts=Array(10).fill(0)
 for(let p of g.slice(8))if(p.j)counts[p.family]++
 return Math.max(...counts)
}
function trophy(i){
 let p=part(0,1+(i*17)%98)
 return {...p,id:'guardian:'+i,trophy:i,curse:false,name:bosses[i]+' Fang'}
}
function trophySkill(i){return {form:floor(i/10)+1,element:i%10}}
function trophyArt(p){
 const img=document.createElement('canvas');img.width=img.height=64
 const ctx=img.getContext('2d')
 ctx.imageSmoothingEnabled=false
 ctx.drawImage(icon(part(0,p.j)),0,0,64,64)
 ctx.fillStyle=ink;ctx.fillRect(33,31,31,32)
 ctx.strokeStyle=atlas[p.trophy].col;ctx.strokeRect(34.5,32.5,28,29)
 ctx.drawImage(portrait(p.trophy,0,false),35,33,27,27)
 icons.set(p.id,img);return img
}
function restored(p){return p.empty||p.special?p:p.trophy!=null?trophy(p.trophy):part(p.i,p.j)}
function specialGear(j){
 let p=part([7,9,11][j],[92,96,97][j])
 return {...p,special:true,id:'market:'+j,name:['Hollow Star','Graveplate','Silent Step'][j],curse:false}
}
function bonusShot(){
 let g=gear[0]
 if(g.trophy!=null&&!g.empty){
 hero.fang=(hero.fang||0)+1
 if(hero.fang%4===0)cast(trophySkill(g.trophy),hero,mouse,g,35*powerAt())
 }
}
function modifyEncounter(){
 let t=rooms[room]
 friend={x:hero.x,y:hero.y,cd:1}
 if(training||t.clear)return
 for(let e of foes){
 if(!e.boss&&rand()<.07+min(.14,stage*.003)){
 e.elite=1+pick(3);e.max=e.hp=Math.ceil(e.max*1.75)
 }
 if(run.trial?.mods&1)e.hp=e.max=Math.ceil(e.max*1.5)
 if(run.arena){e.max=e.hp=Math.ceil(e.max*(1+.035*run.wave))}
 freePoint(e,enemyBox(e))
 }
 if(t.awakened){
 let e=foes[0],id=t.awakened
 Object.assign(e,{secret:id,boss:true,r:18,kind:id===1?1:4,x:405,y:180,hp:bossHealth()*1.25,max:bossHealth()*1.25,elite:0})
 foes=[e]
 }
}
function extraKills(e){
 if(e.elite){supply(e,'coins',15);if(rand()<.32)loot.push(safeLoot({x:e.x,y:e.y,p:part(pick(12),70+pick(30)),price:0}))}
 if(e.boss){
 
 if(e.secret)loot.push(safeLoot({x:270,y:140,p:part(pick(12),95+pick(5)),price:0}))
 else loot.push(safeLoot({x:252,y:181,p:trophy(stage%50),price:0}))
 }
}
function rareAttack(e){
 if(!e.secret)return false
 let q=e.volley=(e.volley||0)+1
 e.attack=e.secret===1?'Eclipse spiral':'Falling glass'
 for(let n=0;n<12;n++){
 let spiral=e.secret===1
 projectile(spiral?e:{x:60+n*46,y:q%2?55:310},spiral?n*tau/12+q*.35:q%2?PI/2:-PI/2,155,14,{bad:true,t:4,turn:spiral?.65:0,bounce:spiral?0:1})
 }
 e.cd=1.62;return true
}
function drawRare(e){
 if(e.elite){
 let col=[null,red,blue,gold][e.elite]
 halo(e.x,e.y,17+sin(clock*5),col,1.5,.8);glow(e.x,e.y,25,col+'55')
 }
}
function decorateSecret(e){
 let col=e.secret===1?'#ed83ff':'#70faff'
 for(let j=0;j<8;j++){let a=clock+j*PI/4
 facet(e.x+cos(a)*31,e.y+sin(a)*31,a+PI/2,10,4,col)}
}
function arenaSetup(){
 let t=rooms[0]
 t.exits=[-1,-1,-1,-1];t.type=run.wave%5?'Arena':'Boss'
 t.main=0;t.weather=run.wave%3===0?['Thunder','Blizzard','Blackout'][floor(run.wave/3)%3]:null
 fortify(t,0)
}
function startDraft(){
 if(shots.some(s=>s.resolving)){msg('Dodge the last volley');return}
 arenaCards=rooms[0].draft;held=false;mode='draft'
}
function draftScreen(){
 mid('WAVE '+run.wave+' CLEARED',70,17,gold)
 mid('Choose a boost for the rest of this run',101,12)
 arenaCards.forEach((j,k)=>{
 let x=55+k*181
 box(x,134,167,125,ink,blue)
 stamp(part([0,11,9,1,3][j],85+j),x+55,142,56)
 btn(['+8% power','+6 speed','Heal 3 hearts','+3 magazine','+10% stamina regen'][j],x+6,210,155,36,()=>{
 if(j===0)run.power+=.08
 if(j===1)run.speed+=6
 if(j===2)changeHealth(30)
 if(j===3)run.capacity+=3
 if(j===4)run.recovery+=.1
 run.wave++;stage++;buildFloor();arenaSetup();enter(0)
 })
 })
 mid('Collect any loot you want before choosing.',288,10,muted)
}
function stations(){
 let t=rooms[room]
 if(!t.clear||training||run.arena)return []
 const j=t.host??(t.type==='Crypt'&&t.opened?t.visitor:null)
 if(j==null||t.awakened||t.paid)return []
 // Choose the end of the crossing away from saw tracks and gas vents.
 const risk=y=>t.devices.reduce((v,d)=>v+(d.kind==='saw'&&Math.abs(y-d.y)<55?5:d.kind==='vent'&&hypot(320-d.x,y-d.y)<52?3:0),0)
 const y=t.host!=null?145:risk(125)+(t.exits[2]>=0?1:0)>risk(244)?244:125
 return [{x:320,y,id:residents[j],color:livery[j]}]
}
function closeStation(){return stations().find(o=>dist(hero,o)<33)}
function drawStations(){
 for(let o of stations()){
 let {x,y,color}=o
 let active=dist(hero,o)<48,success=lastTrade===o.id&&clock<tradeUntil
 residentSprite(o.id,x,y+2,rooms[room].host!=null?1.9:1.4,active,success)
 if(o.id==='Fortune dealer'||o.id==='Black market'){
 box(x-23,y-4,47,14,'#502c3c',ink)
 rect(x-22,y-3,45,2,color);rect(x-21,y,43,2,'#9e5b40')
 for(let dx of [-17,0,17])disk(x+dx,y+5,2,color)
 }
 let w=o.id.length*6+9
 box(x-w/2,y+12,w,15,ink,color)
 txt(o.id,x,y+20,10,color,'center')
 }
}
function offer(id){deal=id;dealNote='';ritual=[];mode='deal';held=false}
function buyDeal(j){
 if(mode!=='deal')return
 let t=rooms[room],dealer=deal==='Fortune dealer',altar=deal==='Cursed altar'
 if(dealer){
 if(run.gold<30){dealNote='Need 30 gold';return}
 run.gold-=30
 let r=rand(),index=r<.12?95+pick(5):r<.45?85+pick(10):1+pick(84)
 let p=part(pick(12),index)
 scatter(p,0);checkpoint();spinFortune(p);return
 }else{
 if(maxLife()<=10){dealNote='Keep at least one heart';return}
 if(!altar&&rooms[SECRET_ROOM].bought?.includes(j)){dealNote='Already purchased';return}
 hero.limit=maxLife()-10;changeHealth(0)
 if(altar){t.paid=true;if(j===0)run.power+=.18;else run.recovery+=.3}
 else{(rooms[SECRET_ROOM].bought??=[]).push(j);scatter(specialGear(j),0)}
 }
 lastTrade=deal;tradeUntil=clock+1.6;mode='play';checkpoint()
}
function dealScreen(){
 let col=livery[residents.indexOf(deal)]
 if(deal==='Fortune dealer'){fortuneScreen();return}
 if(deal==='Black market'){marketScreen();return}
 if(deal==='Keeper'||deal==='Smith'){residentTalk();return}
 box(10,80,119,202,ink,col);gild(10,80,119,202,col)
 residentSprite(deal,69,236,2.6,true)
 txt(['Rook','Vesper','','','Cinder','Iris'][residents.indexOf(deal)],69,263,12,col,'center')
 mid(deal,78,22,col)
 if(deal==='Sealed dial'){
 let code=stage%2?[2,0,1]:[1,2,0],names=['Moon','Sun','Star']
 mid('Read the inscription from right to left',121,12)
 mid(code.slice().reverse().map(i=>names[i]).join('   /   '),152,16,blue)
 names.forEach((name,j)=>btn(name,136+j*126,192,115,36,()=>{
 if(code[ritual.length]!==j){ritual=[];dealNote='The seals reset';return}
 ritual.push(j);dealNote=ritual.map(i=>names[i]).join(' / ')
 if(ritual.length===3){
 let t=rooms[room];t.awakened=stage%2+1;t.clear=false;enter(room,3);checkpoint(true)
 }
 }))
 }else{
 let altar=deal==='Cursed altar'
 mid('Each choice costs one MAX heart for this run.',115,12,red)
 mid('Current maximum   '+maxLife()/10+' hearts',139,11)
 let opts=['+18% damage','+30% stamina recovery']
 opts.forEach((s,i)=>btn(s,155,162+i*38,330,30,()=>buyDeal(i)))
 }
 mid(dealNote||'Esc   /   Leave without buying',300,11,muted)
}

// Commit payment and scatter the prize together before showing the reveal.
// Reel decoration never consumes the gameplay RNG.
let fortune=null
function spinFortune(prize){
 const items=Array.from({length:29},(_,i)=>i===24?prize:part((i*5+room+prize.i)%12,1+(i*37+stage*3+prize.j)%99))
 fortune={items,start:clock,last:2}
 held=false;mode='fortune';tone(260,.24,'triangle',.07,540)
}
function reelPosition(t){return 24-22*(1-clamp(t/2.85,0,1))**2.65}
function advanceFortune(){
 if(mode!=='fortune')return
 let elapsed=clock-fortune.start,n=Math.round(reelPosition(elapsed))
 if(n!==fortune.last){tone(480+n*12,.043,'triangle',.065,320);fortune.last=n}
 if(elapsed>=2.85&&!fortune.bell){
 fortune.bell=true
 for(let f of [440,554,660])tone(f,.55,'triangle',.045,f*2)
 }
 if(elapsed>=4.1){
 lastTrade='Fortune dealer';tradeUntil=clock+1.5;mode='play'
 msg('Won '+fortune.items[24].name+'   /   E to equip')
 fortune=null
 }
}
function fortuneScreen(){
 backdrop()
 let rolling=mode==='fortune',t=rolling?clock-fortune.start:0,won=t>=2.85
 let prize=rolling?fortune.items[24]:null,col=won?colors[tier(prize)]:gold
 mid('FORTUNE DEALER',39,22,gold)
 mid('One roll   /   30 G',65,12,white)
 box(18,86,604,218,'#130f20','#845436');gild(18,86,604,218,gold)
 for(let i=0;i<18;i++)for(let y of [92,297])disk(32+i*34,y,2,(i+floor(clock*8))%4? '#80502d':col)
 glow(115,190,93,'#af294960');residentSprite('Fortune dealer',115,256,3.48,true,won)
 txt('ROOK',115,274,14,gold,'center')
 let x=409
 if(rolling){
 let pos=reelPosition(t)
 box(211,116,396,113,ink,col)
 c.save();c.beginPath();c.rect(214,119,390,107);c.clip()
 fortune.items.forEach((p,i)=>{
 let u=Math.round(x+(i-pos)*88)
 if(u<170||u>650)return
 let color=colors[tier(p)]
 box(u-42,121,84,103,panel,color)
 glow(u,164,42,color+'77')
 stamp(p,u-31,127,62);fitText(p.name,u-38,199,76,10)
 txt(tiers[tier(p)],u,214,9,color,'center')
 })
 for(let k=0;k<2;k++){
 let x0=k?605:213,g=c.createLinearGradient(x0,0,x0+(k?-64:64),0)
 g.addColorStop(0,ink);g.addColorStop(1,'transparent');rect(k?541:213,119,64,107,g)
 }
 c.restore()
 for(let i=0;i<10;i++){rect(x-10+i,109+i,21-2*i,1,gold);rect(x-10+i,236-i,21-2*i,1,gold)}
 if(won){
 gild(x-43,120,86,105,col)
 for(let i=0;i<28;i++){let a=i*2.4,r=54+((t-2.85)*78+i*13)%114;flare(x+r*cos(a),172+.44*r*sin(a),2+i%3,col)}
 }
 txt(won?prize.name:'Rolling...',x,254,16,col,'center')
 txt(won?'Press E at the prize to equip it':'Watch the gold pointer',x,277,11,muted,'center')
 }else{
 ;[[0,'55%','Common to Rare',blue],[1,'33%','Epic','#cf95ff'],[2,'12%','Legendary',gold]].forEach(([i,odds,label,col])=>{
 let u=282+127*i
 box(u-57,110,114,105,panel,col);glow(u,148,41,col+'44')
 stamp(part([0,7,8][i],[60,88,98][i]),u-26,116+sin(clock*3+i)*2,52)
 txt(odds,u,182,14,col,'center');txt(label,u,201,10,white,'center')
 })
 btn('ROLL   /   30 G',298,231,222,33,()=>buyDeal(0),run.gold>=30)
 txt(dealNote||'Every roll awards one item',x,280,11,dealNote?red:muted,'center')
 }
 mid('Purse   '+run.gold+' G'+(rolling?'':'      /      Esc to leave'),328,12,gold)
}

function marketScreen(){
 const violet='#c496ff'
 mid('BLACK MARKET',39,22,violet)
 mid('Each trade reduces maximum health by one heart this run.',65,12,white)
 box(18,86,604,218,'#140f25','#735292');gild(18,86,604,218,violet)
 glow(113,187,95,'#822cd962')
 for(let j=0;j<3;j++)halo(113,181,69+j*8,'#493068',1,.95,clock*.3+j*2,clock*.3+j*2+4)
 residentSprite('Black market',113,254,3.5,true)
 txt('VESPER',113,275,14,violet,'center')
 txt('Maximum health    '+maxLife()/10+' hearts',410,105,12,red,'center')
 for(let j=0;j<3;j++){
 let p=specialGear(j),y=122+j*56,sold=rooms[SECRET_ROOM].bought?.includes(j),hot=mouse.x>=225&&mouse.x<597&&mouse.y>=y&&mouse.y<y+50
 let col=sold?muted:hot?gold:violet
 box(225,y,372,50,hot?'#332541':panel,col)
 glow(255,y+25,23,col+'77');stamp(p,234,y+4,42)
 txt(p.name,285,y+15,13,col)
 txt(['Double ultimate damage','35% less damage taken','Halve roll cooldown'][j],285,y+35,11,white)
 if(sold)txt('SOLD',582,y+25,10,muted,'right')
 else{txt('−1',556,y+25,11,red,'right');lifeIcon(561,y+18,2,2)}
 if(hot)buttons.push(()=>buyDeal(j))
 }
 mid(dealNote||'Esc to leave',329,12,dealNote?red:muted)
}

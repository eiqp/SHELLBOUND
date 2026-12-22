// Ranges share a single probability table with the codex and case reel.
const tiers=['Starter','Common','Uncommon','Rare','Epic','Legendary','???']
const colors=[muted,'#efe8d9','#85ed98','#61caff','#d796ff',gold,'#ff669e']
const first=[0,1,45,70,85,95,100]
const rates=[[0,52,28,13,6,1,0],[0,15,30,32,18,4.9,.1]]
function tier(p){return p.i===12||p.trophy!=null||p.special?6:first.findLastIndex(j=>p.j>=j)}
function odds(p,crypt=false){
 if(p.trophy!=null||p.special)return "0%"
 let k=tier(p)
 return Number((rates[+crypt][k]/(k===6?10:12*(first[k+1]-first[k]))).toFixed(5))+'%'
}
function rollItem(crypt=false){
 let roll=rand()*100
 for(let k=1;k<=5;k++){
 roll-=rates[+crypt][k]
 if(roll<0)return part(pick(12),first[k]+pick(first[k+1]-first[k]))
 }
 return crypt?part(12,pick(10)):part(0,99)
}
function progressAt(i=room){return stage+(rooms[i]?.main||0)/50}
function basePower(i=room){return 1+.115*progressAt(i)}
function powerAt(i=room){return basePower(i)*(1+(run?.power||0))*(setCount()===4?1.25:1)}
function bossHealth(){return Math.round(4000*basePower()*(1+.004*stage)*(1+min(.4,stage*.008)))}
function bossMeter(e,f,col){
 const frac=clamp(e.hp/e.max,0,1)
 box(162,45,316,34,ink,e.rage?red:col)
 fitText((e.secret?e.secret===1?"Hollow Oracle":"Glass Regent":bosses[f])+(e.attack?'   /   '+e.attack.toUpperCase():''),169,53,193,10,white)
 txt(Math.ceil(max(0,e.hp))+' / '+e.max+' HP',470,53,10,gold,'right')
 for(let j=0;j<2;j++){
 let y=60+j*9,color=j?red:blue,amount=j?(e.rage?frac:1):(e.rage?0:frac)
 txt(j?'RAGE':'HP',169,y+3,8,color)
 rect(199,y,271,6,'#362035');rect(199,y,271*amount,6,color);rect(199,y,271*amount,1,white)
 }
}
function ragePhase(e){
 e.firstBar=e.max;e.rage=true;e.hp=e.max=Math.ceil(e.max*.65);e.lock=.85;e.cd=.9
 e.fracture=e.frozen=e.scorch=e.venom=e.slow=e.burn=e.poison=0;e.attack='RAGE'
 burst(e,red,36,145);tone(95,.65,'sawtooth',.06,370);msg('RAGE   /   Watch the extra volley')
}
let knightName='Knight',caseStart=0,reel=[]
function ultimate(p){
 return {form:(p.cut+p.family*3)%12,element:p.family}
}
function ultName(p){
 if(p.i===12)return blades[p.j].ult
 if(p.empty)return 'No core equipped'
 let a=ultimate(p);return elements[a.element]+' '+paths[a.form]
}
function ultDamage(p,scale=powerAt()){
 if(p.i===12)return blades[p.j].power*scale
 let {form}=ultimate(p)
 return [145,71,144,160,94,96,82,92,40,96,48,60][form]*scale*(p.special?2:1)
}
function bladeIcon(p){
 let color='#'+pigments[p.j],{path:P,line:L,circle:C,metal:G,gem:J,raster}=workshop(color,white)
 let spine=['Q24 0 55 12','L18 15 18 7 25 10 31 3 36 8 57 10','L24 5 52 6 45 13 60 19','Q17 2 35 8 T60 8','C19 7 25 16 29 5 Q31 14 55 12','L17 11 25 12 24 4 38 10 44 5 56 14','Q30 -3 50 10 L57 21','L26 11 35 3 58 13 35 11 45 16','C19 2 57 -1 57 29 L48 16','L22 8 31 10 39 2 41 9 59 11'][p.j]
 P('M9 39 '+spine+' Q31 13 27 36 L20 44Z',G(color,5,38))
 L('M14 36 Q19 12 42 13',white,2);L('M19 35 Q20 22 30 17',color,2)
 P('M6 40L11 29 29 33 36 29 34 38 51 44 44 55 26 43 20 48Z',G('#78839f',29,24))
 for(let i=0;i<4;i++)L('M'+(27+i*4)+' '+(42+i*2)+'l4 -6',color,2)
 C(50,49,10,G(color,39,20));C(50,49,5,ink);J(19,37,5,color)
 let img=raster();icons.set(p.id,img);return img
}
function scatter(p,index){
 for(let k=0;k<96;k++){
 let a=index*tau/8+k*2.4,r=52+floor(k/12)*16
 let x=hero.x+cos(a)*r,y=hero.y+sin(a)*r,pos={x,y}
 if(blockedBody(x,y)||loot.some(o=>dist(o,pos)<34)||props.some(o=>o.hp>0&&dist(o,pos)<30))continue
 loot.push({x,y,p,price:0});burst(pos,gold,4);return
 }
 loot.push({x:hero.x,y:hero.y,p,price:0})
}
function wield(p){
 if(run.blade)scatter(run.blade,0)
 gear.slice(0,8).forEach((item,i)=>{
 if(!item.empty)scatter(item,i)
 gear[i]={...part(i,0),empty:true}
 })
 bag=bag.filter(o=>o.i>=8&&o.i<12)
 run.blade=p;hero.burst=hero.charge=hero.reload=0
 if(!save.seen.includes(p.id))save.seen.push(p.id)
 selectSlot(7);msg(p.name+'   /   '+ultName(p));checkpoint()
}
function cryptDoor(main,id){
 let side=pick(4),vertical=side<2,offset=(pick(2)?1:-1)*(62+pick(vertical?42:182))
 rooms[main].portal={side,x:doors[side].x+(vertical?0:offset),y:doors[side].y+(vertical?offset:0)}
 rooms[main].exits[4]=id;rooms[id].exits[side^1]=main;rooms[id].main=main
}
function doorPoint(i){return i===4?rooms[room].portal:doors[i]}
function doorSide(i){return i===4?rooms[room].portal.side:i}
const casePos={x:428,y:183}
function caseReady(){let t=rooms[room];return t.type==='Crypt'&&t.clear&&!t.opened&&!training}
function drawCase(){
 let {x,y}=casePos
 glow(x,y,38,'#bb65ff88')
 box(x-17,y-10,34,23,'#543365',gold)
 for(let i of [-12,10])rect(x+i,y-9,3,21,gold)
 rect(x-16,y-2,32,3,ink);box(x-5,y-5,10,10,'#ff67af',white)
 txt(dist(hero,casePos)<43?'[E] OPEN CASE':'CRYPT CASE',x,y-21,10,white,'center')
}
function openCase(){
 if(!caseReady())return
 let t=rooms[room];t.prize??=rollItem(true)
 reel=Array.from({length:28},(_,j)=>j===23?t.prize:part((j*7+stage)%12,1+(j*31+room)%99))
 caseStart=clock;held=false;mode='case';tone(400,.4)
}
function caseScreen(){
 backdrop()
 let t=clamp((clock-caseStart)/2.5,0,1),position=23-21*(1-t)**3,p=reel[23]
 mid('C R Y P T   /   R E L I Q U A R Y',67,16,gold)
 box(32,105,576,123,ink,'#755875')
 c.save();c.beginPath();c.rect(34,107,572,119);c.clip()
 reel.forEach((item,j)=>{
 let x=320+(j-position)*100,color=colors[tier(item)]
 if(x< -20||x>660)return
 box(x-48,111,96,111,panel,color);glow(x,155,48,color+'44');stamp(item,x-34,116,68)
 fitText(item.name,x-43,195,86,10);txt(tiers[tier(item)],x,211,9,color,'center')
 })
 c.restore()
 for(let i=0;i<9;i++){rect(312+i,99+i,17-2*i,1,gold);rect(312+i,233-i,17-2*i,1,gold)}
 mid(t===1?p.name:'Unsealing…',266,19,t===1?colors[tier(p)]:white)
 mid(t===1?'Collect your reward with E':'???   /   1 in 1,000',295,11,muted)
}
function finishCase(){
 if(mode!=="case"||!caseReady())return
 let t=rooms[room];t.opened=true;loot.push({...casePos,p:t.prize,price:0})
 mode='play'
 let guest=stations()[0]
 if(guest){burst(guest,guest.color,26);msg(guest.id+' arrived   /   Press E nearby')}
 burst(casePos,colors[tier(t.prize)],28);tone(680,.3);checkpoint()
}
function loadout(){
 let selected=slot
 gear.forEach((p,i)=>{
 if(i===7&&run.blade)p=run.blade
 let x=20+(i%4)*103,y=58+floor(i/4)*94
 let hot=mouse.x>=x&&mouse.x<x+99&&mouse.y>=y&&mouse.y<y+90
 if(hot){selected=i;buttons.push(()=>selectSlot(i))}
 let col=p.empty?'#554762':colors[tier(p)]
 box(x,y,99,90,hot?'#3a304b':'#191728',hot?white:i===slot?gold:'#51445d')
 txt(p.i===12?'KARAMBIT':slots[i].toUpperCase(),x+50,y+11,10,hot?white:muted,'center')
 if(!p.empty){
 glow(x+50,y+39,33,col+'30');stamp(p,x+26,y+16,48)
 fitText(p.name,x+6,y+69,87,10,white)
 txt(tiers[tier(p)],x+50,y+81,9,col,'center')
 }else txt('EMPTY',x+50,y+46,11,muted,'center')
 })
 let p=gear[selected],weapon=run.blade||gear[7],z=stats()
 if(selected===7&&run.blade)p=run.blade
 box(440,58,181,278,'#151426','#694d69')
 fitText((run.name||'Knight')+'   /   F'+(stage+1)+' R'+(rooms[room].main+1),450,73,160,13,gold)
 rect(450,86,161,1,'#57465e')
 if(!p.empty){
 stamp(p,504,89,52)
 fitText(label(p),450,150,161,14,colors[tier(p)])
 fitText(p.i===12?blades[p.j].flight:property(p)+(p.special||p.trophy!=null?'':'  /  '+(p.j?styles[p.family]+' '+schoolEffects[p.family]:'Starter')),450,166,160,10,blue)
 fitText(p.i===12?blades[p.j].passive:signature(p).text,450,180,160,10)
 fitText(p.trophy!=null?'Guardian reward   /   F'+(p.trophy+1):p.special?'Black market   /   1 max heart':'Drop '+odds(p)+'   Case '+odds(p,true),450,195,160,10,muted)
 }else txt('Empty socket',450,142,12,muted)
 rect(450,207,161,1,'#57465e')
 fitText('ULT   /   '+(weapon.empty?'EMPTY':weapon.name),450,223,161,11,gold)
 fitText(ultName(weapon),450,239,161,13,white)
 fitText('Right click   /   5 stamina',450,254,161,10,muted)
 fitText(run.blade?Math.round(blades[run.blade.j].damage*powerAt())+' per hit  /  '+Math.round(ultDamage(run.blade))+' ult':Math.round(z.dmg)+' × '+z.pellets+' DMG    '+(1/z.delay).toFixed(2)+'/s',450,276,161,12)
 fitText(Math.round(z.speed)+' speed',450,291,161,11,blue)
 if(training)btn('EQUIP PARTS',450,302,161,25,()=>{selectSlot(selected);mode='catalog'})
 else {
 let armor=gear.slice(8).filter(o=>o.j)
 let family=armor.sort((a,b)=>armor.filter(o=>o.family===b.family).length-armor.filter(o=>o.family===a.family).length)[0]?.family
 fitText((family==null?'No set':styles[family]+' '+setCount()+'/4')+'   /   '+(run.pet>=0?pets[run.pet][0]:'Solo'),450,317,161,10,muted)
 }
}
function bladeComparison(o){
 let p=o.p,taking=p.i===12,x=hero.x<320?374:12,y=109
 box(x,y,254,130,ink,colors[tier(p)])
 stamp(p,x+8,y+5,48)
 fitText('+ '+p.name+'   /   '+tiers[tier(p)],x+60,y+19,184,13,'#76efa5')
 fitText(taking?ultName(p):property(p),x+60,y+36,182,11,white)
 fitText(taking?blades[p.j].flight+'   /   '+Math.round(blades[p.j].damage*powerAt())+' per hit':signature(p).text,x+12,y+62,230,11,blue)
 fitText(run.blade?'Drop '+run.blade.name+'   /   '+ultName(run.blade):'Drop all gun parts including the core',x+12,y+81,230,11,red)
 fitText(taking?blades[p.j].passive:'Rebuild gun from empty sockets',x+12,y+96,230,10,muted)
 txt('[E] Equip'+(o.price?'   /   '+o.price+' G':''),x+12,y+115,11,gold)
}

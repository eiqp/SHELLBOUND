declare const Phaser:any
type Point={x:number,y:number}
const W=640,H=360,ink='#0d0d1b',white='#fff1cb',gold='#ffbf55',red='#ff6952',blue='#72ebe6',muted='#b4afca',panel='#201e33'
const {sin,cos,PI,atan2,hypot,floor,min,max,random}=Math, tau=PI*2
const clamp=(x,a,b)=>max(a,min(b,x)),dist=(a:Point,b:Point)=>hypot(a.x-b.x,a.y-b.y),angle=(a,b)=>atan2(b.y-a.y,b.x-a.x)
let c:CanvasRenderingContext2D,tex,canvas,clock=0,mode='title',buttons=[],mouse={x:-5,y:-5},keys={},held=false,audio,volume=true,shakeOn=true
let seed='',rng=1,stage=0,room=0,rooms=[],hero,foes=[],shots=[],fx=[],loot=[],props=[],hazards=[],bag=[],gear=[],run,training=false,endless=false,slot=0,shake=0,notice='',ttl=0,db,ready=false,origin='title'
let save={seen:Array.from({length:12},(_,i)=>i+':0'),history:[],wins:0,checkpoint:null,unlocks:0}
function persist(){
 save.revision=(save.revision||0)+1
 try{localStorage.setItem('shell-v1',JSON.stringify(save))}catch{}
 if(db)db.transaction('game','readwrite').objectStore('game').put(save,'save')
}
function load(){
 try{save=JSON.parse(localStorage.getItem('shell-v1'))||save}catch{}
 try{let req=indexedDB.open('shellbound',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('game')
 req.onerror=()=>ready=true
 req.onsuccess=()=>{db=req.result;let q=db.transaction('game').objectStore('game').get('save')
 q.onsuccess=()=>{if(q.result&&(q.result.revision||0)>=(save.revision||0))save=q.result;ready=true};q.onerror=()=>ready=true}
 }catch{ready=true}
}
function rand(){rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296}
function pick(n){return floor(rand()*n)}
function tone(f,d=.09,type='square',gain=.035,end=f/2){
 if(!audio||!volume)return
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 o.type=type;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,t+d)
 g.gain.value=gain;g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g).connect(audio.destination);o.start();o.stop(t+d)
}
function msg(s){notice=s;ttl=2}
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function box(x,y,w,h,bg=panel,line='#55465e'){rect(x,y,w,h,line);rect(x+1,y+1,w-2,h-2,bg)}
function txt(s,x,y,size=10,color=white,align='left',weight=500){
 c.font=weight+' '+size+'px Pixel,monospace';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(String(s),Math.round(x),Math.round(y))}
function mid(s,y,size=12,col=white){txt(s,320,y,size,col,'center',700)}
function btn(s,x,y,w,h,fn,on=false){
 let hot=mouse.x>=x&&mouse.x<x+w&&mouse.y>=y&&mouse.y<y+h
 let surface=c.createLinearGradient(0,y,0,y+h);surface.addColorStop(0,hot?'#fff9d8':on?'#ffda86':'#352d48');surface.addColorStop(1,hot?'#ffdc98':on?'#f19b42':'#19172b')
 box(x,y,w,h,surface,hot||on?gold:'#65506a')
 txt(s,x+w/2,y+h/2,11,hot||on?ink:white,'center',700)
 gild(x,y,w,h,hot||on?'#fff2b5':'#9d7f78');if(hot)buttons.push(fn)
}
function glow(x,y,r,color){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');rect(x-r,y-r,2*r,2*r,g)}
function disk(x,y,r,color){for(let i=-r;i<=r;i++){let a=floor(Math.sqrt(r*r-i*i));rect(x-a,y+i,2*a+1,1,color)}}
// @realms
// @combat
// @survival
// @bestiary
// @mobs
// @engrave
// @visual
// @player
// @creatures
const hues=['#ff985e','#c4cef9','#93ee61','#57dafa','#ff5238','#e9b543','#ffeac1','#cf87ff']
const slots=['Barrel','Magazine','Ammunition','Receiver','Muzzle','Stock','Underbarrel','Core','Helmet','Chestplate','Leggings','Boots']
const baseNames=[
'Pistol Minigun Sniper Shotgun Railgun Flamethrower Carbine Cannon Scattergun Needle Blaster Musket Cyclone Repeater Howitzer',
'Standard Drum Extended Automatic Regenerative Twin Compact Belt Clip Reservoir Speedloader Cassette Bottomless Bandolier Reactor',
'Lead Explosive Freezing Homing Piercing Electric Ember Venom Shrapnel Siphon Heavy Tracer Phase Silver Meteor',
'Standard Automatic Burst Charged Rapid Precision Heavy Clockwork Pulse Duplex Rampage Feather Rotary Hammer Overclock',
'Open Splitter Accelerator Ricochet Suppressor Focus Fan Fork Prism Longshot Diffuser Tornado Crossfire Choke Fractal',
'Oak Lightweight Stabilized Reinforced Sprint Anchor Birch Carbon Braced Guard Runner Iron Maple Agile Titan',
'Grip Grenade Laser Cannon Rocket Nova Mine Volley Lance Mortar Pulse Shards Orb Wave Eclipse',
'Plain Void Celestial Infernal Gravitational Frost Storm Blood Solar Lunar Flux Echo Chaos Halo Singularity'
].map(s=>s.split(' '))
// @arsenal
function label(p){return (p.curse?'CURSED ':'')+p.name}
function basicStats(g=gear){
 const [b,m,a,r,u,s,v,k]=g.map(p=>p.q),curse=g.filter(p=>p.curse).length
 let delay=[.24,.065,.66,.65,.89,.048,.14,.83,.48,.1,.28,.8,.16,.11,1][b]*[1,.68,.95,1.35,.55,1.2,1.3,.8,.94,1.15,.62,.72,.46,1.48,.4][r]
 let dmg=[18,7,69,11,98,4,11,79,10,9,24,78,10,10,114][b]*(1+.035*a+.025*k+.04*s)*(r===3?2.5:r===6?1.65:1)*(1+curse*.35)
 return {b,m,a,r,u,s,v,k,curse,delay,dmg,cap:[12,48,24,18,16,32,9,60,14,36,15,28,99,40,80][m],reload:m===3?.22:m===10?.3:.88+.025*m,
 speed:115+[0,32,0,-6,42,-9,12,22,3,0,48,-8,10,35,-12][s],pellets:(b===3?6:b===8?4:1)+([1,6,7,8,10,12,14].includes(u)?1+u%3:0)+(r===9?1:0),
 armor:[3,5,9,11,14].includes(s)?.7:1,velocity:(b===5?155:b===4?780:350)*(u===2?1.65:1+.02*u),spread:[2,8].includes(s)||u===5||u===13?.48:1}
}
const traits=[
['Balanced','Rapid fire','High velocity','Six pellets','Pierces armor','Short flame','Quick','Heavy impact','Four pellets','Quick','Heavy','High impact','Rapid','Quick','Siege'],
['Standard','Large','Expanded','Fast reload','Regenerates','Large','Small','Huge','Light','Large','Fast reload','Large','Huge','Large','Huge'],
['Standard','Blast','Slow','Guided','Pierce','Chain lightning','Burn','Poison','Fragments','Life steal','Knockback','Fast','Pierce','Critical','Blast'],
['Standard','Fast','Triple burst','Charge then fire','Fast','Steady','Heavy','Quick','Pulse','Double shot','Rapid','Quick','Rapid','Slow','Rapid'],
['Standard','Extra shots','High velocity','Bounce','Quiet','Focused','Extra shots','Extra shots','Extra shots','Long range','Extra shots','Spiral','Extra shots','Focused','Extra shots'],
['Balanced','Fast','Focus','Armor','Fast','Armor','Light','Fast','Focus','Armor','Fast','Armor','Light','Fast','Armor'],
['Grenade','Grenade','Beam','Cannon','Rocket','Radial','Timed mine','Spread','Beam','Mortar','Radial','Spread','Guided','Radial','Radial'],
['Neutral','Pierce','Healing','Burn','Pull','Slow','Lightning','Leech','Blast','Guided','Bounce','Twin','Random arc','Healing','Pull']]
function start(practice=false){
 training=practice;selectSlot(0);stage=room=0;hero={...resources(),x:84,y:183,hp:100,ammo:12,cd:0,alt:0,roll:0,dash:0,inv:0,reload:0,regen:0,burst:0,charge:0,kick:0}
 gear=slots.map((_,i)=>part(i,0));bag=gear.slice()
 if(practice)bag=slots.flatMap((_,i)=>names[i].map((_,j)=>part(i,j)))
 run={gold:0,kills:0,damage:0,time:0,seed:seed||Math.random().toString(36).slice(2,9).toUpperCase(),endless}
 rng=Array.from(run.seed as string).reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619),2166136261)>>>0
 buildFloor();enter(0)
}
function drop(x,y,price=0){
 let p=part(pick(12),1+pick(min(99,69+3*save.unlocks)))
 return {x,y,p,price}
}
function checkpoint(entry=false){
 if(training||hero.hp<=0||(!rooms[room].clear&&!entry))return
 save.checkpoint=structuredClone({rooms,stage,room,hero,gear,bag,run,rng});persist()
}
function resume(){
 slot=0;let s=structuredClone(save.checkpoint);({rooms,stage,room,hero,gear,bag,run,rng}=s);training=false;endless=run.endless;restoreSave();restoreGear();selectSlot(0);enter(room)
}
function enter(i,side=0){
 room=i;mode='play';held=false;let t=rooms[i];if(!training&&!t.seen&&!t.clear)drainHunger(i===0?0:.2);t.seen=true
 Object.assign(hero,{x:[79,561,320,320][side],y:[183,183,75,290][side],inv:.85,burst:0,charge:0,dash:0})
 props=t.props;hazards=t.hazards;loot=t.loot;
 for(let o of props)if(o.hp>0&&dist(hero,o)<21)o.x+=o.x<320?-36:36;
 postBattle=false;shots=[];foes=[];fx=[];shake=ttl=0
 if(!training&&!t.clear)rng=(Array.from(run.seed as string).reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619),2166136261)+stage*19937+i*997)>>>0
 if(training||!t.clear){
 let boss=i===BOSS_ROOM,count=training?3:boss?1:3+min(10,floor(stage*.55)+floor(t.main/14))+pick(3)+(t.type==='Crypt'?2:0)
 for(let j=0;j<count;j++){
 let species=(j+i+stage)%3,kind=training?0:boss?atlas[stage%50].motion:(stage*5+species*3)%8,hp=training?99999:boss?2000+stage*300:vitality(kind,i)
 let x=training?404:boss?444:368+pick(189),y=training?105+j*80:boss?180:72+pick(222)
 if(!training&&!boss)for(let trial=0;trial<30&&(dist(hero,{x,y})<138||foes.some(e=>dist(e,{x,y})<26)||props.some(o=>dist(o,{x,y})<25));trial++){x=75+pick(490);y=75+pick(215)}
 foes.push({x,y,kind,species,type:morph(stage%50,species),hp,max:hp,boss,cd:1+rand(),flash:0,slow:0,burn:0,r:boss?18:9,phase:rand()*6})
 }}
 fields=[];counts={};procTimers={};hero.pulse=0
 if(!t.clear||training)invoke('enter',hero)
 if(t.clear||i===0)checkpoint(true)
}
function finish(win){
 if(!training){
 save.history.unshift({...run,floor:stage+1,win,build:gear.map(label).join(' / ')})
 save.history=save.history.slice(0,30);save.checkpoint=null;if(win)save.wins++;persist()
 }
 mode=win?'victory':'fallen';held=false
}
function burst(p,color,n=7,power=78){
 for(let i=0;i<n;i++){let a=random()*tau,v=random()*power;fx.push({x:p.x,y:p.y,vx:cos(a)*v,vy:sin(a)*v,t:.12+random()*.24,color})}
}
function hurt(n){
 if(hero.inv>0||training)return
 healthDamage(n);hero.inv=.78;invoke("hurt",hero);shake=5;burst(hero,red);tone(100,.28,'sawtooth')
}
function hit(e,d){
 if(e.hp<=0)return
 e.flash=.075;e.hp-=d;run.damage+=d;burst(e,white,3)
 if(training){e.hp=e.max;return}
 if(e.hp<=0){run.kills++;spill(e);spoils(e);invoke("kill",e);burst(e,atlas[stage%50].col,22);tone(170,.14)}
}
function blast(p,d,r,bad=false){
 burst(p,gold,22,180);shake=3;tone(75,.3,'sawtooth',.05)
 if(bad&&dist(p,hero)<r)hurt(12)
 for(let e of foes)if(dist(p,e)<r)hit(e,d)
}
function projectile(p,a,v,d,opts={}){
 shots.push({path:[],x:p.x,y:p.y,vx:v*cos(a),vy:v*sin(a),d,t:2,bad:false,used:new Set(),...opts})
}
function reload(){
 let z=stats();if(!hero.reload&&hero.ammo<z.cap){hero.reload=z.reload;hero.burst=0;tone(310,.08)}
}
function shoot(alt=false,chain=false){
 let z=stats(),a=angle(hero,mouse),p={x:hero.x+cos(a)*12,y:hero.y+sin(a)*12}
 if(alt){
 if(hero.alt>0)return
 if(!consumeStamina(5)){msg("Ultimate needs 5 stamina");return}
 invoke("alt",hero);hero.alt=4.5-z.v*.075
 let radial=[5,10,13,14].includes(z.v),n=radial?16:[7,11].includes(z.v)?7:1,beam=[2,8].includes(z.v)
 for(let i=0;i<n;i++)projectile(p,a+(radial?i*tau/n:(i-(n-1)/2)*.14),beam?880:z.v===6?42:270,(32+z.v*3)*z.altDmg,{ammo:part(2,10+z.v),blast:n===1&&!beam,pierce:beam,home:z.v===12,mine:z.v===6,t:z.v===6?1:2,color:blue})
 tone(125,.3,'sawtooth');return
 }
 if(hero.reload||hero.cd>0)return
 if(!hero.ammo){reload();return}
 if(z.r===3&&hero.charge<.42)return
 hero.charge=0;hero.ammo--;invoke("fire",hero);hero.cd=z.delay;hero.kick=.09
 if(z.r===2){hero.burst=chain?hero.burst-1:2;if(hero.burst)hero.cd=.075}
 let n=z.pellets
 for(let i=0;i<n;i++){
 let dir=a+((i-(n-1)/2)*.118+(random()-.5)*.05)*z.spread+(z.u===11?sin(clock*20)*.23:z.k===12?(random()-.5)*.45:0)
 projectile(p,dir,z.velocity*(z.a===11||z.b===2?1.4:1),z.dmg*(random()<z.crit+(z.a===13?.24:0)?2:1),{ammo:gear[2],siphon:z.leech,
 t:z.b===5?.52:z.u===9?4:2,blast:[1,14].includes(z.a)||z.k===8||z.b===7,slow:z.a===2||z.k===5,
 home:z.a===3||z.k===9,pierce:[4,12].includes(z.a)||z.b===4||z.k===1,arc:z.a===5||z.k===6,
 burn:[6,7].includes(z.a)||z.k===3||z.b===5,pull:[4,14].includes(z.k),bounce:z.u===3||z.k===10?3:0,
 heal:z.a===9||[2,7,13].includes(z.k),frag:z.a===8,push:z.a===10,color:hues[(z.k+z.a)%8]})
 }
 burst(p,gold,4);fx.push({x:hero.x,y:hero.y,vx:-cos(a)*38,vy:-68,t:.6,color:gold,shell:true})
 shake=max(shake,z.b===4?4:1.3);tone(160+z.b*9,.11,'sawtooth',z.u===4?.008:.035,42)
}
function bullets(dt){
 for(let s of shots.slice()){
 s.t-=dt;trajectory(s,max(dt,.0001))
 if(s.turn){let a=atan2(s.vy,s.vx)+s.turn*dt,v=hypot(s.vx,s.vy);s.vx=v*cos(a);s.vy=v*sin(a)}
 if(s.home&&foes.length){let e=foes.reduce((a,b)=>dist(s,a)<dist(s,b)?a:b),a=angle(s,e),v=hypot(s.vx,s.vy)
 s.vx+=(cos(a)*v-s.vx)*dt*6;s.vy+=(sin(a)*v-s.vy)*dt*6}
 let steps=max(1,Math.ceil(hypot(s.vx,s.vy)*dt/6))
 for(let j=0;j<steps&&s.t>0;j++){
 let tail=s.path.at(-1)
 if(!tail||dist(s,tail)>3){s.path.push({x:s.x,y:s.y});if(s.path.length>24)s.path.shift()}
 s.x+=s.vx*dt/steps;s.y+=s.vy*dt/steps
 let bx=s.x<37||s.x>603,by=s.y<49||s.y>317
 if(links(room)[3]===SECRET_ROOM&&s.y>316&&Math.abs(s.x-320)<27&&!s.bad&&rooms[SECRET_ROOM].hidden){rooms[SECRET_ROOM].hidden=false;msg('Secret passage uncovered');tone(800)}
 if(bx||by){if(s.bounce>0){s.bounce--;if(bx)s.vx*=-1;if(by)s.vy*=-1}else s.t=0;continue}
 let prop=props.find(o=>o.hp>0&&dist(s,o)<11)
 if(prop){prop.hp-=s.d;s.t=0;burst(prop,gold);if(prop.hp<=0){breakCrate(prop);if(prop.barrel)blast(prop,64,60,true)};continue}
 if(s.bad){if(dist(s,hero)<10){hurt(s.d);s.t=0}continue}
 for(let e of foes){
 if(s.pull&&dist(s,e)<95&&!training){e.x+=(s.x-e.x)*dt/steps*2;e.y+=(s.y-e.y)*dt/steps*2}
 if(dist(s,e)>e.r+3||s.used.has(e)||e.hp<=0)continue
 s.used.add(e);hit(e,s.d);enchant(s,e)
 if(s.heal||s.siphon)siphon((s.heal?.85:0)+(s.siphon||0)*.06)
 if(s.slow)e.slow=2;if(s.burn)e.burn=2
 if(s.push&&!training){e.x+=s.vx*.045;e.y+=s.vy*.045}
 if(s.arc)for(let other of foes)if(other!==e&&dist(e,other)<110){hit(other,s.d*.55);for(let l=0;l<12;l++)fx.push({x:e.x+(other.x-e.x)*l/12,y:e.y+(other.y-e.y)*l/12,t:.1,color:blue,vx:0,vy:0})}
 if(s.frag)for(let h=0;h<5;h++)projectile(e,h*tau/5,220,6,{ammo:s.ammo,t:.42,resolving:s.resolving,used:new Set([e])})
 if(!s.pierce){s.t=0;break}
 }
 }
 if(s.t<=0&&s.blast)blast(s,s.d*.8,54)
 }
 shots=shots.filter(s=>s.t>0)
}
function enemies(dt){
 for(let e of foes){
 e.flash-=dt;e.cd-=dt;e.slow-=dt;e.burn-=dt
 if(training||e.hp<=0)continue
 if(e.poison>0){e.poison-=dt;e.hp-=dt*6;run.damage+=dt*6;if(e.hp<=0){e.hp=.01;hit(e,.01);continue}}
 if(e.burn>0){e.hp-=dt*10;run.damage+=dt*10;if(e.hp<=0){e.hp=.01;hit(e,.01);continue}}
 let a=angle(e,hero),d=dist(e,hero),k=e.kind,b=e.boss
 let v=(b?27:k%3===0?59:35)+min(danger(),30)*1.7+rooms[room].main*.14
 if(e.slow>0)v*=.35
 if(!b){if(e.species===0)v*=1.24;if(e.species===1)a+=sin(clock*3+e.phase)*.9;if(e.species===2&&d<100)v*=.5}
 if(k%3!==0&&d<135)a+=1.75
 if(k===3||k===6)a+=sin(clock*4+e.phase)*.62
 if(k===0&&e.cd<.32)v*=2
 if(!b)[a,v]=stalk(e,a,v,d)
 if(b&&k===1&&e.cd<.28){a=angle(e,hero);v*=5}
 if(b&&k===4){hero.x=clamp(hero.x+cos(a+PI)*dt*18,46,594);hero.y=clamp(hero.y+sin(a+PI)*dt*18,58,307)}
 e.x=clamp(e.x+v*dt*cos(a),50,590);e.y=clamp(e.y+v*dt*sin(a),62,304)
 if(d<e.r+7)hurt(b?19:11)
 if(e.cd<=0){
 if(b){barrage(e);e.cd/=1+min(.35,stage*.008)}
 else{
 e.cd=(2.25+random()*.48)/(1+min(.55,danger()*.017)+rooms[room].main*.003)
 let count=e.species+1
 for(let i=0;i<count;i++)projectile(e,angle(e,hero)+(i-(count-1)/2)*.23,96+7*k+min(80,stage*3)+rooms[room].main*.36,9,{ammo:part(2,(stage*2+e.species)%100),bad:true,t:4,turn:(stage%5-2)*.09*(i?1:-1)})
 }
 tone(235,.09,'triangle',.025)
 }
 }
 foes=foes.filter(e=>e.hp>0)
}
const doors=[{x:38,y:183},{x:602,y:183},{x:320,y:50},{x:320,y:316}]
function nearDoor(){return links(room).findIndex((l,i)=>l!==-1&&!(l===SECRET_ROOM&&rooms[SECRET_ROOM].hidden)&&dist(doors[i],hero)<31)}
function nearby(){return loot.filter(p=>dist(hero,p)<27).sort((a,b)=>dist(hero,a)-dist(hero,b))[0]}
function interact(){
 let o=nearby()
 if(o){
 if(gear[o.p.i].id===o.p.id){msg('Already equipped');return}
 if(run.gold<o.price){msg('Need '+(o.price-run.gold)+' more gold');return}
 let previous=gear[o.p.i]
 run.gold-=o.price
 loot.splice(loot.indexOf(o),1,{x:o.x,y:o.y,p:previous,price:0})
 bag=bag.filter(p=>p.id!==previous.id)
 if(!bag.some(p=>p.id===o.p.id))bag.push(o.p)
 if(!save.seen.includes(o.p.id))save.seen.push(o.p.id)
 selectSlot(o.p.i);equip(o.p);msg(label(o.p)+' equipped');tone(540,.18,'triangle',.1,1080);checkpoint();return
 }
}
function equip(p){gear[p.i]=p;hero.ammo=min(hero.ammo,stats().cap);hero.burst=hero.charge=0}
function tick(dt){
 run.time+=dt;survival(dt);let h=hero,z=stats()
 for(let k of ['cd','alt','roll','dash','inv','kick','reload']){let was=h[k];h[k]=max(0,was-dt);if(k==='reload'&&was&&!h.reload){h.ammo=z.cap;invoke("reload",h);tone(430)}}
 if(z.m===4&&(h.regen+=dt)>.34){h.ammo=min(z.cap,h.ammo+1);h.regen=0}
 let dx=+!!keys.KeyD-+!!keys.KeyA,dy=+!!keys.KeyS-+!!keys.KeyW,l=hypot(dx,dy)||1
 if(keys.Space&&!h.roll&&consumeStamina(3)){h.roll=z.roll;invoke("roll",h);h.dash=.18;h.inv=.31;h.dx=dx||dy?dx/l:cos(angle(h,mouse));h.dy=dx||dy?dy/l:sin(angle(h,mouse));tone(100,.2,'triangle',.08,400)}
 let x=h.x+(h.dash?390*h.dx:dx/l*z.speed)*dt,y=h.y+(h.dash?390*h.dy:dy/l*z.speed)*dt
 let oldX=h.x,oldY=h.y
 if(!props.some(o=>o.hp>0&&dist(o,{x,y:h.y})<17))h.x=clamp(x,46,594)
 if(!props.some(o=>o.hp>0&&dist(o,{x:h.x,y})<17))h.y=clamp(y,58,307)
 let moved=hypot(h.x-oldX,h.y-oldY);h.walking=moved>.001;h.stride=(h.stride||0)+moved*.127
 if(held)h.charge+=dt;else h.charge=0
 if(h.burst||held)shoot(false,h.burst>0)
 for(let j=hazards.length-1;j>=0;j--)if(hazards[j].expires<=run.time)hazards.splice(j,1)
 for(let o of hazards)if((run.time+o.offset)%4>3&&dist(h,o)<16)hurt(10)
 magic(dt);enemies(dt);bullets(dt);collect(dt);collectSupplies(dt)
 for(let p of fx){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.shell)p.vy+=230*dt}
 fx=fx.filter(p=>p.t>0);shake=max(0,shake-dt*18)
 if(h.hp<=0){finish(false);return}
 if(!foes.length&&!rooms[room].clear)clearRoom()
 if(room===BOSS_ROOM&&rooms[room].clear&&postBattle&&!shots.some(s=>s.resolving)){postBattle=false;checkpoint()}
 throughGate(dx,dy)
}
const gun=forgedGun
function titleArt(){
 let grad=c.createLinearGradient(0,0,0,285);grad.addColorStop(0,'#10122b');grad.addColorStop(.5,'#503153');grad.addColorStop(.86,'#e06a50');grad.addColorStop(1,'#ffbf61');rect(0,0,W,H,grad)
 for(let i=0;i<145;i++)rect(i*139%640,i*i*7%165,1+(i%9===1?1:0),1,i%3?muted:white)
 glow(472,147,148,'#ff9b5677');disk(472,147,74,'#ffb14f');disk(472,144,71,'#ffda79')
 for(let i=0;i<16;i++)rect(367+i*71%173,110+i*13%104,15+i*17%65,2+i%4,'#ffad5a88')
 for(let j=0;j<3;j++)for(let x=0;x<640;x+=3){
 let y=204+j*26+sin(x*.033+j*3)*17+sin(x*.009)*23+sin(x*.095)*6+sin(x*2)*3
 rect(x,y,3,360-y,['#9c4b56','#663655','#36243f'][j])}
 function tower(x,y,w){
 rect(x,y,w,270-y,'#261d37');for(let j=0;j<14;j++)rect(x+2,y+j*8,w-3,1,'#45304b');rect(x,y,3,270-y,'#492945')
 for(let j=0;j<w+12;j+=2)rect(x+w/2-j*.5,y-w-10+j,j,3,'#20192f')
 rect(x+w/2,y-w-25,1,21,ink);for(let k=0;k<18;k++)rect(x+w/2+k,y-w-24+sin(clock*4+k*.25),1,5-k*.13,red)
 for(let j=y+9;j<222;j+=23){glow(x+6,j+4,11,'#ff804177');rect(x+5,j,3,8,gold);rect(x+w-7,j,2,8,'#b46151')}
 }
 tower(507,134,24);tower(557,114,31);tower(533,161,31);tower(594,155,21);tower(488,182,18)
 for(let x=465;x<640;x+=9)rect(x,209+(x%5)*2,7,42,'#261d37')
 for(let x=0;x<640;x+=4){let y=270+sin(x*.023)*15+sin(x*.23)*3;rect(x,y,4,360-y,ink);rect(x,y,4,3,'#9f5050');rect(x,y+5,4,3,'#492941');rect(x,y+10+sin(x)*3,3,2,'#2d1d32')}
 for(let x=0;x<325;x+=23){let h=80+sin(x)*23;rect(x,251-h,16,h+35,'#181528');rect(x-3,247-h,22,8,'#211831')}
 knightHD(398,220+sin(clock*3),101,slots.map((_,i)=>part(i,0)));gun(418,236,-.2,3,slots.map((_,i)=>part(i,[3,2,1,1,2,0,3,2][i]||0)))
 for(let i=0;i<46;i++)rect((i*71+clock*7)%640,351-(clock*16+i*19)%155,2,2,i%2?gold:red)
}
function title(){
 titleArt()
 txt('✦    THE FIFTY VAULTS    ✦',40,44,11,gold)
 for(let j=6;j>=0;j--)txt('SHELLBOUND',32,84+j,52,j>3?ink:j?'#9a412f':white,'left',700)
 rect(39,120,282,1,'#d8784b')
 if(!ready){txt('Loading...',40,160);return}
 let y=139
 if(save.checkpoint){btn('CONTINUE   /   F'+(save.checkpoint.stage+1)+' R'+((save.checkpoint.rooms[save.checkpoint.room].main??0)+1),39,y,186,26,resume,true);y+=30}
 btn('NEW RUN',39,y,186,26,()=>mode='setup',!save.checkpoint)
 btn('TRAINING GROUNDS',39,y+30,186,26,()=>start(true))
 btn('PART CODEX',39,y+60,91,24,()=>{origin='title';mode='codex';selectSlot(0);gear=slots.map((_,i)=>part(i,0))})
 btn('HISTORY',134,y+60,91,24,()=>{page=0;mode='history'})
 btn('CONTROLS',39,y+88,91,24,()=>{origin='title';mode='help'})
 btn(volume?'SOUND  ON':'SOUND  OFF',134,y+88,91,24,()=>volume=!volume)
 btn('BOSS ATLAS',39,y+116,186,24,()=>mode='atlas')
 txt('SHELLBOUND   /   5.0',39,338,10,muted);txt('TIERS UNLOCKED   '+save.unlocks+' / 10',602,338,10,gold,'right')
}
function scenery(f,col){
 for(let i=0;i<6;i++){
 let x=117+i*81
 rune(f,x,31,2,col)
 for(let j=0;j<2;j++){
 let y=j?300:50
 rect(x+6,y,7,16,'#101020');rect(x+8,y,3,16,col+'55')
 for(let k=0;k<4;k++)rect(x+1+k*4,y+(j?0:14),3,3,col+'88')
 }}
 for(let x of [41,580])for(let y of [89,241]){
 box(x,y,19,40,'#191726','#51445c')
 rune(f,x+1,y+11,2,col)
 glow(x+10,y+20,28,col+'38')}
 c.save();c.translate(320,183);c.rotate(PI/4)
 for(let r of [43,48,63]){c.strokeStyle=col+'33';c.lineWidth=2;c.strokeRect(-r,-r,2*r,2*r)}
 c.restore()
 c.globalAlpha=.36;rune(f,304,167,4,col);c.globalAlpha=1
 for(let i=0;i<38;i++){let x=42+(i*73+sin(clock+i)*5)%549,y=311-(i*19+clock*(5+i%8))%248;rect(x,y,1,2,col+'80')}
}
function world(){
 let f=stage%50,col=training?blue:atlas[f].col,t=rooms[room]
 rect(0,0,W,H,ink);c.save();c.translate(shakeOn?Math.round((random()-.5)*shake):0,shakeOn?Math.round((random()-.5)*shake):0)
 masonry(f)
 biome(f,col);rect(40,48,560,8,'#09091b66')
 for(let x of [80,230,410,560])for(let y of [45,325]){
 torch(x,y,col)}
 scenery(f,col);if(!training)links(room).forEach((d,i)=>{
 if(d===-1)return
 let p=doors[i],vert=i<2
 if(d===SECRET_ROOM&&rooms[SECRET_ROOM].hidden){for(let j=0;j<6;j++)rect(317+j%2*3,315+j*3,4,3,ink);return}
 gate(i,p,t.clear)
 if(i>=2)txt(rooms[d].type.toUpperCase(),p.x,p.y+(i===2?17:-17),10,gold,'center')
 })
 for(let o of hazards){
 let n=(run.time+o.offset)%4
 seal(o.x,o.y,n,col)}
 for(let o of props)if(o.hp>0)storage(o)
 drawCoins();for(let p of t.supplies)drawSupply(p)
 for(let f of fields){box(f.x-5,f.y-5,11,11,ink,blue);rect(f.x-2,f.y-2,4,4,f.mine?red:gold)}
 for(let o of loot){
 let color=o.p.curse?red:gold;glow(o.x,o.y,30,color+'66');let y=o.y+sin(clock*4)*3
 shadow(o.x,o.y+12,14);gild(o.x-14,y-14,28,28,color);stamp(o.p,o.x-14,y-14,28)
 txt(o.p.name+(o.price?'  '+o.price+'g':''),o.x,y+21,10,color,'center')}
 for(let e of foes){
 let s=e.boss?4:2
 shadow(e.x,e.y+(e.boss?19:10),e.boss?21:12)
 if(!e.boss)wildlife(e,f)
 if(e.boss){guardian(e,f)
 let frac=clamp(e.hp/e.max,0,1),accent=frac<.25?'#ff493c':frac<.5?'#ec7335':'#c23a57'
 box(169,49,302,27,ink,col)
 fitText(bosses[f]+(e.attack?'   /   '+e.attack.toUpperCase():''),175,57,190,10,white)
 txt(Math.ceil(max(0,e.hp))+' / '+e.max+' HP',465,57,10,gold,'right')
 rect(173,65,294,7,'#362035');rect(173,65,294*frac,7,accent);rect(173,65,294*frac,1,'#ffb08e')
 for(let pct of [.25,.50])rect(173+294*pct,64,1,9,white)
 }
 else if(!training){rect(e.x-10,e.y-14,20,2,ink);rect(e.x-10,e.y-14,20*e.hp/e.max,2,red)}
 }
 let a=angle(hero,mouse);glow(hero.x,hero.y,95,'#ffeeb322')
 drawPlayer(a)
 if(hero.reload)rect(hero.x-11,hero.y+16,22*(1-hero.reload/stats().reload),2,gold)
 for(let p of fx)if(p.caption)txt(p.caption,p.x,p.y,11,gold,"center");else {c.fillStyle=p.color;c.fillRect(p.x,p.y,p.shell?3:1.5,1.2);c.fillStyle=white;c.fillRect(p.x,p.y,.65,.65)}
 for(let s of shots)drawBolt(s)
 c.restore()
 rect(0,30,640,1,'#886147');rect(0,332,640,1,'#554052');gild(4,3,632,25,'#c59865');meters()
 fitText('[TAB] '+gear[0].name+'  /  '+gear[2].name,14,346,220,11)
 txt('[M] Map    [ESC] Pause',626,346,10,muted,'right')
 let o=nearby(),i=nearDoor(),d=links(room)[i]
 mid(training?'TAB equip   /   T test ability':t.clear?'Walk through open gates':foes.length+(foes.length===1?' enemy':' enemies'),346,10,blue)
 if(o){compareLoot(o);return}
 let hint=i>=0&&t.clear&&!training?(room===BOSS_ROOM&&shots.some(s=>s.resolving)?'Dodge the last volley':'Walk through   /   '+(d===-2?stage%50===49&&!endless?'Escape':'Descend':rooms[d].type)):ttl>0?notice:''
 if(hint){box(169,278,302,23,ink,gold);fitText(hint,178,289,284,11)}
}
let page=0
function back(){
 held=false
 if(mode==='play')mode='pause'
 else if(['help','codex'].includes(mode))mode=origin
 else if(['bench','map','pause'].includes(mode))mode='play'
 else mode='title'
}
function menu(){
 if(mode==='title'){if(ready)for(let i=0;i<12;i++)if(!save.seen.includes(i+':0'))save.seen.push(i+':0');title();return}
 if(mode==='play'){world();return}
 backdrop()
 const headings={atlas:'Boss atlas',pause:'Paused',bench:'Workbench',map:'Floor map',setup:'New run',victory:'The vault is open',fallen:'Fallen',codex:'Part codex',help:'Controls',history:'Run history'}
 txt('SHELLBOUND   /   '+headings[mode],25,25,17,gold,'left',700)
 btn(['victory','fallen'].includes(mode)?'TITLE':'ESC  Back',532,13,84,24,back)
 rect(25,46,590,1,'#5b475c')
 if(mode==='atlas'){gallery();return} if(mode==='setup'){
 mid('Choose your descent',83,22)
 btn('CAMPAIGN',161,115,155,30,()=>endless=false,!endless);btn('ENDLESS',324,115,155,30,()=>endless=true,endless)
 mid(endless?'Loop through harder floors until you fall.':'Defeat fifty guardians and escape the vault.',166,12,muted)
 btn('SEED   /   '+(seed||'RANDOM'),161,188,318,28,()=>{let s=prompt('Enter a seed. Leave blank for random.',seed);if(s!==null)seed=s.trim().slice(0,24)})
 mid(save.checkpoint?'Starting replaces your previous checkpoint.':'WASD move   ·   Aim and hold left click   ·   E interact',245,11,muted)
 btn('ENTER THE VAULT',211,270,218,35,()=>{save.checkpoint=null;persist();start()},true)
 }else if(mode==='pause'){
 mid('Seed   '+run.seed+'    /    '+(training?'Training':endless?'Endless':'Campaign'),72,14)
 btn('RESUME',210,94,220,25,back,true)
 btn('WORKBENCH',210,124,220,25,()=>mode='bench')
 btn('PART CODEX',210,154,220,25,()=>{origin='pause';mode='codex'})
 btn('CONTROLS',210,184,220,25,()=>{origin='pause';mode='help'})
 btn('Sound '+(volume?'ON':'OFF'),210,214,108,25,()=>volume=!volume)
 btn('Shake '+(shakeOn?'ON':'OFF'),322,214,108,25,()=>shakeOn=!shakeOn)
 btn('RETURN TO TITLE',210,253,220,25,()=>{if(!training&&rooms[room].clear)checkpoint();mode='title'})
 mid(training?'Training builds are temporary.':'Progress saves after each cleared room.',303,11,muted)
 }else if(mode==='bench'||mode==='codex'){
 arsenal(mode==='codex')
 }else if(mode==='map'){
 floorMap()
 }else if(mode==='help'){
 let lines=['WASD|Move','Mouse  /  Left click|Aim  /  Hold to fire','Right click|Ultimate   /   5 stamina','R  /  Space|Reload  /  Roll for 3 stamina','E|Take or buy gear. Walk through gates.','Tab  /  M|Workbench  /  Map','Esc|Pause or go back']
 lines.forEach((l,i)=>{let [a,b]=l.split('|');txt(a,115,79+i*28,13,gold);txt(b,289,79+i*28,13)})
 mid('Shoot cracked walls to reveal secrets. Avoid red hazard circles.',290,12)
 mid('Eat by walking over food. Empty hunger costs health in combat.',314,12,red)
 }else if(mode==='history'){
 let h=save.history[page]
 if(!h)mid('No completed runs yet.',162,16)
 else{summary(h);btn('<',245,288,36,25,()=>page=max(0,page-1));mid((page+1)+' / '+save.history.length,300);btn('>',359,288,36,25,()=>page=min(save.history.length-1,page+1))}
 }else{summary(save.history[0]);btn('NEW RUN',220,280,200,30,()=>mode='setup',true)}
}
function summary(h){
 mid((h.win?'Escaped':h.endless?'Endless':'Defeated')+'   /   Floor '+h.floor,90,22)
 mid('Seed   '+h.seed+'   ·   '+floor(h.time)+' seconds',125,13,muted)
 mid(h.kills+' kills   /   '+floor(h.damage)+' damage   /   '+h.gold+' gold',160,14,gold)
 let p=h.build.split(' / ');for(let i=0;i<4;i++)fitText(p.slice(i*3,i*3+3).join('  /  '),65,192+i*20,510,12)
}
function create(){
 tex=this.textures.createCanvas('viewport',1280,720);c=tex.getContext();c.scale(2,2);c.imageSmoothingEnabled=false
 this.add.image(0,0,'viewport').setOrigin(0);canvas=this.game.canvas;load()
 function move(e){let r=canvas.getBoundingClientRect();mouse={x:(e.clientX-r.left)*640/r.width,y:(e.clientY-r.top)*360/r.height}}
 canvas.onpointermove=move
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
 move(e);if(!audio)audio=new AudioContext();if(audio.state==='suspended')audio.resume()
 if(mode==='play'){if(e.button===2)shoot(true);else if(!e.button)held=true}
 else if(!e.button){buttons=[];menu();let f=buttons.pop();if(f){tone(530,.05);f()}}
 }
 window.onpointerup=e=>{if(!e.button)held=false}
 window.onblur=()=>{held=false;keys={};if(mode==='play')mode='pause'}
 window.onkeyup=e=>keys[e.code]=false
 window.onkeydown=e=>{
 let k=e.code;if(['Tab','Space','Escape'].includes(k))e.preventDefault()
 if(e.repeat)return;keys[k]=true
 if(k==='Escape'&&mode!=='title')back()
 else if(k==='Tab'&&['play','bench'].includes(mode)){mode=mode==='play'?'bench':'play';held=false}
 else if(k==='KeyM'&&['play','map'].includes(mode)){mode=mode==='play'?'map':'play';held=false}
 else if(mode==='play'){if(training&&k==='KeyT'){
 let p=gear[slot],a=signature(p)
 cast(a,hero,mouse,p);msg(p.name+'   /   '+elements[a.element]+' '+paths[a.form])
 }
 if(k==='KeyR')reload();if(k==='KeyE')interact()}
 }
}
function update(time,delta){
 let dt=min(delta*.001,.04);clock+=dt;ttl-=dt
 if(mode==='play')tick(dt)
 buttons=[];menu()
 let {x,y}=mouse
 rect(x-6,y,13,1,white);rect(x,y-6,1,13,white);rect(x-1,y-1,3,3,red)
 tex.refresh()
}
document.fonts.load('700 20px Pixel').finally(()=>new Phaser.Game({type:Phaser.AUTO,width:1280,height:720,pixelArt:true,scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},fps:{target:144},scene:{create,update},audio:{noAudio:true}}))




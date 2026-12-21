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
function rosterReady(){migrateRoster();ready=true}
function load(){
 try{save=JSON.parse(localStorage.getItem('shell-v1'))||save}catch{}
 try{let req=indexedDB.open('shellbound',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('game')
 req.onerror=rosterReady
 req.onsuccess=()=>{db=req.result;let q=db.transaction('game').objectStore('game').get('save')
 q.onsuccess=()=>{if(q.result&&(q.result.revision||0)>=(save.revision||0))save=q.result;rosterReady()};q.onerror=rosterReady}
 }catch{rosterReady()}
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
 c.font=size>=50?'700 '+size+'px Pixel,monospace':(weight>=700||size<=10?700:500)+' '+size+'px Vault,Pixel,monospace';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(String(s),Math.round(x),Math.round(y))}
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
// @blades
// @spectacle
// @feedback
// @dungeon
// @vault
// @setup
// @hazards
// @expansion
// @companions
// @encounters
// @familiars
// @ascendants
// @guide
// @films
// @ghost
// @portraits
// @sanctuary
// @residents
// @chambers
// @room-art
// @awakening
function label(p){if(p.empty)return "Empty";return (p.curse?'CURSED ':'')+p.name}
function basicStats(g=gear){
 const [b,m,a,r,u,s,v,k]=g.map(p=>p.q),curse=g.filter(p=>p.curse).length
 let delay=[.24,.065,.66,.65,.89,.048,.14,.83,.48,.1,.28,.8,.16,.11,1][b]*[1,.68,.95,1.35,.55,1.2,1.3,.8,.94,1.15,.62,.72,.46,1.48,.4][r]
 let dmg=[18,7,69,11,98,4,11,79,10,9,24,78,10,10,114][b]*(1+.008*a+.006*k+.008*s)*(r===3?2.5:r===6?1.65:1)*(1+curse*.08)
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
function start(practice=false,trial=null){
 training=practice;selectSlot(0);stage=room=0;hero={...resources(),x:84,y:183,hp:100,ammo:12,cd:0,alt:0,roll:0,dash:0,inv:0,reload:0,regen:0,burst:0,charge:0,kick:0}
 gear=slots.map((_,i)=>part(i,0));bag=gear.slice()
 if(practice)bag=slots.flatMap((_,i)=>names[i].map((_,j)=>part(i,j)))
 run={trial,pet:trial?0:(save.favorite??0),power:0,recovery:0,capacity:0,speed:0,wave:1,arena:!trial&&!practice&&arenaChoice,echo:trial?null:save.echo,name:knightName,blade:null,gold:0,kills:0,damage:0,time:0,seed:trial?.key||seed||Math.random().toString(36).slice(2,9).toUpperCase(),endless}
 beginBond()
 rng=Array.from(run.seed as string).reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619),2166136261)>>>0
 if(trial)stage=trial.floor
 buildFloor();if(trial)trialRoute();if(run.arena)arenaSetup()
 if(!trial&&!practice&&pendingBlade>=0){
 props=rooms[0].props;loot=rooms[0].loot
 hero.x=79;wield(part(12,pendingBlade));pendingBlade=-1
 }
 enter(trial?.kind==='Rematch'?49:0)
}
function drop(x,y,price=0){
 let p=rollItem()
 return {x,y,p,price}
}
function checkpoint(entry=false){
 if(run.trial||training||hero.hp<=0||(!rooms[room].clear&&!entry))return
 save.checkpoint=structuredClone({rooms,stage,room,hero,gear,bag,run,rng});persist()
}
function resume(){
 slot=0;let s=structuredClone(save.checkpoint);({rooms,stage,room,hero,gear,bag,run,rng}=s);training=false;endless=run.endless;run={starter:-1,assists:0,pet:0,power:0,recovery:0,capacity:0,speed:0,...run};restoreSave();restoreGear();selectSlot(0);enter(room)
}
function enter(i,side=0){
 lastTrade='';room=i;mode='play';held=false;let t=rooms[i];t.seen=true
 Object.assign(hero,{x:[79,561,320,320][side],y:[183,183,75,290][side],inv:.85,burst:0,charge:0,dash:0})
 props=t.props;hazards=t.hazards;loot=t.loot;
 freePoint(hero)
 for(let p of [...loot,...t.coins,...t.supplies])if(blockedBody(p.x,p.y))safeLoot(p)
 resetRoomArt();storm=null;linksFX=[];postBattle=false;shots=[];foes=[];fx=[];shake=ttl=0
 if(!training&&!t.clear)rng=(Array.from(run.seed as string).reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619),2166136261)+stage*19937+i*997)>>>0
 if(training||!t.clear){
 let boss=t.type==="Boss",count=training?3:boss?1:3+min(5,floor(progressAt()*.19+t.main/30))+pick(3)+(t.type==='Crypt'?2:0)
 for(let j=0;j<count;j++){
 let species=(j+i+stage)%3,kind=training?0:boss?atlas[stage%50].motion:(stage*5+species*3)%8,hp=training?99999:boss?bossHealth():vitality(kind,i)
 let x=training?404:boss?444:368+pick(189),y=training?105+j*80:boss?180:72+pick(222)
 if(!training&&!boss)for(let trial=0;trial<30&&(dist(hero,{x,y})<138||foes.some(e=>dist(e,{x,y})<26)||blockedBody(x,y));trial++){x=75+pick(490);y=75+pick(215)}
 foes.push({x,y,kind,species,type:morph(stage%50,species),hp,max:hp,boss,cd:1+rand(),flash:0,slow:0,burn:0,r:boss?18:9,phase:rand()*6})
 }}
 placeGhost();modifyEncounter();placeStray()
 fields=[];counts={};procTimers={};hero.pulse=0
 if(!t.clear||training)invoke('enter',hero)
 if(t.clear||i===0)checkpoint(true)
}
function finish(win){
 if(!training){
 if(run.trial)recordTrial(win)
 else if(win)save.echo=null
 if(!run.trial&&!win&&!run.arena)save.echo=structuredClone({gear,blade:run.blade})
 const {weaponUses,...result}=run
 const boss=foes.find(e=>e.boss&&e.hp>0)
 if(boss){
 const remaining=boss.rage?boss.hp/(boss.max+boss.firstBar):(boss.hp+Math.ceil(boss.max*.65))/(boss.max+Math.ceil(boss.max*.65))
 result.bossAttempt={name:foeName(boss),rage:!!boss.rage,left:Math.ceil(100*remaining)}
 }
 initArchive();save.history.unshift({...result,roomNumber:rooms[room].main+1,echo:null,floor:stage+1,win,build:[...(run.blade?[run.blade.name]:[]),...gear.filter(p=>!p.empty).map(label)].join(' / ')})
 rememberRun(save.history[0]);save.history=save.history.slice(0,30);if(!run.trial){save.checkpoint=null;if(win)save.wins++}persist()
 }
 mode=win?'victory':'fallen';held=false
}
function burst(p,color,n=7,power=78){
 for(let i=0;i<n;i++){let a=random()*tau,v=random()*power;fx.push({x:p.x,y:p.y,vx:cos(a)*v,vy:sin(a)*v,t:.12+random()*.24,color})}
}
function foeName(e){
 if(!e.boss)return creatures[stage%50].mobs[e.species]
 return e.secret===1?'Hollow Oracle':e.secret===2?'Glass Regent':bosses[stage%50]
}
function recordShot(p){
 if(training)return
 const uses=run.weaponUses??={}
 const id=p.empty?"basic":p.id
 const n=uses[id]=(uses[id]||0)+1
 if(!run.favoriteWeapon||n>run.favoriteWeapon.count)run.favoriteWeapon={name:p.empty?"Basic gun":p.name,count:n,i:p.i,j:p.j,trophy:p.trophy}
}
function hurt(n,source='Dungeon hazard'){
 if(hero.inv>0||training)return
 run.lastHit=source;healthDamage(n);hero.inv=.78;invoke("hurt",hero);shake=5;burst(hero,red);tone(100,.28,'sawtooth')
}
function hit(e,d,quiet=false,environmental=false,companion=null){
 if(e.hp<=0||e.lock>0||!Number.isFinite(d)||d<=0)return
 if(e.fracture>0)d*=1.25
 if(e.elite===3)d*=.65
 let actual=training?d:min(e.hp,d)
 if(actual>0&&!environmental)recordContribution(e,companion)
 healthTick(e,-actual,quiet);run.damage+=actual;e.hp=max(0,e.hp-d)
 if(!quiet){e.flash=.075;burst(e,white,3)}
 if(!training&&!e.hp&&e.boss&&!e.rage){ragePhase(e);return}
 if(training){e.hp=e.max;return}
 if(e.hp<=0){
 sharedKill(e)
 if(environmental)run.environmentKills=(run.environmentKills||0)+1
 if(e.boss){run.lastBoss=foeName(e);guardianFall(e)}
 run.kills++;extraKills(e);spill(e);spoils(e);invoke("kill",e);burst(e,atlas[stage%50].col,22);tone(170,.14)}
}
function blast(p,d,r,bad=false){
 burst(p,gold,22,180);shake=3;tone(75,.3,'sawtooth',.05)
 if(bad&&dist(p,hero)<r)hurt(12,"Exploding barrel")
 for(let e of foes)if(dist(p,e)<r)hit(e,d,false,bad,p.companion)
}
function projectile(p,a,v,d,opts={}){
 const source=opts.bad&&!opts.arrow?foeName(p.species!=null?p:foes.find(e=>e.boss)||{boss:true}):undefined
 shots.push({source,path:[],x:p.x,y:p.y,vx:v*cos(a),vy:v*sin(a),d,t:2,bad:false,used:new Set(),...opts})
}
function reload(){if(run.blade)return
 let z=stats();if(!hero.reload&&hero.ammo<z.cap){hero.reload=z.reload;hero.burst=0;tone(310,.08)}
}
function shoot(alt=false,chain=false){
 let z=stats(),a=angle(hero,mouse),p={x:hero.x+cos(a)*12,y:hero.y+sin(a)*12}
 if(alt){
 let source=run.blade||gear[7];if(source.empty){msg("Equip a core first");return}
 if(hero.alt>0)return
 if(!consumeStamina(5)){msg("Ultimate needs 5 stamina");return}
 invoke("alt",hero);hero.alt=4.5/(1+companionBuff('Mystic'))
 if(run.blade)unleash(source)
 else cast(ultimate(source),hero,{x:clamp(mouse.x,42,598),y:clamp(mouse.y,54,312)},source,ultDamage(source))
 msg(ultName(source))
 tone(125,.3,'sawtooth');return
 }
 if(run.blade){throwKnife(a);return}
 if(hero.reload||hero.cd>0)return
 if(!hero.ammo){reload();return}
 if(z.r===3&&hero.charge<.42)return
 recordShot(gear[0]);hero.charge=0;hero.ammo--;invoke("fire",hero);bonusShot();hero.cd=z.delay;hero.kick=.09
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
 burst(p,gold,4);ejectRound(a)
 shake=max(shake,z.b===4?4:1.3);tone(160+z.b*9,.11,'sawtooth',z.u===4?.008:.035,42)
}
function bullets(dt){
 for(let s of shots.slice()){
 s.t-=dt;if(s.blade)steerKnife(s,max(.0001,dt));trajectory(s,max(dt,.0001))
 if(s.turn){let a=atan2(s.vy,s.vx)+s.turn*dt,v=hypot(s.vx,s.vy);s.vx=v*cos(a);s.vy=v*sin(a)}
 if(s.home&&foes.length){let e=foes.reduce((a,b)=>dist(s,a)<dist(s,b)?a:b),a=angle(s,e),v=hypot(s.vx,s.vy)
 s.vx+=(cos(a)*v-s.vx)*dt*6;s.vy+=(sin(a)*v-s.vy)*dt*6}
 let steps=max(1,Math.ceil(hypot(s.vx,s.vy)*dt/6))
 for(let j=0;j<steps&&s.t>0;j++){
 let tail=s.path.at(-1)
 if(!tail||dist(s,tail)>3){s.path.push({x:s.x,y:s.y});if(s.path.length>24)s.path.shift()}
 s.x+=s.vx*dt/steps;s.y+=s.vy*dt/steps
 if(s.blade&&s.returning&&dist(s,hero)<10){s.t=0;break}
 let bx=s.x<37||s.x>603,by=s.y<49||s.y>317
 if(links(room)[3]===SECRET_ROOM&&s.y>316&&Math.abs(s.x-320)<27&&!s.bad&&rooms[SECRET_ROOM].hidden){rooms[SECRET_ROOM].hidden=false;msg('Secret passage uncovered');tone(800)}
 if(bx||by){if(s.blade){s.x=clamp(s.x,38,602);s.y=clamp(s.y,50,316);returnKnife(s);continue}if(s.bounce>0){s.bounce--;if(bx)s.vx*=-1;if(by)s.vy*=-1}else s.t=0;continue}
 if(!s.returning&&rooms[room].walls.some(o=>intersects(s.x,s.y,o,1))){
 if(s.blade)returnKnife(s)
 else s.t=0
 burst(s,muted,3);continue
 }
 let prop=props.find(o=>o.hp>0&&intersects(s.x,s.y,containerBox(o)))
 if(prop&&!s.returning){prop.hp-=s.d;if(s.blade)returnKnife(s);else s.t=0;burst(prop,gold);if(prop.hp<=0){destruction(prop)};continue}
 if(s.arrow&&s.bad){
 const target=foes.find(e=>e.hp>0&&dist(s,e)<e.r+3)
 if(target){hazardStrike(target,70,0);s.t=0}
 else if(Math.abs(hero.x-s.x)<14&&Math.abs(hero.y-s.y)<16){hurt(s.d,'Trap arrow');s.t=0}
 continue
 }
 if(s.bad){if(dist(s,hero)<10){hurt(s.d,s.source+' / projectile');s.t=0}continue}
 for(let e of foes){
 if(s.pull&&dist(s,e)<95&&!training){e.x+=(s.x-e.x)*dt/steps*2;e.y+=(s.y-e.y)*dt/steps*2}
 if(dist(s,e)>e.r+(s.blade?9:3)||s.used.has(e)||e.hp<=0)continue
 s.used.add(e);if(s.blade)knifeHit(s,e);else hit(e,s.d,false,false,s.companion);enchant(s,e)
 if(s.heal||s.siphon)siphon((s.heal?.85:0)+(s.siphon||0)*.06)
 if(s.slow)e.slow=2;if(s.burn){e.burn=2;e.burnOwner=s.companion}
 if(s.push&&!training){e.x+=s.vx*.045;e.y+=s.vy*.045}
 if(s.arc)for(let other of foes)if(other!==e&&dist(e,other)<110){hit(other,s.d*.55,false,false,s.companion);for(let l=0;l<12;l++)fx.push({x:e.x+(other.x-e.x)*l/12,y:e.y+(other.y-e.y)*l/12,t:.1,color:blue,vx:0,vy:0})}
 if(s.frag)for(let h=0;h<5;h++)projectile(e,h*tau/5,220,4*powerAt(),{ammo:s.ammo,companion:s.companion,t:.42,resolving:s.resolving,used:new Set([e])})
 if(!s.pierce){s.t=0;break}
 }
 }
 if(s.t<=0&&s.blast)blast(s,s.d*.8,54)
 }
 shots=shots.filter(s=>s.t>0)
}
function enemies(dt){
 for(let e of foes){
 e.flash-=dt;e.cd-=dt*(run.trial?.mods&2?1.4:1);e.slow-=dt;e.burn-=dt
 if(training||e.hp<=0)continue
 if(e.lock>0){e.lock-=dt;continue}
 if(e.fracture>0)e.fracture-=dt
 if(e.poison>0){e.poison-=dt;hit(e,dt*(4+18*(e.venom||0))*powerAt(),true,false,e.poisonOwner);if(e.poison<=0)e.venom=0}
 if(e.scorch>0){e.scorch-=dt;hit(e,dt*25*powerAt(),true)}
 if(e.frozen>0){e.frozen-=dt;continue}
 if(e.burn>0)hit(e,dt*7*powerAt(),true,false,e.burnOwner)
 if(e.hp<=0||e.lock>0)continue
 let a=angle(e,hero),d=dist(e,hero),k=e.kind,b=e.boss
 let v=(b?27:k%3===0?59:35)+min(danger(),30)*1.7+rooms[room].main*.14
 if(b)v*=1.16
 if(e.rage)v*=1.34
 if(e.elite===1)v*=1.5
 if(e.slow>0)v*=e.boss?.78:.35
 if(!b){if(e.species===0)v*=1.24;if(e.species===1)a+=sin(clock*3+e.phase)*.9;if(e.species===2&&d<100)v*=.5}
 if(k%3!==0&&d<135)a+=1.75
 if(k===3||k===6)a+=sin(clock*4+e.phase)*.62
 if(k===0&&e.cd<.32)v*=2
 if(!b)[a,v]=stalk(e,a,v,d)
 if(b&&k===1&&e.cd<.28){a=angle(e,hero);v*=5}
 if(b&&k===4)travel(hero,cos(a+PI)*dt*18,sin(a+PI)*dt*18)
 travel(e,v*dt*cos(a),v*dt*sin(a),enemyBox(e))
 if(d<e.r+7)hurt(b?19:11,foeName(e)+" / contact")
 if(e.cd<=0){
 if(b){
 if(!rareAttack(e))barrage(e);e.cd/=(1.18+min(.32,stage*.007))*(e.rage?1.36:1)
 if(e.rage){
 const n=e.volley%2?8:6
 for(let j=0;j<n;j++)projectile(e,e.volley*.49+j*tau/n,128+min(72,stage*2),13,{bad:true,t:4,ammo:part(2,18)})
 }
 }
 else{
 e.cd=(e.elite===2?.58:1)*(2.25+random()*.48)/(1+min(.55,danger()*.017)+rooms[room].main*.003)
 let count=e.species+1
 for(let i=0;i<count;i++)projectile(e,angle(e,hero)+(i-(count-1)/2)*.23,96+7*k+min(80,stage*3)+rooms[room].main*.36,9,{ammo:part(2,(stage*2+e.species)%100),bad:true,t:4,turn:(stage%5-2)*.09*(i?1:-1)})
 }
 tone(235,.09,'triangle',.025)
 }
 }
 foes=foes.filter(e=>e.hp>0)
}
const doors=[{x:38,y:183},{x:602,y:183},{x:320,y:50},{x:320,y:316}]
function nearDoor(){return links(room).findIndex((l,i)=>l!==-1&&!(l===SECRET_ROOM&&rooms[SECRET_ROOM].hidden)&&dist(doorPoint(i),hero)<31)}
function nearby(){if(rooms[room].awakened&&!rooms[room].clear)return;return loot.filter(p=>dist(hero,p)<27).sort((a,b)=>dist(hero,a)-dist(hero,b))[0]}
function interact(){
 if(nearStray()){befriend();return}
 if(nearGhost()){talkGhost();return}
 let o=nearby()
 if(caseReady()&&dist(hero,casePos)<43&&(!o||dist(hero,casePos)<dist(hero,o))){openCase();return}
 if(!o){let station=closeStation();if(station)offer(station.id);return}
 let p=o.p,previous=p.i===12?run.blade:gear[p.i]
 if(!previous?.empty&&previous?.id===p.id){msg('Already equipped');return}
 if(run.gold<o.price){msg('Need '+(o.price-run.gold)+' more gold');return}
 run.gold-=o.price;loot.splice(loot.indexOf(o),1)
 if(p.i===12){wield(p);return}
 if(run.blade&&p.i<8){previous=run.blade;run.blade=null;hero.ammo=12}
 if(!previous.empty)loot.push({x:o.x,y:o.y,p:previous,price:0})
 bag=bag.filter(item=>item.i!==p.i);bag.push(p)
 if(!save.seen.includes(p.id))save.seen.push(p.id)
 selectSlot(p.i);equip(p);msg(label(p)+' equipped');tone(540,.18,'triangle',.1,1080);checkpoint()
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
 travel(h,x-oldX,y-oldY)
 trackBoots(h.x-oldX,h.y-oldY)
 let moved=hypot(h.x-oldX,h.y-oldY);h.walking=moved>.001;h.stride=(h.stride||0)+moved*.127
 if(held)h.charge+=dt;else h.charge=0
 if(h.burst||held)shoot(false,h.burst>0)
 for(let j=hazards.length-1;j>=0;j--)if(hazards[j].expires<=run.time)hazards.splice(j,1)
 for(let o of hazards)if((run.time+o.offset)%4>3&&dist(h,o)<16)hurt(10,(foeName(foes.find(e=>e.boss)||{boss:true}))+" / ground attack")
 updateDevices(dt);environment(dt);updateFriend(dt);magic(dt);bladeMagic(dt);enemies(dt);bullets(dt)
 for(let e of foes)freePoint(e,enemyBox(e))
 collect(dt);collectSupplies(dt)
 for(let p of fx){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}
 fx=fx.filter(p=>p.t>0);shake=max(0,shake-dt*18)
 if(h.hp<=0&&!useWard()){finish(false);return}
 if(!foes.length&&!rooms[room].clear)clearRoom()
 if(rooms[room].clear&&postBattle&&!shots.some(s=>s.resolving)){postBattle=false;checkpoint()}
 tickRoomArt(dt);throughGate(dx,dy)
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
 knightHD(450,211+sin(clock*3),101,slots.map((_,i)=>part(i,0)));gun(470,227,-.2,3,slots.map((_,i)=>part(i,[3,2,1,1,2,0,3,2][i]||0)))
 for(let i=0;i<46;i++)rect((i*71+clock*7)%640,351-(clock*16+i*19)%155,2,2,i%2?gold:red)
}
function title(){
 titleArt()
 txt('✦    THE FIFTY VAULTS    ✦',40,44,11,gold)
 for(let j=6;j>=0;j--)txt('SHELLBOUND',32,84+j,52,j>3?ink:j?'#9a412f':white,'left',700)
 rect(39,120,282,1,'#d8784b')
 if(!ready){txt('Loading...',40,160);return}
 let y=139
 if(save.checkpoint){btn(save.checkpoint.run?.arena?'CONTINUE  /  WAVE '+save.checkpoint.run.wave:'CONTINUE   /   F'+(save.checkpoint.stage+1)+' R'+((save.checkpoint.rooms[save.checkpoint.room].main??0)+1),39,y,186,26,resume,true);y+=30}
 btn('NEW RUN',39,y,186,26,newRun,!save.checkpoint)
 btn('TRAINING GROUNDS',39,y+30,186,26,()=>start(true))
 btn('FIELD INDEX',39,y+60,186,24,()=>openGuide('title'))
 btn('CONTROLS',39,y+88,91,24,()=>{origin='title';mode='help'})
 btn(volume?'SOUND  ON':'SOUND  OFF',134,y+88,91,24,()=>volume=!volume)
 btn('BOSS ATLAS',39,y+116,186,24,()=>{origin='title';mode='atlas'})
 btn('THE SANCTUARY',235,y,151,26,()=>openHall(0))
 btn('COMPANIONS',235,y+30,151,26,()=>openHall(1))
 btn('BOSS REMATCHES',235,y+60,151,24,()=>openHall(2))
 btn('DAILY DESCENT',235,y+88,151,24,()=>openHall(3))
 txt('SHELLBOUND   /   9.1',39,338,10,muted);txt('FLOORS CLEARED   '+save.unlocks+' / 50',602,338,10,gold,'right')
}
function scenery(f,col){
 for(let i=0;i<38;i++){let x=42+(i*73+sin(clock+i)*5)%549,y=311-(i*19+clock*(5+i%8))%248;rect(x,y,1,2,col+'80')}
}
function world(){
 let f=stage%50,col=training?blue:atlas[f].col,t=rooms[room]
 rect(0,0,W,H,ink);c.save();c.translate(shakeOn?Math.round((random()-.5)*shake):0,shakeOn?Math.round((random()-.5)*shake):0)
 masonry(f)
 if(t.host==null)biome(f,col);rect(40,48,560,8,'#09091b66')
 for(let x of [80,230,410,560])for(let y of [45,325]){
 torch(x,y,col)}
 if(t.host!=null)chamberDecor(t);else scenery(f,col)
 if(!training)links(room).forEach((d,i)=>{
 if(d===-1)return
 let p=doorPoint(i),side=doorSide(i)
 if(d===SECRET_ROOM&&rooms[SECRET_ROOM].hidden){for(let j=0;j<6;j++)rect(317+j%2*3,315+j*3,4,3,ink);return}
 gate(side,p,t.clear)
 if(i>=2||t.type==='Crypt')txt(room>=50?'RETURN':rooms[d].type.toUpperCase(),p.x+(side===0?31:side===1?-31:0),p.y+(side===2?17:side===3?-17:0),10,gold,'center')
 })
 groundDetails(f);spectacle();drawDevices()
 if(t.host!=null)chamberFurniture(t)
 else for(let o of t.walls)drawCover(o,col)
 for(let o of hazards){
 let n=(run.time+o.offset)%4
 seal(o.x,o.y,n,col)}
 for(let o of props)if(o.hp>0)storage(o)
 drawStations();if(caseReady())drawCase();drawCoins();for(let p of t.supplies)drawSupply(p)
 for(const f of fields)drawDeployable(f)
 if(!t.awakened||t.clear)for(let o of loot)rarityLight(o)
 const captions=[]
 if(!t.awakened||t.clear)for(let o of loot){
 let color=colors[tier(o.p)];glow(o.x,o.y,30,color+'66');let y=o.y+sin(clock*4)*3
 shadow(o.x,o.y+12,14);gild(o.x-14,y-14,28,28,color);stamp(o.p,o.x-14,y-14,28)
 let caption=o.p.name+(o.price?'  '+o.price+'g':'')
 let w=min(t.type==="Shop"||t.type==="Secret"?90:144,caption.length*6.1)
 const cx=clamp(o.x,w/2+3,637-w/2)
 let cy=o.y+22
 for(const offset of [22,35,-23,48,-36,61,-49]){
 const row=o.y+offset
 if(row<45||row>323||captions.some(p=>Math.abs(p.x-cx)<(p.w+w)/2+4&&Math.abs(p.y-row)<12))continue
 cy=row;break
 }
 captions.push({x:cx,y:cy,w,caption,color})
 }
 c.save();c.textAlign='center';c.textBaseline='middle';c.font='10px Vault,Pixel,monospace'
 for(const p of captions){
 c.fillStyle=ink;c.fillText(p.caption,p.x,p.y+1,p.w)
 c.fillStyle=p.color;c.fillText(p.caption,p.x,p.y,p.w)
 }
 c.restore()
 for(let e of foes){
 let s=e.boss?4:2
 shadow(e.x,e.y+(e.boss?19:10),e.boss?21:12)
 drawRare(e);if(!e.boss)wildlife(e,f)
 if(e.boss){
 if(e.rage)glow(e.x,e.y,53+sin(clock*8)*6,'#ff284fbb')
 if(e.secret)hiddenArt(e);else guardian(e,f)
 }else if(!training){
 let y=max(45,e.y-19)
 rect(e.x-10,y,20,2,ink);rect(e.x-10,y,20*clamp(e.hp/e.max,0,1),2,red)
 let level=(e.elite?['','Rush ','Volley ','Guard '][e.elite]:'')+'Lv '+(1+floor(danger()*5))
 txt(level,e.x,y-5,8,ink,'center',700);txt(level,e.x,y-6,8,white,'center',700)
 }
 }
 fallingGuardian()
 let a=angle(hero,mouse);glow(hero.x,hero.y,95,'#ffeeb322')
 showGhost();showStray()
 if(friend&&run.pet>=0)drawFollower()
 drawPlayer(a)
 if(hero.reload)rect(hero.x-11,hero.y+16,22*clamp(1-hero.reload/stats().reload,0,1),2,gold)
 for(const casing of brass)if(casing.z>0)drawBrass(casing)
 for(let p of fx)if(!p.caption&&!p.target){c.fillStyle=p.color;c.fillRect(p.x,p.y,1.5,1.2);c.fillStyle=white;c.fillRect(p.x,p.y,.65,.65)}
 atmosphere(t);drawHeartbeat()
 for(let s of shots)s.arrow?drawArrow(s):drawBolt(s)
 spellTitle();drawFeedback();showBondNotice()
 let activeBoss=foes.find(e=>e.boss&&e.hp>0);if(activeBoss)bossMeter(activeBoss,f,col)
 c.restore()
 rect(0,30,640,1,'#886147');rect(0,332,640,1,'#554052');gild(4,3,632,25,'#c59865');meters()
 fitText('[TAB] '+(run.blade?run.blade.name+'  /  '+ultName(run.blade):(gear[0].empty?'Basic gun':gear[0].name)+'  /  '+(gear[2].empty?'Basic rounds':gear[2].name)),14,346,220,11)
 txt('[B] Index     [Esc] Pause',626,346,10,muted,'right')
 let o=nearby(),i=nearDoor(),d=links(room)[i]
 mid(training?'TAB equip   /   T test ability':t.clear?run.arena?'[N] Draft next wave':run.trial&&room===49?'Exit east to finish':'Walk through open gates':foes.length+(foes.length===1?' enemy':' enemies'),346,10,blue)
 if(!storm&&!nearGhost()&&!nearStray()&&o&&!(caseReady()&&dist(hero,casePos)<dist(hero,o))){compareLoot(o);return}
 let station=closeStation()
 let hint=nearStray()?'[E] Befriend '+pets[t.stray.id][0]:nearGhost()?'[E] Talk to ghost':station?'[E] '+station.id:i>=0&&t.clear&&!training?(room===BOSS_ROOM&&shots.some(s=>s.resolving)?'Dodge the last volley':'Walk through   /   '+(d===-2?run.trial?'Finish':stage%50===49&&!endless?'Escape':'Descend':rooms[d].type)):ttl>0?notice:''
 if(hint&&!storm){box(169,278,302,23,ink,gold);fitText(hint,178,289,284,11)}
}

function back(){
 if(mode==='recap'){mode='hall';return}
 if(mode==='guide'){mode=bookOrigin;return}
 if(mode==='deal'||mode==='draft'){mode='play';return}
 if(mode==='atlas'&&origin==='guide'){mode='guide';return}
 if(mode==='knives'){mode='setup';return}
 if(mode==='case'||mode==='fortune')return
 if(mode==='catalog'){mode='bench';return}
 held=false
 if(mode==='play')mode='pause'
 else if(['help','codex'].includes(mode))mode=origin
 else if(['bench','pause'].includes(mode))mode='play'
 else mode='title'
}
function menu(){
 if(mode==='title'){if(ready)for(let i=0;i<12;i++)if(!save.seen.includes(i+':0'))save.seen.push(i+':0');title();return}
 if(mode==='play'){world();return}
 if(mode==='fortune'){fortuneScreen();return}
 if(mode==='case'){caseScreen();return}
 backdrop()
 if(mode==='hall'){hallScreen();return}
 if(mode==='guide'){guide();return}
 if(mode==='deal'){dealScreen();return}
 if(mode==='draft'){draftScreen();return}
 const headings={atlas:'Boss atlas',pause:'Paused',bench:'Equipment',catalog:'Training arsenal',setup:'New run',knives:'Armory',victory:'The vault is open',fallen:'Death recap',recap:'Death recap',codex:'Part codex',help:'Controls'}
 txt('SHELLBOUND   /   '+(mode==='victory'&&run?.trial?'Challenge complete':headings[mode]),25,25,17,gold,'left',700)
 btn(['victory','fallen'].includes(mode)?'TITLE':'ESC  Back',532,13,84,24,back)
 rect(25,46,590,1,'#5b475c')
 if(mode==='recap'){deathRecap(save.history[logIndex]);return}
 if(mode==='knives'){bladePicker();return}
 if(mode==='atlas'){gallery();return} if(mode==='setup'){
 mid('Choose your descent',83,22)
 ;['CAMPAIGN','ENDLESS','ARENA'].forEach((s,i)=>btn(s,161+i*107,115,104,30,()=>{arenaChoice=i===2;endless=i===1},arenaChoice?i===2:endless?i===1:i===0))
 mid(arenaChoice?'Survive waves. Draft upgrades. Face a boss every fifth wave.':endless?'Loop through harder floors until you fall.':'Defeat fifty guardians and escape the vault.',166,12,muted)
 if(pendingBlade>=0)btn(blades[pendingBlade].name+'   /   Change blade',211,313,218,24,openKnives)
 mid(save.checkpoint?'Starting replaces your previous checkpoint.':'WASD move   ·   Aim and hold left click   ·   E interact',256,11,muted)
 btn('ENTER THE VAULT',211,270,218,35,beginDescent,true)
 }else if(mode==='pause'){
 mid('Seed   '+run.seed+'    /    '+(training?'Training':run.trial?run.trial.kind:run.arena?'Arena':endless?'Endless':'Campaign'),72,14)
 btn('RESUME',210,94,220,25,back,true)
 btn('EQUIPMENT',210,124,220,25,()=>mode='bench')
 btn('FIELD INDEX    [B]',210,154,220,25,()=>openGuide('pause'))
 btn('CONTROLS',210,184,220,25,()=>{origin='pause';mode='help'})
 btn('Sound '+(volume?'ON':'OFF'),210,214,108,25,()=>volume=!volume)
 btn('Shake '+(shakeOn?'ON':'OFF'),322,214,108,25,()=>shakeOn=!shakeOn)
 btn('RETURN TO TITLE',210,253,220,25,()=>{if(run.trial){recordTrial(false);persist()}else if(!training&&rooms[room].clear)checkpoint();mode='title'})
 if(!training)mid('Streak '+(run.streak||0)+'   /   Best '+(run.best||0)+'   /   Power '+(run.temper||0)+'/5   /   Armor '+(run.plate||0)+'/4   /   Study '+(run.study||0)+'/4'+(run.ward?'   /   Ward ready':''),325,11,gold)
 mid(run.trial?'Leaving ends the challenge. Your campaign save is safe.':training?'Training builds are temporary.':'Progress saves after each cleared room.',303,11,muted)
 }else if(mode==='bench'){loadout()}else if(mode==='catalog'||mode==='codex'){
 arsenal(mode==='codex')
 }else if(mode==='help'){
 let lines=['WASD|Move','Mouse  /  Left click|Aim  /  Hold to fire','Right click|Core or blade ult   /   5 stamina','R  /  Space|Reload  /  Roll for 3 stamina','E|Take or buy gear. Walk through gates.','Tab  /  B|Equipment  /  Field Index','Esc|Pause or go back']
 lines.forEach((l,i)=>{let [a,b]=l.split('|');txt(a,115,79+i*28,13,gold);txt(b,289,79+i*28,13)})
 mid('Dodge rising spikes, arrow plates and lasers. Stone blocks shots.',290,12)
 mid('Loose coins give 1 gold each. Bags show their value.',314,12,red)
 }else{summary(save.history[0]);btn(run.trial?'MAIN MENU':'NEW RUN',220,mode==='fallen'?312:280,200,30,run.trial?back:newRun,true)}
}
function deathRecap(h){
 const place=h.arena?'Wave '+h.wave:'Floor '+h.floor+'   /   Room '+h.roomNumber
 fitText(h.name+'   /   '+(h.trial?h.trial.kind+'   /   ':'')+place,26,63,360,12,blue)
 txt(floor(h.time/60)+'m '+floor(h.time%60)+'s   /   '+h.seed,613,63,11,muted,'right')
 box(25,79,590,43,'#301b2b','#934657')
 txt('FATAL HIT',39,101,11,red)
 fitText(h.lastHit||'Dungeon hazard',143,101,453,17)
 const stats=[['KILLS',h.kills],['ENV. KILLS',h.environmentKills||0],['DAMAGE',floor(h.damage)],['GOLD',h.gold],['BEST STREAK',h.best||0]]
 stats.forEach(([k,v],i)=>{
 const x=25+i*119
 box(x,129,114,48)
 txt(k,x+57,142,10,muted,'center')
 txt(v,x+57,162,15,i===1?blue:gold,'center')
 })
 const w=h.favoriteWeapon,b=h.bossAttempt
 box(25,184,292,64);box(323,184,292,64)
 if(w)stamp(w.trophy!=null?trophy(w.trophy):part(w.i,w.j),33,192,48)
 txt('FAVORITE WEAPON',w?88:39,198,10,blue)
 fitText(w?w.name:'No attacks fired',w?88:39,217,218,13)
 if(w)txt(w.count+(w.i===12?' throw':' shot')+(w.count===1?'':'s'),88,235,10,muted)
 txt(b?'BOSS ATTEMPT':'LAST BOSS',336,198,10,blue)
 fitText(b?b.name:h.lastBoss||'No boss reached',336,217,262,13)
 if(b||h.lastBoss)txt(b?(b.rage?'Rage':'Phase 1')+'   /   '+b.left+'% total HP left':'Defeated',336,235,10,b?red:gold)
 const items=h.build.split(' / ')
 for(let i=0;i<3;i++)fitText(items.slice(i*5,i*5+5).join('  /  '),26,264+i*14,588,10,muted)
}
function summary(h){
 if(!h.win){deathRecap(h);return}
 mid(h.name||'Knight',62,13,blue)
 mid(h.trial?h.trial.kind+'   /   '+(h.win?'Victory':'Fallen'):h.arena?'Arena   /   Wave '+h.wave:(h.win?'Escaped':h.endless?'Endless':'Defeated')+'   /   Floor '+h.floor,90,22)
 mid('Seed   '+h.seed+'   ·   '+floor(h.time)+' seconds',125,13,muted)
 mid(h.kills+' kills   /   '+floor(h.damage)+' damage   /   '+h.gold+' gold',160,14,gold)
 mid('Best perfect streak   '+(h.best||0)+(h.trial?'    /    '+h.time.toFixed(2)+' s':''),179,10,blue)
 let p=h.build.split(' / ');for(let i=0;i<4;i++)fitText(p.slice(i*3,i*3+3).join('  /  '),65,192+i*20,510,12)
}
function create(){
 tex=this.textures.createCanvas('viewport',1280,720);c=tex.getContext();c.scale(2,2);c.imageSmoothingEnabled=false
 this.add.image(0,0,'viewport').setOrigin(0);canvas=this.game.canvas;createSetupFields();load()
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
 if(mode==="setup"&&e.code==="Tab"){e.preventDefault();nameField.focus();return}
 let k=e.code;if(['Tab','Space','Escape'].includes(k))e.preventDefault()
 if(e.repeat)return;keys[k]=true
 if(mode==='hall'&&hallTab===1&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k)){
 e.preventDefault();buddy=(buddy+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-2,ArrowDown:2})[k]+pets.length)%pets.length
 }
 else if(mode==='guide'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k)){
 e.preventDefault()
 if(k==='ArrowLeft'||k==='ArrowRight'){chapter=(chapter+chapters.length+(k==='ArrowLeft'?-1:1))%chapters.length;leaf=0}
 else{let n=chapters[chapter][1].length;leaf=(leaf+n+(k==='ArrowUp'?-1:1))%n}
 }
 else if(k==='Escape'&&mode!=='title')back()
 else if(k==='KeyB'&&mode==='guide')back()
 else if(k==='KeyB'&&['play','pause','title','bench'].includes(mode))openGuide(mode)
 else if(k==='KeyN'&&mode==='play'&&run.arena&&rooms[room].clear)startDraft()
 else if(k==='Tab'&&['play','bench','catalog'].includes(mode)){mode=mode==='play'?'bench':'play';held=false}
 else if(mode==='play'){if(training&&k==='KeyT'){
 let p=gear[slot],a=signature(p)
 if(a.disabled){msg(a.text);return}
 cast(a,hero,mouse,p);msg(p.name+'   /   '+elements[a.element]+' '+paths[a.form])
 }
 if(k==='KeyR')reload();if(k==='KeyE')interact()}
 }
}
function update(time,delta){
 let dt=min(delta*.001,.04);clock+=dt;ttl-=dt
 if(mode==='fortune')advanceFortune()
 else if(mode==='case'&&clock-caseStart>=3.6)finishCase()
 else if(mode==='play')tick(dt)
 buttons=[];menu();positionSetup()
 let {x,y}=mouse
 rect(x-6,y,13,1,white);rect(x,y-6,1,13,white);rect(x-1,y-1,3,3,red)
 tex.refresh()
}
Promise.all([document.fonts.load('700 20px Pixel'),document.fonts.load('10px Vault')]).finally(()=>new Phaser.Game({type:Phaser.AUTO,width:1280,height:720,pixelArt:true,scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},fps:{target:144},scene:{create,update},audio:{noAudio:true}}))





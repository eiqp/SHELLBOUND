// Base values at the first gate. All direct hits scale with the current room.
const blades=[
 {name:'Daybreak',damage:205,out:610,back:820,time:.46,flight:'Accelerating lance',passive:'Return strikes deal +75%',ult:'Dawn fracture',effect:'Splits the sky and shatters armor',power:960,waves:2},
 {name:'Cinderhook',damage:164,out:525,back:665,time:.58,flight:'Flaming crescent',passive:'Hits ignite nearby enemies',ult:'Phoenix descent',effect:'A firebird burns the entire room',power:840,waves:4},
 {name:'Rimefang',damage:112,out:475,back:620,time:.55,flight:'Three-way fan',passive:'Chill, then shatter for +60%',ult:'Absolute winter',effect:'Ice spires freeze the room',power:780,waves:3},
 {name:'Adder',damage:151,out:545,back:735,time:.56,flight:'Serpentine weave',passive:'Stack venom up to three times',ult:'Hydra bloom',effect:'Floods the room with venom',power:820,waves:5},
 {name:'Tidebinder',damage:182,out:490,back:660,time:.82,flight:'Whirlpool at cursor',passive:'Drag enemies into the blade',ult:'Crushing depth',effect:'Pulls enemies into a maelstrom',power:900,waves:3},
 {name:'Stormcall',damage:148,out:740,back:880,time:.49,flight:'Chain ricochet',passive:'Arc to the nearest foe for 65%',ult:'Thunderhead',effect:'Lightning stuns all enemies',power:920,waves:4},
 {name:'Sunwheel',damage:193,out:560,back:690,time:.86,flight:'Expanding orbit',passive:'Deflect shots on contact',ult:'Solar crown',effect:'Burns foes and shields for 2s',power:760,waves:2},
 {name:'Nightveil',damage:127,out:575,back:775,time:.51,flight:'Twin helix',passive:'Hits delay the next attack',ult:'Eclipse lattice',effect:'Shadow cuts silence all foes',power:880,waves:4},
 {name:'Bloodletter',damage:174,out:505,back:715,time:.62,flight:'Hunting curve',passive:'Double damage below 35% HP',ult:'Crimson pact',effect:'Drain foes and heal one heart',power:810,waves:3},
 {name:'Starfall',damage:232,out:450,back:590,time:.69,flight:'Meteor arc',passive:'Detonate at the turning point',ult:'Heavenfall',effect:'Meteor impacts blast foes back',power:1100,waves:2}
]
let storm=null,linksFX=[]
function throwKnife(a){
 if(hero.cd>0||shots.some(s=>s.blade))return
 let blade=run.blade,j=blade.j,b=blades[j]
 recordShot(blade);hero.cd=.32;hero.kick=.09
 for(let lane of j===2?[-1,0,1]:j===7?[-1,1]:[0]){
 let dir=a+(j===2?lane*.23:0)
 projectile(hero,dir,b.out,b.damage*powerAt()*(1+companionBuff('Striker'))*(random()<companionBuff('Hexer')?2:1),{blade,pierce:true,t:4,age:0,dir,lane,
 reach:clamp(dist(hero,mouse),55,b.out*.47),originX:hero.x,originY:hero.y})
 }
 tone(330+j*38,.18,'triangle',.05,110+j*22)
}
function returnKnife(s){
 let j=s.blade.j
 if(!s.returning){
 s.returning=true;s.used.clear()
 if(j===9){
 burst(s,'#b496ff',24,142)
 for(let e of foes)if(dist(s,e)<86)hit(e,s.d*.85)
 linksFX.push({x:s.x,y:s.y,age:0,shock:true})
 }
 }
 let a=angle(s,hero),speed=blades[j].back
 s.vx=cos(a)*speed;s.vy=sin(a)*speed
 if(dist(s,hero)<12)s.t=0
}
function steerKnife(s,dt){
 let j=s.blade.j,b=blades[j],t=s.age+=dt,f=t/b.time,a=s.dir
 if(s.returning||f>=1)return returnKnife(s)
 if(j===5||j===8){
 let target=foes.filter(e=>e.hp>0&&!s.used.has(e)).sort((a,b)=>dist(s,a)-dist(s,b))[0]
 if(target&&(j===8||s.used.size)){
 let turn=angle(s,target)-atan2(s.vy,s.vx),cap=j===5?PI:dt*8
 a=atan2(s.vy,s.vx)+clamp(atan2(sin(turn),cos(turn)),-cap,cap)
 }else a=atan2(s.vy,s.vx)
 s.vx=b.out*cos(a);s.vy=b.out*sin(a);return
 }
 // Follow an analytic path, with collision checks along every step.
 let x=t*b.out,y=0
 switch(j){
 case 0:x*=.65+.65*f;break
 case 1:y=-47*sin(PI*f);break
 case 3:y=19*sin(f*tau*2);break
 case 4:{
 let r=clamp((x-s.reach)/36,0,1),theta=(t-s.reach/b.out)*tau*2.6
 x=min(s.reach,x)+r*36*cos(theta);y=r*36*sin(theta);break}
 case 6:{
 let r=24+76*f
 x=r*cos(tau*f);y=r*sin(tau*f)
 s.originX=hero.x;s.originY=hero.y;break}
 case 7:y=s.lane*27*sin(f*PI*3);break
 case 9:x*=.68+.32*f;y=-64*4*f*(1-f);break
 }
 let X=s.originX+cos(a)*x-sin(a)*y,Y=s.originY+sin(a)*x+cos(a)*y
 // Follow the room boundary instead of cancelling a close-range orbit.
 if(j===6){X=clamp(X,38,602);Y=clamp(Y,50,316)}
 s.vx=(X-s.x)/dt;s.vy=(Y-s.y)/dt
}
function bladeAura(s){
 if(s.blade.j===4&&!training)for(let e of foes){
 let d=dist(e,s)
 if(d<105&&d>8){
 let pull=min(.9,(run.time-(s.lastPull??run.time))*(e.boss?1:5))
 e.x=clamp(e.x+(s.x-e.x)*pull,50,590);e.y=clamp(e.y+(s.y-e.y)*pull,62,304)
 }}
 s.lastPull=run.time
 if(s.blade.j===6)for(let q of shots)if(q.bad&&q.t>0&&dist(s,q)<24){
 q.bad=false;q.vx*=-1.6;q.vy*=-1.6;q.d=s.d*.65;q.t=1.2;q.used.clear();burst(q,gold)
 }
}
function knifeHit(s,e){
 let j=s.blade.j,bonus=j===0&&s.returning?1.75:j===2&&e.slow>0?1.6:j===8&&e.hp<e.max*.35?2:1
 hit(e,s.d*bonus)
 if(j===1)for(let u of foes)if(dist(u,e)<76){u.burn=3;u.burnOwner=null;u.scorch=3;burst(u,'#ff7247',5)}
 if(j===2)e.slow=2
 if(j===3){e.venom=min(3,(e.venom||0)+1);e.poisonOwner=null;e.poison=3}
 if(j===5){
 let u=foes.filter(o=>o.hp>0&&o!==e).sort((a,b)=>dist(e,a)-dist(e,b))[0]
 if(u){hit(u,s.d*.65);linksFX.push({x:e.x,y:e.y,toX:u.x,toY:u.y,age:0})}
 }
 if(j===7)e.cd=max(e.cd,e.boss?.48:1.45)
}
function unleash(p){
 let j=p.j,b=blades[j]
 storm={j,age:0,wave:0,scale:powerAt(),x:clamp(mouse.x,100,540),y:clamp(mouse.y,88,276),marks:[],origin:{x:hero.x,y:hero.y}}
 hero.inv=max(hero.inv,j===6?2:.36)
 tone(110+j*14,.6,'triangle',.09,840)
}
function bladeMagic(dt){
 for(let l of linksFX)l.age+=dt
 linksFX=linksFX.filter(l=>l.age<.32)
 for(let s of shots)if(s.blade&&(s.blade.j===4||s.blade.j===6))bladeAura(s)
 if(!storm)return
 let u=storm,j=u.j,b=blades[j]
 u.age+=dt
 if(u.age>=2.15){storm=null;return}
 if(u.wave>=b.waves||u.age<.42+u.wave*1.05/(b.waves-1))return
 u.wave++;shake=max(shake,2.8)
 tone(150+u.wave*55+j*13,.26,'triangle',.1,48)
 if(j===8&&u.wave===1&&foes.some(e=>e.hp>0))changeHealth(10)
 for(let e of foes){
 if(e.hp<=0||e.lock>0)continue
 u.marks.push({x:e.x,y:e.y,born:u.age})
 hit(e,b.power*u.scale/b.waves)
 if(e.hp<=0||e.lock>0)continue
 if(j===0)e.fracture=3
 if(j===1){e.scorch=4;e.burnOwner=null;e.burn=4}
 if(j===2){e.frozen=e.boss?.48:2.6;e.slow=4}
 if(j===3){e.poisonOwner=null;e.poison=5;e.venom=3}
 if(j===4||j===9){
 let a=angle(e,u),d=j===4?dist(e,u)*.52:-54
 e.x=clamp(e.x+d*cos(a),50,590);e.y=clamp(e.y+d*sin(a),62,304)
 }
 if(j===5)e.frozen=e.boss?.18:.8
 if(j===7)e.cd=max(e.cd,e.boss?1.15:3)
 }
}

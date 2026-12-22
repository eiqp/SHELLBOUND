// Loot belongs to the room, including after a checkpoint.
function spill(e){
 let piles=rooms[room].coins??=[]
 if(e.boss)supply(e,'coins',30)
 for(let j=0;j<(e.boss?5:1);j++){
 let a=e.phase+j*tau/5
 let p={x:clamp(e.x+cos(a)*(e.boss?25:4),49,591),y:clamp(e.y+sin(a)*(e.boss?25:4),62,303),age:0,value:1}
 for(let o of props)if(o.hp>0&&dist(o,p)<21)p.x=o.x+(p.x<o.x?-22:22)
 piles.push(safeLoot(p))
 }
}
function collect(dt){
 let piles=rooms[room].coins??[],total=0
 for(let j=piles.length-1;j>=0;j--){
 let p=piles[j];p.age+=dt
 if(p.age>.18&&dist(hero,p)<(run.pet===5?evolved(5)?170:90:18)){total+=p.bag?p.value:1;piles.splice(j,1);burst(p,gold,6)}
 }
 if(total){
 run.gold+=total;tone(960,.14,'triangle',.12,1740)
 fx.push({x:hero.x,y:hero.y-14,vx:0,vy:-35,t:.72,caption:'+'+total+' G'})
 invoke('collect',hero)
 if(rooms[room].clear)checkpoint()
 }
}
function drawCoins(){
 for(let p of rooms[room].coins||[]){
 if(p.bag){drawSupply(p);continue}
 let x=p.x,y=p.y-12*Math.abs(sin(min(1,p.age*3)*PI)),w=2+floor(3*Math.abs(sin(clock*4+x)))
 rect(x-6,p.y+4,12,2,ink);glow(x,y,15,'#ffac3566')
 coin(x,y,w)
 if(sin(clock*5+x)>.8){rect(x+3,y-9,1,5,white);rect(x+1,y-7,5,1,white)}
 }
}
// Each relic has a unique event, delivery and impact combination.
const events=['fire','reload','roll','alt','collect','hurt','kill','impact','enter','pulse']
const triggers=['Every sixth shot','On reload','On dodge','On ultimate','Every 5th coin pickup (half damage)','When hit','On kill','Every eighth hit','On room entry','Every 7 seconds']
const paths=['seeker','ricochet fan','returning axe','orbiting saw','falling spears','crossfire','spiral','piercing lance','reverse wave','twin helix','sentry','scatter mine']
const elements=['frost','ember','siphon','shock','gravity','gust','venom','silence','shatter','ward']
function signature(p){
 if(p.i===3&&p.j===0)return {disabled:true,text:'No passive'}
 let event=(p.cut+p.i*3)%10,element=(p.family+event*3+p.i*2)%10,form=(p.i+element*5+event*7)%12
 return {event,element,form,text:triggers[event]+' • '+elements[element]+' '+paths[form]}
}
let procTimers={},counts={},fields=[]
function invoke(event,point){
 if(!hero||hero.hp<=0)return
 let id=events.indexOf(event),n=counts[event]=(counts[event]||0)+1
 if((id===4&&n%5)||(id===0&&n%6)||(id===7&&n%8))return
 for(let p of gear){
 if(p.empty)continue
 let a=signature(p)
 if(a.disabled||a.event!==id||(procTimers[p.id]||0)>run.time)continue
 procTimers[p.id]=run.time+(id===4?12:id===5?1.5:2.4)
 let target=foes.filter(e=>e.hp>0).sort((a,b)=>dist(point,a)-dist(point,b))[0]||mouse
 cast(a,point,target,p,(id===4?2.5:5)*powerAt())
 }
}
function cast({form,element},point,target,p,power=5*powerAt()){
 let origin={x:point.x,y:point.y},dir=angle(point,target),damage=power
 let opts={relic:true,element,ammo:part(2,element*10+form%10),t:1.6}
 let launch=(a,speed=235,o={},from=origin)=>projectile(from,a,speed,damage,{...opts,...o})
 burst(point,'#'+pigments[element],6)
 switch(form){
 case 0:launch(dir,270,{home:true,pierce:true});break
 case 1:for(let k=-1;k<=1;k++)launch(dir+k*.42,280,{bounce:3});break
 case 2:launch(dir,320,{back:true,pierce:true,t:1.18});break
 case 3:launch(dir,1,{orbit:dir,pierce:true,t:2.1});break
 case 4:for(let k=-1;k<=1;k++)launch(PI/2,340,{pierce:true},{x:target.x+24*k,y:52});break
 case 5:for(let x of [43,597])launch(x===43?0:PI,360,{pierce:true},{x,y:target.y});break
 case 6:for(let k=0;k<5;k++)launch(dir+k*tau/5,220,{turn:1.8});break
 case 7:launch(dir,720,{pierce:true});shots.at(-1).d*=2;break
 case 8:for(let k=0;k<6;k++){let a=k*tau/6;launch(a+PI,215,{t:.54},{x:clamp(target.x+cos(a)*98,42,598),y:clamp(target.y+sin(a)*98,53,314)})}break
 case 9:for(let s of [-1,1])launch(dir,255,{wave:s,base:dir,pierce:true});break
 case 10:case 11:fields.push({...origin,opts,damage,life:form===10?3:1.3,mine:form===11,cd:.1});break
 }
}
function magic(dt){
 if((hero.pulse=(hero.pulse||0)+dt)>=7){hero.pulse=0;invoke('pulse',hero)}
 for(let f of fields){
 f.cd-=dt;f.life-=dt
 let target=foes.filter(e=>e.hp>0).sort((a,b)=>dist(f,a)-dist(f,b))[0]
 if(f.mine){
 if(f.life<=0||target&&dist(f,target)<46){
 for(let i=0;i<8;i++)projectile(f,tau*i/8,230,f.damage,{...f.opts,t:.48})
 f.life=0
 }
 }else if(target){
 f.aim=angle(f,target)
 if(f.cd<=0){projectile(f,f.aim,260,f.damage,f.opts);f.cd=.79}
 }
 }
 fields=fields.filter(f=>f.life>0)
}
function trajectory(s,dt){
 if(s.back&&s.t<.63){let a=angle(s,hero);s.vx=cos(a)*320;s.vy=sin(a)*320;if(dist(s,hero)<8)s.t=0}
 if(s.orbit!=null){s.orbit+=dt*6;s.vx=(hero.x+cos(s.orbit)*52-s.x)/dt;s.vy=(hero.y+sin(s.orbit)*52-s.y)/dt}
 if(s.wave){let a=s.base+s.wave*sin(s.t*15)*.62;s.vx=cos(a)*255;s.vy=sin(a)*255}
}
// Gravity groups enemies sideways. Never add velocity toward the knight.
function queueGravity(e,center){
 if(training||e.hp<=0||e===center)return
 const dx=e.x-hero.x,dy=e.y-hero.y,r=hypot(dx,dy)
 if(!r)return
 const offset=((center.y-e.y)*dx-(center.x-e.x)*dy)/r
 // Only the strongest pull applies, regardless of pellets or collision substeps.
 if(Math.abs(offset)>Math.abs(e.gravityOffset||0))e.gravityOffset=offset
}
function resolveGravity(dt){
 for(const e of foes){
 const offset=e.gravityOffset
 if(!offset)continue
 e.gravityOffset=0
 if(e.hp<=0)continue
 const x=e.x,y=e.y,r=dist(e,hero)
 if(!r)continue
 const move=clamp(offset*2,-42,42)*dt/r
 travel(e,(hero.y-y)*move,(x-hero.x)*move,enemyBox(e))
 // Wall sliding can remove one component of a sideways movement.
 if(dist(e,hero)<r){e.x=x;e.y=y}
 }
}
function enchant(s,e){
 if(!s.relic){invoke('impact',e);return}
 switch(s.element){
 case 0:e.slow=2.6;break
 case 1:e.burn=2;e.burnOwner=s.companion;break
 case 2:siphon(1.2);break
 case 3:for(let u of foes)if(u!==e&&dist(u,e)<105)hit(u,s.d*.6,false,false,s.companion);break
 case 4:for(let u of foes)if(dist(u,e)<150)queueGravity(u,e);break
 case 5:burst(e,'#b5fccc',5);break
 case 6:e.poison=4;e.poisonOwner=s.companion;break
 case 7:e.cd=max(e.cd,e.boss?.45:1.6);break
 case 8:for(let j=0;j<5;j++)projectile(e,tau*j/5,185,4*powerAt(),{relic:true,companion:s.companion,t:.34,used:new Set([e]),ammo:s.ammo});break
 case 9:hero.inv=max(hero.inv,.22);break
 }
}


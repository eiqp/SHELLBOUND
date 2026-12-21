// Thin existing rooms in place on load, without rebuilding broken crates or rolling loot.
function spaceTraps(t,i){
 let n=t.type==='Crypt'?4:['Shop','Boss','Secret','Gate'].includes(t.type)?2:3
 let options=t.devices,chosen=[],key=stage*31+i*17+(t.pattern||0)*7
 // One device per type. Use the midpoint of a laser's lane for spacing.
 let point=d=>d.kind==='laser'?{x:d.x,y:d.fromTop?105:267}:d
 while(chosen.length<n&&options.length){
 let d=options[key%options.length]
 if(chosen.length){
 const gap=a=>min(...chosen.map(b=>dist(point(a),point(b))))
 for(let other of options)if(gap(other)>gap(d))d=other
 }
 chosen.push(d);options=options.filter(o=>o.kind!==d.kind)
 }
 t.devices=chosen;t.layout=71
}
function fortify(t,i){
 const shape=(i+stage*3+t.pattern)%8,flip=shape%2
 buildCover(t,i)
 t.props.forEach((p,j)=>{
 let row=floor(j/3)
 p.x=[110,(row+shape)%2?286:354,530][j%3];p.y=row?245:120
 })
 const left=flip?464:176,high=!!(shape&2)
 t.devices=[
 {kind:'spikes',x:left,y:248,offset:(i*1.13)%3.1},
 {kind:'spikes',x:640-left,y:118,offset:(i*.7+1.75)%3.1},
 {kind:'plate',x:flip?130:510,y:flip?153:205,left:!!flip,ready:0},
 {kind:'laser',x:left,fromTop:false,offset:(i*.81)%3.4},
 {kind:'laser',x:640-left,fromTop:true,offset:(i*.81+2.2)%3.4},
 {kind:'saw',x:320,y:flip?226:143,offset:shape},
 {kind:'vent',x:high?358:280,y:high?210:157,offset:shape*.41},
 {kind:'crusher',x:flip?534:105,y:flip?157:160,offset:shape*.32},
 {kind:'crack',x:flip?234:392,y:165},
 ]
 if(i%4===1&&t.type==='Hall'&&t.props.length===6){
 // A volatile pair makes the blast radius and chain reaction visible.
 t.props[3].barrel=!t.props[3].golden
 t.props.push({x:110,y:209,barrel:true,hp:22})
 }
 if((i%3===1||stage>3)&&i<50)t.devices.push({kind:'vent',x:320,y:flip?113:253,offset:1.4})
 if(i%7===3)t.weather=['Thunder','Blizzard','Blackout'][(stage+floor(i/7))%3]
 spaceTraps(t,i)
 seatDevices(t)
 t.fires??=[]
}
function sawX(d){return d.x+sin(run.time*2.4+d.offset)*64}
// Sustained hazards share a cooldown per target so overlapping fire tiles
// and high refresh rates cannot multiply the damage. Arrows hit once.
function hazardStrike(e,amount,interval=.78){
 if(training||e.hp<=0||e.lock>0||interval&&run.time<e.hazardReady)return
 if(interval)e.hazardReady=run.time+interval
 hit(e,amount*basePower(),false,true)
}
function dangerZone(test,amount){
 if(!training)for(const e of foes)if(e.hp>0&&test(e))hazardStrike(e,amount)
}
function triggered(d,r){
 return dist(hero,d)<r||!training&&foes.some(e=>e.hp>0&&dist(e,d)<r)
}
function deviceDanger(d,dt){
 const p=trapPhase(d)
 switch(d.kind){
 case 'saw':{
 const blade={x:sawX(d),y:d.y}
 if(dist(blade,hero)<21)hurt(20,'Saw blade')
 dangerZone(e=>dist(blade,e)<12+e.r,55);break
 }
 case 'vent':if(p>-1.42){
 if(dist(hero,d)<32){hero.stamina=max(0,hero.stamina-dt*1.4);hurt(17,'Poison vent')}
 dangerZone(e=>dist(e,d)<32,38)
 }break
 case 'crusher':if(p>-.6){
 const inside=e=>Math.abs(e.x-d.x)<25&&Math.abs(e.y-d.y)<24
 if(inside(hero))hurt(29,'Crusher')
 dangerZone(inside,115)
 }break
 case 'crack':
 if((!d.at||run.time>d.at+4)&&triggered(d,21)){d.at=run.time+.72;tone(175,.25)}
 if(d.at&&run.time>=d.at&&run.time<d.at+2.6){
 dangerZone(e=>dist(e,d)<24,68)
 if(dist(hero,d)<24){hurt(23,'Collapsing floor');hero.stamina=max(0,hero.stamina-1.5);d.at-=2.6}
 }
 }
}
function deviceArt(d){
 let {x,y}=d,p=trapPhase(d)
 if(d.kind==='saw'){
 rect(x-68,y-2,136,5,ink);rect(x-66,y,132,1,'#786478')
 x=sawX(d);c.save();c.translate(x,y);c.rotate(clock*7)
 for(let j=0;j<10;j++){c.rotate(tau/10);facet(10,0,.8,6,4,'#c8bed2')}
 disk(0,0,10,'#505269');halo(0,0,9,white);disk(0,0,5,ink);disk(0,0,3,red);c.restore()
 }else if(d.kind==='vent'){
 box(x-12,y-8,24,16,ink,'#68855a')
 for(let k=-8;k<=8;k+=4)rect(x+k,y-5,2,10,'#80a06c')
 if(p>-2.25)halo(x,y,31,'#c7f366',1,.85)
 if(p>-1.42){
 glow(x,y,38,'#95ff2599')
 for(let i=0;i<12;i++)disk(x+sin(i*31+clock)*22,y+10-(clock*23+i*13)%37,4+i%4,'#a2ff564d')
 }
 }else if(d.kind==='crusher'){
 for(let a of [-1,1])for(let b of [-1,1]){
 rect(x+a*18-2,y+b*16,5,2,gold);rect(x+a*18,y+b*16-3,2,6,gold)}
 if(p>-1.65)box(x-18,y-16,36,32,'#ff493241',red)
 if(p>-.8){let h=clamp((-p-.6)*5,0,1)*74
 box(x-19,y-19-h,38,35,'#535268',ink);box(x-16,y-17-h,32,25,'#9994a3','#363443')
 for(let k=0;k<6;k++)rect(x-16+k*6,y+10-h,3,4,gold)}
 }else if(d.kind==='crack'){
 let age=run.time-d.at
 if(age>=0&&age<2.6){disk(x,y,19,ink);halo(x,y,19,red,1,.92);glow(x,y,17,'#eb472686')}
 else for(let k=0;k<7;k++){
 let a=k*2.4,col=age<0?red:'#171426'
 beam(x,y,x+cos(a)*10,y+sin(a)*10,col,2);beam(x+cos(a)*10,y+sin(a)*10,x+cos(a+.33)*17,y+sin(a+.33)*17,col)
 }
 }
}
function ignite(pos,travel=2){
 let t=rooms[room]
 if(t.fires.some(p=>dist(pos,p)<15)||t.fires.length>=26)return
 t.fires.push({x:pos.x,y:pos.y,born:run.time,travel})
}
function destruction(o){
 if(o.broken)return
 o.hp=0;breakCrate(o)
 if(!o.barrel)return
 blast(o,64*powerAt(),60,true);ignite(o)
 for(let other of props)if(other.hp>0&&dist(o,other)<77)destruction(other)
}
function environment(dt){
 let t=rooms[room]
 if(t.weather==='Thunder'&&!t.clear){
 if(!t.bolt||run.time>t.bolt.at+2.6)t.bolt={x:hero.x,y:hero.y,at:run.time+1.25}
 let b=t.bolt
 if(run.time>=b.at&&!b.struck){b.struck=true;if(dist(hero,b)<34)hurt(25,'Lightning');dangerZone(e=>dist(e,b)<34,95);burst(b,blue,16)}
 }
 for(let p of t.fires.slice()){
 let age=run.time-p.born
 if(age>3.2)continue
 if(age>.38){
 if(dist(hero,p)<19)hurt(15,'Barrel fire')
 dangerZone(e=>dist(e,p)<19,35)
 }
 if(age>.5)for(let o of props)if(o.hp>0&&dist(o,p)<30)destruction(o)
 if(age>.58&&p.travel&&!p.spread){
 p.spread=true
 for(let a of [0,PI/2,PI,PI*1.5]){
 let n={x:p.x+cos(a)*24,y:p.y+sin(a)*24}
 if(n.x>49&&n.x<590&&n.y>58&&n.y<310&&!t.walls.some(w=>intersects(n.x,n.y,w)))ignite(n,p.travel-1)
 }}
 }
 t.fires=t.fires.filter(p=>run.time-p.born<3.2)
}
function atmosphere(t){
 for(let p of t.fires){
 glow(p.x,p.y,24,'#ff511b88')
 for(let j=-2;j<=2;j++)facet(p.x+j*4,p.y,-1.5+sin(clock*7+j)*.3,10+7*sin(j*7+clock*10),4,j%2?gold:red)
 }
 if(!t.weather||t.clear)return
 if(t.weather==='Blizzard')for(let i=0;i<86;i++){
 let x=40+(i*91+clock*138)%550,y=50+(i*47+clock*76)%255
 beam(x,y,x+8,y+4,'#c4edff9e')
 }
 if(t.weather==='Blackout'){
 let g=c.createRadialGradient(hero.x,hero.y,51,hero.x,hero.y,188)
 g.addColorStop(0,'transparent');g.addColorStop(1,'#07061ad8');rect(0,32,640,299,g)
 }
 if(t.bolt){
 let b=t.bolt,d=run.time-b.at
 if(d<0){halo(b.x,b.y,34,blue,2);halo(b.x,b.y,-27*d,white)}
 if(d>=0&&d<.27)fork(b.x-50,40,b.x,b.y,floor(clock*10),blue)
 }
 txt(t.weather.toUpperCase(),54,59,10,white)
}

// Local rectangles in a flank. Mirroring and pairing preserves the centre
// crossing and the two perimeter routes, even with all crates intact.
const stonePlans=[
 [[164,100,188,198],[188,100,252,124]],
 [[142,145,252,169],[186,169,210,232]],
 [[142,102,166,162],[166,138,226,162],[226,138,250,214]],
 [[144,108,214,132],[190,132,214,180],[144,222,248,246]],
 [[142,120,254,144],[142,144,166,196],[230,144,254,196]],
 [[145,110,169,148],[169,124,198,148],[198,124,222,182],[222,158,254,182]],
 [[160,108,188,136],[160,198,188,226],[188,198,252,226]],
 [[140,171,252,195],[182,112,210,171],[182,195,210,251]],
 [[142,113,166,216],[166,192,213,216],[230,104,254,145]],
 [[145,111,249,135],[187,135,211,210],[151,210,247,234]],
 [[152,108,176,159],[176,135,237,159],[213,159,237,203],[161,203,213,227]],
 [[144,104,176,136],[218,161,250,193],[144,218,176,250]],
 [[142,107,166,248],[166,107,224,131],[166,224,224,248]],
 [[142,131,205,155],[181,155,205,201],[181,201,252,225]],
 [[144,109,168,212],[224,162,248,262]],
 [[142,109,242,133],[218,133,242,175],[142,221,242,245],[142,179,166,221]]
]
function buildCover(t,i){
 const id=i+stage*61,flip=(id+t.pattern)%2
 const calm=t.host!=null||training||['Shop','Boss','Secret'].includes(t.type)
 t.walls=[]
 for(let side=0;side<2;side++){
 let index=(id*(side?11:7)+t.pattern*(side?4:2)+side*5+floor(id/16))%stonePlans.length
 let plan=stonePlans[index],reverse=(side===flip)
 if(t.type==='Crypt'&&side)plan=[[[148,103,248,127]],[[155,103,180,151],[180,103,247,127]]][flip]
 if(calm)plan=[[[144,105,250,129]],[[144,108,204,132],[204,108,230,149]],[[149,100,179,133],[221,100,251,133]],[[151,112,244,137],[182,100,212,112]]][(index+side)%4]
 if(t.type==='Gate'&&i===0&&stage===0&&!training)plan=stonePlans[0]
 for(let [x,y,X,Y] of plan){
 y=max(102,y);Y=min(264,Y)
 let u=(x+X)/2,v=(y+Y)/2
 t.walls.push({x:side?640-u:u,y:reverse?366-v:v,w:(X-x)/2,h:(Y-y)/2,style:(stage+index)%4})
 }
 }
}
function seatDevices(t){
 const blocked=(x,y)=>t.walls.some(w=>intersects(x,y,w,11))||t.props.some(p=>p.hp>0&&Math.abs(x-p.x)<23&&Math.abs(y-p.y)<24)
 for(let d of t.devices){
 if(d.kind==='laser'||d.kind==='saw'||!blocked(d.x,d.y))continue
 let best=Infinity,spot
 for(let x=129;x<=515;x+=12)for(let y=104;y<=263;y+=12){
 if(Math.abs(x-320)<38||blocked(x,y)||t.devices.some(o=>o!==d&&dist(o,{x,y})<40))continue
 let cost=hypot(x-d.x,y-d.y)
 if(cost<best){best=cost;spot={x,y}}
 }
 if(spot)Object.assign(d,spot)
 }
}

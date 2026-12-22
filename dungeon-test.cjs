const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 console.log(await p.evaluate(`(()=>{
 function check(v,n){if(!v)throw Error(n)}
 seed='HALLS';start()
 let total=0,exits=0,plans=new Set()
 checkpoint=()=>{}
 for(stage=0;stage<50;stage++){
 buildFloor()
 for(let i=0;i<rooms.length;i++){
 let t=rooms[i];room=i;props=t.props
 let blocks=obstacles()
 check(t.devices.length===(t.host!=null?2:t.type==='Crypt'?4:['Shop','Boss','Secret','Gate'].includes(t.type)?2:3)&&new Set(t.devices.map(d=>d.kind)).size===t.devices.length&&t.walls.length>=2,'layout')
 // Main aisle and perimeter paths from all four approaches.
 for(let a of [75,294])for(let x=60;x<583;x+=5)check(!blockedBody(x,a,knightBox,blocks),'aisle '+i)
 for(let x of [72,320,564])for(let y=68;y<=302;y+=4)check(!blockedBody(x,y,knightBox,blocks),'lane '+i+' '+x+' '+y)
 for(let j=0;j<t.exits.length;j++){
 if(t.exits[j]===-1)continue
 let d=doorPoint(j),s=doorSide(j)
 let pos={x:d.x+[32,-32,0,0][s],y:d.y+[0,0,32,-32][s]}
 check(!blockedBody(pos.x,pos.y,knightBox,blocks),'gate landing '+i+' '+j)
 travel(pos,[-80,80,0,0][s],[0,0,-80,80][s],knightBox,blocks)
 check(dist(pos,d)<=27&&!blockedBody(pos.x,pos.y,knightBox,blocks),'gate travel')
 exits++
 }
 if(t.type==='Hall')plans.add(JSON.stringify(t.walls.map(({x,y,w,h})=>[x,y,w,h])))
 if(t.type==='Crypt')check(!t.walls.some(o=>intersects(428,184,o,18)),'case')
 for(let p of t.props)check(!t.walls.some(o=>intersects(p.x,p.y,o,13)),'crate overlaps wall')
 for(let o of blocks){
 let q={x:o.x,y:o.y<183?75:294}
 travel(q,0,o.y<183?130:-130,knightBox,blocks)
 check(!blockedBody(q.x,q.y,knightBox,blocks)&&Math.abs(q.y-o.y)>=o.h+contactBox(knightBox,o).bottom,'vertical collision')
 }
 total++
 }}
 stage=0;buildFloor();enter(0);let t=rooms[0]
 let wall=t.walls[0],crate=props[wall.y<183?0:3]
 Object.assign(hero,{x:60,y:crate.y});travel(hero,200,0)
 check(hero.x===crate.x-containerBox(crate).w-crateBody.right,'crate side')
 crate.hp=0;travel(hero,200,0)
 check(hero.x===wall.x-wall.w-18,'solid wall')
 shots=[];projectile(hero,0,600,1e6);bullets(.04);check(!shots.length,'blocked shot')
 let devices=rooms.flatMap(t=>t.devices)
 let spike={...devices.find(d=>d.kind==='spikes'),x:320,y:175}
 let plate={...devices.find(d=>d.kind==='plate'),x:130,y:155,left:true}
 let laser={...devices.find(d=>d.kind==='laser'),x:t.walls[0].x,fromTop:t.walls[0].y>183}
 function place(x,y){Object.assign(hero,{x,y,hp:100,inv:0});check(!blockedBody(x,y),'trap blocked')}
 t.devices=[spike];run.time=3.6-spike.offset;place(spike.x,spike.y-10);updateDevices();check(hero.hp<100,'spike')
 t.devices=[laser];run.time=4.5-laser.offset;place(laser.x,laser.fromTop?110:242);updateDevices();check(hero.hp<100,'laser')
 place(laser.x,laser.fromTop?294:74);updateDevices();check(hero.hp===100,'laser blocked')
 shots=[];t.devices=[plate];place(plate.x,plate.y);updateDevices();check(plate.fireAt>run.time&&!shots.length,'plate delay')
 run.time+=.55;updateDevices();check(shots.some(s=>s.arrow),'arrow')
 for(let k=0;k<120;k++)bullets(1/60)
 check(hero.hp<100,'arrow hit')
 fortify(t,0);run.time=3.3
 hero.x=85;hero.y=183;hero.hp=100;hero.inv=20;shots=[];fx=[];foes=[];t.clear=true
 world()
 check(plans.size>50,'wall variety');return {total,exits,plans:plans.size}
 })()`))
 await p.waitForTimeout(80)
 await p.screenshot({path:'Dungeon.png'})
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,400));process.exitCode=1})


const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage()
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 const frames=await p.evaluate(`(()=>{
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const snap=()=>{world();return c.canvas.toDataURL().split(',')[1]}
 seed='BRASS';start()
 for(stage=0;stage<50;stage++){
 buildFloor();enter(49)
 const e=foes[0],old=1600*basePower()*(1+.004*stage)
 check(e.hp>=old*2.49,'health '+stage)
 hit(e,1e7);check(e.rage&&!shatter,'rage')
 e.lock=0;hit(e,1e7)
 check(shatter&&shatter.art.width===80,'fall '+stage)
 for(let t of [.2,.44,.95]){run.time=shatter.start+t;fallingGuardian()}
 run.time+=.5;tickRoomArt(.01);check(!shatter,'cleanup')
 }
 for(let secret of [1,2]){guardianFall({secret,x:220,y:140});fallingGuardian()}
 stage=0;buildFloor();enter(49)
 const boss=foes[0]
 Object.assign(boss,{x:405,y:158})
 hit(boss,1e7);boss.lock=0;barrage(boss);hit(boss,1e7)
 foes=[];clearRoom();run.time+=.43
 check(shots.some(s=>s.resolving),'lingering volley')
 const death=snap()
 enter(0)
 check(!shatter,'room reset')
 rooms[room].walls=[];rooms[room].devices=[];props=[];foes=[];rooms[room].clear=true
 hero.hp=30
 let tones=[],normal=tone;tone=(...args)=>tones.push(args[0])
 tickRoomArt(.01);check(tones[0]===108&&heartPulse===1,'pulse')
 tickRoomArt(.16);check(tones.includes(88),'double beat')
 hero.hp=35;tickRoomArt(.016);check(!heartPulse&&!secondBeat,'recovery')
 tone=normal
 keys.KeyD=true;held=true;mouse={x:535,y:125}
 for(let i=0;i<115;i++)tick(1/60)
 keys.KeyD=false;held=false
 check(prints.length>=10&&brass.length>4&&brass.some(p=>p.bounces===3),'walking and casings')
 loot=[1,45,70,85,95,100].map((j,i)=>({p:j===100?part(12,0):part(0,j),x:95+i*88,y:122,price:0}))
 hero.hp=15;tickRoomArt(.01)
 const floorShot=snap()
 run.time+=5;tickRoomArt(.01);check(!prints.length&&brass.length,'fading')
 for(let i=0;i<120;i++)ejectRound(i)
 check(brass.length===96,'limit')
 enter(1);check(!brass.length&&!prints.length,'clean room')
 return [floorShot,death]
 })()`)
 frames.forEach((s,i)=>fs.writeFileSync(i?'GuardianFall.png':'RoomEffects.png',Buffer.from(s,'base64')))
 console.log('All 50 guardians, secret bosses, last volley, pulse, steps, shell physics and cleanup passed')
 }finally{await b.close()}
})()

const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 console.log(await p.evaluate(`(()=>{
 function check(ok,m){if(!ok)throw Error(m)}
 seed='EMBER';start()
 const t=rooms[room],base=foes[0]
 t.walls=[];props=[];t.weather='';hero.x=80;hero.y=110
 function dummy(hp=1){
 const e={...base,elite:0,x:300,y:180,hp,max:hp}
 foes=[e];return e
 }
 for(const kind of ['spikes','laser','vent','crusher','saw','crack','plate','fire','thunder','blast']){
 const e=dummy(),n=run.kills,coins=t.coins.length
 const d={kind,x:300,y:180,fromTop:true,offset:kind==='laser'?4.6:kind==='saw'?0:3.7,ready:0,left:true}
 run.time=0;t.devices=[d]
 if(kind==='fire'){ignite(e,0);run.time=.6;environment(0);t.fires=[]}
 else if(kind==='thunder'){t.weather='Thunder';t.bolt={x:300,y:180,at:0};environment(0);t.weather=''}
 else if(kind==='blast')destruction({x:300,y:180,barrel:true,hp:1})
 else{
 updateDevices()
 if(kind==='crack'||kind==='plate'){run.time=.8;updateDevices();bullets(.7)}
 }
 check(!e.hp&&run.kills===n+1&&run.environmentKills===n+1&&t.coins.length===coins+1,kind+' credit')
 }
 const e=dummy(200)
 run.time=1;t.devices=[{kind:'laser',x:300,offset:3.6,fromTop:true}]
 t.walls=[{x:300,y:110,w:30,h:10}]
 updateDevices();check(e.hp===200,'cover')
 t.walls=[];updateDevices();updateDevices();check(e.hp===140,'cooldown')
 projectile(hero,0,0,50,{bad:false,arrow:true})
 hero.inv=0;bullets(.01);check(hero.hp===100,'reflected arrow')
 shoot();check(run.favoriteWeapon.count===1,'weapon')
 checkpoint(true);resume();check(run.environmentKills===10,'resume')
 const shooter=foes[0],name=foeName(shooter)
 projectile(shooter,0,0,99,{bad:true});foes=[];hero.inv=0;hero.hp=5
 Object.assign(shots.at(-1),{x:hero.x,y:hero.y})
 bullets(.01);check(run.lastHit===name+' / projectile','shooter '+run.lastHit+' '+name)
 finish(false);menu()
 start();wield(part(12,1));shoot();check(run.favoriteWeapon.i===12,'blade')
 hero.inv=0;hero.hp=5;run.ward=true;hurt(99,'Spike bed');tick(.01);check(hero.hp>0&&mode==='play','ward')
 start()
 const victim=foes[0];foes=[victim];victim.hp=1
 hazardStrike(victim,90);tick(.01)
 check(rooms[room].clear&&run.environmentKills===1,'environmental room clear')
 enter(49);const boss=foes[0]
 shoot();hazardStrike(boss,99999);check(boss.rage&&run.environmentKills===1,'rage')
 boss.lock=0;hit(boss,boss.max*.75)
 hero.inv=0;hero.hp=5;hurt(99,foeName(boss)+' / projectile');tick(.01)
 check(mode==='fallen'&&save.history[0].bossAttempt.left===10,'boss recap')
 logIndex=0;mode='recap';menu();back();check(mode==='hall','history')
 mode='fallen';menu()
 return '10 hazards, cover, drops, cooldowns, resume, fatal hit, weapons, ward, boss, history passed'
 })()`))
 await p.waitForTimeout(350)
 await p.screenshot({path:'DeathRecap.png'})
 if(errors.length)throw Error(errors.join(' / '))
 }finally{await b.close()}
})()


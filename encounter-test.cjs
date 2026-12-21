const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage()
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 const result=await p.evaluate(`(()=>{
 const check=(ok,name)=>{if(!ok)throw Error(name)}
 const original=save
 save={pets:[0,1,5,6,7,10],bond:[5,7,0,0,0,100,12,4,0,0,50],favorite:5}
 migrateRoster();check([0,5,6,10].every(mature)&&!mature(1)&&!mature(7),'legacy awakenings')
 save=original;save.favorite=0
 seed='FRIEND';start()
 let count=0,spawn=null
 for(let n=0;n<5000;n++){
 run.seed='PET'+n
 const t=rooms[0];t.strayChecked=false;delete t.stray
 const before=rng;placeStray()
 check(before===rng,'seed changed')
 if(t.stray){
 count++;check(!blockedBody(t.stray.x,t.stray.y)&&t.stray.id!==0,'spawn')
 if(!spawn)spawn=run.seed
 }
 }
 check(count>100&&count<200,'rate '+count)
 seed=spawn;start()
 const p=rooms[0].stray
 check(!!p,'deterministic encounter')
 befriend();check(save.pets.length===1,'distant E')
 Object.assign(hero,{x:p.x+31,y:p.y+12});friend.x=hero.x+18;friend.y=hero.y-22;world()
 const png=c.canvas.toDataURL().split(',')[1]
 interact()
 check(save.pets.includes(p.id)&&save.pets.length===2&&run.pet===0&&run.starter===0&&save.favorite===0&&!rooms[0].stray,'collection')
 resume();check(!rooms[0].stray&&save.pets.includes(p.id),'checkpoint replay')
 seed='ASSISTS';start()
 const base=foes[0]
 const enemy=()=>({...base,x:280,y:175,hp:10,max:10,elite:0})
 let e=enemy()
 hit(e,10);hit(enemy(),10,false,false,0)
 e=enemy();hit(e,1,false,false,0);hit(e,20,false,true)
 e=enemy();hit(e,1);hit(e,10,false,false,p.id)
 e=enemy();hit(e,1,false,false,0);hit({...e},10)
 check(run.assists===0,'solo, environmental, wrong companion, copied actor')
 run.pet=p.id;e=enemy();hit(e,1);hit(e,20,false,false,p.id);run.pet=0
 check(run.assists===0,'non starter')
 e=enemy();hit(e,1,false,false,0);hit(e,1);hit(e,10,false,true);hit(e,100)
 check(run.assists===1,'one credit per kill')
 start();check(run.assists===0,'new run')
 rooms[0].walls=[];props=[];shots=[]
 e=enemy();foes=[e]
 projectile(e,0,0,4,{relic:true,companion:0,element:1})
 bullets(.01);enemies(.1);hit(e,20,false,true)
 check(!run.assists,'pet burn counted as player')
 shots=[];e=enemy();foes=[e];hit(e,4)
 projectile(e,0,0,6,{relic:true,companion:0,element:1})
 bullets(.01);check(run.assists===1,'pet final hit '+JSON.stringify([e.hp,contributors.get(e),run.starter,run.pet,run.assists,e.r,shots.length,save.awakened]))
 e=enemy();foes=[e];enchant({relic:true,companion:0,element:3,d:4},enemy());hit(e,10)
 check(run.assists===2,'chain')
 e=enemy();foes=[e];blast({...e,companion:0},2,50);hit(e,20)
 check(run.assists===3,'blast')
 for(let n=0;n<6;n++){e=enemy();hit(e,1,false,false,0);hit(e,20)}
 check(run.assists===9&&!mature(0),'nine')
 checkpoint(true);resume();check(run.assists===9&&run.starter===0,'resume')
 enter(49);e=foes[0];hit(e,1,false,false,0);hit(e,1e6)
 check(e.rage&&run.assists===9,'first bar')
 e.lock=0;hit(e,1e6);check(mature(0)&&run.assists===10,'tenth')
 start();check(evolved(0)&&run.starter===-1,'permanent')
 arenaChoice=true;start();check(run.starter===-1&&!rooms[0].stray,'arena')
 return {png,count,spawn}
 })()`)
 fs.writeFileSync('CompanionEncounter.png',Buffer.from(result.png,'base64'))
 await p.reload();await p.waitForFunction('ready')
 if(!await p.evaluate('mature(0)&&save.pets.length===2&&save.favorite===0'))throw Error('persistence')
 console.log(result.count+' / 5000 encounters, seed '+result.spawn+', collection, migration, assist attribution, awakening and reload passed')
 }finally{await b.close()}
})()

const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const page=await browser.newPage()
 await page.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await page.waitForFunction('ready')
 const result=await page.evaluate(`(()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)}
 let sheet=document.createElement('canvas');sheet.width=1024;sheet.height=1440
 let ctx=sheet.getContext('2d'),pathsSeen=new Set(),hits=[]
 seed='BLADE';checkpoint=()=>{}
 for(let j=0;j<10;j++){
 pendingBlade=j;start();props=[];hazards=[];shots=[];foes=[];hero.x=222;hero.y=188;mouse={x:474,y:188}
 shoot()
 let trail=[]
 for(let n=0;n<210;n++){
 bullets(1/120)
 if(n%8===0&&shots[0])trail.push([Math.round(shots[0].x),Math.round(shots[0].y)])
 if(n===31)world()
 }
 pathsSeen.add(JSON.stringify(trail));check(shots.length===0,'return '+j)
 // Isolate the passive from gear triggers and active spells.
 const dummy=(x,hp=2000)=>({x,y:188,cd:0,slow:0,hp,max:2000,r:9})
 let target=dummy(300),other=dummy(355),s={blade:run.blade,d:100,x:300,y:188}
 foes=[target,other]
 if(j===0)s.returning=true
 if(j===2)target.slow=1
 if(j===8)target.hp=600
 knifeHit(s,target)
 if(j===0)check(target.hp===1825,'return bonus')
 if(j===1)check(other.scorch===3,'splash burn')
 if(j===2)check(target.hp===1840,'shatter')
 if(j===3){for(let i=0;i<4;i++)knifeHit(s,target);check(target.venom===3,'venom cap')}
 if(j===4){s.lastPull=run.time-.04;bladeAura(s);check(other.x<355,'vortex pull')}
 if(j===5)check(other.hp===1935,'arc damage')
 if(j===6){projectile(s,0,150,10,{bad:true});bladeAura(s);check(!shots[0].bad&&shots[0].vx<0,'reflection')}
 if(j===7)check(target.cd>1,'silence')
 if(j===8)check(target.hp===400,'execute')
 if(j===9){s.used=new Set();returnKnife(s);check(other.hp===1915,'detonation')}
 enter(49);hero.x=145;mouse={x:410,y:170};props=[];hazards=[];shots=[];hero.inv=20
 let e=foes[0],hp=e.hp
 shoot(true)
 for(let k=0;k<135;k++){
 bladeMagic(1/60)
 if(k%5===0)world()
 if(k===47)ctx.drawImage(c.canvas,j%2*512,Math.floor(j/2)*288,512,288)
 }
 hits.push(Math.round(hp-e.hp))
 check(!storm&&hp-e.hp>=blades[j].power*powerAt()-.01,'ult '+j)
 hit(e,e.hp+1);check(e.rage,'rage '+j)
 e.lock=0;hero.alt=0;shoot(true)
 for(let k=0;k<140;k++)bladeMagic(1/60)
 check(e.hp<e.max&&hero.stamina===0,'rage dmg '+j)
 enter(1);hero.alt=0;hero.stamina=10;shoot(true)
 for(let k=0;k<130;k++)tick(1/60)
 check(rooms[1].clear&&!storm,'mob clear '+j)
 }
 check(pathsSeen.size===10,'throw paths')
 return {png:sheet.toDataURL(),hits}
 })()`)
 require('fs').writeFileSync('Ultimates.png',Buffer.from(result.png.split(',')[1],'base64'))
 console.log('Trajectories, returns, damage waves, rage and room clears passed',result.hits)
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,450));process.exitCode=1})

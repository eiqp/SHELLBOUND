const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 let png=await p.evaluate(`(()=>{
 function check(ok,s){if(!ok)throw Error(s)}
 let ticks=kind=>fx.filter(p=>p.kind===kind)
 seed='CLARITY';start()
 let e=foes[0],hp=e.hp
 hit(e,10000);check(ticks('hit')[0].amount===-hp,'overkill')
 hero.hp=95;changeHealth(10);changeHealth(10)
 check(ticks('heal').length===1&&ticks('heal')[0].amount===5,'healing cap')
 fx=[];hero.hp=80;hero.healing=4.99;siphon(1)
 check(ticks('heal')[0].amount===5,'siphon')
 survival(120);check(hero.hp>0,'stable health')
 enter(49);hit(foes[0],1e7);hit(foes[0],1000)
 check(ticks('hit').length===1,'rage shield')
 enter(1);hero.x=208;hero.y=191;hero.inv=0;hero.hp=80
 props=[];hazards=[];shots=[];foes.length=3
 foes.forEach((u,i)=>Object.assign(u,{x:320+i*85,y:182+(i%2)*53,cd:3}))
 hurt(9);hurt(9);check(ticks('hurt').length===1,'invulnerability')
 supply(hero,'heart');collectSupplies(.3);check(ticks('heal')[0].amount===10,'heart pickup')
 supply(hero,'coins',12);collect(.3)
 hit(foes[0],35);hit(foes[0],20)
 check(ticks('hit').length===1&&ticks('hit')[0].amount===-55,'multi-hit')
 for(let i=0;i<24;i++)hit(foes[1],.5,true)
 check(ticks('dot').length===1&&ticks('dot')[0].amount===-12,'periodic')
 hit(foes[2],72)
 // New combat hits may legitimately create other numbers during the wait.
 const originalTicks=fx.filter(p=>p.target)
 for(let i=0;i<13;i++)tick(1/60)
 world();let png=c.canvas.toDataURL()
 for(let i=0;i<65;i++)tick(1/60)
 check(originalTicks.length>0&&originalTicks.every(p=>!fx.includes(p)),'expiry')
 return png
 })()`)
 require('fs').writeFileSync('CombatText.png',Buffer.from(png.split(',')[1],'base64'))
 console.log('Combat text checks passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,450));process.exitCode=1})

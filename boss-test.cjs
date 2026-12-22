const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await browser.newPage()
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 const result=await p.evaluate(`(()=>{
 seed='BOSS';start()
 for(stage=0;stage<50;stage++){
 buildFloor();enter(49);let boss=foes[0]
 let normal=boss.hp
 hit(boss,1e7);if(!boss.rage||boss.hp+normal<5*(390+stage*55))throw Error('rage health')
 hit(boss,1e7);if(!boss.hp)throw Error('rage bypass')
 }
 stage=0;buildFloor();enter(49)
 let boss=foes[0];props=[];hazards=[];hero.inv=999;held=true
 for(let i=0;i<60*120&&boss.hp>0;i++){
 mouse={x:boss.x,y:boss.y};tick(1/60)
 }
 return {seconds:run.time,hp:boss.hp,kills:run.kills}
 })()`)
 console.log(result);assert(result.hp<=0&&result.kills===1)
 }finally{await browser.close()}
})()

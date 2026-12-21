const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 await page.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await page.waitForFunction('ready')
 console.log(await page.evaluate(`(()=>{
 const check=(ok,n)=>{if(!ok)throw Error(n)}
 seed='LANTERN';start();let t=rooms[0],devices=rooms.flatMap(t=>t.devices)
 for(let kind of ['crusher','saw','vent','crack']){
 let d=devices.find(o=>o.kind===kind);run.time=3.55-(d.offset||0)
 hero.x=kind==='saw'?sawX(d):d.x;hero.y=d.y;hero.hp=100;hero.inv=0
 deviceDanger(d,.016);if(kind==='crack'){run.time+=1;deviceDanger(d,.016)}
 check(hero.hp<100,kind)
 }
 hero.hp=100;hero.inv=0;t.weather='Thunder';environment(.016);run.time+=1.4;environment(.016);check(hero.hp<100,'lightning')
 let speed=stats().speed;t.weather='Blizzard';check(speed>stats().speed,'snow')
 t.weather='Blackout';world()
 let bad=[]
 c.font='11px Vault,Pixel,monospace'
 for(let [title,items] of chapters.slice(0,6)){
 for(let [name,a,b] of items){
 for(let text of [a,b]){
 let line='',n=1
 for(let w of text.split(' ')){if(c.measureText(line+w).width>246){n++;line=''}line+=w+' '}
 if(n>5)bad.push([title,name,n])
 }
 }}
 for(let i=0;i<50;i++){let p=trophy(i);check(icon(p).width===64,'badge '+i)}
 stage=1;buildFloor();rooms[60].clear=false;rooms[60].awakened=2;enter(60,3)
 check(foes[0].secret===2,'glass');world();shots=[];rareAttack(foes[0]);check(shots.length===12,'glass attack')
 check(!bad.length,'overflow '+bad);return {bad}
 })()`))
 await page.waitForTimeout(240);await page.screenshot({path:'GlassRegent.png'})
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,360));process.exitCode=1})

const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 let errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 await p.evaluate(`(()=>{
 function check(a,m){if(!a)throw Error(m)}
 start()
 let t=rooms[0];t.clear=true;hero.hunger=0;hero.starve=9;t.supplies.push({kind:'food',x:240,y:180});t.coins.push({x:hero.x,y:hero.y,value:7,age:1});checkpoint()
 resume();check(!('hunger' in hero)&&!rooms[0].supplies.length,'migration')
 collect(.3);check(run.gold===1,'legacy coin')
 for(let i=0;i<100;i++){
 spill({...hero,phase:0});collect(.3);check(run.gold===i+2,'coin')
 }
 supply(hero,'coins',15);collect(.3);check(run.gold===116,'bag')
 gear=gear.map(p=>({...p,empty:true}));gear[0]=part(0,4)
 counts={};shots=[];fields=[]
 for(let k=0;k<5;k++)invoke('collect',hero)
 check(procTimers[gear[0].id]===run.time+12,'coin cooldown')
 check((shots[0]?.d??fields[0]?.damage)===2.5*powerAt(),'coin passive power')
 let health=hero.hp;survival(600);check(hero.hp===health,'health')
 for(let id of residents){
 rect(0,0,640,360,ink);residentSprite(id,160,210,3);let a=c.canvas.toDataURL()
 clock+=.63;rect(0,0,640,360,ink);residentSprite(id,160,210,3);check(a!==c.canvas.toDataURL(),id)
 }
 start();enter(61);run.gold=50
 })()`)
 for(let [name,expr] of Object.entries({Dealer:'hero.x=240;hero.y=152',Fortune:"hero.x=320;hero.y=145;interact()",FortuneSpin:"buyDeal(0);fortune.start=clock-1.55",FortuneWin:"fortune.start=clock-2.89",Market:"fortune.start=clock-5;advanceFortune();enter(62);hero.x=320;hero.y=145;interact()",Residents:"save.keeper=save.smith=true;openHall(0);hallView=2",Altar:"enter(65);hero.x=260;hero.y=190"})){
 await p.evaluate(expr);await p.waitForTimeout(240)
 await p.screenshot({path:name+'.png'})
 }
 if(errors.length)throw Error(errors[0])
 console.log('Coins, bags, legacy saves, health and all six animations passed')
}finally{await b.close()}
})()


const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
let errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
await p.waitForFunction('ready')
console.log(await p.evaluate(`(()=>{
function check(ok,s){if(!ok)throw Error(s)}
function visit(n){enter(n,3);hero.x=320;hero.y=165;interact();check(mode==='deal','talk');menu()}
start();visit(64);trade(0);check(!run.temper&&!run.gold,'funds')
run.gold=150;let dmg=stats().dmg;trade(0);trade(1);check(run.gold===118&&run.temper===1&&!run.plate&&stats().dmg>dmg,'temper')
resume();check(run.temper===1&&rooms[64].served,'save')
rooms[55].clear=rooms[55].opened=true;rooms[55].visitor=3;enter(55)
offer('Smith');trade(1);check(run.gold===118&&!run.plate,'duplicate')
visit(63);trade(0);check(!rooms[60].hidden&&run.gold===118,'atlas')
trade(2);resume();check(run.ward&&run.gold===68,'ward')
hero.hp=0;tick(.01);check(hero.hp===30&&!run.ward&&mode==='play','revive')
stage++;buildFloor();visit(64);let guard=stats().armor;trade(1);check(stats().armor<guard,'armor')
visit(63);trade(1);check(run.recovery===.15,'stamina')
stage++;buildFloor();visit(64);trade(2);check(hero.hp===60,'repair')
start();run.gold=80;mouse.x=-10
return 'Services, caps per floor, save and revival passed'
})()`))
const names=['Casino','Bazaar','Library','Forge','Altar','Observatory','Smith','Keeper']
for(let i=0;i<names.length;i++){
await p.evaluate(i<6?'enter('+(61+i)+',3);hero.y=264;hero.x=320;hero.inv=999':i===6?"enter(64);offer('Smith')":"enter(63);offer('Keeper')")
await p.waitForTimeout(220)
await p.screenshot({path:names[i]+'.png'})
}
if(errors.length)throw Error(errors[0])
}finally{await b.close()}
})()

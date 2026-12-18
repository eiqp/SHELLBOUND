const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
p.on('pageerror',e=>console.error(e.message))
await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
await p.waitForFunction('ready')
console.log(await p.evaluate(`(()=>{
function check(ok,n){if(!ok)throw Error(n)}
seed='HEARTH';start()
check(hero.hp===100&&hero.stamina===10&&hero.hunger===10,'initial')
hero.inv=0;hurt(9);check(hero.hp===95,'half heart')
hero.inv=0;hero.hp=70;keys.Space=true;tick(.016);keys.Space=false
check(hero.stamina===7,'roll')
shoot(true);check(hero.stamina===2,'ult')
hero.alt=0;shoot(true);check(!hero.alt&&hero.stamina===2,'exhausted')
survival(1);for(let i=0;i<500;i++)survival(.016)
check(hero.stamina===10,'recovery')
hero.hunger=0;survival(12);check(hero.hp===65,'starvation')
supply(hero,'food',4);supply(hero,'heart');collectSupplies(.2)
check(hero.hp===75&&hero.hunger===4,'food and heart')
enter(55);hero.hp=80;foes.forEach(e=>hit(e,e.hp));tick(.016)
check(hero.hp===90,'crypt')
let old=rooms[55].main
Object.assign(hero,doors[2]);throughGate(0,-1);check(room===old,'return')
enter(49);props=[];hazards=[];hero.hp=85;hero.inv=0;shots=[]
projectile({x:hero.x+42,y:hero.y},PI,120,9,{bad:true,t:2})
projectile({x:300,y:100},0,60,3,{frag:true,t:.7})
hit(foes[0],foes[0].hp);tick(.016)
check(shots.some(s=>s.bad)&&shots.some(s=>s.frag)&&hero.hp===95,'boss projectiles')
check(rooms[room].supplies.some(p=>p.kind==='food'),'boss food')
for(let i=0;i<25;i++)tick(.016)
check(hero.hp<95,'last shot still dangerous')
for(let i=0;i<275;i++)tick(.016)
check(!shots.some(s=>s.resolving),'projectile lifespan')
let hist=[0,0,0,0,0],rare=0
for(stage=0;stage<50;stage++){
 buildFloor();check(rooms.length===61,'layout')
 for(let r of rooms){check(r.props.length>0,'containers')
 for(let o of r.props)if(o.golden){rare++;check(['Crypt','Hall','Gate'].includes(r.type),'rare placement')}}
}
stage=0;buildFloor();enter(0)
for(let i=0;i<1000;i++){
 loot.length=0;rooms[0].coins=[];rooms[0].supplies=[]
 breakCrate({x:245,y:114,golden:true})
 hist[loot.length?+(loot[0].p.i>=8):rooms[0].coins.length?2:rooms[0].supplies[0].kind==='heart'?3:4]++
}
check(hist.every(n=>n>0),'rare rewards')
start();rooms[0].clear=true;foes=[];shots=[]
hero.inv=0;hero.hp=75;hero.hunger=6;hero.stamina=5;hero.rest=100;hero.ammo=7
props[0].barrel=false;props[0].golden=true
supply({x:225,y:183},'food');supply({x:280,y:183},'heart');supply({x:350,y:183},'coins',36);supply({x:410,y:183},'food',4)
return {rare,hist}
})()`))
await p.mouse.move(880,360)
await p.waitForTimeout(180);await p.screenshot({path:'Survival.png'})
await p.evaluate("stage=19;run.gold=123456;gear[1]=part(1,12);hero.ammo=98;hero.alt=3.5;hero.roll=.65")
await p.waitForTimeout(150);await p.screenshot({path:process.env.TEMP+'/stresshud.png',clip:{x:0,y:0,width:1280,height:64}})
await p.evaluate("stage=0;run.gold=0;gear[1]=part(1,0);hero.ammo=7")
await p.keyboard.press('m');await p.waitForTimeout(180);await p.screenshot({path:'FloorMap.png'})
await p.keyboard.press('m');await p.evaluate('hero.x=584;hero.y=183')
await p.keyboard.down('d');await p.waitForFunction('room===1',null,{timeout:2500});await p.keyboard.up('d')
console.log('Automatic gate passed')
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,250));process.exitCode=1})



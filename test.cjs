const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
let b=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu']}),p=await b.newPage({viewport:{width:1280,height:720}})
try{
p.on('pageerror',e=>console.log('ERROR',e.message));p.on('console',m=>console.log(m.text().slice(0,160)))
await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
await p.waitForFunction('ready',null,{timeout:4000})
let ev=s=>p.evaluate(s),snap=async n=>{await p.waitForTimeout(250);await p.screenshot({path:process.env.TEMP+'/sb'+n+'.png'})}
await snap(1);await p.mouse.click(230,526);await p.mouse.click(248,246);await snap(7);assert(await ev("mode==='atlas' && archiveIndex===13"));await p.keyboard.press('Escape');await p.mouse.click(180,300);await p.mouse.click(600,564);await snap(2)
console.log(await ev('[mode,hero,foes.length]'))
await p.mouse.move(910,302);await p.mouse.down();await p.waitForTimeout(500);await p.mouse.up()
assert(await ev('hero.ammo<12'))
await p.keyboard.press('Tab');await snap(3)
console.log(await ev(`(()=>{
let unique=new Map(),dups=[]
for(let i=0;i<12;i++)for(let j=0;j<100;j++){
let p=part(i,j),k=icon(p).toDataURL();if(unique.has(k))dups.push([unique.get(k),p.id]);unique.set(k,p.id)
}
if(unique.size!==1200||usedNames.size!==1200)throw Error("duplicate gear");return [unique.size,usedNames.size,dups.slice(0,24)]
})()`))
await ev("start(true);mode='bench';selectSlot(8)");await snap(4);await ev('selectSlot(0)');await snap(9)
await ev('selectSlot(2);sheet=3');await snap(5)
await ev("start();stage=40;buildFloor();enter(49);barrage(foes[0])");await snap(6)
console.log(await ev(`(()=>{
start(true)
for(let i=0;i<100;i++){gear=slots.map((_,j)=>part(j,i));hero.cd=hero.alt=0;hero.charge=1;hero.ammo=30;shoot();shoot(true);for(let j=0;j<50;j++)tick(.016)}
start()
let kinds=new Set()
for(stage=0;stage<50;stage++){
 buildFloor();enter(49);let e=foes[0]
 kinds.add(atlas[stage].pattern+':'+atlas[stage].motion)
 for(let n=0;n<3;n++){barrage(e);tick(.016);world()}
 if(!shots.length||!Number.isFinite(e.x))throw Error('boss '+stage)
}
if(kinds.size!==50)throw Error('boss signature')
seed='HELLO';start();let layout=JSON.stringify(rooms);start();if(layout!==JSON.stringify(rooms))throw Error('seed')
let saveCheckpoint=checkpoint,originalPersist=persist
checkpoint=()=>{}
let total=0
for(let f=0;f<50;f++){
 if(stage!==f)throw Error('wrong floor')
 rooms.forEach((r,i)=>links(i).forEach((d,j)=>{if(d>=0&&!links(d).includes(i))throw Error('one-way link')}))
 menu()
 for(let j=0;j<50;j++){
 if(room!==j||foes.some(e=>e.boss)!==(j===49))throw Error('wrong room '+room)
 total++;hero.hp=100;hero.inv=3;foes.forEach(e=>{hit(e,e.max*2+1);if(e.rage){e.lock=0;hit(e,e.max*2+1)}});tick(.016)
 if(!rooms[room].clear)throw Error('locked')
 // The projectile test checks real lifetimes separately.
 shots=[];Object.assign(hero,doors[1]);throughGate(1,0)
 }
}
checkpoint=saveCheckpoint
if(total!==2500||mode!=='victory')throw Error('missing victory')
return [mode,save.history[0],save.unlocks]
})()`))
await p.waitForTimeout(400);await p.reload();await p.waitForFunction('ready');assert(await ev('save.history[0].win'))
await ev("endless=true;start();stage=49;buildFloor();enter(49);foes.forEach(e=>{hit(e,e.max*2+1);if(e.rage){e.lock=0;hit(e,e.max*2+1)}});tick(.016);shots=[];Object.assign(hero,doors[1]);throughGate(1,0)")
assert(await ev("stage===50 && mode==='play'"))
await p.waitForTimeout(350);await p.reload();await p.waitForFunction('ready')
assert(await ev("resume();stage===50 && endless && room===0"))
console.log('Endless and save/load passed')
}finally{await b.close()}
})()







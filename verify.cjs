const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
let b=await chromium.launch({channel:'msedge',headless:true}),p=await b.newPage({viewport:{width:640,height:360}})
try{
await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
await p.waitForFunction('ready')
let results=await p.evaluate(`(()=>{
let silhouettes=new Map(),duplicates=[],powers=new Set(),mobs=new Set(),sprites=new Set(),sequences=new Set()
start(true)
for(let p of bag){
let data=icon(p).getContext('2d').getImageData(0,0,64,64).data
let k=''
for(let j=3;j<data.length;j+=4)k+=data[j]>127?'1':'0'
if(silhouettes.has(k))duplicates.push([p.id,silhouettes.get(k)])
silhouettes.set(k,p.id)
let a=signature(p);powers.add(a.text)
gear=[p];procTimers={};counts={};shots=[];fields=[]
if(p.id==='3:0'){invoke('pulse',hero);if(!a.disabled||shots.length||fields.length)throw Error('starter passive');continue}
for(let j=0;j<8;j++)invoke(events[a.event],hero)
if(!shots.length&&!fields.length)throw Error('ability '+p.id)
}
start()
for(stage=0;stage<50;stage++){
buildFloor();enter(49)
let t=creatures[stage]
sprites.add(portrait(stage,0,false).toDataURL());sequences.add(t.score.join(' '))
t.mobs.forEach(x=>mobs.add(x))
let e=foes[0]
for(let j=0;j<t.score.length;j++){
shots=[];barrage(e);bullets(.016);world()
if(!shots.length||shots.some(s=>!Number.isFinite(s.vx)))throw Error(e.attack)
}
}
start();let e=foes[0];hit(e,10000);if(run.gold!==0)throw Error('direct credit')
let coin=rooms[room].coins[0];collect(.4)
if(run.gold)throw Error('distant credit')
let value=coin.value;Object.assign(hero,{x:coin.x,y:coin.y});collect(.05);collect(.05)
if(run.gold!==value||rooms[room].coins.length)throw Error('double credit')
foes.forEach(u=>hit(u,10000));tick(.016)
let count=rooms[0].coins.length;resume();if(rooms[0].coins.length!==count||!count)throw Error('lost coins')
for(let i=0;i<12;i++){
 let prev=gear[i],next=part(i,31)
 loot.splice(0,loot.length,{x:hero.x,y:hero.y,p:next,price:12})
 run.gold=0;interact();if(gear[i].id!==prev.id||loot[0].price!==12)throw Error('purchase')
 run.gold=20;interact()
 if(gear[i].id!==next.id||bag.some(p=>p.id===prev.id)||loot[0].p.id!==prev.id||loot[0].price!==0||run.gold!==8)throw Error('drop '+i)
 interact();if(gear[i].id!==prev.id||run.gold!==8||bag.length!==12)throw Error('swap back '+i)
}
for(stage=0;stage<50;stage++){buildFloor();enter(0);if(foes.some(e=>e.max!==Math.ceil(Math.round((102+e.kind*6)*(1+.115*stage)*(1+.006*stage))*(e.elite?1.75:1))))throw Error('mob health')}
return [silhouettes.size,powers.size,mobs.size,sprites.size,sequences.size,duplicates.slice(0,20)]
})()`)
console.log(results)
await p.waitForTimeout(320);await p.screenshot({path:process.env.TEMP+'/sb8.png'})
assert.deepEqual(results,[1200,1200,150,50,50,[]])
}finally{await b.close()}
})()

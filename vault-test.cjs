const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 const ev=s=>p.evaluate(s)
 console.log(await ev(`(()=>{
 function check(v,n){if(!v)throw Error(n)}
 seed='VAULT';knightName='Moth';start()
 check(stats().speed>0,'speed')
 let base=stats().dmg,seen=new Set()
 for(let j=0;j<100;j++){
 gear[7]=part(7,j);seen.add(ultName(gear[7]));hero.alt=0;hero.stamina=10;shots=[];fields=[]
 shoot(true);check(hero.stamina===5&&(shots.length||fields.length),'core '+j)
 }
 check(seen.size===100,'ult uniqueness')
 let sides=new Set(),doorsChecked=0
 for(stage=0;stage<10;stage++){
 buildFloor()
 for(let i=55;i<60;i++){
 let main=rooms[i].main,portal=rooms[main].portal,s=portal.side
 sides.add(s);rooms[main].clear=rooms[i].clear=true;enter(main)
 let dx=[-1,1,0,0][s],dy=[0,0,-1,1][s]
 Object.assign(hero,portal);throughGate(dx,dy);check(room===i,'entry')
 Object.assign(hero,doors[s^1]);throughGate(-dx,-dy);check(room===main&&dist(hero,portal)===32,'exit')
 doorsChecked++
 }}
 check(sides.size===4,'walls')
 stage=49;buildFloor();enter(49);gear[7]=part(7,0);check(stats().dmg>6*base,'scaling')
 let e=foes[0];hit(e,1e8);check(e.rage&&run.kills===0,'phase');e.lock=0;hit(e,1e8);world();check(!e.hp&&run.kills===1,'overkill')
 let iconsSeen=new Set(),abilities=new Set()
 for(let j=0;j<10;j++){
 pendingBlade=j;start()
 check(run.blade.j===j&&loot.length===8&&gear.slice(0,8).every(p=>p.empty),'scatter')
 iconsSeen.add(icon(run.blade).toDataURL());abilities.add(ultName(run.blade))
 // Isolate blade damage from stone cover. Gate and wall collisions are tested in dungeon-test.
 rooms[room].walls=[];props=[];shots=[];mouse={x:500,y:183};foes=[{x:174,y:183,hp:500,r:10}]
 shoot();for(let k=0;k<120;k++)bullets(.016)
 check(!shots.some(s=>s.blade)&&foes[0].hp<400,'blade damage '+j)
 shoot(true);check(hero.alt&&hero.stamina===5,'blade ult')
 }
 check(iconsSeen.size===10&&abilities.size===10,'distinct knives')
 resume();check(run.blade.j===9&&loot.length===8&&gear[7].empty&&run.name==='Moth','resume')
 let socket=loot.find(o=>o.p.i===7);hero.x=socket.x;hero.y=socket.y;interact()
 check(!run.blade&&!gear[7].empty&&loot.some(o=>o.p.i===12),'restore gun')
 pendingBlade=-1;start();enter(55);foes=[];clearRoom();rooms[55].prize=part(12,1)
 Object.assign(hero,casePos);interact();check(mode==='case','open')
 finishCase();checkpoint();resume();check(rooms[room].opened&&!caseReady()&&loot.filter(o=>o.p.i===12).length===1,'one case')
 Object.assign(hero,casePos);interact();check(run.blade.j===1,'equip reward')
 let amount=0;for(let i=0;i<100000;i++)if(rollItem(true).i===12)amount++
 check(amount>50&&amount<150,'case odds')
 return {doorsChecked,amount}
 })()`))
 async function snap(code,name){
 await ev(code);await p.waitForTimeout(260);await p.screenshot({path:name+'.png'})
 }
 await snap("start();gear=slots.map((_,i)=>part(i,(i*17+27)%100));selectSlot(7);mode='bench'","Workbench")
 await snap("enter(49);hero.inv=100;hit(foes[0],1e7);foes[0].lock=0;foes[0].cd=0","BossFight")
 await snap("enter(55);foes=[];clearRoom();openCase();caseStart=clock-2.4","CryptCase")
 await snap("start();hero.inv=10","Gameplay")
 if(errors.length)throw Error(errors[0])
 console.log('Vault checks passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,300));process.exitCode=1})

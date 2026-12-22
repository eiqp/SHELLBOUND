const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 console.log(await p.evaluate(`(()=>{
 function check(ok,s){if(!ok)throw Error(s)}
 seed='GUEST';start()
 shots=[];magic(7.1);check(!shots.length,'default pulse')
 let cp=save.checkpoint
 cp.rooms.length=61
 for(let t of cp.rooms){if(t.exits[2]>=61)t.exits[2]=-1;delete t.visitor}
 resume();check(rooms.length===67,'upgrade')
 let guests=new Set()
 for(stage=0;stage<50;stage++){
 buildFloor()
 for(let j=0;j<6;j++){
 let id=61+j,t=rooms[id],main=t.main
 check(rooms[main].exits[2]===id&&t.exits[3]===main,'connection')
 check(rooms[main].exits[4]==null&&rooms[main].exits[3]===-1,'exclusive branch')
 }
 for(let i=55;i<60;i++)guests.add(rooms[i].visitor)
 }
 check(guests.size===6,'roster')
 start()
 for(let j=0;j<6;j++){
 let id=61+j,t=rooms[id],main=t.main
 rooms[main].clear=true;enter(main);hero.x=320;hero.y=75;throughGate(0,-1)
 check(room===id&&stations().length===1&&stations()[0].id===residents[j],'entrance '+j)
 hero.x=320;hero.y=145;interact();check(mode==='deal'&&deal===residents[j],'talk')
 menu();back();hero.y=298;throughGate(0,1);check(room===main,'return')
 }
 for(let i of [50,51,52,53,54,60]){enter(i);check(!stations().length,'no merchant')}
 for(let i=55;i<60;i++){
 enter(i);hero.inv=100;foes=[];clearRoom()
 check(!stations().length&&caseReady(),'chest first')
 Object.assign(hero,casePos);interact();check(mode==='case','case')
 finishCase();check(!caseReady()&&stations().length===1,'visitor')
 const guest=stations()[0];resume()
 check(stations().length===1&&stations()[0].id===guest.id&&!caseReady(),'persist')
 hero.x=guest.x;hero.y=guest.y;interact();check(mode==='deal'&&deal===guest.id,'guest dialogue')
 back()
 }
 enter(55);hero.x=215;hero.y=184;hero.inv=100
 return '50 floors, all six rooms, return gates, chest order, resume, guests and pulse passed'
 })()`))
 await p.keyboard.press('m')
 if(!await p.evaluate("mode==='play'"))throw Error('M')
 await p.waitForTimeout(250);await p.screenshot({path:'CryptVisitor.png'})
 if(errors.length)throw Error(errors[0])
 }finally{await browser.close()}
})()

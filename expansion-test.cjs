const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 let ev=s=>p.evaluate(s)
 console.log(await ev(`(()=>{
 function check(ok,label){if(!ok)throw Error(label)}
 function press(x,y){mouse={x,y};buttons=[];menu();let fn=buttons.pop();check(fn,'button '+mode+' '+x+','+y);fn()}
 function clear(){hero.inv=99;for(let e of foes){hit(e,1e9);if(e.rage){e.lock=0;hit(e,1e9)}}tick(.016);shots=[];check(rooms[room].clear,'clear '+room)}
 seed='UPDATE';start()
 openGuide('play')
 let pages=0
 for(chapter=0;chapter<chapters.length;chapter++)for(leaf=0;leaf<chapters[chapter][1].length;leaf++){guide();pages++}
 chapter=0;leaf=0;back()
 enter(61);run.gold=45;hero.x=320;hero.y=145;interact()
 check(mode==='deal','merchant');press(400,249);check(mode==='fortune'&&run.gold===15&&loot.length===1,'gamble')
 check(loot.at(-1).p.id===fortune.items[24].id,'prize')
 back();buyDeal(0);check(mode==='fortune'&&run.gold===15,'spin lock')
 clock+=4.2;advanceFortune();check(mode==='play'&&loot.length===1,'payout')
 enter(55);clear();check(!stations().length,'chest first');rooms[55].visitor=4;openCase();finishCase();hero.x=320;hero.y=stations()[0].y;interact();check(mode==='deal','altar')
 press(300,175);check(maxLife()===90&&run.power===.18,'sacrifice')
 resume();check(hero.limit===90&&rooms[55].paid,'altar resume');changeHealth(300);check(hero.hp===90,'cap')
 enter(62);hero.x=320;hero.y=145;interact();press(300,145)
 check(hero.limit===80&&loot.some(o=>o.p.special),'market')
 let prize=loot.find(o=>o.p.special)
 hero.x=prize.x;hero.y=prize.y;interact();check(gear[7].special,'market equip')
 enter(66);hero.x=320;hero.y=145;interact();check(deal==='Sealed dial','dial')
 for(let j of [1,2,0])press(155+126*j,207)
 check(!rooms[room].clear&&foes[0].secret===1,'guardian')
 world();rareAttack(foes[0]);clear();check(!save.pets.includes(4),'secret boss does not grant Wisp')
 enter(49);clear();let weapon=loot.find(o=>o.p.trophy===0)
 hero.x=weapon.x;hero.y=weapon.y;interact();resume();check(gear[0].trophy===0,'weapon restore')
 shots=[];hero.fang=3;bonusShot();check(shots.length,'fang')
 let all=new Set()
 for(let i=0;i<50;i++)all.add(trophy(i).name)
 check(all.size===50,'unique weapons')
 for(let i=8;i<12;i++)gear[i]=part(i,21+i%4)
 check(setCount()===4&&powerAt()>basePower()*1.25,'set')
 finish(false);start();enter(2);let ghost=rooms[2].ghost
 check(ghost&&run.echo.gear[0].trophy===0,'death echo');world();Object.assign(hero,ghost);interact();check(loot.length===1&&!rooms[2].ghost,'echo reward')
 enter(1);let cask=props.at(-1);destruction(cask);check(rooms[1].fires.length,'fire')
 run.time+=1;environment(.016);check(rooms[1].fires.length>1,'spread')
 arenaChoice=true;start()
 for(let wave=1;wave<=6;wave++){
 check(run.wave===wave&&!!foes[0].boss===(wave===5),'wave '+wave)
 clear();resume();check(rooms[0].draft.length===3,'draft persisted')
 startDraft();press(110,227)
 }
 check(!save.pets.includes(5),'arena does not grant Mica')
 save.pets.push(5)
 openGuide('play');chapter=6;leaf=5;press(410,284);check(run.pet===5,'pet select')
 return {pages,weapons:all.size,pets:save.pets,wave:run.wave}
 })()`))
 async function shot(name,code){await ev(code);await p.waitForTimeout(160);await p.screenshot({path:name+'.png'})}
 await shot('Companions','leaf=2;mouse={x:25,y:320}')
 await shot('FieldIndex','chapter=5;leaf=4')
 await shot('VaultHall',"arenaChoice=false;start();enter(4);hero.inv=30;mouse={x:370,y:112};foes[0].elite=2;run.time=3.5")
 await shot('Market',"enter(62);offer('Black market')")
 if(errors.length)throw Error(errors[0])
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,480));process.exitCode=1})

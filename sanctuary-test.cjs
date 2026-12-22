const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.error(e.message))
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 console.log(await p.evaluate(`(()=>{
 function check(ok,label){if(!ok)throw Error(label)}
 function press(x,y){mouse={x,y};buttons=[];menu();let fn=buttons.pop();check(fn,'button '+mode+' '+x+','+y);fn()}
 function clear(){hero.inv=99;for(let e of foes){hit(e,1,false,false,run.pet);hit(e,1e9);if(e.rage){e.lock=0;hit(e,1e9)}}tick(.016);shots=[];check(rooms[room].clear,'clear '+room)}
 function east(){hero.x=581;hero.y=183;throughGate(1,0)}
 press(300,150);check(mode==='hall','title')
 press(500,65);press(500,243);check(save.theme===1,'theme')
 seed='BOND';start()
 for(let n=0;n<5;n++){clear();east()}
 check(mature(0)&&run.streak===5&&run.gold===30,'streak')
 changeHealth(-5);changeHealth(5);clear();check(!run.streak,'healed hit')
 enter(55);clear();enter(49);clear()
 check(save.unlocks===1&&save.keeper&&save.smith,'rescue')
 let before=JSON.stringify(save.checkpoint)
 mode='title'
 for(let [i,y] of [180,210,240,270].entries()){
 press(300,y);check(mode==='hall'&&hallTab===i,'destination '+i)
 mouse={x:300,y:58};buttons=[];menu();check(i===0?buttons.length===1:!buttons.length,'sanctuary tabs')
 press(560,23);check(mode==='title','back')
 }
 press(300,240);press(420,142);press(420,205);press(420,304)
 check(room===49&&hero.hp===50&&foes[0].max===Math.ceil(bossHealth()*1.5),'mods')
 clear();east();check(mode==='victory','duel')
 menu();press(300,290);check(mode==='title','challenge return');press(300,270);press(370,300)
 check(!evolved(0)&&run.trial.kind==='Daily','daily')
 let first=JSON.stringify(foes)
 finish(false);launchTrial(daily());check(first===JSON.stringify(foes),'seed')
 for(let i=0;i<10;i++){
 check(room===(i===9?49:i),'route '+room);world();clear();east()
 }
 check(mode==='victory'&&save.records[daily().key].wins===1&&save.records[daily().key].attempts===2,'daily victory')
 check(before===JSON.stringify(save.checkpoint)&&save.unlocks===1,'checkpoint')
 resume();check(room===49&&!run.trial,'resume')
 save.pets=[0,1,2,3,4,5]
 for(let j=1;j<6;j++){
 save.favorite=j;start()
 for(let n=0;n<13;n++){if(n)enter(n);clear()}
 check(mature(j),'evolve '+j);enter(14);updateFriend(2);world()
 }
 openHall(0);menu();let records=save.records;save.records={};return records
 })()`))
 await p.evaluate("mode='title';mouse.x=-5")
 await p.waitForTimeout(200)
 await p.screenshot({path:'MainMenu.png'})
 await p.evaluate('openHall(0)')
 for(let [i,name] of ['Sanctuary','Evolution','Rematches','DailyDescent'].entries()){
 await p.evaluate('hallTab='+i+';mouse.x=-5')
 await p.waitForTimeout(180)
 await p.screenshot({path:name+'.png'})
 }
 await p.evaluate(`(()=>{
 openHall(0);hallView=1;menu()
 const legacy={...save.history[0],trial:null,win:false,floor:3,kills:900,damage:40000}
 delete legacy.roomNumber
 save.history.push(legacy);delete save.archive;initArchive()
 if(save.archive.Campaign.kills!==900)throw Error('migration')
 for(let j=0;j<6;j++){buddy=j;bondPage()}
 for(let k=0;k<32;k++){start();run.kills=k;finish(false)}
 if(save.history.length!==30||save.archive.Campaign.kills!==900)throw Error('eviction')
 start();openHall(0);hallView=1;logIndex=29;menu()
 persist()
 })()`)
 await p.reload();await p.waitForFunction('ready')
 console.log(await p.evaluate('save.archive.Campaign.kills===900&&save.awakened.length===6&&save.theme===1&&!!save.checkpoint'))
}finally{await b.close()}
})()

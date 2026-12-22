const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 const result=await p.evaluate(`(()=>{
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const snap=()=>c.canvas.toDataURL().split(',')[1]
 const press=(x,y)=>{mouse={x,y};buttons=[];menu();check(buttons.length,'button '+x+' '+y);buttons.pop()()}
 check(pets.length===50&&bonds.length===50&&familiarMasks.length===44,'roster')
 check(save.pets.length===1,'new game')
 const fresh=save
 save={history:[{clears:22},{trial:{},clears:9}],checkpoint:{run:{clears:8}},pets:[0,3],bond:[3,0,0,2,0,0],favorite:3}
 migrateRoster()
 check(save.pets.length===2&&!save.pets.includes(6)&&save.favorite===3&&!mature(3),'old save')
 save=fresh
 save.pets=[...pets.keys()]
 seed='FLOCK';start()
 const base=foes[0],unique=new Set(),volleys=new Set()
 const t=rooms[room]
 t.walls=[];props=[];t.devices=[]
 for(let j=0;j<50;j++){
 const r=companionRoster[j]
 run.pet=j
 beginBond()
 for(let i=0;i<2;i++){
 if(i){
 for(let n=0;n<10;n++){
 const mob={...base,hp:2,max:2,elite:0}
 hit(mob,1,false,false,j);hit(mob,1)
 if(n<9)check(!mature(j),'early awakening')
 }
 check(mature(j),'awakening '+j)
 }
 const up=!!i
 check(companionBuff(r.role)===roleBuffs[r.role][1+i]/100,'buff '+j)
 if(j>=6){
 const pic=familiarFrame(j,up,2).toDataURL()
 if(up){
 const frames=new Set(Array.from({length:16},(_,n)=>ascendantFrame(j,n).toDataURL()))
 check(frames.size>=3,'motion '+j)
 }
 check(!unique.has(pic),'art '+j)
 unique.add(pic)
 }
 const e={...base,x:340,y:180,r:12,hp:1e5,max:1e5,elite:0}
 hero.x=288;hero.y=180
 foes=[e];shots=[];friend={x:265,y:164,cd:0}
 updateFriend(.01)
 check(shots.length&&shots.every(s=>s.companion===j&&s.element===affinity[r.element][0]&&Number.isFinite(s.d)),'attack '+j)
 volleys.add(JSON.stringify([r.element,r.path,r.ascended]))
 for(let k=0;k<145;k++)bullets(1/60)
 check(e.hp<1e5,'miss '+j+' '+i+' '+(up?r.ascended:r.path))
 world()
 }
 }
 openHall(1);buddy=0
 for(let i=1;i<5;i++){press(210,69);check(buddy===i*10,'paging')}
 press(155,310);check(buddy===49,'select')
 press(380,315);check(save.favorite===49,'starter')
 clock=.46;mouse={x:-1,y:-1};menu()
 const roster=snap()
 openGuide('play');chapter=6;leaf=0
 for(let n=0;n<8;n++)press(280,86)
 check(leaf===48,'index page')
 press(90,203);check(leaf===49,'last entry');press(410,284);check(run.pet===-1,'rest');press(410,284);check(run.pet===49,'bring')
 menu();const guidePic=snap()
 backdrop()
 for(let j=0;j<50;j++){
 const x=32+64*(j%10),y=37+floor(j/10)*71
 box(x-30,y-32,61,66,ink,'#473854')
 showBuddy(j,x,y-7,4,true)
 c.save();c.textAlign='center';c.textBaseline='middle';c.fillStyle=petColors[j];c.font='9px Vault,Pixel,monospace';c.fillText(bonds[j][0],x,y+23,56);c.restore()
 }
 const atlas=snap()
 backdrop()
 for(let j=0;j<50;j++){
 const x=32+64*(j%10),y=37+floor(j/10)*71
 box(x-30,y-32,61,66,ink,'#473854')
 showBuddy(j,x,y-7,4,false)
 txt(pets[j][0],x,y+23,9,petColors[j],'center')
 }
 persist()
 return {roster,guidePic,atlas,bases:snap(),unique:unique.size,volleys:volleys.size}
 })()`)
 for(let [name,key] of [['CompanionRoster','roster'],['CompanionIndex','guidePic'],['CompanionAtlas','atlas'],['CompanionBases','bases']])fs.writeFileSync(name+'.png',Buffer.from(result[key],'base64'))
 const catalogue=await p.evaluate(`companionRoster.map((r,j)=>[j+1,r.name,r.form,r.species,r.role,r.element,affinity[r.element][1],r.attack,flights[r.path],flights[r.ascended],r.delay,roleBuffs[r.role][0],roleBuffs[r.role][1]+'%',roleBuffs[r.role][2]+'%',pets[j][2],bonds[j][3],bonds[j][1]])`)
 fs.writeFileSync('Companions.csv',['ID,Name,Awakening,Species,Role,Element,Effect,Attack,Base flight,Awakened flight,Interval (s),Buff,Base bonus,Awake bonus,Unlock,Bond goal,Target',...catalogue.map(row=>row.map(s=>JSON.stringify(s)).join(','))].join('\r\n'))
 await p.reload();await p.waitForFunction('ready')
 if(!await p.evaluate('start();run.pet===49&&mature(49)&&save.pets.length===50'))throw Error('save')
 if(errors.length)throw Error(errors.join(' / '))
 console.log('50 companions, 100 attacks, unlocks, saves, buffs and both menus passed',result.unique,result.volleys)
 }finally{await b.close()}
})()

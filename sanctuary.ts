const bonds=companionRoster.map(r=>[r.form,assistGoal,flights[r.ascended],'Shared kills in one dungeon'])
function honorClear(t){
 if(training)return
 let perfect=!t.wounded,notes=[]
 if(perfect){
 let n=run.streak=(run.streak||0)+1,bonus=min(20,n*2)
 run.best=max(run.best||0,n)
 run.gold+=bonus
 notes.push('Perfect x'+n+'   +'+bonus+' G')
 burst(hero,gold,14)
 }else run.streak=0
 if(!run.trial){
 
 save.perfect=max(save.perfect||0,run.best||0)
 if(!run.arena&&t.type==='Crypt'&&!save.keeper){save.keeper=true;notes.push('Keeper rescued')}
 if(!run.arena&&t.type==='Boss'&&!save.smith){save.smith=true;notes.push('Smith rescued')}
 }
 if(notes.length)msg(notes.join('   /   '))
}
let hallTab=0,buddy=0,challenger=0,rules=0,resident=0
const themes=[['Ember','#c65947'],['Tide','#398997'],['Iris','#8857bc'],['Moss','#578453']]
function openHall(tab){
 if(tab===0){initArchive();hallView=logIndex=0;recordMode=runType(save.history[0]||{})}
 mode='hall';hallTab=tab;buddy=save.favorite??0;challenger=min(save.unlocks-1,save.mount||0);challenger=max(0,challenger)
}
function daily(){
 let d=new Date(),day=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 return {kind:'Daily',key:day,floor:(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000*17)%50,mods:0}
}
function rematch(){return {kind:'Rematch',floor:challenger,key:'Duel-'+(challenger+1)+'-'+rules,mods:rules}}
function launchTrial(a){
 if(a.kind==='Rematch'&&a.floor>=save.unlocks)return
 pendingBlade=-1;endless=false;arenaChoice=false
 start(false,a)
}
function trialRoute(){
 let duel=run.trial.kind==='Rematch'
 for(let i=0;i<9;i++)rooms[i].exits=[i-1,i===8?49:i+1,-1,-1]
 rooms[49].exits=[duel?-1:8,-2,-1,-1]
 if(run.trial.mods&4)hero.hp=hero.limit=50
}
function recordTrial(win){
 save.records??={}
 let rec=save.records[run.trial.key]??={wins:0,attempts:0,depth:0}
 rec.attempts++
 rec.depth=max(rec.depth,run.clears||0)
 if(win){rec.wins++;rec.best=min(rec.best??Infinity,run.time)}
}
function hallScreen(){
 txt(['THE SANCTUARY','COMPANIONS','BOSS REMATCHES','DAILY DESCENT'][hallTab],26,24,18,gold,'left',700)
 txt(hallTab===1?save.pets.length+' / 50 found    '+save.awakened.length+' awake':'Best perfect streak   '+(save.perfect||0),504,25,11,blue,'right')
 btn('ESC  Back',522,12,92,25,back)
 rect(26,45,588,1,'#67516b')
 if(!hallTab){
 ;['Personal bests','Run history','Trophy hall'].forEach((s,i)=>btn(s,26+i*198,54,191,24,()=>hallView=i,hallView===i))
 if(hallView===0)recordPage()
 else if(hallView===1)historyPage()
 else homeScene()
 return
 }
 if(hallTab!==1)txt(['','EVOLUTION   /   Select a companion to see its goal.','GUARDIANS   /   Choose a defeated boss and set the difficulty.','DAILY ROUTE   /   Race your personal best.'][hallTab],27,65,12,white)
 if(hallTab===1)bondPage()
 else challengePage(hallTab===3)
}
function homeScene(){
 let [name,col]=themes[save.theme||0],m=save.mount||0,j=save.favorite??0
 let weapons=save.seen.filter(k=>/^[0-7]:[0-9]+$/.test(k)),idx=max(0,weapons.indexOf(save.display))
 let item=part(...weapons[idx].split(':').map(Number))
 box(26,85,587,142,ink,'#826375')
 for(let r=0;r<10;r++)for(let i=0;i<16;i++){
 let x=28+i*38-(r%2)*19
 rect(max(x,28),87+r*12,min(36,611-x,x<28?17:36),10,(i+r)%3?'#252239':'#302942')
 }
 rect(28,201,583,23,'#483440');rect(28,201,583,2,'#b27d57')
 for(let x of [49,225,411,567]){
 box(x,87,23,68,col,gold);rune(m,x+4,103,2,white)
 for(let k=0;k<11;k++)rect(x+k,154,23-k*2,11-k,col)
 torch(x+11,177,col)
 }
 for(let x of [144,320,496]){
 glow(x,146,68,col+'80')
 box(x-48,177,96,24,panel,gold);rect(x-52,174,104,5,gold)
 }
 stamp(item,115,111+sin(clock*2)*3,58)
 fitText(item.name,100,190,88,10)
 if(save.unlocks)c.drawImage(portrait(m,floor(clock*7)%12),275,87,90,90)
 else rune(0,300,115,5,muted)
 fitText(save.unlocks?bosses[m]:'No trophies',275,190,90,10,gold)
 showBuddy(j,496,142+3*sin(clock*3),7,mature(j))
 txt(mature(j)?bonds[j][0]:pets[j][0],496,190,10,petColors[j],'center')
 if(save.keeper||save.smith){
 if(save.keeper)residentSprite('Keeper',218,210,1.25,resident===1)
 if(save.smith)residentSprite('Smith',422,210,1.25,resident===2)
 }
 for(let n=0;n<32;n++)rect(38+(n*107)%562,210-(clock*13+n*19)%116,1,2,gold)
 btn('Next weapon',27,234,191,24,()=>{save.display=weapons[(idx+1)%weapons.length];persist()})
 btn(save.unlocks?'Next trophy':'Beat a guardian',224,234,191,24,()=>{if(save.unlocks){save.mount=(m+1)%save.unlocks;persist()}})
 btn('Banners  /  '+name,421,234,192,24,()=>{save.theme=((save.theme||0)+1)%themes.length;persist()})
 
 btn(save.keeper?'Talk to Keeper':'Keeper  /  Crypt',27,272,137,23,()=>resident=1)
 btn(save.smith?'Talk to Smith':'Smith  /  Boss',27,300,137,23,()=>resident=2)
 let lines=resident===2?save.smith?['Smith   /   The Forge','Visit my forge to temper a weapon or reinforce your armor.','If you are wounded, I can repair up to three hearts.']:['Rescue the Smith','Defeat a campaign or Endless guardian.','A rematch does not count.']:resident===1?save.keeper?['Keeper   /   The Library','Visit my library to open the hidden passage for free.','I also teach stamina recovery and sell a revival ward.']:['Rescue the Keeper','Clear a crypt in Campaign or Endless.','Look for purple gates along the walls.']:['Perfect clear','Finish combat unharmed for +2 gold per streak level, up to +20.','A hit during combat breaks the streak. Healing cannot undo it.']
 lines.forEach((s,i)=>fitText(s,180,279+i*18,428,11,i?white:gold))
}
function challengePage(isDaily){
 let a=isDaily?daily():rematch(),f=a.floor,col=atlas[f].col,rec=save.records?.[a.key]
 box(26,90,235,232,ink,col)
 glow(143,181,105,col+'66')
 for(let k=0;k<12;k++){
 let t=clock*.25+k*PI/6
 rect(143+cos(t)*83,182+sin(t)*79,3,3,col)
 }
 c.drawImage(portrait(f,floor(clock*8)%12,clock%4>3),68,104,150,150)
 txt(bosses[f],143,266,13,gold,'center')
 txt(floors[f],143,288,11,col,'center')
 txt('Floor '+(f+1),143,308,10,muted,'center')
 if(isDaily){
 txt(a.key,282,107,19,gold)
 txt('Nine fights and a guardian',282,139,14,blue)
 ;['The route changes at local midnight.','Start with a pistol and base Pip. Keep room loot','for this attempt. Exit east to stop the clock.','Retry as often as you like.'].forEach((s,i)=>fitText(s,282,166+i*18,325,11))
 txt('Best depth   '+(rec?.depth||0)+' / 10',282,246,11,blue)
 }else{
 btn('<',282,92,40,26,()=>challenger=(challenger+49)%50)
 btn('>',569,92,40,26,()=>challenger=(challenger+1)%50)
 txt('Guardian '+(f+1)+' / 50',445,105,13,white,'center')
 ;['Iron hide   /   +50% boss health','Frenzy   /   +40% attack timer speed','Fragile   /   5 maximum hearts'].forEach((v,i)=>btn(v,282,130+i*31,327,26,()=>rules^=1<<i,!!(rules&1<<i)))
 fitText('Starter gun and base Pip. Exit east to finish.',282,241,326,11,muted)
 }
 fitText('Wins   '+(rec?.wins||0)+'   /   Attempts   '+(rec?.attempts||0)+'   /   Best   '+(rec?.best!=null?rec.best.toFixed(2)+'s':'--'),282,267,328,12,gold)
 if(isDaily||f<save.unlocks)btn(isDaily?'START DAILY DESCENT':'START REMATCH',282,288,327,33,()=>launchTrial(a),true)
 else fitText('Locked   /   Defeat this guardian in a regular run.',282,304,328,11,red)
 mid('Challenges leave your saved run intact. Leaving a challenge ends the attempt.',342,10,muted)
}
let hallView=0,logIndex=0,recordMode='Campaign'
const runModes=['Campaign','Endless','Arena','Daily','Rematch']
function runType(h){return h.trial?.kind||(h.arena?'Arena':h.endless?'Endless':'Campaign')}
function initArchive(){
 if(save.archive)return
 save.archive={}
 for(let h of save.history.slice().reverse())rememberRun(h)
}
function rememberRun(h){
 const a=save.archive[runType(h)]??={},p=a.top
 for(let k of ['kills','damage','gold','best','clears'])a[k]=max(a[k]||0,h[k]||0)
 const depth=r=>r.trial?r.clears||0:r.arena?r.wave||1:r.floor||1
 const rank=r=>[+!!r.win,...(r.win?[-r.time]:[depth(r),r.roomNumber??r.clears??0,r.clears||0,r.kills||0])]
 if(!p){a.top=h;return}
 let next=rank(h),prev=rank(p),k=next.findIndex((v,i)=>v!==prev[i])
 if(k>=0&&next[k]>prev[k])a.top=h
}
function duration(t=0){
 return floor(t/60)+':'+String(floor(t)%60).padStart(2,'0')+'.'+String(floor(t*100)%100).padStart(2,'0')
}
function resultText(h){
 if(h.trial)return h.trial.kind==='Daily'?'Daily   '+(h.clears||0)+'/10':'Rematch   F'+h.floor
 if(h.arena)return 'Arena   W'+h.wave
 return runType(h)+'   F'+h.floor+(h.roomNumber?' R'+h.roomNumber:'')
}
function recordPage(){
 runModes.forEach((m,i)=>btn(m,26+i*119,88,113,23,()=>recordMode=m,recordMode===m))
 let a=save.archive[recordMode],h=a?.top
 if(!h){
 mid('No '+recordMode+' results yet',188,17,gold)
 mid('Finish a run to set your first record.',222,12,muted)
 }else{
 let f=((h.floor||1)-1)%50,col=atlas[f].col
 box(26,122,282,184,ink,col)
 glow(83,189,57,col+'55')
 c.drawImage(portrait(f,floor(clock*7)%12),37,139,90,90)
 fitText(h.win?'FASTEST WIN':'DEEPEST RUN',132,145,157,11,gold)
 fitText(h.name||'Knight',132,169,161,16,white)
 fitText(resultText(h),132,191,160,11,col)
 fitText(duration(h.time),132,211,160,11,white)
 rect(42,232,249,1,'#574761')
 fitText('Seed   '+h.seed,42,249,250,11,muted)
 fitText(h.kills+' kills    /    '+floor(h.damage)+' damage',42,270,250,11)
 fitText(h.gold+' gold    /    '+(h.best||0)+' perfect streak',42,290,250,11)
 txt('SINGLE-RUN RECORDS',327,135,11,gold)
 ;[['Enemies defeated',a.kills],['Damage dealt',a.damage],['Rooms cleared',a.clears],['Gold held at finish',a.gold],['Perfect streak',a.best]].forEach(([s,v],i)=>{
 let y=151+i*31
 box(324,y,289,28,i%2?ink:panel,'#43354e')
 txt(s,335,y+14,11);txt(floor(v).toLocaleString('en-US'),602,y+14,12,blue,'right')
 })
 }
 mid('Campaign wins   '+save.wins+'      /      Guardians defeated   '+save.unlocks+' of 50',330,12,gold)
}
function historyPage(){
 let list=save.history,h=list[logIndex]
 if(!h){mid('No finished runs yet',196,16,gold);return}
 let first=floor(logIndex/7)*7
 txt('RECENT RUNS',26,99,11,gold)
 txt(list.length+' / 30',228,99,10,muted,'right')
 list.slice(first,first+7).forEach((r,k)=>{
 let y=113+k*28
 btn((r.win?'Win   ':'')+resultText(r),26,y,202,25,()=>logIndex=first+k,first+k===logIndex)
 })
 btn('<',26,315,45,23,()=>logIndex=max(0,first-7))
 txt((first+1)+' - '+min(first+7,list.length),127,327,11,white,'center')
 btn('>',183,315,45,23,()=>{if(first+7<list.length)logIndex=first+7})
 box(241,90,372,248,ink,'#876681')
 fitText(h.name||'Knight',254,109,225,16,gold)
 if(!h.win&&h.lastHit)btn('Death recap',493,98,106,22,()=>mode='recap')
 else txt(h.win?'VICTORY':'FALLEN',598,110,11,h.win?blue:red,'right')
 fitText(resultText(h)+'    /    '+duration(h.time),254,133,340,12)
 fitText('Seed   '+h.seed,254,154,343,11,muted)
 fitText(h.kills+' kills   /   '+floor(h.damage)+' damage   /   '+h.gold+' gold',254,177,342,11,blue)
 fitText((h.clears||0)+' clears   /   Streak '+(h.best||0)+'   /   '+(pets[h.pet]?.[0]||'Solo'),254,197,342,11)
 rect(254,211,345,1,'#665065')
 txt('FINAL LOADOUT',254,226,10,gold)
 ;(h.build||'').split(' / ').forEach((s,i)=>fitText(s,254+i%2*175,243+floor(i/2)*16,168,10))
}

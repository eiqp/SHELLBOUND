// Base name | awakened name | species | role | element | attack | flight | awakened flight | interval | accent | regalia
const companionRows=`Pip|Skywatch|Brass owl|Scout|Gale|Sightline|seek|twins|1.4|ffbe62|plume
Thistle|Briarheart|Forest slug|Tender|Venom|Seed pod|lob|bloom|3|9ced68|bloom
Flint|Wildfire|Drake|Striker|Ember|Kindle|fan|spread|2.5|ff7249|horns
Nacre|Moonpool|Pearl jelly|Mystic|Frost|Undertow|wave|weave|4|7ae7ff|halo
Wisp|Aurora|Lantern|Warden|Dusk|Night watch|orb|orbit|2|da9aff|wisp
Mica|Gildwing|Cave bat|Runner|Crystal|Coin toss|bank|prism|2.6|ed9ab8|wings
Rime|Snowdrift|Snow hare|Runner|Frost|Snowball|bank|twins|1.8|9feaff|halo
Bolt|Thunderclaw|Lynx|Scout|Spark|Static pounce|lance|fork|2.2|ffd950|horns
Pollen|Honeyguard|Bumblebee|Tender|Venom|Royal sting|seek|drill|2|fdb94f|bloom
Kelp|Riptide|Axolotl|Mystic|Tide|Gill rush|wave|tide|2.4|ff95af|fins
Tuff|Bastion|Tortoise|Warden|Crystal|Shell skip|bank|pinball|2.8|aacf65|plate
Cinder|Kilnheart|Salamander|Striker|Ember|Coal spit|lob|meteor|2.6|ff8859|wisp
Ink|Blackwater|Squid|Hexer|Dusk|Ink cloud|fan|bloom|3.1|c097ff|fins
Gust|Monsoon|Kite bird|Scout|Gale|Wind shear|fork|weave|2.1|ace5ca|plume
Nettle|Mandrake|Root imp|Tender|Venom|Burrow|orb|briar|2.9|b6ed7f|bloom
Vex|Nightfall|Horned moth|Hexer|Void|Silk trap|twins|cage|3.2|e499ff|wings
Chime|Cathedral|Bell spirit|Artificer|Spark|Peal|ring|nova|3.4|ffda89|halo
Scoria|Caldera|Lava crab|Warden|Ember|Hot claws|fork|meteor|2.9|ff735c|plate
Dew|Cloudburst|Rain frog|Tender|Tide|Rain call|rain|storm|3.2|66dfbd|fins
Tusk|Avalanche|Woolly boar|Striker|Frost|Icicle rush|lance|drill|2.5|b6c5ff|horns
Rune|Runebinder|Stone golem|Artificer|Crystal|Rune cut|lance|prism|2.7|8edfd3|plate
Echo|Vesper|Fennec fox|Scout|Dusk|Whisper|back|twins|2.3|f4b693|wisp
Skiff|Stormsail|Manta|Runner|Spark|Slipstream|wave|fork|1.9|72d5ff|fins
Basil|Kingsbane|Cobra|Hexer|Venom|Fang pair|fork|briar|2.4|98ee88|halo
Lumen|Sunflare|Firefly|Mystic|Ember|Glow trail|seek|orbit|2.1|ffda68|wings
Quill|Needlestorm|Hedgehog|Warden|Gale|Spine volley|fan|nova|3.1|e79777|plume
Soot|Smokestack|Chimney cat|Artificer|Dusk|Ash ball|lob|pinball|2.2|ad9fce|wisp
Cove|Breakwater|Hermit crab|Warden|Tide|Claw wave|back|tide|2.8|ff987e|plate
Vela|Polaris|Starfish|Mystic|Void|Star chart|ring|cage|3.3|c98fff|halo
Glint|Diamondback|Gecko|Runner|Crystal|Wall runner|bank|drill|2.2|a7f3ce|fins
Rowan|Elderbloom|Stag|Tender|Gale|Leaf fall|rain|weave|2.7|c8e689|bloom
Fuze|Overdrive|Clockwork beetle|Artificer|Spark|Arc coil|orb|prism|2.6|ffcb6c|plate
Shale|Obelisk|Armadillo|Warden|Void|Gravity roll|back|cage|3|ab9fea|horns
Lyric|Siren|Songbird|Mystic|Tide|Sea shanty|fan|weave|2.6|7cd8eb|plume
Hush|Whiteout|Arctic wolf|Hexer|Frost|Cold snap|rain|nova|3.1|aad9ff|wisp
Talon|Redshift|Falcon|Striker|Gale|Dive bomb|seek|meteor|2.9|f3aa7c|wings
Morel|Sporelord|Mushroom|Hexer|Venom|Spore ring|ring|bloom|3.2|f592af|bloom
Brass|Foundry|Automaton|Artificer|Ember|Rivet gun|lance|spread|2.4|edbd83|plate
Opal|Kaleidoscope|Peacock|Scout|Crystal|Tail fan|fan|prism|2.5|6ae5dc|plume
Omen|Corvid King|Raven|Hexer|Dusk|Black feather|wave|cage|2.8|b997ff|wings
Dash|Afterimage|Jackrabbit|Runner|Void|Blink strike|back|orbit|2|e99aff|wisp
Pike|Trident|Swordfish|Striker|Tide|Harpoon|lance|tide|2.2|84bfff|fins
Mallow|Permafrost|Polar bear|Tender|Frost|Snow flurry|lob|storm|3.2|b0e8ed|halo
Jolt|Ball lightning|Thunder ram|Striker|Spark|Headbutt|fork|pinball|2.5|ffdc75|horns
Fern|Orchid Queen|Mantis|Runner|Venom|Sickle|back|briar|2.3|93e678|bloom
Sable|Eclipse|Panther|Scout|Void|Shadowstep|twins|weave|2.5|bc9cfa|horns
Pearl|Alabaster|Swan|Mystic|Crystal|Glass rain|rain|prism|3|f3c0dc|plume
Gale|Hurricane|Cloud serpent|Runner|Gale|Whirlwind|orb|nova|2.8|82ebcd|wings
Ash|Firebrand|Phoenix|Striker|Ember|Sun shower|rain|meteor|3|ff9659|wisp
Nyx|Eventide|Star dragon|Mystic|Void|Event horizon|seek|cage|3.1|b794ff|halo`
const companionRoster=companionRows.split('\n').map((row,j)=>{
 const [name,form,species,role,element,attack,path,ascended,delay,color,crown]=row.split('|')
 return {name,form,species,role,element,attack,path,ascended,delay:+delay,color:'#'+color,crown}
})
const affinity={
 Frost:[0,'Slows','#9eeaff'],Ember:[1,'Burns','#ff9053'],Tide:[2,'Siphons','#67f6ed'],
 Spark:[3,'Chains','#ffe476'],Void:[4,'Pulls','#cc8bff'],Gale:[5,'Pushes','#b5fccc'],
 Venom:[6,'Poisons','#a1ee56'],Dusk:[7,'Delays attacks','#f2a5ff'],Crystal:[8,'Splinters','#ffb4d6']
}
const roleBuffs={
 Scout:['bullet speed',12,22],Runner:['move speed',5,9],Tender:['stamina regen',10,18],
 Striker:['damage',4,7],Warden:['damage reduction',5,9],Mystic:['ult recharge',8,15],
 Hexer:['crit chance',3,6],Artificer:['reload speed',10,18]
}
function companionBuff(role){
 if(!run||run.pet<0||companionRoster[run.pet]?.role!==role)return 0
 return roleBuffs[role][evolved(run.pet)?2:1]/100
}
const flights={
 seek:'Homing dart',twins:'Twin homing darts',lance:'Piercing spear',drill:'Triple piercing spears',
 fork:'Split shot',fan:'Three-shot fan',spread:'Five-shot fan',wave:'Winding shot',weave:'Twin weaving shots',
 lob:'Burst seed',bloom:'Three burst seeds',orb:'Orbiting shard',orbit:'Three orbiting shards',
 bank:'Ricochet',pinball:'Twin ricochets',prism:'Rebounding fan',back:'Returning blade',
 ring:'Eight-way ring',nova:'Twelve-way spiral',rain:'Three falling shots',storm:'Five falling shots',
 meteor:'Explosive rain',briar:'Returning fan',cage:'Converging ring',tide:'Piercing wave'
}
for(let j=6;j<companionRoster.length;j++){
 const r=companionRoster[j]
 pets.push([r.name,r.species+' / '+r.attack,'Find in a dungeon room and press E.'])
 petColors.push(r.color)
}
function companionAttack(j,up,target,preview=null){
 const r=companionRoster[j],kind=up?r.ascended:r.path,a=preview?0:angle(friend,target)
 const [element,,tint]=affinity[r.element],d=(preview?1:powerAt())*(j===0?17:j===2?14:r.delay*(up?17:10))
 const send=(dir,weight=1,opts={},from=preview?{x:0,y:0}:friend,speed=270)=>(preview||projectile)(from,dir,speed,d*weight,{
  ammo:part(2,1+(j*17)%98),tint,relic:true,element,companion:j,...opts
 })
 function fan(n,step,weight,opts={}){
 for(let k=0;k<n;k++)send(a+step*(k-(n-1)/2),weight,opts)
 }
 switch(kind){
 case 'seek':send(a,1,{home:true});break
 case 'twins':fan(2,.24,j===0?1:.58,{home:true});break
 case 'lance':send(a,1,{pierce:true},friend,385);break
 case 'drill':fan(3,.12,.45,{pierce:true});break
 case 'fork':fan(2,.18,.67);break
 case 'fan':fan(3,.22,j===2?1:.52);break
 case 'spread':fan(5,.2,j===2?1:.38);break
 case 'wave':case 'weave':
 for(const wave of kind==='wave'?[1]:[-1,1])send(a,kind==='wave'?1:.61,{wave,base:a,pierce:true});break
 case 'lob':case 'bloom':fan(kind==='lob'?1:3,.26,kind==='lob'?.74:.36,{blast:true,t:clamp((preview?90:dist(friend,target))/270,.15,1.6)});break
 case 'orb':case 'orbit':{
 const n=kind==='orb'?1:3
 for(let k=0;k<n;k++)send(a,n===1?1:.52,{orbit:a+k*tau/n,t:1.75,pierce:true});break
 }
 case 'bank':case 'pinball':case 'prism':{
 const n=kind==='bank'?1:kind==='pinball'?2:3
 fan(n,.34,n===1?1:n===2?.66:.48,{bounce:n===2?5:3,pierce:true});break
 }
 case 'back':case 'briar':fan(kind==='back'?1:3,.4,kind==='back'?1:.49,{t:1.14,back:true,pierce:true});break
 case 'ring':case 'nova':{
 const n=kind==='ring'?8:12
 for(let k=0;k<n;k++)send(a+k*tau/n,.51,{turn:n===8?0:.7,pierce:true,t:1.3})
 break
 }
 case 'rain':case 'storm':case 'meteor':{
 const n=kind==='storm'?5:3
 for(let k=0;k<n;k++){
 const p={x:clamp(target.x+26*(k-(n-1)/2),45,594),y:max(53,target.y-82)}
 send(PI/2,kind==='meteor'?.34:.53,{blast:kind==='meteor',t:(target.y-p.y+22)/270},p)
 }
 break
 }
 case 'cage':
 for(let k=0;k<6;k++){
 const p={x:clamp(target.x+cos(k*tau/6)*78,46,594),y:clamp(target.y+sin(k*tau/6)*78,55,312)}
 send(angle(p,target),.23,{t:.6},p,215)
 }break
 case 'tide':fan(5,.29,.4,{pierce:true,push:true});break
 }
 if(!preview)friend.flash=.16
}
function companionTick(dt){
 if(!friend||run.pet<0)return
 const j=run.pet,r=companionRoster[j],up=evolved(j)
 friend.x+=(hero.x-23+cos(clock)*6-friend.x)*dt*7
 friend.y+=(hero.y-15+4*sin(clock*3)-friend.y)*dt*7
 friend.flash=max(0,(friend.flash||0)-dt)
 if(!foes.length)return
 if(j===4&&(friend.shield=(friend.shield??1)-dt)<=0){
 let n=0
 for(const s of shots)if(s.t>0&&s.bad&&dist(hero,s)<95){
 s.t=0;burst(s,r.color);if(++n===(up?2:1))break
 }
 friend.shield=n?2:.12
 }
 if((friend.cd-=dt)>0)return
 const target=foes.filter(e=>e.hp>0).sort((a,b)=>dist(a,hero)-dist(b,hero))[0]
 if(!target)return
 friend.cd=r.delay
 if(j===3)hero.stamina=min(10,hero.stamina+(up?2:1))
 companionAttack(j,up,target)
}
function companionDemo(j,up,x,y,t,w=82){
 const r=companionRoster[j],path=up?r.ascended:r.path,col=affinity[r.element][2]
 const target={x:200,y:150}
 let count=0,amount=0
 const u=t%1
 companionAttack(j,up,target,(p,a,speed,d,o)=>{
 count++;amount=d
 let dx=w*u,dy=sin(a)*u*46,heading=a
 if(o.orbit!=null){
 heading=o.orbit+tau*u+PI/2;dx=38+30*cos(o.orbit+tau*u);dy=22*sin(o.orbit+tau*u)
 }else if(path==='ring'||path==='nova'){
 heading=a+(o.turn||0)*u;dx=38+32*u*cos(heading);dy=30*u*sin(heading)
 }else if(path==='cage'){
 dx=40+(p.x-target.x)*.4*(1-u);dy=(p.y-target.y)*.38*(1-u)
 }else if(['rain','storm','meteor'].includes(path)){
 dx=40+(p.x-target.x)*.62;dy=60*u-30
 }else if(o.wave){dy=12*o.wave*sin(tau*u);heading=.7*o.wave*cos(tau*u)}
 else if(o.back){dx=sin(PI*u)*w;dy+=6*sin(tau*u);if(u>.5)heading=PI-a}
 else if(o.home){dy=sin(PI*u)*a*68;heading=a*cos(PI*u)}
 else if(o.bounce){dy=(1-Math.abs(4*u%2-1))*14*(a<0?-1:1)+sin(a)*u*30}
 const X=x+dx,Y=y+dy
 for(let n=0;n<4;n++)rect(X-n*2*cos(heading),Y-n*2*sin(heading),2,2,n<2?col:col+'88')
 facet(X,Y,heading,4,2,col);rect(X-1,Y-1,2,2,white)
 })
 return count+' x '+Number(amount.toFixed(1))+' base damage'
}
function originalPerk(j,up){
 return [up?'Twin homing darts':'Homing dart',up?'½ heart / 2 clears':'½ heart / 3 clears',up?'Five burning shots':'Three burning shots',up?'+2 stamina / 4s':'+1 stamina / 4s',up?'Block 2 shots / 2s':'Block 1 shot / 2s',up?'170px coin reach':'90px coin reach'][j]
}
function companionGoal(j){
 return '3% per dungeon room   /   Press E to befriend.'
}
function companionPage(dir){
 buddy=(floor(buddy/10)*10+dir*10+pets.length)%pets.length
}
function bondPage(){
 const j=buddy,r=companionRoster[j],up=mature(j),owned=save.pets.includes(j)
 const first=floor(j/10)*10,color=r.color,b=bonds[j],buff=roleBuffs[r.role]
 btn('<',25,56,32,24,()=>companionPage(-1))
 txt('Roster   '+(1+first/10)+' / 5',129,68,11,gold,'center')
 btn('>',199,56,32,24,()=>companionPage(1))
 for(let i=first;i<first+10;i++){
 const x=25+i%2*105,y=87+floor((i-first)/2)*50
 const known=save.pets.includes(i),active=i===j
 const hot=mouse.x>=x&&mouse.x<x+101&&mouse.y>=y&&mouse.y<y+46
 box(x,y,101,46,active?'#3e3042':hot?'#322940':'#1a192d',active?color:hot?white:'#514461')
 if(hot)buttons.push(()=>buddy=i)
 showBuddy(i,x+19,y+22,3,mature(i))
 fitText(pets[i][0],x+37,y+16,61,11,known?white:muted)
 fitText((save.favorite??0)===i?'STARTER':!known?'LOCKED':mature(i)?'AWAKE':companionRoster[i].role,x+37,y+31,59,8,known?petColors[i]:muted)
 }
 fitText(r.species+'   /   '+r.role,244,67,213,13,white)
 txt(r.element+'   /   '+affinity[r.element][1],613,67,11,affinity[r.element][2],'right')
 for(let i=0;i<2;i++){
 const x=244+i*189,tint=i?color:muted
 box(x,87,181,146,ink,i?color:'#655070')
 fitText(i?'AWAKE   '+r.form:'BASE   '+r.name,x+9,101,164,11,i?color:white)
 glow(x+43,144,35,color+'44');shadow(x+43,172,24)
 showBuddy(j,x+43,143+sin(clock*3)*2,6,!!i)
 const damage=companionDemo(j,!!i,x+83,145,clock*.87,78)
 fitText(flights[i?r.ascended:r.path],x+8,187,165,10,white)
 fitText('+'+buff[i+1]+'% '+buff[0],x+8,204,165,10,tint)
 fitText([1,3,4,5].includes(j)?originalPerk(j,!!i):damage,x+8,221,165,10,tint)
 }
 fitText(r.attack+'   /   Every '+r.delay+'s',244,249,275,11,white)
 txt(!owned?'LOCKED':up?'AWAKENED':'BOND',613,249,10,gold,'right')
 fitText(owned?bondText(j):companionGoal(j),244,269,369,11,color)
 const pct=up?1:owned&&save.checkpoint?.run?.starter===j?(save.checkpoint.run.assists||0)/assistGoal:0
 rect(244,282,370,4,panel);rect(244,282,370*clamp(pct,0,1),4,color)
 if(owned)btn((save.favorite??0)===j?'Starting companion':'Set as starting companion',244,301,370,31,()=>{save.favorite=j;persist()},(save.favorite??0)===j)
 else txt('Campaign and Endless   /   Halls and crypts',428,316,10,muted,'center')
}

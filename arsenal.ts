// Ten schools of craft. Each has ten named relic lines and its own enamel palette.
const schools=[
 'Brass Ashlar Rivet Bellfound Copper Flint Buckler Bronze Tinfall Ironclad',
 'Ember Cinder Coalheart Sear Wildfire Char Kiln Pyre Torchfall Scorch',
 'Rime Glacier Sleet Floe Winterbite Coldglass Avalanche Hoarfrost Firn Icebound',
 'Briar Moss Alder Nightroot Petal Yew Spore Hemlock Fern Greenheart',
 'Brine Reef Abyssal Narwhal Tidemark Foam Pearl Squallwake Kelp Saltwind',
 'Volt Arc Thunderhead Static Fulmin Stormwire Sparkbolt Tempest Skyhook Surge',
 'Solar Daybreak Halo Suncrest Gilded Auric Beacon Radiant Noonstar Dawn',
 'Gloom Moonveil Starless Dusk Nightfall Lunar Shroud Shade Whisper Umbral',
 'Ruby Heartwood Sanguine Thorn Rose Vesper Crimson Redfang Marrow Garnet',
 'Void Rift Eclipse Eventide Zenith Nebula Quasar Null Starforge Singularity'
].map(s=>s.split(' '))
const pigments=['ffbd65','ff643a','67d6ff','82df58','38e5be','aba1ff','ffe454','cb7aff','ff4978','6594ff']
const styles=['Foundry','Inferno','Glacier','Grove','Ocean','Tempest','Sun','Moon','Blood','Cosmos']
const trims=['ffe3ab','ffe259','eaffff','e8fe8c','a9ffec','74faff','fffac8','ffc4fc','ffbdb0','f59aff']
const armorForms=[
 'Sallet Visor Hood Armet Crown Helm Mask Casque Coif Circlet Kettle Barbute Bascinet Cap Greathelm',
 'Cuirass Brigandine Mantle Hauberk Vest Aegis Harness Carapace Coat Plackart Corselet Plate Jack Mail Panoply',
 'Greaves Faulds Legguards Tassets Cuisses Chausses Spurs Scales Trousers Shins Kneeguards Chaps Skirts Lames Gaiters',
 'Treads Sabatons Striders Walkers Stompers Soles Talons Waders Runners Clogs Hightops Sandals Brogues Marchers Kicks'
].map(x=>x.split(' '))
const forms=baseNames.concat(armorForms)
const shape=(i,j)=>j<15?j:(j+floor(j/15)*4+i*2)%15
const names=slots.map((_,i)=>Array.from({length:100},(_,j)=>{
 let prefix=schools[floor(j/10)][(j+i*3)%10]
 let noun=forms[i][shape(i,j)]
 return prefix+' '+noun
}))
// Avoid shared component names across sockets.
const usedNames=new Set()
names.forEach((row,i)=>row.forEach((n,j)=>{
 if(usedNames.has(n))names[i][j]=n+' '+slots[i]
 usedNames.add(names[i][j])
}))
function part(i,j){
 if(i===12)return {i,j,id:'12:'+j,name:blades[j].name,family:j,q:j,cut:j,curse:false}
 let q=shape(i,j),family=floor(j/10),cut=j%10
 return {i,j,id:i+':'+j,name:names[i][j],curse:q===14,q,family,cut}
}
function describe(p){
 let g=gear.slice();g[p.i]=p;let z=stats(g)
 return [Math.round(z.dmg)+' x '+z.pellets+' damage', (1/z.delay).toFixed(2)+'/s',z.cap+' rounds',z.speed+' speed',Math.round((1-z.armor)*100)+'% guard']
}
function property(p){
 if(p.trophy!=null){let a=trophySkill(p.trophy);return 'Every 4th shot / '+elements[a.element]+' '+paths[a.form]}
 if(p.special)return p.i===7?'Double ultimate damage':p.i===9?'35% less damage':'Half roll cooldown'
 if(p.empty)return "Empty socket"
 if(p.i===7)return "ULT / "+ultName(p)
 if(p.i===6)return 'Underbarrel passive'
 if(p.i<8)return traits[p.i][p.q]
 return ['Critical chance','Damage reduction','Dodge recovery','Move speed'][p.i-8]+' +'+[p.q+2+(p.family%4),8+p.q+p.family,5+p.q+p.family,6+p.q*2+p.family][p.i-8]+(p.i===11?'':'%')
}
function restoreGear(){
 for(let i=0;i<12;i++)if(!gear[i]){gear[i]=part(i,0);bag.push(gear[i])}
 gear=gear.map(restored);bag=bag.map(restored)
 for(let t of rooms)for(let o of t.loot)o.p=restored(o.p)
}
function tint(hex,n){return '#'+[0,2,4].map(i=>clamp(floor(parseInt(hex.slice(i,i+2),16)*n),0,255).toString(16).padStart(2,'0')).join('')}
const icons=new Map()
const iconsBySchool=[
 ['01110','11011','10001','11011','01110'],
 ['00100','01101','11111','11011','01110'],
 ['10101','01110','11111','01110','10101'],
 ['00111','01111','11011','11110','10000'],
 ['00011','00110','01101','11011','01110'],
 ['00111','01110','11111','00110','01100'],
 ['00100','10101','01110','10101','00100'],
 ['01100','11000','11000','11001','01110'],
 ['00100','01110','11111','11011','01110'],
 ['10001','01010','00100','01010','10001']]
const boltMasks=[
 ['000000','111110','111111','111110','000000'],
 ['011100','111110','111111','111110','011100'],
 ['001000','101100','111111','101100','001000'],
 ['100000','111100','011111','111100','100000'],
 ['000100','001110','111111','001110','000100'],
 ['000110','011100','111111','001100','011000'],
 ['010000','101110','011111','101110','010000'],
 ['001000','011100','111110','011100','001000'],
 ['110100','011110','001111','011110','110100'],
 ['011110','110011','100001','110011','011110'],
 ['010010','111111','111111','111111','010010'],
 ['000000','000110','111111','000110','000000'],
 ['110100','011010','001111','011010','110100'],
 ['001000','011100','110111','011100','001000'],
 ['100100','011110','111111','011110','100100']]
function stamp(p,x,y,w){c.drawImage(icon(p),Math.round(x),Math.round(y),w,w)}
let sheet=0,focusItem=null
function selectSlot(i){slot=i;sheet=0;focusItem=null}
function fitText(str,x,y,w,size=12,col=white){
 c.save();c.font='700 '+size+'px Vault,Pixel,monospace';c.textBaseline='middle';c.textAlign='left';c.fillStyle=col;c.fillText(str,x,y,w);c.restore()
}
function arsenal(book){
 let list=book?names[slot].map((_,j)=>part(slot,j)):bag.filter(p=>p.i===slot)
 let count=Math.ceil(list.length/20);sheet=clamp(sheet,0,count-1)
 let view=list.slice(sheet*20,sheet*20+20),sel=focusItem?.i===slot?focusItem:gear[slot]
 slots.forEach((s,i)=>btn(s,16,54+i*24,101,21,()=>selectSlot(i),i===slot))
 view.forEach((p,k)=>{
 let x=128+k%5*56,y=54+floor(k/5)*60,hot=mouse.x>=x&&mouse.x<x+52&&mouse.y>=y&&mouse.y<y+56,eq=!book&&gear[slot].id===p.id
 if(hot){sel=p;buttons.push(()=>{focusItem=p;if(!book){equip(p);tone(645)}})}
 box(x,y,52,56,hot?'#473452':eq?'#3c3028':'#191728',hot?white:eq?gold:p.curse?red:'#52405c')
 stamp(p,x+5,y+1,42);fitText(p.name.split(' ')[0],x+4,y+48,44,9,eq?gold:white)
 if(p.curse)txt('!',x+3,y+8,10,red)
 if(book&&save.seen.includes(p.id))rect(x+44,y+4,4,4,blue)
 })
 function flip(n){sheet=(sheet+n+count)%count;focusItem=list[sheet*20]}
 btn('<',128,302,42,28,()=>flip(-1));btn('>',362,302,42,28,()=>flip(1))
 txt('Page '+(sheet+1)+' / '+count+'    ·    '+list.length+(list.length===1?' item':' items'),266,317,11,white,'center')
 let p=sel,a='#'+pigments[p.family]
 box(414,54,210,284,'#171524','#624f6a')
 glow(518,113,69,a+'44');stamp(p,463,57,110)
 fitText(tiers[tier(p)]+'   '+odds(p)+'   Case '+odds(p,true),425,175,188,10,colors[tier(p)])
 fitText(p.name,425,194,188,16)
 fitText(property(p),425,211,188,11,blue)
 let ability=signature(p)
 fitText(ability.disabled?'NO PASSIVE':triggers[ability.event].toUpperCase(),425,228,188,10,gold)
 if(!ability.disabled)fitText(elements[ability.element]+' '+paths[ability.form],425,241,188,13,white)
 let values=describe(p)
 fitText(values[0]+'   ·   '+values[1]+'   ·   '+values[4],425,256,188,11)
 fitText(values[2]+'   ·   '+values[3],425,269,188,11)
 
 if(slot===2)drawBolt({x:480+(clock*85)%121,y:287,vx:1,vy:0,ammo:p,path:[]},true)
 else if(slot>=8){c.save();c.translate(517,291);let g=gear.slice();g[slot]=p;knightHD(0,1,35,g);c.restore()}
 else{let g=gear.slice();g[slot]=p;gun(508,289,0,2,g)}
 fitText(p.curse?'Curse   +8% dealt / +35% taken':book?(save.seen.includes(p.id)?'Discovered':'Undiscovered'):gear[slot].id===p.id?'Equipped':'Click to equip',425,319,190,11,p.curse?red:gold)
 txt(book?save.seen.filter(id=>/^([0-9]|1[01]):/.test(id)).length+' / 1,200 discovered   ·   Blue marks show collected gear':'Hover to preview   /   Click to equip   /   TAB to return',128,345,10,muted)
}
const schoolEffects=['Steady aim','Power','Velocity','Reload','Capacity','Fire rate','Critical','Dodge','Siphon','Strafe']
function stats(g=gear){
 let z=basicStats(g),[helm,plate,legs,boots]=g.slice(8)
 let mods=Array(10).fill(0)
 for(let p of g)mods[p.family]+=p.j===0?0:1+p.cut*.08
 let [aim,power,flight,load,capacity,rate,crit,dodge,leech,stride]=mods
 z.spread*=1/(1+.12*aim);z.dmg*=1+min(.07,.012*power)+g[0].j*.0005+g[2].j*.0003
 z.velocity*=1+.08*flight+g[4].j*.001
 z.reload/=1+.08*load+g[1].j*.002
 z.cap+=Math.ceil(capacity*2);z.delay/=1+min(.06,.008*rate)+g[3].j*.00025
 z.armor*=1-(8+plate.q+plate.family)*.01
 z.speed+=6+2*boots.q+boots.family+Math.round(4*stride)+floor(g[5].j/10)
 z.dmg*=1+g[7].j*.0005
 if(z.k===11)z.pellets++
 // Budget multi-shot and burst builds by sustained direct damage.
 z.delay=max(.06,z.delay)
 let interval=z.r===2?(z.delay+.15)/3:z.r===3?max(.42,z.delay):z.delay
 // Keep per-shot damage independent of magazine size and reload upgrades.
 let sustained=(interval+min(.045,interval*.32))/z.pellets
 let raw=z.dmg/sustained
 let matched=setCount(g)
 if(matched>=2)z.armor*=.9
 if(plate.special)z.armor*=.65
 z.armor*=1-.05*(run?.plate||0)
 z.speed+=(matched>=3?14:0)+(run?.speed||0)
 if(rooms[room]?.weather==='Blizzard'&&!rooms[room].clear)z.speed*=.83
 z.cap+=run?.capacity||0
 z.dmg=basePower()*(1+(run?.power||0))*(matched===4?1.25:1)*sustained*clamp(raw,56,145+45*(1-Math.exp(-max(0,raw-145)/200)))
 z.velocity*=1+companionBuff('Scout')
 z.speed*=1+companionBuff('Runner')
 z.armor*=1-companionBuff('Warden')
 z.dmg*=1+companionBuff('Striker')
 z.reload/=1+companionBuff('Artificer')
 return {...z,crit:min(.65,companionBuff('Hexer')+.01*(helm.q+2+helm.family%4+crit*3)),roll:(boots.special?.5:1)/(1+(5+legs.q+legs.family)*.01+dodge*.08),leech:min(2,leech)}
}
function drawBolt(s,preview=false){
 if(s.blade)return spinBlade(s)
 const p=s.ammo||part(2,s.bad?81:55),f=p.family,q=p.q,a=s.tint||'#'+pigments[f],h=s.tint?white:'#'+trims[f],trail=s.path||[]
 c.save();c.translate(Math.round(s.x),Math.round(s.y));c.rotate(atan2(s.vy,s.vx))
 if(preview)c.scale(1.6,1.6)
 let n=preview?22:s.bad?5:min(14+p.cut,trail.length)
 for(let i=1;i<=n;i++){
 let point=trail[trail.length-i],phase=i*.73+clock*15
 let dx=-i*1.6-3,dy=0
 if(point){let t=atan2(s.vy,s.vx);dx=(point.x-s.x)*cos(t)+(point.y-s.y)*sin(t);dy=(point.y-s.y)*cos(t)-(point.x-s.x)*sin(t)}
 c.globalAlpha=(1-i/(n+1))*.9
 if(f===5||q===5)dy+=Math.round(sin(i*2+floor(clock*16))*2)
 if(f===4||f===9||f===7)dy+=sin(phase)*2
 if(f===1||f===3||f===8)dy+=sin(i*7+clock*24)*i*.17
 rect(dx,dy-1,preview?3:5,f===1?4:2,i%3?h:a)
 if(q===6||q===1||q===14)rect(dx,dy+sin(i*3+clock*9)*3,4,2,i%2?gold:red)
 if(q===4||q===12)rect(dx,dy,5,1,white)
 if(q===7||q===9)rect(dx,dy+sin(phase)*4,2,3,q===7?'#90fb41':red)
 if(q===3||q===8)rect(dx,dy+cos(phase)*3,2,2,h)
 if((f===2||q===2)&&i%5===0){rect(dx,dy-3,1,7,h);rect(dx-2,dy,5,1,h)}
 if(f===6||q===11)rect(dx,dy+3,3,1,a)
 if(f===9||q===5)rect(dx,-dy-2,3,1,a)
 if(f===3&&i%4===0)rect(dx,dy+3,3,2,a)
 }
 c.globalAlpha=1
 glow(0,0,12,s.bad?'#ff225599':a+'77');let rows=boltMasks[q]
 if(s.bad){rect(-7,-2,14,4,'#ff3056');rect(-3,-6,6,12,'#ff3056')}
 for(let j=0;j<5;j++)for(let i=0;i<6;i++)if(rows[j][i]==='1')rect(-6+i*2,-5+j*2,2,2,j===2?white:j<2?h:a)
 c.fillStyle=white;c.fillRect(-4,-.5,8,1);c.fillStyle=h;c.fillRect(-8,-.5,4,.5)
 for(let k=0;k<p.cut%4;k++)rect(-4+k*2,-2,1,4,a)
 c.restore()
}
// Read the same build as combat, including effects shared by multiple sockets.
function swapMetrics(loadout){
 const z=stats(loadout)
 return [
 ['Damage / pellet',z.dmg],
 ['Pellets',z.pellets],
 ['Fire rate',1/z.delay,'/s'],
 ['Magazine',z.cap],
 ['Reload time',z.reload,'s',true],
 ['Critical chance',100*(z.crit+(z.a===13?.24:0)),'%'],
 ['Move speed',z.speed],
 ['Damage taken',100*z.armor*(1+.35*z.curse),'%',true],
 ['Dodge cooldown',z.roll,'s',true],
 ['Spread angle',((z.pellets-1)*.118+.05)*z.spread*180/PI,'°',true],
 ['Bullet speed',z.velocity*(z.a===11||z.b===2?1.4:1)],
 ['Siphon / proc',.12*(([2,7,13].includes(z.k)||z.a===9?.85:0)+z.leech*.06)],
 ['Ult base damage',loadout[7].empty?0:ultDamage(loadout[7])]
 ]
}
function swapRows(p){
 const next=gear.slice();next[p.i]=p
 const before=swapMetrics(gear),after=swapMetrics(next)
 const primary=[0,3,0,2,1,6,0,12,5,7,8,6][p.i]
 return before.map(([name,old,unit='',lower=false],i)=>{
 let value=after[i][1],delta=value-old,changed=Math.abs(delta)>1e-7
 let digits=2
 while(changed&&old.toFixed(digits)===value.toFixed(digits)&&digits<6)digits++
 const fmt=n=>String(Number(n.toFixed(digits)))+unit
 return {name,before:fmt(old),after:fmt(value),changed,better:lower?delta<0:delta>0,primary:i===primary}
 }).filter(row=>row.changed||row.primary)
}
function compareLoot(o){
 if(o.p.i===12||run.blade&&o.p.i<8)return bladeComparison(o)
 const p=o.p,old=gear[p.i],same=!old.empty&&old.id===p.id,rows=swapRows(p)
 const green='#76efa5',loss='#ff8189',w=245,h=(same?101:153)+rows.length*14
 const x=o.x<320?384:11,y=clamp(Math.round(hero.y-h/2),39,325-h)
 c.save();c.translate(x,y)
 box(0,0,w,h,'#100f1ef7','#766383');gild(0,0,w,h,gold)
 function item(entry,top,tag,col){
 rect(4,top,w-8,48,col+'0c')
 if(entry.empty){txt("EMPTY SOCKET",12,top+24,11,muted);return}
 stamp(entry,7,top+3,41)
 fitText(tag+"   /   "+tiers[tier(entry)],53,top+8,170,9,col)
 fitText(label(entry),53,top+21,182,13,white)
 fitText(property(entry)+(entry.j&&entry.trophy==null&&!entry.special?'   /   '+schoolEffects[entry.family]:''),53,top+32,182,10,col)
 fitText(signature(entry).text,53,top+42,182,10,col)
 }
 item(p,4,(same?'EQUIPPED':'+  GAIN')+'    /    '+slots[p.i].toUpperCase(),same?muted:green)
 if(!same)item(old,56,'−  GIVE UP',loss)
 let line=same?61:113
 txt('BUILD STATS',10,line,9,muted);txt('NOW',156,line,9,muted,'right')
 txt('AFTER',234,line,9,muted,'right')
 for(let r of rows){
 line+=14
 let color=!r.changed?muted:r.better?green:loss
 txt(r.name,10,line,10,white)
 txt(r.before,156,line,10,muted,'right')
 txt(r.changed?'>':'=',172,line,11,color,'center',700)
 txt(r.after,234,line,11,color,'right',700)
 }
 rect(9,h-25,w-18,1,'#44394f')
 const poor=run.gold<o.price
 let action=same?'Already equipped':poor?'Need '+(o.price-run.gold)+' more gold':o.price?'[E] Buy & swap':'[E] Swap equipment'
 txt(action,10,h-13,11,poor?loss:gold,'left',700)
 txt(o.price?o.price+' G':'FREE',w-11,h-13,11,poor?loss:gold,'right',700)
 c.restore()
}


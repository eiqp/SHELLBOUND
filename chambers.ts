// Furniture footprints are the bases of the drawings. Tall objects rise north.
const roomFittings=[
 [['slots',172,129,63,19],['slots',468,129,63,19],['wheel',183,236,52,29],['poker',450,234,68,27]],
 [['stall',171,128,68,18],['stall',469,128,68,18],['relics',166,239,50,21],['potions',464,249,58,17]],
 [['stacks',175,129,78,16],['stacks',465,129,78,16],['desk',175,235,65,20],['stacks',473,248,61,15]],
 [['furnace',169,129,63,17],['rack',467,120,62,17],['anvil',197,234,45,19],['quench',466,246,49,19]],
 [['effigy',173,122,32,19],['effigy',467,122,32,19],['brazier',221,236,27,23],['brazier',419,236,27,23]],
 [['planet',177,128,43,15],['planet',463,128,43,15],['obelisk',157,241,19,16],['obelisk',483,241,19,16]]
]
function furnish(t){
 if(t.walls?.[0]?.piece||t.host==null)return
 t.walls=roomFittings[t.host].map(([piece,x,y,w,h])=>({piece,x,y,w,h,style:0}))
}
const trades=[
 [['Temper weapon','Add 10% of base damage for this run.',32,'temper',5],['Reinforce armor','Reduce damage taken by 5% for this run.',26,'plate',4],['Repair armor','Restore up to 3 hearts now.',15]],
 [['Vault atlas','Open the hidden passage and reveal its room.',0],['Stamina study','Add 15% of base stamina recovery this run.',24,'study',4],['Last chapter','Survive one lethal hit with up to 3 hearts.',50]]
]
function useWard(){
 if(!run.ward)return false
 run.ward=false
 changeHealth(30);hero.inv=2.5
 burst(hero,blue,44);msg('Last chapter   /   Ward consumed');tone(300,.6,'triangle',.1,1100)
 checkpoint()
 return true
}
function tradeReason(book,i){
 let [name,desc,cost,key,cap]=trades[+book][i]
 if(!cost)return rooms[SECRET_ROOM].hidden?'':'Open'
 if(rooms[book?63:64].served)return 'Used'
 if(key&&(run[key]||0)>=cap)return 'Max'
 if(!book&&i===2&&hero.hp>=maxLife())return 'Full'
 if(book&&i===2&&run.ward)return 'Ready'
 return ''
}
function trade(i){
 if(mode!=='deal'||!['Smith','Keeper'].includes(deal))return
 let book=deal==='Keeper',counter=rooms[book?63:64]
 let [name,desc,cost,key]=trades[+book][i],reason=tradeReason(book,i)
 if(reason){dealNote=reason==='Used'?'One paid service per floor.':name+'   /   '+reason;return}
 if(run.gold<cost){dealNote='Need '+(cost-run.gold)+' more gold';return}
 if(!cost){
 rooms[SECRET_ROOM].hidden=false
 dealNote='South gate open in room '+(rooms[SECRET_ROOM].main+1)
 }else{
 run.gold-=cost;counter.served=name
 if(key)run[key]=(run[key]||0)+1
 if(book){if(i===1)run.recovery+=.15;else run.ward=true}
 else if(i===0)run.power+=.1
 else if(i===2)changeHealth(30)
 dealNote=name+'   /   '+(key?'Level '+run[key]:book?'Ward ready':'Health restored')
 }
 lastTrade=deal;tradeUntil=clock+2
 tone(book?440:185,.34,'triangle',.1,book?990:490)
 checkpoint()
}
function residentTalk(){
 const book=deal==='Keeper',col=book?livery[2]:livery[3],counter=rooms[book?63:64]
 mid(book?'THE KEEPER':'THE SMITH',34,21,col)
 mid('One paid service per floor    /    '+run.gold+' gold',61,12,gold)
 box(18,80,604,218,ink,col);gild(18,80,604,218,col)
 glow(116,181,95,col+'47');residentSprite(deal,116,250,3.5,true,lastTrade===deal&&clock<tradeUntil)
 txt(book?'LIBRARY':'FORGE',116,274,14,col,'center')
 trades[+book].forEach(([name,desc,cost,key,cap],i)=>{
 let y=95+i*65,hot=mouse.x>=214&&mouse.x<605&&mouse.y>=y&&mouse.y<y+58
 let reason=tradeReason(book,i),accent=reason?muted:hot?gold:col
 box(214,y,391,58,hot?'#3e3049':panel,accent)
 stamp(part((book?[7,11,9]:[0,9,8])[i],(book?[71,41,89]:[15,54,84])[i]),220,y+8,42)
 txt(name+(key?'   '+(run[key]||0)+'/'+cap:''),271,y+18,13,accent)
 fitText(!cost&&reason?'South gate in room '+(rooms[SECRET_ROOM].main+1):desc,271,y+40,321,11,white)
 txt(reason||(cost?cost+' G':'Free'),591,y+18,11,reason?muted:cost>run.gold?red:gold,'right')
 if(hot)buttons.push(()=>trade(i))
 })
 mid(dealNote||(counter.served?'Purchased   /   '+counter.served:'Select a service'),316,12,col)
 mid('Esc to leave',340,10,muted)
}
const decorPalette=[
 ['#41132a','#75233c','#dfa944'],['#180f2d','#3c245e','#cd95ff'],['#33202a','#563436','#91dbb0'],
 ['#211c25','#493039','#ed7639'],['#240f1b','#481426','#fc544b'],['#0b1630','#192b48','#69def8']
]
function chamberDecor(t){
 const j=t.host,[base,midTone,accent]=decorPalette[j]
 const wood=j===2,brick=j===3
 c.save();c.beginPath();c.rect(40,48,560,272);c.clip()
 rect(40,48,560,272,base)
 for(let r=0;r<23;r++)for(let k=-1;k<27;k++){
 let w=wood?66:brick?32:24,h=wood?13:brick?17:24,x=40+k*w+(wood||brick?r%2*w/2:0),y=48+r*h
 if(x>600||y>=320)continue
 rect(x,y,w-1,h-1,(k+r)%2?midTone:base)
 rect(x,y,w-1,1,'#ffffff12')
 if(wood)rect(x+5,y+3+(r*3+k*5)%8,32,1,'#e1a87721')
 else if(brick){rect(x+3,y+3,2,2,'#a29992');rect(x+w-6,y+h-6,2,2,'#251829')}
 else if(j===0||j===1)facet(x,y,PI/2,4,3,accent+'55')
 }
 if(j<3){
 box(252,51,136,257,j===0?'#11504a':j===1?'#372049':'#174142',gold)
 box(257,55,126,249,j===0?'#103936':j===1?'#30173f':'#183b38',accent)
 for(let k=0;k<14;k++)for(let x of [264,376])facet(x,63+k*17,PI/2,6,3,gold)
 for(let i=0;i<5;i++)for(let x of [70,570])rect(x,60+i*55,2,28,accent+'66')
 if(j===0){
 for(let k=0;k<42;k++)for(let y of [53,311])disk(52+k*13,y,2,(k+floor(clock*7))%5?bronzeColor: white)
 for(let i=0;i<4;i++)cardSuit(290+i*20,218,i,6)
 }
 }else if(j===3){
 for(let x of [76,278,354,556]){
 box(x,48,9,272,'#521a13',ink)
 for(let k=0;k<27;k++)rect(x+2,49+10*k,5,8,sin(k+clock*3)>.23?'#ffbd52':'#fa5625')
 for(let y of [72,155,211,286])box(x-4,y,17,9,'#736060',ink)
 }
 for(let k=0;k<5;k++)rect(167+k*5,135,2,95,'#cb563442')
 }else{
 glow(320,181,175,accent+'44')
 for(let r of [60,67,101,109])halo(320,180,r,accent+'a0',1,.85)
 for(let k=0;k<16;k++){
 let a=k*PI/8+(j===5?clock*.16:0)
 facet(320+cos(a)*85,180+sin(a)*71,a,10,4,accent)
 if(j===5)disk(50+(k*137)%526,61+(k*89)%235,1,white)
 if(j===4&&k%2===0)beam(320+101*cos(a),180+86*sin(a),320+101*cos(a+PI*.75),180+86*sin(a+PI*.75),'#ee495947',2)
 }
 if(j===5)for(let k=0;k<105;k++)rect(40+k*157%554,50+k*k*11%263,1,1,sin(clock*3+k)>.5?white:'#4990b9')
 }
 for(let x of [42,595])rect(x,48,3,272,accent+'aa')
 c.restore()
}
const bronzeColor='#ae6d36'
function cardSuit(x,y,k,r){
 const v=k%2?'#fc4852':'#f7df94'
 if(k===1||k===2){
 const dir=k===1?1:-1
 disk(x-r*.42,y-dir*2,3,v);disk(x+r*.42,y-dir*2,3,v)
 for(let i=0;i<6;i++)rect(x-5+i,y+i*dir,11-2*i,1,v)
 if(k===2)rect(x-1,y,3,7,v)
 }else if(!k){
 for(let a=0;a<3;a++)disk(x+4*sin(a*tau/3),y-3*cos(a*tau/3),3,v)
 rect(x-1,y,3,7,v)
 }else for(let i=-6;i<=6;i++){let w=5-floor(Math.abs(i)*.8);rect(x-w,y+i,w*2,1,v)}
}
function chamberFurniture(t){
 const iron='#55536a',lit='#b3c0d0',wood='#72402c',dark='#361d25',oak='#b46b39',teal='#155449'
 function band(x,y,w,h,fill,edge){
 box(x,y,w,h,fill,ink);rect(x+2,y+1,w-4,2,edge);rect(x+1,y+h-3,w-2,2,'#0000004d')
 }
 function book(x,y,tilt){
 c.save();c.translate(x,y);c.rotate(tilt)
 box(-18,-10,36,24,wood,ink);rect(-16,-10,32,21,white);rect(-1,-10,2,21,'#b58152')
 for(let i=0;i<5;i++)for(let k of [-13,3])rect(k,-6+i*3,8+i%3,1,wood)
 c.restore()
 }
 function sparks(x,y){
 for(let i=0;i<17;i++){
 let d=(clock*24+i*19)%51
 rect(x+sin(i*32+d*.08)*22,y-d,1+i%2,2,d>32?'#da4727':gold)
 }
 }
 function fire(x,y,w){
 glow(x,y-14,w*1.6,'#ff55128f')
 for(let i=-w;i<=w;i+=2){
 let h=floor((1-Math.abs(i)/(w+2))*(23+sin(clock*9+i*.4)*7+cos(clock*15+i)*5)+4)
 rect(x+i,y-h,2,h,'#fa451c');rect(x+i,y-h*.61,2,h*.61,gold);rect(x+i,y-h*.3,2,h*.3,'#fff0ae')
 }
 sparks(x,y)
 }
 function chips(x,y,n){
 for(let k=0;k<n;k++){let v=[red,blue,gold][n%3]
 box(x,y-k*3,11,5,v,ink);rect(x+2,y+1-k*3,2,2,white);rect(x+7,y+1-k*3,2,2,white)}
 }
 function vial(x,y,k){
 let col=[red,blue,'#cb7eff','#8fd954'][k%4]
 box(x-3,y-13,7,8,'#9296b7',ink);disk(x,y-4,7,ink);disk(x,y-4,6,col)
 rect(x-3,y-7,2,4,white);rect(x-2,y-14,5,3,oak);glow(x,y-5,13,col+'55')
 }
 for(let o of t.walls){
 let {x,y,w,h,piece}=o,l=x-w,v=y+h,bw=w*2
 shadow(x,v-1,w*.86)
 switch(piece){
 case 'slots':
 for(let k=-1;k<=1;k++){
 let u=x+k*41
 band(u-19,v-64,38,64,'#72233d',gold)
 box(u-16,v-56,32,12,ink,bronzeColor)
 txt('777',u,v-50,10,gold,'center')
 box(u-17,v-42,34,20,ink,gold)
 for(let r=-1;r<=1;r++){
 let i=(k+r+4+floor(clock*3+r*.23))%4
 cardSuit(u+r*10,v-32,i,4)
 }
 for(let q=0;q<6;q++)rect(u-15+q*6,v-61,2,2,(floor(clock*5)+q)%2?gold:white)
 band(u-16,v-20,32,10,iron,lit)
 rect(u-7,v-17,14,2,ink);disk(u+11,v-15,2,red)
 box(u-9,v-8,18,7,ink,bronzeColor)
 }
 break
 case 'wheel':
 band(l,v-44,bw,44,wood,gold)
 for(let i=-42;i<=42;i++){
 let a=floor(Math.sqrt(42*42-i*i)*.75)
 rect(x+i,v-36-a,1,2*a+1,ink)
 }
 for(let i=0;i<24;i++){
 let a=i*PI/12+clock*.46
 beam(x+10*cos(a),v-36+8*sin(a),x+36*cos(a),v-36+26*sin(a),i===0?teal:i%2?red:iron,6)
 }
 halo(x,v-36,40,gold,3,.75);halo(x,v-36,32,bronzeColor,2,.75)
 disk(x,v-36,11,bronzeColor);disk(x,v-38,7,gold)
 disk(x+35*cos(clock*2),v-36-26*sin(clock*2),3,white)
 chips(l+3,v-8,4);chips(l+bw-15,v-10,3)
 break
 case 'poker':
 band(l,v-54,bw,54,wood,oak);box(l+4,v-51,bw-8,40,teal,gold)
 for(let i=0;i<5;i++){
 let u=x-41+i*17
 box(u,v-41,16,22,white,ink)
 txt(['A','K','Q','J','10'][i],u+8,v-30,10,red,'center')
 }
 chips(l+7,v-21,5);chips(x+w-19,v-16,4);chips(x+8,v-7,2)
 break
 case 'stacks':
 band(l,v-76,bw,76,dark,oak)
 for(let i=0;i<3;i++){
 let base=v-8-i*22
 for(let a=l+7;a<x+w-9;){
 let k=(a*17+i*79+y*3)%43,width=4+k%4,height=11+k%8
 let col=['#7d3435','#d18c40','#397975','#4f5a97','#876483','#b25f45','#77a583'][k%7]
 rect(a,base-height,width-1,height,col);rect(a,base-height+2,width-1,1,gold);rect(a,base-3,width-1,1,pearlInk)
 rect(a,base-height,1,height,'#ffffff40');a+=width
 }
 band(l+3,base,bw-6,6,wood,oak)
 }
 for(let u of [l+2,x-3,x+w-9])band(u,v-74,7,71,wood,oak)
 band(l-2,v-80,bw+4,8,wood,gold)
 if(y<180)for(let k=0;k<2;k++){
 let u=x+(x<320?29:-29)
 beam(u-10+k*20,v-61,u+4+k*20,v,oak,4)
 for(let z=0;z<5;z++)rect(u-10+z*3,v-57+z*12,21,3,oak)
 }
 break
 case 'desk':
 band(l,v-40,bw,40,wood,oak);band(l+2,v-42,bw-4,29,oak,gold)
 book(x,v-30,-.1);torch(x+46,v-32,gold)
 for(let k=0;k<5;k++)band(l+10+k%2*4,v-24-k*5,25,6,k%2?teal:dark,white)
 for(let k of [-1,1]){box(x+31*k-22,v-12,44,10,dark,oak);disk(x+31*k,v-7,2,gold)}
 break
 case 'furnace':
 glow(x,v-39,98,'#ff59166e')
 band(l,v-64,bw,64,'#4a3541',iron)
 for(let i=0;i<5;i++)for(let k=0;k<6;k++)band(l+2+k*20,v-61+i*11,20,11,i%2?'#6e4140':'#815049','#ad6a4b')
 for(let size of [43,38,32]){
 let color=size===43?ink:size===38?iron:'#48191b'
 disk(x,v-37,size,color);rect(x-size,v-37,2*size,30,color)
 }
 fire(x,v-13,29)
 for(let i=-3;i<=3;i++)rect(x+8*i,v-32,3,22,'#37232b')
 band(l-2,v-11,bw+4,11,iron,lit)
 for(let k=-3;k<=3;k++)rect(x+k*14-4,v-8,8,4,'#fc7528')
 for(let u of [l+4,x+w-18]){band(u,v-87,14,72,iron,lit);band(u-2,v-91,18,8,iron,lit)}
 break
 case 'rack':
 band(l,v-64,bw,64,dark,oak)
 for(let k=0;k<8;k++)rect(l+4+k*15,v-60,13,57,wood)
 for(let k=-2;k<=2;k++){
 let u=x+k*22
 band(u-2,v-54,5,22,oak,gold)
 if(k%2){band(u-9,v-59,19,12,iron,lit);rect(u-1,v-58,3,10,gold)}
 else{band(u-4,v-44,9,27,iron,lit);rect(u-1,v-42,2,22,lit);facet(u,v-16,PI/2,9,4,lit);rect(u-8,v-46,17,4,gold)}
 }
 band(l,v-6,bw,6,iron,lit)
 break
 case 'anvil':
 band(x-29,v-24,58,24,wood,oak)
 for(let i=-2;i<=2;i++)rect(x+i*10,v-24,2,23,dark)
 for(let dy of [5,21])band(x-31,v-dy,62,5,iron,lit)
 band(x-24,v-32,48,8,iron,lit)
 for(let i=0;i<15;i++){let a=10+floor((i-8)**2*.21);rect(x-a,v-46+i,2*a,1,iron);rect(x-a,v-46+i,4,1,lit)}
 for(let i=0;i<12;i++)rect(x-46+i*2,v-56+i,84-2*i,1,i<3?white:lit)
 band(x-23,v-56,61,13,iron,lit);rect(x-12,v-59,32,5,'#ff963a')
 glow(x+4,v-60,26,'#ff6b2277');sparks(x+4,v-57)
 break
 case 'quench':
 band(l,v-40,bw,40,iron,lit);box(l+5,v-35,bw-10,22,'#205276',ink)
 for(let k=0;k<7;k++){
 let u=x-35+k*10
 rect(u,v-25+sin(clock*3+k)*4,8,2,blue)
 let p=(clock*.6+k*.31)%1
 c.globalAlpha=.4*(1-p);disk(u+sin(k+p*6)*6,v-31-46*p,4+floor(6*p),white);c.globalAlpha=1
 }
 for(let u of [l+5,x+w-13])band(u,v-38,8,36,wood,gold)
 break
 case 'stall':
 band(l,v-64,bw,64,dark,oak)
 for(let k=0;k<9;k++){
 let u=l+k*15
 let color=k%2?'#aa60b4':'#4c285d'
 rect(u,v-72,15,21,color);disk(u+7,v-51,7,color);rect(u,v-72,15,2,gold)
 }
 band(l,v-12,bw,12,wood,gold)
 for(let k=-2;k<=2;k++)vial(x+22*k,v-15,(k+2+x)%4)
 break
 case 'potions':case 'relics':
 band(l,v-33,bw,33,wood,gold)
 for(let k=0;k<3;k++){
 let u=x+(k-1)*30
 if(piece==='potions'){vial(u,v-22,k);vial(u+10,v-12,k+1)}
 else stamp(specialGear(k),u-14,v-41+sin(clock*3+k)*3,28)
 }
 break
 case 'brazier':case 'effigy':
 band(l,v-10,bw,10,iron,lit);band(l+6,v-33,bw-12,23,'#482133',red)
 if(piece==='brazier'){band(l,v-42,bw,10,bronzeColor,gold);fire(x,v-41,21)}
 else{
 glow(x,v-53,45,'#f3213366')
 for(let k of [-1,1]){
 beam(x+k*9,v-50,x+k*28,v-71,bronzeColor,8)
 facet(x+k*28,v-70,-PI/2,13,5,gold)
 }
 disk(x,v-52,21,ink);disk(x,v-53,19,'#d3ae91');rect(x-12,v-45,24,16,pearlInk)
 for(let k of [-1,1]){disk(x+k*9,v-52,6,ink);disk(x+k*9,v-52,3+floor(1.2*sin(clock*4)),red)}
 for(let k=-2;k<=2;k++)rect(x+k*5,v-37,2,9,ink)
 }
 break
 case 'planet':case 'obelisk':
 band(l,v-10,bw,10,iron,lit);band(l+6,v-27,bw-12,17,bronzeColor,gold)
 if(piece==='planet'){
 let z=v-50
 glow(x,z,53,'#37beff88')
 for(let k=0;k<3;k++){c.save();c.translate(x,z);c.rotate(clock*.44+k*PI/3);halo(0,0,33,gold,2,.42);disk(33,0,4,k?white:blue);c.restore()}
 disk(x,z,12,blue);disk(x-3,z-3,7,white)
 }else{
 for(let k=0;k<6;k++)rect(x-10,v-31-k*7,20,6,k%2?iron:'#353e5a')
 facet(x,v-72,-PI/2,16,10,blue);rect(x-1,v-69,3,40,blue)
 glow(x,v-66,26,'#54e7ff88')
 }
 break
 }
 }
}
const pearlInk='#f8d698'

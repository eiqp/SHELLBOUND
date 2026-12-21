// The guide uses a private canvas. Simulated scenes never call live combat or loot logic.
const film=document.createElement('canvas')
film.width=496;film.height=128
let filmPage='',filmTime=0,filmPaused=false,filmFrame=-1,filmLast=0
function guideAwake(j){return mature(j)&&(bookOrigin==='title'||!run?.trial)}
function indexBadge(x,y){
 if(chapter===5){
 c.save();c.translate(x,y)
 if(leaf===0)drawCover({x:0,y:0,w:12,h:13},gold)
 if(leaf===1)drawArrow({x:4,y:0,vx:1,vy:0})
 if(leaf===2){rect(-12,6,24,4,ink);for(let dx of [-8,0,8])facet(dx,4,-PI/2,15,4,'#49425d')}
 if(leaf===3){box(-10,-11,20,7,ink,muted);rect(-2,-5,4,16,red);flare(0,9,5,white)}
 if(leaf===4){for(let i=0;i<10;i++){c.rotate(tau/10);facet(9,0,.75,6,3,'#554e61')}disk(0,0,9,muted);disk(0,0,5,ink);disk(0,0,3,red)}
 if(leaf===5){box(-11,-4,22,12,ink,'#456835');for(let i=-1;i<=1;i++)disk(i*6,-4+i*2,5,'#75aa39')}
 if(leaf===6){box(-10,-11,20,21,'#60546a',ink);box(-7,-8,14,11,muted,ink);rect(-6,5,12,2,gold)}
 if(leaf===7){disk(0,0,10,ink);halo(0,0,11,red)}
 if(leaf===8)storage({x:0,y:0,barrel:true})
 if(leaf===9){for(let i=-1;i<=1;i++)disk(i*6,-4,6,'#45405c');facet(0,2,1.9,12,4,'#ff9534')}
 c.restore();return
 }
 if(chapter===1&&leaf===1){coin(x,y,6);return}
 if(chapter===1&&[3,4].includes(leaf)){storage({x,y,golden:leaf===4});return}
 if(chapter===3&&leaf===1){coin(x,y,7);return}
 if(chapter===6){showBuddy(leaf,x,y,1.5,guideAwake(leaf));return}
 if(chapter===4){c.drawImage(portrait([0,6,11,19,24,32][leaf],0,false),x-14,y-14,28,28);return}
 if(chapter===2&&leaf===5){stamp(part(12,4),x-14,y-14,28);return}
 if(chapter===1&&leaf===0){lifeIcon(x-8,y-7,2,2);return}
 let slot=[[5,11,8,1,7,0,9,0,11,3],[9,5,11,1,8,7,2],[4,0,6,7,0,2,3,9,10],[1,3,4,7,7,5,9,0,7],[],[9,2,6,7,4,2,10,11,2,7]][chapter][leaf]
 stamp(chapter===2&&leaf===4?trophy(4):part(slot,1+(chapter*21+leaf*13)%99),x-14,y-14,28)
}
function indexFilm(name){
 let x=44,y=104,hot=mouse.x>=x&&mouse.x<x+248&&mouse.y>=y&&mouse.y<y+64
 if(name!==filmPage){filmTime=0;filmPaused=false;filmFrame=-1;filmPage=name}
 else if(!filmPaused)filmTime+=min(.06,clock-filmLast)
 filmLast=clock
 let frame=floor(filmTime*24)
 if(frame!==filmFrame){
 let screen=c
 try{
 c=film.getContext('2d');c.setTransform(2,0,0,2,0,0);c.imageSmoothingEnabled=false
 c.save();filmScene(name,(filmTime%4)/4);filmFrame=frame
 }finally{c.restore();c=screen}
 }
 box(x-2,y-2,252,68,'#643943',hot?white:'#8e592f')
 c.drawImage(film,x,y,248,64)
 rect(x,y+62,248,2,'#543c50');rect(x,y+62,248*(filmTime%4)/4,2,gold)
 box(x+3,y+3,13,13,ink,hot?white:'#856d73')
 if(filmPaused)facet(x+8,y+9,0,5,4,white)
 else for(let i of [7,11])rect(x+i,y+6,2,7,white)
 if(hot)buttons.push(()=>filmPaused=!filmPaused)
}
function filmScene(name,t){
 let a=t*tau,step=floor(t*5),bob=sin(a*2)*3,accent=[gold,'#a2ed84',blue,'#ffd773',red,'#ff9149',petColors[leaf]][chapter]
 rect(0,0,248,64,'#151223')
 for(let row=0;row<4;row++)for(let k=-1;k<12;k++)
 rect(k*22+row%2*11,row*15,21,14,['#242037','#201e30','#2d2639'][(k+row*5+3)%3])
 rect(0,49,248,13,'#393046');rect(0,49,248,2,'#68526a')
 glow(124,34,83,accent+'34')
 for(let j=0;j<18;j++)rect((j*47+filmTime*4)%248,48-(j*13+filmTime*9)%48,1,1,accent+'8f')
 let outfit=slots.map((_,i)=>part(i,0))
 function knight(x=51,y=34,roll=false){
 shadow(x,y+14,15);c.save();c.translate(x,y)
 if(roll)c.rotate(a*2)
 knightHD(0,0,31,outfit,false,{walking:true,stride:a*5,time:filmTime,aim:0,rolling:roll})
 if(!roll)gun(9,2,0,.84,outfit)
 c.restore()
 }
 function mob(x=197,id=0,f=4){wildlife({x,y:36,phase:id,cd:1,species:id},f)}
 function item(p,x,y=30,w=34){glow(x,y,24,'#'+pigments[p.family]+'66');stamp(p,x-w/2,y-w/2,w)}
 function shot(x,y,col=gold){beam(x-20,y,x,y,col+'77',4);beam(x-8,y,x,y,white,2);flare(x,y,4,col)}
 function ring(x,y,r,col=accent){halo(x,y,r,col,1.5);for(let i=0;i<7;i++){let u=a+i*tau/7;facet(x+cos(u)*r,y+sin(u)*r,u,4,2,col)}}
 function label(s,x,y=12,col=white){txt(s,x,y,9,col,'center')}
 function rack(parts){parts.forEach((p,i)=>{let x=124+(i-(parts.length-1)/2)*44,y=31+sin(a+i)*3
 if(i===floor(t*parts.length))box(x-19,10,38,42,'#513545',gold)
 item(p,x,y,30)})}
 let phase=t*3%1
 if(chapter===6){
 const awake=guideAwake(leaf)
 knight(47);showBuddy(leaf,102,29+bob,4,awake)
 companionDemo(leaf,awake,126,32,t*4,86)
 mob(222)
 return
 }
 switch(name){
 case 'Controls':knight(42+t*145,33,t>.26&&t<.72);label(t<.26?'WASD':t<.72?'SPACE':'FIRE',123);if(t>.72)shot(184+(t-.72)*186,35);break
 case 'Side gates':case 'Campaign':case 'Endless':{
 let loop=name==='Endless'
 for(let k=0;k<5;k++){
 let x=34+k*44,y=loop?31+sin(k*1.6)*11:34
 if(k<4)beam(x,y,x+44,loop?31+sin((k+1)*1.6)*11:34,muted,2)
 box(x-10,y-10,20,20,k===step?gold:ink,blue)
 label(name==='Side gates'?['1','S','C','?','5'][k]:''+(k+(loop?49:46)),x,y,k===step?ink:white)
 if(k===step)flare(x,y-15,4,white)
 }
 break}
 case 'Seeds & saves':label('SEED',53,30,gold);label('VAULT'.slice(0,step+1),118,30);item(part(7,74),190);ring(190,30,19+2*sin(a));break
 case 'Arena':knight(47);label('WAVE '+(step+1),104,14);for(let k=0;k<=step;k++)mob(144+k*21,k%3);shot(71+phase*68,36);break
 case 'Sanctuary':residentSprite('Keeper',35,52,1,true);residentSprite('Smith',214,52,1,true);item(part(0,12),78);showBuddy(0,168,32+bob,4,true);c.drawImage(portrait(0,floor(t*12)),101,8,46,46);break
 case 'Boss rematches':knight(46);shot(75+phase*100,33);c.drawImage(portrait(4,floor(t*12),t>.5),163,4,55,55);label(t>.5?'RAGE':'DUEL',115,12,red);break
 case 'Daily Descent':for(let k=0;k<10;k++){let x=23+k*22;box(x-9,22,19,18,k<=floor(10*t)?gold:ink,k===9?red:blue);label(k+1,x,31,k<=floor(t*10)?ink:white)}break
 case 'Perfect clear':knight(56);ring(56,32,21+bob,gold);coin(119,32+bob,6);label('+'+2*(step+1)+' GOLD',168,32,gold);break
 case 'Training':knight();mob();shot(71+phase*128,36);label('+'+floor(t*420)+' DMG',146);break
 case 'Coin bags':coin(43,31+bob,5);label('1 G',70,31,gold);drawSupply({x:157,y:37,bag:true,value:15,kind:'coins'});label('15 G',193,31,gold);break
 case 'Health':case 'Stamina':{
 knight(45,34,name==='Stamina'&&t<.5)
 for(let k=0;k<6;k++){
 let x=86+k*24
 if(name==='Health')lifeIcon(x,26,k<3+Math.round(3*t)?2:0,2)
 else if(name==='Stamina')rect(x,28,20,9,k<=step?blue:'#60516a')
 }
 break}
 case 'Golden crates':case 'Gold & crates':{
 storage({x:72,y:35,golden:name==='Golden crates'})
 for(let k=0;k<4;k++){let f=(t+k*.25)%1;coin(97+114*f,45-27*sin(f*PI),floor(2+3*Math.abs(sin(9*f))))}
 if(name==='Golden crates')item(part(8,96),209,23+bob,29)
 break}
 case 'Siphon':knight();mob();beam(70,34,190,34,'#b53268',2);lifeIcon(178-104*phase,25+bob,2,2);break
 case 'Part codex':case 'Gun parts':case 'Schools':case 'Armor sets':case 'Cursed gear':case 'Rarities':{
 let ids=[2,48,74,89,97]
 rack(ids.map((id,i)=>name==='Armor sets'?part(8+i%4,32+i):name==='Schools'?part(7,10*i+2):name==='Cursed gear'?part(i,14):part(i,id)))
 if(name==='Cursed gear')label('!',36+44*step,10,red)
 break}
 case 'Passives':case 'Core ultimates':case 'Guardian weapons':{
 knight();item(name==='Guardian weapons'?trophy(3):part(7,23),99,32,32)
 let f=t*2%1
 for(let k=0;k<8;k++){let d=a+k*tau/8;shot(172+cos(d)*f*43,31+sin(d)*f*27,blue)}
 break}
 case 'Karambits':{
 knight(39);let x=55+155*sin(t*PI),y=31-12*sin(a)
 for(let i=0;i<10;i++)rect(55+155*sin((t-i*.01)*PI),31-12*sin(a-i*.063),3,3,'#85f2ff80')
 c.save();c.translate(x,y);c.rotate(7*a);stamp(part(12,2),-16,-16,32);c.restore();break}
 case 'The Smith':residentSprite('Smith',45,54,1,true);coin(103,30+bob,5);item(part(0,15),157,31,34);label('+10%',207,30,gold);break
 case 'The Keeper':residentSprite('Keeper',45,54,1,true);ring(149,32,23+bob,blue);for(let k=0;k<3;k++)lifeIcon(118+21*k,25,step>=k?2:0,2);break
 case 'Shops':rack([part(0,36),part(9,73),part(4,84)]);coin(36,30+bob,5);break
 case 'Fortune dealer':case 'Black market':
 residentSprite(name==='Black market'?name:'Fortune dealer',40,53,1,true);if(name==='Black market')lifeIcon(70+t*58,26,2,2);else coin(72+t*56,32,5)
 item(name==='Black market'?specialGear(step%3):part(3,60+(name==='Shops'?2:step*9)),175,30+bob)
 label(name==='Black market'?'1 HEART':name==='Fortune dealer'?'30 G':'SHOP',122,12,gold);break
 case 'Crypt cases':if(t>.72){residentSprite('Fortune dealer',66,56,1,true);item(part(4,83),166,33+bob);break}for(let i=0;i<9;i++)item(part(i%8,71+i),i*43+38-172*(1-(1-t)**3),32,30)
 rect(122,3,4,9,gold);rect(122,50,4,9,gold);break
 case 'Cursed altars':residentSprite('Cursed altar',48,51,1,true);facet(122,34,-PI/2,20,12,red);ring(122,32,14+8*t,red);label('+18%',194,32+bob,white);break
 case 'Equipment swaps':item(part(1,8),124+76*cos(a),30+12*sin(a));item(part(1,97),124-76*cos(a),30-12*sin(a));break
 case 'Bestiary':case 'Combat levels':case 'Elites':
 for(let i=0;i<3;i++){let x=57+i*67;mob(x,i,12)
 if(name==='Elites')ring(x,35,17+sin(a+i)*2,[red,blue,gold][i])
 else label(name==='Bestiary'?['I','II','III'][i]:'Lv '+(step+1+i*5),x,12)}
 break
 case 'Guardian rage':guardian({x:57,y:32,cd:1-t,flash:0},4);label(t<.5?'GUARDIAN':'RAGE',162,14,t<.5?blue:red)
 for(let j=0;j<2;j++){rect(102,24+12*j,112,8,ink);rect(102,24+12*j,112*clamp(1+j-2*t,0,1),8,j?red:blue)}
 break
 case 'Secret bosses':hiddenArt({x:65,y:32,secret:1});hiddenArt({x:182,y:32,secret:2});break
 case 'Death echoes':knight(42+min(1,t*2)*49);drawSpirit(142,34,outfit)
 if(t>.48){label('[E]',114,11);item(part(9,43),194,32+bob,27)}break
 default:hazardFilm(name,t)
 }
}
function hazardFilm(name,t){
 let a=t*tau,hot=t>.48&&t<.85,x=123,y=36
 switch(name){
 case 'Stone cover':drawCover({x,y:31,w:14,h:22},gold)
 for(let k=0;k<3;k++){let f=(k/3+t*2)%1;rect(19+84*f,20+k*12,8,3,gold);if(f>.8)flare(106,20+k*12,5,white)}
 break
 case 'Arrow plates':
 box(107,30,35,15,panel,hot?red:gold);txt('>>>',124,37,10,white,'center')
 if(t<.48)for(let i=0;i<22;i++)rect(i*12,22,6,1,red)
 else drawArrow({x:20+430*(t-.48),y:22,vx:1,vy:0})
 break
 case 'Spike beds':
 box(65,37,120,12,ink,t>.22?red:muted)
 for(let i=0;i<7;i++){let h=clamp(min(t-.38,.91-t)*8,0,1)
 rect(71+16*i,41,11,4,t>.22?red:panel)
 if(h)facet(76+i*16,40,-PI/2,28*h,6,white)}
 break
 case 'Laser gates':
 for(let i of [33,209])box(i,18,11,27,panel,muted)
 if(hot){rect(44,26,165,10,'#d93167');rect(44,30,165,2,white);flare(207,31,12,red)}
 else for(let i=0;i<14;i++)rect(44+i*12,30,6,2,gold)
 break
 case 'Saw rails':
 rect(32,32,184,5,ink);rect(32,34,184,1,muted)
 c.save();c.translate(124+80*cos(a),34);c.rotate(a*6)
 for(let i=0;i<10;i++){c.rotate(PI/5);facet(14,0,.78,8,5,white)}
 disk(0,0,14,muted);disk(0,0,7,ink);disk(0,0,4,red);c.restore();break
 case 'Poison vents':case 'Crushers':deviceArt({x,y:33,kind:name==='Crushers'?'crusher':'vent'},-3.3*(1-t));break
 case 'Weak floors':
 if(hot){disk(x,32,21,ink);halo(x,32,21,red)}
 else for(let k=0;k<8;k++){let d=k*2.4;beam(x,32,x+cos(d)*(10+18*t),32+sin(d)*(10+18*t),t<.26?ink:red,2)}
 break
 case 'Explosions & fire':
 for(let k=0;k<4;k++){
 let u=t-k*.15,xx=59+k*44
 if(u<.12)storage({x:xx,y:35,barrel:true})
 else{glow(xx,34,32,'#fd7c34aa');for(let j=-2;j<=2;j++)facet(xx+j*4,44,-1.57+.3*sin(j+a*5),20+9*cos(j+a*4),5,j%2?gold:red)}
 }break
 case 'Weather':halo(51,46,21,blue,2,.3)
 if(t>.25&&t<.6)fork(40,0,51,46,floor(t*20),blue)
 for(let i=0;i<36;i++){let dx=84+(i*11+t*180)%70,dy=(i*17+t*170)%55;beam(dx,dy,dx+6,dy+3,white)}
 rect(161,0,87,62,'#080616ef');glow(205+14*sin(a),30,26,'#ffd775cc');torch(205+14*sin(a),31,gold)
 break
 }
}

const drawings=new Map()
function cached(key,make){
 if(!drawings.has(key))drawings.set(key,make())
 return drawings.get(key)
}
// Player in player.ts
function wildlife(e,f){
 const id=e.species||0,t=clock*7+e.phase,k=e.type??morph(f,id),frame=floor(t*1.4)%4
 let pic=cached('mob'+f+'/'+id+'/'+frame,()=>{
 let a=atlas[f].col,{b,path:P,line:L,mirror:M,metal:G,plate:R,circle:C,gem:J,raster,edge:E,light:W,black:B,brass:A,mix}=workshop(a,white)
 let col=mix(a,[W,'#92dfea','#ff9373'][id],.24),h=G(col,10,42),shade=mix(col,E,.5),wing=sin(frame*PI/2)*7
 if(k===0||k===6)M(()=>{P('M27 32L3 '+(9+wing)+'L6 25L2 38L13 33L21 43Z',h);L('M6 21L19 30L12 31',W,2)})
 if(k===1||k===6||k===11)M(()=>{for(let j=0;j<3;j++)L('M18 '+(29+j*6)+'l-10 '+(j*9-7)+'l-4 8',col,4)})
 if(k===4||k===7){L('M27 32Q2 22 9 51L20 54',shade,9);L('M27 31Q2 21 9 49L20 52',col,4)}
 if(k===5||k===8||k===10)P('M14 35Q9 51 6 56L23 51L32 60L38 51L53 54L49 28Z',h)
 if([2,3,9].includes(k))M(()=>R(14,39,12,16,col))
 if(k===9)M(()=>C(12,39,10,h))
 if(k===10||k===2){L('M10 52L12 14',A,4);J(12,12,6)}
 let r=14+f%5
 C(32,31,r,h)
 if([0,3,4,9].includes(k))M(()=>P('M24 20L11 6L14 27Z',h))
 if(k===7)P('M18 32L3 18V48Z',h)
 if(k===8)M(()=>P('M31 19Q25 0 8 7Q15 21 31 19Z',h))
 if(k===11||k===6)M(()=>L('M27 20L18 6L10 9',col,3))
 if(k===2||k===10)P('M10 25L29 4L45 8L55 25Z',G(col,4,21))
 if(k===5){C(32,29,13,W);J(32,29,9,a);C(33,28,4,E)}
 else{P('M15 24L32 29L49 24L43 38H21Z',B);M(()=>L('M21 30L27 32',W,3))}
 if(k===3||k===9)P('M23 37L40 37L33 48Z',shade)
 if(k===1||k===11)M(()=>P('M19 35L21 49L26 36Z',W))
 if(id===0){M(()=>P('M26 21L15 9L18 22Z',G(a,9,14)))}
 if(id===1){L('M22 18Q32 9 42 18',A,3)}
 if(id===2){M(()=>P('M25 20L21 7L31 15L32 24Z',G(a,7,18)))}
 J(32,16,3+f%3,id===1?blue:A)
 // Minions use a compact palette and a coarse native grid.
 let src=raster(),mini=document.createElement('canvas')
 mini.width=mini.height=16
 let ctx=mini.getContext('2d',{willReadFrequently:true})
 ctx.imageSmoothingEnabled=false;ctx.drawImage(src,0,0,16,16)
 let pix=ctx.getImageData(0,0,16,16)
 let shades=[E,shade,col,mix(col,W,.42),W].map(hex=>[1,3,5].map(x=>parseInt(hex.slice(x,x+2),16)))
 for(let j=0;j<pix.data.length;j+=4){
 if(!pix.data[j+3])continue
 let l=(pix.data[j]*3+pix.data[j+1]*5+pix.data[j+2]*2)/10
 pix.data.set(shades[l<35?0:l<85?1:l<155?2:l<211?3:4],j)
 }
 ctx.putImageData(pix,0,0)
 if(k!==5){ctx.fillStyle=E;ctx.fillRect(5,7,6,2);ctx.fillStyle=W;ctx.fillRect(6,7,1,1);ctx.fillRect(9,7,1,1)}
 return mini
 })
 let y=e.y+sin(t)*([0,5,7].includes(k)?3:1)
 c.drawImage(pic,Math.round(e.x)-12,Math.round(y)-12,24,24)
 if(e.flash>0||e.slow>0||e.burn>0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=e.flash>0?.85:.28;c.drawImage(pic,Math.round(e.x)-12,Math.round(y)-12,24,24);c.restore()}
 if(e.cd<.32)glow(e.x,y,18,'#ff51365e')
 if(dist(e,mouse)<16)fitText(creatures[f].mobs[id],clamp(e.x-33,40,526),e.y-23,78,10,white)
}
function storage(o){
 let pic=cached(o.golden?'golden':o.barrel?'keg':'chest',()=>{
 let {b,path:P,line:L,metal:G,plate:R,circle:C,gem:J,raster,edge:E,light:W,black:B,brass:A}=workshop(gold,white)
 if(o.golden){
 R(5,8,54,49,'#ad570b',4);R(8,11,48,42,'#ffcb38',3)
 R(14,15,36,34,'#9f520e',2)
 L('M15 16L49 48M15 48L49 16','#ffe180',6)
 for(let x of [10,54])for(let y of [13,51])C(x,y,3,W)
 J(32,32,9,'#60fff2')
 }else if(o.barrel){
 P('M13 11H51Q60 32 51 55H13Q4 32 13 11Z',G('#aa542f',8,48,true))
 for(let x of [17,27,37,47])L('M'+x+' 14V53','#48292a',2)
 for(let y of [15,43])R(9,y,46,7,'#bf4234')
 C(32,11,20,G('#b57242',7,10));b.clearRect(0,0,64,10)
 R(12,9,40,8,'#c95d40',4)
 L('M32 25V32M32 36v1',W,4)
 }else{
 R(5,6,54,51,'#895139',3)
 for(let j=0;j<5;j++)R(9+j*9,9,9,43,'#ad6a39',1,true)
 L('M11 12L52 52M11 52L52 12','#4e2a21',10);L('M11 12L52 52M11 52L52 12','#d49456',6)
 for(let x of [5,49])R(x,6,9,51,'#ae6a44')
 for(let y of [6,49])R(5,y,53,9,'#d58447')
 for(let x of [10,53])for(let y of [10,53])C(x,y,2,B)
 }
 return raster()})
 if(o.golden){glow(o.x,o.y,31,"#ffbb4499");for(let j=0;j<3;j++)rect(o.x-12+j*10,o.y-14-(j*5+clock*12)%10,2,2,white)}
 shadow(o.x,o.y+10,14);c.drawImage(pic,o.x-13,o.y-15,26,28)
}
function shadow(x,y,r){c.fillStyle='#080919aa';c.beginPath();c.ellipse(x,y,r,r*.36,0,0,tau);c.fill()}
function seal(x,y,n,col){
 let hot=n>2.3,a=hot?red:col
 c.save();c.translate(x,y);glow(0,0,24,a+(hot?'9e':'33'));c.rotate(clock*.8)
 for(let j=0;j<8;j++){c.rotate(PI/4);rect(-2,13,4,2,a)}
 c.beginPath();c.arc(0,0,11,0,tau);c.fillStyle=n>3?'#de4530':'#221a30';c.fill()
 c.lineWidth=1;c.strokeStyle=a;c.stroke()
 c.beginPath();c.arc(0,0,13,-PI/2,tau*n/4-PI/2);c.stroke()
 c.restore();txt('!',x,y,13,white,'center')
}
function torch(x,y,col){
 glow(x,y,61+sin(clock*6+x)*4,col+'88');rect(x-3,y,6,9,ink);rect(x-4,y,8,2,gold)
 for(let i=0;i<9;i++){let v=sin(clock*10+i*.5+x)*i*.18;rect(x-4+i*.38+v,y-i,8-i*.7,1.5,i<4?white:i<7?gold:col)}
}
function masonry(f){
 if(!drawings.has('floor'+f))for(let key of drawings.keys())if(key.startsWith('floor'))drawings.delete(key)
 let img=cached('floor'+f,()=>{
 let page=document.createElement('canvas');page.width=1280;page.height=720
 let ctx=page.getContext('2d'),old=c;c=ctx;c.scale(2,2)
 for(let j=0;j<19;j++)for(let i=0;i<32;i++){
 let x=i*20,y=j*16+32,h=(i*283+j*93+i*j*7+f*11)%103,wall=x<40||x>580||!j||j===18
 rect(x,y,20,16,wall?'#11101e':'#201d2d')
 rect(x+.5,y+.5,19,15,wall?'#494259':['#292637','#312d41','#322c40','#292638','#342e41','#302b3e','#2d283b'][h%7])
 c.fillStyle=wall?'#706173':'#ffffff0e';c.fillRect(x+1,y+.5,18,wall?1:.5);c.fillRect(x+.5,y+1,.5,13)
 c.fillStyle=wall?'#211b31':'#12112030';c.fillRect(x+1,y+14,19,wall?2:1)
 for(let k=0;k<7;k++){c.fillStyle=k%2?'#ffffff09':'#09081822';c.fillRect(x+2+(h*k*3)%16,y+2+(k*h)%12,.5+k%3,.5)}
 if(h%8===0){c.strokeStyle='#16112180';c.lineWidth=.55;c.stroke(new Path2D('M'+(x+5)+' '+y+'l4 3l-2 3l5 2l3 3'))}
 }
 rect(40,48,560,272,atlas[f].col+'18')
 c=old;return page
 })
 c.drawImage(img,0,0,640,360)
}
function gild(x,y,w,h,col){
 for(let dx of [0,w-1])for(let dy of [0,h-1]){
 c.fillStyle=col;c.fillRect(x+dx,y+dy,dx?-5:5,.75);c.fillRect(x+dx,y+dy,.75,dy?-4:4)}
}
function backdrop(){
 let gr=c.createLinearGradient(0,0,0,360);gr.addColorStop(0,'#261e39');gr.addColorStop(.8,'#10101e');gr.addColorStop(1,'#191527')
 rect(0,0,640,360,gr)
 for(let i=0;i<72;i++){let x=i*179%640,y=(i*47+clock*3)%360;c.fillStyle='#ffd19744';c.fillRect(x,y,1,.75)}
 gild(6,6,628,348,'#77617a')
}

function gate(i,p,clear){
 const col=clear?gold:red
 c.save();c.translate(p.x,p.y);if(i<2)c.rotate(PI/2)
 glow(0,0,31,col+'44')
 box(-23,-7,46,14,ink,'#917455')
 for(let s of [-1,1]){
 box(20*s-4,-10,8,20,'#45384a','#937457')
 rect(20*s-3,-7,6,1,gold);rect(20*s-3,6,6,1,gold)
 if(!clear)for(let x=1;x<5;x++)rect(s*x*3,-6,1,12,'#744854')
 }
 c.restore()
 let color=clear?gold:red
 if(!clear){c.beginPath();c.arc(p.x,p.y-1,3.5,PI,2*PI);c.strokeStyle=color;c.lineWidth=1.6;c.stroke();box(p.x-4,p.y-1,9,6,color,color);rect(p.x,p.y,1,3,ink)}
 else txt(['<','>','^','v'][i],p.x,p.y,15,gold,'center')
}
function coin(x,y,w){
 c.save();c.translate(x,y);c.scale((w+1)/6,1)
 c.beginPath();c.arc(0,0,5,0,tau);c.fillStyle='#ffce4d';c.fill();c.strokeStyle='#9d481e';c.lineWidth=1.2;c.stroke()
 c.beginPath();c.arc(0,0,3.4,0,tau);c.strokeStyle='#ea8e2a';c.stroke()
 c.fillStyle=white;c.fillRect(-2,-4,3,1);c.fillStyle='#b3651b';c.fillRect(-.65,-2,1.3,4);c.restore()
}

function forgedGun(x,y,a,s,g){
 let image=cached('gun'+g.slice(0,8).map(p=>p.id).join('/'),()=>{
 let [tube,clip,ammo,frame,tip,butt,lower,heart]=g.map(p=>'#'+pigments[p.family])
 let {b,path:P,line:L,plate:R,metal:G,circle:C,gem:J,raster,black:B,edge:E}=workshop(tube,white)
 const steel='#8d9db5',n=g[0].q,u=g[4].q
 P('M4 28L21 26L23 35L7 42L3 40Z',G(steel,26,16))
 R(2,26,5,17,butt);L('M9 31L16 30',butt,2)
 P('M20 33H28L25 46L17 45Z',G(B,33,14))
 R(31,34,8,13,clip);L('M34 38V43',E,1)
 if([1,9,10].includes(g[1].q))J(35,40,7,clip)
 R(30,26,27,10,steel)
 if([1,3,8,12].includes(n))R(36,34,22,6,tube)
 if([2,4,9].includes(n)){R(22,16,16,6,steel);R(31,15,6,8,frame);R(24,22,5,4,B)}
 R(42,24,5,14,tube)
 R(53,24-u%3,8,14+2*(u%3),tip)
 R(57,26,4,10,B);L('M59 28V33',ammo,1.5)
 R(15,23,22,14,frame,3);R(18,20,12,4,steel)
 for(let j=0;j<3;j++)L('M'+(28+j*3)+' 26l-1 5',B,1.5)
 J(21,30,4,heart)
 if(g[6].q)R(39,38,12,5,lower)
 return raster()
 })
 c.save();c.translate(x,y);c.rotate(a);if(cos(a)<0)c.scale(1,-1);c.drawImage(image,-12*s,-16*s,32*s,32*s);c.restore()
}



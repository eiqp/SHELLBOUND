// Particle positions depend on elapsed game time, never on the loot RNG.
function beam(x,y,X,Y,col,w=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function halo(x,y,r,col,w=1,ratio=1,start=0,end=tau){
 c.beginPath();c.ellipse(x,y,max(.1,r),max(.1,r*ratio),0,start,end);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function facet(x,y,a,length,width,col){
 let dx=cos(a),dy=sin(a)
 c.beginPath();c.moveTo(x+dx*length,y+dy*length);c.lineTo(x-dy*width,y+dx*width)
 c.lineTo(x-dx*length*.33,y-dy*length*.33);c.lineTo(x+dy*width,y-dx*width);c.closePath()
 c.fillStyle=col;c.fill()
}
function flare(x,y,r,col){
 facet(x,y,0,r,r*.09,col);facet(x,y,PI,r,r*.09,col)
 facet(x,y,PI/2,r*1.4,r*.1,white);facet(x,y,-PI/2,r*1.4,r*.1,white)
}
function fork(x,y,X,Y,n,col){
 let prevX=x,prevY=y
 for(let k=1;k<=14;k++){
 let f=k/14,s=sin(f*PI)*sin(n+k*42)*18
 let dx=x+(X-x)*f+s,dy=y+(Y-y)*f+s*.53
 beam(prevX,prevY,dx,dy,col+'66',6);beam(prevX,prevY,dx,dy,white,1.4)
 if(k%4===1)beam(dx,dy,dx+s*2,dy+19,col,1)
 prevX=dx;prevY=dy
 }
}
function spinBlade(s){
 let j=s.blade.j,col='#'+pigments[j],light='#'+trims[j],path=s.path
 c.save();c.globalCompositeOperation='lighter'
 for(let i=1;i<path.length;i++){
 let p=path[i],o=path[i-1],f=i/path.length,a=atan2(p.y-o.y,p.x-o.x),v=(1-f)*9,t=clock*13+i
 c.globalAlpha=f*.66
 beam(o.x,o.y,p.x,p.y,col,1+f*4)
 switch(j){
 case 0:for(let k of [-1,1])beam(o.x-k*sin(a)*5,o.y+k*cos(a)*5,p.x-k*sin(a)*5,p.y+k*cos(a)*5,light);break
 case 1:facet(p.x,p.y-v,-1.5+sin(t)*.5,5+v,2.5,i%3?col:gold);break
 case 2:if(i%4===0)facet(p.x,p.y,a+i,8,3,light);break
 case 3:disk(p.x+sin(t)*4,p.y-v,1+i%3,col);break
 case 4:if(i%5===0)halo(p.x,p.y,3+v,col,1,.4);break
 case 5:beam(o.x,o.y+sin(i*7)*7,p.x,p.y+sin(i*7+7)*7,light,2);break
 case 6:facet(p.x,p.y,a+PI/2,7,1.5,gold);break
 case 7:if(i%6===0)stamp(s.blade,p.x-9,p.y-9,18);break
 case 8:facet(p.x,p.y+v*1.3,PI/2,2+v,2,'#f71f58');break
 case 9:if(i%5===0)flare(p.x,p.y-v,4+sin(t)*2,light);break
 }
 }
 c.globalAlpha=.85;glow(s.x,s.y,22,col+'88');c.globalCompositeOperation='source-over'
 c.translate(s.x,s.y);c.rotate(clock*(21+j)*(s.returning?-1:1));stamp(s.blade,-14,-14,28);c.restore()
}
function spectacle(){
 c.save();c.beginPath();c.rect(0,31,W,301);c.clip()
 for(let l of linksFX){
 c.globalAlpha=1-l.age/.32
 if(l.shock){halo(l.x,l.y,86*Math.sqrt(l.age/.32),'#b3acff',3);glow(l.x,l.y,80,'#a177ff88')}
 else fork(l.x,l.y,l.toX,l.toY,floor(l.age*18),blue)
 }
 if(!storm){c.restore();return}
 let {j,age:t,x:X,y:Y}=storm,b=blades[j],col='#'+pigments[j],ice='#'+trims[j]
 let fade=clamp(min(t*6,(2.15-t)*2.2),0,1),charge=clamp(t/.42,0,1)
 let pulse=0
 for(let k=0;k<b.waves;k++)pulse+=max(0,1-Math.abs(t-.42-k*1.05/(b.waves-1))*6)
 c.globalAlpha=fade;rect(0,31,W,301,'#070419b5')
 c.globalCompositeOperation='lighter'
 glow(X,Y,255,col+'51')
 // A rotating seal winds up, then expands past the edges of the playfield.
 let radius=32+48*charge+max(0,t-.42)*360
 c.save();c.translate(X,Y);c.rotate(t*.8)
 for(let k=0;k<3;k++)halo(0,0,radius+k*6,col+'90',k===1?2:.8)
 for(let i=0;i<36;i++){
 c.rotate(tau/36)
 facet(radius+9,0,0,i%3?5:17,i%3?1:4,ice)
 if(i%3===0)beam(radius,0,radius*.5,radius*.866,col+'61')
 }
 c.restore()
 // Each spell has its own motion, geometry and silhouette.
 let tick=floor(t*14)
 switch(j){
 case 0:{
 c.save();c.translate(X,Y);c.rotate(-.24)
 for(let i=0;i<52;i++){
 let a=tau*i/52+.13*t,r=65+sin(i*15)*34
 facet(cos(a)*r,sin(a)*r,a,120+i%7*46,1+i%4,col+'87')
 }
 for(let sign of [-1,1]){
 for(let k=0;k<22;k++){
 let x=sign*k*26,y=sin(k*2.3+t)*7
 facet(x,y,sign>0?0:PI,69,10+16*pulse,'#ff9b304c')
 if(k%2===0)facet(x,y,k*5+t,30+60*pulse,4,ice)
 }}
 beam(-650,0,650,0,col+'70',24+26*pulse);beam(-650,0,650,0,white,3+5*pulse)
 flare(0,0,67+45*pulse,white);c.restore();break}
 case 1:{
 // Phoenix feathers sweep out from the spine.
 let y=190-36*sin(3*t)
 for(let side of [-1,1]){
 for(let k=0;k<34;k++){
 let f=k/34,x=320+side*(18+f*263),h=y-88*Math.sin(f*2.1)+34*sin(f*5+t*5)
 facet(x,h,-PI/2+side*(.25+f),76+24*sin(k+t*6),9,'#ff421696')
 facet(x,h,1.57+side*.4,43+32*(1-f),6,'#ff941b9c')
 beam(x,h,x+side*14,h-29,gold,2)
 }
 for(let k=0;k<6;k++)facet(320+side*8,y+12,PI/2+side*(k*.11+.18),132-k*9,9,col+'88')
 }
 facet(320,y-7,-PI/2,91,20,gold);flare(320,y-54,30,white)
 for(let i=0;i<74;i++)facet(i*9,318+13*sin(t*7+i),-1.5+.3*cos(i+t),20+52*(sin(t*7+i*12)+1),9,'#ff4d2585')
 break}
 case 2:{
 for(let i=0;i<32;i++){
 let x=(i*137)%665,h=(55+115*(.5+.5*sin(i*4)))*clamp(t*3-i%4*.25,0,1)
 let a=-1.56+sin(i*13)*.42
 facet(x,312,a,h,13,'#38c7ff83');facet(x-3,312,a,h*.93,4,'#b1edffb3')
 beam(x,312,x+h*cos(a),312+h*sin(a),ice)
 }
 for(let i=0;i<9;i++){
 c.save();c.translate(44+i*71,62+(i*71)%134);c.rotate(t*.5+i)
 for(let k=0;k<6;k++){c.rotate(PI/3);beam(0,0,30,0,ice,1.4);beam(16,0,24,8,col);beam(16,0,24,-8,col)}
 c.restore()
 }
 break}
 case 3:{
 for(let k=0;k<5;k++){
 let side=k%2?1:-1
 for(let i=0;i<=70;i++){
 let f=i/70,x=320+side*(330-f*(285+45*sin(k+t*4))),y=70+k*54+sin(t*5+f*9+k)*35
 let r=4+f*8
 disk(x,y,floor(r),'#4fe5222a')
 if(i%3===0)facet(x,y,t+i*.13,r,4,'#bbff5799')
 if(i===70){
 facet(x,y,side>0?PI:0,37,17,'#7dcf37')
 for(let m of [-1,1]){disk(x-side*7,y+m*7,3,white);facet(x-side*18,y+m*7,PI/2,12,3,ice)}
 }
 }}
 break}
 case 4:{
 for(let i=0;i<12;i++){
 c.beginPath()
 for(let k=0;k<108;k++){
 let a=i*tau/12+k*.044-t*4,r=18+k*5.3
 c.lineTo(X+cos(a)*r,Y+sin(a)*r*.55)
 }
 c.strokeStyle=i%2?'#219abc54':'#1cffdd8c';c.lineWidth=i%2?15:2;c.stroke()
 }
 glow(X,Y,100,'#33faffbd');halo(X,Y,60+20*pulse,ice,3,.55)
 c.globalCompositeOperation='source-over';c.fillStyle='#040e21';c.beginPath();c.ellipse(X,Y,44,21,0,0,tau);c.fill();c.globalCompositeOperation='lighter'
 break}
 case 5:{
 for(let i=0;i<6;i++){
 let x=i*119+25+sin(i+t*4)*27
 glow(x,55,109,'#606cff8c')
 fork(x,35,x+50*cos(i+t*3),295,i*37+floor(t*8),'#8264ff')
 halo(x+50*cos(i+t*3),295,24+27*pulse,ice,2,.27)
 }
 break}
 case 6:{
 c.save();c.translate(320,180);c.rotate(t*.9)
 for(let k=0;k<32;k++){
 c.rotate(tau/32)
 facet(93,0,.36,k%2?76:228,8+6*pulse,k%2?'#ffad3877':'#ffcc3d60')
 facet(95,0,.09,47,6,ice);beam(120,0,344,0,gold)
 }
 for(let r of [72,82,90,150,160])halo(0,0,r,gold,2)
 glow(0,0,116,'#ffba51bb');flare(0,0,36+22*pulse,white);c.restore()
 halo(hero.x,hero.y,28,ice,2);break}
 case 7:{
 for(let i=0;i<18;i++){
 let x=i*51-110+sin(i*56)*27,d=i%2?202:-202
 let y=30+((t*450+i*73)%300)
 beam(x,30,x+d,332,'#bc47ff40',12);beam(x,30,x+d,332,'#f1a7ffaf',2)
 flare(x+d*(y-30)/302,y,9,ice)
 }
 glow(X,Y,106,'#ad4affed')
 c.globalCompositeOperation='source-over';disk(X,Y,49,'#150e29');halo(X,Y,50,ice,2)
 c.globalCompositeOperation='lighter';halo(X,Y,57,col,4,1,t*4,t*4+4)
 break}
 case 8:{
 for(let k=0;k<7;k++){
 c.beginPath()
 for(let x=0;x<=644;x+=4){
 let f=(x+720-t*250+k*40)%180
 let y=52+42*k+sin(x*.03+t*5)*10+(f<24?sin(f*PI/12)*31:0)
 c.lineTo(x,y)
 }
 c.strokeStyle=k%2?'#ff144ea0':'#ff6c91a0';c.lineWidth=k%2?4:1.3;c.stroke()
 }
 for(let k=0;k<18;k++){
 let a=k*tau/18+t*.55,r=38+((k*71+640-t*230)%320)
 facet(hero.x+r*cos(a),hero.y+r*sin(a),a+PI,49,6,'#ff174eaa')
 }
 glow(hero.x,hero.y,72,'#ff2058cb');break}
 case 9:{
 for(let k=0;k<27;k++){
 let x=k*67%825-110,y=(k*177+t*375)%490-70,r=k%4?3:9
 facet(x,y,-.95,r*23,r*1.4,'#7959ff99');facet(x,y,-.95,r*14,r*.8,'#8ad4ffbd')
 glow(x,y,r*4,'#c477ffba');flare(x,y,r*1.5,ice)
 }
 let h=clamp((1.47-t)*250,0,360)
 facet(X+h*.68,Y-h,-.97,380,28,'#928cffcc');flare(X+h*.68,Y-h,33+pulse*38,white)
 halo(X,Y,45+130*pulse,col,3,.29);break}
 }

 // Trails of debris and impacts track the actual wave targets.
 for(let i=0;i<102;i++){
 let a=i*2.39+t*.28,r=(i*37+t*(78+i%6*19))%480
 let x=X+cos(a)*r,y=Y+sin(a)*r*.58
 if(i%8===0)flare(x,y,2+3*Math.abs(sin(t*4+i)),ice)
 else facet(x,y,a,3+i%7,1,col)
 }
 for(let mark of storm.marks){
 let q=(t-mark.born)/.56
 if(q>1)continue
 let {x,y}=mark
 c.globalAlpha=fade*(1-q)
 halo(x,y,11+q*53,ice,2,.65)
 flare(x,y,32*(1-q),col)
 if(j===5)fork(x-35,32,x,y,tick,ice)
 if(j===8)beam(x,y,hero.x,hero.y,col,2)
 if(j===9||j===2)facet(x,y,-1.42,180*(1-q),8,ice)
 for(let k=0;k<10;k++)facet(x+cos(k*2.4)*q*68,y+sin(k*2.4)*q*68,k*2.4,16,2,col)
 }
 c.restore()
}
function spellTitle(){
 if(!storm)return
 let {j,age}=storm,b=blades[j],col='#'+pigments[j]
 c.save();c.globalAlpha=clamp(min(age*8,(2.1-age)*3),0,1)
 let y=317
 let g=c.createLinearGradient(145,0,495,0)
 g.addColorStop(0,'transparent');g.addColorStop(.3,'#09081bf5');g.addColorStop(.7,'#09081bf5');g.addColorStop(1,'transparent')
 rect(145,y-12,350,24,g)
 for(let sign of [-1,1]){
 let x=320+sign*(97+12*Math.min(age*3,1))
 facet(x,y,sign===1?0:PI,62,1.6,col);flare(x,y,5,col)
 }
 mid(b.ult.toUpperCase(),y,15,white);c.restore()
}

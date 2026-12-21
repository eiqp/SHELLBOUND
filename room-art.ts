// Room-local artwork. None of these particles enter checkpoints or use the seed.
let brass=[],prints=[],stepDistance=0,bootSide=1,shatter=null
let beatTime=0,secondBeat=false,heartPulse=0
function resetRoomArt(){
 brass=[];prints=[];stepDistance=0;bootSide=1;shatter=null
 beatTime=heartPulse=0;secondBeat=false
}
function ejectRound(a){
 const side=cos(a)<0?-1:1
 brass.push({x:hero.x+cos(a)*4,y:hero.y+10,z:10,vz:85+random()*35,
 vx:-side*(32+random()*34),vy:random()*44-22,spin:side*(12+random()*13),a,bounces:0})
 if(brass.length>96)brass.shift()
}
function trackBoots(dx,dy){
 const distance=hypot(dx,dy)
 if(!distance||hero.dash||distance>18)return
 stepDistance+=distance
 if(stepDistance<12)return
 stepDistance-=12
 const a=atan2(dy,dx)
 bootSide*=-1
 prints.push({x:hero.x-sin(a)*3*bootSide,y:hero.y+12+cos(a)*3*bootSide,a,born:run.time})
 if(prints.length>48)prints.shift()
}
function tickRoomArt(dt){
 for(const p of brass){
 if(p.bounces>=3)continue
 p.vz-=495*dt;p.z+=p.vz*dt;p.a+=p.spin*dt
 p.x=clamp(p.x+p.vx*dt,43,597);p.y=clamp(p.y+p.vy*dt,51,317)
 if(p.z<=0){
 p.z=0;p.bounces++;p.vz*=-.41;p.vx*=.5;p.vy*=.5;p.spin*=.55
 }
 }
 while(prints.length&&run.time-prints[0].born>=4)prints.shift()
 if(shatter&&run.time-shatter.start>1.24)shatter=null
 const life=hero.hp/maxLife()
 if(training||life>.3||life<=0){beatTime=heartPulse=0;secondBeat=false;return}
 beatTime-=dt;heartPulse=max(0,heartPulse-dt*3.6)
 if(beatTime<=0){
 const echo=secondBeat
 heartPulse=echo?.62:1
 tone(echo?88:108,.21,'sine',echo?.068:.11,echo?44:50)
 tone(echo?145:175,.085,'sine',.025,75)
 beatTime+=echo?.32+life*1.6:.155
 secondBeat=!echo
 }
}
function drawHeartbeat(){
 if(!heartPulse)return
 c.save();c.globalAlpha=heartPulse
 const shade=c.createRadialGradient(320,180,80,320,180,330)
 shade.addColorStop(0,'#940a1800');shade.addColorStop(1,'#e3103355')
 rect(0,32,640,299,shade)
 for(const y of [32,331]){
 const edge=c.createLinearGradient(0,y,0,y+(y===32?36:-36))
 edge.addColorStop(0,'#ff183040');edge.addColorStop(1,'#ff183000')
 rect(0,y===32?32:295,640,36,edge)
 }
 c.restore()
}
function groundDetails(f){
 const wet=[2,11,15,21,24,30,31,36].includes(f),snow=f===13||f===45||rooms[room].weather==='Blizzard'
 const tint=snow?'#c0ebff':wet?'#78dfed':[4,22,37,38,46].includes(f)?'#f99652':f===10?'#edc876':'#b69b85'
 c.save();c.beginPath();c.rect(40,48,560,272);c.clip()
 for(const p of prints){
 const age=run.time-p.born
 c.save();c.translate(Math.round(p.x),Math.round(p.y));c.rotate(p.a)
 c.globalAlpha=.78*min(1,(4-age)/2.5)
 rect(-3,-1,2,3,'#100e1c');rect(0,-2,3,4,'#141325')
 rect(-3,-1,1,2,tint);rect(1,-2,2,1,tint);rect(2,-1,1,2,tint)
 if(wet&&age<.48){c.globalAlpha=.55-age;halo(0,0,3+age*16,tint,1,.52)}
 c.restore()
 }
 for(const p of brass){
 shadow(p.x,p.y,3)
 if(!p.z)drawBrass(p)
 }
 c.restore()
}
function drawBrass(p){
 c.save();c.translate(Math.round(p.x),Math.round(p.y-p.z));c.rotate(p.a)
 rect(-3,-1,6,3,'#321e20');rect(-2,-1,4,2,'#be762d')
 rect(-2,-1,4,1,'#ffe79c');rect(-3,-1,1,3,'#f3b54e');rect(2,-1,1,2,'#855125')
 c.restore()
}
function rarityLight(o){
 const k=tier(o.p),col=colors[k],x=o.x,y=o.y+11
 const t=run.time+x*.04+y*.01,h=min(y-40,43+k*9+4*sin(3*t)),w=4+k
 if(h<6)return
 c.save()
 const g=c.createLinearGradient(x,y,x,y-h)
 g.addColorStop(0,col+'bb');g.addColorStop(.55,col+'45');g.addColorStop(1,col+'00')
 c.globalAlpha=.52+k*.067
 rect(x-w,y-h,w*2,h,g);rect(x-1,y-h,2,h,g)
 halo(x,y,14+sin(4*t)*2,col,1,.33)
 for(let i=0;i<k+3;i++){
 const u=(t*.65+i*.382)%1,px=x+sin(i*31+t*2)*(w+2),py=y-h*u
 c.globalAlpha=sin(PI*u)
 rect(px,py,1,2+k*.45,col)
 if(k>=4&&i%2===0){rect(px-1,py,3,1,white);rect(px,py-1,1,3,white)}
 }
 c.restore()
}
// Capture the actual guardian pose once, then separate it into pixel fragments.
function guardianFall(e){
 const art=document.createElement('canvas'),main=c,f=stage%50
 art.width=art.height=80
 try{
 c=art.getContext('2d');c.imageSmoothingEnabled=false
 const pose={...e,x:40,y:40,flash:0}
 if(e.secret)hiddenArt(pose);else guardian(pose,f)
 }finally{c=main}
 shatter={art,x:e.x,y:e.y,start:run.time,style:(e.secret||f)%3,
 col:e.secret===1?'#df85ff':e.secret===2?'#89f9ff':atlas[f].col}
 shake=max(shake,5);tone(185,.74,'triangle',.09,32)
}
function fallingGuardian(){
 if(!shatter)return
 const {art,x,y,start,col,style}=shatter,t=run.time-start
 c.save();c.translate(x,y)
 if(t<.35){
 const u=t/.35
 c.translate(Math.round(2*sin(t*115)),0)
 c.drawImage(art,-40,-40)
 glow(0,0,24+u*22,col+'99')
 for(let i=0;i<7;i++){
 const a=i*tau/7+style
 beam(0,0,cos(a)*u*35,sin(a)*u*35,white,1)
 }
 halo(0,0,44-30*u,col,1.5)
 }else{
 const u=clamp((t-.35)/.89,0,1),spread=1-(1-u)**3
 c.globalAlpha=(1-u)**2
 halo(0,0,16+spread*67,col,3,.68);halo(0,0,13+spread*58,white,1,.68)
 glow(0,0,66,col+'aa')
 for(let i=0;i<100;i++){
 const sx=i%10*8,sy=floor(i/10)*8,dx=sx-36,dy=sy-36
 const a=atan2(dy,dx)+sin(i*23)*.28+(style===1?u*3:0)
 const reach=(12+i*37%44)*spread,size=max(1,Math.round(8*(1-u*u)))
 const X=Math.round(dx*(style===1?1-u:1)+cos(a)*reach)
 const Y=Math.round(dy+sin(a)*reach+(style===0?62*u*u:style===2?-70*u:0))
 c.globalAlpha=1-u*u
 c.drawImage(art,sx,sy,8,8,X-size/2,Y-size/2,size,size)
 if(i%5===0)rect(X,Y,2,2,i%2?white:col)
 }
 }
 c.restore()
}

function drawDeployable(f){
 c.save();c.translate(Math.round(f.x),Math.round(f.y))
 shadow(0,4,8)
 if(f.mine){
 // Low iron pressure cap with a blinking fuse.
 for(let i=0;i<8;i++){
 const a=i*PI/4
 rect(6*cos(a)-1,4*sin(a),2,2,'#998381')
 }
 rect(-6,-1,13,5,ink);rect(-4,-3,9,8,ink)
 rect(-5,0,11,3,'#665259');rect(-4,-2,9,3,'#b39282')
 const lit=sin(f.life*26)>0
 if(lit)glow(0,-2,9,'#ff4d2688')
 rect(-2,-3,5,3,'#692e37');rect(-1,-3,3,2,lit?'#fff3cb':red)
 }else{
 // Splayed feet and a recoiling barrel on a bronze pivot.
 for(const side of [-1,1]){
 for(let i=0;i<4;i++)rect(side*(i+2)-1,i,3,3,ink)
 rect(side*5-1,4,3,1,'#b48b69')
 }
 rect(-1,1,3,5,'#645062')
 c.translate(0,-2)
 disk(0,0,5,ink);disk(0,0,4,'#74515a');disk(0,-1,3,'#cd9364')
 c.rotate(f.aim??-.4)
 const recoil=f.cd>.68?2:0
 rect(1,-2,10-recoil,5,ink);rect(2,-1,8-recoil,3,'#776878')
 rect(3,-1,6-recoil,1,'#e2cfbc');rect(8-recoil,-2,2,5,'#a26d4b')
 disk(0,0,2,'#452f40');rect(-1,-1,2,1,'#fff2c2')
 if(f.cd>.73)facet(10,0,0,6,2,gold)
 }
 c.restore()
}

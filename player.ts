// Local 24x24 rig. Feet are driven by actual distance travelled.
const actor=document.createElement('canvas')
actor.width=actor.height=24
const pen=actor.getContext('2d')
function knightHD(x,y,size,g,flash=false,pose=null){
 const t=pose?.time??clock,walking=pose?.walking,step=walking?sin(pose.stride):0
 const tuck=pose?.rolling,hit=pose?.hit||0,aim=pose?.aim||0
 const [helm,coat,leg,shoe]=g.slice(8).map(p=>p.j?'#'+pigments[p.family]:'#abbdd1')
 const steel='#63728d',deep='#343c5a',edge='#0c0d1c',shine='#f8f9ef',cloth='#e34846',hem='#852642'
 pen.clearRect(0,0,24,24)
 const r=(x,y,w,h,col)=>{pen.fillStyle=col;pen.fillRect(Math.round(x),Math.round(y),w,h)}
 function boot(side){
 let dx=tuck?side*2:side*(2.5+step*2.2),lift=tuck?3:walking?max(0,side*cos(pose.stride)*3):0
 let a=9+dx,h=19-lift
 r(a,16-lift,5,6,edge);r(a+1,17-lift,3,3,leg);r(a,h,7,4,edge)
 r(a+1,h,4,2,shoe);r(a+1,h+2,5,1,steel);r(a+2,h,2,1,shine)
 }
 const bob=tuck?2:walking?Math.round(Math.abs(step)*1.4):sin(t*3)>.35?1:0
 const lean=hit?-2:tuck?1:walking?1:0
 pen.save();pen.translate(lean,bob)
 // Separate cloth strips follow the torso with progressively more lag.
 for(let j=0;j<9;j++){
 let lag=sin(t*(walking?12:5)-j*.67),h=12+j*.7+lag*1.2-(walking?j*.34:0)
 r(9-j,h,2,6-(j%3),edge);r(9-j,h+1,2,4-(j%3),hem);r(9-j,h+1,2,1,cloth)
 }
 pen.restore()
 boot(-1);boot(1)
 pen.save();pen.translate(lean,bob)
 r(7,11,11,8,edge);r(8,12,9,5,coat);r(8,15,8,2,steel)
 r(9,13,6,1,shine);r(8,17,9,1,'#904532');r(12,16,3,2,gold)
 pen.save();pen.translate(hit?-1:0,Math.round(aim))
 // Helmet and independently swaying plume.
 for(let j=0;j<10;j++){
 let h=1+.13*(j-4)**2+sin(t*5-.52*j)*j*.13
 r(12-j,h,1,4,edge);r(12-j,h+1,1,2,cloth);r(12-j,h+1,1,1,j>7?hem:'#ff9563')
 }
 r(9,4,8,10,edge);r(7,6,12,7,edge);r(6,8,14,4,edge)
 r(10,5,6,1,shine);r(8,6,10,3,helm);r(9,6,5,1,shine);r(8,7,3,1,shine)
 r(7,9,11,3,deep);r(10,9,10,4,edge)
 r(7,8,13,1,gold);r(7,9,3,3,steel);r(8,9,1,2,gold)
 if(aim>-.85){
 r(13,10,2,1,blue);r(17,10,2,1,blue)
 r(11,12,8,2,helm);for(let j=0;j<3;j++)r(12+j*2,13,1,1,deep)
 }else{r(10,9,9,4,steel);r(11,9,7,2,helm);r(16,10,2,1,shine)}
 if(g[8].q%2){r(5,5,2,4,gold);r(6,8,2,2,gold)}
 pen.restore()
 // Pauldron, bent elbow and fist.
 let arm=pose?.reload?Math.round(pose.reload*3):tuck?-2:Math.round(aim*2-hit)
 r(5,12,6,5,edge);r(6,13,4,3,coat);r(7,13,2,1,shine);r(6,15,4,1,steel)
 r(8,15,5,3,edge);r(9,15,3,2,steel);r(11,14+arm,4,4,edge);r(12,15+arm,2,2,helm)
 pen.restore()
 if(flash){pen.globalCompositeOperation='source-atop';r(0,0,24,24,'#ffcab8aa');pen.globalCompositeOperation='source-over'}
 c.drawImage(actor,Math.round(x-size/2),Math.round(y-size/2),size,size)
}
function drawPlayer(a){
 let h=hero,face=cos(a)<0?-1:1,tilt=sin(a),moving=h.walking,rolling=h.dash>0
 let reload=h.reload?sin(PI*clamp(h.reload/stats().reload,0,1)):0
 let kick=h.kick/.09,hit=h.inv>.6&&h.hp<100&&h.inv<.79?1:0
 let pose={stride:h.stride||0,time:run.time,aim:tilt,hit,walking:moving,rolling,reload}
 shadow(h.x,h.y+12,13)
 function weapon(){
 let yaw=a-face*(.2*kick+.95*reload),gx=h.x+cos(a)*(9-4*kick),gy=h.y+2+tilt*9+(moving?Math.abs(sin(pose.stride)):0)
 if(run.blade){
 if(!shots.some(s=>s.blade))stamp(run.blade,gx-10,gy-14,21)
 }else gun(gx,gy,yaw,.87,gear)
 c.save();c.translate(gx,gy);c.rotate(yaw)
 if(face<0)c.scale(1,-1)
 box(-6,0,6,5,'#96aac0',ink);rect(-5,1,3,1,white)
 box(4,1+reload*4,5,4,'#8495b6',ink)
 if(reload>.2)box(1,3+reload*5,4,6,gold,ink)
 if(kick>.62&&!run.blade){glow(16,0,17,'#ffb441cc');rect(14,-1,7,3,white);rect(16,-3,2,7,gold)}
 c.restore()
 }
 if(!rolling&&tilt<-.72)weapon()
 c.save();c.translate(Math.round(h.x),Math.round(h.y-2))
 if(rolling)c.rotate((1-h.dash/.18)*tau*(h.dx<0?-1:1))
 c.scale(face,1)
 knightHD(0,0,rolling?30:36,gear,hit||h.inv>0&&h.hp<100&&floor(clock*14)%2,pose)
 c.restore()
 if(!rolling&&tilt>=-.72)weapon()
}


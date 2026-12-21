// Bounds in logical pixels, measured from each sprite's anchor.
const knightBox={left:18,right:18,top:20,bottom:17}
// The plume and fluttering cape extend past the knight's solid body.
const crateBody={left:14,right:14,top:16,bottom:15}
function containerBox(o){
 const keg=o.barrel&&!o.golden
 return {x:o.x,y:o.y-1,w:keg?10:12,h:keg?11:12,container:true}
}
function contactBox(b,o){return o.container&&b===knightBox?crateBody:b}
const caseBlock={x:428,y:184,w:17,h:12}
function intersects(x,y,o,pad=0){
 return Math.abs(x-o.x)<o.w+pad&&Math.abs(y-o.y)<o.h+pad
}
function roomGeometry(t,i){
 fortify(t,i)
}
function obstacles(){
 const solids=rooms[room].walls.slice()
 for(let o of props)if(o.hp>0)solids.push(containerBox(o))
 if(caseReady())solids.push(caseBlock)
 return solids
}
function blockedBody(x,y,b=knightBox,blocks=obstacles()){
 return x-b.left<40||x+b.right>600||y-b.top<48||y+b.bottom>320||
 blocks.some(o=>{let a=contactBox(b,o);return x+a.right>o.x-o.w&&x-a.left<o.x+o.w&&y+a.bottom>o.y-o.h&&y-a.top<o.y+o.h})
}
function freePoint(p,b=knightBox,blocks=obstacles()){
 if(!blockedBody(p.x,p.y,b,blocks))return
 // Covers older saves and objects materializing under a character.
 for(let r=2;r<650;r+=2)for(let k=0;k<16;k++){
 let x=p.x+Math.round(r*cos(k*tau/16)),y=p.y+Math.round(r*sin(k*tau/16))
 if(!blockedBody(x,y,b,blocks)){p.x=x;p.y=y;return}
 }
}
// Sweep one axis to the nearest solid face. A glancing approach can spend
// the unused movement rounding a crate corner, but never cross a second solid.
function moveAxis(p,axis,delta,b,blocks,assist){
 if(!delta)return
 const horizontal=axis==='x',other=horizontal?'y':'x'
 const start=p[axis],sign=Math.sign(delta)
 let end=horizontal?clamp(start+delta,40+b.left,600-b.right):clamp(start+delta,48+b.top,320-b.bottom)
 let edge=null
 for(let o of blocks){
 const a=contactBox(b,o)
 const lo=horizontal?o.y-o.h-a.bottom:o.x-o.w-a.right
 const hi=horizontal?o.y+o.h+a.top:o.x+o.w+a.left
 if(p[other]<=lo||p[other]>=hi)continue
 const face=horizontal?o.x+(sign>0?-o.w-a.right:o.w+a.left):o.y+(sign>0?-o.h-a.bottom:o.h+a.top)
 if((face-start)*sign<0||(end-face)*sign<=0)continue
 end=face
 edge=o.container?(p[other]-lo<hi-p[other]?lo:hi):null
 }
 p[axis]=end
 if(!assist||edge==null)return
 const gap=edge-p[other],remaining=Math.abs(delta)-Math.abs(end-start)
 if(Math.abs(gap)>6||remaining<=0)return
 // Only steer if there is room to get all the way around this corner.
 const x=horizontal?end+sign:edge,y=horizontal?edge:end+sign
 if(blockedBody(x,y,b,blocks))return
 moveAxis(p,other,clamp(gap,-remaining,remaining),b,blocks,false)
 if(p[other]===edge&&remaining>Math.abs(gap))
 moveAxis(p,axis,sign*(remaining-Math.abs(gap)),b,blocks,false)
}
function travel(p,dx,dy,b=knightBox,blocks=obstacles()){
 freePoint(p,b,blocks)
 const player=p===hero&&b===knightBox
 // Small diagonal steps prevent a fast roll from cutting a corner.
 const steps=player&&dx&&dy?Math.ceil(max(Math.abs(dx),Math.abs(dy))/2):1
 for(let i=0;i<steps;i++){
 moveAxis(p,'x',dx/steps,b,blocks,player&&!dy)
 moveAxis(p,'y',dy/steps,b,blocks,player&&!dx)
 }
}
function enemyBox(e){
 let r=e.boss?18:10
 return {left:r,right:r,top:r,bottom:r}
}
function safeLoot(p){
 freePoint(p,knightBox,obstacles())
 return p
}
function drawCover(o,col){
 let x=o.x-o.w,y=o.y-o.h,w=o.w*2,h=o.h*2
 let style=o.style||0
 let stone=['#696379','#53647c','#85634f','#5e537a'][style],shine=['#afa5af','#a8cfda','#e0ad72','#c9a0ef'][style]
 rect(x+2,y+6,w,h,'#09081980')
 box(x,y,w,h,'#352e41','#0c0a18')
 for(let a=0;a<w-3;a+=14){
 let width=min(13,w-a-3)
 rect(x+2+a,y+h-10,width,8,'#504659')
 rect(x+2+a,y+h-4,width,2,'#292335')
 }
 let rows=Math.max(1,Math.round((h-10)/17))
 for(let j=0;j<rows;j++){
 let n=Math.max(1,Math.round(w/19))
 for(let k=0;k<n;k++){
 let l=x+1+floor(k*(w-2)/n),top=y+1+j*(h-11)/rows
 let size=floor((k+1)*(w-2)/n)-floor(k*(w-2)/n),depth=(h-11)/rows
 box(l,top,size,depth,stone,'#251f34')
 rect(l+1,top+1,size-2,2,shine);rect(l+2,top+4,2,depth-7,'#837c8c')
 rect(l+size-4,top+4,3,depth-5,'#4b455a')
 if(style===1&&size>11){rect(l+3,top+4,size-6,1,col);rect(l+3,top+5,size-6,1,ink)}
 else if(style===2&&depth>9){rect(l+4,top+5,3,3,ink);rect(l+4,top+5,2,2,gold)}
 else if(style===3&&depth>9){rect(l+size/2-2,top+3,4,5,ink);rect(l+size/2-1,top+4,2,3,col)}
 else if(depth>8)rect(l+5,top+5,3,2,'#494557')
 }}
 for(let a of [x+3,x+w-8]){
 box(a,y+h-13,6,12,'#302b3b',ink);rect(a+2,y+h-11,2,3,col);rect(a+2,y+h-5,2,2,'#928793')
 }
}
function laserEnd(d){
 let end=d.fromTop?320:48
 for(let o of obstacles())if(Math.abs(d.x-o.x)<=o.w)
 end=d.fromTop?min(end,o.y-o.h):max(end,o.y+o.h)
 return end
}
function trapPhase(d){
 let cycle=(d.kind==='laser'?4.8:3.9)-min(.8,stage*.02)
 return (run.time+d.offset)%cycle-cycle
}
function updateDevices(dt=1/60){
 for(let d of rooms[room].devices){
 let phase=trapPhase(d)
 if(!["spikes","laser","plate"].includes(d.kind)){deviceDanger(d,dt);continue}
 if(d.kind==='plate'){
 if(d.fireAt!=null&&run.time>=d.fireAt){
 projectile({x:d.left?42:598,y:d.y},d.left?0:PI,405,22,{arrow:true,bad:true,t:1.9})
 d.fireAt=null;tone(440,.15,'triangle',.06,120)
 }
 const onPlate=p=>Math.abs(p.x-d.x)<19&&Math.abs(p.y+11-d.y)<13
 if(run.time>=d.ready&&(onPlate(hero)||!training&&foes.some(e=>e.hp>0&&onPlate(e)))){
 d.fireAt=run.time+.52;d.ready=run.time+3.4;tone(840,.11)
 }
 }else if(d.kind==='spikes'){
 if(phase>-.76){
 if(Math.abs(hero.x-d.x)<21&&Math.abs(hero.y+11-d.y)<14)hurt(21,'Spike bed')
 dangerZone(e=>Math.abs(e.x-d.x)<21&&Math.abs(e.y+7-d.y)<14,65)
 }
 }else if(phase>-.82){
 const end=laserEnd(d)
 if(Math.abs(hero.x-d.x)<13&&(d.fromTop?hero.y-13<end:hero.y+14>end))hurt(21,'Laser gate')
 dangerZone(e=>Math.abs(e.x-d.x)<e.r+2&&(d.fromTop?e.y-e.r<end:e.y+e.r>end),60)
 }
 }
}
function drawDevices(){
 for(let d of rooms[room].devices){
 let {x,y}=d,phase=trapPhase(d)
 if(!["spikes","laser","plate"].includes(d.kind)){deviceArt(d);continue}
 if(d.kind==='spikes'){
 let warn=phase>-1.65,up=clamp(min((phase+.91)*8,-phase*12),0,1)
 box(x-16,y-9,32,18,'#372e3c',warn?red:'#807380')
 if(warn)glow(x,y,26,'#ff473755')
 for(let i=0;i<8;i++){
 let a=x-12+(i%4)*8,b=y-3+floor(i/4)*7
 rect(a-3,b-2,6,4,ink);rect(a-2,b,4,1,warn?red:'#877789')
 for(let k=0;k<up*13;k++){
 let w=3-floor(k/4)
 rect(a-w,b-k,w+1,1,'#b8c1dd');rect(a+1,b-k,w,1,'#59597c');rect(a-w,b-k,1,1,white)
 }}
 }else if(d.kind==='plate'){
 let firing=d.fireAt!=null,ready=d.ready<=run.time,col=firing?red:ready?gold:muted
 box(x-15,y-8,30,16,'#272332',ink);box(x-13,y-6,26,12,'#55404a',col)
 for(let k=-1;k<=1;k++)for(let n=-3;n<=3;n++)rect(x+k*7+(d.left?1:-1)*(2-Math.abs(n)),y+n,2,1,col)
 let wall=d.left?34:606
 box(wall-6,y-8,12,16,'#615267',ink);rect(wall-3,y-5,6,10,ink);rect(wall-2,y-1,4,2,col)
 if(firing)for(let a=41;a<600;a+=9)rect(a,y-1,5,2,red)
 }else{
 let warn=phase>-1.9,hot=phase>-.82,end=laserEnd(d),start=d.fromTop?48:320
 let col=hot?'#ff366b':warn?gold:'#967ca1'
 box(x-9,start-5,18,10,'#51475e',ink);rect(x-4,start-3,8,6,col)
 if(hot){
 let y0=min(end,start),h=Math.abs(start-end)
 rect(x-6,y0,12,h,'#ff195847');rect(x-2,y0,5,h,col);rect(x,y0,1,h,white)
 glow(x,end,27,'#ff3f7faa');flare(x,end,6+sin(clock*17)*2,col)
 }else if(warn)for(let a=min(end,start);a<max(end,start);a+=8)rect(x-1,a,2,4,gold)
 }
 }
}
function drawArrow(s){
 c.save();c.translate(s.x,s.y);c.rotate(atan2(s.vy,s.vx))
 rect(-18,-2,21,4,ink);rect(-17,-1,19,2,'#efa65c')
 for(let k=0;k<5;k++){rect(-17+k,-4+k,4,1,red);rect(-17+k,4-k,4,1,red)}
 facet(0,0,0,9,5,red);facet(0,0,0,6,3,white);c.restore()
}


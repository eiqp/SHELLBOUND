// Pixel actors share a local grid. Their props and poses use display time only.
const residents=['Fortune dealer','Black market','Keeper','Smith','Cursed altar','Sealed dial']
const livery=['#f05260','#b685ff','#78e9bc','#ff924e','#fc534c','#67f6ff']
let lastTrade='',tradeUntil=0
// Pose at 256px and cache hard-edged, palette-reduced pixel sprites.
function residentSprite(id,x,y,scale=1,active=false,success=false){
 const j=residents.indexOf(id),tone=livery[j],n=floor(clock*(active?16:11)+j*4)%24
 let sprite=cached('guest/'+j+'/'+n+'/'+(+active)+'/'+(+success),()=>residentArt(j,n,active,success))
 let size=scale>=3.4?160:scale>=2.6?120:scale>=1.8?80:scale>=1.2?60:40
 shadow(x,y,scale*14)
 glow(x,y-size*.48,size*.64,tone+(success?'9f':active?'54':'30'))
 c.save();c.imageSmoothingEnabled=false
 c.drawImage(sprite,Math.round(x-size/2),Math.round(y-size*.95),size,size);c.restore()
 for(let k=0;k<(success?18:5);k++){
 let u=(clock*(success?1.4:.53)+k*.39)%1,a=k*2.4+clock
 let px=x+size*(.32+.09*sin(k))*cos(a),py=y-size*(.04+.79*u)
 if(u>.12&&u<.92)flare(px,py,scale*(.27+sin(PI*u)*.5),k%2?gold:tone)
 }
}
function residentArt(j,n,active,won){
 const col=livery[j],a=n*PI/12,s=sin(a),f=cos(a),blink=n===20||n===21
 const {b,path:P,line:L,mirror:M,metal:G,plate:R,circle:C,gem:J,edge:E,light:W,black:B,brass:A,mix}=workshop(col,gold)
 const dark=mix(col,E,.61),bright=mix(col,W,.38),bronze='#93512d',pearl='#f5d6a0'
 const metal=(v,y,h)=>G(v,y,h)
 function fabric(color,x=13,w=38){
 let g=b.createLinearGradient(x,0,x+w,0)
 for(let [u,k] of [[0,-.66],[.15,-.3],[.26,.14],[.36,-.42],[.55,.04],[.67,-.5],[.84,-.12],[1,-.78]])g.addColorStop(u,mix(color,k<0?E:W,Math.abs(k)))
 return g
 }
 function shard(x,y,r,v){
 b.save();b.translate(x,y);b.scale(r/5,r/5)
 P('M0 -8L5 0L0 8L-5 0Z',dark,.8)
 P('M0 -8L5 0L0 -1L-5 0Z',v,0)
 P('M-5 0L0 8V-1Z',mix(v,W,.52),0)
 L('M-4 0L0 -7L1 -3',W,1);b.restore()
 }
 function eye(x,y,v){
 if(blink){L('M'+(x-2.2)+' '+y+'q2 1 4.5 0',v,1);return}
 C(x,y,2.5,E,0);C(x+.2,y,1.72,v,0);C(x+.6,y-.8,.82,W,0)
 }
 function gearRing(r,turn){
 b.save();b.translate(32,32);b.rotate(turn)
 for(let i=0;i<12;i++){b.rotate(PI/6);R(-2,r-2,4,5,A,.65)}
 C(0,0,r,G(A,-r,2*r));C(0,0,r-2,E);C(0,0,r-3.6,G(col,-r,2*r));C(0,0,r-5,E)
 for(let i=0;i<8;i++){b.rotate(PI/4);C(0,r-2.6,.72,W,0)}
 b.restore()
 }
 function cuff(x,y){
 C(x,y,4.2,G(bronze,y-4,8))
 C(x,y,3.25,G(j===3?'#d9895e':pearl,y-3,6),.85)
 L('M'+(x-2)+' '+(y+.7)+'l2 1.2 2 -1.2',bronze,.7)
 }
 if(j===5){
 b.translate(0,s*2)
 gearRing(23,a);gearRing(15,-a)
 M(()=>{P('M27 25L12 13L16 25L5 28L15 33L9 40L22 40L28 37Z',G(A,13,27));L('M14 21L20 30L11 28M14 37L22 34',pearl,1)})
 P('M14 32Q32 '+(blink?33:9)+' 50 32Q32 '+(blink?34:55)+' 14 32Z',W)
 if(!blink){J(32+4*f,32,8,col);C(32+4*f,32,4,E);C(34+4*f,30,1.6,W,0)}
 for(let k of [-1,1])shard(32,32+k*23,4,col)
 }else{
 // Boots and layered coat.
 if(j<4)M(()=>{P('M21 49L29 48L30 60L16 60Q14 56 21 54Z',G('#654052',49,12));L('M17 58H29M22 53L28 52',A,1.2)})
 b.translate(0,s*(j===4?2.2:.85)-(won?1:0))
 if(j===4){
 for(let k=0;k<10;k++){
 let x=13+k*4
 b.save();b.translate(x,53+3*sin(a+k));b.rotate(sin(a+k)*.35)
 P('M0 8Q-7 3 0 -16Q0 -7 5 -6Q6 4 0 8Z',G('#ff4631',-10,18),0)
 L('M0 4Q-3 1 0 -6','#ffd568',2);b.restore()
 }
 }
 P('M23 30Q12 31 12 43L6 54Q19 60 32 55Q47 60 58 54L52 41Q50 29 41 30Z',fabric(dark))
 P('M22 29H42L47 53L32 57L17 53Z',fabric(col))
 M(()=>{
 P('M19 32L30 36L25 52L10 55L17 41Z',fabric(j===0?'#4d335d':dark,10,20))
 L('M13 53L24 51L29 37L20 34',A,.95)
 L('M18 49L23 39L22 47',col,.85)
 C(21,49,1.1,A,.5)
 })
 R(23,47,18,4,bronze,1);R(29,46,6,6,A,1);C(32,49,1.15,dark,.4)
 if(j===0){
 P('M26 32H38L32 49Z',pearl)
 M(()=>{P('M31 37L24 33L23 41Z',G(col,33,8),.8);L('M18 40Q24 48 28 43',A,.75);C(20,43,1,A,0)})
 J(32,37,1.9,A)
 }else if(j===1){
 M(()=>{P('M29 36L9 25L14 37L8 36L20 47L25 42L23 48L32 40Z',fabric('#633b8e',10,21));L('M12 29L20 39L14 38M19 43L25 41',bright,.8)})
 J(32,42,3.2,col)
 }else if(j===3){
 P('M23 33L40 34L44 54L31 57L19 54Z',fabric('#975334'))
 L('M22 36L32 46L42 36M21 51L31 54L43 51',A,1)
 M(()=>J(23,39,1.5,A))
 }else if(j===4){
 M(()=>{P('M31 38L12 29L18 42L27 50L28 43Z',G('#6a3643',29,20));L('M15 33L22 41L26 42',gold,1.4)})
 shard(32,43,4,gold)
 }
 // Separate head tilt and eye poses.
 b.save();b.translate(32,31);b.rotate((active?.07:.04)*f);b.translate(-32,-31)
 if(j===0){
 // Rook, a fox cardsharp with a plumed silk topper.
 M(()=>{P('M25 20L11 9L15 25L24 29Z',G('#df703c',9,20));P('M15 14L18 23L22 21Z','#552238',.6)})
 P('M17 19Q32 11 47 19L49 30L40 33L32 37L23 33L15 30Z',fabric('#eb7f43'))
 M(()=>{
 P('M32 32L25 27L15 24L18 29L13 30L22 34L24 33L32 37Z',pearl,.7)
 P('M19 22L31 25L28 30L22 29Z',E,.6);eye(25,26,gold)
 L('M20 23L27 24',W,.85)
 })
 P('M28 30Q32 28 36 30L32 33Z',E,.5);L('M32 33L35 34L38 32',bronze,.9)
 P('M19 19L17 4Q30 1 45 4L44 18Z',fabric('#493359',16,31))
 P('M18 12L45 10L45 16L19 19Z',G(col,10,9),.7)
 P('M9 20Q22 18 50 15L54 17Q24 25 9 20Z',G('#503058',15,8))
 L('M12 20Q29 21 52 16',gold,1)
 P('M41 15Q47 0 58 2L54 7L51 7L52 9Z',col,.9);L('M42 15L55 4',pearl,.65)
 J(42,15,3,A);C(42,15,1,col,0)
 }else if(j===1){
 // Vesper, layered raven cowl, chain and articulated gilt beak.
 P('M10 35Q18 28 17 19Q20 7 32 3L44 9L51 29L55 36L43 33L32 37L18 33Z',fabric('#814aba'))
 P('M17 32L21 18L32 11L43 18L47 32L32 37Z',E)
 M(()=>{
 L('M14 33L20 17L32 9',A,1.2);L('M17 31L22 19L29 15',bright,.75)
 P('M19 20L30 23L26 27L22 26Z',col,.4);eye(25,24,'#d5ffff')
 L('M17 27L14 35L20 37',gold,.8);J(17,32,1.8,col)
 })
 P('M25 27L32 21L39 27L32 40Z',G(A,21,19))
 P('M32 22V38L27 27Z',W,0);L('M37 27L33 33',bronze,.8)
 shard(32,13,4,col);C(32,6,1.4,gold,.6)
 }else if(j===2){
 // Keeper's feathered ears, eyebrows and reading glasses.
 P('M14 9L25 15Q32 11 39 15L50 9L46 26Q46 36 32 38Q17 36 18 26Z',fabric('#57b293'))
 M(()=>{
 P('M15 11L19 25L31 20Z',dark);L('M17 14L26 20',bright,1)
 C(24,25,8,G(pearl,17,15));C(24,25,6,G(A,19,12));C(24,25,4.8,B,.4);eye(24,25,col)
 L('M20 23L23 21',W,1.1);L('M18 17L28 21',W,1.7)
 })
 P('M28 29L32 26L36 29L32 35Z',gold)
 P('M21 14L32 4L43 14L32 18Z',G(dark,4,14));J(32,12,3,A)
 }else if(j===3){
 C(32,23,15,'#c67548')
 M(()=>{C(18,26,3.5,'#e3955d');J(17,29,1.5,A);eye(25,24,blue)})
 P('M17 25L24 31L32 27L42 31L47 25L44 38L40 37L37 43L32 47L26 41L24 37L20 39Z',fabric('#db5424'))
 M(()=>{L('M21 30L25 36L29 35L31 42',col,1.7);L('M19 21L28 22',bronze,2.4);P('M32 29Q26 26 19 34Q27 36 32 32Z',col,.9)})
 R(28,25,8,6,'#f5aa70',2);R(29,40,6,3,A,1)
 P('M15 20Q16 4 32 5Q48 4 49 20Z',G('#647496',4,16))
 R(13,15,38,5,bronze,2);M(()=>{J(24,15,6,A);J(24,15,4,'#42aebf')})
 }else{
 M(()=>{P('M24 20Q6 17 14 3Q15 12 26 11Z',G(A,3,17));L('M14 12L19 9M18 16L22 11',bronze,1)})
 P('M16 19L24 9L41 9L48 19L43 31L32 38L21 31Z',G('#7a3441',9,28))
 P('M20 20L32 14L44 20L41 30L32 35L23 30Z',E)
 M(()=>{L('M21 21L29 25',col,3);eye(26,24,gold);L('M21 30L26 28L29 32',bronze,1)})
 shard(32,13,4,'#ffda59')
 for(let k=-1;k<=1;k++)L('M'+(32+k*3)+' 29v4',gold,.85)
 }
 b.restore()

 if(j===2){
 P('M32 45Q26 39 15 41L17 53Q25 52 32 56Q40 52 47 53L49 41Q38 39 32 45Z',G(pearl,41,16))
 M(()=>{L('M31 46L31 54M18 44L27 46M19 47L27 49M20 50L24 51',bronze,.9)})
 }
 M(k=>{
 let v=sin(a+k*PI),y=43+v*(active?3:1)-(won?6:0)
 P('M17 34Q10 33 8 '+y+'L14 '+(y+4)+'L20 40Z',G(dark,33,14))
 R(9,y-1,7,5,A,1)
 if(j===0){
 let u=((n+12*k)%24)/24
 b.save();b.translate(9+cos(a)*2,y-6-sin(u*PI)*(active?17:8));b.rotate((k?-1:1)*u*tau)
 P('M-4 -6H4V6H-4Z',W,1)
 P('M0 -4L2.5 0L0 4L-2.5 0Z',k?E:col,0)
 C(-2.4,-4,.6,col,0);C(2.4,4,.6,col,0);b.restore()
 }
 if(j===1||j===4){
 shard(9,y-10+2*f,4,k?A:col)
 for(let i=0;i<4;i++)C(9+cos(a+i)*5,y-10+sin(a+i)*6,.75,W,0)
 }
 if(j===2&&!k){
 L('M9 56L9 20',E,4);L('M9 56L9 20',A,2)
 C(9,18,6,G(A,12,12));J(9,18,4,col)
 }
 if(j===3&&k){
 b.save();b.translate(10,y);b.rotate(-.2+.4*v)
 R(-1.7,-16,3.4,20,bronze,1);R(-7,-20,14,10,'#92acbf',2);R(-2,-21,4,12,A,1)
 b.restore()
 }
 if(j===3&&!k){R(5,41,14,6,'#8294a8',1);R(9,47,7,8,'#504762',1);R(6,54,13,4,'#8294a8',1)}
 cuff(11,y)
 })
 }
 const out=document.createElement('canvas')
 out.width=out.height=80
 const ctx=out.getContext('2d')
 ctx.imageSmoothingEnabled=false
 ctx.drawImage(b.canvas,0,0,80,80)
 const image=ctx.getImageData(0,0,80,80),data=image.data
 for(let i=0;i<data.length;i+=4){
 if(data[i+3]<135){data[i+3]=0;continue}
 data[i+3]=255
 for(let k=i;k<i+3;k++)data[k]=Math.round(data[k]/24)*24
 }
 ctx.putImageData(image,0,0)
 return out
}

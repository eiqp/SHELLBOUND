// Draw the forged profile at high resolution, then sample it onto a 64px grid.
function workshop(base,trim,iron='#8195b7'){
 const src=document.createElement('canvas');src.width=src.height=256
 const b=src.getContext('2d',{willReadFrequently:true});b.scale(4,4)
 const edge='#090d1b',light='#fff5df',black='#182035',brass='#eca94d'
 function mix(col,other,t){
 let rgb=[1,3,5].map(i=>Math.round(parseInt(col.slice(i,i+2),16)*(1-t)+parseInt(other.slice(i,i+2),16)*t))
 return '#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('')
 }
 function path(d,col=iron,w=1.4,outline=edge){
 let p=new Path2D(d)
 b.lineJoin='round';b.lineCap='round'
 if(col){b.fillStyle=col;b.fill(p)}
 if(w){b.strokeStyle=outline;b.lineWidth=w;b.stroke(p)}
 }
 function line(d,col=light,w=1){path(d,null,w,col)}
 function mirror(fn){for(let j=0;j<2;j++){b.save();if(j){b.translate(64,0);b.scale(-1,1)}fn(j);b.restore()}}
 function metal(col,y,h,side=false){
 const g=side?b.createLinearGradient(y,0,y+h,0):b.createLinearGradient(0,y,0,y+h)
 for(let [t,k] of [[0,.6],[.15,.17],[.27,.55],[.34,.05],[.62,-.18],[.66,-.49],[.88,-.36],[1,-.65]])g.addColorStop(t,mix(col,k<0?edge:light,Math.abs(k)))
 return g
 }
 function plate(x,y,w,h,col=iron,r=2,side=false){
 r=min(r,h/2,w/2)
 path('M'+(x+r)+' '+y+'h'+(w-2*r)+'l'+r+' '+r+'v'+(h-2*r)+'l-'+r+' '+r+'h-'+(w-2*r)+'l-'+r+' -'+r+'v-'+(h-2*r)+'Z',metal(col,y+(side?x-y:0),side?w:h,side))
 }
 function circle(x,y,r,col=iron,w=1.4){
 b.beginPath();b.arc(x,y,r,0,tau);b.fillStyle=col;b.fill();b.strokeStyle=edge;b.lineWidth=w;if(w)b.stroke()
 }
 function gem(x,y,r,col=base){
 circle(x,y,r+1,black);circle(x,y,r,metal(col,y-r,2*r),.7);circle(x-r*.26,y-r*.35,max(.9,r*.21),light,0)
 }
 function raster(){
 let cv=document.createElement('canvas');cv.width=cv.height=64
 let ctx=cv.getContext('2d',{willReadFrequently:true}),pixels=ctx.createImageData(64,64),data=b.getImageData(0,0,256,256).data
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
 let i=((4*y+2)*256+4*x+2)*4,j=(64*y+x)*4
 if(data[i+3]<120)continue
 for(let k=0;k<3;k++)pixels.data[j+k]=Math.round(data[i+k]/8)*8
 pixels.data[j+3]=255
 }
 ctx.putImageData(pixels,0,0);return cv
 }
 return {b,path,line,mirror,metal,plate,circle,gem,raster,edge,light,black,brass,mix}
}
function icon(p){
 if(icons.has(p.id))return icons.get(p.id)
 if(p.trophy!=null)return trophyArt(p)
 if(p.i===12)return bladeIcon(p)
 let {i,q,family:f,cut:d}=p
 const base='#'+pigments[f],trim='#'+trims[f],iron=['#8291ae','#a06558','#96bad2','#769680','#608f9d','#717aa4','#baa277','#917bab','#8b667a','#666e99'][f]
 const {b,path:P,line:L,mirror:M,metal:G,plate:R,circle:C,gem:J,raster,edge:E,light:W,black:B,brass:A,mix}=workshop(base,trim,iron)
 let dark=mix(iron,E,.57),mid=mix(base,E,.29),n=q%5,t=floor(q/5),z=f%5
 function badge(x,y,r=5){
 C(x,y,r+1,G(A,y-r,r*2));C(x,y,r-1,B,.6)
 for(let j=0;j<5;j++)for(let k=0;k<5;k++)if(iconsBySchool[f][j][k]==='1'){
 b.fillStyle=trim;b.fillRect(x+k-2.5,y+j-2.5,1.1,1.1)}
 }
 // Heavy and light cuts have different uninterrupted profiles.
 b.translate(32,32);b.scale(.84+d*.017,.87+f*.015);b.translate(-32,-32)
 if([0,3,4,5,6].includes(i)){b.translate(32,32);b.rotate(-.58);b.translate(-32,-32)}
 if(i===0){
 let h=[6,12,4,9,7,10,6,14,11,4,9,7,9,6,15][q],end=60-z
 if([1,3,8,12].includes(q)){
 let count=q===3?2:q===1?4:3
 for(let j=0;j<count;j++)R(15,32-h+j*(2*h/count),44,2*h/count,iron,1)
 R(42,30-h,5,4+2*h,base)
 }else R(8,32-h,end-8,2*h,iron)
 if([2,9,11].includes(q)){R(14,26,19,12,base);R(22,18,16,6,iron);R(20,17,5,8,base);R(27,23,3,5,dark)}
 if(q===4||q===10){for(let y of [20,39])R(18,y,37,5,base);L('M28 32H55',trim,2)}
 if(q===5||q===7||q===14){R(11,17,32,29,iron,6);for(let j=0;j<5;j++)L('M'+(16+j*5)+' 24v14',B,2)}
 R(4,22-t,14+z,20+2*t,base,3);R(3,24,4,16,iron,1)
 R(end-6,30-h,7,2*h+4,base);L('M'+(end-1)+' '+(34-h)+'v'+(2*h-4),B,2)
 for(let j=0;j<2+d%4;j++)R(19+j*4,31-h,2,2*h+2,j%2?dark:iron,0)
 badge(12,32,4)
 }else if(i===1){
 let w=10+n*2,x=32-w,bottom=48+t*4,skew=[1,0,9,-6,1,7,0,10,-7,0,0,3,0,8,-4][q]
 b.translate(32,32);b.rotate(.23);b.translate(-32,-32)
 for(let j=0;j<3;j++)R(22+7*j,5,6,13,A,3)
 if([1,9,10,12,14].includes(q)){
 R(21,10,22,18,iron)
 C(32,36,18+z,G(iron,14,44));C(32,36,14+z,G(base,18,36))
 for(let j=0;j<6+n;j++){let a=tau*j/(6+n);C(32+12*cos(a),36+12*sin(a),2,trim,1)}
 badge(32,36,7)
 }else{
 P('M'+x+' 12h'+(2*w)+'q0 20 '+skew+' '+(bottom-12)+'h-'+(2*w)+'Q'+x+' 32 '+x+' 12Z',G(iron,x,w*2,true))
 for(let j=0;j<3;j++)L('M'+(x+5+j*(w-5))+' 19q0 17 '+skew+' '+(bottom-21),B,2)
 R(x-2+skew,bottom-4,2*w+4,7,base)
 if([5,7,13].includes(q))for(let j=0;j<4;j++)R(x-5+j,19+j*7,2*w+9,5,j%2?A:base)
 badge(32,30)
 }
 R(x-2,10,w*2+4,7,base)
 }else if(i===2){
 b.translate(32,32);b.rotate(.42);b.translate(-32,-32)
 let w=[9,13,9,10,6,8,10,11,14,10,15,7,9,8,12][q],h=23+z
 let tips=['M23 27V16Q32 -6 41 16V27Z','M19 27L22 12L29 7H35L42 12L45 27Z','M23 28L18 17L26 20L32 3L38 20L46 17L41 28Z','M22 27L20 9L27 17L32 5L37 17L44 9L42 27Z','M26 27L32 2L38 27Z','M24 27L29 18H22L37 3L33 14H41L36 27Z','M22 28Q14 22 26 11L27 17L34 3Q48 19 42 28Z','M21 28V17Q26 13 25 7H39Q38 13 43 17V28Z','M18 26L17 13L26 19L28 8H36L38 19L47 13L46 26Z','M22 28Q18 21 32 4Q46 21 42 28Z','M17 27V13L23 8H41L47 13V27Z','M25 27V19L32 3L39 19V27Z','M23 28L21 18L32 4L43 18L41 28Z','M24 27Q23 10 32 4Q41 10 40 27Z','M20 28L15 8L26 17L32 4L38 17L49 8L44 28Z']
 P(tips[q],G(base,32-w,w*2,true));L('M30 17L30 24',trim,2)
 R(32-w,h,2*w,32,iron,3,true);R(30-w,h,2*w+4,5,base)
 R(30-w,52,2*w+4,6,A,1);badge(32,39,min(6,w-1))
 for(let j=0;j<t+1;j++)L('M'+(33-w)+' '+(50-2*j)+'h'+(w*2-2),B,1)
 }else if(i===3){
 let len=43+2*z
 P('M7 23H48L55 33L34 37L28 49L15 47L19 34H7Z',G(iron,23,25))
 R(8,19-n,24+z,10+n,base,3);R(4,23,len,12,iron)
 R(46,20-t*2,11,17+t*3,base)
 if([7,12,9].includes(q))for(let k=0;k<1+t;k++)J(18+k*10,30,6)
 else for(let j=0;j<2+n;j++)L('M'+(9+4*j)+' 26l2 5',B,2)
 R(14,40,13,8,dark);badge(37,29)
 if(q===3||q===8||q===14)R(24,12,24,6,base)
 }else if(i===4){
 let h=9+n+z
 R(8,25,26,14,iron);R(7,23,7,18,base)
 if([1,6,7,12,14].includes(q)){
 let count=2+t
 for(let j=0;j<count;j++){
 b.save();b.translate(27,32);b.rotate((j-(count-1)/2)*.43)
 R(0,-5,30,10,iron);R(23,-6,5,12,base);b.restore()}
 }else{
 P('M20 22L53 '+(32-h)+'v'+(h*2)+'L20 42Z',G(iron,32-h,h*2))
 for(let j=0;j<2+d%5;j++)L('M'+(31+j*3)+' 26v12',B,1.8)
 R(50,30-h,7,h*2+4,base)
 }
 R(17,19,11+z,26,base);badge(23,32,4)
 }else if(i===5){
 let h=9+n+z
 P('M6 '+(32-h)+'L31 22H57V33H41L13 '+(32+h)+'H6Z',G([0,6,12].includes(q)?'#b86f42':iron,17,30))
 if([1,4,7,8,10,13].includes(q))P('M14 28H36L14 38Z',B)
 else for(let k=0;k<4;k++)L('M'+(16+k*3)+' 26l-3 10',dark,1)
 R(3,30-h,8,h*2+4,base);R(44,20,14,16,iron)
 R(12,17-t,19+z,7+t,base);badge(39,28,4)
 }else if(i===6){
 R(8,14,48,7,iron);for(let j=0;j<5;j++)R(11+9*j,11,6,5,dark,1)
 if(q===0||q===6||q===12){R(20,19,20+z,30,base,4);for(let j=0;j<4;j++)R(18,28+j*6,24,4,iron)}
 else{
 let h=7+n+z
 R(7,20,47,2*h,iron,5)
 if([2,8,10].includes(q))L('M17 27H53',base,3)
 if([1,3,4,9].includes(q))R(12,30,32,17,base,5)
 if([5,7,11,13,14].includes(q))for(let j=0;j<3;j++)R(32,19+j*8,25,8,base)
 R(49,19,8,h*2+2,dark);badge(20,31,6)}
 }else if(i===7){
 let count=[4,3,6,5,8,6,3,4,12,2,5,7,9,8,6][q],r=18+z
 for(let j=0;j<count;j++){
 b.save();b.translate(32,32);b.rotate(tau*j/count+d*.11)
 P('M-6 -14L-'+(3+n)+' -23L0 -'+(26+z)+'L'+(3+t)+' -24L6 -14Z',G(base,-28,15))
 b.restore()}
 C(32,32,r,G(iron,10,43));C(32,32,r-4,B)
 for(let j=0;j<count;j++){let a=tau*j/count+d*.11;C(32+(r-2)*cos(a),32+(r-2)*sin(a),1.5,trim,.6)}
 for(let j=0;j<3+n;j++){let a=tau*j/(3+n)+d;lineCore(a)}
 function lineCore(a){L('M32 32L'+(32+12*cos(a))+' '+(32+12*sin(a)),base,2)}
 J(32,32,10);badge(32,32)
 }else{

 if(i===8){
 let w=17+z,y=12+n,h=47+t*3
 if([0,3,5,7,13].includes(q))P('M27 18Q23 0 44 4Q56 5 57 22Q53 13 44 15L49 19Q36 14 35 19Z',G(base,3,16))
 if(q===2||q===8)P('M32 5Q9 10 12 38L4 53L32 58L60 53L52 38Q55 10 32 5Z',G(base,6,53))
 P('M'+(32-w)+' 33Q'+(32-w)+' '+y+' 32 '+(y-2)+'Q'+(32+w)+' '+y+' '+(32+w)+' 33L48 49L32 '+(h+5)+'L16 49Z',G(iron,12,40,true))
 P('M14 29L32 32L50 29L46 40L32 48L18 40Z',B)
 M(()=>{
 if(q===1){P('M12 27L6 18L16 21L25 25Z',G(A,15,12));P('M13 37L24 38L18 54L12 45Z',G(iron,37,17))}
 if(q===5)P('M24 23L14 16L6 6L9 22L14 28Z',G(iron,7,22))
 if(q===6)P('M20 22L13 6L23 13L29 19Z',G(base,6,15))
 if(q===11)P('M14 27L10 37L14 54L21 48L22 35Z',G(base,27,24))
 if([3,14].includes(q))P('M17 33Q4 26 5 '+(6+z)+'L12 17L11 11L22 23Z',G(base,10,24))
 if([4,9,12].includes(q))P('M11 30L8 9L19 21L24 11L32 25V31Z',G(A,9,22))
 if(q===10||q===13)R(5,24,28,7,base,3)
 P('M19 32L29 35L27 37L21 36Z',trim,0)
 if(![2,4,8,9].includes(q)){
 P('M16 36L31 40L32 '+(h+6)+'L14 '+(h+2)+'Z',G(iron,35,20))
 for(let k=0;k<3;k++)L('M'+(19+4*k)+' 41l1 '+(h-43),B,1.5)}
 L('M14 26L32 30',base,2)
 })
 if(q!==2&&q!==9)P('M29 24H35L34 '+(42+t*3)+'L32 48L30 42Z',G(base,24,24))
 if(q===0)P('M15 37L25 34L46 35L50 40L38 43L17 42Z',G(iron,34,9))
 if(q===1)L('M13 32Q32 41 51 32',base,3)
 if(q===3)P('M23 39L32 34L41 39L32 53Z',G(A,34,19))
 if(q===6){P('M16 36L32 40L48 36L43 51L32 55L21 51Z',G(base,36,18));M(()=>L('M21 41L28 47L26 50',B,2))}
 if(q===7)R(14,35,36,7,base)
 if(q===8){P('M16 35Q32 41 48 35L52 51Q32 59 12 51Z',G(iron,35,20));for(let j=0;j<6;j++)for(let y of [42,47,51])C(19+j*5,y,1.4,dark,.5)}
 if(q===9)P('M10 26L15 20L32 25L49 20L54 26L32 33Z',G(A,20,13))
 if(q===11)P('M22 40L32 45L42 40L38 54L26 54Z',B)
 if(q===12)P('M15 38L32 35L49 38L32 55Z',G(iron,34,20))
 if(q===13)P('M17 36L32 41L47 36L44 50L32 48L20 50Z',G(dark,36,14))
 if(q===14){R(12,22,40,8,base);R(25,12,14,34,iron);L('M32 14V44',A,2)}
 badge(32,24,4)
 }else if(i===9){
 let width=21+z,waist=11+n
 P('M10 18L21 10Q32 22 43 10L54 18L'+(32+waist)+' 47L43 54L32 59L21 54L'+(32-waist)+' 47Z',G(iron,10,49))
 M(()=>{
 if([2,3,8,12,13].includes(q))P('M16 10L5 17L4 51L15 43L19 26Z',G(base,8,42))
 P('M32 21L14 14L12 29L32 '+(40+n)+'Z',G(iron,14,25))
 for(let j=0;j<2+t;j++)L('M17 '+(33+j*5)+'L32 '+(41+j*4),dark,1.8)
 if(q!==4&&q!==6){
 P('M22 12Q6 '+(6+n)+' '+(27-width)+' '+(25+z)+'L16 '+(31+t)+'L23 21Z',G(base,10,22))
 L('M'+(28-width)+' '+(23+z)+'L16 '+(29+t),trim,2)
 if(q===5||q===7||q===14)P('M9 18L6 4L17 14Z',G(A,4,15))
 }
 L('M19 16L32 25',trim,2)
 })
 R(32-waist,47,waist*2,6,base);badge(32,51,4);badge(32,31,6)
 }else if(i===10){
 M(()=>{
 let x=10+z
 P('M10 10H32V28L27 34L26 57H'+x+'L9 29Z',G(iron,10,22,true))
 P('M10 13L29 18L27 '+(29+t)+'L'+x+' '+(34+n)+'L7 24Z',G(base,13,22))
 for(let k=0;k<1+n;k++)L('M11 '+(17+3*k)+'l15 4',dark,1)
 if(q===12||q===1||q===3)P('M13 14L5 40L21 35L26 17Z',G(base,14,26))
 R(x-1,52,28-x,6,base)
 P('M'+x+' 36L20 31L28 36L25 45L20 '+(49+z)+'L12 45Z',G(iron,31,17))
 J(20,39,3)
 })
 R(9,7,46,9,iron);badge(32,11)
 }else{
 for(let k of [0,1]){
 b.save();b.translate(k?1:17,k?7:-3)
 let h=9+n*3
 P('M8 '+h+'H29L27 32L36 39Q45 38 45 49H10L8 34Z',G(iron,8,22,true))
 P('M9 34L26 30L37 39L27 47L12 45Z',G(base,30,17))
 R(8,46,39,5+t,dark)
 P('M26 46L33 38Q45 36 46 46Z',G(iron,38,9))
 R(6,h-3,25,8+z,base)
 for(let j=0;j<2+t;j++)L('M13 '+(h+7+j*3)+'l11 -2',B,1.6)
 if([2,6,8,13].includes(q))P('M14 35L3 29L10 28L4 21L18 28Z',G(A,21,13))
 badge(18,34,4);b.restore()
 }}
 }
 // Integrated trim on housings and pauldrons.
 if([0,3,4,5,6].includes(i)){
 const x=[9,0,0,29,15,42,29][i],y=[21,0,0,20,20,21,13][i]
 if(f===1)P('M'+x+' '+y+'l5 -6l-1 4l8 -5l-4 9Z',G(base,y-7,10))
 if(f===2)P('M'+x+' '+y+'l4 -9l3 9l3 -4l-1 7Z',G(trim,y-8,12))
 if(f===3)P('M'+x+' '+y+'q4 -8 15 -5q-5 8 -15 5Z',G(base,y-7,9))
 if(f===4)P('M'+x+' '+y+'l1 -6l4 4l3 -6l4 11Z',G(base,y-7,10))
 if(f===5)L('M'+x+' '+y+'l6 -5l-1 5l6 -4',trim,2)
 if(f===6)R(x,y-4,9,6,A)
 if(f===7)J(x+4,y,4,base)
 if(f===8)P('M'+x+' '+y+'l3 -7l4 8l3 -5l2 8Z',G(base,y-8,12))
 if(f===9)R(x,y-3,12,5,dark)
 }
 const art=raster();icons.set(p.id,art);return art
}



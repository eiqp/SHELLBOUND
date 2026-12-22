// Jointed 64px portraits. Each pose is cached for the arena and atlas.
const portraitCache=new Map()
function portrait(f,frame,attack=false){
 let key=f+':'+frame+':'+attack
 if(portraitCache.has(key))return portraitCache.get(key)
 let color=atlas[f].col,time=frame*PI/6,s=sin(time),u=cos(time),rush=attack?1:0
 let {b,path:P,line:L,circle:C,gem:J,mirror:M,metal:G,edge:E,light:W,brass:A,black:B,mix,raster}=workshop(color,white)
 let D=mix(color,E,.64),H=mix(color,W,.48),S=mix(color,E,.31),M1=G(color,14,39),steel=G('#9ba7c1',12,40),fire=attack?'#ff472d':color
 function eyes(y=29,dx=5){M(()=>{P('M'+(28-dx)+' '+(y-3)+'l7 2l-1 4l-5 -1Z',E,.8);C(31-dx,y,1.45,attack?red:W,0)})}
 function wings(kind=0){
 M(()=>{b.save();b.translate(24,32);b.rotate(.23*s-.23*rush);b.translate(-24,-32)
 if(kind===0){P('M26 35Q9 36 4 9L14 19L12 10L28 28Z',M1);P('M24 35L4 26L13 38L7 36L17 45L26 39Z',G(H,22,24));L('M21 31L10 21M20 35L11 32',D,1.5)}
 if(kind===1){P('M26 29Q20 11 3 10L6 22L2 29Q15 27 19 42L26 37Z',M1);L('M7 14L20 27L13 23M24 31L9 19',D,2);P('M26 36Q6 31 6 47Q11 60 25 44Z',G(color,32,20));J(13,44,4)}
 if(kind===2){P('M27 35L18 12L3 5L9 23L2 41L12 34L17 42L22 38Z',M1);L('M6 9L15 24L4 39M15 24L17 40M15 24L24 34',H,1.5)}
 b.restore()})
 }
 function horns(kind=0){
 M(()=>{if(kind===0)P('M25 27Q8 25 10 5Q14 19 26 17Z',G(A,5,22))
 if(kind===1){L('M25 24L14 16L11 6M16 18L18 7M14 16L5 13L4 8',E,5);L('M25 24L14 16L11 6M16 18L18 7M14 16L5 13L4 8',H,2.4)}
 if(kind===2)P('M26 22L11 7L14 30Z',M1)
 })
 }
 function body(w=16){P('M32 15Q'+(32-w-5)+' 19 '+(32-w)+' 35Q'+(32-w)+' 48 32 52Q'+(32+w)+' 48 '+(32+w)+' 35Q'+(32+w+5)+' 19 32 15Z',M1);J(32,43,4)}
 function hood(){P('M32 9Q16 11 14 36L23 43L42 43L50 36Q48 11 32 9Z',M1);P('M32 18Q19 26 21 36L32 41L43 36Q45 26 32 18Z',B);eyes(31)}
 function robe(){P('M24 23L40 23L55 54L44 50L37 60L30 51L19 58L10 51Z',G(S,19,38));M(()=>L('M28 28L19 52L29 44',color,2))}
 function crown(){P('M18 22L14 8L25 14L32 3L39 14L50 8L46 22Z',G(A,3,20));J(32,15,4,color)}
 function maw(y=36){P('M19 '+y+'q13 5 26 0q-13 '+(17+rush*4)+' -26 0Z',B);for(let x of [23,28,33,38])P('M'+x+' '+(y+2)+'l4 0l-2 4Z',W,.3)}
 function feet(){M(k=>{let y=k?s:-s;P('M18 38L27 41L24 '+(54+y*2)+'L9 55L14 50Z',M1);L('M15 53L18 48M19 54L21 50',W)})}
 function arms(w=9){M(k=>{let y=39+(k?1:-1)*s*4-rush*9;L('M23 26L12 '+y,E,10);L('M23 26L12 '+y,S,7);C(12,y,w,G(color,y-w,w*2));L('M10 '+(y-3)+'l-2 6m6 -5l-2 6',D,1.5)})}
 function tentacles(){for(let i=0;i<5;i++){let x=16+i*8,v=sin(time+i)*6
 let d='M'+x+' 31q'+(v*2)+' 10 0 18t'+(v+3)+' 8';L(d,E,6);L(d,color,3.5)}}
 function rays(n=8,length=28){for(let k=0;k<n;k++){b.save();b.translate(32,32);b.rotate(k*tau/n+time);P('M-5 -11L0 -'+length+'L5 -11Z',M1);b.restore()}}
 function head(){C(32,28,14,G(color,14,29));eyes()}
 function skull(){P('M22 34C2 6 62 6 42 34L41 44L23 44Z',G('#eedfba',12,34));M(()=>{C(26,28,4,B);C(27,28,1.5,fire,0)});L('M32 32v3M28 40v4M32 40v4M36 40v4',B,2)}
 function halo(r=24){C(32,31,r,B);C(32,31,r-2,G(A,7,46));C(32,31,r-5,E)}
 function staff(top){L('M9 56L12 14',E,5);L('M9 56L12 14',A,2);J(12,14,6,top)}
 function beast(style=0){feet();body();horns(style);head();P('M24 32L32 28L40 32L36 42H28Z',H);P('M27 34H37L32 39Z',E);M(()=>P('M20 32L23 43L25 33Z',W,.5))}
 function flame(){P('M21 40Q4 29 19 11L23 22L34 3L38 18L47 10Q59 34 39 41Z',G(color,5,36));P('M23 36L27 22L31 27L36 16L43 36Z',W)}
 function flower(n){for(let j=0;j<n;j++){b.save();b.translate(32,32);b.rotate(j*tau/n+.16*s);P('M0 0Q-15 -14 0 -28Q16 -14 0 0Z',G(color,-26,25));L('M0 -20V-4',H);b.restore()}J(32,32,11)}
 function insect(){M(()=>{for(let j=0;j<3;j++)L('M22 '+(26+j*7)+'l-12 '+(j*5-7)+'l-5 12',H,3);L('M29 19L22 8L15 6',A,2)});body(12);head()}
 function ringEye(){C(32,32,17,G(color,15,34));P('M15 32Q32 12 49 32Q32 52 15 32Z',W);J(32,32,8);C(32+u*2,32,4,E)}
 b.save();b.translate(32,32);b.scale(.94+.025*u,.94+.035*s);b.translate(-32,-32)
 switch(f){
 case 0:robe();hood();skull();P('M5 21Q9 0 29 6L45 15Q25 7 5 21Z',steel);L('M6 58L14 11',A,3);break
 case 1:feet();arms(10);body();P('M16 21L32 8L48 21L44 37L32 42L20 37Z',steel);L('M19 23L32 30L45 23',B,5);J(32,27,3);break
 case 2:tentacles();insect();M(()=>{J(16,19,5);J(22,13,3)});maw();break
 case 3:rays(6);P('M32 4L48 26L32 59L16 26Z',M1);P('M32 5V56L24 26Z',H);J(32,27,7);break
 case 4:feet();arms();flame();P('M16 30H48L44 52H20Z',steel);for(let j=0;j<4;j++)L('M'+(23+j*6)+' 35v11',color,3);eyes(27);break
 case 5:rays(12);halo(22);M(()=>{J(13,39,6);J(19,17,5)});ringEye();break
 case 6:wings();robe();hood();C(32,9,7,A);C(32,9,4,B);J(32,44,4);break
 case 7:tentacles();hood();crown();break
 case 8:beast(1);J(32,19,4);break
 case 9:tentacles();head();P('M6 16L22 18Q32 -5 42 18L58 16L47 26H17Z',G(B,6,22));J(32,16,5,A);L('M22 24L42 34',E,3);break
 case 10:robe();hood();staff(A);P('M15 25Q16 2 42 12L49 22L30 18Z',G(A,10,17));J(32,17,4);break
 case 11:robe();hood();P('M6 23L21 18L34 4L49 8L40 11L45 19L58 24Z',M1);staff(color);break
 case 12:wings();feet();head();P('M26 30L39 29L32 46Z',A);horns(2);break
 case 13:robe();horns(1);hood();M(()=>P('M23 40L4 33L14 53Z',M1));J(32,15,4);break
 case 14:C(32,52,7,A);P('M6 46Q16 42 16 24C16 4 48 4 48 24Q48 42 58 46Z',M1);eyes(25);maw(32);L('M9 46H55',A,3);break
 case 15:tentacles();head();P('M7 32L32 38L57 32V50L32 55L7 50Z',G('#e7cf9e',31,24));L('M32 39V54',D,2);break
 case 16:feet();body(12);horns();head();L('M9 54L55 9M10 44L19 53',A,5);J(51,13,8,A);break
 case 17:arms();body(20);head();crown();M(()=>J(13,44,7,A));break
 case 18:wings(1);body(8);C(32,24,8,M1);eyes(24,4);M(()=>L('M29 18L21 5',H,2));break
 case 19:feet();horns();skull();P('M14 33L23 49L40 49L50 33L48 50L32 59L16 50Z',G('#ecd2ab',30,30));maw(37);break
 case 20:halo();M(()=>P('M31 12L17 21L21 39L31 50Z',G(H,10,43)));eyes(26);L('M32 14L28 25L35 33L32 45',B,2);break
 case 21:tentacles();hood();P('M12 45Q-4 10 23 5L20 20L14 27Z',M1);L('M6 58L17 15',W,2);break
 case 22:feet();arms(11);body(17);horns();head();maw();L('M17 15L24 18L21 25M42 36L35 41L42 48',A,2);break
 case 23:wings(1);insect();crown();L('M23 41H41M26 47H38',B,3);break
 case 24:robe();flame();P('M16 22H48L44 48H20Z',G(A,22,27));P('M22 27H42V42H22Z',B);eyes(34);L('M13 49H51',A,4);break
 case 25:robe();P('M14 9Q32 17 50 9L46 36L32 48L18 36Z',G('#efdbc2',10,40));eyes(26);L('M23 34Q32 45 41 34',B,2);J(32,16,3);break
 case 26:flower(9);hood();M(()=>P('M24 43L4 53L14 33Z',G('#678749',32,24)));break
 case 27:feet();arms();head();P('M12 24Q32 -6 52 24Z',steel);J(32,17,6);L('M7 52L18 11M6 6L28 14',A,4);break
 case 28:robe();arms(6);head();P('M11 10H53L46 23H18Z',M1);L('M15 22H49',A,3);badgeTrain();break
 case 29:P('M48 47L4 25L18 26L6 5L29 18L26 4L55 34Z',M1);b.translate(8,6);ringEye();break
 case 30:robe();hood();P('M18 22L19 12L32 2L45 12L46 22Z',G(H,3,18));staff(color);L('M32 7V19M27 13H37',A,2);break
 case 31:for(let j=0;j<7;j++){b.save();b.translate(32,46);b.rotate((j-3)*.31);P('M0 0Q-16 -46 0 -39Q16 -46 0 0Z',G(color,-38,39));b.restore()}J(32,36,13,W);eyes(35);P('M6 42Q32 71 58 42Z',M1);break
 case 32:feet();body();arms(10);P('M32 6L47 29L32 41L17 29Z',G('#514775',7,30));eyes();break
 case 33:arms(11);feet();body(19);horns(2);head();maw(31);M(()=>J(12,38,5,A));break
 case 34:C(32,26,22,H);C(38,22,19,B);beast(2);break
 case 35:robe();hood();P('M7 29Q7 1 45 6Q19 11 7 29Z',steel);L('M6 58L14 14',A,3);break
 case 36:P('M4 40L18 20L17 5L36 17L49 29L60 13L56 35L61 46L44 38L29 50L27 42Z',M1);C(20,28,4,E);C(19,27,2,W);L('M6 39L23 34L13 41',W,2);break
 case 37:flame();head();maw(30);M(()=>{P('M30 19Q16 -4 6 25L20 19Z',M1);J(7,24,4,A)});break
 case 38:flower(7);maw(29);eyes(24);break
 case 39:feet();arms(5);body(9);head();for(let x of [11,32,53])L('M'+x+' 4v'+(x===32?11:34),W,.8);L('M7 4H57',A,3);break
 case 40:head();arms(8);P('M13 34H51L46 54H18Z',M1);L('M14 34L26 52L36 34L45 51M15 34H50',A,3);break
 case 41:skull();M(()=>{P('M28 55Q1 37 10 8L17 16L18 37L32 50Z',steel);L('M17 13L28 51M21 22L26 46',A,1)});break
 case 42:L('M9 53C49 62 65 27 30 31S20 9 44 15',E,14);L('M9 53C49 62 65 27 30 31S20 9 44 15',color,10);L('M10 51Q33 58 44 43M21 24Q22 13 37 14',H,2);J(45,16,9);C(48,15,3,E);break
 case 43:robe();hood();staff(A);J(44,42,12,A);J(44,42,5,color);break
 case 44:halo(26);robe();hood();horns();L('M13 51L45 17M19 33L30 46',W,3);break
 case 45:rays(5,31);flower(5);ringEye();break
 case 46:feet();arms();P('M4 12H60L47 27L39 30V40L51 48H13L25 40V30L14 26Z',steel);eyes(21);J(32,38,6);break
 case 47:halo(24);b.translate(32,32);b.rotate(time);b.translate(-32,-32);M(()=>P('M31 29L2 19L19 18L31 9Z',M1));ringEye();break
 case 48:halo();for(let j=0;j<12;j++)C(32+17*cos(j*PI/6),31+17*sin(j*PI/6),1.6,H,0);L('M32 31L'+(32+15*sin(time))+' '+(31-15*cos(time)),W,2);L('M32 31L20 27',A,3);J(32,31,4);break
 case 49:wings(2);tentacles();hood();crown();J(32,30,6);break
 }
 function badgeTrain(){J(32,15,4,A)}
 b.restore();let art=raster();portraitCache.set(key,art);return art
}
function guardian(e,f){
 const time=clock*(2.3+(f%7)*.13)+f,w=sin(time),u=cos(time),wind=e.cd==null?.5+.5*w:clamp(1-e.cd/.6,0,1)
 const size=54+wind*4,art=portrait(f,floor(time*6/PI)%12,wind>.68)
 c.save();let shift=pose(f,time,wind);c.translate(e.x+shift.x*.62,e.y+shift.y*.62+1.2*w);glow(0,0,44,atlas[f].col+'55')
 c.rotate((f%3-1)*.07*u);c.drawImage(art,-size/2,-size/2,size,size)
 if(e.flash>0){c.globalAlpha=.42;c.globalCompositeOperation='lighter';c.drawImage(art,-size/2,-size/2,size,size)}
 c.restore()
}


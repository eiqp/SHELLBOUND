// Native pixel drawing primitives. Each ascendant is animated in its own local
// coordinates. No resampling, canvas strokes or antialiasing inside a frame.
function ascendantFrame(j,frame){
 return cached('ascendant/'+j+'/'+frame,()=>{
 const art=document.createElement('canvas');art.width=art.height=32
 const b=art.getContext('2d'),pix=Array(1024).fill(null)
 const pal={
 k:'110e23',d:'27223f',v:'46315f',m:'843958',r:'d14b63',p:'ff8999',P:'ffd6cc',
 B:'663327',b:'aa5530',o:'f38629',g:'ffcb46',h:'fff19b',W:'fffef5',
 F:'a42630',f:'ff512d',s:'273c61',S:'4866a3',i:'8eb9ec',I:'d9f6ff',
 t:'144557',u:'16828c',c:'38ddd9',C:'a4ffef',l:'19483e',n:'29975c',e:'8ad64a',E:'e0ff80',
 q:'49289a',Q:'8046d5',z:'bd86ff',Z:'eed0ff',a:'965328',w:'f1c191'
 }
 let flip=false
 function dot(x,y,k){
 x=Math.round(x);y=Math.round(y)
 if(x>=0&&x<32&&y>=0&&y<32)pix[y*32+(flip?31-x:x)]=k
 }
 function both(fn){fn();flip=true;fn();flip=false}
 function R(k,x,y,w,h){for(let i=0;i<w;i++)for(let n=0;n<h;n++)dot(x+i,y+n,k)}
 function L(k,...p){
 for(let i=2;i<p.length;i+=2){
 const x=p[i-2],y=p[i-1],dx=p[i]-x,dy=p[i+1]-y,N=max(1,Math.ceil(max(Math.abs(dx),Math.abs(dy))))
 for(let n=0;n<=N;n++)dot(x+dx*n/N,y+dy*n/N,k)
 }
 }
 function P(k,...p){
 for(let y=max(0,Math.ceil(min(...p.filter((_,i)=>i%2))));y<=min(31,max(...p.filter((_,i)=>i%2)));y++){
 const xs=[]
 for(let i=0;i<p.length;i+=2){
 const n=(i+2)%p.length
 if((p[i+1]>y)!==(p[n+1]>y))xs.push(p[i]+(y-p[i+1])*(p[n]-p[i])/(p[n+1]-p[i+1]))
 }
 xs.sort((x,y)=>x-y)
 for(let i=0;i+1<xs.length;i+=2)for(let x=Math.ceil(xs[i]);x<=xs[i+1];x++)dot(x,y,k)
 }
 L(k,...p,p[0],p[1])
 }
 function E(k,x,y,rx,ry=rx){
 for(let v=-ry;v<=ry;v++)for(let u=-rx;u<=rx;u++)if(u*u/(rx*rx)+v*v/(ry*ry)<=1.04)
 dot(x+u,y+v,k.length===1?k:v>ry*.48?k[0]:k.length===3&&v<-.38*ry&&u<rx*.38?k[2]:k[1])
 }
 function eye(x,y,col='C'){
 if(frame===13){R('k',x-1,y,4,1);return}
 R('k',x-1,y-1,3,4);R(col,x,y+1,2,1);dot(x-1,y-1,'W')
 }
 function star(x,y,k='g'){L(k,x-1,y,x+1,y);L(k,x,y-1,x,y+1);dot(x,y,'W')}
 function gem(x,y,k='c'){P('k',x,y-3,x+3,y,x,y+3,x-3,y);P(k,x,y-2,x+2,y,x,y+2,x-2,y);dot(x,y-1,'W')}
 const a=frame*PI/8,w=sin(a),u=cos(a),v=Math.round(2*w),t=Math.round(3*u),h=Math.round(w)
 switch(j){
 case 6:{ // Snowdrift: leaping snow hare with swept ears and a trailing scarf.
 E('SiW',26,19+v,4)
 P('i',10,12,13,6,24,2+h,21,6,15,12)
 P('W',7,13,7,3,9,1,12,5,11,13)
 L('c',9,4,10,9);L('I',14,8,21,4+h)
 E('SiI',18,19,9,6);E('iIW',21,21,5,5)
 E('iW',23+t,26,4,2);E('iW',10-t,24,4,2)
 P('u',11,17,21,12,29,11+v,25,15+v,30,16+v,19,17,13,20)
 L('c',14,17,22,13,28,12+v)
 E('iIW',9,14,7,6);E('W',5,16,4,2);eye(7,13,'S')
 R('p',2,15,2,1);L('S',12,13,14,12);R('c',6,19,10,2);gem(12,20)
 star(28,5+v,'C');break}
 case 7:{ // Thunderclaw: crouched lynx, capacitors at the shoulders.
 P('b',6,18,3,6,10,10,15,9,22,10,28,6,25,19,20,23,11,23)
 both(()=>{
 P('d',6,12,2,2+h,8,6,11,11);P('g',6,10,5,6,9,10)
 P('o',16,9,10,8,5,13,1,14,6,16,3,19,9,18,7,22,16,20)
 L('B',5,13,10,14,6,16);L('B',7,18,10,17)
 P('k',8,12,14,14,13,16,10,15);L('C',10,14,12,15)
 E('bog',10,24-h,5,3);for(let x=7;x<14;x+=3)R('h',x,25-h,1,3)
 L('c',2,21+v,5,20+v,3,24+v,5,24+v)
 })
 P('h',17,6,12,11,16,11,14,14,20,9,16,9)
 E('wW',15,18,4,2);R('k',14,17,4,2);gem(16,23);break}
 case 8:{ // Honeyguard: crowned queen carrying a honey lance.
 both(()=>{
 E('uCI',6,12+v,5,4);E('ucC',6,18-v,4,3)
 L('S',2,10+v,10,15,4,18-v);L('b',12,9,9,5,6,5);E('ogh',6,5,1)
 })
 E('Bgo',16,20,6,8);R('d',10,18,13,3);R('d',11,24,11,2);P('g',14,27,18,27,16,30)
 E('bog',15,13,8,6);E('h',15,14,6,4);eye(12,13);eye(19,13)
 P('g',10,8,9,3,13,6,15,1,18,6,22,3,21,8);R('b',10,8,12,1);gem(15,7,'p')
 L('B',4,26,26,16+h);L('g',4,25,26,15+h)
 P('o',22,14+h,30,13+h,25,18+h);L('W',23,15+h,29,13+h)
 E('d',9,22,2);E('d',21,18,2);break}
 case 9:{ // Riptide: swimming axolotl, frilled gills and a curling wave.
 E('uC',15,24,8,4);E('pP',15,22,5,4)
 L('P',18,25,25,26,29,22+v,26,19+v);L('c',16,28,25,28,30,23+v,29,19+v)
 both(()=>{
 for(let i=0;i<3;i++){
 const Y=5+i*6+v
 P('r',8,12+i,2,Y,1,Y+2,4,Y+4,9,16+i)
 L('p',8,13+i,3,Y+2);R('P',1,Y,2,2)
 }
 E('rpP',9,22+h,3,2)
 })
 E('mpP',15,14,10,7);E('P',15,15,8,4)
 eye(9,13);eye(22,13);L('m',13,16,14,17,17,17,18,16)
 R('r',7,16,3,1);R('r',21,16,3,1)
 P('u',11,9,16,3,20,9);gem(16,7)
 for(let i=0;i<3;i++)E('cW',4+i*6,28-(frame+i*3)%6,1)
 break}
 case 10:{ // Bastion: fortress carried on a walking tortoise.
 E('lnE',18,18,11,7);E('lne',9,24+h,3,4);E('lne',24,24-h,3,4)
 for(let x of [10,17,24]){
 let y=x===17?3:7
 R('s',x-3,y+2,7,12);R('S',x-2,y+2,4,10)
 for(let k=-3;k<=3;k+=3)R('i',x+k,y,2,3)
 R('k',x-1,y+5,2,4);R('g',x-1,y+6,1,2)
 }
 P('l',7,18,14,13,23,13,29,18,28,21,8,21)
 for(let x=13;x<28;x+=5)P('n',x,14,x+3,17,x+1,20,x-2,18)
 R('g',9,20,20,2);E('lnE',6,19,5,4);eye(5,18,'g');R('E',2,21,6,1)
 L('b',24,7,24,1);P('r',25,1,30,2+h,25,4)
 break}
 case 11:{ // Kilnheart: fire newt on a coil of magma.
 E('Bfo',17,23,12,6);E('d',16,22,9,3)
 P('F',21,25,28,19,25,13,29,8+v,30,20,26,26)
 L('g',22,25,28,20,28,14,29,12+v)
 E('dv',14,19,6,7);E('Fog',14,19,3,6)
 for(let i=0;i<3;i++)R('B',11,16+i*3,7,1)
 for(let i=0;i<4;i++){
 let x=5+i*4,Y=2+(frame+i*3)%5
 P('f',x,11,x+2,Y,x+4,10);L('g',x+1,10,x+2,Y+2)
 }
 E('Bfo',11,12,9,5);R('d',3,12,16,2);eye(6,12,'g');eye(16,12,'g')
 R('g',8,15,6,1);E('d',6,22-h,3,2);E('d',21,21+h,3,2)
 break}
 case 12:{ // Blackwater: ink squid in a tall pointed mantle.
 for(let i=0;i<8;i++){
 const X=5+i*3
 for(let y=0;y<10;y++){
 const x=X+Math.round(sin(a+y*.6+i)*y*.42)
 R(i%2?'q':'v',x,17+y,2,2);dot(x,17+y,y===9?'W':i%2?'z':'Q')
 }
 }
 P('q',4,15,10,8,15,1,21,7,27,15,21,20,10,20)
 P('Q',8,15,15,2,23,15,18,19,12,19)
 L('z',11,11,15,4,19,10);gem(15,9,'p')
 E('d',15,16,9,4);eye(11,15);eye(20,15)
 R('z',12,20,7,1);star(27,6+h,'p');break}
 case 13:{ // Monsoon: kite, four streaming ribbon tails.
 for(let i=0;i<4;i++)for(let n=0;n<11;n++){
 R(i%2?'c':'h',11+i*3+Math.round(sin(a+n*.6+i)*n*.35),19+n,2,1)
 }
 both(()=>{
 P('t',15,12,2,3+v,1,10+v,7,18,13,20)
 P('C',14,13,2,4+v,4,10+v,10,17)
 L('u',2,8+v,8,11,12,16);L('g',4,14+v,12,19)
 })
 P('u',15,6,21,14,15,24,10,14);E('tCW',15,11,6,5)
 L('k',10,11,13,12,17,12,20,11);P('g',13,13,17,13,15,16)
 gem(15,19,'g');L('C',13,7,18,3,24,3+h);break}
 case 14:{ // Mandrake: root elder with a spreading canopy.
 for(let i=0;i<5;i++){
 const x=10+i*3;L('b',x,20,x,25,x+v,28);L('w',x+1,22,x+1,25,x+v+1,27)
 }
 P('b',8,12,24,12,20,22,16,26,11,22)
 E('aw',16,16,8,6);eye(11,16,'l');eye(20,16,'l');E('B',16,19,2,1)
 both(()=>{L('b',10,19,5,21,2,17+h);L('w',10,18,6,20,3,17+h);E('ne',3,16+h,2)})
 for(let i=0;i<5;i++){
 const x=5+i*5,y=5+Math.abs(i-2)*2+h
 E('lne',x,y,5,4);E('rp',x-2,y,1)
 }
 star(16,8+h);break}
 case 15:{ // Nightfall: four eyespot moth wings, curled antennae.
 both(()=>{
 P('q',14,14,8,6+v,1,4+v,2,15,9,20)
 P('z',12,15,6,8+v,2,7+v,4,15)
 E('Qz',7,21-h,5,5);E('d',7,21-h,3);E('cW',7,21-h,1)
 L('p',6,24-h,5,29-h,8,27-h)
 E('v',6,12+v,3);E('gW',6,12+v,1)
 L('z',14,10,11,4,8,3,8,5)
 })
 E('qQz',15,18,3,8);E('ZW',15,12,4,4);eye(13,12,'p');eye(18,12,'p')
 gem(15,20,'c');break}

 case 16:{ // Cathedral: swinging cathedral bell.
 L('g',15,2,15,7);E('bog',15,5,3);E('d',15,5,1)
 both(()=>{L('g',8,7,4,11,4,18);E('ogh',4,19+v,2,3);R('b',2,20+v,5,1)})
 E('bog',15+t,25,3);E('bog',15,14,8,8)
 P('o',8,14,6,20,3,23,27,23,24,20,22,14);R('g',5,20,21,2)
 R('h',6,22,19,1);L('h',9,17,10,11,13,9);eye(12,15);eye(19,15)
 gem(16,10,'p');star(25,5-v);break}
 case 17:{ // Caldera: lava crab with smoking volcanic chimney.
 for(let i=0;i<3;i++)E('vs',15+sin(a+i)*3,8-i*3,3-i)
 P('d',6,17,12,6,20,6,25,17);L('f',9,14,13,7,15,11,18,7,22,14);R('g',12,6,8,2)
 E('BFf',15,19,9,6)
 both(()=>{
 for(let n=0;n<3;n++)L('o',10,19+n*2,5,22+n*2,3,24+n*2)
 L('b',9,19,4,16+v);E('Ffo',4,13+v,3,4)
 P('f',1,13+v,2,6+v,5,13+v);L('g',6,12+v,7,8+v)
 eye(11,16,'h')
 })
 L('k',10,20,14,22,20,20);break}
 case 18:{ // Cloudburst: frog riding a rain cloud.
 for(let x=6;x<29;x+=5)L('c',x,24+(frame+x)%5,x-1,26+(frame+x)%5)
 for(let i=0;i<5;i++)E('SiI',5+5*i,20+Math.abs(i-2),4,3)
 E('unE',15,15,9,7);E('E',15,17,6,4)
 both(()=>{E('lnE',9,8+h,5);E('W',9,8+h,3);eye(9,8+h,'g');E('n',7,17,4,3);R('e',7,19,6,2)})
 L('l',9,13,13,15,18,15,22,13);R('p',12,15,7,2)
 P('c',15,2,17,6,13,6);break}
 case 19:{ // Avalanche: shaggy charging boar, side view.
 E('sSi',19,15,11,9)
 for(let x of [13,24]){R('s',x,19,4,8);R('k',x,25+(x===13?h:-h),5,3)}
 P('I',6,12,11,4,13,7,20,2,19,7,27,4,24,10,29,11,14,16)
 E('sSi',10,16,8,7);P('s',12,11,17,7,16,15)
 L('k',5,12,10,15);R('h',7,15,2,1)
 E('mp',5,19,4,3);R('v',3,18,1,2);R('v',6,18,1,2)
 P('W',15,19,8,23,2,22,1,16,4,20,10,20)
 L('c',18,11,20,15,19,20);L('S',14,23,18,23,19,26);R('i',23,24,5,1);star(25,9+v,'C');break}
 case 20:{ // Runebinder: floating carved stone slabs.
 for(let x of [2,23]){
 const y=12+(x===2?v:-v)
 R('s',x,y,7,10);R('S',x,y,6,7);R('i',x,y,6,2)
 L('c',x+3,y+2,x+1,y+5,x+4,y+5,x+3,y+8)
 }
 R('s',10,4,12,10);R('S',10,4,11,8);R('i',11,3,9,2)
 R('d',11,8,10,3);R('C',12,9,8,1)
 P('s',10,16,21,16,20,23,15,29,11,23);gem(15,20+h)
 L('i',11,17,11,22,15,26);star(16,2);break}
 case 21:{ // Vesper: curled fox with three brush tails.
 for(let n=0;n<3;n++){
 const y=5+n*6+Math.round(2*sin(a+n*1.4))
 P('b',13,26,20,y+3,29,y-1,26,y+7,19,26)
 P('w',15,25,22,y+3,29,y-1,24,y+6)
 P('W',23,y+3,29,y-1,27,y+4)
 }
 E('boh',14,22,8,5);E('W',10,24,5,2)
 P('b',3,15,2,4,10,11,17,3,16,16)
 P('p',4,11,4,7,8,12);P('p',12,11,16,6,15,13)
 E('bow',9,15,8,5);E('W',8,18,6,2)
 eye(5,14,'Q');eye(13,14,'Q');R('k',8,17,2,1);gem(10,21,'z');break}
 case 22:{ // Stormsail: manta, split lightning tail.
 L('S',15,16,17+t,23,12+t,26,15+t,30)
 both(()=>{
 P('s',15,6,10,10,1,8+v,4,17+v,12,22,15,19)
 P('i',14,7,9,12,2,9+v,6,16+v,14,20)
 L('h',3,11+v,8,15,7,12,13,17)
 P('S',10,10,11,4,13,9)
 })
 E('suc',15,14,4,7);eye(12,12);eye(19,12)
 gem(15,17,'g');break}
 case 23:{ // Kingsbane: hooded cobra and forked tongue.
 E('lnE',16,25,11,4);E('l',16,24,6,1)
 E('ln',15,12,11,9);E('g',15,12,9,8);E('l',15,12,8,7)
 R('b',12,12,7,13);R('g',13,13,5,12)
 for(let y of [17,20,23])R('b',13,y,5,1)
 E('lnE',15,11+h,6,5)
 both(()=>{L('g',6,9,9,12,6,14);eye(12,11+h,'g')})
 R('k',13,14+h,5,1);L('r',15,15+h,15,17+v,13,19+v);L('r',15,17+v,17,19+v)
 gem(15,6+h,'p');break}
 case 24:{ // Sunflare: side-on firefly and a glowing abdomen.
 E('ogh',21,21,7+h);E('W',22,21,3+h)
 L('b',13,18,16,24,19,26)
 P('u',12,15,16,4+v,24,2+v,19,12)
 P('C',13,15,22,7-v,29,7-v,25,13,18,16)
 L('W',15,14,26,9-v);E('v',10,16,6,5)
 L('o',7,13,4,8,2,8);L('o',11,12,10,7,13,5)
 E('gW',2,8,1);eye(7,15,'h');R('g',9,19,3,1)
 star(27,17+v);star(16,28-h);break}
 case 25:{ // Needlestorm: hedgehog with a radial quill fan.
 for(let i=0;i<12;i++){
 const A=3.2+i*.275,r=13+sin(a+i)
 P(i%2?'b':'m',15+8*cos(A-.34),18+8*sin(A-.34),15+r*cos(A),18+r*sin(A),15+8*cos(A+.34),18+8*sin(A+.34))
 L('h',15+r*cos(A),18+r*sin(A),15+10*cos(A),18+10*sin(A))
 }
 E('Bb',16,18,11,7);E('bwP',15,19,8,5)
 eye(11,18,'g');eye(19,18,'g');E('k',15,21,2,1)
 E('b',10,25,3,1);E('b',21,25,3,1);break}
 case 26:{ // Smokestack: chimney cat in a stovepipe hat.
 for(let i=0;i<4;i++)E('vS',11+sin(a+i)*4,7-i*2,4-i,2)
 L('d',19,24,27,24,29,15,27,13+v,25,14+v);L('z',27,23,28,15,26,14+v)
 E('dv',14,22,7,6);R('z',10,26,3,2);R('z',16,26,3,2)
 P('v',5,17,5,8,10,13,17,12,23,8,22,18,16,21,10,20)
 L('z',9,23,10,25,16,25);R('s',9,5,10,8);R('Q',10,5,2,6);R('g',9,10,10,2);R('d',6,12,16,2)
 eye(10,16,'g');eye(18,16,'g');R('p',13,18,2,1);gem(14,22,'g');break}
 case 27:{ // Breakwater: scallop shell hermit with a pearly spiral.
 E('bop',18,14,11,11)
 for(let i=0;i<56;i++){
 const A=i*.27;E('B',18+i*.18*cos(A),14+i*.18*sin(A),1);dot(18+i*.18*cos(A),13+i*.18*sin(A),'h')
 }
 E('W',18,14,2)
 for(let x=10;x<25;x+=4)L('r',x,22,x+2,27+h)
 E('mrp',10,22,7,4)
 for(let x of [6,13]){R('r',x,15,2,6);E('P',x,15,2);eye(x,15)}
 E('r',24,23+v,5,3);P('p',20,23+v,19,17+v,26,22+v)
 break}
 case 28:{ // Polaris: spinning five-pointed star with a glass core.
 for(let i=0;i<5;i++){
 const A=i*tau/5+a-PI/2
 const X=15.5+14*cos(A),Y=15.5+14*sin(A)
 P('Q',15,15,16+7*cos(A-.64),16+7*sin(A-.64),X,Y,16+7*cos(A+.64),16+7*sin(A+.64))
 L('Z',15,15,X,Y);E('g',X,Y,1)
 }
 E('qzZ',16,16,6);eye(13,16,'c');eye(19,16,'c');star(16,20);break}
 case 29:{ // Diamondback: climbing lizard with a crystal ridge.
 L('n',8,16,4,22,6,27,13,28,16,25+v);L('C',5,22,7,26,13,27,15,25+v)
 for(let i=0;i<4;i++)P('c',5+i*4,16-i,5+i*4,9-i,10+i*4,15-i)
 E('lnE',14,16,9,5);E('neC',22,11,7,6);eye(23,10)
 L('l',23,13,28,12);L('u',11,18,9,21,12,23+h);L('u',21,14,24,19,28,18-h)
 gem(14,15);star(10,8+h,'C');break}

 case 30:{ // Elderbloom: flowering antlers and leaf mane.
 both(()=>{
 L('b',12,12,6,7,5,1);L('w',12,11,7,6,7,3)
 L('b',7,7,2,6,1,3);L('b',9,8,11,6,11,2)
 E('ne',3,4,2,1);E('rp',9,4+h,2);dot(9,4+h,'W')
 P('b',12,13,3,10,5,15,12,17);L('p',6,12,10,15)
 P('l',15,17,5,21,10,22,7,25,13,24,15,29)
 L('e',7,21,12,20,10,24,14,22)
 })
 E('bow',15,16,6,8);E('wP',15,21,4,3);R('B',14,20,3,2)
 eye(12,16,'e');eye(19,16,'e');gem(15,12,'e');break}
 case 31:{ // Overdrive: exposed flywheels and ticking scarab shell.
 for(let x of [7,24]){
 E('bo',x,17,6)
 for(let i=0;i<6;i++){let A=a+i*PI/3;E('g',x+5*cos(A),17+5*sin(A),1)}
 E('s',x,17,3);E('c',x,17,1)
 }
 E('d',15,17,7,11);E('bog',15,19,6,8);R('B',15,14,2,13)
 P('b',14,11,12,4,15,1,16,6,20,4,18,11)
 R('g',10,10,12,5);R('s',10,11,12,3);R('C',12,12,8,1)
 gem(16,20);break}
 case 32:{ // Obelisk: granite armadillo, levitating black monoliths.
 for(let i=0;i<3;i++){
 const x=7+i*8,y=3+Math.round(sin(a+i)*2)
 P('d',x-2,13,x-2,y+2,x,y,x+2,y+2,x+2,13);L('z',x,y+2,x,y+7)
 }
 E('vq',17,17,12,8)
 for(let x=9;x<24;x+=5){L('S',x,12,x+3,16,x+3,21,x+1,24);L('Z',x+1,12,x+4,16)}
 P('S',1,22,8,13,12,16,11,24,4,24);eye(7,20,'z')
 R('d',1,22,3,2);R('v',11,24,4,3);R('v',22,24,4,3)
 star(27,7+h,'z');break}
 case 33:{ // Siren: turquoise songbird singing on a lyre.
 both(()=>{L('b',15,28,5,23,2,11,5,7,7,9);L('g',15,27,6,22,3,11,5,8);R('h',7,12,1,11)})
 R('g',5,12,22,1)
 E('tuC',15,18,6,7);E('C',17,19,4,5)
 P('u',14,9,8,3,14,5,16,1,19,8)
 E('ucW',16,10,6,5);eye(18,9,'p')
 P('o',20,10,25,11,21,12+h);P('g',10,16,7,18+v,12,22,14,17)
 R('p',25,2-v,1,5);R('p',25,2-v,3,2);E('p',24,7-v,1)
 break}
 case 34:{ // Whiteout: wolf in profile howling at a crescent.
 E('SiI',20,11,10);E('d',23,9,8);star(25,7+v,'I')
 P('S',7,29,11,18,2,10,4,8,12,12,11,4,18,12,22,9,21,17,27,22,22,22,24,28,16,25)
 P('I',7,28,12,18,3,11,13,15,15,19,13,23,15,26)
 L('s',3,11,10,14,13,17);R('k',2,8,3,3);L('k',11,13,15,14);dot(14,14,'C')
 P('i',15,10,20,13,17,15);gem(18,22,'c')
 for(let i=0;i<4;i++)dot(3+i*7,2+((frame+i*5)%25),'W')
 break}
 case 35:{ // Redshift: falcon in a banking dive.
 P('b',12,17,2,2+v,10,4+v,19,14)
 L('g',5,4+v,13,10,9,9,16,16)
 P('F',12,18,26,14,30,4-h,22,7,16,9)
 L('o',16,13,28,7-h,24,12,29,10)
 P('b',16,15,29,21,25,23,28,27,12,22)
 L('h',16,19,25,24);E('bow',12,18,7,5);E('wW',8,19,5,4)
 L('k',5,17,10,20);R('F',6,19,2,1);P('g',7,21,1,22,3,25,4,23)
 L('o',20,11,28,2);star(22,5+h);break}
 case 36:{ // Sporelord: mushroom colony.
 for(let x of [5,26]){R('w',x-1,20,3,7);E('mqz',x,20,4,3);R('h',x,19,2,1)}
 E('wP',15,19,7,9);eye(12,20,'g');eye(19,20,'g');R('m',14,23,3,1)
 E('m',15,14,13,3);E('rpP',15,12,11,7);R('r',3,12,25,3)
 for(let [x,y] of [[8,12],[13,8],[21,10],[17,13]])E('W',x,y,2,1)
 R('w',16,3,2,4);E('rp',17,3,4,2)
 star(3,8+v,'E');star(28,14-v,'E');break}
 case 37:{ // Foundry: walking boiler, twin exhaust pipes.
 R('s',6,8,20,17);R('b',8,10,16,13);R('g',7,8,18,2)
 both(()=>{
 R('b',7,4,4,6);R('g',6,4,6,2);E('S',9+h,2,2,1)
 R('S',2,13,5,8);R('g',1,14,7,2);R('d',2,20,6,4)
 R('S',9,25,4,4);R('s',7,28,7,2)
 })
 R('d',10,11,12,4);R('C',12,12,8,2)
 R('B',10,16,12,7)
 for(let i=0;i<4;i++){let x=11+i*3;R('f',x,18,2,4);R('h',x,19+Math.round(sin(a+i)),2,2)}
 break}
 case 38:{ // Kaleidoscope: individual peacock eyespots.
 for(let i=0;i<9;i++){
 const A=-PI+i*PI/8,x=15.5+12*cos(A),y=17+12*sin(A)+h
 L('u',16,22,x,y);E('lu',x,y,3,4);E('g',x,y,2);E('q',x,y,1);dot(x,y,'C')
 }
 E('tsc',16,22,6,6);R('u',14,11,4,10)
 E('ucC',16,13,4);eye(17,13)
 P('g',20,13,23,15,19,15)
 L('h',12,21,16,24,20,21);gem(16,21,'z')
 R('g',12,28,3,1);R('g',18,28,3,1);break}
 case 39:{ // Corvid King: crow holding an antique key.
 P('d',11,14,3,26,8,25,4,30,16,25,21,19)
 E('dvS',15,18,7,8);P('s',14,14,1,8+v,4,14+v,2,16+v,11,21)
 L('z',3,11+v,8,16,6,16,10,19);L('Q',3,26,10,20,14,21,11,24);L('S',8,29,16,24,20,20)
 E('dsS',18,11,6,5);eye(20,11,'r');P('k',22,11,29,14,21,14)
 P('g',13,7,12,2,16,5,18,1,20,5,24,2,23,7)
 R('b',13,7,11,1);R('p',17,6,2,2)
 E('g',25,16,2);dot(25,16,'d');L('g',25,18,25+v,25,28+v,25);R('g',26+v,22,2,1)
 break}

 case 40:{ // Afterimage: sprinter with trailing spectral copies.
 for(let i=0;i<3;i++){
 const x=16-i*5,y=15+i*2
 P(['q','Q','z'][i],x,y,x+4,y-10+v,x+12,y-13+v,x+4,y-5+v,x+11,y-6+v,x+3,y)
 E(['q','Q','z'][i],x+2,y,6,4)
 }
 E('qQz',17,21,8,5);E('Z',23,18,3);E('zZ',8,19,6,4)
 eye(6,18,'p');R('p',2,20,2,1)
 E('Z',17+t,27,5,1);L('p',10,22,21,22,29,20+h)
 L('c',19,16,29,15);L('z',22,24,28,24);break}
 case 41:{ // Trident: swordfish with gold spear and forked sail.
 P('S',9,16,16,4+h,24,8,22,16);L('I',12,13,16,5+h,20,12)
 P('s',22,16,30,8+v,28,16+v,30,24+v)
 E('sSi',16,16,9,5);P('I',8,17,14,21,24,18)
 eye(11,15,'g');P('g',1,17,8,15,9,17)
 L('g',2,14,5,15,8,16,4,19,2,20)
 P('u',15,17,22,23,14,20);gem(18,14,'c')
 break}
 case 42:{ // Permafrost: bear cub hugging a snowball.
 both(()=>{E('SiI',8,7+h,4);E('S',8,7+h,2)})
 E('SiW',15,13+h,10,8);E('W',15,15+h,5,3);R('s',14,13+h,4,2)
 eye(10,12+h);eye(21,12+h)
 E('uc',15,20,10,3);R('c',7,21,3,7);R('I',7,24,3,1)
 E('iIW',16,24,6);star(16,23,'c')
 both(()=>{E('iW',8,22,4,3);E('Si',8,28,4,2);R('s',7,28,3,1)})
 break}
 case 43:{ // Ball lightning: ram with spiral horns.
 both(()=>{
 E('bo',7,12,6,8);E('B',7,12,4,6);E('g',7,13,3,4)
 L('b',7,10,5,13,8,15,8,12);L('h',2,10,4,6,8,5,11,7)
 L('C',2,21+h,6,19,4,24,9,22+h)
 })
 E('sS',15,16,6,9);E('gh',15,8,5,3)
 eye(12,16,'g');eye(19,16,'g');E('bw',15,21,4,3);R('B',14,21,3,1)
 P('g',17,2,12,11,16,11,14,15,20,7,16,7)
 star(15,27+v,'c');break}
 case 44:{ // Orchid Queen: praying mantis with paired scythes.
 both(()=>{
 P('n',11,15,2,9,4,18,11,24)
 L('e',4,12,8,17,10,22)
 P('p',12,22,5,28,1,20,3,14+v,5,22,9,20)
 L('W',2,19,5,25,8,22);L('n',12,9,8,2,5,2)
 })
 E('neE',16,19,3,9);R('l',13,22,7,1);R('l',14,25,5,1)
 P('e',7,9,15,6,24,9,16,16);E('rp',15,6,4,3);star(15,6)
 eye(9,10,'p');eye(22,10,'p');R('l',14,13,4,1);break}
 case 45:{ // Eclipse: low stalking panther, sun behind its head.
 E('g',11,10,9);E('d',12,10,8)
 L('Q',21,22,28,18,30,8+v,25,6+v,24,9+v)
 L('d',21,21,27,17,29,9+v,26,7+v)
 E('dvS',19,20,9,6);E('d',24,26,4,2)
 P('v',3,22,2,11,9,15,17,11,16,22,10,25)
 L('Q',2,12,3,22,7,24);L('z',19,17,24,18,27,22)
 L('z',3,12,6,15,12,15,16,12);L('h',4,18,8,19);L('h',11,19,14,18);R('c',9,15,1,2)
 R('p',8,21,3,1);R('W',6,22,1,3);R('W',12,22,1,3)
 E('v',8+t,26,4,2);star(6,4+h);break}
 case 46:{ // Alabaster: long swan neck and individual glass feathers.
 for(let i=0;i<6;i++){
 const x=15+i*3,y=4+i*2+v
 P('i',12,22,x,y,x+2,y+6,22,24)
 L('W',x,y,15+i,21)
 }
 E('SiI',17,23,11,5);L('C',5,28,24,28,30,26)
 for(let i=0;i<14;i++)E('iW',8+sin(i*.39)*3,22-i,2)
 E('IW',8,9,4,3);eye(7,9,'S');P('o',6,9,1,12,6,11)
 P('g',5,6,4,3,7,5,9,2,10,6);gem(16,23,'p')
 break}
 case 47:{ // Hurricane: sky serpent tracing a moving S.
 for(let i=21;i>=0;i--){
 const X=15+8*sin(a+i*.32),Y=6+i
 E('u',X+1,Y-1,2);E('tcC',X,Y,i>15?1:3);dot(X,Y+1,'W')
 }
 const x=15+8*w
 P('g',x-3,6,x-6,1,x-1,5,x+6,1,x+3,7)
 E('ucC',x,8,6,4);eye(x-3,8,'g');eye(x+3,8,'g')
 E('W',x,11,3,1);L('h',x-2,10,x-6,12,x-7,9)
 E('iW',6,23,4,2);E('iW',9,21,3);E('iW',25,17,4,2);break}
 case 48:{ // Firebrand: phoenix and rising tongues of flame.
 both(()=>{
 for(let i=0;i<5;i++){
 let x=1+i*2,y=2+i*2+v
 P(i%2?'f':'F',x,y,x+6,y+7,15,22,x+2,16)
 L('g',x,y,x+2,y+7,x+6,y+10)
 }
 for(let i=0;i<3;i++)L('o',15,19,10+i*2,25,7+i*3+h,28-i)
 })
 E('Fog',15,16,4,7);P('f',11,10,18,2,17,7,22,5,18,12)
 E('ogW',15,10,4);eye(13,10,'F');P('o',12,11,8,12,12,13)
 gem(15,17,'f');star(16,26+h);break}
 case 49:{ // Eventide: dragon encircling a miniature singularity.
 E('q',16,17,11);E('z',16,17,8);E('k',16,17,7)
 for(let i=0;i<28;i++){
 const A=a+i*.12,x=16+10*cos(A),y=17+4*sin(A)
 dot(x,y,'C');if(i%9===0)star(x,y,'z')
 }
 P('v',19,14,29,3+v,28,12,30,19,23,15)
 L('Q',20,13,28,6+v,25,13,29,17)
 for(let i=0;i<15;i++){
 const A=i*.162-1.05
 E('qQz',16+12*cos(A),17+12*sin(A),i>10?1:2)
 }
 P('z',18,10,17,2,21,7,26,2,24,11)
 E('vQ',16,9,7,4);eye(13,9,'C');L('Z',10,10,6,12,11,12);L('z',23,12,28,6+v,26,13,29,17);L('Q',13,25,9,22,8,18);star(16,17+h,'Q')
 gem(18,7,'p');star(4,5+h,'Z');star(10,28-h,'c');break}
 }
 for(let i=0;i<1024;i++){
 const x=i%32,y=floor(i/32),key=pix[i]
 if(!key&&!(x&&pix[i-1])&&!(x<31&&pix[i+1])&&!pix[i-32]&&!pix[i+32])continue
 b.fillStyle='#'+(pal[key]||pal.k);b.fillRect(x,y,1,1)
 }
 return art
 })
}


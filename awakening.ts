// Six hand-pixeled awakening cycles. Draw once at native resolution, then
// scale with nearest-neighbor sampling for the book and companion previews.
function awakeningFrame(j,frame){
 return cached('awakening/'+j+'/'+frame,()=>{
 const art=document.createElement('canvas')
 art.width=art.height=32
 const b=art.getContext('2d'),a=frame*tau/16,w=sin(a),lift=Math.round(3*w)
 const colors={
 k:'#150f26',v:'#392346',d:'#633659',m:'#a85779',p:'#ff86ad',r:'#ffced0',
 b:'#884126',o:'#e28932',g:'#ffd15a',h:'#fff1aa',W:'#fffdf2',
 F:'#c53930',f:'#ff6626',s:'#293757',S:'#50618e',i:'#9eb5da',
 t:'#124557',u:'#147c83',c:'#38d5da',C:'#aefff5',
 l:'#234c46',n:'#388557',e:'#81d547',E:'#dafa85',
 q:'#503291',Q:'#9253d6',z:'#cd90ff',Z:'#f5dfff'
 }
 const grid=Array.from({length:32},()=>Array(32).fill(''))
 function dot(x,y,col){
 x=Math.round(x);y=Math.round(y)
 if(x>=0&&x<32&&y>=0&&y<32)grid[y][x]=col
 }
 function stampAt(x,y,rows){
 rows.forEach((row,r)=>{for(let i=0;i<row.length;i++)if(row[i]!=='.')dot(x+i,y+r,row[i])})
 }
 function mirror(x,y,col){dot(x,y,col);dot(31-x,y,col)}
 function half(y,rows){
 rows.forEach((row,r)=>{for(let i=0;i<row.length;i++)if(row[i]!=='.')mirror(16-row.length+i,y+r,row[i])})
 }
 function star(x,y,col){dot(x-1,y,col);dot(x+1,y,col);dot(x,y-1,col);dot(x,y+1,col);dot(x,y,'W')}
 const blink=frame===12
 if(j===0){
 // Skywatch: jointed clockwork pinions, twin lenses and a sapphire breastplate.
 for(let x=1;x<=11;x++){
 const top=6+Math.round(x*.8+lift*(11-x)/7),len=4+Math.round(x*.8)
 for(let i=0;i<len;i++)mirror(x,top+i,i===0?'h':i<3?'g':i===3?'b':i===4?'s':i===len-1?'b':x%3===1?'o':x%3===2?'h':'g')
 }
 half(5,[
 'g.......','hg......','ogh...gg','boggggho','boghhggg',
 '.bggbbog','..bohhhh','..bhWWWh','..bhWkkg','..bokckb','..sbhkkg',
 '..ssbbog','...sSooh','...osSig','...hosSc','...gosct','...bogsc',
 '....boog','....bgho','.....bsv','.....ggo','....go..'])
 half(8,['.gc','gCW','otc','..b'])
 half(15,['..oo','...h','...g','...b'])
 if(blink)half(13,['..bhhhhh','..bobbbb','..sbhWWg'])
 if(frame%8<3)star(16,4,'g')
 }else if(j===1){
 // Briarheart: a curling jade shell, fern fronds and a nodding peony.
 stampAt(2,11,[
 '...E.....E.....nneeenn....','...e....e....neEEEEEEen...','....n..n....eEennnnnEEnl..',
 '...eEEEEe..eEenlleeenEel..','..eEeeeeEeneEnlnEEEnleell.','..EeWWekEeneEleEenEnlnell.',
 '..EeWkekEeneEleEnnEnlnell.','..eeekeeEnneEnleEEenlnell.','..eneppeenlneEnlllnlneell.',
 '...eneeenllnneEeeeeeenll..','...ennnnneellnnnnnnnlleen.','..neEEEEeeennllllllneeEEEe.',
 '.neEhhhhhhEeeeeeeeeEEhhEEn','neeEEEEEEEEEEEEEEEEEEEEen.','.lnnnnnnnnnnnnnnnnnnnnll.'])
 stampAt(4,16,blink?['eeeeeee','kkeekke','eeeeeee','eneeeen']:['WkeeeWk','kkeeekk','kkeeekk','epeeepe'])
 stampAt(11,6,['e.............E','Ee...........Ee','nEen......neeEn','leEee....eeEen.','.lnneennneenn..','...llllllln....'])
 stampAt(15,3+Math.round(w),['...rrr...','..rpppr..','rpmpmpmpr','rpmrgrmpr','.mpgWhpm.','rpphggppr','pmpprppmp','.mmpppmm.','...mdm...'])
 stampAt(3,9+Math.round(w),['.E....E','Ee...Ee','.n...n.','..n.n..'])
 if(frame<6)star(27,11-frame,'E')
 }else if(j===2){
 // Wildfire: hooked horns and a coal-black drake with molten wing membranes.
 for(let x=1;x<12;x++){
 const top=6+Math.round(x*.68+lift*(11-x)/8),bottom=top+12-Math.round(4*Math.abs(sin(x*.7)))
 for(let y=top;y<=bottom;y++)mirror(x,y,y===top?'g':y<=top+2?'F':x===1||x===6||y===bottom?'v':y===bottom-1?'F':y-top<6?'o':'f')
 }
 half(4,[
 '.h......','.g......','.og.....','..og....','..bog...','...bof..','..Ffffgg',
 '.FffFffo','FggffffF','.FohhfFk','..vkkohf','..vWhkkF','...vggFo','..FfFFoo',
 '...bboog','...vvFFf','....vbog','...Fvvoh','...fFvbg','..FF.vvo','..gg..vb','..h...vv'])
 half(15,blink?['..vkkkkF','...vkkFo']:['..vWhkkF','...vggFo'])
 for(let i=0;i<7;i++){
 const h=(i*5+frame)%13
 dot(10+i*2+sin(a+i),13-h,h<4?'g':h<9?'f':'F')
 }
 half(17,['..bbooog','...vkbko','....vFff'])
 }else if(j===3){
 // Moonpool: a pearl crown above a translucent bell and independent tendrils.
 for(let i=0;i<7;i++){
 const n=6+(i*7%5),x=7+i*3
 for(let v=0;v<n;v++){
 const X=x+Math.round(sin(a+i*.9+v*.57)*(v/4))
 dot(X,18+v,v===n-1?'W':i%2?'c':'z');if(v<4)dot(X+1,18+v,'u')
 }
 }
 const bob=Math.round(w)
 half(4+bob,[
 '.........CC','....C...CWW','....cC..CWZ','....ucCgczz','.....ogghgg',
 '....ccCCCWW','...cCWWCCcc','..cCWWCcccc','.cCWWCccucc','.cCWCccuccc',
 'cCCCccutcCt','cCccccutkkc','ucczcCutkkc','uccppccuccC','tuCCCCccCCC',
 '.tuzzzuuzzz','..qZZq..qZZ'])
 if(blink)half(15+bob,['ucccccuccCc','ucczcCukkkc'])
 half(3+bob,['....ggggg','..ghh....','.g.......','..oo.....','....ooooo'])
 for(let k=0;k<3;k++)star(k===1?3:28,24-(frame+6*k)%19,'C')
 }else if(j===4){
 // Aurora: a floating lantern framed by swept, two-tone spirit flames.
 for(let k=0;k<2;k++)for(let t=0;t<14;t++){
 const x=4+Math.round(1.6*sin(a+k*3+t*.6)),y=21-t+Math.round(2*sin(a+k*3))
 for(let i=0;i<1+(13-t)/4;i++)dot(k?31-x-i:x+i,y,i===0?'Q':i<2?'c':'C')
 }
 for(let i=0;i<9;i++){
 const x=16+Math.round(sin(a+i*.6)*i*.48)
 for(let n=-4+floor(i/2);n<4-floor(i/2);n++)dot(x+n,11-i,n<0?'Q':n===0?'C':'z')
 }
 half(7,[
 '.....gg','....g..','....o..','...oggg','..ghZZZ','.gzQQqq','ghQzZZZ',
 'obzZWWW','.gZWkkW','.gZWkkW','.gzZWWW','.ozzZCC','..ogghh','.ghooog',
 '..bbgoq','....gqQ','.....Qc','.....cC','......C'])
 if(blink)half(15,['.gZWWWW','.gZWkkW'])
 star(15+Math.round(3*w),27+Math.round(cos(a)),'c')
 }else{
 // Gildwing: scalloped rose membranes, gold wing bones, coin pendant.
 for(let x=1;x<12;x++){
 const top=5+Math.round(.63*x+lift*(11-x)/7)
 const h=13-Math.round(4*Math.abs(sin((x-1)*PI/5)))
 for(let y=0;y<h;y++)mirror(x,top+y,y===0?'h':y===1||x===1||x===6&&y<9?'g':y===h-1?'b':y>=h-3?'d':y<4?'r':y<7?'p':'m')
 }
 half(6,[
 '.g....','.hg...','.opg..','.orpd.','.opmdm','.ddmpp','dmpppr','dprrrp',
 'mpWkkp','dmoWkp','dmprrr','.dprrh','.vddrp','..oggg','..bgho','...ogo','..vvbb','..vd.m','..g..g'])
 if(blink)half(14,['mprrrp','dmkkkp'])
 if(frame%8<4)star(16,20,'g')
 if(frame%8>=4)star(3,5+lift,'h')
 }
 // Single-pixel outline around the whole silhouette, including moving joints.
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
 const key=grid[y][x]
 if(!key&&!grid[y][x-1]&&!grid[y][x+1]&&!grid[y-1]?.[x]&&!grid[y+1]?.[x])continue
 b.fillStyle=colors[key]||colors.k;b.fillRect(x,y,1,1)
 }
 return art
 })
}
function drawFollower(){
 const j=run.pet,t=run.time-friend.awoke,col=petColors[j]
 const {x,y}=friend,active=evolved(j)
 if(active&&t<1.2){
 const u=t/1.2
 c.save();c.globalAlpha=sin(PI*u)
 glow(x,y,36,col+'aa')
 for(let k=0;k<12;k++){
 const a=k*tau/12+u*.9,r=10+Math.abs(.25-u)*29
 const px=x+cos(a)*r,py=y+sin(a)*r
 rect(px-1,py-1,3,3,col)
 if(k%2===0){rect(px-2,py,5,1,white);rect(px,py-2,1,5,white)}
 }
 c.restore()
 }
 if(friend.flash>0)glow(x,y,21,affinity[companionRoster[j].element][2]+'88')
 showBuddy(j,x,y,2,active&&!(t<.27))
}

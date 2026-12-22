// Indexed pixel masks for field-guide portraits and their in-world sprites.
const companionArt=[
 ['..3.......3..','..33..1..33..','..133333331..','..322313223..','.13202120231.','1132224222311','1333144413331','1313232323131','.11332323311.','...1333331...','....44144....'],
 ['..2....2.....','..3....3.....','...3333......','..332033.111.','..33203313331','..33333132231','...3433133131','...1333133311','..33333311331','.12222222221.'],
 ['....4...4....','...43...34...','3..1333331..3','13.3223323.31','1433203303341','1331333331331','.11332223311.','...1324431...','...1334331..4','..33133313331','..11.111.111.'],
 ['.....22......','...233332....','..23333332...','.3333333332..','.3320332033..','.3320332033..','133333333331.','112211221121.','.13..33..13..','..3.31.3.3...','.2..2....2...'],
 ['......2......','.....23......','.....33..3...','...3333333...','..332223331..','.1322222231..','.1320020231..','..332222331..','...1333331...','....11311....','.....13......','.....3.......'],
 ['....3...3....','1...31.13...1','13..33333..31','1331323231331','1333203023331','1311333331131','11..12221..11','1...13231...1','.....131.....','.....1.1.....']
]
// Use the same 26-pixel base canvas and one-pixel outline as the newer pets.
function originalPetFrame(j,frame){
 return cached('original/'+j+'/'+frame,()=>{
 const art=document.createElement('canvas')
 art.width=art.height=26
 const b=art.getContext('2d'),rows=companionArt[j],pal=[ink,'#67466a',white,petColors[j],gold]
 const flap=frame<8?1:0
 for(const border of [1,0])rows.forEach((row,r)=>{
 for(let i=0;i<row.length;i++){
 const v=row[i];if(v==='.')continue
 const dy=([0,2,5].includes(j)&&(i<3||i>9))?-flap:0
 const dx=j===3&&r>=8?Math.round(sin(frame*PI/8+r)):0
 const x=6+i+dx,y=14-floor(rows.length/2)+r+dy
 b.fillStyle=border?ink:pal[+v]
 if(border){b.fillRect(x-1,y,3,1);b.fillRect(x,y-1,1,3)}
 else b.fillRect(x,y,1,1)
 }
 })
 return art
 })
}
function hiddenArt(e){
 let x=e.x,y=e.y+sin(clock*4)*3,a=clock*1.2
 let oracle=e.secret===1,col=oracle?'#df85ff':'#89f9ff'
 c.save();c.translate(x,y);glow(0,0,50,col+'79')
 if(oracle){
 for(let k=0;k<3;k++){
 c.save();c.rotate(a+k*PI/3);halo(0,0,28,col,1.4,.33);halo(0,0,25,white,.5,.33);c.restore()
 }
 disk(0,0,17,ink);halo(0,0,17,col,2);halo(0,0,14,'#7c51af',2)
 for(let i=-11;i<=11;i++){
 let h=Math.round((1-(i/12)**2)*(5+2*sin(clock*3)))
 rect(i,-h,1,2*h+1,white)}
 disk(0,0,6,col);disk(0,0,4,ink);disk(-2,-2,1,white)
 }else{
 for(let sign of [-1,1]){
 for(let k=0;k<4;k++){
 let v=sign*(8+5*k),h=6*sin(k+clock*3)
 facet(v,h,-PI/2+sign*(.16+.12*k),26-2*k,6,'#54839e')
 facet(v,h,-PI/2+sign*(.16+.12*k),20-k,3,col)
 facet(v,h,PI/2-sign*.27,24-3*k,4,'#578cc3')
 }
 }
 facet(0,-4,-PI/2,29,8,col);facet(0,0,PI/2,25,11,'#29578d')
 box(-12,-5,24,12,ink,col);for(let k of [-8,3])rect(k,0,5,2,white)
 flare(0,13,6,col)
 }
 if(e.flash>0)glow(0,0,32,'#ffffffac')
 c.restore();decorateSecret(e)
}

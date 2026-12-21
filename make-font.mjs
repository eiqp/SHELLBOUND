// Original SHELLBOUND UI typeface. Run with opentype.js installed to regenerate.
import {Font,Glyph,Path} from 'opentype.js'
import {writeFileSync} from 'node:fs'
// Each base-32 digit is a row of up to five pixels.
const alphabet = {
 A:'ehhhvhh', B:'uhhuhhu', C:'fhggghf', D:'uhhhhhu', E:'vgguggv', F:'vgguggg',
 G:'fggnhhf', H:'hhh vhhh', I:'7222227', J:'71111he', K:'hikokih', L:'ggggggv',
 M:'hrllhhh', N:'hplljjh', O:'ehhhhhe', P:'uhhuggg', Q:'ehhhlid', R:'uhhu kih',
 S:'fgg e11u', T:'v444444', U:'hhhhhhe', V:'hhhhha4', W:'hhhllla', X:'hha4ahh',
 Y:'hha4444', Z:'v1248gv',
 a:'00e1f hf', b:'ggm phhu', c:'00fgggf', d:'115 jhhf', e:'00ehvge', f:'344e444',
 g:'00fhhf11e', h:'ggmphhh', i:'1011111', j:'101111116', k:'889aca9', l:'6222227',
 m:'00ull ll', n:'00uhhhh', o:'00ehhhe', p:'00uhhhugg', q:'00fhhhf11', r:'00b c888',
 s:'00fge1u', t:'44e4443', u:'00hhh hf', v:'00hhha4', w:'00hhlla', x:'00ha4ah',
 y:'00hhhhf1e', z:'00v248v',
 0:'ehhlhhe',1:'2622227',2:'eh1248v',3:'u11e11u',4:'26ai v22',5:'vggu11u',6:'6 8guhhe',7:'v112488',
 8:'ehhehhe',9:'ehhf12c',
 ' ':'0000000','!':'1111101','?':'eh12404','"':'555',"'":'111','/':'1124488','\\':'8844211',
 '.':'0000011',',':'00000312',':':'0100010',';':'01000312','-':'000f000','−':'000v000',
 '+':'004v400','=':'00v0v00','×':'00ha4ah','*':'04lev40','%':'pp248jj',
 '(':'1244421',')':'4211124','[':'7444447',']':'7111117','<':'0124210','>':'0421240',
 '_':'000000v','#':'aava vaa','@':'ehnllmg e','&':'c iick id','$':'4fge1u4','^':'4ah',
 '|':'1111111','~':'000dlm0','`':'42','{':'3448443','}':'6221226',
 '…':'000000l','°':'252','·':'0001000','•':'0027200','♥':'0avvve4','✦':'044ve44',
}
const glyphs=[new Glyph({name:'.notdef',advanceWidth:600,path:new Path()})]
for(const [char,code] of Object.entries(alphabet)){
 const rows=char==='♥'?[0,54,127,127,62,28,8]:[...code.replaceAll(' ','')].map(x=>parseInt(x,32))
 const width=char===' '?3:Math.max(...rows).toString(2).length
 const path=new Path()
 // Trace the exposed edges of the filled pixels. Interior seams disappear at small sizes.
 const solid=(x,y)=>x>=0&&x<width&&((rows[y]||0)>>(width-1-x)&1)
 const edges=new Map()
 function add(x,y,X,Y){
  const key=y*10+x
  if(!edges.has(key))edges.set(key,[])
  edges.get(key).push(Y*10+X)
 }
 for(let y=0;y<rows.length;y++)for(let x=0;x<width;x++)if(solid(x,y)){
  if(!solid(x,y-1))add(x,y,x+1,y)
  if(!solid(x+1,y))add(x+1,y,x+1,y+1)
  if(!solid(x,y+1))add(x+1,y+1,x,y+1)
  if(!solid(x-1,y))add(x,y+1,x,y)
 }
 while(edges.size){
  let start=edges.keys().next().value,k=start
  path.moveTo(k%10*100+50,700-Math.floor(k/10)*100)
  do{
   const next=edges.get(k),n=next.pop()
   if(!next.length)edges.delete(k)
   k=n
   path.lineTo(k%10*100+50,700-Math.floor(k/10)*100)
  }while(k!==start)
  path.close()
 }
 const unicode=char.codePointAt(0)
 glyphs.push(new Glyph({name:'uni'+unicode.toString(16).padStart(4,'0'),unicode,advanceWidth:(width+1)*100,path}))
}
const font=new Font({familyName:'Vault Grid',styleName:'Regular',unitsPerEm:1000,ascender:850,descender:-250,glyphs})
writeFileSync('vault-grid.otf',Buffer.from(font.toArrayBuffer()))


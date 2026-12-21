// Right halves from the center seam out. Each animal has a separate pixel mask.
// b body, d shade, h highlight, w ivory, k pupil, a accent, g gold, m muzzle.
const familiarMasks=[
 // snow hare, lynx, bee, axolotl
 '..h/..wh/..wa/..wa/..bb/.hhb/hhhh/bbwb/bbkb/mam/ww/bbhb/db.b',
 '....h/...hb/..had/.hbbd/hbhb/bbgkb/bbkkba/mawbd/mwbd/gbd/bb.b',
 '.a/.d/bbb..ww/bwkb.wh/bkkb.hh/babb.ww/gggd/dddd/ggg/ddd/d',
 '.....a/....a/..hhhba/hhhhh..a/bbbwbba/bbbkbhhha/mbbbbd/maabd/bbbd/d..b',
 // tortoise, salamander, squid, kite
 'hhb/hahhd/bbbbb/ggdgg/bbddbb/bbbhhh/mbkwbb/mmmdbb/ddd.bg/..dd',
 '...g/..ab/.hbb/hbhhb/bbwwba/bbkbd/maam/mbbd/bagbd/d..db',
 'h/hb/hhb/hbhb/hbbbd/bbbbbb/awwkbb/wkkwbd/mbbbd/bdbbd/b.b.d/..d..b',
 '...h/..hh/..hb..w/hhhb.whh/bbkbhhh/ggbdbbb/gbwdbd/wwbdd/bba/dda/d',
 // root imp, moth, bell, lava crab
 '..hh/.hbbh/hhbdd/bd/ggg/hbwh/bbkb/bamm/mbbdb/dbb/d.d',
 '...g...w/..g..hhh/.b..haab/ahbhagab/bwkbhab/babbdbd/ggdhahb/bd.hbb/..d..g',
 'g/gd/ahh/gggg/hdhbb/bbwkb/bbkkb/bbbbbd/ggggggg/aa/gg/a',
 '.....g/..h..hb.h/..b..hbhb/.ww..bbbd/hwkbb.dd/bbbbahbb/dggdbd/babdbb/d.d..d',
 // frog, boar, golem, fox
 '..hh/.hwwb/.bwkb/hbbbbh/bhhbb/maamb/wwwdbb/mbmbbb/dd.bdh/..bb',
 '...h/..hb/hhbbh/abhbb/bbbbd/bbgkd.w/aaabdw/akmbww/mbbbd/ddd/b.db',
 '..g/.ggg/hhbbh/babba/bwwgb.hh/bdddb.bbd/ggggd.ggd/hhabbbbdb/bbgbd.dd/ddd..d/.bb',
 '....w/...hw/..hab/..abc/hhhbd/bbbwb/mbbkd/mawbd/mwwd/ghw/bbd/d.b',
 // manta, cobra, firefly, hedgehog
 '.h/.b/hhb....h/bbbhhhhh/bwkbabb/bbbhbbd/mawbd/abd/gb/d/d/d',
 '..hh/.hagb/ahbbb/hbbwg/bbkka/mbbbg/maadd/ggb/hbb/dbbhb/hhbbbd/ddd',
 '.a/.b/hbb/bwkh..w/bkkb.wh/bbb.whh/ggg.whb/ghhg.bd/hwwh/ghhg/gg',
 '...h/.hbh/hbbab.h/bhahbbh/hbbbhd/bwkbab/mawbbbd/mmbbd/bbd/.b',
 // chimney cat, hermit, starfish, gecko
 '.gg/gggg/dddd/ggggg/.hhb/ahbbd/bwwkb/bbkkb/mawdd/agg/bbd/d.b',
 '.hh/hhbb/hbaab/hbghb/bbbbd...h/.wwb..hah/hwkbbb.bbb/bbabbdbd/mbmbbd/d.d.d',
 'h/hb/hab/hbb...h/hbbhhhhb/bwkbbb/bambd/hbbbd/hb.db/h...b',
 '.h./hhbb/hbwh/bbwk.bb/bbbbhbb/mamb.d/mbbd/habdbb/bbb..b/ab/d',
 // stag, beetle, armadillo, songbird
 '...g.g/..gagg/..bg/..g/ahhbhh/hbbbd/bbwk/bbkb/mam/mbd/ab/db',
 'h/hb/ggd/bbbh/bwwb/bkab.h/gggbbd/ahbbgbd/ahbbbd/abbd/abd/d',
 '.hh/hhbb/haggb/bbddgb/bbhbbbd/mbwkgdb/mbbabdb/mdbddbd/..bb',
 '...a/..ha/.hbh/hhhh/bbkwb/ggbbbh/gmwhbb/mwwbbd/bbbd/gb/.d',
 // wolf, falcon, mushroom, robot
 '....w/...ww/..hbd/ahhbd/hbbbh/bggkb/maaab/mkmbd/mwwbbd/wwbd/wd/d',
 '.hhh/hhbbh..h/babbb.hh/bbkwbhhb/ggdbbbb/gbwhbd/bbwwbd/abd/dd',
 'hh/hhhb/hwwbh/hbbbhhb/abbwwbb/ggggggg/.ddd/mmmm/mkmm/mbmd/mbd/d.d',
 'g/.d/.d/gggg/hbbbh/bdddbb/bwggbd/bdkdb/gggg/abbd.bb/bggbbd/d..b',
 // peacock, raven, hare, swordfish
 '.h.h.h/.bhahhb/ggbbhag/hhbhbbb/bwkbahg/gbbhabb/babdhad/bgbdd/abdbd/d.b',
 '...a/..bb/.hbbh/hbbbd/bbgkb.h/ggbdbbb/dbbdhbd/bbbbd/abbd/dbd/d',
 '....h/...hb/...hb/..ha/..ba/hhhb/bbhbb/awkb/mbbd/mwdbb/db..b',
 'h/h/hb/hb..h/gbbbhh/bwkbbbh/babbbd/mwwbd/bbd/d.hh/dbb',
 // polar bear, ram, mantis, panther
 '...hh/..hwa/hhhhbh/hhbhb/bbwkb/mamm/mkkm/wwwwb/abgbbb/mbbbbd/b.bb',
 '...hhh/.hhabgh/hhhgbab/hbhgbdg/bbwkbg/bbmbb/mamb/mbbd/ghg/b.b',
 '...g/..b/...b/hhhhh/bbwwa/bbkkd..h/agd...hb/bab..gb/abbdbb/db..d/.d',
 '...h/..hb/hhhb/abbhb/bbwkb/bggkd/maabb/mbbdd/ggg/bbdb/d.b',
 // swan, cloud serpent, phoenix, star dragon
 'g/gg/hhh/hwk/gg/w...h/w..hh/wwhhhb/hhhbhb/abbbd/ddd',
 '...g/..gg/.hhb/ahhbbh/bbwkbhh/gmbbbd/mam.bb/gg.hhb/bb.bbd/bbbd/ab/d',
 '.g..h/.ghh/.hhb...h/hbgh..hg/bbwkbhha/ggbbhggb/gabbabd/hhabd/bgbd/gb.a/ab/g',
 '..g...h/..hg..hg/hhhb..ba/hbab.hhbb/bbwkbbbda/bbkgbbad/mawbbdbd/mambd/ggbd/ahbd/d..b'
].map(mask=>mask.split('/'))
function familiarFrame(j,up,frame){
 if(up)return ascendantFrame(j,frame)
 return cached('familiar/'+j+'/'+Number(up)+'/'+frame,()=>{
 const r=companionRoster[j],rows=familiarMasks[j-6],art=document.createElement('canvas')
 art.width=art.height=26
 const ctx=art.getContext('2d'),pixels=Array.from({length:26},()=>Array(26).fill(''))
 const a=frame*PI/8,w=sin(a),wave=Math.round(w*2),y0=14-floor(rows.length/2)
 const accent=affinity[r.element][2]
 const shade=(hex,ratio)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*ratio).toString(16).padStart(2,'0')).join('')
 const pal={k:'#130e24',b:r.color,d:shade(r.color,.49),h:'#ffeace',a:accent,c:accent,g:'#ffc052',m:'#ffe3be',w:'#ffffff',l:shade(accent,.58),s:'#724051'}
 function pixel(x,y,key){
 x=Math.round(x);y=Math.round(y)
 if(x>=0&&x<26&&y>=0&&y<26)pixels[y][x]=key
 }
 function pair(x,y,key){pixel(13+x,y,key);pixel(12-x,y,key)}
 function sparkle(x,y){pixel(x,y,'w');pixel(x-1,y,'a');pixel(x+1,y,'a');pixel(x,y-1,'a');pixel(x,y+1,'a')}
 // Juvenile markings, tails and flight feathers sit behind the face.
 function patch(X,Y,mask){mask.split('/').forEach((row,y)=>[...row].forEach((key,x)=>{if(key!=='.')pixel(X+x,Y+y,key)}))}
 switch(j){
 case 6:patch(15,16+Math.round(w),'ww/www/ww');break
 case 7:patch(4,13,'g..g/.aga/..ag');patch(18,12+wave,'..g/.gg/gg.');break
 case 11:patch(14,12,'......g/.....ba/....b.a/...bb.a/..bbbb./bbb');break
 case 14:patch(10,17,'ba.ba/ab..ba/b....b');break
 case 19:patch(4,15,'w....../ww...ww/.wwwww');break
 case 21:patch(15,10+Math.round(w),'......w/....www/...bbw/..bbb/..bbb/.bbbd/bbbd/bbd');break
 case 23:patch(9,17,'d....bba/bbbbbbbb/dbabdbdd');break
 case 25:patch(6,9,'h..b..h..b..h/bhbbhbbhbbhbb/.bbbbbbbbbbb');break
 case 26:patch(16,13+Math.round(w),'...ba/...b./...d./.bbd/bbd');break
 case 28:if(frame<6)sparkle(6,9,'a');break
 case 29:patch(15,17,'bb....b/.bb..bb/..bbbb');break
 case 32:patch(8,12,'dh..dh..dh/db..db..db/db..db..db');break
 case 33:patch(18,8+wave,'ag/aa/a/aa');break
 case 34:patch(8,15,'..wwwwww/wwwbbwwww/.wwwwwww/..wwww/....ww');break
 case 35:patch(10,17,'bggbbb/.ggbg/b.g.g');break
 case 39:patch(17,14,'gg./.gg/..g');break
 case 40:patch(2,13+Math.round(w),'aaa...../..bbbbb/..aaaa../.....bbb');break
 case 41:patch(14,12+Math.round(w),'.......b/......bb/bbbbbbb/..bbbb/.....bb/.......b');break
 case 45:patch(16,11,'...ba/..b.b/....b/....b/....b/..bbd/bbd');break
 case 47:for(let i=0;i<8;i++)patch(11+Math.round(3*sin(a+i*.7)),15+i,'bab');break
 case 48:for(let i=0;i<5;i++)patch(10+i,16+Math.round(sin(a+i)),'g/a/b/g');break
 case 49:sparkle(19,9+wave);break
 }
 const flier=['wings','plume','fins'].includes(r.crown)
 for(let y=0;y<rows.length;y++){
 let row=rows[y]
 for(let x=0;x<row.length;x++){
 let key=row[x]
 if(key==='.')continue
 const eye=key==='k'||key==='w'&&row.includes('k')&&x<5
 if(eye&&frame===13)key='d'
 let dy=x>=5&&flier?Math.round(w*(x-4)*.65):y===rows.length-1&&x>0&&w>.6?-1:0
 
 pair(x,y0+y+dy,key)
 if(key==='b'&&y>1&&rows[y-1][x]==='.'&&x>3)pair(x,y0+y+dy,'h')
 }
 }
 for(let y=0;y<26;y++)for(let x=0;x<26;x++){
 const key=pixels[y][x]
 if(!key&&!pixels[y][x-1]&&!pixels[y][x+1]&&!pixels[y-1]?.[x]&&!pixels[y+1]?.[x])continue
 ctx.fillStyle=pal[key]||'#100d20';ctx.fillRect(x,y,1,1)
 }
 return art
 })
}
// Match visible sprite area across the roster. Keep each scale fixed throughout
// the animation so blinking, particles and moving wings never change its size.
const originalScale=[[1.05,1.08,1.05,1.07,1.15,1.06],[1.08,1.07,1.05,1.07,1.2,1.09]]
function showBuddy(j,x,y,s,up){
 const standard=up?(s>=6?64:s>=4?48:s>=3?32:s>=2?26:20):(s>=6?78:s>=4?52:s>=3?39:s>=2?26:20)
 const original=j<6
 const size=Math.round(standard*(original?originalScale[up?1:0][j]:1))
 const rate=original?(up?[12,8,14,9,11,13][j]:j===3?13:20):12
 const frame=floor(clock*rate)%16
 const pic=original?(up?awakeningFrame(j,frame):originalPetFrame(j,frame)):familiarFrame(j,up,frame)
 const offset=original&&up?[1,2,2,1,-1,3][j]*size/32:0
 if(up)glow(x,y,size*.65,(original?petColors[j]:affinity[companionRoster[j].element][2])+'55')
 c.save();c.imageSmoothingEnabled=false
 c.drawImage(pic,Math.round(x-size/2),Math.round(y-size/2+offset+sin(clock*4)),size,size)
 c.restore()
}

// Floor / guardian / accent / carved tile / volley / movement
const atlas=`Forgotten Catacombs|The Gravekeeper|ff985e|3c7eff99997e2424|0|0
Abandoned Armory|Iron Sentinel|bdcbea|8142241818244281|1|1
Poisoned Sewers|The Infested|93ee61|183c7effff7e3c18|2|2
Crystal Caverns|Prism Warden|57dafa|183c7edb5a3c1800|3|3
Molten Foundry|Furnace King|ff5238|081a3b7fef663c18|4|4
Clockwork Citadel|The Architect|e9b543|18db7ee7e77edb18|5|0
Celestial Ruins|Fallen Seraph|ffeac1|8142997e3c181818|6|1
Hollow Keep|The Hollow Crown|cf87ff|8142a5ffbd7e7e00|7|2
Verdant Weald|Antler Regent|78de92|01071f3d7b770e10|8|3
Saltwind Cliffs|Admiral Rook|4fdacb|183c181899995a3c|9|4
Saffron Dunes|The Sand Reader|f4be79|ff423c18183c42ff|1|2
Witchlight Fen|Mother Mire|b1df62|183c7eff0018183c|2|3
Stormspire|Copper Roc|84a4ff|0e1c387e1c387060|3|4
Winter Orchard|Lady Rime|acfcff|995a3cff3c5a9900|4|0
Scarlet Chapel|The Bell Eater|f83c63|183c7e6666ff0018|5|1
Sunken Library|Archivist Nacre|87c4da|0066ff999999ff66|6|2
Brass Menagerie|The Keymaker|f9b540|3c66663c181c181e|7|3
Gilded Bazaar|Prince of Coins|fee376|3c7edbbdbddb7e3c|8|4
Mothlight Grove|Velvet Monarch|db92dd|4266ff7e3cff6642|9|0
Fossil Beds|Old Jaw|ffc994|4266ff8100ff6642|0|1
Mirror Court|The Counterfeit|94f0ff|183c66c3c3663c18|2|4
Ink Reservoir|The Scribe|8786f9|071f3f7e7c7c4080|3|0
Blistering Caldera|Red Colossus|ff7948|2418183c245ac3ff|4|1
Hive of Amber|Matron Hex|ffd141|3c66c39999c3663c|5|2
Lantern Marsh|Wick Walker|b8fc98|183c7e5a5a7e3c18|6|3
Ivory Theatre|The Last Actor|ffd8c7|fff799ffbdc37e3c|7|4
Thorn Labyrinth|Briar Duchess|ef7d95|dbc37e183c5a9918|8|0
Cobalt Mines|The Deep Delver|519aff|7ec3181818181818|9|1
Skyrail Depot|Conductor Glint|c49b67|42ff4242ff4242ff|0|2
Broken Observatory|The Red Comet|fb8498|03071e3cf8f0c000|1|3
Drowned Basilica|Bishop of Tides|45dffe|183c187e18181818|3|1
Pearl Gardens|The Oyster Queen|ffb9d1|1899dbff7e3c1800|4|2
Obsidian Steps|Night Mason|9995de|03030f0f3f3fffff|5|3
Copper Canopy|The Coil Ape|ff9462|7ec39da5bd81ff00|6|4
Lunar Quarry|The Pale Hound|ccd9ff|1e3870e0e070381e|7|0
Windmill Fields|Gale Reaper|cbe79b|0c0cdf3cfb303000|8|1
Glass Reef|Shardfin|50f6d0|040c1c3c7cfe00ff|9|2
Ember Carnival|The Laughing Torch|ff9d37|183c7eff5a5a5aff|0|3
Ashen Gardens|Cinder Rose|e96b78|2466db7e3c185a18|1|4
Starless Theatre|The Marionette|c679ed|ff2424187e185a81|2|0
Thunder Plateau|The Drum Lord|bd9cff|81427effdbdbff7e|4|3
Silent Ossuary|Bone Harp|d6e6cf|81ffdbdbdb7e3c18|5|4
Opal Grotto|The Prism Eel|e6aafc|3c66183c66663c00|6|0
Royal Mint|The Tax Collector|ffde90|187e987e197e1800|7|1
Eclipse Monastery|Vowbreaker|f06999|3c7ec38181c37e3c|8|2
Aurora Shelf|Northstar|65fdd8|18183cffff3c1818|9|3
Meteor Forge|Anvil of Worlds|ff7654|03ff7e3c18183c7e|0|4
Gravity Well|The Black Lens|857aff|3c4299a5a599423c|1|0
Throne of Hours|The Final Minute|ffcb67|3c4291918d81423c|2|1
The Abyss|Sovereign of Silence|f69aff|8142bdff7e3c5a99|3|2`.split('\n').map(row=>{
 let [place,boss,col,mark,pattern,motion]=row.split('|')
 return {place,boss,col:'#'+col,mark,pattern:+pattern,motion:+motion}
})
const floors=atlas.map(t=>t.place),bosses=atlas.map(t=>t.boss)
function rune(f,x,y,scale,color){
 let hex=atlas[f].mark
 for(let j=0;j<8;j++){
 let row=parseInt(hex.slice(j*2,j*2+2),16)
 for(let k=0;k<8;k++)if(row&(128>>k))rect(x+k*scale,y+j*scale,scale,scale,color)
 }
}
const habitats='crypt forge swamp gem lava brass sky shadow leaf sea sand swamp storm frost crypt sea brass sand leaf crypt gem shadow lava brass swamp sky leaf gem brass storm sea sea shadow leaf frost leaf sea lava lava shadow storm crypt gem brass shadow frost lava shadow brass shadow'.split(' ')
function biome(f,col){
 let style=habitats[f],dark=tint(col.slice(1),.32)
 c.save();c.beginPath();c.rect(40,48,560,272);c.clip()
 for(let i=0;i<20;i++){
 let x=43+i*28,y=48,h=8+floor(6*sin(i*38+f))+i%8
 for(let side=0;side<2;side++){
 c.save();c.translate(x,side?320:y);c.scale(1,side?-1:1)
 switch(style){
 case 'crypt':box(2,1,22,h+6,ink,dark);rect(11,3,3,h,col+'80');rect(7,6,11,2,col+'80');break
 case 'forge':case 'brass':box(0,0,28,h,dark,ink);for(let j=0;j<3;j++)rect(4+j*8,3,4,h-3,ink);rect(12,h,4,3,col);break
 case 'swamp':case 'leaf':for(let j=0;j<h;j+=3){rect(10+sin(j)*4,j,6,6,dark);rect(6+sin(j)*5,j,5,3,col+'9a')}break
 case 'gem':case 'frost':for(let j=0;j<h+8;j+=2){let w=floor((h+8-j)/3);rect(14-w,j,w,2,dark);rect(14,j,w,2,col+'99')}break
 case 'lava':for(let j=0;j<7;j++){rect(j*4,0,4,h+sin(i+j+clock*2)*3,dark);rect(j*4,0,4,h*.5+sin(i+j+clock*2)*3,col+'aa')}break
 case 'sand':case 'sea':for(let j=0;j<7;j++){let t=sin((i*7+j)*.3+(style==='sea'?clock*2:0))*5;rect(j*4,0,4,14+t,dark);rect(j*4,14+t,4,2,col+'88')}break
 case 'shadow':rect(0,0,28,h,ink);rune(f,8,3,1,col+'88');break
 default:disk(14,0,h,dark);disk(14,0,h-4,col+'55')
 }
 c.restore()
 }}
 for(let j=0;j<34;j++){
 let x=40+((j*71+f*18+clock*11)%560),y=48+((j*51+clock*(style==='storm'?133:15))%272)
 if(style==='storm')rect(x,y,1,11,col+'70')
 else if(style==='leaf'||style==='swamp'){rect(x,y,4,2,col+'66');rect(x+2,y-2,4,2,col+'66')}
 else if(style==='frost'||style==='sky'){rect(x-1,y,5,1,col+'77');rect(x+1,y-2,1,5,col+'77')}
 else if(style==='shadow'||style==='sea')rect(x,360-y,5,1,col+'66')
 }
 c.restore()
}

let archiveIndex=0
function gallery(){
 const f=archiveIndex,t=atlas[f]
 let a=t.col
 for(let j=0;j<50;j++){
 let x=22+j%10*30,y=70+floor(j/10)*42,hot=mouse.x>=x&&mouse.x<x+28&&mouse.y>=y&&mouse.y<y+39
 box(x,y,28,39,j===f?'#493952':ink,hot||j===f?gold:'#53435b')
 rune(j,x+6,y+4,2,atlas[j].col)
 txt(j+1,x+14,y+30,10,white,'center')
 if(hot)buttons.push(()=>archiveIndex=j)
 }
 txt('Choose a seal to inspect its guardian.',23,297,12,muted)
 btn('<',22,313,54,25,()=>archiveIndex=(f+49)%50)
 btn('>',266,313,54,25,()=>archiveIndex=(f+1)%50)
 txt('FLOOR   '+(f+1)+' / 50',170,326,12,gold,'center')
 box(335,60,286,278,ink,a)
 c.save();c.beginPath();c.rect(336,61,284,180);c.clip()
 c.translate(316,41);c.scale(.51,.63)
 rect(40,30,560,300,tint(t.col.slice(1),.2))
 biome(f,a);scenery(f,a);c.restore()
 c.save();c.translate(478,157);c.scale(2.2,2.2)
 guardian({x:0,y:0,flash:0},f);c.restore()
 fitText(t.place,347,256,260,13,a)
 fitText(t.boss,347,279,260,18)
 fitText(creatures[f].score.join('   >   ').toUpperCase(),347,302,260,11,gold)
 fitText(creatures[f].mobs.join(' / '),347,321,260,10,muted)
}


function placeGhost(){
 const t=rooms[room]
 if(!training&&!run.arena&&stage===0&&room===2&&run.echo&&!t.visitedGhost){
 // Keep the ghost out of the central loot pile and the moving saw's path.
 const saw=t.devices.find(d=>d.kind==='saw')
 t.ghost??={x:320,y:saw&&saw.y<183?246:121}
 freePoint(t.ghost)
 }
}
function nearGhost(){
 let ghost=rooms[room].ghost
 return ghost&&run.echo&&dist(hero,ghost)<40
}
function drawSpirit(x,y,kit,blade=null){
 let bob=sin(clock*3)*3
 shadow(x,y+15,14);glow(x,y,36,'#a898ff97')
 c.save();c.globalAlpha=.78
 knightHD(x,y-4+bob,34,kit)
 if(blade)stamp(blade,x+6,y-9+bob,20)
 else gun(x+9,y-1+bob,-.15,.8,kit)
 c.globalCompositeOperation='lighter'
 for(let k=0;k<11;k++){
 let h=5+sin(k+clock*4)*3
 rect(x-11+2*k,y+4+bob,2,h,'#a6a4ff92')
 rect(x+sin(k*7)*16,y+12-(k*19+clock*14)%39,2,2,'#bfadffb0')
 }
 c.restore()
}
function showGhost(){
 const g=rooms[room].ghost
 if(!g||!run.echo)return
 drawSpirit(g.x,g.y,run.echo.gear,run.echo.blade)
 let near=nearGhost(),w=near?120:78
 box(g.x-w/2,g.y-44,w,17,ink,'#c9a4ff')
 txt(near?'[E] Talk to ghost':'Lost spirit',g.x,g.y-35,10,'#dfc5ff','center')
}
function talkGhost(){
 if(!nearGhost())return
 let t=rooms[room],g=t.ghost
 let p=run.echo.gear.filter(item=>!item.empty&&item.i>=0&&item.i<12).sort((a,b)=>b.j-a.j)[0]||rollItem()
 let reward=safeLoot({x:g.x+55,y:g.y<183?144:218,p,price:0})
 if(loot.some(o=>dist(o,reward)<32)||dist(hero,reward)<28)scatter(p,0)
 else loot.push(reward)
 burst(g,'#c9a4ff',24);tone(440,.6,'triangle',.08,880)
 t.visitedGhost=true;delete t.ghost;run.echo=null;save.echo=null
 msg('Ghost left '+p.name)
 if(t.clear)checkpoint()
}


const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage()
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 console.log(await p.evaluate(`(()=>{
 start()
 rooms[room].walls=[]
 let count=0
 function check(ok,m){if(!ok)throw Error(m+' at '+hero.x+','+hero.y);count++}
 function place(x,y){hero.x=x;hero.y=y}
 for(let kind of ['crate','golden','barrel']){
 const o={x:320,y:181,hp:1,[kind]:true}
 props=[o]
 const w=kind==='barrel'?24:26,h=kind==='barrel'?11:12
 for(let d of [-1,1]){
 place(320-d*65,180)
 travel(hero,d*100,0)
 check(hero.x===320-d*w&&hero.y===180,kind+' horizontal')
 place(320,180-d*65)
 travel(hero,0,d*100)
 check(hero.y===180-d*(h+(d>0?15:16))&&hero.x===320,kind+' vertical')
 for(let s of [-1,1]){
 const edgeY=180+s*(h+(s>0?16:15)),edgeX=320+s*w
 place(320-d*65,edgeY-s*4)
 travel(hero,d*100,0)
 check(hero.x===320+d*31&&hero.y===edgeY,kind+' rounding horizontally')
 place(edgeX-s*4,180-d*65)
 travel(hero,0,d*100)
 check(hero.y===180+d*31&&hero.x===edgeX,kind+' rounding vertically')
 place(320-d*65,180-s*65)
 travel(hero,d*65,s*65)
 check(!blockedBody(hero.x,hero.y)&&((hero.x-320)*d<=-w||(hero.y-180)*s<=-h-15),kind+' diagonal roll')
 travel(hero,d*35,s*35)
 check(!blockedBody(hero.x,hero.y),kind+' slide')
 }
 }
 rooms[room].walls=[{x:320,y:180-h-15-21,w:60,h:3}]
 place(255,180-h-15+4)
 travel(hero,100,0)
 check(hero.x===320-w&&hero.y===180-h-15+4,kind+' narrow gap')
 rooms[room].walls=[]
 o.hp=0
 place(255,180)
 travel(hero,100,0)
 check(hero.x===355,kind+' broken')
 }
 return count+' collision checks passed'
 })()`))
 }finally{await b.close()}
})()



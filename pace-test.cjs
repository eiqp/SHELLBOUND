const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const page=await browser.newPage()
 await page.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await page.waitForFunction('ready')
 console.log(await page.evaluate(`(()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)}
 seed='PACE';start();hero.x=90;hero.y=180;hero.inv=100
 const t=rooms[room];t.walls=[];t.devices=[];props=[];run.pet=-1
 const dummy=()=>({x:440,y:180,hp:1e7,max:1e7,r:9,kind:0,type:3,species:0,cd:.31,flash:0,slow:0,burn:0,phase:0})
 function chase(firing,core){
 const e=dummy();foes=[e];shots=[];mouse={x:440,y:180}
 gear[0]={...gear[0],q:1};gear[7]={...gear[7],q:core}
 hero.ammo=100;hero.cd=0;hero.reload=0;hero.burst=0
 const path=[]
 for(let i=0;i<120;i++){
 hero.cd=Math.max(0,hero.cd-1/60)
 if(firing)shoot()
 enemies(1/60);bullets(1/60)
 path.push(dist(e,hero))
 }
 check(!firing||e.hp<e.max,'shots did not connect')
 return path
 }
 const baseline=chase(false,0)
 check(Math.abs(baseline.at(-1)-(350-2*59*1.24))<.001,'stacked lunge')
 for(const core of [0,4,14]){
 const path=chase(true,core)
 check(path.every((d,i)=>d>=baseline[i]-.001),'rapid fire accelerated pursuit '+core)
 }
 function volley(n,fps){
 const e=dummy();foes=[e];shots=[]
 for(let i=0;i<fps;i++){
 for(let k=0;k<n;k++)queueGravity(e,{x:400,y:245})
 const d=dist(hero,e)
 resolveGravity(1/fps)
 check(dist(hero,e)>=d,'pulled closer')
 }
 return e.y
 }
 for(const fps of [30,60,144]){
 const y=volley(1,fps)
 check(y>180&&y<=222.001&&y===volley(80,fps),'stacked pull')
 }
 const e=dummy();foes=[e];enchant({relic:true,element:4},{x:320,y:180});resolveGravity(.03)
 check(e.x===440,'gravity impact')
 return 'No extra closing speed with automatic fire or either gravity core. Sideways cap passed at 30/60/144 FPS.'
 })()`))
 }finally{await browser.close()}
})()

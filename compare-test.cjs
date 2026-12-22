const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 let p=await browser.newPage({viewport:{width:1280,height:720}})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 const check=await p.evaluate(`(()=>{
 seed='LOOT';start();enter(50)
 let maxRows=0,count=0
 for(let j=0;j<100;j++){
 gear=slots.map((_,i)=>part(i,j))
 for(let i=0;i<12;i++){
 let rows=swapRows(part(i,99-j))
 if(rows.some(r=>r.changed&&r.before===r.after))throw Error('rounded values')
 maxRows=Math.max(maxRows,rows.length);count++
 }}
 gear=slots.map((_,i)=>part(i,0))
 if(!swapRows(part(1,3)).find(r=>r.name==='Reload time')?.better)throw Error('reload')
 if(swapRows(part(9,14)).find(r=>r.name==='Damage taken')?.better)throw Error('curse')
 loot[1].p=part(0,3);hero.x=320;hero.y=183;run.gold=100
 return [count,maxRows]
 })()`)
 console.log(check);assert(check[1]<=9)
 await p.mouse.move(552,275);await p.waitForTimeout(350)
 await p.screenshot({path:'Comparison.png'})
 await p.keyboard.press('e')
 assert(await p.evaluate("gear[0].j===3&&nearby().p.j===0"))
 await p.evaluate("hero.x=195;run.gold=0");await p.waitForTimeout(150)
 await p.screenshot({path:process.env.TEMP+'/sbpoor.png'})
 }finally{await browser.close()}
})()

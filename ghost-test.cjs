const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true})
try{
const page=await b.newPage({viewport:{width:1280,height:720}})
await page.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
await page.waitForFunction('ready')
const ev=s=>page.evaluate(s)
console.log(await ev(`(()=>{
 function check(ok,n){if(!ok)throw Error(n)}
 seed='SPIRIT';pendingBlade=8;start();finish(false);start();enter(2)
 let g=rooms[2].ghost
 check(g&&run.echo.blade.j===8&&!foes.some(e=>e.echo),'ghost not targetable')
 hero.inv=99;foes.forEach(e=>hit(e,1e6));tick(.016)
 check(rooms[2].ghost&&!loot.some(o=>o.p.i===12),'post-combat')
 let before=JSON.stringify([rooms,run,hero,gear,rng])
 openGuide('play')
 let pages=0
 for(chapter=0;chapter<chapters.length;chapter++)for(leaf=0;leaf<chapters[chapter][1].length;leaf++){
 guide();let still=film.toDataURL()
 filmTime=1.94;guide();check(still!==film.toDataURL(),'no animation '+chapters[chapter][1][leaf][0])
 pages++
 }
 check(before===JSON.stringify([rooms,run,hero,gear,rng]),'guide changed game')
 chapter=4;leaf=5;back()
 for(let i=0;i<100000;i++)check(rollItem().i!==12,'unexpected weapon')
 rooms[2].layout=7;rooms[2].devices.push(...rooms[3].devices);checkpoint();resume()
 check(rooms[2].devices.length===3,'migrate')
 g=rooms[2].ghost;hero.inv=100;hero.x=g.x-32;hero.y=g.y
 check(nearGhost(),'range')
 return {pages,gearRolls:100000,existingLoot:loot.length}
})()`))
await page.waitForTimeout(200)
await page.screenshot({path:'Ghost.png'})
let n=await ev('loot.length')
await page.keyboard.press('e')
assert(await ev('!rooms[2].ghost&&rooms[2].visitedGhost&&!loot.some(o=>o.p.i===12)&&loot.length==='+ (n+1)))
await ev('resume();enter(1);enter(2);talkGhost()')
assert(await ev('!rooms[2].ghost&&loot.length==='+ (n+1)))
await page.keyboard.press('b');await page.waitForTimeout(140)
await page.mouse.click(187,245)
assert(await ev('filmPaused'))
let still=await ev('film.toDataURL()')
await page.waitForTimeout(140);assert(still===await ev('film.toDataURL()'))
await page.mouse.click(187,245);await page.waitForTimeout(250)
assert(still!==await ev('film.toDataURL()'))
console.log('One-time interaction, old saves, ghost loot and film playback passed')
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,350));process.exitCode=1})

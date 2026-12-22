const {chromium}=require('playwright')
;(async()=>{const b=await chromium.launch({channel:'msedge',headless:true})
try{const p=await b.newPage()
await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
await p.waitForFunction('ready')
console.log(await p.evaluate(`(()=>{
start();rooms[0].walls=[];props=[];shots=[];hero.x=248;hero.y=180;mouse={x:320,y:180}
const e={...foes[0],x:300,y:180,hp:99999,max:99999,elite:0}
foes=[e];friend.x=230;friend.y=180
const check=label=>{if(e.hp>=99999||e.x!==300||e.y!==180||hero.x!==248||hero.y!==180)throw Error(label+' '+[e.hp,e.x,e.y]);e.hp=99999;shots=[]}
gear[2]=names[2].map((_,i)=>part(2,i)).find(p=>p.q===10)
shoot();for(let i=0;i<32;i++)bullets(1/60);check('ammo')
cast({form:7,element:5},hero,e,null,5);bullets(.15);check('relic')
for(const [j,r] of companionRoster.entries())if(r.element==='Gale'||r.ascended==='tide'){
for(const up of [false,true]){
companionAttack(j,up,e);for(let i=0;i<120;i++)bullets(1/60);check(r.name)
}}
unleash(part(12,9));for(let i=0;i<140;i++)bladeMagic(1/60);check('Starfall')
return 'All impact position and damage checks passed'
})()`))}finally{await b.close()}})()

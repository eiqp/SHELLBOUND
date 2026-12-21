const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage()
 await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
 await p.waitForFunction('ready')
 const frames=await p.evaluate(`(()=>{
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const snap=()=>c.canvas.toDataURL().split(',')[1]
 start();save.awakened=[0,1,2,3,4,5];save.pets=[0,1,2,3,4,5]
 for(let j=0;j<6;j++){
 const pics=new Set()
 for(let k=0;k<16;k++)pics.add(awakeningFrame(j,k).toDataURL())
 check(pics.size>=5,'cycle '+j+' '+pics.size)
 run.pet=j;friend.awoke=run.time
 for(const age of [0,.17,.45,.7,1.25]){run.time=friend.awoke+age;world()}
 buddy=j;bondPage()
 }
 openHall(1);buddy=2;clock=.55;menu()
 const preview=snap()
 backdrop()
 for(let j=0;j<6;j++){
 const x=108+j%3*212,y=94+floor(j/3)*166,col=petColors[j]
 box(x-98,y-72,196,150,ink,'#57445f')
 glow(x,y-9,70,col+'55')
 c.drawImage(awakeningFrame(j,2),x-64,y-72,128,128)
 txt(pets[j][0]+'  /  '+bonds[j][0],x,y+60,13,col,'center')
 }
 return [preview,snap()]
 })()`)
 frames.forEach((s,i)=>fs.writeFileSync(i?'Awakenings.png':'Evolution.png',Buffer.from(s,'base64')))
 console.log('Checked six animation cycles, transformations and previews')
 }finally{await b.close()}
})()

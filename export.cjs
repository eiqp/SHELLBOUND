const fs=require('fs'),{chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true}),p=await b.newPage()
try{
await p.goto(require('url').pathToFileURL(process.cwd()+'/SHELLBOUND.html').href)
await p.waitForFunction('ready')
const result=await p.evaluate(`(()=>{
const cv=document.createElement('canvas');cv.width=2560;cv.height=1920
let rows=['id,category,name,school,trait,ability,cursed,x,y,rarity,regular_roll,crypt_case'],ctx=cv.getContext('2d')
for(let i=0;i<12;i++)for(let j=0;j<100;j++){
let p=part(i,j),x=(i%4*10+j%10)*64,y=(floor(i/4)*10+floor(j/10))*64
ctx.drawImage(icon(p),x,y);rows.push([p.id,slots[i],p.name,styles[p.family],property(p),signature(p).text,p.curse,x,y,tiers[tier(p)],odds(p),odds(p,true)].join(','))
}
let png=cv.toDataURL()
cv.width=640;cv.height=64
blades.forEach((k,j)=>{
 let p=part(12,j)
 ctx.drawImage(icon(p),j*64,0)
 rows.push([p.id,'Karambit',p.name,styles[j],k.flight+' / '+k.damage+' DMG / '+k.passive,ultName(p)+' / '+k.power+' DMG',false,j*64,0,'???','0%',odds(p,true)].join(','))
})
let knifeSheet=cv.toDataURL()
let prev=c,old=clock,oldMouse=mouse
mouse={x:-100,y:-100};clock=.73
cv.width=2000;cv.height=1400;c=ctx;c.scale(2,2);c.imageSmoothingEnabled=false
rect(0,0,1000,700,ink)
for(let i=0;i<50;i++){
 let x=i%10*100,y=floor(i/10)*140
 box(x+3,y+3,94,134,'#19182a','#413954')
 txt(i+1,x+11,y+14,10,atlas[i].col)
 guardian({x:x+50,y:y+51,cd:1,flash:0},i)
 fitText(atlas[i].boss,x+9,y+93,82,10,white)
 for(let j=0;j<3;j++)wildlife({x:x+20+j*30,y:y+116,species:j,phase:0,cd:1},i)
}
let monsters=cv.toDataURL()
c=prev;clock=old;mouse=oldMouse
return {png,blades:knifeSheet,monsters,csv:rows.join('\\n')}
})()`)
fs.writeFileSync('Karambits.png',Buffer.from(result.blades.split(',')[1],'base64'))
fs.writeFileSync('Equipment.png',Buffer.from(result.png.split(',')[1],'base64'))
fs.writeFileSync('Equipment.csv',result.csv);fs.writeFileSync('Bestiary.png',Buffer.from(result.monsters.split(',')[1],'base64'))
}finally{await b.close()}
})()


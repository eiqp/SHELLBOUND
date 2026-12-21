// Keep native caret, selection, clipboard and IME support above Phaser's scaled canvas.
let setupPanel:HTMLDivElement,nameField:HTMLInputElement,seedField:HTMLInputElement
let pendingBlade=-1,previewBlade=0
function createSetupFields(){
 setupPanel=document.createElement('div')
 setupPanel.style.cssText='position:fixed;z-index:2;transform-origin:top left;width:318px'
 setupPanel.hidden=true
 document.body.appendChild(setupPanel)
 function field(label,placeholder,limit){
 let row=document.createElement('label'),input=document.createElement('input')
 row.style.cssText='display:flex;align-items:center;box-sizing:border-box;height:27px;padding:0 10px;margin-bottom:5px;background:#141324;border:1px solid #68536c;color:#ffbf55;font:700 11px Vault,Pixel,monospace;cursor:text'
 row.textContent=label
 input.placeholder=placeholder;input.maxLength=limit;input.autocomplete='off';input.spellcheck=false
 input.style.cssText='margin-left:14px;background:transparent;border:none;outline:none;color:#fff1cb;caret-color:#72ebe6;font:500 13px Vault,Pixel,monospace;min-width:0;flex:1'
 input.onfocus=()=>{row.style.borderColor=blue;row.style.background='#27233e';input.select()}
 input.onblur=()=>{row.style.borderColor='#68536c';row.style.background='#141324'}
 input.onkeydown=e=>{
 e.stopPropagation()
 if(e.isComposing)return
 if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();input.blur()}
 if(e.key==='Tab'){e.preventDefault();(input===nameField?seedField:nameField).focus()}
 }
 row.appendChild(input);setupPanel.appendChild(row)
 return input
 }
 nameField=field('NAME','Knight',15);seedField=field('SEED','Random',24)
 nameField.oninput=e=>{
 if(!(e as InputEvent).isComposing)checkSecret()
 }
 nameField.oncompositionend=checkSecret
 setupPanel.onpointerenter=()=>{mouse={x:-20,y:-20}}
}
function checkSecret(){
 if(mode==='setup'&&nameField.value.trim().toLowerCase()==='2wunnei'){
 nameField.value=knightName==='Knight'?'':knightName
 openKnives()
 }
}
function openKnives(){
 previewBlade=max(0,pendingBlade);mode='knives';setupPanel.hidden=true
 tone(720,.25,'triangle',.07,1050)
}
function newRun(){
 pendingBlade=-1;arenaChoice=false;mode='setup'
 nameField.value=knightName==='Knight'?'':knightName
 seedField.value=seed
}
function positionSetup(){
 if(mode!=='setup'){if(!setupPanel.hidden)setupPanel.hidden=true;return}
 let r=canvas.getBoundingClientRect()
 setupPanel.style.transform='translate('+ (r.left+161*r.width/W)+'px,'+(r.top+181*r.height/H)+'px) scale('+r.width/W+','+r.height/H+')'
 setupPanel.style.top=setupPanel.style.left='0'
 setupPanel.hidden=false
}
function beginDescent(){
 knightName=nameField.value.trim()||'Knight'
 seed=seedField.value.trim()
 setupPanel.hidden=true;save.checkpoint=null;persist();start()
}
function bladePicker(){
 mid('Choose a karambit',69,19)
 mid('Hover to inspect   /   Click to equip for this run',91,11,muted)
 blades.forEach(({name},j)=>{
 let x=23+(j%5)*74,y=108+floor(j/5)*91
 let hot=mouse.x>=x&&mouse.x<x+69&&mouse.y>=y&&mouse.y<y+85
 if(hot){
 previewBlade=j
 buttons.push(()=>{pendingBlade=j;mode='setup'})
 }
 let col='#'+pigments[j]
 box(x,y,69,85,hot?'#3a304b':'#171526',hot?white:pendingBlade===j?gold:'#564460')
 glow(x+34,y+35,31,col+'44');stamp(part(12,j),x+6,y+5,57)
 txt(name,x+34,y+72,10,hot?white:col,'center')
 if(j===pendingBlade)gild(x,y,69,85,gold)
 })
 let p=part(12,previewBlade),col='#'+pigments[p.j]
 box(407,106,210,215,'#161426','#705574')
 glow(440,137,32,col+'55');stamp(p,414,111,52)
 txt(p.name,472,130,16,col);txt('???   /   Karambit',472,148,10,muted)
 rect(419,167,186,1,'#53445e')
 let b=blades[p.j]
 fitText(b.flight.toUpperCase(),419,179,186,11,gold)
 fitText(b.damage+' DMG   /   '+b.out+' out   /   '+b.back+' back',419,194,186,11)
 fitText('Passive   /   '+b.passive,419,211,186,11,col)
 rect(419,224,186,1,'#53445e')
 fitText('ULT   /   '+b.ult.toUpperCase(),419,239,185,12,blue)
 fitText(b.effect,419,256,186,11)
 fitText(b.power+' base DMG   /   '+b.waves+' waves',419,276,186,11,col)
 txt('5 stamina   /   4.5s cooldown',419,302,10,muted)
 btn('USE STARTER GUN',103,300,205,24,()=>{pendingBlade=-1;mode='setup'})
 mid('A blade drops all eight gun parts at spawn. Armor stays equipped.',343,10,muted)
}

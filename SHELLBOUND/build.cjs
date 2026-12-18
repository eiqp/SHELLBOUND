const fs=require('fs')
const ts=process.env.SHELLBOUND_TS?require(process.env.SHELLBOUND_TS):require('typescript')
let r=ts.transpileModule(fs.readFileSync('game.ts','utf8').replace(/\/\/ @(arsenal|realms|combat|bestiary|mobs|engrave|visual|creatures|player|survival)/g,(_,name)=>fs.readFileSync(name+'.ts','utf8')),{compilerOptions:{target:ts.ScriptTarget.ES2020},reportDiagnostics:true})
if(r.diagnostics.length)throw Error(r.diagnostics.map(d=>d.messageText))
fs.writeFileSync('game.js',r.outputText)
let page=fs.readFileSync('index.html','utf8').replace('pixel.ttf','data:font/ttf;base64,'+fs.readFileSync('pixel.ttf').toString('base64'))
for(const file of ['phaser.min.js','game.js'])page=page.replace('<script src="'+file+'"></script>',()=>'<script src="data:text/javascript;base64,'+fs.readFileSync(file).toString('base64')+'"></script>')
page+='\n<!--\n'+['phaser','font'].map(n=>fs.readFileSync(n+'-license.txt','utf8')).join('\n')+'\n-->'
fs.writeFileSync('SHELLBOUND.html',page)

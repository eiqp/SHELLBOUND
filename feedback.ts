// Floating numbers are transient and never become part of a saved actor.
function healthTick(target,delta,periodic=false){
 if(!delta)return
 const player=target===hero,kind=player?(delta>0?'heal':'hurt'):periodic?'dot':'hit'
 const life=player?1:.83,group=periodic?.42:player?.18:.14
 let tick=fx.findLast(p=>p.target===target&&p.kind===kind&&p.t>life-group)
 if(tick){tick.amount+=delta;return}
 let x=clamp(target.x,34,606),y=target.y-(target.boss?45:player?29:39)
 if(player)x=clamp(x+(delta>0?33:-33),31,609)
 // At the north wall, float down instead of passing over meters.
 let dir=y<(room===BOSS_ROOM?121:76)?1:-1
 if(dir>0)y=target.y+(target.boss?38:26)
 for(let i=0;i<5&&fx.some(p=>p.target&&p.t>.14&&Math.abs(p.x-x)<36&&Math.abs(p.y-y)<15);i++)y+=dir*16
 fx.push({target,kind,amount:delta,x,y,vx:0,vy:dir*(player?27:34),t:life})
}
function changeHealth(delta){
 let before=hero.hp
 hero.hp=clamp(before+delta,0,maxLife())
 if(hero.hp<before&&!training&&rooms[room]&&!rooms[room].clear){rooms[room].wounded=true;run.streak=0}
 healthTick(hero,hero.hp-before)
}
function drawFeedback(){
 c.save()
 c.lineJoin='round';c.textAlign='center';c.textBaseline='middle'
 for(let p of fx){
 if(!p.target&&!p.caption)continue
 let player=p.kind==='heal'||p.kind==='hurt',value=Math.abs(p.amount||0)/(player?10:1)
 let digits=value<1?Math.max(.1,Math.round(value*10)/10):player?value:Math.round(value)
 let text=p.caption||((p.amount>0?'+':'−')+digits)
 let color=p.caption?gold:p.kind==='heal'?'#79ff9f':player?'#ff726c':p.kind==='dot'?'#ddabff':'#fff4d8'
 let size=p.caption?11:player?14:p.kind==='dot'?10:value>=1000?15:12
 let x=Math.round(p.x),y=clamp(Math.round(p.y),41,322)
 c.globalAlpha=clamp(p.t/.23,0,1)
 c.font='700 '+size+'px Vault,Pixel,monospace'
 c.lineWidth=3;c.strokeStyle='#100d20';c.fillStyle=color
 if(player)text+=' ♥'
 c.strokeText(text,x,y,58);c.fillText(text,x,y,58)
 }
 c.restore()
}


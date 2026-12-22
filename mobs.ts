// Species use a skeletal profile, then grow the armor, tails and spines of their realm.
const profiles=[
 ['wing','180c1f3f7f173300'],['crawler','00010f3f7b3f7360'],['knight','071f1f0f3f371f1b'],
 ['hound','11191f0f1f3f3313'],['serpent','070f0f0306070e1c'],['floating','030f1f1f0f071502'],
 ['insect','21131f371f371321'],['fish','04160f3f7f1f0704'],['plant','04151f0f03130b1f'],
 ['brute','131f3f3f77731b1b'],['caster','01030f1f0b071f3f'],['spider','0001377f1f376141']
]
function morph(f,id){
 let name=creatures[f].mobs[id]
 let match=[/Bat|Crow|Hawk|Gull|Owl|Finch|Moth|Wren|Roc/,/Slug|Crab|Rat|Mouse|Mole|Roach|Lizard|Skink/,/Guard|Knight|Duelist|Golem|Puppet|Bot/,/Boar|Hound|Wolf|Lynx|Cub|Dog|Fox|Cat|Hare|Ram|Jackal/,/Eel|Snake|Asp|Viper|Worm|Leech/,/Wisp|Wraith|Shade|Ghost|Orb|Eye|Spirit|Echo|Drone/,/Beetle|Fly|Bee|Wasp|Locust|Ant|Mite|Tick|Flea|Bug/,/Fish|Ray|Shark|Squid|Shrimp|Toad|Slime/,/Bud|Twig|Sprite|Urchin|Grub/,/Ox|Ogre|Goat|Brute|Ape|Elk|Drake/,/Monk|Hag|Nun|Imp|Jester|Clown|Thief|Piper/,/Spider|Doll/].findIndex(r=>r.test(name))
 return match<0?(f*3+id)%12:match
}
function stalk(e,a,v,d){
 let t=run.time+e.phase
 switch(e.type){
 case 0:a+=sin(t*5)*.9;break
 case 1:v*=sin(t*6)>0?1.5:.35;break
 case 2:if(e.cd<.4)v*=.1;break
 case 3:break // Hounds pursue at their normal pace throughout the attack.
 case 4:a+=sin(t*3)*1.1;break
 case 5:a+=d<110?1.55:.35;break
 case 6:v*=1+.58*sin(t*12);break
 case 7:a+=.72*cos(t*2);break
 case 8:v*=.18;break
 case 9:v*=.68;break
 case 10:if(d<95)a=angle(hero,e);break
 case 11:a+=Math.sign(sin(t*3))*.77
 }
 return [a,v]
}


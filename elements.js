// The 26 mixed elements: what makes them, how they look, and what their four powers do.
// Everything here is plain data. game.js has one piece of code per `k` (kind of power) that reads it.
//   mix  = the two elements that make it      pal = seven colours, brightest to darkest
//   k: shot cone ray line ring strike field buff rush blink yank push hole wave twist stop dragon rewind random
//   dmg = damage per hit, cd = seconds to recharge, r = distance the bot uses it from, air = works while jumping
//   fx: burn / pois / slow / freeze / trap (seconds, or 1) put on whoever is hit.  also = extra powers fired `wait` seconds later
//   The fourth power of every element is its big one: it cannot be blocked, and hits do not interrupt it.
const MIXES={
 lava:{name:'Lava',mix:['earth','fire'],sub:'Melts the ground',pal:['#fff3b8','#ffd23f','#ff9a1c','#f0561a','#b32c12','#5a2018','#2c1816'],p:[
  {k:'shot',n:'Lava Bomb',t:'Lob a blob that bursts into a burning puddle.',cd:3.6,dmg:8,shape:'rock',sp:620,arc:1,size:1.3,boom:85,up:230,fx:{burn:2},leave:{r:75,time:3,dps:5,fx:{burn:.8}},air:1},
  {k:'line',n:'Magma Crack',t:'The ground splits open and lava spikes shoot up.',cd:6.5,dmg:12,shape:'spike',num:10,up:480,fx:{burn:2.5}},
  {k:'buff',n:'Molten Skin',t:'You take half damage, and anyone who hits you gets burned.',cd:16,time:7,armor:.5,thorns:{burn:2.5}},
  {k:'wave',n:'Lava Wave',t:'A giant wave of lava crosses the whole island.',cd:45,dmg:30,fx:{burn:4}}]},
 nature:{name:'Nature',mix:['earth','water'],sub:'Vines and healing',pal:['#f4ffd0','#cdf07a','#8fd64a','#55b03a','#35832f','#6e4a2c','#4a3020'],p:[
  {k:'shot',n:'Seed Shot',t:'Three seeds that spread out.',cd:3,dmg:4,shape:'shard',num:3,spread:.2,sp:880,k2:120,air:1},
  {k:'strike',n:'Vine Trap',t:'Vines burst out under them and hold them still.',cd:9,dmg:5,look:'up',shape:'spike',size:.6,rad:75,delay:.55,fx:{freeze:1.5}},
  {k:'field',n:'Healing Bloom',t:'A flower circle that heals you while you stand in it.',cd:17,at:'self',rad:95,time:5,heal:6,shape:'flower'},
  {k:'strike',n:'World Tree',t:'A giant tree explodes out of the ground.',cd:42,dmg:32,look:'rise',shape:'tree',rad:165,delay:1.15,track:1,up:1050,big:1}]},
 sand:{name:'Sand',mix:['earth','air'],sub:'Slows and sinks',pal:['#fff6dc','#fbe3a8','#efc774','#d9a54e','#b98338','#8f622a','#6b4a22'],p:[
  {k:'cone',n:'Sand Blast',t:'Spray sand in their face. It slows them.',cd:5,dmg:2,range:270,half:.5,time:.8,fx:{slow:2.5},push:260},
  {k:'field',n:'Quicksand',t:'The ground swallows their feet. Slow and hard to leave.',cd:9,at:'foe',rad:120,time:4.5,dps:5,pull:170,fx:{slow:.6}},
  {k:'rush',n:'Dune Slide',t:'Slide right through them and knock them up.',cd:6,dmg:9,up:420,fx:{slow:1.5},air:1},
  {k:'twist',n:'Sandstorm',t:'A huge desert tornado hunts them down.',cd:45,scale:1.25,fx:{slow:3}}]},
 steam:{name:'Steam',mix:['fire','water'],sub:'Hot blasts',pal:['#ffffff','#f3f6f8','#dfe7ec','#c6d2da','#aebcc7','#98a7b4','#83929f'],p:[
  {k:'shot',n:'Hot Puff',t:'A big slow cloud that goes through everything.',cd:3.5,dmg:4,shape:'cloud',sp:380,size:1.9,wide:62,pierce:.4,life:1.9,fx:{burn:1.2},air:1},
  {k:'strike',n:'Geyser',t:'Boiling water blasts them into the sky.',cd:7,dmg:11,look:'geyser',rad:78,delay:.6,up:760,fx:{burn:2}},
  {k:'cone',n:'Steam Jet',t:'A roaring jet that shoves them far away.',cd:7,dmg:2.2,range:300,half:.38,time:1,push:620,fx:{burn:1}},
  {k:'ring',n:'Boiler Burst',t:'You explode with steam three times. Each blast is bigger.',cd:38,dmg:15,num:3,gap:.45,rad:560,ball:1,up:560,k2:420,fx:{burn:3}}]},
 lightning:{name:'Lightning',mix:['fire','air'],sub:'Instant zaps',pal:['#ffffff','#fffbd0','#fff06a','#ffd92e','#8fd0ff','#4a8fff','#3056c8'],p:[
  {k:'ray',n:'Bolt',t:'Hits the instant you press it.',cd:2.8,dmg:7,time:.16,w:9,stun:.55,zig:1,air:1},
  {k:'strike',n:'Thunder',t:'Three bolts from the sky, one after another.',cd:8,dmg:6,look:'bolt',num:3,gap:.32,rad:62,delay:.5,lead:.3,stun:.5},
  {k:'blink',n:'Flash Step',t:'Turn into lightning and land behind them.',cd:7,dmg:8,up:600},
  {k:'strike',n:'Thunderstorm',t:'The whole sky attacks. Sixteen bolts chase them.',cd:44,dmg:4.5,look:'bolt',num:16,gap:.17,rad:75,delay:.42,scatter:110,stun:.35,big:1,aimed:3}]},
 ice:{name:'Ice',mix:['water','air'],sub:'Freezes solid',pal:['#ffffff','#e6fbff','#bfeefb','#8fdcf5','#5fbfe8','#3f97d2','#2f6fb0'],p:[
  {k:'shot',n:'Ice Shards',t:'Three quick shards in a row. They slow.',cd:3,dmg:3,shape:'shard',num:3,gap:.11,sp:1050,fx:{slow:1.5},air:1},
  {k:'line',n:'Ice Spikes',t:'Spikes race along the floor and freeze them solid.',cd:8,dmg:9,shape:'spike',num:10,fx:{freeze:1.3}},
  {k:'cone',n:'Blizzard',t:'Freezing breath. Stay in it and you turn to ice.',cd:9,dmg:1.6,range:250,half:.5,time:1.1,fx:{slow:2},last:{freeze:1.2}},
  {k:'strike',n:'Iceberg',t:'Drops an entire iceberg on them.',cd:45,dmg:34,look:'fall',shape:'berg',size:1,rad:205,delay:1.6,track:1,up:600,fx:{slow:4},big:1}]},
 metal:{name:'Metal',mix:['earth','lava'],sub:'Heavy hits',pal:['#ffffff','#e3e9ee','#bcc7d0','#93a1ad','#6d7a87','#4d5863','#363e47'],p:[
  {k:'shot',n:'Cannonball',t:'Slow, round and very heavy.',cd:4,dmg:11,shape:'orb',sp:700,size:1.5,wide:16,k2:420,up:240,air:1},
  {k:'shot',n:'Saw Blade',t:'Flies out, then comes back. It cuts both ways.',cd:6,dmg:6,shape:'gear',sp:820,size:1.5,ret:.5,pierce:.35,wide:20,spin:16},
  {k:'buff',n:'Iron Skin',t:'You turn to steel. You take a lot less damage.',cd:17,time:7,armor:.65,speed:.9},
  {k:'strike',n:'Sword Rain',t:'Swords fall everywhere, then one the size of a house.',cd:45,dmg:6,look:'fall',shape:'sword',size:.55,num:9,gap:.14,rad:60,delay:.6,scatter:150,big:1,aimed:3,also:[{wait:1.5,k:'strike',dmg:24,look:'fall',shape:'sword',size:2.1,rad:150,delay:.95,track:1,up:900}]}]},
 crystal:{name:'Crystal',mix:['earth','ice'],sub:'Sharp and shiny',pal:['#ffffff','#fbe0ff','#f0a8ff','#d777f5','#ad4fe0','#7f38b8','#57288a'],p:[
  {k:'shot',n:'Shard Fan',t:'Five crystals in a wide fan.',cd:3.6,dmg:3.5,shape:'shard',num:5,spread:.16,sp:940,air:1},
  {k:'line',n:'Crystal Path',t:'A row of crystals grows toward them.',cd:6.5,dmg:12,shape:'crystal',num:9,up:560},
  {k:'buff',n:'Mirror',t:'Shots bounce off you and go back at them.',cd:14,time:5,reflect:1,armor:.25},
  {k:'ray',n:'Prism Cannon',t:'A crystal beam so wide it is hard to miss.',cd:42,dmg:3.2,time:2.2,w:42,tick:.17,last:{dmg:9,up:700},big:1}]},
 plasma:{name:'Plasma',mix:['lightning','fire'],sub:'Electric fire',pal:['#ffffff','#ffd9f7','#ff8de6','#e84bd6','#9a3df0','#5a35e0','#33208f'],p:[
  {k:'shot',n:'Plasma Ball',t:'It follows them around.',cd:3.8,dmg:8,shape:'orb',sp:540,size:1.1,home:2.6,life:2.4,fx:{burn:1.5},air:1},
  {k:'yank',n:'Plasma Rope',t:'Grab them from far away and shock them.',cd:7,dmg:7,range:450,fx:{burn:2}},
  {k:'buff',n:'Overload',t:'Everything you do hits harder and you run faster.',cd:19,time:8,speed:1.35,power:1.3},
  {k:'ray',n:'Plasma Cannon',t:'Charge up and fire a beam as thick as you are.',cd:45,dmg:3.4,time:2.3,w:46,tick:.17,last:{dmg:10,up:760},fx:{burn:2},big:1}]},
 storm:{name:'Storm',mix:['lightning','water'],sub:'Wind, rain, thunder',pal:['#ffffff','#d5e4f2','#9fbdd8','#6c93ba','#4a6d9a','#35507a','#263a5c'],p:[
  {k:'shot',n:'Rain Darts',t:'Four fast drops in a row.',cd:3,dmg:2.8,shape:'shard',num:4,gap:.08,sp:1100,size:.8,air:1},
  {k:'push',n:'Squall',t:'A wall of wind throws them back.',cd:6,dmg:6,range:320,up:320,k2:820},
  {k:'field',n:'Thundercloud',t:'A cloud over their head that keeps zapping.',cd:10,at:'foe',rad:120,time:3.5,follow:120,zap:{dmg:5,gap:.7}},
  {k:'twist',n:'Hurricane',t:'A black tornado full of lightning.',cd:46,scale:1.3,zap:{dmg:3,gap:.5}}]},
 poison:{name:'Poison',mix:['nature','steam'],sub:'Slow and nasty',pal:['#f4ffb8','#d4f24a','#a4d820','#74b01c','#7a3fa8','#57298a','#361a5c'],p:[
  {k:'shot',n:'Toxic Spit',t:'Splashes into a poison puddle.',cd:3.2,dmg:5,shape:'orb',sp:760,fx:{pois:3},leave:{r:70,time:3,dps:4,fx:{pois:1}},air:1},
  {k:'field',n:'Gas Cloud',t:'A big cloud of poison around them.',cd:9,at:'foe',rad:150,time:5,dps:4,fx:{pois:1.5,slow:.4}},
  {k:'rush',n:'Snake Bite',t:'Lunge like a snake. The poison lasts a long time.',cd:7,dmg:6,fx:{pois:6},stun:.6,air:1},
  {k:'shot',n:'Plague',t:'Eight glowing skulls chase them down.',cd:43,dmg:5,shape:'skull',num:8,gap:.13,sp:400,home:2.9,life:4,size:1.3,fan:1.2,fx:{pois:4},big:1}]},
 blossom:null,
 candy:{name:'Candy',mix:['nature','crystal'],sub:'Sweet and sticky',pal:['#ffffff','#ffd3ea','#ff8fc7','#ff4fa3','#5fd8f0','#ffe04a','#9a5cf0'],p:[
  {k:'shot',n:'Gumballs',t:'Three bouncy gumballs.',cd:3.2,dmg:4.5,shape:'candy',num:3,spread:.13,sp:640,bounce:1,life:2.6,size:1.1,air:1},
  {k:'field',n:'Syrup',t:'A sticky puddle. They can barely walk.',cd:9,at:'foe',rad:135,time:5,dps:3,fx:{slow:.7}},
  {k:'buff',n:'Sugar Rush',t:'You run super fast and heal a little.',cd:17,time:6,speed:1.55,heal:2.5},
  {k:'strike',n:'Jawbreaker',t:'A candy ball bigger than a house lands on them.',cd:44,dmg:33,look:'fall',shape:'candy',size:9,rad:200,delay:1.6,track:1,up:900,big:1,also:[{wait:1.75,k:'shot',num:7,dmg:3,shape:'candy',spread:.9,sp:420,bounce:1,life:2,size:1.1,from:'mark'}]}]},
 magnet:{name:'Magnet',mix:['metal','lightning'],sub:'Push and pull',pal:['#ffffff','#ffc9c9','#ff6a6a','#e02f3a','#3f6fe8','#2c479f','#46505c'],p:[
  {k:'shot',n:'Scrap Shot',t:'Bits of metal that curve toward them.',cd:3,dmg:3.4,shape:'gear',num:3,gap:.1,sp:780,home:1.8,size:.8,spin:14,air:1},
  {k:'yank',n:'Pull',t:'Drag them right up to your fist.',cd:6,dmg:5,range:520},
  {k:'push',n:'Repel',t:'Blast them away and send their shots back.',cd:6,dmg:7,range:300,up:300,k2:900},
  {k:'hole',n:'Junk Crusher',t:'A ball of scrap drags them in and crushes them.',cd:44,dmg:2.4,boomDmg:20,time:3,rad:85,shape:'scrap',pull:430,big:1}]},
 sound:{name:'Sound',mix:['metal','air'],sub:'Loud and proud',pal:['#ffffff','#d8fff4','#7df5d8','#2fdcc0','#ff5fa8','#7a4cf0','#3a2a8a'],p:[
  {k:'shot',n:'Notes',t:'Three music notes that weave through the air.',cd:3,dmg:4,shape:'note',num:3,gap:.14,sp:640,weave:1,home:1,size:1.2,air:1},
  {k:'cone',n:'Shout',t:'Yell so loud they fly backward.',cd:6,dmg:2,range:290,half:.6,time:.6,push:780,stun:.6},
  {k:'ring',n:'Beat Drop',t:'Stomp. The shock goes all around you. Jump it.',cd:7,dmg:10,rad:330,up:480},
  {k:'ring',n:'Mega Concert',t:'Six giant beats, each one louder than the last.',cd:42,dmg:7,num:6,gap:.42,rad:620,ball:1,up:300,k2:160,big:1,also:[{wait:.3,k:'shot',num:8,gap:.25,dmg:3,shape:'note',sp:560,home:2.4,weave:1,size:1.5,fan:1,life:2.6}]}]},
 light:{name:'Light',mix:['lightning','crystal'],sub:'Fast and holy',pal:['#ffffff','#fffdf0','#fff6c8','#ffeb94','#ffdc5c','#f5c23a','#d99c20'],p:[
  {k:'ray',n:'Laser',t:'A thin, quick beam.',cd:2.6,dmg:3.4,time:.4,tick:.18,w:7,air:1},
  {k:'strike',n:'Light Swords',t:'Four glowing swords stab down around them.',cd:8,dmg:5,look:'fall',shape:'sword',size:.6,num:4,gap:.15,rad:62,delay:.5,scatter:45},
  {k:'blink',n:'Light Speed',t:'Too fast to see. You strike from behind.',cd:6.5,dmg:8,up:620},
  {k:'field',n:'Heaven Beam',t:'A pillar of light from the sky that follows them.',cd:44,at:'foe',rad:105,time:4,follow:215,pillar:1,hit:{dmg:4.2,gap:.35},big:1}]},
 shadow:{name:'Shadow',mix:['steam','earth'],sub:'Sneaky',pal:['#cdb6ff','#8d6be0','#5a3fa8','#3a2878','#261a52','#171034','#0c081c'],p:[
  {k:'shot',n:'Dark Claw',t:'Two claw slashes that cross.',cd:2.8,dmg:4,shape:'blade',num:2,gap:.1,sp:1000,size:1,wide:14,tilt:1,air:1},
  {k:'strike',n:'Shadow Hands',t:'Hands reach out of the floor and hold them.',cd:9,dmg:6,look:'up',shape:'hand',size:1,rad:78,delay:.5,fx:{freeze:1.4}},
  {k:'blink',n:'Shadow Step',t:'Sink into the ground and come up behind them.',cd:6,dmg:9,up:580},
  {k:'shot',n:'Nightfall',t:'It goes dark, then blades fly in from every side.',cd:43,dmg:3.6,shape:'blade',num:14,gap:.13,sp:760,around:330,size:1.2,wide:16,dark:1,big:1,up:90}]},
 gravity:{name:'Gravity',mix:['magnet','earth'],sub:'Up is down',pal:['#ffffff','#e2d4ff','#b69af5','#8462dc','#5b3fb8','#3d2a85','#271b58'],p:[
  {k:'shot',n:'Heavy Orb',t:'Slow orb that drags them toward it.',cd:4,dmg:9,shape:'orb',sp:420,size:1.5,wide:18,suck:260,life:2.3,air:1},
  {k:'strike',n:'Float',t:'They lose all their weight and drift up, helpless.',cd:10,dmg:3,look:'geyser',rad:85,delay:.5,fx:{trap:1}},
  {k:'strike',n:'Slam Down',t:'Gravity goes crazy on them, even in the air.',cd:7,dmg:12,look:'press',rad:110,delay:.45,down:1},
  {k:'strike',n:'Meteor',t:'Pull a rock down from space.',cd:45,dmg:35,look:'fall',shape:'rock',size:8,rad:215,delay:1.7,track:1,up:1000,fx:{burn:3},big:1}]},
 ghost:{name:'Ghost',mix:['shadow','air'],sub:'Hard to see',pal:['#ffffff','#e8fff6','#c4f7e4','#98e8d0','#6fcfc0','#4fa9a8','#3c7f88'],p:[
  {k:'shot',n:'Spook',t:'A little ghost that follows them.',cd:3.4,dmg:7,shape:'ghost',sp:460,home:3,life:3,size:1.3,air:1},
  {k:'cone',n:'BOO!',t:'Scare them stiff.',cd:8,dmg:3,range:210,half:.7,time:.35,fx:{slow:2.5},last:{freeze:1}},
  {k:'buff',n:'Vanish',t:'You go nearly invisible and shots pass through you.',cd:15,time:5,ghost:1,speed:1.25},
  {k:'shot',n:'Haunted',t:'Ten ghosts come out to play.',cd:43,dmg:4.2,shape:'ghost',num:10,gap:.12,sp:430,home:3.1,life:4.2,size:1.5,fan:1.4,fx:{slow:1},big:1}]},
 frostfire:{name:'Frostfire',mix:['ice','fire'],sub:'Burns and freezes',pal:['#ffffff','#d5fbff','#7feaff','#2fc0ff','#2a78ff','#3b45d8','#2a2490'],p:[
  {k:'shot',n:'Twin Fire',t:'One burns, one slows.',cd:2.8,dmg:4.5,shape:'flame',num:2,gap:.12,sp:900,fx:{burn:1.8,slow:1.2},air:1},
  {k:'cone',n:'Blue Flames',t:'A blue flamethrower.',cd:7,dmg:2.4,range:240,half:.45,time:1,fx:{burn:2,slow:1}},
  {k:'rush',n:'Cold Rush',t:'Crash through them and leave them frozen.',cd:8,dmg:7,fx:{freeze:1.2},air:1},
  {k:'strike',n:'Blue Star',t:'A burning cold star falls and freezes what is left.',cd:46,dmg:32,look:'fall',shape:'orb',size:8.5,rad:215,delay:1.7,track:1,fx:{burn:4,freeze:1.4},big:1}]},
 star:{name:'Star',mix:['light','plasma'],sub:'Make a wish',pal:['#ffffff','#fff8d6','#ffe98a','#ffcf4a','#ff9ad5','#b98cff','#6f7bff'],p:[
  {k:'shot',n:'Star Fan',t:'Four spinning stars.',cd:3,dmg:3.8,shape:'star',num:4,spread:.14,sp:900,size:1,spin:12,air:1},
  {k:'strike',n:'Shooting Star',t:'A quick star drops right on them.',cd:6.5,dmg:12,look:'fall',shape:'star',size:2,rad:85,delay:.62,up:480},
  {k:'blink',n:'Twinkle',t:'Blink out and strike from behind.',cd:7,dmg:8,up:600},
  {k:'strike',n:'Meteor Shower',t:'A sky full of falling stars.',cd:45,dmg:7,look:'fall',shape:'star',size:2,num:16,gap:.17,rad:88,delay:.7,scatter:170,aimed:3,up:260,big:1}]},
 time:{name:'Time',mix:['sand','light'],sub:'Stops the clock',pal:['#ffffff','#fff3cf','#ffdc8a','#e8b04a','#4fd6c8','#2b9a98','#1f5f68'],p:[
  {k:'shot',n:'Clock Hand',t:'Spins out and comes back to you.',cd:4,dmg:6,shape:'blade',sp:820,ret:.5,pierce:.35,size:1.4,wide:20,spin:18,air:1},
  {k:'field',n:'Slow Zone',t:'Time crawls inside the circle.',cd:9,at:'foe',rad:150,time:4.5,dps:4,shape:'clock',fx:{slow:.7}},
  {k:'rewind',n:'Rewind',t:'Go back 3 seconds. You get back some of the health you lost.',cd:16,heal:34},
  {k:'stop',n:'Time Stop',t:'Everything freezes except you. Go wild.',cd:46,dmg:18,time:2.6,big:1}]},
 space:{name:'Space',mix:['gravity','star'],sub:'Planets and comets',pal:['#ffffff','#cfe0ff','#8fb0ff','#5f74f0','#6a3fd8','#36248f','#161040'],p:[
  {k:'shot',n:'Comet',t:'It curves toward them and leaves a long tail.',cd:3.4,dmg:8,shape:'rock',sp:680,home:1.9,size:1.1,life:2,boom:60,air:1},
  {k:'buff',n:'Asteroids',t:'Rocks circle you and smack anyone who gets close.',cd:14,time:7,orbit:{shape:'rock',num:4,rad:85,dmg:5}},
  {k:'blink',n:'Wormhole',t:'Step through a hole in space.',cd:7,dmg:9,up:600},
  {k:'strike',n:'Planet Crash',t:'You drop a PLANET on them.',cd:50,dmg:38,look:'fall',shape:'planet',size:1,rad:260,delay:2.1,track:1,up:1100,big:1}]},
 void:{name:'Void',mix:['shadow','gravity'],sub:'Eats everything',pal:['#ffffff','#e6b8ff','#b04df0','#6a1fb8','#2b0f52','#150828','#08040f'],p:[
  {k:'shot',n:'Void Orb',t:'Sucks them in while it flies by.',cd:3.6,dmg:7,shape:'orb',sp:480,size:1.3,suck:300,life:2.2,wide:14,air:1},
  {k:'line',n:'Rift',t:'A crack to nowhere rips across the floor.',cd:7,dmg:12,shape:'crystal',num:12,up:520,fx:{slow:1}},
  {k:'yank',n:'Swallow',t:'The void grabs them and spits them out next to you.',cd:7,dmg:9,range:480},
  {k:'hole',n:'Black Hole',t:'A black hole opens. Nothing gets away.',cd:47,dmg:2.6,boomDmg:22,time:3.4,rad:100,shape:'hole',pull:520,dark:1,big:1}]},
 rainbow:{name:'Rainbow',mix:['light','storm'],sub:'Every colour at once',pal:['#ffffff','#ff5a5a','#ff9d3a','#ffe54a','#5fe06a','#4aa8ff','#a86bff'],p:[
  {k:'shot',n:'Color Shots',t:'Seven quick shots, one for each colour.',cd:4,dmg:1.9,shape:'candy',num:7,gap:.06,sp:1000,size:.75,air:1},
  {k:'rush',n:'Rainbow Slide',t:'Slide through them on a rainbow.',cd:6,dmg:10,up:460,air:1},
  {k:'field',n:'Pot of Gold',t:'Stand in the light to heal.',cd:17,at:'self',rad:95,time:4.5,heal:7},
  {k:'ray',n:'Rainbow Cannon',t:'All seven colours in one gigantic beam.',cd:46,dmg:3.5,time:2.5,w:52,tick:.17,last:{dmg:10,up:800},bands:1,big:1}]},
 dragon:{name:'Dragon',mix:['lava','plasma'],sub:'ROAR',pal:['#fff7c2','#ffd84a','#ff8f1f','#e83a1c','#a3141f','#5f0f24','#2c0a18'],p:[
  {k:'shot',n:'Triple Flame',t:'Three fireballs side by side.',cd:3.2,dmg:4.5,shape:'flame',num:3,spread:.11,sp:880,size:1.2,fx:{burn:1.6},air:1},
  {k:'cone',n:'Dragon Breath',t:'Long, wide and very hot.',cd:7.5,dmg:2.5,range:310,half:.5,time:1.1,fx:{burn:2.5}},
  {k:'rush',n:'Dragon Claw',t:'Fly at them and rip them into the air.',cd:7,dmg:11,up:640,fx:{burn:1.5},air:1},
  {k:'dragon',n:'Call the Dragon',t:'A real dragon flies in and burns the place down.',cd:50,dmg:3,time:6,fx:{burn:2.5},big:1}]},
 chaos:{name:'Chaos',mix:['void','star'],sub:'Nobody knows',pal:['#ffffff','#ff4fd8','#3affd0','#ffe23a','#ff3a3a','#7a2cff','#120820'],p:[
  {k:'random',n:'Wild Shot',t:'A random first power from any element.',cd:2.4,slot:0,r:[130,850],air:1},
  {k:'random',n:'Wild Card',t:'A random second power from any element.',cd:6,slot:1,r:[60,500]},
  {k:'random',n:'Wild Trick',t:'A random third power from any element.',cd:6,slot:2,r:[60,450]},
  {k:'hole',n:'Big Bang',t:'The universe shrinks to a dot. Then it goes off.',cd:52,dmg:2.2,boomDmg:36,time:3,rad:70,shape:'orb',pull:560,dark:1,bang:1,big:1}]}
};
delete MIXES.blossom;
// which body animation each kind of power uses, and when in it the power goes off
const KINDS={shot:['fireball',.2,[130,850]],cone:['breath',.28,[50,240]],ray:['fireball',.2,[100,700]],line:['spikes',.27,[120,480]],ring:['spikes',.27,[0,260]],strike:['gust',.24,[60,620]],field:['gust',.24,[0,450]],buff:['aura',.45,[0,900]],rush:['fireball',.1,[90,320]],
  blink:['step',.13,[150,520]],yank:['whip',.22,[140,440]],push:['gust',.24,[40,260]],hole:['tornado',.6,[80,560]],wave:['tsunami',.1,[0,900]],twist:['tornado',.05,[80,620]],stop:['mountain',.75,[0,360]],dragon:['mountain',.9,[0,900]],rewind:['aura',.3,[0,900]],random:['fireball',.2,[100,600]]};
if(typeof module!=='undefined')module.exports={MIXES,KINDS};

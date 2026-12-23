// an old copy of the page (it asks for this file without a ?v= fingerprint): get the new page
if(typeof document!=='undefined'&&document.currentScript&&!/\?v=/.test(document.currentScript.src)&&!/[?&]r=/.test(location.search))location.replace(location.pathname+'?r='+Date.now()+location.hash);
// The 27 mixed elements: what makes them, how they look, and what their four powers are called.
// Plain data only. What each power does is in powers.js, one piece of code per power, and no two share an idea.
//   mix = the two elements that make it     pal = seven colours, brightest to darkest
//   n name, t what it does, cd seconds to recharge, r distances the bot uses it from, air = works while jumping
//   The fourth power of every element is its big one: it cannot be blocked, and hits do not interrupt it.
const MIXES={
 lava:{name:'Lava',mix:['earth','fire'],sub:'The floor is lava',pal:['#fff3b8','#ffd23f','#ff9a1c','#f0561a','#b32c12','#5a2018','#2c1816'],p:[
  {n:'Magma Fist',t:'Your arm turns into a giant lava fist that stretches way out.',cd:4,r:[60,270]},
  {n:'Hot Feet',t:'Everywhere you walk catches fire behind you.',cd:12,r:[60,500]},
  {n:'Volcano',t:'A volcano pops up where you look and spits lava and rocks. Dodge!',cd:14,r:[0,600]},
  {n:'Floor Is Lava',t:'The whole map turns to lava! Only the stone islands are safe.',cd:45,r:[0,900]}]},
 nature:{name:'Nature',mix:['earth','water'],sub:'Plants that fight',pal:['#f4ffd0','#cdf07a','#8fd64a','#55b03a','#35832f','#6e4a2c','#4a3020'],p:[
  {n:'Chomper',t:'Plant a flytrap. It bites anyone who walks too close.',cd:7,r:[40,300]},
  {n:'Vine Swing',t:'Swing way across the map on a vine and kick them on the way.',cd:7,r:[120,760],air:1},
  {n:'Grabby Vine',t:'A vine dives in and out of the ground, grabs them and drags them back to you.',cd:9,r:[80,640]},
  {n:'Tree Giant',t:'A tree wakes up, walks over and stomps them.',cd:44,r:[80,700]}]},
 sand:{name:'Sand',mix:['earth','air'],sub:'Things in the desert',pal:['#fff6dc','#fbe3a8','#efc774','#d9a54e','#b98338','#8f622a','#6b4a22'],p:[
  {n:'Sand Tornado',t:'It wobbles back and forth, sucks them up and spits them out.',cd:7,r:[60,560]},
  {n:'Burrow',t:'Dive under the sand, dig to them and pop out punching.',cd:8,r:[120,480]},
  {n:'Quicksand',t:'A huge pit. They slowly sink, and they have to jump to get out.',cd:12,r:[0,620]},
  {n:'Sandworm',t:'A giant worm grabs them, drags them in and out of the ground, then drops them from way up.',cd:46,r:[0,700]}]},
 steam:{name:'Steam',mix:['fire','water'],sub:'Full steam ahead',pal:['#ffffff','#f3f6f8','#dfe7ec','#c6d2da','#aebcc7','#98a7b4','#83929f'],p:[
  {n:'Kettle',t:'Throw a kettle. It hops, whistles, then BOOM.',cd:5,r:[120,420],air:1},
  {n:'Popcorn',t:'Throw corn all around them. Pop. Pop. POP POP POP!',cd:7,r:[60,480]},
  {n:'Jet Boots',t:'Fly! Steam from your boots burns anyone below.',cd:14,r:[0,300]},
  {n:'Steam Train',t:'Choo choo! A real train runs them over.',cd:45,r:[0,800]}]},
 lightning:{name:'Lightning',mix:['fire','air'],sub:'Too fast',pal:['#ffffff','#fffbd0','#fff06a','#ffd92e','#8fd0ff','#4a8fff','#3056c8'],p:[
  {n:'Zap',t:'Hits the moment you press it.',cd:2.8,r:[60,650],air:1},
  {n:'Thunder Fists',t:'Your next four punches each blast them with electricity.',cd:12,r:[0,200]},
  {n:'Zigzag',t:'Turn into a bolt and bounce back and forth through them.',cd:8,r:[80,420],air:1},
  {n:'Big Storm',t:'Black clouds roll in and lightning keeps chasing them.',cd:44,r:[0,800]}]},
 ice:{name:'Ice',mix:['water','air'],sub:'Slip and slide',pal:['#ffffff','#e6fbff','#bfeefb','#8fdcf5','#5fbfe8','#3f97d2','#2f6fb0'],p:[
  {n:'Penguin',t:'A penguin belly-slides at them and trips them.',cd:3.4,r:[100,600]},
  {n:'Ice Rink',t:'The floor turns to ice. They slip, you skate fast.',cd:14,r:[60,420]},
  {n:'Ice Block',t:'Freeze them in a block, then kick it across the map.',cd:9,r:[0,190]},
  {n:'Snow Globe',t:'Trap them in a giant snow globe, shake it, smash it.',cd:45,r:[0,650]}]},
 metal:{name:'Metal',mix:['earth','lava'],sub:'Heavy stuff',pal:['#ffffff','#e3e9ee','#bcc7d0','#93a1ad','#6d7a87','#4d5863','#363e47'],p:[
  {n:'Saw Blade',t:'Flies out, then comes back. It cuts both ways.',cd:5,r:[100,480],air:1},
  {n:'Anvil',t:'Squash them flat like a cartoon.',cd:8,r:[40,520]},
  {n:'Steel Ball',t:'Curl up into a steel ball and roll right over them.',cd:13,r:[60,700]},
  {n:'Giant Sword',t:'Swing a sword as long as the map. Jump it or get hit.',cd:44,r:[0,480]}]},
 crystal:{name:'Crystal',mix:['earth','ice'],sub:'Shiny and sharp',pal:['#ffffff','#fbe0ff','#f0a8ff','#d777f5','#ad4fe0','#7f38b8','#57288a'],p:[
  {n:'Dominoes',t:'Each one is bigger than the last. The bigger the one that lands on them, the more it hurts.',cd:4,r:[50,640]},
  {n:'Crystal Cage',t:'Crystals grow around them. Touching the walls hurts.',cd:11,r:[40,520]},
  {n:'Mirror Maze',t:'Mirrors trap them, and you are in every one. They have to punch a mirror to get out.',cd:13,r:[0,520]},
  {n:'Geode',t:'Two giant rock halves slam shut on them.',cd:45,r:[0,650]}]},
 robot:{name:'Robot',mix:['metal','lightning'],sub:'Beep boop',pal:['#ffffff','#ffd84a','#ff9d1c','#8fa3b8','#5b6d82','#39475a','#1fe0ff'],p:[
  {n:'Conveyor Belt',t:'The floor carries them to you and throws them off the end.',cd:7,r:[90,520]},
  {n:'Laser Fence',t:'Two towers with lasers between them. Don’t cross.',cd:10,r:[80,480]},
  {n:'Reboot',t:'All your other powers recharge right now.',cd:24,r:[0,900]},
  {n:'Mech Suit',t:'A giant mech builds itself around you. Your moves turn into Laser Eyes, Rocket Stomp, Missiles and Mega Laser.',cd:50,r:[0,520]}]},
 ocean:{name:'Ocean',mix:['water','sand'],sub:'Sea animals',pal:['#ffffff','#c9fff2','#7df0e0','#2fc4c4','#1f8fb0','#1d5f96','#163a6b'],p:[
  {n:'Deep Sea',t:'The whole map turns into the sea floor. You swim super fast and they get slow.',cd:19,r:[0,900]},
  {n:'Jellyfish',t:'Twenty jellyfish swim all over the map and sting whoever bumps them.',cd:13,r:[0,900]},
  {n:'Giant Octopus',t:'It comes up where you look and smashes its tentacles down. Dodge the red lines!',cd:15,r:[0,620]},
  {n:'Whirlpool',t:'The whole map becomes a whirlpool that drags them to the middle. The middle hurts A LOT.',cd:48,r:[0,900]}]},
 storm:{name:'Storm',mix:['water','lightning'],sub:'Here comes thunder',pal:['#ffffff','#d2f6ff','#7fdcff','#38a8f5','#5c7196','#3b4a6e','#20283f'],p:[
  {n:'Thunder Clap',t:'Hold to charge, let go to CLAP. The longer you hold, the bigger the boom.',cd:7,r:[0,520]},
  {n:'Storm Orb',t:'Throw a ball of lightning. Press again to teleport to it with a boom.',cd:8,r:[120,640],air:1},
  {n:'Counter',t:'Get ready for one second. If they hit you, it misses, and you strike them back.',cd:9,r:[0,190]},
  {n:'Storm Eye',t:'A hurricane covers the map! Only the sunny circle is safe for them, and it moves.',cd:48,r:[0,900]}]},
 poison:{name:'Poison',mix:['nature','steam'],sub:'Gross and slimy',pal:['#f4ffb8','#d4f24a','#a4d820','#74b01c','#7a3fa8','#57298a','#361a5c'],p:[
  {n:'Slime Hat',t:'Throw slime that sticks to their head and keeps hurting.',cd:5,r:[100,520],air:1},
  {n:'Cobra',t:'A giant cobra rises behind you and bites over your head.',cd:7,r:[60,300]},
  {n:'Stink Cloud',t:'A smelly cloud follows them around. Keep running!',cd:12,r:[60,500]},
  {n:'King Slime',t:'A huge slime with a crown bounces on them.',cd:44,r:[60,700]}]},
 candy:{name:'Candy',mix:['nature','crystal'],sub:'Sweet and silly',pal:['#ffffff','#ffd3ea','#ff8fc7','#ff4fa3','#5fd8f0','#ffe04a','#9a5cf0'],p:[
  {n:'Gumballs',t:'Five huge gumballs. They get faster every bounce.',cd:6,r:[80,560],air:1},
  {n:'Gummy Bear',t:'Turn them into a gummy bear. They are slow and can only hop around.',cd:14,r:[0,560]},
  {n:'Sugar Rush',t:'You go SUPER fast and leave sprinkles everywhere.',cd:15,r:[150,900]},
  {n:'Sugar Spoon',t:'A giant spoon slowly buries them in sugar, then pats it down. Hard.',cd:46,r:[0,700]}]},
 magnet:{name:'Magnet',mix:['earth','metal'],sub:'Junkyard boss',pal:['#ffffff','#ffc9c9','#ff6a6a','#e02f3a','#3f6fe8','#2c479f','#46505c'],p:[
  {n:'Scrap Ring',t:'Junk circles you. Press again to shoot it all.',cd:8,r:[60,420]},
  {n:'Junk Ball',t:'Metal flies in from everywhere and squishes them.',cd:9,r:[60,560]},
  {n:'Giant Fridge',t:'They get stuck to it like a magnet. Then it spins!',cd:11,r:[60,520]},
  {n:'Wrecking Ball',t:'A giant wrecking ball swings back and forth.',cd:45,r:[0,600]}]},
 sound:{name:'Sound',mix:['metal','air'],sub:'Turn it up',pal:['#ffffff','#d8fff4','#7df5d8','#2fdcc0','#ff5fa8','#7a4cf0','#3a2a8a'],p:[
  {n:'Music Notes',t:'Notes that dance through the air and follow them.',cd:3.6,r:[120,700],air:1},
  {n:'Speaker',t:'Drop a huge speaker. Every beat shoves them far away.',cd:12,r:[40,480]},
  {n:'Megaphone',t:'Hold the button to blast them with sound. Let go to stop.',cd:9,r:[0,470]},
  {n:'Disco Floor',t:'The floor lights up in squares. Get off the bright ones!',cd:44,r:[0,900]}]},
 light:{name:'Light',mix:['lightning','crystal'],sub:'Bright and holy',pal:['#ffffff','#fffdf0','#fff6c8','#ffeb94','#ffdc5c','#f5c23a','#d99c20'],p:[
  {n:'Laser Line',t:'Draw a long line on the floor. Then the line explodes.',cd:5,r:[80,740]},
  {n:'Flash',t:'So bright they can’t see anything.',cd:12,r:[0,380]},
  {n:'Light Dash',t:'Turn into light and shoot forward. Hit them and they are stunned.',cd:7,r:[90,440],air:1},
  {n:'Sky Beams',t:'A ring of beams falls from the sky, spins and closes in. Slip out between them!',cd:46,r:[0,900]}]},
 shadow:{name:'Shadow',mix:['steam','earth'],sub:'In the dark',pal:['#cdb6ff','#8d6be0','#5a3fa8','#3a2878','#261a52','#171034','#0c081c'],p:[
  {n:'Shadow Clone',t:'A see-through copy of you. It runs around by itself, and does every punch and move you do.',cd:17,r:[0,700]},
  {n:'Shadow Link',t:'Chain them up. They get slow, then the chain blows up. Block the boom!',cd:12,r:[0,520]},
  {n:'Scythe',t:'Pull out a real scythe. Punch for slash, slash, spin, DASH.',cd:16,r:[0,420]},
  {n:'Dark Hand',t:'A giant hand grabs them and plays with them like a toy.',cd:48,r:[0,700]}]},
 gravity:{name:'Gravity',mix:['magnet','earth'],sub:'Up is down',pal:['#ffffff','#e2d4ff','#b69af5','#8462dc','#5b3fb8','#3d2a85','#271b58'],p:[
  {n:'Too Heavy',t:'They weigh a ton. No jumping, and they fall out of the air.',cd:6,r:[0,520]},
  {n:'Mind Grab',t:'Pick them up with your mind and throw them where you look.',cd:9,r:[0,460]},
  {n:'Seesaw',t:'A giant weight drops on the other end. WHEEE!',cd:10,r:[80,560]},
  {n:'Upside Down',t:'The whole world flips and they fall into the sky.',cd:46,r:[0,900]}]},
 ghost:{name:'Ghost',mix:['shadow','air'],sub:'Spooky tricks',pal:['#ffffff','#e8fff6','#c4f7e4','#98e8d0','#6fcfc0','#4fa9a8','#3c7f88'],p:[
  {n:'Boo!',t:'Scare them so bad they run away.',cd:7,r:[0,210]},
  {n:'Vanish',t:'Go invisible. Shots pass right through you.',cd:15,r:[0,900]},
  {n:'Mix Up',t:'Haunt them. Left is right and up is down.',cd:13,r:[0,520]},
  {n:'Ghost Ship',t:'A flying ship hooks them with its anchor and drags them all over.',cd:46,r:[0,900]}]},
 paper:{name:'Paper',mix:['nature','air'],sub:'Fold and fly',pal:['#ffffff','#fdf8ea','#f1e8d2','#ff6b5e','#4f8df0','#ffd14a','#c9bda2'],p:[
  {n:'Scissors',t:'Giant scissors go SNIP SNIP.',cd:4,r:[40,330]},
  {n:'Page Flip',t:'The ground turns like a page and slaps them down.',cd:7,r:[40,300]},
  {n:'Flat Fold',t:'Fold flat like paper. Nothing can hit you.',cd:9,r:[0,240]},
  {n:'1000 Cranes',t:'A river of paper birds swoops through them again and again.',cd:44,r:[0,900]}]},
 party:{name:'Party',mix:['candy','fire'],sub:'Boom, confetti',pal:['#ffffff','#ffe14a','#ff5d8f','#36c9ff','#6be06a','#a86bff','#ff8a2a'],p:[
  {n:'Confetti Gun',t:'A huge close-up blast. It knocks you back too.',cd:4.5,r:[0,150],air:1},
  {n:'Rocket Ride',t:'Ride a firework at them and jump off before it blows.',cd:8,r:[150,560]},
  {n:'Bouncy House',t:'The floor turns bouncy and they can’t stop bouncing.',cd:12,r:[0,460]},
  {n:'Blast Off',t:'Tie them to a giant firework. Up, up, up… BOOM.',cd:44,r:[0,700]}]},
 time:{name:'Time',mix:['sand','light'],sub:'Rule the clock',pal:['#ffffff','#fff3cf','#ffdc8a','#e8b04a','#4fd6c8','#2b9a98','#1f5f68'],p:[
  {n:'Snap Back',t:'Mark them. Two seconds later they snap back to that spot.',cd:6,r:[0,520]},
  {n:'Slow Dome',t:'Inside the dome, everything but you is super slow.',cd:14,r:[0,360]},
  {n:'Rewind',t:'Go back three seconds and get back lost health.',cd:17,r:[0,900],heal:1},
  {n:'Time Stop',t:'The world freezes. All your hits land at once after.',cd:47,r:[0,300]}]},
 space:{name:'Space',mix:['gravity','light'],sub:'Out of this world',pal:['#ffffff','#cfe0ff','#8fb0ff','#5f74f0','#6a3fd8','#36248f','#161040'],p:[
  {n:'Shrink Ray',t:'Make them tiny. Tiny people hit like tiny people.',cd:9,r:[60,520],air:1},
  {n:'Planet Ring',t:'A planet’s ring shrinks in and squeezes them. Jump over it!',cd:9,r:[0,700]},
  {n:'Meteor Dive',t:'Fly up out of sight, then crash down on them.',cd:10,r:[80,560]},
  {n:'Black Hole',t:'Stretches them like spaghetti. Nothing gets away.',cd:47,r:[60,700]}]},
 portal:{name:'Portal',mix:['shadow','gravity'],sub:'Think sideways',pal:['#ffffff','#ffd9a8','#ff9a3a','#4ab4ff','#2f6fe0','#5a2f9a','#160c2c'],p:[
  {n:'Portal Punch',t:'Punch into a portal. Fists come out all around them.',cd:4,r:[40,700]},
  {n:'Trapdoor',t:'They fall through the floor and drop out of the sky.',cd:9,r:[0,520]},
  {n:'Swap',t:'You trade places with them. Great near the edge.',cd:9,r:[120,700],air:1},
  {n:'Junk Door',t:'A giant door opens and EVERYTHING flies out.',cd:45,r:[80,800]}]},
 paint:{name:'Paint',mix:['candy','light'],sub:'Make a mess',pal:['#ffffff','#ff5a5a','#ff9d3a','#ffe54a','#5fe06a','#4aa8ff','#a86bff'],p:[
  {n:'Wet Paint',t:'Dump paint on them. Every step they take hurts, so they better stand still.',cd:6,r:[40,560]},
  {n:'Eraser',t:'A giant eraser wipes away their powers and shoves them.',cd:8,r:[0,300]},
  {n:'Doodle Wall',t:'Draw a wall. It’s really there.',cd:10,r:[120,520]},
  {n:'Rainbow Road',t:'Seven colored stripes slam down one by one. Each does something else.',cd:45,r:[0,900]}]},
 dragon:{name:'Dragon',mix:['lava','lightning'],sub:'ROAR',pal:['#fff7c2','#ffd84a','#ff8f1f','#e83a1c','#a3141f','#5f0f24','#2c0a18'],p:[
  {n:'Tail Slam',t:'Front flip! Your dragon tail smashes down after you.',cd:4.5,r:[0,210]},
  {n:'Claw Marks',t:'Three giant claw marks rip through the air on top of them.',cd:7,r:[40,560]},
  {n:'Dragon Egg',t:'Hatch a baby dragon. It flies around them and bites.',cd:16,r:[0,500]},
  {n:'Dragon Ride',t:'Jump on a real dragon and burn the place down.',cd:50,r:[0,900]}]},
 chaos:{name:'Chaos',mix:['portal','party'],sub:'Anything goes',pal:['#ffffff','#ff4fd8','#3affd0','#ffe23a','#ff3a3a','#7a2cff','#120820'],p:[
  {n:'Big Dice',t:'Roll a giant dice. A six is six explosions.',cd:5,r:[80,460]},
  {n:'Coin Flip',t:'Heads hurts them a lot. Tails hurts you a little.',cd:7,r:[0,900]},
  {n:'Chicken',t:'Turn them into a chicken. Bawk.',cd:15,r:[0,420]},
  {n:'Glitch',t:'The game breaks and they get thrown all over the place.',cd:46,r:[0,900]}]}
};
// elements from the first version that were swapped out: a saved unlock turns into the new one
const RENAMED={plasma:'robot',frostfire:'paper',star:'party',void:'portal',rainbow:'paint'};
if(typeof module!=='undefined')module.exports={MIXES,RENAMED};

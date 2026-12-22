// The battle maps: small floating islands. All share one flat arena shape; each has its own ground, emblem and scenery at the rim.
// Blocks are 10 units wide; the hero is about 11 blocks tall.
// Layout is the same from every side (four-way symmetry) so no corner has an advantage.
const MS=10,MW=196,MH=112,MY=34,MO=98; // block size, grid width, grid height, blocks below ground, centre offset
const MAPCOL={grass:'#7fae4a',grass2:'#96c257',dirt:'#b98f5f',soil:'#8a5a3c',rock:'#8c8794',rock2:'#726c7d',stone:'#c9c2b4',stone2:'#a9a195',dark:'#5f5a66',red:'#c8322b',red2:'#8f1f22',black:'#2b2730',gold:'#edbb45',
  wood:'#a8713f',wood2:'#7c4f2c',bark:'#5b3c30',pink:'#f3a5bd',pink2:'#e27a9d',white:'#fff3ee',water:'#3fa9cf',water2:'#8fdcf0',glow:'#fff0a6',ember:'#ff9a3c',rune:'#53e0d0',leaf:'#4f8b3b',paper:'#f4ead6',yellow:'#ffd84f',blue:'#6d7fe0'};
const SOFT=new Set(['tuft','flowerW','flowerY','flowerB','petal','water','water2','cloth','rope']);
Object.assign(MAPCOL,{tuft:'#6b9f3c',flowerW:'#ffffff',flowerY:MAPCOL.yellow,flowerB:MAPCOL.blue,petal:'#f7b9cb',cloth:'#c8322b',rope:'#f0dfb0'});
Object.assign(MAPCOL,{ash:'#4a4249',ash2:'#5a4f55',basalt:'#3a333b',crust:'#54302a',slab:'#7a6f74',slab2:'#5f555c',lava:'#ff6a1c',lava2:'#ffb52e',obsid:'#2a2433',obsid2:'#443a55',char:'#2f2628',emberbit:'#d4492a',
  snow:'#eef4fa',snow2:'#dbe7f3',packed:'#bfd0e0',frost:'#9db7cd',ice:'#8fd0ea',ice2:'#b9e6f5',ice3:'#5fa9d4',deepice:'#4c83b0',slate:'#66738a',slate2:'#525d73',pine:'#2f6a5a',pine2:'#3d7f69',cold:'#a8f0ff',icicle:'#c8ecfa',puff:'#ffffff',bloom:'#8fb4ff'});
for(const n of['emberbit','puff','bloom'])SOFT.add(n);
const SWAP={shrine:{},
  volcano:{grass:'ash',grass2:'ash2',dirt:'basalt',soil:'crust',rock:'obsid2',rock2:'obsid',stone:'slab',stone2:'slab2',dark:'obsid',gold:'lava2',rune:'lava',red2:'emberrow',red:'lava',leaf:'lava',tuft:'emberbit',flowerW:'emberbit',flowerY:'emberbit',flowerB:'emberbit'},
  frozen:{grass:'snow',grass2:'snow2',dirt:'packed',soil:'frost',rock:'slate',rock2:'slate2',stone:'ice2',stone2:'ice',dark:'deepice',gold:'cold',rune:'snow',red2:'ice3',red:'deepice',leaf:'icicle',tuft:'puff',flowerW:'bloom',flowerY:'puff',flowerB:'bloom'}};
MAPCOL.emberrow='#b5301e';
function buildMap(kind='shrine'){let swap=SWAP[kind];
  const names=[''],id={},part=new Uint8Array(MW*MH*MW),shade=new Float32Array(MW*MH*MW),solid=[0];
  const at=(x,y,z)=>x<-MO||z<-MO||y<-MY||x>=MW-MO||z>=MW-MO||y>=MH-MY?-1:(x+MO)+MW*((y+MY)+MH*(z+MO));
  const hash=(x,y,z)=>{const s=Math.sin(x*91.7+y*233.3+z*51.9)*43758.5453;return s-Math.floor(s)};
  const put=(x,y,z,p,s=1)=>{if(swap&&swap[p]){p=swap[p];if(p==='lava'||p==='lava2')s=1.5}x=Math.round(x);y=Math.round(y);z=Math.round(z);const i=at(x,y,z);if(i<0)return;let n=id[p];if(!n){n=id[p]=names.push(p)-1;solid.push(SOFT.has(p)?0:1)}part[i]=n;shade[i]=s*(.94+.12*hash(x,y,z))};
  const cut=(x,y,z)=>{const i=at(x,y,z);if(i>=0)part[i]=0},has=(x,y,z)=>{const i=at(x,y,z);return i>=0&&part[i]>0},name=(x,y,z)=>{const i=at(x,y,z);return i<0?'':names[part[i]]};
  const box=(x0,x1,y0,y1,z0,z1,f)=>{for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const r=typeof f==='function'?f(x,y,z):f;if(r)Array.isArray(r)?put(x,y,z,...r):put(x,y,z,r)}};
  let SX=0,SZ=0;const S=(cx,cz)=>{SX=Math.round(cx*.48);SZ=Math.round(cz*.48)}; // S pushes the next piece of scenery outward, to the rim of the bigger island
  const four=f=>{for(let k=0;k<4;k++){SX=SZ=0;f((x,z)=>(x+=SX,z+=SZ,k===0?[x,z]:k===1?[-z-1,x]:k===2?[-x-1,-z-1]:[z,-x-1]),k)}}; // run f for each quarter turn
  const {sin,cos,hypot,abs,floor,min,max}=Math;
  const edge=a=>86+2.2*sin(a*5+.6)+1.4*sin(a*9+2);
  // ---- the island: flat grass on soil on hanging rock, with an inlaid stone ring for the fight
  for(let z=-MO;z<MO;z++)for(let x=-MO;x<MO;x++){const px=x+.5,pz=z+.5,r=hypot(px,pz),a=Math.atan2(pz,px),R=edge(a);if(r>R)continue;
    const n=hash(floor(x/3),7,floor(z/3)),deep=min(MY-1,4+floor(27*Math.pow(1-(r/R)**2,.55)*(.72+.28*sin(px*.35)*cos(pz*.31))+n*5));
    const ax=abs(px),az=abs(pz),onPath=(ax<6||az<6)&&r>25,patch=sin(px*.21+1)*cos(pz*.18)+.35*sin(px*.5+pz*.4),worn=r<33+4*sin(a*7)+3*sin(a*3+1);
    for(let y=-deep;y<0;y++){if(y===-1){
        if(r<25){const tile=(floor(px/4)+floor(pz/4))&1,gap=((x%4)+4)%4===0||((z%4)+4)%4===0;let p=tile?'stone':'stone2',s=(tile?1:1.06)*(gap?.86:1)*(.95+.1*hash(floor(px/4),2,floor(pz/4)));
          if(r>23.8)p='dark';else if(r>22.6)p='gold';else if(r>15&&r<16){p='rune';s=1.05}else if(r>17.2&&r<20.6&&((a+Math.PI)*14/Math.PI)%2<.8){p='red2';s=1.1}
          else if(kind==='volcano'&&r<13){const w=5.2*Math.sin(Math.min(1,max(0,(9-pz)/18))*Math.PI)**.7*(pz<0?1-(-pz/11)**1.5:1),d=abs(px+1.1*sin(pz*.5))-w,inr=abs(px+.8*sin(pz*.6))-w*.5+max(0,-pz-1)*.5;if(pz>-10&&pz<9&&d<0){p=pz>-3&&inr<0?'gold':'red'}else if(pz>-11&&pz<10&&d<1.1)p='dark';else if(r>11.6)p='dark'}
          else if(kind==='frozen'&&r<13){let arm=9;for(let k=0;k<3;k++){const t=k*Math.PI/3,u=abs(px*cos(t)+pz*sin(t)),v=abs(-px*sin(t)+pz*cos(t));if(u<11)arm=min(arm,v,abs(v-(u-5)*.9)+(u<5||u>8.5?9:0))}if(arm<.75){p='red';s=1}else if(arm<1.5)p='gold';else if(r>11.6)p='dark'}
          else if(r<13){const u=px,v=-pz,m=max(abs(u)*.75+v*.6-4.2,-v-5.5);if(m<1.4&&m>=0){p='gold';s=1}else if(m<0&&m>-.2){p='dark'}else if(m<-2.2&&m>-3.5){p='red';s=1}else if(r>11.6)p='dark'}
          put(x,y,z,p,s);continue}
        if(onPath){const l=ax<6,q=l?[floor(px/3),floor((pz+(floor(px/3)&1)*2)/4),ax]:[floor(pz/3),floor((px+(floor(pz/3)&1)*2)/4),az];
          put(x,y,z,q[2]>5?'stone2':hash(q[0],3,q[1])<.1?'grass':'stone',q[2]>5?.82:.88+.18*hash(q[0],1,q[1]));continue}
        if(r>57&&r<61){put(x,y,z,r<58||r>60?'dark':(a+Math.PI)*24/Math.PI%2<1?'stone':'stone2',.95+.1*hash(floor(x/3),1,floor(z/3)));continue}
        if(kind==='volcano'&&r>27&&r<R-1){const c=abs(sin(px*.12+1.6*sin(pz*.09)+.5)*cos(pz*.13+1.3*sin(px*.08)));if(c<.05){put(x,y,z,c<.022?'lava2':'lava',1.5);continue}if(c<.085){put(x,y,z,'emberrow',.8);continue}}
        if(kind==='frozen'&&r>30&&sin(px*.17+2)*cos(pz*.15+1)>.62){put(x,y,z,hash(x,4,z)<.12?'snow':'ice',.95+.1*hash(floor(x/2),1,z));continue}
        if(worn&&hash(x,4,z)<.75){put(x,y,z,'dirt',.94+.12*hash(floor(x/2),6,floor(z/2)));continue}
        put(x,y,z,patch>.25?'grass2':'grass',.95+.07*patch);continue}
      if(y>-4)put(x,y,z,'soil',y===-2&&hash(x,2,z)<.4?.8:1);else put(x,y,z,floor((y+sin(px*.2)*2)/3)&1?'rock':'rock2',.85+.25*n)}
    if(r>R-1.3&&!onPath&&hash(x,5,z)<.6)for(let k=0;k<1+hash(x,8,z)*7;k++)if(!has(x,-2-k,z)||k<2)put(x,-2-k,z,'leaf',.8+.3*hash(x,k,z));
    if(!onPath&&!worn&&r<R-1.5){const h=hash(x,11,z);if(h<.06){put(x,0,z,'tuft');if(h<.02&&r>42)put(x,1,z,'tuft',1.15)}else if(h<.068){put(x,0,z,h<.062?'flowerW':h<.065?'flowerY':'flowerB')}}
  }
  // ---- scenery only around the rim, so the middle stays open
  swap=null;
  if(kind==='volcano')four((T,k)=>{const P=(x,y,z,p,s)=>{const[a,b]=T(x,z);put(a,y,b,p,s)};
    // jagged obsidian gate posts with glowing seams, a broken arch between them
    S(0,52);for(const sd of[-1,1])for(let y=0;y<30;y++){const w=3.4*(1-y/34),cx=sd*(13.5+1.2*sin(y*.22)-y*.05),cz=52+.8*sin(y*.3+k);for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++)if(abs(x)+abs(z)*.9<w+hash(x,y>>1,z)*1.1)P(floor(cx)+x,y,floor(cz)+z,abs(sin(y*.55+x*.9+z*.6))<.13?'lava':(x+y)%4?'obsid':'obsid2',abs(sin(y*.55+x*.9+z*.6))<.13?1.5:1)}
    for(let i=0;i<=26;i++){const a=i/26*Math.PI,x=-13*cos(a),y=25+7*sin(a);if(abs(i-15)<2)continue;for(let q=-1;q<=1;q++)for(let w=0;w<3;w++)P(x,y+w,52+q,w===1&&q===-1&&i%4===0?'lava2':'obsid2',w===1&&q===-1&&i%4===0?1.5:1.1)}
    // a small volcano in each corner, lava running down it
    const vx=39,vz=39,H=22+k*2;S(39,39);for(let y=0;y<H;y++){const R=11.5*Math.pow(1-y/(H+9),1.35);for(let x=-12;x<=12;x++)for(let z=-12;z<=12;z++){const d=hypot(x,z),a=Math.atan2(z,x),q=R+hash(x>>1,y>>1,z>>1)*1.2+.8*sin(a*5+k);if(d>q)continue;if(y>H-4&&d<R*.55){if(y===H-3)P(vx+x,y,vz+z,'lava2',1.6);continue}const run=abs(sin(a*1.5+k+.25*sin(y*.5)))<.13+.05*sin(y*.7);P(vx+x,y,vz+z,run?(hash(x,y,z)<.4?'lava2':'lava'):hash(x>>1,y>>1,z>>1)<.35?'obsid2':(y%5===0?'char':'basalt'),run?1.5:.95+.15*hash(x,y,z))}}
    // iron braziers and burnt trees
    S(0,49);for(const x of[-20,19]){const z=49;for(let y=0;y<5;y++)P(x,y,z,'char');for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){P(x+a,5,z+b,'obsid');if(abs(a)===2||abs(b)===2)P(x+a,6,z+b,'obsid2');else P(x+a,6,z+b,hash(a,k,b)<.5?'lava':'lava2',1.6)}P(x,7,z,'lava2',1.6);P(x,8,z,'lava',1.5)}
    for(const[x,z,h]of[[25,48,15],[48,24,18]]){S(x,z);for(let y=0;y<h;y++){const b=x+floor(1.6*sin(y*.4+k));P(b,y,z,'char');if(y<4)P(b+1,y,z,'char');if(y>6&&y%4===0)for(let i=1;i<6;i++){const sd=y%8?1:-1;P(b+sd*i,y+floor(i*.7),z+(i>>1)*(y%3-1),'char');if(i===5)P(b+sd*i,y+4,z+(i>>1)*(y%3-1),'emberbit',1.4)}}}});
  if(kind==='frozen')four((T,k)=>{const P=(x,y,z,p,s)=>{const[a,b]=T(x,z);put(a,y,b,p,s)};
    // a frozen arch hung with icicles
    S(0,52);for(let i=0;i<=44;i++){const a=i/44*Math.PI,x=-15*cos(a),y=30*Math.pow(sin(a),.8);for(let q=-2;q<=2;q++)for(let w=-1;w<=1;w++)for(let u=-1;u<=1;u++)if(abs(q)+abs(w)<3)P(x+u,y+w,52+q,w===1&&y>14?'snow':hash(floor(x),floor(y),q)<.3?'ice3':'ice',1.05);if(y>22&&i%3===0)for(let d=0;d<3+5*hash(i,k,1);d++)P(x,y-2-d,52,'icicle',1.15)}
    // leaning ice crystals either side
    for(const[cx,cz,h,lx,lz]of[[-22,50,17,-.12,.05],[-25,48,10,-.3,-.1],[21,50,19,.1,.06],[24,47,11,.3,-.12],[18,53,9,-.1,.2]])for(let y=0;y<h;y++){const w=2.7*(1-Math.pow(y/h,2.6))*(h/17);for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++)if(abs(x)+abs(z)<w+.6)P(cx+x+floor(y*lx),y,cz+z+floor(y*lz),x+z>1?'ice3':x+z<-1?'ice2':'ice',1+.2*y/h)}
    // snowy pines
    for(const[tx,tz,H]of[[37,38,34+k*2],[29,45,21],[46,28,24]]){S(tx,tz);for(let y=0;y<5;y++)for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)if(abs(x)+abs(z)<2)P(tx+x,y,tz+z,'bark');for(let y=4;y<H;y++){const t=(y-4)/(H-4),st=((y-4)%6)/6,R=(1-t)*(H*.3)*(1.12-st*.55)+.5;for(let x=-11;x<=11;x++)for(let z=-11;z<=11;z++){const d=hypot(x,z)+hash(x,y,z)*.9;if(d<R)P(tx+x,y,tz+z,(y-4)%6<2&&d>R*.35&&hash(x,y>>1,z)<.72?'snow':hash(x,y,z)<.4?'pine2':'pine',.95+.1*t)}}}
    // blue lanterns and drifts
    S(0,46);for(const x of[-17,16]){const z=46;for(let y=0;y<4;y++)P(x,y,z,'slate');for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){P(x+a,4,z+b,'slate2');P(x+a,5,z+b,'cold',1.5);P(x+a,6,z+b,'cold',1.5);P(x+a,7,z+b,'slate2');P(x+a,8,z+b,'snow')}}
    for(const[x,z,q]of[[33,50,5],[50,33,6],[42,44,4]]){S(x,z);for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++){const h=2.6*(1-hypot(a,b)/q);for(let y=0;y<h;y++){const[X,Z]=T(x+a,z+b);if(has(X,-1,Z)&&!has(X,y,Z))put(X,y,Z,'snow')}}}});
  if(kind==='shrine')
  four((T,k)=>{const P=(x,y,z,p,s)=>{const[a,b]=T(x,z);put(a,y,b,p,s)},B=(x0,x1,y0,y1,z0,z1,f)=>{for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const r=typeof f==='function'?f(x,y,z):f;if(r)Array.isArray(r)?P(x,y,z,...r):P(x,y,z,r)}};
    S(0,52);for(const x of[-13,10]){B(x-1,x+3,0,1,50,54,(X,y)=>['stone2',y===1?1.1:.9]);B(x,x+2,2,28,51,53,(X,y)=>y<5?'black':['red',y%7===0?.86:1]);B(x-1,x+3,17,17,51,53,'red2')}
    B(-17,16,21,23,51,53,(x,y)=>['red',y===21?.85:1.03]);B(-1,0,23,26,51,53,'gold');B(-2,1,24,25,50,50,'gold');
    for(let x=-21;x<=20;x++){const s=abs(x+.5),up=floor(max(0,s-10)**2/38);B(x,x,28+up,30+up,50,54,(X,y)=>y===30+up?'black':['red',1.05])}
    for(let x=-10;x<=9;x++){const sag=20-floor(2.6*(1-((x+.5)/10.5)**2));P(x,sag,52,'rope',x&1?1:.8);if(x%4===0)for(let y=1;y<5;y++)P(x+(y>2?1:0),sag-y,52,'cloth',y&1?1:.9)}
    for(const x of[-19,18]){const z=50;B(x-1,x+1,0,0,z-1,z+1,'stone2');B(x,x,1,4,z,z,['stone',.9]);B(x-1,x+1,5,5,z-1,z+1,'stone2');B(x-1,x+1,6,8,z-1,z+1,(X,y,Z)=>X!==x&&Z!==z?['stone2',.8]:['glow',1.25]);B(x-2,x+2,9,9,z-2,z+2,['dark',1]);B(x-1,x+1,10,10,z-1,z+1,['dark',1.15]);P(x,11,z,'gold')}
    const tx=36,tz=37,H=23+k;S(tx,tz);for(let y=0;y<H;y++){const bx=tx+floor(2.5*sin(y*.16)),w=y<3?2:y<14?1.5:1;for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)if(hypot(x,z)<=w)P(bx+x,y,tz+z,'bark',(y+x)%3===0?.78:1)}
    for(const[dx,dy,dz,q]of[[0,3,0,8.5],[7,0,-2,6],[-6,-1,2,6],[1,1,-7,5.5],[2,7,2,6]])for(let x=-9;x<=9;x++)for(let y=-7;y<=7;y++)for(let z=-9;z<=9;z++){const d=hypot(x,y*1.35,z)+hash(x+dx,y+k,z+dz)*1.7;if(d<q)P(tx+2+dx+x,H+dy+y,tz+dz+z,hash(x,y,z+k)<.14?'white':y<-1?'pink2':'pink',.94+.02*y)}
    for(let i=0;i<90;i++){const a=hash(i,k,1)*6.283,q=hash(i,k,2)*13,X=Math.round(tx+cos(a)*q),Z=Math.round(tz+sin(a)*q),[a1,b1]=T(X,Z);if(!has(a1,0,b1)&&has(a1,-1,b1))put(a1,0,b1,'petal',.95)}
    for(const[x,z,h]of[[27,48,3],[30,47,2],[47,27,2],[48,24,3]])S(x,z),B(x,x+2,0,h-1,z,z+2,(X,y)=>[h>2?'rock':'stone2',.9+.08*y]);
  });
  // four broken pillars half way out: somewhere to hide from shots
  four((T,k)=>{const h=15-k,main={shrine:['stone','stone2','leaf'],volcano:['obsid','obsid2','lava'],frozen:['ice','ice3','snow']}[kind];
    for(let y=0;y<h;y++)for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){const base=y<2,d=max(abs(x),abs(z)),e=abs(x)+abs(z);if(base?e>5:d>2||e>3)continue;if(y>h-4&&hash(x,y,z+k)<(y-h+4)*.27)continue;const[a,b]=T(34+x,34+z);
      put(a,y,b,y>h-5&&hash(x,2,z)<.35||kind==='volcano'&&(x+y*2+z)%9===0?main[2]:y%4===3?main[1]:main[0],kind==='volcano'&&(x+y*2+z)%9===0?1.5:.9+.15*hash(x>>1,y>>1,z>>1))}
    for(const[u,v,q]of[[39,30,2],[30,39,1],[38,38,1]])for(let y=0;y<=q;y++)for(let x=0;x<=q;x++)for(let z=0;z<=q;z++){const[a,b]=T(u+x,v+z);put(a,y,b,main[1],.95)}});
  const solidAt=(x,y,z)=>{const i=at(x,y,z);return i>=0&&solid[part[i]]===1};
  return{names,part,shade,at,solidAt,w:MW,h:MH,ox:MO,oy:MY};
}
if(typeof module!=='undefined')module.exports={buildMap};

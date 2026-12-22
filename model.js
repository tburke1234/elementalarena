// Builds the character. x = left/right (0 is the centre line), y = up, z = toward the viewer.
// LEG lifts everything above the shoes, so raising it makes the figure taller.
// Each voxel stores a part name (coloured by the outfit) and a brightness multiplier.
const W=72,H=134,D=64,OX=36,OY=6,OZ=34;
const LEG=10;
// Groups let moving parts have their own surfaces: 0 base, 1 torso, 2/3 right/left arm, 4/5 right/left leg, 6 head, 7 drawstrings.
function buildHero(fullMask){
  let lift=0,grp=0;
  const names=[''],part=new Uint8Array(W*H*D),shade=new Float32Array(W*H*D),cloth=new Uint8Array(W*H*D),group=new Uint8Array(W*H*D); // cloth marks the swinging cape
  const at=(x,y,z)=>(y+=lift,x<-OX||y<-OY||z<-OZ||x>=W-OX||y>=H-OY||z>=D-OZ?-1:(x+OX)+W*((y+OY)+H*(z+OZ)));
  const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
  const put=(x,y,z,p,s=1)=>{const i=at(x,y,z);if(i<0)return;let n=names.indexOf(p);if(n<0)n=names.push(p)-1;part[i]=n;group[i]=(grp===2||grp===4)&&x>=0?grp+1:grp;shade[i]=s*(.955+.09*hash(x,y,z))};
  const has=(x,y,z)=>{const i=at(x,y,z);return i>=0&&part[i]>0};
  const is=(x,y,z,p)=>{const i=at(x,y,z);return i>=0&&names[part[i]]===p};
  const clear=(x,y,z)=>{const i=at(x,y,z);if(i>=0)part[i]=0};
  // fn gets the voxel centre and returns nothing, a part, or [part, shade]
  const fill=(x0,x1,y0,y1,z0,z1,fn)=>{for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const r=fn(x+.5,y+.5,z+.5,x,y,z);if(r)Array.isArray(r)?put(x,y,z,...r):put(x,y,z,r)}};
  const hyp=Math.hypot,abs=Math.abs,sin=Math.sin,mix=(a,b,t)=>a+(b-a)*t,sat=t=>Math.max(0,Math.min(1,t)),smooth=t=>(t=sat(t),t*t*(3-2*t));
  // piecewise profile lookup: [[y,...values],...]
  const prof=(rows,y)=>{if(y<=rows[0][0])return rows[0].slice(1);for(let i=1;i<rows.length;i++)if(y<=rows[i][0]){const a=rows[i-1],b=rows[i],t=smooth((y-a[0])/(b[0]-a[0]));return a.slice(1).map((v,k)=>mix(v,b[k+1],t))}return rows[rows.length-1].slice(1)};
  // front-most / outer-most filled voxel, for drawing details on a surface
  const front=(x,y,from=26)=>{for(let z=from;z>-OZ;z--)if(has(x,y,z))return z;return null};
  const side=(s,y,z,from=33)=>{for(let x=from;x>=0;x--){const q=s>0?x:-x-1;if(has(q,y,z))return q}return null};

  // ---- stone base
  fill(-29,28,-5,-1,-29,28,(x,y,z,i,j)=>{const r=hyp(x,z),R=j===-1?27:j<-3?28.5:28;if(r>R)return;
    const ring=Math.floor(r/7),seg=Math.floor((Math.atan2(z,x)+ring*.4)/(Math.PI*2)*(5+ring*5)),grout=r%7<1||false;
    return j===-1?[ 'stone',grout?.72:.92+.16*hash(ring,seg,3)]:['stone',j===-2?.7:.84]});

  // ---- trousers
  grp=4;lift=LEG;const G=-LEG; // G is ground level while lifted
  const legs=[[G+8,7.2,-.6,4.2,4.6],[G+13,7.1,-.6,4.7,5],[G+21,6.9,-.3,4.7,5.1],[18,6.6,.5,5.1,5.6],[34,6,.2,5.6,6.5],[48,5.4,0,5.8,7]];
  fill(-17,16,G+7,50,-10,10,(x,y,z,i,j)=>{const s=abs(x);let [cx,cz,rx,rz]=prof(legs,y);
    const crease=.45*sin(y*1.25+z*.35)*(smooth((G+20-y)/7)+smooth(1-abs(y-18)/6));rx+=crease;rz+=crease;
    if(((s-cx)/rx)**2+((z-cz)/rz)**2>1)return;
    if(y<G+11)return['pants',i&1?.72:.95];
    const out=(s-cx)/rx,seam=abs(z-cz)<.6&&abs(out)>.7;
    let m=1+.09*sin(y*1.25+z*.35)*(smooth((G+22-y)/8)+smooth(1-abs(y-18)/7));
    if(seam)m*=.74;if(z>3&&(j===12||j===24))m*=.68;if(z>3&&(j===13||j===23)&&i&1)m*=1.45;
    if(z>2&&abs(s-cx)<.6&&j>G+11&&j<12)m*=.8;return['pants',m]});
  for(const s of[-1,1]){ // cargo pockets
    for(let y=27;y<=38;y++)for(let z=-5;z<=4;z++){const x=side(s,y,z,18);if(x===null)continue;const e=z===-5||z===4||y===27;
      put(x+s,y,z,'pants',y>=35?1.22:e?.78:z===-1?.86:1.06);if(y>=35)put(x+2*s,y,z,'pants',y===35?.95:1.28)}
    for(const z of[-3,2]){const x=side(s,36,z,20);put(x,36,z,'metal',1.05)}
    for(let y=G+13;y<27;y++){const x=side(s,y,5,18);if(x!==null&&y%2)put(x,y,5,'pants',1.35)}
  }

  // ---- high-top sneakers
  lift=0;
  fill(-15,14,0,12,-8,12,(x,y,z,i,j)=>{const s=abs(x),cx=7.2+Math.max(0,z)*.06,w=z>4?4.8:z<-3?4.1:4.5;
    const zc=2.2,L=8.9,pz=Math.max(0,abs(z-zc)-(L-4.6)),r=hyp((s-cx)/(w/4.6),pz);if(r>4.6)return;
    if(j<3){if(j===0)return['sole',(Math.floor(z+20)%3)?.62:.4];if(j===1&&z>6.5)return['cape',.95];return['sole',j===2?.9:1.04]}
    const top=z>9.6?4:z>8?5:z>6.5?6:z>5?7:z>2.5?8.2:z>1?10:12;if(y>top||(y>6&&r>4.1&&z<2))return;
    if(z>7.2)return['sole',j===5?1.02:.95];                 // toe cap
    if(z<-4.6)return[j>9?'cape':'shoe',j>9?1:.75];              // heel tab
    if(abs(s-cx)<2.1&&z>1.5)return j&1?['sole',1.05]:['shoe',.55]; // laces
    if(j===11)return['shoe',.65];
    if(abs(s-cx)>3.2&&abs(z-(j-6)*.8)<1.1&&j>3&&j<9)return['cape',1.1]; // side stripe
    return['shoe',abs(s-cx)<3?1.08:.95]});

  // ---- hoodie body
  grp=1;
  lift=LEG;
  const body=[[43,11.6,8.1],[47,11.7,8.2],[50,11.7,8.5],[60,11.2,8.2],[70,12.5,8.4],[76,12.4,7.8],[80,9.9,6.9],[84,7.2,6]];
  fill(-18,17,43,84,-12,12,(x,y,z,i,j)=>{let[a,b]=prof(body,y);const f=.5*sin(y*.95+abs(x)*.32)*smooth((62-y)/10)*(j>47?1:0);a+=f;b+=f;
    const p=2.5;if(abs(x/a)**p+abs(z/b)**p>1)return;
    if(j<48)return['hoodie',(i+(abs(x)>9.5?Math.floor(z+20):0))&1?.66:.94];
    let m=1+.13*sin(y*.95+abs(x)*.32)*smooth((62-y)/10)+.06*sin(x*.8+y*.3);
    if(j===48)m*=.72;if(abs(z)<.6&&abs(x)>8)m*=.76;return['hoodie',m]});

  // ---- sleeves (tapered bones with bunched fabric)
  grp=2;
  const bone=(x,y,z,a,b,ra,rb)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],t=sat(((x-a[0])*u[0]+(y-a[1])*u[1]+(z-a[2])*u[2])/(u[0]**2+u[1]**2+u[2]**2));return[hyp(x-a[0]-u[0]*t,y-a[1]-u[1]*t,z-a[2]-u[2]*t)-mix(ra,rb,t),t]};
  const S=[12.3,75.2,-.3],E=[16.6,60.5,-1.2],A=[17.4,47.5,4];
  fill(-31,30,43,82,-10,12,(x,y,z,i,j)=>{const s=abs(x),[d1,t1]=bone(s,y,z,S,E,5.3,4.4),[d2,t2]=bone(s,y,z,E,A,4.4,3.9),d=Math.min(d1,d2);
    const w=smooth(1-abs(y-60)/8)+smooth((55-y)/5),fold=sin(y*1.35-z*.55);if(y<47||d>.45*fold*w)return;
    if(d2<d1&&t2>.8)return['hoodie',Math.floor(z+x*s/s+40)&1?.66:.94];
    let m=1+.13*fold*w;if(d1<d2&&s>11&&((t1>.42&&t1<.54)||(t1>.68&&t1<.8)))return['trim',.96];if(d1<d2&&t1>.02&&abs(t1-.12)<.035)m*=.74;            // shoulder seam
    if(abs(y-60.5)<4.5&&z<-3.2)return['hoodie',abs(y-60.5)>3.6?1.3:.7];         // elbow patch
    if(d2<d1&&abs(t2-.77)<.05)m*=.72;return['hoodie',m]});

  // ---- hands in fingerless gloves
  const hx=17.5;
  fill(-26,25,34,47,0,11,(x,y,z,i,j,k)=>{const s=abs(x),dx=s-hx;
    if(j>=40){const q=(dx/2.9)**2+((z-5)/4.5)**2;if(j<47&&q<1)return j>=45?['glove',1.35]:j===41&&dx>0?['metal',(k&1)?1:.75]:['glove',dx>1&&j===43?.75:1];return}
    const f=Math.floor((z-1)/2);if(f<0||f>3)return;const len=[36.5,35,34.6,35.6][f],curl=(40-y)*.38;
    if(y<len||abs(dx+curl)>1.6)return;const m=(k-1)%2?1:.86;return j>=38?['glove',m*(j===38?1.3:.95)]:['skin',m*(j<36?1.04:.97)]});
  fill(-24,23,37,45,8,12,(x,y,z,i,j)=>{const s=abs(x),[d]=bone(s,y,z,[16.5,44,8.4],[15.1,38.5,10],1.8,1.3);if(d<0)return j>40?['glove',1.05]:['skin',1]});

  // ---- kangaroo pocket
  grp=1;
  for(let y=50;y<=61;y++)for(let x=-10;x<=9;x++){const s=abs(x+.5),edge=y<55?9:9-(y-54)*.58;if(s>edge)continue;const z=front(x,y,12);
    const lip=y>=55&&s>edge-1.2;put(x,y,z+1,'hoodie',lip?.5:y===61||y===50?.74:(y===60||y===51)&&x&1?1.35:s<.6?.9:1.1);
    if(!lip&&y>51&&y<60&&s<edge-2.4)put(x,y,z+2,'hoodie',1.06+.05*sin(x+y))}
  // chest badge: a little lightning bolt
  ['..##.','.##..','#####','..##.','.##..','.#...'].forEach((r,j)=>[...r].forEach((c,i)=>{if(c==='#'){const X=5+i,Y=73-j;put(X,Y,front(X,Y,12),'trim',1.1)}}));

  // ---- head
  grp=6;
  const HC=[0,92,-.6];
  fill(-8,7,79,102,-9,8,(x,y,z)=>{if(y<85&&hyp(x/5,z/5)<1)return['skin',.8];
    const jaw=y<90?1-(90-y)*.035:1;if(abs(x/(7.6*jaw))**2.4+abs((y-HC[1])/9.6)**2.4+abs((z-HC[2])/7.6)**2.4<1)return['skin',1]});
  const face=(x,y,p,s,o=0)=>{for(const q of[x,-x-1]){const z=front(q,y,9);if(z!==null)put(q,y,z+o,p,s)}};
  if(!fullMask){
    for(let y=92;y<=95;y++)for(let x=2;x<=5;x++)face(x,y,y===95?'ink':'eye',1);
    for(const[x,y]of[[3,94],[4,94],[3,93],[4,93],[3,92],[4,92]])face(x,y,'iris',y===92?1.25:1);
    face(3,93,'ink',1);face(4,93,'ink',1);put(4,94,front(4,94,9),'eye',1.1);put(-4,94,front(-4,94,9),'eye',1.1);
    face(6,95,'ink',1);face(2,92,'skin',.8);face(5,92,'skin',.8);for(let x=2;x<=5;x++)face(x,91,'skin',.82);
    for(let x=2;x<=6;x++){face(x,x<4?97:98,'hair',.7);}
    for(let y=90;y<=95;y++)for(const x of[-1,0])put(x,y,front(x,y,9)+1,'skin',y>93?.96:1.06);
  }
  // fringe
  if(!fullMask)for(let x=-7;x<=6;x++){const drop=[97,96,95,97,98,97,96,98,99,98,97,99,96,95][x+7];for(let y=drop;y<=101;y++){const z=front(x,y,9);if(z===null)continue;put(x,y,z+1,'hair',x%3===0?.78:(y-x)%5===0?1.3:1);if(y>drop+1)put(x,y,z+2,'hair',x%2?1.12:.92)}}
  // mask
  const top=fullMask?101:90;
  const surf=[];for(let y=82;y<=top;y++)for(let x=-9;x<=8;x++)for(let z=0;z<=9;z++){if(has(x,y,z))continue;const s=abs(x+.5);
    if(!fullMask&&y>90.5-s*.12+(s<2?1:0))continue;let near=0;for(let a=-1;a<=1&&!near;a++)for(let b=-1;b<=1&&!near;b++)for(let c=-1;c<=1;c++)if(is(x+a,y+b,z+c,'skin')){near=1;break}
    if(near)surf.push([x,y,z,s])}
  for(const[x,y,z,s]of surf){let m=1;
    if(!fullMask){if(y>=90)m=1.3;else if((y===88||y===85)&&s<6)m=.74;else if(s<.6)m=.88;if(s>5.5&&(y===87||y===86))m=.6}
    else{if(s<.6)m=.86;if(y===96+Math.floor(s/3))m=.88}
    put(x,y,z,'mask',m)}
  if(!fullMask){
    for(const[y,o]of[[91,1],[90,1],[89,1]])for(const x of[-1,0]){const z=front(x,y,10);put(x,y,z+(y>90?0:o),'mask',1.18)}
    for(const s of[-1,1])for(let y=83;y<=87;y++)for(let u=3;u<=6;u++){ // side breathers
      if((y===83||y===87)&&(u===3||u===6))continue;const x=s>0?u:-u-1,z=front(x,y,10);const rim=y===83||y===87||u===3||u===6;put(x,y,z+1,rim?'metal':'ink',rim?.8:1);if(!rim&&y===85)put(x,y,z+1,'metal',1.1)}
  }else{
    for(let x=2;x<=6;x++){const b=91+Math.floor((x-1)/2),t=93+Math.floor((x-1)/2);for(let y=b-1;y<=t+1;y++)face(x,y,y<b||y>t?'ink':'glow',1)} // angled eyes
    for(let y=83;y<=87;y++)for(let x=0;x<=4;x+=2)if(y<88-x*.4)face(x,y,'ink',1);                      // vents
    for(let y=96;y<=101;y++)for(const x of[-1,0]){const z=front(x,y,10);if(z!==null)put(x,y,z,'cape',1.1)}
    for(let i=0;i<5;i++)face(5+(i>2?1:0),89-i,'cape',1.1);
  }

  // ---- hood: hollow shell with a thick stitched rim and a soft point at the back
  fill(-13,12,79,107,-17,12,(x,y,z,i,j)=>{const back=Math.max(0,-z)/11,dy=(y-92.3)+back*back*1.6,e=hyp(x/9.9,dy/12.4,(z+.3)/(z<0?11.8:11.1));
    const o=hyp(x/7.5,(y-91.6)/10.1),inOpen=z>0&&o<1,rim=z>0&&o<1.2&&o>=1;if(inOpen||e>(rim?1.06:1)||e<.83||y<81)return;
    if(has(i,j,Math.floor(z))&&!is(i,j,Math.floor(z),'mask')&&!is(i,j,Math.floor(z),'cape'))return;
    if(rim)return['hoodie',o<1.06?.7:(j+i)&1?1.22:1.1];
    if(e<.9)return['hoodie',.5];
    let m=1+.09*sin(y*.7+z*.6);if(abs(x)<.6)m*=.72;else if(abs(x)<1.6&&(j+Math.floor(z+30))%2)m*=1.3;return['hoodie',m]});
  // collar roll
  grp=1;
  fill(-13,12,77,86,-12,11,(x,y,z,i,j,k)=>{if(has(i,j,k))return;const r=hyp(x/8,z/7.2)-1;if(hyp(r*8,(y-81.3)*.95)<2.7)return['hoodie',1.02+.1*sin(Math.atan2(z,x)*9)]});

  // ---- cape
  const foldAt=(x,t)=>sin(x*.62+.5)*(0.4+1.7*t)+sin(x*.27+1.4)*1.3*t;
  const capeZ=(x,y)=>{const t=sat((79-y)/(72+LEG));return-9.6-6.2*smooth(t*.9)-3.2*t*t+foldAt(x,t)+(abs(x)/22)**2*3.2*(1-t*.5)};
  const crest=['......##......','.....####.....','....##..##....','...##....##...','..##..##..##..','.##..####..##.','##..##..##..##','.##..####..##.','..##..##..##..','...##....##...','....##..##....','.....####.....','......##......'];
  for(let y=G+6;y<=79;y++){const t=(79-y)/(72+LEG),hw=mix(12.5,19.5,smooth(t*1.15));for(let x=-25;x<=24;x++){const px=x+.5,s=abs(px);if(s>hw)continue;
    const hem=G+7.2+1.3*sin(px*.55)+.6*sin(px*1.3);if(y<hem)continue;
    const z=Math.round(capeZ(px,y)),z2=Math.round(capeZ(px+1,y)),z3=Math.round(capeZ(px,y-1));const lo=Math.min(z,z2,z3)-1;
    const edge=s>hw-1.3||y<hem+1.4,band=!edge&&(s>hw-3.2&&s<hw-2||y>hem+3&&y<hem+4.2);
    const v=1+.17*sin(px*.62+.5+Math.PI)*sat(t*1.6+.25)+.04*sin(y*.4+px*.2);
    const c=crest[62-y]?.[x+7]==='#';
    for(let q=lo;q<=z+1;q++){if(has(x,y,q)&&!is(x,y,q,'cape'))continue;if(q===z+1)put(x,y,q,edge?'trim':'lining',edge?.9:v);else put(x,y,q,edge||c?'trim':'cape',edge?1:c?1.06:band?.72:v);cloth[at(x,y,q)]=1}}}
  // shoulder mantle: one layer laid over the hoodie, open at the front
  const lay=[];for(let y=71;y<=84;y++)for(let x=-28;x<=27;x++)for(let z=-13;z<=11;z++){if(has(x,y,z))continue;const px=x+.5,s=abs(px);
    const low=z>0?74+Math.max(0,5-s)*2.2-(s>12?(s-12)*.2:0):72.5;if(y<low||s>26||hyp(px/10.6,z/9.6)<1&&y>79)continue;
    let near=0;for(let a=-1;a<=1&&!near;a++)for(let b=-1;b<=1&&!near;b++)for(let c=-1;c<=1;c++)if(is(x+a,y+b,z+c,'hoodie')||is(x+a,y+b,z+c,'trim')){near=1;break}
    if(near)lay.push([x,y,z,y<low+1.1,s])}
  for(const[x,y,z,e,s]of lay)put(x,y,z,e?'trim':'cape',e?1:1+.1*sin(s*.9+z*.5));
  // clasps and chain
  for(const s of[-1,1])for(let y=75;y<=79;y++)for(let u=5;u<=9;u++){if((y===75||y===79)&&(u===5||u===9))continue;const x=s>0?u:-u-1,z=front(x,y,13);const mid=y===77&&u===7;put(x,y,z+1,mid?'cape':'metal',mid?1.3:y>77?1.15:.88)}
  for(let x=-5;x<=4;x++){const y=Math.round(73.3+(x+.5)**2*.09);put(x,y,front(x,y,13)+1,'metal',x&1?1.1:.72)}
  // drawstrings (own group, so they can swing free of the chest)
  grp=7;
  for(const s of[-1,1]){const u=3,end=s>0?63:65;for(let y=81;y>=end;y--){const x=s>0?u:-u-1,z=front(x,y,14);const tip=y<end+3;put(x,y,Math.max(z+1,Math.round(9-(81-y)*.3)),tip?'metal':'cord',y&1?.86:1.06)}}

  lift=0;return{names,part,shade,cloth,group,at};
}
if(typeof module!=='undefined')module.exports={buildHero};

// One animated voxel character: skeleton, skin, swinging cape, loose clothes. The game and the menu both use it.
const OUTFITS=[
 {n:'Crimson',hoodie:'#4b5468',cape:'#c4232f',lining:'#7c1626',trim:'#f2c14e',pants:'#2f2d38',mask:'#26242d',shoe:'#3a3946',glove:'#2a2831',cord:'#f1ece1'},
 {n:'Cobalt',hoodie:'#eae4d8',cape:'#2456c7',lining:'#16357f',trim:'#ffffff',pants:'#3a4258',mask:'#1d2f63',shoe:'#2456c7',glove:'#2b3147',cord:'#2456c7'},
 {n:'Shadow',hoodie:'#2b2a31',cape:'#3d3b47',lining:'#b3262e',trim:'#c9323a',pants:'#4c4a55',mask:'#ece7dd',shoe:'#26252b',glove:'#1f1e24',cord:'#c9323a'},
 {n:'Violet',hoodie:'#e8a823',cape:'#67379c',lining:'#3f2068',trim:'#f3ead7',pants:'#33405e',mask:'#46246f',shoe:'#7c4ab4',glove:'#33244c',cord:'#ffffff'}];
const DUMMY={n:'Dummy',hoodie:'#cda566',cape:'#8a5530',lining:'#6b3f24',trim:'#efd9a4',pants:'#96703f',mask:'#ecdcb4',shoe:'#7a5230',glove:'#7a5230',cord:'#efd9a4',skin:'#d9b679',hair:'#8a5530',iris:'#5a3a22'};
const SKIN={skin:'#c98a62',eye:'#fbf7ef',iris:'#4f9a8a',ink:'#17141a',hair:'#4a2a1e',metal:'#c9ced6',sole:'#f1ece1',glow:'#ffffff',stone:'#888888'};
const DIR=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const lin=c=>new THREE.Color(c).convertSRGBToLinear();
// Turns any voxel grid into a mesh: only visible faces, with soft shading in the corners. opt lets the hero add skin data.
function meshVoxels(m,box,S,cols,opt={}){
  const mk=()=>({P:[],N:[],C:[],U:[],I:[],J:[],V:[],Q:[]}),sets=[mk(),mk()],full=(x,y,z)=>{const i=m.at(x,y,z);return i>=0&&m.part[i]>0?1:0},[x0,x1,y0,y1,z0,z1]=box;
  for(let z=z0;z<z1;z++)for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=m.at(x,y,z);if(i<0||!m.part[i])continue;const cl=opt.skin?m.cloth[i]:0,gr=opt.skin?m.group[i]:0;if(opt.skin&&gr===0)continue;
    const{P,N,C,U,I,J,V,Q}=sets[cl],c=cols[m.part[i]],s=m.shade[i]**1.55;
    for(const d of DIR){if(full(x+d[0],y+d[1],z+d[2])){if(!opt.skin)continue;const w=m.at(x+d[0],y+d[1],z+d[2]);if(m.cloth[w]===cl&&m.group[w]===gr)continue}
      const a=d[0]?0:d[1]?1:2,u=(a+1)%3,v=(a+2)%3,n=P.length/3,ao=[];
      for(const[du,dv]of[[0,0],[1,0],[1,1],[0,1]]){const p=[x,y,z];p[u]+=du;p[v]+=dv;if(d[a]>0)p[a]++;P.push(p[0]*S,p[1]*S,p[2]*S);N.push(d[0],d[1],d[2]);a===0?U.push(dv,du):U.push(du,dv);
        if(opt.skin&&!cl){const k=skinOf(gr,p[0],p[1],p[2],opt.wrap[m.part[i]]);J.push(k[0],k[1],0,0);V.push(1-k[2],k[2],0,0);Q.push(...looseOf(gr,p[0],p[1],p[2]))}
        const q=[x+d[0],y+d[1],z+d[2]],su=du?1:-1,sv=dv?1:-1,A=[...q],B=[...q],E=[...q];A[u]+=su;B[v]+=sv;E[u]+=su;E[v]+=sv;const sa=full(...A),sb=full(...B),o=sa&&sb?3:sa+sb+full(...E),k=[1,.81,.65,.5][o]*s;ao.push(o);C.push(c.r*k,c.g*k,c.b*k)}
      const f=d[a]>0?[0,1,2,0,2,3]:[0,2,1,0,3,2],h=d[a]>0?[1,2,3,1,3,0]:[1,3,2,1,0,3];for(const e of(ao[0]+ao[2]>ao[1]+ao[3]?h:f))I.push(n+e)}}
  const geo=({P,N,C,U,I,J,V,Q})=>{const G=new THREE.BufferGeometry(),F=(k,a,n)=>G.setAttribute(k,new THREE.Float32BufferAttribute(a,n));F('position',P,3);F('normal',N,3);F('color',C,3);F('uv',U,2);if(J.length){G.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(J,4));F('skinWeight',V,4);F('loose',Q,3)}G.setIndex(I);return G};
  return opt.skin?sets.map(geo):geo(sets[0])}
// every cube face gets a light and a dark edge
const bevel=(()=>{const t=document.createElement('canvas');t.width=t.height=32;const g=t.getContext('2d');g.fillStyle='#f4f4f4';g.fillRect(0,0,32,32);g.fillStyle='#fff';g.fillRect(0,0,32,3);g.fillRect(0,0,3,32);g.fillStyle='#cfcfcf';g.fillRect(0,29,32,3);g.fillRect(29,0,3,32);const x=new THREE.CanvasTexture(t);x.encoding=THREE.sRGBEncoding;x.anisotropy=8;return x})();
const HERO={}; // built voxel models by mask style

// cape cloth: 5 columns x 11 rows of springs, pinned at the shoulders, bending the cape in the vertex shader
const NC=5,NR=11,TOP=79+LEG,LEN=73+LEG,HALF=20;
const CAPE_GLSL=`uniform vec2 capeO[${NC*NR}];
vec2 cN(float c,float r){return capeO[int(c+.5)+${NC}*int(r+.5)];}
vec2 cape(vec2 p){float u=clamp((p.x+${HALF}.)/${2*HALF}.,0.,1.)*${NC-1}.,v=clamp((${TOP}.-p.y)/${LEN}.,0.,1.)*${NR-1}.;
 float a=min(floor(u),${NC-2}.),b=min(floor(v),${NR-2}.);vec2 f=vec2(u-a,v-b);f.x=f.x*f.x*(3.-2.*f.x);
 return mix(mix(cN(a,b),cN(a+1.,b),f.x),mix(cN(a,b+1.),cN(a+1.,b+1.),f.x),f.y);}
`;
const restZ=r=>-10.5-9*r/(NR-1),nodeX=c=>-HALF+2*HALF*c/(NC-1),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const HITBOX=[['torso',24,38,16,0,17,0],['head',20,25,22,0,10,0],['armR',11,18,11,-2,-7,0],['armL',11,18,11,2,-7,0],['foreR',9,26,11,0,-13,4],['foreL',9,26,11,0,-13,4],['thighR',12,26,14,0,-12,0],['thighL',12,26,14,0,-12,0],['shinR',10,30,12,0,-13,0],['shinL',10,30,12,0,-13,0]];
// odd ways of moving that some powers cause: riding, hovering, skating, slipping, running scared
const LIMBO={swim:f=>{const S=Math.sin,a=f.t*7;return{...REST,rx:1.12,tx:.08,hx:-.8,lax:-1.55-1.35*S(a),rax:-1.55+1.35*S(a),laz:.3,raz:.3,le:-.45,re:-.45,lh:.12+.4*S(a*2),rh:.12-.4*S(a*2),lk:.3,rk:.3,lf:1,rf:1,y:16+3*S(a),roll:f.roll+.1*S(a),ry:.12*S(a)}},
 sit:f=>({...REST,...both({ax:-1.2,az:.12,e:-.5,h:-1.3,k:1.35,z:.55,f:.3}),tx:.3+.05*Math.sin(f.t*3),hx:-.15,roll:f.roll}),
  hover:f=>({...REST,...both({ax:-.15,az:.75,e:-.5,h:-.12,k:.35,f:.8}),tx:.12,rx:.1+f.lean,laz:.75+.12*Math.sin(f.t*5),raz:.75-.12*Math.sin(f.t*5),lh:-.12+.12*Math.sin(f.t*4),rh:-.12-.12*Math.sin(f.t*4),roll:f.roll}),
  skate:f=>{const a=f.t*5,q=Math.sin(a);return{...REST,tx:.5,hx:-.35,hip:0,lax:.5*q,rax:-.5*q,laz:.5,raz:.5,le:-.5,re:-.5,lh:-.5-.35*q,rh:-.5+.35*q,lk:.75,rk:.75,lz:.15+.2*Math.max(0,q),rz:.15+.2*Math.max(0,-q),roll:.12*q}},
  wobble:f=>{const a=f.t*13,S=Math.sin;return{...REST,rx:-.12+.16*S(a*.6),roll:.22*S(a*.5),tx:.2+.2*S(a*.7),lax:-.6+1.5*S(a),rax:-.6-1.5*S(a),laz:1,raz:1,le:-.4,re:-.4,lh:-.35+.5*S(a*1.1),rh:-.35-.5*S(a*1.1),lk:.6,rk:.6,lz:.3,rz:.3}},
  panic:f=>{const p=runPose(f.runPh+=.016*15),S=Math.sin;return{...p,tx:-.15,hx:-.35,hy:.3*S(f.t*18),lax:-2.7+.35*S(f.t*24),rax:-2.7-.35*S(f.t*24),laz:.5,raz:.5,le:-.5,re:-.5}}};
const UP=new THREE.Vector3(0,1,0),QY=new THREE.Quaternion(); // tilt: which way the top of the body points while something is holding it
class Fighter{
  constructor(scene){this.g=new THREE.Group();scene.add(this.g);this.yaw=this.lastYaw=0;this.yawV=this.lastV=0;this.t=Math.random()*9;this.runPh=0;this.act=null;this.state='idle';this.st=0;this.cur=pose0();this.from=pose0();this.fade=1;this.fadeT=.16;this.airK=0;this.wind=0;this.sink=0;this.speed=0;this.vy=0;this.flip=1;this.roll=0;this.lean=0;this.squash=0;this.hip=0;this.back=false;this.loose=new Loose();this.onEvent=null;
    this.off=Array.from({length:NC*NR},()=>new THREE.Vector2());this.vel=this.off.map(()=>[0,0]);this.ck=Math.random()*9;
    const spr=(k,c)=>({x:0,v:0,k,c});this.fab={swirl:spr(120,7),sx:spr(110,7),sz:spr(110,7),rip:spr(30,5),dx:spr(130,8),dy:spr(130,8),dz:spr(130,8),lx:spr(38,2.6),lz:spr(38,2.6),rx:spr(34,2.4),rz:spr(34,2.4)};this.ripT=0;
    const V2=()=>({value:new THREE.Vector2()}),V3=()=>({value:new THREE.Vector3()}),U=this.u={swirl:{value:0},flare:{value:0},sway:V2(),ripple:V2(),tapP:V3(),tapD:V3(),strL:V2(),strR:V2(),flash:{value:0}};
    this.mat=new THREE.MeshLambertMaterial({vertexColors:true,map:bevel,skinning:true});
    this.mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=`attribute vec3 loose;uniform float swirl,flare;uniform vec2 sway,ripple,strL,strR;uniform vec3 tapP,tapD;
`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {float w=loose.x;vec2 q=vec2(position.x-loose.y,position.z);float a=swirl*w;
  transformed.x+=q.x*(cos(a)-1.)+q.y*sin(a);transformed.z+=q.y*(cos(a)-1.)-q.x*sin(a);
  float wave=sin(position.y*.55-ripple.y+atan(q.y,q.x)*2.);transformed.xz+=q*w*(flare+ripple.x*wave)+sway*w;
  vec3 k=position-tapP;transformed+=tapD*min(1.,w*1.3)*exp(-dot(k,k)/90.);
  if(loose.z>0.){vec2 o=(position.x>0.?strL:strR)*pow(loose.z,1.25);transformed.xz+=o;transformed.y+=dot(o,o)/(34.*max(loose.z,.2));}}`)};
    const off=this.off,bend=m=>{m.onBeforeCompile=s=>{s.uniforms.capeO={value:off};s.vertexShader=CAPE_GLSL+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   {float zx=cape(position.xy+vec2(3.,0.)).y-cape(position.xy-vec2(3.,0.)).y,zy=cape(position.xy+vec2(0.,5.)).y-cape(position.xy-vec2(0.,5.)).y;objectNormal=normalize(objectNormal+vec3(-zx/6.,-zy/10.,0.)*objectNormal.z);}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
   {vec2 o=cape(position.xy);float l=max(1.,${TOP}.-position.y);transformed.xz+=o;transformed.y+=l-sqrt(max(l*l-dot(o,o),0.));}`)};return m};
    this.capeMat=bend(new THREE.MeshLambertMaterial({vertexColors:true,map:bevel}));this.capeDepth=bend(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}));
    this.rig=new Rig(this.g);this.boxes=HITBOX.map(([n,w,h,d,x,y,z])=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d));o.position.set(x,y,z);o.visible=false;this.rig.b[n].add(o);return o});
    this.proxy=new THREE.Mesh(new THREE.PlaneGeometry(1,1,NC-1,NR-1),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));this.proxy.visible=false;this.rig.b.torso.add(this.proxy);this.proxy.position.y=-PIV.torso[1]-LEG}
  look(outfit,mask){const m=HERO[mask]||(HERO[mask]=buildHero(!!mask)),pal={...SKIN,...(outfit.n?outfit:OUTFITS[outfit])},cols=m.names.map(n=>n?lin(pal[n]):null),wrap=m.names.map(n=>n==='cape'||n==='trim'||n==='metal');
    const[a,b]=meshVoxels(m,[-OX,W-OX,-OY,H-OY,-OZ,D-OZ],1,cols,{skin:true,wrap});
    if(this.body){this.body.geometry.dispose();this.cape.geometry.dispose();this.body.geometry=a;this.cape.geometry=b;return}
    this.wear(a,b)}
  wear(a,b){this.body=new THREE.SkinnedMesh(a,this.mat);this.body.bind(this.rig.skeleton,new THREE.Matrix4());this.g.add(this.body);this.cape=new THREE.Mesh(b,this.capeMat);this.cape.customDepthMaterial=this.capeDepth;this.cape.position.copy(this.proxy.position);this.rig.b.torso.add(this.cape);
    for(const o of[this.body,this.cape]){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}}
  blend(t=.16){this.from={...this.cur};this.from.rx=((this.from.rx+Math.PI)%6.28319+6.28319)%6.28319-Math.PI;this.fade=0;this.fadeT=t}
  play(n){this.pn=(this.pn||0)+1;this.act={name:n,m:MOVES[n],t:0};this.blend(MOVES[n].fade||.1)}
  stop(){if(this.act){this.act=null;this.blend(.14)}}
  set(s,t=.13){if(this.state!==s){this.state=s;this.st=0;if(!this.act)this.blend(t)}}
  basePose(dt){const s=this.state;
    if(s==='run'){this.runPh+=dt*(4.5+this.speed*.021)*(this.back?-1:1)*(this.mech?.56:1);const p=runPose(this.runPh);p.rx+=this.lean;p.roll=this.roll;p.tz-=this.roll*.4;p.hy+=this.roll*.5;const h=this.hip;p.ry+=h;p.ty-=h*.75;p.hy-=h*.2;return p}
    if(s==='air')return airPose(this.vy,this.t,this.flip);if(s==='launched')return launchedPose(this.st,this.spin);if(s==='down')return{...REST,...BRACE};if(s==='ko')return{...REST,...DOWN};if(s==='block'){const p={...REST,...BLOCK};p.rx+=this.lean*.6;return p}if(s==='held')return HELD;if(s==='win')return WIN(this.t);
    if(LIMBO[s])return LIMBO[s](this);
    if(s==='stance'){const p=stancePose(this.t);p.rx+=this.lean*.7;p.roll+=this.roll*.5;return p}return idlePose(this.t,false)}
  update(dt){this.t+=dt;this.st+=dt;let p;
    if(this.act){const a=this.act,t0=a.t;a.t+=dt;p=clipPose(a.m,Math.min(a.t,a.m.len));for(const[h,n]of a.m.ev)if(t0<h&&a.t>=h&&this.onEvent&&this.act===a)this.onEvent(n,a.name);if(this.act===a&&a.t>=a.m.len){this.cur=p;this.stop()}}
    if(!this.act){p=this.basePose(dt)}else if(this.act.t===0)p=this.cur;
    if(this.fade<1){this.fade=Math.min(1,this.fade+dt/this.fadeT);p=lerpPose(this.from,p,sm(this.fade))}
    this.cur=p;const flying=/^(air|launched|held|sit|hover|swim)$/.test(this.state);this.airK+=((flying?1:0)-this.airK)*Math.min(1,dt*22);
    const q=this.loose.add(p,this.act?.5:.75);if(this.squash>.01){const k=this.squash;q.lh-=.75*k;q.rh-=.75*k;q.lk+=1.35*k;q.rk+=1.35*k;q.tx+=.35*k;q.laz+=.4*k;q.raz+=.4*k;this.squash*=Math.exp(-dt*9)}
    if(this.mech)this.heavy(q,dt);if(this.scy||this.sk>.01)this.reaper(q,dt);this.rig.apply(q,this.airK);if(this.tilt){this.g.quaternion.setFromUnitVectors(UP,this.tilt).multiply(QY.setFromAxisAngle(UP,this.yaw));this.tilt=null}else this.g.rotation.set(0,this.yaw,0);
    let d=this.yaw-this.lastYaw;d=((d+Math.PI)%6.28319+6.28319)%6.28319-Math.PI;this.lastYaw=this.yaw;if(dt>0){this.yawV+=(clamp(d/dt,-12,12)-this.yawV)*Math.min(1,dt*10);this.stepLoose(dt);const n=Math.max(1,Math.round(dt*200));for(let k=0;k<n;k++)this.stepCape(dt/n)}}
  // everything a mech does looks heavy: arms hang wide, legs apart, punches go down at people
  heavy(q,dt){const a=this.act,s=this.state,free=!a&&/^(stance|run|idle|air)$/.test(s);this.hv=(this.hv||0)+((free?1:0)-(this.hv||0))*Math.min(1,dt*9);const k=this.hv,b=Math.sin(this.t*2.2),run=s==='run',to=(n,v,w=1)=>{q[n]+=(v-q[n])*k*w};
    if(a&&/^p[1-4]$/.test(a.name)){q.lax*=.72;q.rax*=.72;q.tx+=.24}
    if(run){to('lax',q.lax*.55-.12);to('rax',q.rax*.55-.12);to('le',-.6);to('re',-.55);to('tx',.24);to('rx',.08);to('lh',q.lh*.8);to('rh',q.rh*.8)}
    else{to('lax',-.3+.03*b);to('rax',-.18-.03*b);to('le',-.62);to('re',-.5);to('tx',.12+.02*b);to('ty',-.06);to('hx',-.02);to('hy',.05);to('lh',-.3,.8);to('lk',.42,.8);to('rh',.1,.8);to('rk',.36,.8)}
    to('laz',.3);to('raz',.3);to('lz',.13);to('rz',.13)}
  // walking around with a scythe: the right hand carries it upright, the left stays low
  reaper(q,dt){const s=this.state,on=this.scy&&!this.act&&/^(stance|run|idle|air|block)$/.test(s);this.sk=(this.sk||0)+((on?1:0)-(this.sk||0))*Math.min(1,dt*14);const k=this.sk,run=s==='run',to=(n,v)=>{q[n]+=(v-q[n])*k};to('rax',run?-.35+q.rax*.12:-.42+.03*Math.sin(this.t*2.4));to('re',-1.2);to('raz',.3);to('ray',.1);if(!run){to('lax',-.35);to('le',-1);to('laz',.28);to('ty',-.28);to('hy',.26)}}
  stepCape(h){this.ck+=h;const{off,vel}=this,clock=this.ck,yw=clamp(this.yawV,-8,8),fall=Math.min(120,Math.max(0,-this.sink)),b=this.rig.b,lean=Math.sin(b.root.rotation.x+b.torso.rotation.x),acc=[];
    for(let r=1;r<NR;r++)for(let c=0;c<NC;c++){const i=r*NC+c,o=off[i],v=vel[i],t=r/(NR-1),up=off[i-NC],dn=r<NR-1?off[i+NC]:null,L=c?off[i-1]:null,Rr=c<NC-1?off[i+1]:null;
      const f=k=>{let a=-(11-5*t)*o[k];if(dn)a+=210*(dn[k]-2*o[k]+up[k]);else a+=150*(up[k]*(NR/(NR-1))-o[k]);if(L)a+=45*(L[k]-o[k]);if(Rr)a+=45*(Rr[k]-o[k]);return a};
      let ax=f('x')-1.9*v[0]-yw*26*t,az=f('y')-1.9*v[1]-yw*yw*9*t+430*lean*t-(this.wind+fall*8)*t*(1+.22*Math.sin(clock*19-r*.9+c*1.3))-(7+7*Math.sin(clock*1.7-r*.55+c*.5))*t;acc.push([i,ax,az,t,r])}
    for(const[i,ax,az,t,r]of acc){const v=vel[i],o=off[i];v[0]+=ax*h;v[1]+=az*h;o.x+=v[0]*h;o.y+=v[1]*h;let front=.6+4.5*t;const Y=TOP-LEG-t*LEN;if(Y<43)for(const[kz,fz]of this.rig.legZ){const q=(43-Y)/25,z=q<1?kz*q:kz+(fz-kz)*Math.min(1,q-1);front=Math.min(front,z-5.5-restZ(r))}
      if(o.y>front){o.y=front;v[1]*=-.25}const m=.82*t*LEN,d=o.length();if(d>m){o.multiplyScalar(m/d);v[0]*=.6;v[1]*=.6}}}
  stepLoose(dt){const a=clamp((this.yawV-this.lastV)/dt,-90,90),w=this.yawV,fall=Math.min(90,Math.max(0,-this.sink)),n=Math.max(1,Math.round(dt*180)),h=dt/n,B=this.fab,busy=this.state==='run'?1:0;this.lastV=w;
    const go=(o,target,f=0)=>{o.v+=(o.k*(target-o.x)-o.c*o.v+f)*h;o.x+=o.v*h},jog=busy*Math.sin(this.runPh*2)*60;
    for(let i=0;i<n;i++){this.loose.step(h,w,a,fall);go(B.swirl,-w*.03,-a*1.1);go(B.sx,0,-w*9);go(B.sz,busy*-.4);go(B.rip,Math.min(.075,Math.abs(w)*.007+busy*.03+fall*.0008));go(B.dx,0);go(B.dy,0);go(B.dz,0);
      for(const s of['l','r']){const o=s==='l'?1:-1;go(B[s+'x'],0,-a*2.2-w*7+o*w*w*1.2);go(B[s+'z'],fall*.05,w*w*3.2+jog+fall*3+Math.abs(a)*.5);if(B[s+'z'].x<0){B[s+'z'].x=0;B[s+'z'].v*=-.35}for(const k of['x','z']){const q=B[s+k];if(Math.abs(q.x)>13){q.x=13*Math.sign(q.x);q.v*=-.2}}}}
    for(const k of['dx','dy','dz','sx','sz'])if(Math.abs(B[k].x)>4){B[k].x=4*Math.sign(B[k].x);B[k].v=0}B.swirl.x=clamp(B.swirl.x,-.4,.4);this.ripT+=dt*(5+Math.abs(w)*2);const u=this.u;
    u.swirl.value=B.swirl.x;u.flare.value=Math.min(.2,w*w*.0035+fall*.0012);u.sway.value.set(B.sx.x,B.sz.x);u.ripple.value.set(B.rip.x,this.ripT);u.tapD.value.set(B.dx.x,B.dy.x,B.dz.x);u.strL.value.set(B.lx.x,B.lz.x);u.strR.value.set(B.rx.x,B.rz.x)}
  // ---- touch (menu screen): find what a finger is on, then push it
  pick(ray){this.g.updateMatrixWorld(true);const p=this.proxy.geometry.attributes.position;for(let r=0;r<NR;r++)for(let c=0;c<NC;c++){const o=this.off[r*NC+c],l=LEN*r/(NR-1),w=(13+7*r/(NR-1))/HALF;p.setXYZ(r*NC+c,nodeX(c)*w+o.x,TOP-Math.sqrt(Math.max(0,l*l-o.lengthSq())),restZ(r)+o.y)}
    p.needsUpdate=true;this.proxy.geometry.computeBoundingSphere();this.proxy.geometry.computeBoundingBox();this.proxy.visible=true;const h=ray.intersectObject(this.proxy)[0];this.proxy.visible=false;const b=ray.intersectObjects(this.boxes)[0];
    if(h&&!(b&&b.distance<h.distance-4))return{cape:true,c:h.uv.x*(NC-1),r:(1-h.uv.y)*(NR-1)};if(!b)return null;const bone=b.object.parent.name,o=PIV[bone];return{bone,p:b.object.parent.worldToLocal(b.point.clone()).add(new THREE.Vector3(o[0],o[1]+LEG,o[2]))}}
  push(t,camA,dx,dy,into=0){const rel=this.yaw-camA,c=Math.cos(rel),q=Math.sin(rel);
    if(t.cape){const X=c*dx,Z=q*dx-Math.hypot(dx,dy)*.35-Math.max(0,dy)*.7;for(let r=1;r<NR;r++)for(let k=0;k<NC;k++){const i=r*NC+k,g=Math.exp(-(((k-t.c)/2.2)**2)-(((r-t.r)/3.6)**2))*Math.min(1,r/(NR-1)*2.2);this.off[i].x+=X*g*.7;this.off[i].y+=Z*g*.55;this.vel[i][0]+=X*g*5;this.vel[i][1]+=Z*g*5}return}
    const X=c*dx+q*into,Z=q*dx-c*into,F=this.fab;this.loose.push(t.bone,X,dy,Z,.17);F.dx.v+=X*9;F.dy.v+=dy*9;F.dz.v+=Z*9;F.rip.v+=Math.hypot(dx,dy,into)*.03;this.u.tapP.value.copy(t.p);
    if(t.bone==='torso'||t.bone==='head')for(const s of['l','r']){F[s+'x'].v+=X*4;F[s+'z'].v+=Math.abs(Z)*4+Math.abs(X)*1.5+Math.max(0,dy)*3}}
}

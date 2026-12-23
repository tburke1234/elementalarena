// What the 108 mixed-element powers do. One entry per power, in the same order as elements.js.
//   c = body animation: [seconds, [moments when go / go2 / go3 happen], 'time pose  time pose! …']   (! = snap into it)
//   go(r,e,o) = the key moment.  st(r,dt,e,o) = every frame after that, until it returns true.  e = who used it, o = the other fighter
//   buff = something that stays on you: {time, speed, armor, …}.  held = things in the hands during the move, wear = things worn during the buff
//   d = how the bot dodges it: run, jump or guard.  far = how much the camera pulls back
// Everything runs on both screens of an online match; only the deciding side changes health and positions (hit, give, put, carry, ride do that check).
const makePowers=K=>{
const{THREE,foe,hyp,rnd,clamp,sm,wrap,angTo,flat,hurt,zap,sap,heal,blaze,flame,chunks,ringFx,boltFx,bit,dust,rubble,lightAt,spawn,markOf,setMark,rayOf,sphere,slab,floorAt,solidW,blocked,aimAt,onAim,lk,lf,isGuest,PAL,RAD,HP,jolt,fight,dropRock,armored,things,walls,beamDir,say,wipe}=K,
 S=Math.sin,C=Math.cos,PI=Math.PI,abs=Math.abs,own=()=>!isGuest(),rand=Math.random,WHITE=PAL('steam'),CORN=['#ffffff','#fff6d8','#ffffff','#fff3cf','#ffe08a','#ffffff','#fff6d8'].map(c=>new THREE.Color(c)),EARTH=PAL('earth');
// ---- one live power
class Act{
  constructor(e,w,seed){const o=foe(e),p=e.pos,on=onAim(e)&&flat(p,o.pos)<950;this.kind='x';this.e=e;this.w=w;this.el=w.el;this.pal=PAL(w.el);this.t=0;this.n=0;this.s=seed;this.objs=[];this.a=on?angTo(p,o.pos):aimAt(e);if(flat(p,o.pos)<8)this.a=e.f.yaw;this.fx=S(this.a);this.fz=C(this.a);
    this.x=clamp(on?o.pos.x:p.x+this.fx*260,-RAD,RAD);this.q=clamp(on?o.pos.z:p.z+this.fz*260,-RAD,RAD);this.r=60;this.ex=p.x;this.ey=p.y;this.ez=p.z}
  R(){this.s=(this.s*16807+11)%2147483647;return this.s/2147483647}                 // dice both screens agree on
  RR(a){return(this.R()*2-1)*a}
  m(shape,x=0,y=0,z=0,s=1,ry=0){const m=spawn(shape,this.el)||new THREE.Object3D();m.position.set(x,y,z);m.scale.setScalar(s);m.rotation.set(0,ry,0,'YXZ');this.objs.push(m);return m}
  add(m){if(m)this.objs.push(m);return m||new THREE.Object3D()}
  mark(R,x=this.x,z=this.q){this.r=R+20;const m=this.add(markOf(this.el,R));m.R=R;if(m.children.length)setMark(m,x,z,.05);return m}
  aim(m,k,x=this.x,z=this.q){if(m.children.length)setMark(m,x,z,clamp(k,.02,1))}
  chase(sp,dt){const o=foe(this.e),dx=o.pos.x-this.x,dz=o.pos.z-this.q,d=hyp(dx,dz)||1,s=Math.min(d,sp*dt);this.x=clamp(this.x+dx/d*s,-RAD,RAD);this.q=clamp(this.q+dz/d*s,-RAD,RAD);return d}
  near(R,top=150,x=this.x,z=this.q,low=-70){const o=foe(this.e);return!o.heldBy&&o.inv<=0&&o.hp>0&&fight()&&hyp(o.pos.x-x,o.pos.z-z)<R&&o.pos.y<top&&o.pos.y>low}
  front(range,half,dy=120){const e=this.e,o=foe(e),d=flat(e.pos,o.pos);return!o.heldBy&&o.inv<=0&&fight()&&d<range&&abs(o.pos.y-e.pos.y)<dy&&(d<30||abs(wrap(angTo(e.pos,o.pos)-e.f.yaw))<half)}
  hit(dmg,h={}){const o=foe(this.e);if(h.from)h.a=hyp(o.pos.x-h.from[0],o.pos.z-h.from[1])>6?Math.atan2(o.pos.x-h.from[0],o.pos.z-h.from[1]):this.a;return zap(this.e,this.w,{dmg,k:120,...h})}
  give(k,s){const o=foe(this.e);if(!own()||!fight()||armored(o)||o.hp<=0||o.S.parry>0||o.S.pok>0||o.blocking&&!this.w.big)return;o.S[k]=Math.max(o.S[k]||0,s);if(k==='fear'||k==='chicken'||k==='bear'){dropRock(o);o.f.act=null;o.buff=null}}
  put(x,y,z,who=foe(this.e)){if(own()&&!armored(who)){who.pos.set(x,y,z);who.v.set(0,0,0);if(y>4)who.air=true}}
  // take hold of them: until letgo they go wherever carry puts them
  grab(){const o=foe(this.e);if(isGuest())return'net';if(o.S.parry>0){K.parried(o);return false}if(armored(o)||o.inv>0||o.heldBy||o.hp<=0||!fight()||o.tstop>0)return false;dropRock(o);o.ice=0;o.bubble=o.bubble>0?1e-6:0;o.f.act=null;o.buff=null;o.down=o.stun=0;o.blocking=false;this.got=true;o.S.held=.2;return true}
  carry(x,y,z,hide){const o=foe(this.e);if(!this.got||isGuest())return;if(o.inv>0||o.hp<=0||!fight()){this.got=false;return}o.S.held=.12;if(hide)o.S.gone=.12;o.pos.set(x,y,z);o.v.set(0,0,0);o.air=true;o.launched=false}
  letgo(dmg,h={}){const o=foe(this.e);if(isGuest()){return'net'}if(!this.got)return false;this.got=false;o.S.held=0;o.S.gone=0;return this.hit(dmg,h)}
  // move yourself along a path. false once somebody knocks you out of it
  ride(x,y,z){const e=this.e;if(isGuest())return true;if(e.stun>0||e.launched||e.heldBy||e.S.held>0||e.down>0||e.hp<=0)return false;e.S.ride=.08;e.pos.set(x,y,z);e.v.set(0,0,0);e.air=true;return true}
  buff(){const e=this.e;if(own())e.buff={w:this.w,t:this.w.buff.time,n:this.w.buff.n||0}}
  on(){return this.e.buff?.w===this.w}
  puff(x,y,z,big=1,pal=this.pal){blaze(x,y,z,26*big|0,230*big,9+3*big,pal,40);chunks(x,Math.max(0,y-20),z,8*big|0,200*big,6+big*2,pal);jolt(2*big)}
  bang(x,z,R,big=2){const p=this.pal;blaze(x,40,z,60*big|0,360*big,13+big*3,p,60);blaze(x,12,z,30*big|0,520*big,11+big*2,p,40);chunks(x,0,z,22*big|0,300*big,8+big*2,p);dust(x,0,z,16*big|0,260*big);ringFx(x,4,z,R*.8,p,30*big|0,9+big*2,90);lightAt(x,90,z,2*big);jolt(6*big)}
}
const gnd=(x,z)=>floorAt(x,z,60)>-50;
// a cord of glowing blocks between two points
const rope=(ax,ay,az,bx,by,bz,n,size,pal,wob=0,sag=0)=>{for(let i=0;i<=n;i++){const u=i/n,k=S(u*PI);flame(ax+(bx-ax)*u+rnd(wob)*k,ay+(by-ay)*u-sag*k+rnd(wob)*k,az+(bz-az)*u+rnd(wob)*k,0,0,0,size,.045,0,pal)}};
// a body of many pieces following the path its head took
const trail=(r,gap=8,max=200)=>{const T=r.trail||(r.trail=[]),h=r.p;if(!T[0]||h.distanceTo(T[0])>gap){T.unshift(h.clone());if(T.length>max)T.pop()}},along=(r,i)=>r.trail[Math.min(r.trail.length-1,i)]||r.p;
const body=(r,L,step,size)=>L.forEach((m,i)=>{const a=along(r,2+i*step),b=along(r,i*step);m.position.copy(a);m.scale.setScalar(size(i));if(a.distanceToSquared(b)>1)m.lookAt(b)});
// a runner on the floor: turns toward them, stops at the edge
const run=(r,sp,turn,dt)=>{const o=foe(r.e);r.h=r.h??r.a;r.h+=clamp(wrap(Math.atan2(o.pos.x-r.x,o.pos.z-r.q)-r.h),-turn*dt,turn*dt);const x=r.x+S(r.h)*sp*dt,z=r.q+C(r.h)*sp*dt;if(gnd(x,z)&&!solidW(x,30,z)){r.x=x;r.q=z;return true}return false};
// something in flight. returns 'hit', 'wall' or nothing. Mirrors and force fields send it back
const fly=(r,s,dt,R,o=foe(r.e))=>{s.p.addScaledVector(s.v,dt);r.p=s.p;r.v=s.v;r.shot=true;r.x=s.p.x;r.q=s.p.z;if(!o.heldBy&&o.inv<=0&&o.hp>0&&!o.buff?.w.buff.ghost&&hyp(s.p.x-o.pos.x,s.p.z-o.pos.z)<R&&s.p.y>o.pos.y-16&&s.p.y<o.pos.y+126){if(o.buff?.w.buff.reflect&&!r.w.big){back(r,s,o);return}return'hit'}if(solidW(s.p.x,s.p.y,s.p.z))return'wall'};
const back=(r,s,o)=>{r.e=o;const f=foe(o),sp=hyp(s.v.x,s.v.z)*1.15||600,a=angTo(s.p,f.pos);s.v.set(S(a)*sp,Math.max(0,-s.v.y*.3),C(a)*sp);blaze(s.p.x,s.p.y,s.p.z,18,190,9,WHITE,0)};
const shotAt=(r,sp,y=76,side=0,lead=.35)=>{const e=r.e,o=foe(e),p=new THREE.Vector3(e.pos.x+r.fx*50+r.fz*side,e.pos.y+y,e.pos.z+r.fz*50-r.fx*side),on=onAim(e),D=Math.max(40,flat(p,o.pos)),T=D/sp;return{p,T,on,v:new THREE.Vector3(on?(o.pos.x+o.v.x*T*lead-p.x)/T:r.fx*sp,on?clamp((o.pos.y+52-p.y)/T,-520,420):e.air?-150:-12,on?(o.pos.z+o.v.z*T*lead-p.z)/T:r.fz*sp)}};
const lob=(r,T,y=80)=>{const e=r.e,p=new THREE.Vector3(e.pos.x+r.fx*45,e.pos.y+y,e.pos.z+r.fz*45);return{p,v:new THREE.Vector3((r.x-p.x)/T,(10-p.y+.5*900*T*T)/T,(r.q-p.z)/T)}};
const face=(m,v)=>m.lookAt(m.position.x+v.x,m.position.y+v.y,m.position.z+v.z);
// the spot on the floor somebody is looking at: [x, z, direction]. Looking at the other fighter, or close to them, means right under them
const lookSpot=(e,o)=>{const l=K.look(e),d=flat(e.pos,o.pos),to=angTo(e.pos,o.pos);let a=to,q=d;if(K.human(e)){a=l[1];q=320;if(l[0]){q=600;if(l[6]<-.02){const t=(l[3]-e.pos.y)/-l[6],x=l[2]+l[5]*t-e.pos.x,z=l[4]+l[7]*t-e.pos.z;if(x*S(a)+z*C(a)>0){a=Math.atan2(x,z);q=hyp(x,z)}else q=0}}if(abs(wrap(to-a))<(l[0]?.22:.45)&&q>d-140){a=to;q=d}}
 q=clamp(q,K.human(e)?120:0,600);while(q>0&&!gnd(e.pos.x+S(a)*q,e.pos.z+C(a)*q))q-=20;return[e.pos.x+S(a)*q,e.pos.z+C(a)*q,a]};
// two-part limbs: strut puts one part between its two ends (top a, bottom b), bend finds the knee or elbow, w = the way it bends
const V3=(x,y,z)=>new THREE.Vector3(x,y,z),strut=(m,a,b,fx,fz)=>{const y=V3().subVectors(a,b).normalize(),x=V3().crossVectors(y,V3(fx,.001,fz)).normalize(),z=V3().crossVectors(x,y);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))},
 bend=(a,b,A,B,w)=>{const d=V3().subVectors(b,a),c=Math.min(d.length(),A+B-.5);d.normalize();const k=clamp((A*A+c*c-B*B)/(2*A*c),-1,1),q=w.clone().addScaledVector(d,-w.dot(d)).normalize();return a.clone().addScaledVector(d,A*k).addScaledVector(q,A*Math.sqrt(1-k*k))};
const outside=(x,z)=>hyp(x,z)>RAD+60;
// ---- the poses the animations are made of
const Q={S:STANCE,
 back:{tx:.1,ty:-.75,ry:-.3,rax:.8,raz:.3,re:-1.6,lax:-1.2,le:-.5,hy:.6,lh:-.7,lk:.7,rh:.3,rk:.7,rf:.3},
 fwd:{tx:.3,ty:.62,ry:.25,hy:-.55,rax:-1.55,re:-.04,lax:.5,laz:.4,le:-1.3,lh:-.95,lk:.8,rh:.65,rk:.25,rf:1,z:8},
 up:{...both({ax:-2.95,az:.15,e:-.2,h:-.05,k:.15}),tx:-.25,hx:-.3,y:5},
 slam:{...both({ax:-.75,az:.12,e:-.1,h:-1.2,k:1.7}),tx:.85,hx:-.3,rh:-.7,rk:1.5},
 push:{...both({ax:-1.55,e:-.08,ay:.15}),tx:.36,hx:-.3,lh:-1,lk:.9,rh:.65,rk:.25,rf:1,z:9},
 curl:{...both({ax:-.6,e:-2.25,ay:.5,h:-.75,k:1.25}),tx:.45,hx:.25},
 cross:{...both({ax:-1.15,e:-1.95,ay:.8,h:-.25,k:.45}),tx:.1,hx:.2},
 tee:{...both({ax:-.1,az:1.5,e:-.1,z:.3,h:-.1,k:.2}),tx:-.18,hx:-.25,y:4},
 vee:{...both({ax:-.3,az:2.3,e:-.15,z:.35}),tx:-.2,hx:-.35,y:10},
 point:{rax:-1.5,re:0,ray:.1,ty:.35,ry:.1,hy:-.3,lax:.15,laz:.75,le:-1.7,lh:-.35,lk:.4,rh:.2,rk:.3},
 sky:{rax:-3.05,re:0,raz:.05,lax:.15,laz:.75,le:-1.7,hx:-.45,tx:-.12,lh:-.2,lk:.25,rh:.15,rk:.2},
 kneel:{...both({ax:-.95,az:.2,e:-.25}),tx:.95,hx:-.5,lh:-1.75,lk:2.2,rh:-.05,rk:2,rf:1},
 knee:{...both({ax:-.4,az:1,e:-1.1}),lh:-1.8,lk:1.8,rh:.05,rk:.12,tx:-.12},
 stomp:{...both({ax:.35,az:.85,e:-.5}),tx:.4,hx:-.3,lh:-.75,lk:1.05,rh:.4,rk:.55},
 hug:{...both({ax:-1.4,az:.95,e:-.5}),tx:.2,lh:-.6,lk:.6,rh:.3,rk:.4},
 pull:{...both({ax:-.85,e:-2.15,ay:.1}),tx:-.38,hx:.2,lh:-1,lk:.8,rh:.15,rk:1,z:-6},
 horn:{...both({ax:-1.75,e:-2.05,ay:.6}),tx:-.2,hx:-.2,lh:-.3,lk:.4,rh:.2,rk:.3},
 yell:{...both({ax:.45,az:.9,e:-1.2}),tx:.4,hx:-.55,lh:-.7,lk:.9,rh:.4,rk:.4},
 sw0:{rax:-2.5,raz:.5,re:-1.2,lax:-2.1,lay:.6,le:-1.4,ty:-.75,ry:-.35,hy:.6,lh:-.4,lk:.6,rh:.2,rk:.6},
 sw1:{rax:-1.2,re:-.1,ray:.55,lax:-1.2,lay:-.1,le:-.4,ty:.85,ry:.45,tx:.4,hy:-.6,lh:-1,lk:1,rh:.6,rk:.3,z:8},
 dab:{rax:-2.2,raz:.95,re:-.05,lax:-1.9,le:-2,lay:.9,hx:.55,hy:.5,tz:.22,lh:-.2,lk:.3,rh:.2,rk:.3},
 snap:{rax:-1.65,re:-1.35,raz:.25,lax:.1,laz:.55,le:-1.5,ty:.2,hy:-.2},
 snap2:{rax:-1.75,re:-.75,raz:.45,lax:.1,laz:.55,le:-1.5,ty:.35,hy:-.3},
 rock1:{lax:-.95,laz:.6,le:-1.2,rax:-.3,re:-1.7,ray:.6,tx:-.25,hx:.35,lz:.3,rz:.3,lh:-.4,lk:.7,rk:.7,rh:-.2},
 rock2:{lax:-1.1,laz:.7,le:-1.1,rax:.1,re:-1.4,ray:.4,tx:.35,hx:-.4,lz:.3,rz:.3,lh:-.6,lk:1,rk:1,rh:-.4},
 dj:{rax:-1.15,re:-.95,lax:-2,laz:.35,le:-2.3,hx:.25,hz:.25,tx:.15},
 pray:{...both({ax:-1.2,e:-1.7,ay:.7}),hx:.35,tx:.05},
 flex:{...both({ax:-.25,az:1.5,e:-2.1}),tx:-.2,hx:-.15,lz:.25,rz:.25,lh:-.3,lk:.45,rk:.45,rh:-.1},
 hips:{...both({ax:.3,az:.8,e:-1.75,z:.2}),tx:-.18,hx:-.25},
 dive:{...both({ax:-2.95,az:.1,e:-.05,h:.1,k:.15,f:1}),rx:1.25,hx:-.7,y:6},
 tuck:{...both({ax:-1.1,e:-1.7,ay:.4,h:-1.9,k:2.2,f:1}),tx:.75,hx:.4},
 hang:{...both({ax:-3.05,az:.08,e:-.35}),tx:-.05,hx:-.1,lh:-1.1,rh:-.7,lk:.9,rk:1.1,lf:.8,rf:.8},
 hang0:{...both({ax:-3,az:.05,e:-.15,h:.45,k:.95,f:.9}),tx:.12,hx:-.45,rh:.75,rk:.7},
 hang1:{...both({ax:-3,az:.06,e:-.45,h:-1.7,k:1.9,f:.7}),tx:.3,hx:-.2},
 kick2:{...both({ax:-2.75,az:.12,e:-.15,h:-1.75,k:.06,f:-.1}),tx:-.1,hx:.3,lh:-1.5,lk:.25},
 soar:{...both({ax:-.9,az:1.35,e:-.15,h:.15,k:.5,f:.8}),tx:-.15,hx:-.4,lh:-.55,lk:1.1},
 kick:{...both({ax:.7,az:.6,e:-.5}),rx:-.65,hx:.5,rh:-1.6,rk:.05,lh:-1.1,lk:1.5},
 sit:{...both({ax:-1.15,e:-.55,ay:.1,h:-1.35,k:1.5,z:.4}),tx:.22,hx:-.15},
 surf:{lax:-.6,laz:1.1,le:-.3,rax:.3,raz:1.2,re:-.3,ry:-1.1,hy:1,tx:.2,lh:-.7,lk:.9,rh:-.3,rk:.9,lz:.35,rz:.35},
 bow:{...both({ax:.6,az:.35,e:-.2}),tx:1.05,hx:.3,lh:-.2,lk:.3},
 flop:{...both({ax:.2,az:1.2,e:-.4}),tx:-.4,hx:-.55,lh:-.4,lk:.8,rh:-.1,rk:.9},
 stiff:{...both({ax:0,az:0,e:0,h:0,k:0})},
 shrug:{...both({ax:-.5,az:.7,e:-1.75,ay:-.5}),hz:.25,hx:-.1},
 cast:{lax:-1.6,laz:.5,le:-.25,rax:-2.4,raz:.4,re:-.9,tx:-.12,ty:-.35,hy:.3,lh:-.5,lk:.6,rh:.3,rk:.4},
 whirl:{...both({ax:-.2,az:1.45,e:-.2}),tx:.25,lh:-.5,lk:1,rh:.2,rk:.9},
 stir:{rax:-1,re:-.9,ray:.5,lax:-1,le:-.9,lay:.5,tx:.35,hx:.1,lh:-.5,lk:.7,rh:.1,rk:.6}};
const clip=([len,ev,seq,x={}])=>({len,cancel:x.cancel??len*.8,fade:x.fade??.07,ev:ev.map((t,i)=>[t,'x'+(i?i+1:'')]),keys:seq.trim().split(/\s\s+/).map(s=>{const[t,n,...mods]=s.split(' '),hard=n.endsWith('!'),q={...Q[n.replace('!','')]};if(!Q[n.replace('!','')])throw Error('pose '+n);for(const m of mods){const[k,v]=m.split('=');q[k]=(k==='ry'||k==='rx'?q[k]||0:0)+ +v}return hard?[+t,q,1]:[+t,q]})});
const HAND=[0,-22,5],HR='foreR',HL='foreL',T0=(r,dt,a)=>r.t>=a&&r.t-dt<a; // T0: true on the one frame that passes moment a
const X={};
// ======== LAVA
X.lava=[
 {c:[.8,[.2],'0 S  .12 back  .22 fwd!  .5 fwd  .8 S'],go(r){r.f=r.m('fist',0,0,0,1);r.L=[];for(let i=0;i<6;i++)r.L.push(r.m('cball',0,0,0,1.5));jolt(4)},
  st(r,dt,e){const u=r.t<.13?sm(r.t/.13):r.t<.26?1:1-sm((r.t-.26)/.22),y=e.f.yaw,sx=S(y),sz=C(y),D=50+u*235,X=e.pos.x+sx*D,Z=e.pos.z+sz*D,Y=e.pos.y+72;r.f.position.set(X,Y,Z);r.f.rotation.y=y;r.f.scale.setScalar(.55+.5*u);r.L.forEach((m,i)=>{const q=40+(D-60)*(i/6);m.position.set(e.pos.x+sx*q,Y,e.pos.z+sz*q);m.rotation.set(i,i*2,r.t*4)});flame(X+rnd(40),Y+rnd(30),Z+rnd(40),rnd(30),70,rnd(30),10,.4,60,r.pal);lightAt(X,Y,Z,2);
   if(!r.done&&r.near(74,e.pos.y+140,X,Z,e.pos.y-90)){r.done=1;r.hit(11,{up:190,k:430,a:y,fx:{burn:1.5}});r.puff(X,Y,Z,1.6)}return r.t>.48}},
 {c:[.6,[.25],'0 S  .16 knee  .26 stomp!  .6 S'],buff:{time:6.5,speed:1.2},go(r,e){r.buff();r.T=[];r.puff(e.pos.x,8,e.pos.z,1.4)},
  st(r,dt,e,o){const p=e.pos,L=r.T,l=L[L.length-1];if(r.on()&&!e.air&&(!l||hyp(l[0]-p.x,l[1]-p.z)>24))L.push([p.x,p.z,r.t]);while(L.length&&r.t-L[0][2]>3.6)L.shift();r.acc=(r.acc||0)+dt*L.length*9;while(r.acc>1&&L.length){r.acc--;const q=L[rand()*L.length|0];flame(q[0]+rnd(16),4,q[1]+rnd(16),rnd(8),50+rand()*60,rnd(8),10+rand()*9,.45,90,r.pal)}
   r.n-=dt;if(r.n<=0&&o.pos.y<26&&o.inv<=0&&L.some(q=>hyp(q[0]-o.pos.x,q[1]-o.pos.z)<34)){r.n=.25;sap(o,2.6,{burn:1},r.el)}return r.t>1&&!r.on()&&!L.length}},
 {c:[1,[.35],'0 S  .2 kneel  .36 up!  .75 up  1 S'],d:'run',go(r,e,o){const[x,z,a]=lookSpot(e,o);r.vx=r.x=x;r.vz=r.q=z;r.r=130;if(own())e.f.yaw=a;r.V=r.m('volc',x,-200,z,1);r.G=r.m('volcL',x,-200,z,1.03);r.L=[];r.c=0;jolt(7)},
  st(r,dt,e,o){const U=.55,N=18,g=.3,E=U+N*g+1.6,vx=r.vx,vz=r.vz,k=sm(r.t/U)*(1-sm((r.t-E)/.5)),kick=Math.exp(-(r.t-(r.last||0))*9),sh=r.t<U?3:2.2*kick;
   for(const m of[r.V,r.G])m.position.set(vx+rnd(sh),-136*(1-k),vz+rnd(sh));r.V.scale.set(1+.05*kick,1-.05*kick,1+.05*kick);r.G.scale.set(1.03+.05*kick,1.03-.05*kick,1.03+.05*kick);
   if(r.t<U){dust(vx+rnd(90),0,vz+rnd(90),2,160);jolt(4)}else if(r.t<E){for(let i=0;i<2;i++)flame(vx+rnd(22),124,vz+rnd(22),rnd(50),150+rand()*160,rnd(50),12+rand()*12,.55,60,r.pal);if(rand()<.35)flame(vx+rnd(20),150,vz+rnd(20),rnd(40),130,rnd(40),22,1.1,40,PAL('metal'));lightAt(vx,150,vz,2.2)}
   if(r.t>.3&&!r.up){r.up=1;rubble(vx,0,vz,30,420,10);dust(vx,0,vz,24,380);if(r.near(125,130,vx,vz))r.hit(7,{up:430,k:360,from:[vx,vz],fx:{burn:.8}})}
   if(own()&&k>.5)for(const w of[e,o]){const p=w.pos,dx=p.x-vx,dz=p.z-vz,d=hyp(dx,dz)||1,R=94-p.y*.44;if(p.y<130&&d<R&&!w.heldBy&&!(w.S.held>0)){const q=Math.min(R-d,600*dt);p.x+=dx/d*q;p.z+=dz/d*q}}
   while(r.n<N&&r.t>U+.2+r.n*g){const a=r.R()*6.283,q=130+r.R()*300,j1=r.RR(74),j2=r.RR(74),T=.95+r.R()*.25,rock=r.n%3===1,wild=r.n%4===3;let x=wild?vx+S(a)*q:o.pos.x+o.v.x*.5+j1,z=wild?vz+C(a)*q:o.pos.z+o.v.z*.5+j2;const h=hyp(x,z);if(h>RAD){x*=RAD/h;z*=RAD/h}
     r.L.push({x,z,T,rock,t:0,w:a,k:r.mark(rock?58:52,x,z),m:r.m(rock?'rock':'cball',vx,130,vz,rock?1.9:2.3)});r.x=x;r.q=z;r.n++;r.last=r.t;blaze(vx,130,vz,16,300,13,r.pal,120);chunks(vx,120,vz,3,220,6,r.pal);jolt(3)}
   r.c-=dt;for(const l of r.L){if(l.gone)continue;l.t+=dt;const u=l.t/l.T;
     if(u<1){const x=vx+(l.x-vx)*u,z=vz+(l.z-vz)*u,y=130*(1-u)+450*l.T*l.T*u*(1-u)*1.5+6;l.m.position.set(x,y,z);l.m.rotation.set(l.w+r.t*7,l.w,r.t*5);r.aim(l.k,u,l.x,l.z);flame(x,y+(l.rock?20:10),z,rnd(24),30,rnd(24),l.rock?9:15,.4,0,l.rock?PAL('metal'):r.pal);continue}
     if(!l.d){l.d=1;l.m.visible=l.k.visible=false;if(l.rock){rubble(l.x,0,l.z,10,260,8);dust(l.x,0,l.z,10,240);jolt(5);if(r.near(66,95,l.x,l.z))r.hit(4,{k:190,up:240,from:[l.x,l.z],w:.6});l.gone=1;continue}
       blaze(l.x,14,l.z,22,240,12,r.pal,80);jolt(2.5);l.m=r.m('splat',l.x,1,l.z,.2,l.w);if(r.near(58,95,l.x,l.z))r.hit(2.3,{k:50,from:[l.x,l.z],w:.5,fx:{burn:.5}})}
     const v=l.t-l.T;l.m.scale.set(sm(v/.12)*(1-sm((v-1.5)/.4))+.01,1,sm(v/.12)*(1-sm((v-1.5)/.4))+.01);if(rand()<.25)flame(l.x+rnd(34),8,l.z+rnd(34),0,70,0,9,.4,60,r.pal);if(v>1.9){l.gone=1;l.m.visible=false}else if(v<1.5&&r.c<=0&&o.pos.y<14&&o.inv<=0&&!o.heldBy&&hyp(o.pos.x-l.x,o.pos.z-l.z)<48){r.c=.3;sap(o,1,{burn:.3},r.el)}}
   return r.t>E+.55}},
 {c:[1.5,[.35],'0 S  .22 knee  .36 stomp!  .7 kneel  1.2 kneel  1.5 S'],d:'safe',far:60,go(r){r.fl=r.m('lavaF',0,-90,0);const w=r.R()*6.283,k=190+r.R()*70;r.I=[[r.x+S(w)*k,r.q+C(w)*k]];for(let i=0;i<7;i++){const a=i/7*6.283+r.R(),q=170+r.R()*380;r.I.push([S(a)*q,C(a)*q])}r.M=r.I.map(([x,z])=>r.m('isle',x,-60,z,1,r.R()*6));r.n=0;jolt(8)},
  safe(r,p){return r.I.slice().sort((a,b)=>hyp(a[0]-p.x,a[1]-p.z)-hyp(b[0]-p.x,b[1]-p.z))[0]},
  st(r,dt,e,o){const T=6.6,k=sm((r.t-.9)/.35)*(1-sm((r.t-T+.5)/.5));r.fl.position.y=-46+k*(9+1.2*S(r.t*3));r.fl.rotation.y=.12*S(r.t*.4);r.M.forEach((m,i)=>m.position.y=-58+sm((r.t-i*.05)/.4)*(1-sm((r.t-T+.3)/.4))*20);if(r.t<.9)jolt(2+r.t*3);if(k<.6)return r.t>T+.2;
   for(let i=0;i<5;i++){const a=rand()*6.283,q=Math.sqrt(rand())*650;flame(S(a)*q,8,C(a)*q,rnd(20),130+rand()*170,rnd(20),13+rand()*16,.6,-90,r.pal)}lightAt(o.pos.x,30,o.pos.z,2);r.n-=dt;if(r.n<=0&&o.pos.y<16&&o.inv<=0&&!r.I.some(([x,z])=>hyp(x-o.pos.x,z-o.pos.z)<92)){r.n=.3;sap(o,2.5,{burn:.6},r.el);r.give('hop',.2);blaze(o.pos.x,10,o.pos.z,12,200,10,r.pal,60)}return r.t>T+.2}}];
// ======== NATURE
X.nature=[
 {c:[.7,[.3],'0 S  .18 bow  .32 kneel!  .5 kneel  .7 S'],d:'run',go(r,e){const d=Math.min(flat(e.pos,foe(e).pos)*.65,170);r.x=e.pos.x+r.fx*Math.max(80,d);r.q=e.pos.z+r.fz*Math.max(80,d);r.r=110;r.m('leafpot',r.x,0,r.q,1.4);r.T=r.m('chompT');r.B=r.m('chompB');r.V=Array.from({length:6},()=>r.m('stem'));r.h=r.a;r.c=.5;r.lu=0;r.puff(r.x,6,r.q,1)},
  st(r,dt,e,o){const g=sm(r.t/.4)*(1-sm((r.t-7.6)/.3));r.c-=dt;const d=hyp(o.pos.x-r.x,o.pos.z-r.q);r.h+=wrap(Math.atan2(o.pos.x-r.x,o.pos.z-r.q)-r.h)*Math.min(1,dt*6);if(r.c<=0&&r.n<3&&d<138&&o.pos.y<120&&fight()){r.c=1.35;r.lu=.001;r.n++;r.bx=d}if(r.lu){r.lu+=dt;if(!r.bit&&r.lu>.14){r.bit=1;if(r.near(150,130))r.hit(6,{k:60,stun:.7,from:[r.x,r.q]});jolt(3)}if(r.lu>.5)r.lu=r.bit=0}
   const l=r.lu?S(Math.min(1,r.lu/.3)*PI):0,D=14+l*Math.min(125,(r.bx||60)-6),Y=(86-l*30+4*S(r.t*4))*g,X=r.x+S(r.h)*D,Z=r.q+C(r.h)*D,op=r.lu?(r.lu<.14?.95:.05):.42+.12*S(r.t*7);for(const[m,s]of[[r.T,-1],[r.B,1]]){m.position.set(X,Y-s*(13+op*8),Z);m.rotation.set(s*op*.75,r.h,0);m.scale.setScalar(1.25*g+.01)}r.V.forEach((m,i)=>{const u=i/5,k=S(u*PI)*16;m.position.set(r.x+(X-r.x)*u*u-S(r.h)*k,Y*u*.9,r.q+(Z-r.q)*u*u-C(r.h)*k);m.scale.setScalar(g+.01)});return r.t>7.9}},
 {c:[1.6,[.1],'0 S  .1 sky!  .22 hang0 rx=.45  .4 hang0 rx=.5  .52 hang1 rx=.15  .6 kick2! rx=-.25  .82 kick2 rx=-.85  .98 tuck y=26 rx=-3  1.14 tuck y=26 rx=-5  1.28 soar rx=-6.28  1.6 S rx=-6.28',{cancel:1}],far:80,go(r,e,o){
    // a real pendulum: hips hang on a circle around the branch, from angle -A1 to A2
    const d=flat(e.pos,o.pos),on=onAim(e);r.D=on?clamp(d/.6,520,880):820;while(r.D>220&&!gnd(r.ex+r.fx*(r.D+230),r.ez+r.fz*(r.D+230)))r.D-=30;r.rv=gnd(r.ex+r.fx*(r.D+480),r.ez+r.fz*(r.D+480))?460:gnd(r.ex+r.fx*(r.D+330),r.ez+r.fz*(r.D+330))?300:120;
    r.A1=.62;r.A2=.88;r.R=r.D/(S(r.A1)+S(r.A2));r.ax=r.R*S(r.A1);r.low=clamp(on?o.pos.y+6:10,10,220);r.ay=r.low+50+r.R;r.L=Array.from({length:Math.min(20,Math.ceil((r.R-70)/44))},()=>r.m('vseg',0,-900,0,1));r.T=r.m('leafb',r.ex+r.fx*r.ax,r.ay+30,r.ez+r.fz*r.ax,2.2,r.a);r.v=0},
  st(r,dt,e,o){const J=.1,W=.6,u=clamp((r.t-J)/W,0,1),free=r.t-J-W,th=free<0?-r.A1+(r.A1+r.A2)*(.32*u+.68*u*u*(3-2*u)):r.A2*Math.cos(free*3.4)*Math.exp(-free*.9),R=r.R;
   if(free<0){const x=r.ax+R*S(th),y=r.ay-50-R*C(th),k=clamp(r.t/J,0,1);if(!r.ride(r.ex+r.fx*x*k,r.ey+(y-r.ey)*sm(k),r.ez+r.fz*x*k)){r.t=J+W;r.cut=1}if(u>.2)for(let i=0;i<2;i++)flame(e.pos.x+rnd(20),e.pos.y+rnd(30)+50,e.pos.z+rnd(20),-r.fx*160,0,-r.fz*160,6,.3,0,r.pal);
    if(!r.done&&r.t>.2&&r.near(98,e.pos.y+150,e.pos.x+r.fx*20,e.pos.z+r.fz*20,e.pos.y-135)){r.done=1;r.hit(13,{up:470,k:720,a:r.a});r.puff(o.pos.x,o.pos.y+55,o.pos.z,1.6);jolt(8)}}
   else if(!r.off){r.off=1;if(own()&&!r.cut){e.v.x=r.fx*r.rv;e.v.z=r.fz*r.rv;e.v.y=390}for(let i=0;i<8;i++)bit(e.pos.x+rnd(40),e.pos.y+110,e.pos.z+rnd(40),rnd(120),60,rnd(120),7,1,r.pal[2+i%3],160)}
   // the vine bows behind the pull, and whips once nobody holds it
   const w=(th-(r.th??th))/Math.max(dt,.004);r.th=th;r.v+=(w-r.v)*Math.min(1,dt*9);const len=(R-70)*(r.t<.06?sm(r.t/.06):1)*(free>.75?1-sm((free-.75)/.35):1),N=r.L.length,bow=free<0?-10*r.v:-34*r.v,at=q=>{const l=len*q,b=bow*S(q*PI)+(free>0?16*S(q*9-free*13)*q*Math.exp(-free*2):0),a=th*(free>0?1-.18*q*S(free*3.4):1);return[r.ax+l*S(a)+b*C(a),r.ay-l*C(a)+b*S(a)]};
   r.L.forEach((m,i)=>{const p=at(i/N),q=at((i+1)/N),x=(p[0]+q[0])/2;m.position.set(r.ex+r.fx*x,(p[1]+q[1])/2,r.ez+r.fz*x);m.scale.set(.95,.95,Math.max(.05,hyp(q[0]-p[0],q[1]-p[1])/52));m.lookAt(r.ex+r.fx*q[0],q[1],r.ez+r.fz*q[0])});r.T.rotation.z=.04*S(r.t*9);r.T.scale.setScalar(2.2*sm(r.t/.12)*(1-sm((free-.8)/.3))+.01);if(rand()<dt*24)bit(r.T.position.x+rnd(120),r.ay-20,r.T.position.z+rnd(120),rnd(30),-30,rnd(30),7,1.6,r.pal[2+(rand()*3|0)],120);return free>1.12}},
 {c:[1,[.3],'0 S  .18 kneel  .3 slam!  .62 slam  1 S'],d:'run',go(r,e,o){r.sx=r.x=r.ex+r.fx*42;r.sz=r.q=r.ez+r.fz*42;r.r=95;r.h=r.a;r.P=[[r.x,r.q]];r.hs=0;r.max=clamp(flat(e.pos,o.pos)+260,360,770);r.ph=0;r.L=Array.from({length:36},()=>r.m('vthk',0,-500,0,1));r.H=r.m('vtip',0,-500,0,1.3);r.C=Array.from({length:10},()=>r.m('vseg',0,-500,0,.62));r.puff(r.x,6,r.q,1.2);rubble(r.x,0,r.q,8,200,6);jolt(4)},
  st(r,dt,e,o){const STEP=22,HALF=80,Y=s=>76*S(s/HALF*PI),P=r.P,dive=Math.floor(r.hs/HALF);
   const u=r.ph===1||r.ph===3?1-clamp(r.hs/(r.h0||1),0,1):0,ox=(e.pos.x-r.ex)*u,oz=(e.pos.z-r.ez)*u,at=s=>{const i=clamp(s/STEP,0,P.length-1),a=P[i|0],b=P[Math.min(P.length-1,(i|0)+1)],k=i-(i|0),w=9*S(s*.03-r.t*7);return[a[0]+(b[0]-a[0])*k+ox+C(r.a)*w,a[1]+(b[1]-a[1])*k+oz-S(r.a)*w]};
   if(r.ph===0){r.hs+=650*dt;while((P.length-1)*STEP<r.hs+STEP){const l=P[P.length-1];r.h+=clamp(wrap(Math.atan2(o.pos.x-l[0],o.pos.z-l[1])-r.h),-.085,.085);const n=[l[0]+S(r.h)*STEP,l[1]+C(r.h)*STEP];if(!gnd(...n)){r.ph=2;break}P.push(n)}
    [r.x,r.q]=at(r.hs);if(r.ph===0&&(own()?r.near(62,130)&&r.grab():o.S.held>0&&hyp(o.pos.x-r.x,o.pos.z-r.q)<190)){r.ph=1;r.h0=Math.max(r.hs,1);r.tg=r.t;r.y0=o.pos.y;r.puff(o.pos.x,o.pos.y+50,o.pos.z,1.3);jolt(6);r.hit(4,{k:0,w:.4});if(own()&&o.hp>0)o.S.held=.15}else if(r.hs>r.max)r.ph=2}
   else if(r.ph===1){const g=r.t-r.tg;if(own()?!r.got:g>.35&&!(o.S.held>0))r.ph=2;else{r.hs-=Math.min(470,120+g*1100)*dt;const[x,z]=at(Math.max(0,r.hs)),y=clamp(Y(r.hs)-14,-62,80),k=Math.min(1,g/.14);r.x=x;r.q=z;const b=Math.floor(r.hs/HALF);if(b!==dive&&((b%2)+2)%2===1){r.hit(3.2,{k:0,w:0});if(own()&&r.got&&o.hp>0)o.S.held=.15}
     if(r.hs<=64){r.carry(x,2,z);r.ph=3;r.t3=r.t;r.letgo(4,{k:0,stun:.75});r.puff(x,30,z,1.4)}else r.carry(x,r.y0+(y-r.y0)*k,z)}}
   else if(r.ph===2){r.hs-=1250*dt;if(r.hs<=0)return true}
   const sink=r.ph===3?sm((r.t-r.t3)/.35)*130:0,now=Math.floor(r.hs/HALF);if(now!==dive&&r.hs>0){const[x,z]=at(r.hs);dust(x,0,z,12,240);rubble(x,0,z,9,300,7);jolt(3.5)}
   const V=(m,s)=>{const[x,z]=at(s-9),[X,Z]=at(s+9),y=Y(s-9)-sink,q=Y(s+9)-sink;m.position.set((x+X)/2,(y+q)/2,(z+Z)/2);m.lookAt(X,q,Z);m.scale.set(1,1,Math.max(.7,hyp(X-x,q-y,Z-z)*STEP/18/46))};
   const end=r.ph===3?Math.max(r.hs,64):r.hs;r.L.forEach((m,i)=>{const s=(i+.5)*STEP;m.visible=s<end+4;if(m.visible)V(m,s)});
   const hold=r.ph===1&&r.hs>0;r.H.visible=r.hs>6&&r.ph!==3;if(r.H.visible){V(r.H,r.hs+10);r.H.scale.setScalar(1.3)}
   r.C.forEach((m,i)=>{m.visible=hold;if(!hold)return;const a=i/5*6.283+r.t*2+(i>4?.6:0),p=o.pos;m.position.set(p.x+S(a)*25,p.y+(i>4?72:42)+5*S(a),p.z+C(a)*25);m.rotation.set(0,a+PI/2,0);m.scale.setScalar(.64)});
   return r.ph===3&&r.t-r.t3>.4}},
 {c:[1.6,[.7],'0 S  .3 kneel  .6 kneel  .8 vee!  1.3 vee  1.6 S'],d:'run',far:120,go(r,e){r.x=e.pos.x+r.fx*110;r.q=e.pos.z+r.fz*110;r.r=150;r.h=r.a;r.B=r.m('entB');const two=k=>[r.m(k,0,-900,0),r.m(k,0,-900,0)];r.U=two('entT');r.N=two('entF');r.F=two('entP');r.Q=two('entT');r.W=two('entF');r.K=two('entK');r.O=Array.from({length:9},()=>r.m('entF',0,-900,0,.8));r.w8=.8;r.st=0;r.go=0;r.wk=0;r.gait=0;r.bang(r.x,r.q,110,1.4)},
  st(r,dt,e,o){const T=8.8,HIT=.68,g=sm(r.t/.75),out=sm((r.t-T)/.5),d=hyp(o.pos.x-r.x,o.pos.z-r.q);r.w8-=dt;
   if(!r.st&&r.t>.85&&r.t<T-.9&&d<150&&r.w8<=0&&r.n<3){r.st=.001;r.leg=r.n&1;r.n++;r.x2=r.x+S(r.h)*80;r.z2=r.q+C(r.h)*80;r.M=r.mark(140,r.x2,r.z2)}
   let walk=false;if(!r.st&&r.t>.85&&r.t<T&&d>70)walk=run(r,175,1.7,dt);r.wk+=((walk?1:0)-r.wk)*Math.min(1,dt*7);const g0=r.gait;if(r.wk>.05)r.gait+=dt*1.09*r.wk;
   const sx=S(r.h),sz=C(r.h),fw=V3(sx,0,sz),W=(s,y,f)=>V3(r.x+sz*s+sx*f,y,r.q-sx*s+sz*f),ease=Math.exp;
   // feet and hands in the giant's own space: [forward, height, toe up]
   const foot=[0,1].map(i=>{const f=((r.gait+i*.5)%1+1)%1,p=((g0+i*.5)%1+1)%1,k=r.wk;if(p<.45&&f>=.45&&k>.4){const q=W(i?38:-38,0,44);dust(q.x,0,q.z,9,200);rubble(q.x,0,q.z,4,150,6);jolt(4);r.thud=r.t}if(f<.45){const u=f/.45;return[(-44+88*sm(u))*k,52*S(u*PI)*k,(.55*S(u*PI*2)-.1)*k]}return[(44-88*(f-.45)/.55)*k,0,0]}),hand=[0,1].map(i=>[-foot[i][0]*1.05+18,104+abs(foot[i][0])*.25,0]);
   let pitch=.07*r.wk,roll=-.075*S(r.gait*6.283+.8)*r.wk,side=-13*S(r.gait*6.283+.8)*r.wk,drop=7*C(r.gait*12.566)*r.wk-9*ease(-(r.t-(r.thud||-9))*9),lift=0,wide=0,push=0;
   if(r.st){r.st+=dt;const u=r.st,j=r.leg,k=u<.4?sm(u/.4):u<.6?1:Math.max(0,1-((u-.6)/(HIT-.6))**2),a=Math.max(0,u-HIT),hit=u>HIT?ease(-a*4.5):0,back=1-sm((u-1)/.4),m=j?1:-1;lift=k;foot[j]=[(k*46+(u>.6?80*(1-k):0))*back,k*128,-.55*k];foot[1-j]=[-26*sm(u/.3)*back,0,0];
     side=-m*24*k;roll=m*.15*k+(u>.38&&u<.6?.012*S(u*90):0);pitch=-.3*k+.42*hit*C(a*7);drop=-30*hit*C(a*11)+8*k;wide=k;push=hit;hand.forEach((h,i)=>{h[0]=18*(1-k)-10*k+95*hit;h[1]=104+205*k-30*hit});
     if(r.M)r.aim(r.M,u/HIT,r.x2,r.z2);if(u>HIT&&!r.dn){r.dn=1;if(r.M)r.M.visible=false;r.bang(r.x2,r.z2,160,2.4);rubble(r.x2,0,r.z2,34,520,13);dust(r.x2,0,r.z2,30,460);ringFx(r.x2,4,r.z2,90,EARTH,40,16,420);jolt(18);for(let i=0;i<14;i++)bit(r.x+rnd(110),300+rnd(40),r.q+rnd(110),rnd(120),40,rnd(120),8,1.5,r.pal[2+i%3],220);if(r.near(170,65,r.x2,r.z2))r.hit(12,{up:640,k:200,from:[r.x2,r.z2]})}
     // roots burst out around the foot
     r.O.forEach((q,i)=>{const b=i/9*6.283+r.n,z=u>HIT?sm((a-(i%3)*.03)/.07)*(1-sm((a-.42)/.25)):0,X=r.x2+S(b)*108,Z=r.z2+C(b)*108;q.visible=z>.01;if(q.visible)strut(q,V3(X+S(b)*34,-60+104*z+(i%3)*12,Z+C(b)*34),V3(X,-130+104*z,Z),S(b),C(b))});if(u>1.4){r.st=r.dn=0;r.w8=.3}}else r.O.forEach(q=>q.visible=false);
   const rise=(1-g)*-390-out*400,hy=112+drop+rise,E=new THREE.Euler(pitch,r.h,roll,'YXZ'),H=W(side,hy,-8*lift),tilt=(x,y,z)=>V3(x,y,z).applyEuler(E).add(H);if(g<1&&r.t<.75){jolt(5);dust(r.x+rnd(80),0,r.q+rnd(80),3,220);hand.forEach(h=>{h[1]=104+190*(1-g*g)});wide=1-g}
   r.B.position.copy(tilt(0,104,0));r.B.scale.setScalar(1.32);r.B.rotation.set(pitch,r.h,roll);
   [-1,1].forEach((m,i)=>{const f=foot[i],hip=W(side*.8+m*36,hy+6,-8*lift),ank=W(m*40,f[1]+20+rise,f[0]-6),kn=bend(hip,ank,60,58,V3(sx+sz*m*.25,.15,sz-sx*m*.25));strut(r.U[i],hip,kn,sx,sz);strut(r.N[i],kn,ank,sx,sz);r.F[i].position.copy(W(m*40,f[1]+rise,f[0]));r.F[i].rotation.set(f[2],r.h+m*.12,0);
    const sh=tilt(m*66,128,2),ha=hand[i],hd=W(side+m*(92+44*wide),ha[1]+rise+drop,ha[0]),el=bend(sh,hd,70,66,V3(sz*m*.9-sx*.6,-.3+wide*.2,-sx*m*.9-sz*.6));strut(r.Q[i],sh,el,sx,sz);strut(r.W[i],el,hd,sx,sz);r.K[i].position.copy(hd);r.K[i].rotation.set(pitch,r.h,m*.2)});
   if(rand()<dt*14)bit(r.x+rnd(70),rise+320,r.q+rnd(70),rnd(30),-20,rnd(30),7,1,r.pal[2],90);return r.t>T+.5}}];
// ======== SAND
X.sand=[
 {c:[.75,[.3],'0 S  .16 curl  .28 whirl! ry=3.1  .45 whirl ry=6.28  .75 S ry=6.28'],d:'run',far:40,go(r,e){r.cx=r.x=r.ex+r.fx*70;r.cz=r.q=r.ez+r.fz*70;r.h=r.a;r.r=110;r.g=r.R()>.5?1:-1;r.L=Array.from({length:12},(_,i)=>r.m(i%2?'twistA':'twistB',0,-400,0,1));r.puff(r.x,20,r.q,1.3)},
  st(r,dt,e,o){const T=5,g=sm(r.t/.45),end=sm((r.t-(r.end??T))/.4),k=g*(1-end);
   // the middle drifts after them while the funnel swings from side to side across that line
   if(!r.got&&r.end===undefined){const to=Math.atan2(o.pos.x-r.cx,o.pos.z-r.cz);r.h+=clamp(wrap(to-r.h),-2.2*dt,2.2*dt);const d=hyp(o.pos.x-r.cx,o.pos.z-r.cz),v=Math.min(190,d*2.5);r.cx+=S(to)*v*dt;r.cz+=C(to)*v*dt}
   const w=r.g*S(r.t*4.1)*(r.got?60:135)*g,b=38*S(r.t*6.7);let x=r.cx+C(r.h)*w+S(r.h)*b,z=r.cz-S(r.h)*w+C(r.h)*b;const l=hyp(x,z);if(l>RAD){x*=RAD/l;z*=RAD/l}r.x=x;r.q=z;
   // every ring trails the one below it, so the whole thing wobbles like a rope
   const lag=r.lag||(r.lag=[]);lag.unshift([x,z]);if(lag.length>70)lag.pop();const f=Math.max(1,Math.round(1/Math.max(dt,.004)/60*3));
   r.L.forEach((m,i)=>{const p=lag[Math.min(lag.length-1,i*f)],q=(.42+i*.115)*(1+.1*S(r.t*9+i*1.7)),y=i*23;m.position.set(p[0]+(6+i*1.6)*S(r.t*7-i*.7),(y+4)*k-60*(1-k),p[1]+(6+i*1.6)*C(r.t*6-i*.7));m.rotation.set(.12*S(r.t*5-i*.6),-r.t*(15-i*.6)+i,.12*C(r.t*6-i*.6));m.scale.set(q*k+.01,1.25*k+.01,q*k+.01)});
   for(let i=0;i<4;i++){const a=rand()*6.283,q=60+rand()*150;flame(x+S(a)*q,6+rand()*30,z+C(a)*q,-S(a)*220+C(a)*260,30+rand()*60,-C(a)*220-S(a)*260,7+rand()*7,.45,0,r.pal)}if(rand()<.5)bit(x+rnd(40),6,z+rnd(40),rnd(160),240+rand()*200,rnd(160),7,.9,r.pal[2+(rand()*4|0)],260);jolt(1.2);
   if(r.end!==undefined)return r.t>r.end+.4;if(r.t>T){r.end=r.t;return}
   if(!r.got&&!r.up&&r.t>.35){const dx=x-o.pos.x,dz=z-o.pos.z,d=hyp(dx,dz)||1;if(own()&&d<250&&o.pos.y<200&&!armored(o)&&!o.heldBy&&o.inv<=0&&o.hp>0&&!(o.S.held>0)){const v=(300-d*.6)*dt,X=o.pos.x+dx/d*v,Z=o.pos.z+dz/d*v;if(!blocked(X,Z,o.pos.y)){o.pos.x=X;o.pos.z=Z}}if(own()?r.near(66,190)&&r.grab():o.S.held>0&&d<190){r.up=r.t;r.sa=Math.atan2(-dx,-dz);r.y0=o.pos.y;r.c=.25;jolt(4)}}
   if(r.up){const u=r.t-r.up;if(own()&&!r.got){r.end=r.t;return}r.sa-=dt*11;const h=Math.min(1,u/1.7),y=r.y0+(205-r.y0)*sm(h)+8*S(u*9),q=(58+y*.4)*Math.min(1,.5+u*3),p=lag[Math.min(lag.length-1,Math.round(y/23)*f)];r.carry(p[0]+S(r.sa)*q,y,p[1]+C(r.sa)*q);r.c-=dt;if(r.c<=0){r.c=.3;r.hit(1.6,{k:0,w:0});if(own()&&r.got&&o.hp>0)o.S.held=.15}if(u>1.75){r.letgo(6,{up:420,k:520,a:r.sa-1.57,spin:true});r.puff(o.pos.x,o.pos.y+40,o.pos.z,1.5);r.end=r.t+.25}}}},
 {c:[1.2,[.1],'0 S  .09 dive!  .85 dive  1.2 S',{cancel:1.05}],d:'jump',go(r,e){r.M=r.m('mound');r.puff(e.pos.x,10,e.pos.z,1.4);r.h=r.a;r.D=0},
  st(r,dt,e,o){if(!r.up){const d=flat(e.pos,o.pos);if(own()){e.S.under=.1;e.inv=Math.max(e.inv,.1)}r.h+=clamp(wrap(angTo(e.pos,o.pos)-r.h),-5*dt,5*dt);const sp=740,x=e.pos.x+S(r.h)*sp*dt,z=e.pos.z+C(r.h)*sp*dt,ok=gnd(x,z)&&!blocked(x,z,0);if(!r.ride(ok?x:e.pos.x,0,ok?z:e.pos.z))return true;r.M.position.set(e.pos.x,-6+3*S(r.t*40),e.pos.z);r.M.rotation.y=r.t*9;for(let i=0;i<2;i++)bit(e.pos.x+rnd(24),6,e.pos.z+rnd(24),rnd(80),120+rnd(60),rnd(80),7,.6,r.pal[2+(rand()*4|0)],420);
     if(r.t>.12&&d<46||r.t>.8){r.up=r.t;r.M.visible=false;r.bang(e.pos.x,e.pos.z,80,1.1);if(own()){e.S.under=0;e.S.ride=0;e.inv=0;e.v.set(0,470,0);e.air=true;e.f.play('uppercut')}if(r.near(88,140,e.pos.x,e.pos.z))if(r.hit(12,{up:640,k:30,from:[e.pos.x,e.pos.z]})===true)e.follow=.9;return true}}}},
 {c:[.75,[.25],'0 S  .16 up  .28 slam!  .5 slam  .75 S'],d:'run',go(r){r.B=205;r.M=r.mark(r.B);r.G=[r.m('qsandA',r.x,-30,r.q,.05),r.m('qsandB',r.x,-30,r.q,.05)];r.c=0;jolt(3)},
  st(r,dt,e,o){const T=6.2,R=r.B,k=sm((r.t-.3)/.4)*(1-sm((r.t-T)/.3));r.aim(r.M,r.t/.5);if(r.t>.6)r.M.visible=false;r.G.forEach((m,i)=>{m.position.y=-13+k*(12+i*1.2);m.rotation.y=-r.t*(i?1.5:.7);m.scale.set(k*R/210+.01,1,k*R/210+.01)});
   for(let i=0;i<4;i++){const a=rand()*6.283,q=20+rand()*(R-30);flame(r.x+S(a)*q,7,r.q+C(a)*q,-S(a)*90+C(a)*80,3,-C(a)*90-S(a)*80,8,.5,-20,r.pal)}
   const dx=r.x-o.pos.x,dz=r.q-o.pos.z,d=hyp(dx,dz)||1;if(r.t>.5&&r.t<T&&d<R&&o.pos.y<12&&!o.air&&fight()&&o.hp>0&&!o.heldBy&&!(o.S.held>0)&&!(o.S.ride>0)&&!armored(o)&&o.inv<=0){
    if(own()){const cap=82*clamp((R-d)/70,0,1),D=o.S.deep||0;o.S.mire=.12;o.S.deep=Math.max(.5,D<cap?Math.min(cap,D+21*dt):D-60*dt);if(!blocked(o.pos.x+dx/d*3,o.pos.z+dz/d*3,o.pos.y)){o.pos.x+=dx/d*Math.min(d,34*dt);o.pos.z+=dz/d*Math.min(d,34*dt)}}
    if(rand()<.5)bit(o.pos.x+rnd(28),6,o.pos.z+rnd(28),rnd(60),70+rand()*50,rnd(60),6,.5,r.pal[3],300);r.c-=dt;if(r.c<=0){r.c=.45;sap(o,1.2,{},r.el)}}return r.t>T+.35}},
 {c:[1.5,[.45],'0 S  .25 knee  .45 stomp!  .8 vee  1.2 vee  1.5 S'],d:'run',far:120,go(r,e){r.M=r.mark(100);r.H=r.m('wormH',0,-900,0);r.L=Array.from({length:20},()=>r.m('wormS',0,-900,0));r.p=V3(r.x,-400,r.q);r.h=r.a;r.f=-1.35},
  st(r,dt,e,o){const T1=1.1,TF=4.7,UP=1.8;let t=r.t-T1;if(t<0){if(r.t<.85)r.chase(270,dt);r.aim(r.M,r.t/T1);jolt(1+3*r.t);for(let i=0;i<3;i++)bit(r.x+rnd(80),4,r.q+rnd(80),rnd(60),140+rand()*120,rnd(60),9,.7,r.pal[2+(rand()*4|0)],500);r.p.set(r.x-S(r.h)*70,-140,r.q-C(r.h)*70);return}
   if(!r.go){r.go=1;r.M.visible=false;r.bang(r.x,r.q,110,1.8);r.trail=null;r.sp=250}
   const y0=r.p.y,steer=(x,z,w)=>{r.h+=clamp(wrap(Math.atan2(x-r.p.x,z-r.p.z)-r.h),-w*dt,w*dt)},far=hyp(r.p.x,r.p.z);
   if(!r.fin){ // swimming: in and out of the ground, never high
     if(far>520)steer(0,0,4);else if(r.got)r.h+=1.15*dt;else steer(o.pos.x+o.v.x*.2,o.pos.z+o.v.z*.2,2.7);r.sp+=((r.got?330:390)-r.sp)*Math.min(1,dt*3);r.f+=dt*5.2;r.p.x+=S(r.h)*r.sp*dt;r.p.z+=C(r.h)*r.sp*dt;r.p.y=5+138*S(r.f);
     if(t>TF&&S(r.f)<-.85&&C(r.f)>0){r.fin=t;r.fy=r.p.y;if(!r.got&&far<560){r.h=Math.atan2(o.pos.x-r.p.x,o.pos.z-r.p.z)}}}
   else{const u=(t-r.fin)/UP,s=far>560?-.4:1;if(far>540)steer(0,0,5);r.p.x+=S(r.h)*190*dt;r.p.z+=C(r.h)*190*dt;r.p.y=r.fy+(u<1.15?790*S(Math.min(1.15,u)*PI*.95):790*S(1.15*PI*.95)-(u-1.15)*2200);
     if(u>.5&&!r.out){r.out=1;blaze(r.p.x,r.p.y+20,r.p.z,50,420,15,r.pal,0);jolt(6);if(r.got){r.carry(r.p.x,r.p.y+30,r.p.z);r.letgo(19,{up:160,k:150,a:r.h,spin:true})}}}
   if(!r.got&&!r.out&&!r.no&&r.near(82,r.p.y+95,r.p.x,r.p.z,r.p.y-125)){if(r.grab()){if(own()){r.hit(6,{k:0,w:.4});if(o.hp>0){r.got=true;o.S.held=.15}}r.puff(r.p.x,Math.max(20,r.p.y),r.p.z,1.6);jolt(8)}}
   if(y0<0!==r.p.y<0){const down=r.p.y<0;rubble(r.p.x,0,r.p.z,22,down?300:420,11);dust(r.p.x,0,r.p.z,20,340);ringFx(r.p.x,4,r.p.z,60,r.pal,20,11,180);jolt(8);if(down&&r.got&&!r.out){r.hit(3,{k:0,w:0});if(own()&&o.hp>0)o.S.held=.15}if(down&&r.out&&r.near(130,70,r.p.x,r.p.z)&&!r.big2){r.big2=1;r.hit(8,{up:360,k:260,from:[r.p.x,r.p.z]})}}
   r.x=r.p.x;r.q=r.p.z;trail(r,10,110);const a=along(r,1);r.H.position.copy(r.p);r.H.scale.setScalar(1.35);if(a!==r.p)r.H.lookAt(r.p.x*2-a.x,r.p.y*2-a.y,r.p.z*2-a.z);body(r,r.L,3,i=>1.32*(1-i*.024)*(1+.05*S(r.t*12-i)));if(rand()<.6)flame(r.p.x+rnd(50),r.p.y,r.p.z+rnd(50),rnd(60),0,rnd(60),14,.6,-300,r.pal);
   // they stick out of its mouth, kicking
   if(r.got){const F=V3(0,0,1).applyQuaternion(r.H.quaternion);r.carry(r.p.x+F.x*52,Math.max(-70,r.p.y+F.y*52-50),r.p.z+F.z*52)}
   return!!r.fin&&t-r.fin>UP*1.15+.75}}];
// ======== STEAM
X.steam=[
 {c:[.6,[.22],'0 S  .13 back  .24 fwd!  .4 fwd  .6 S'],d:'run',go(r,e){Object.assign(r,lob(r,.5));r.M=r.m('kettle',0,0,0,1.5);r.sh=r.mark(168);r.sh.visible=false},
  st(r,dt,e,o){const p=r.p;if(!r.dn){r.v.y-=900*dt;p.addScaledVector(r.v,dt);r.M.rotation.x=r.t*9;if(p.y<18&&gnd(p.x,p.z)){r.dn=r.t;p.y=18;r.x=p.x;r.q=p.z;r.sh.visible=true;chunks(p.x,0,p.z,5,110,5,r.pal)}else if(p.y<-300||solidW(p.x,p.y,p.z)&&(r.v.x=r.v.z=0))return p.y<-300;r.M.position.copy(p);return}
   const t=r.t-r.dn,T=1.15;r.aim(r.sh,t/T);r.M.position.set(p.x,19+abs(S(t*8))*26*(1-t/T*.4),p.z);r.M.rotation.set(0,t*4,S(t*40)*.18*(t/T));const s=1.5+.5*(t/T)*(1+.12*S(t*50));r.M.scale.setScalar(s);for(let i=0;i<2;i++)flame(p.x+rnd(4),48+r.M.position.y,p.z+rnd(4),rnd(40),260+t*200,rnd(40),7+t*6,.4,0,r.pal);if(t>T){r.bang(p.x,p.z,168,2.2);ringFx(p.x,6,p.z,60,r.pal,40,15,420);if(r.near(176,170))r.hit(13,{up:500,k:260,from:[p.x,p.z],fx:{burn:1}});return true}}},
 {c:[.8,[.3],'0 S  .16 curl  .3 fwd!  .5 fwd  .8 S'],d:'run',go(r,e){r.r=340;r.L=Array.from({length:42},(_,i)=>{const a=i*2.4+r.R(),q=((i*17)%42)/42*345+r.R()*14,x=r.x+S(a)*q,z=r.q+C(a)*q;return{x,z,ok:gnd(x,z),T:.85+i*.135+r.R()*.1,m:r.m('kernel',0,-300,0,1.25,r.R()*6),p:null,y:0,v:0,w:r.R()*6}});jolt(1)},
  st(r,dt,e,o){const F=.36,E=.85+42*.135+1.2;for(const s of r.L){if(!s.ok||s.gone){s.m.visible=false;continue}const u=r.t/F;if(u<1){s.m.position.set(r.ex+(s.x-r.ex)*u,70*(1-u)+S(u*PI)*130+4,r.ez+(s.z-r.ez)*u);s.m.rotation.set(r.t*14+s.w,s.w,0);continue}
    if(!s.p){const k=clamp((r.t-F)/(s.T-F),0,1);s.m.position.set(s.x+rnd(3)*k,4+Math.abs(S(r.t*(14+k*26)+s.w))*(4+16*k),s.z+rnd(3)*k);s.m.scale.setScalar(1.25+.8*k*k);if(rand()<.12+.2*k)flame(s.x,8,s.z,rnd(20),70,rnd(20),7,.4,0,r.pal);if(k<1)continue;
     s.m.visible=false;s.p=r.m('popcorn',s.x,20,s.z,1.9,s.w);s.v=430;s.y=20;blaze(s.x,16,s.z,12,230,8,r.pal,60);chunks(s.x,8,s.z,3,200,5,CORN);jolt(2.5);if(r.near(74,115,s.x,s.z))r.hit(3.4,{up:230,k:60,from:[s.x,s.z],w:.5})}
    s.v-=1100*dt;s.y=Math.max(0,s.y+s.v*dt);s.p.position.set(s.x,s.y,s.z);if(s.y>0)s.p.rotation.set(s.w+r.t*9,s.w,r.t*6);s.p.scale.setScalar(1.9*(1-sm((r.t-s.T-1.7)/.4))+.01);if(r.t>s.T+2.15){s.gone=1;s.p.visible=false}}return r.t>E}},
 {c:[.6,[.2],'0 S  .12 curl  .22 hips!  .6 hips'],buff:{time:4.5,fly:120,speed:1.15},go(r,e){r.buff();r.puff(e.pos.x,e.pos.y+6,e.pos.z,1.6);if(own()){e.air=true;e.v.y=300}},
  st(r,dt,e,o){if(!r.on()&&r.t>.3)return true;for(let i=0;i<3;i++)flame(e.pos.x+rnd(12),e.pos.y+4,e.pos.z+rnd(12),rnd(50),-420,rnd(50),9+rand()*9,.38,0,r.pal);r.n-=dt;if(r.n<=0&&o.pos.y<e.pos.y-10&&hyp(o.pos.x-e.pos.x,o.pos.z-e.pos.z)<74&&o.inv<=0){r.n=.22;r.hit(2.8,{k:60,stun:.35,w:.4,fx:{burn:.8}})}}},
 {c:[1.6,[.4],'0 S  .25 horn  .5 horn  .6 sky!  .75 snap  .9 sky!  1.3 point  1.6 S'],d:'run',far:120,go(r,e){r.r=100;r.K=Array.from({length:13},(_,i)=>r.m('rail'));r.T=[r.m('engine',0,-900,0,1.15),r.m('wagon',0,-900,0,1.15),r.m('wagon',0,-900,0,1.15),r.m('wagon',0,-900,0,1.15)];r.lay=0;r.say=1},
  st(r,dt,e,o){const T=1.35;if(r.t<.75){r.a=Math.atan2(o.pos.x-r.ex,o.pos.z-r.ez);r.fx=S(r.a);r.fz=C(r.a);r.x=o.pos.x;r.q=o.pos.z}const s0=-(r.ex*r.fx+r.ez*r.fz)-860;r.K.forEach((m,i)=>{const s=s0+60+i*138,x=r.ex+r.fx*s,z=r.ez+r.fz*s,k=sm((r.t-.1-i*.05)/.15);m.position.set(x,-14+k*14,z);m.rotation.y=r.a;m.visible=k>0&&gnd(x,z)&&r.t<3.4});
   if(r.t<T){jolt(1+r.t*2);const x=r.ex+r.fx*s0,z=r.ez+r.fz*s0;lightAt(x,80,z,3);return}const D=s0-150+(r.t-T)*1350;r.T.forEach((m,i)=>{const s=D-i*198,x=r.ex+r.fx*s,z=r.ez+r.fz*s,off=hyp(x,z)>870;m.position.set(x,(off?-Math.min(420,(hyp(x,z)-870)*1.3*(s>0?1:.0)):0)+2+abs(S(r.t*30+i))*3,z);m.rotation.set(0,r.a,0);m.visible=hyp(x,z)<1250});
   const X=r.ex+r.fx*D,Z=r.ez+r.fz*D;for(let i=0;i<4;i++)flame(X+r.fx*50+rnd(10),150,Z+r.fz*50+rnd(10),rnd(50)-r.fx*300,170+rnd(50),rnd(50)-r.fz*300,18+rand()*22,.9,40,r.pal);for(let i=0;i<2;i++)bit(X+rnd(40),8,Z+rnd(40),rnd(160),130,rnd(160),5,.4,PAL('fire')[1],300);jolt(7);
   const dx=o.pos.x-X,dz=o.pos.z-Z,al=dx*r.fx+dz*r.fz,la=dx*r.fz-dz*r.fx;if(!r.done&&abs(la)<74&&al<110&&al>-560&&r.near(9e3,130)){r.done=1;r.hit(46,{up:680,k:820,a:r.a+(la>0?.5:-.5),spin:true});r.bang(o.pos.x,o.pos.z,80,2)}return r.t>T+2.4}}];
// ======== LIGHTNING
X.lightning=[
 {c:[.45,[.13],'0 S  .08 snap  .14 point!  .28 point  .45 S'],go(r,e,o){const y=e.f.yaw;r.O=[e.pos.x+S(y)*48,e.pos.y+78,e.pos.z+C(y)*48];const ok=r.front(700,.4,420)&&onAim(e);let L=1;for(let i=1;i<30;i++){const u=i/30;if(solidW(r.O[0]+(o.pos.x-r.O[0])*u,r.O[1]+(o.pos.y+60-r.O[1])*u,r.O[2]+(o.pos.z-r.O[2])*u)){L=0;break}}r.E=ok&&L?[o.pos.x,o.pos.y+60,o.pos.z]:[r.O[0]+r.fx*460,r.O[1]-50,r.O[2]+r.fz*460];if(ok&&L)r.hit(7,{k:90,stun:.55,a:y});r.puff(...r.E,.9);jolt(4)},
  st(r){const[A,B]=[r.O,r.E];let j=0,k=0;for(let b=0;b<2;b++)for(let i=0;i<=34;i++){const u=i/34;if(i%4===0){j=rnd(24)*(b+.6);k=rnd(24)*(b+.6)}const q=S(u*PI);flame(A[0]+(B[0]-A[0])*u+r.fz*j*q,A[1]+(B[1]-A[1])*u+k*q,A[2]+(B[2]-A[2])*u-r.fx*j*q,0,0,0,b?5:9,.09,0,r.pal)}lightAt(...B,3);return r.t>.15}},
 {c:[.7,[.35],'0 S  .2 curl  .36 flex!  .55 flex  .7 S'],buff:{time:9,n:4,fists:1},go(r,e){r.buff();boltFx(e.pos.x,e.pos.z,r.pal)},
  st(r,dt,e){if(!r.on()&&r.t>.2)return true;const h=[e.f.rig.b.foreR,e.f.rig.b.foreL];for(const b of h){const v=new THREE.Vector3(0,-20,4);b.localToWorld(v);for(let i=0;i<2;i++)flame(v.x+rnd(9),v.y+rnd(9),v.z+rnd(9),rnd(90),rnd(90),rnd(90),6+rand()*5,.14,0,r.pal);if(rand()<dt*7)rope(v.x,v.y,v.z,v.x+rnd(50),v.y+rnd(50),v.z+rnd(50),7,5,r.pal,14);lightAt(v.x,v.y,v.z,1.2)}}},
 {c:[.85,[.12],'0 S  .12 curl!  .7 curl  .85 S'],d:'guard',go(r,e,o){r.W=[];const cx=r.x,cz=r.q;for(let i=0;i<6;i++){const a=r.a+i*PI+r.RR(.55),q=i===5?70:140;r.W.push([cx+S(a)*q,cz+C(a)*q])}r.p0=[e.pos.x,e.pos.z];boltFx(e.pos.x,e.pos.z,r.pal)},
  st(r,dt,e,o){const T=.105,i=Math.min(5,r.t/T|0),u=r.t/T-i,A=i?r.W[i-1]:r.p0,B=r.W[i],dx=o.pos.x-(r.cx??r.x),x=A[0]+(B[0]-A[0])*Math.min(1,u),z=A[1]+(B[1]-A[1])*Math.min(1,u);if(own())e.S.under=.1;if(!r.ride(gnd(x,z)?x:e.pos.x,r.ey>30?r.ey:8,gnd(x,z)?z:e.pos.z)&&own())return true;for(let k=0;k<7;k++){const q=rand();flame(A[0]+(x-A[0])*q+rnd(8),e.pos.y+50+rnd(16),A[1]+(z-A[1])*q+rnd(8),rnd(60),rnd(60),rnd(60),9,.32,0,r.pal)}lightAt(x,60,z,2.6);
   if(r.last!==i&&hyp(o.pos.x-x,o.pos.z-z)<62&&r.near(70,e.pos.y+150,x,z)){r.last=i;r.hit(i>3?5:3.6,{k:i>3?260:10,stun:.4,up:i>3?380:0,w:.6});r.puff(o.pos.x,o.pos.y+55,o.pos.z,.8)}if(r.t>T*6){if(own()){e.S.under=0;e.f.yaw=angTo(e.pos,o.pos)}r.puff(e.pos.x,e.pos.y+50,e.pos.z,1.2);return true}}},
 {c:[1.5,[.5],'0 S  .3 up  .55 vee!  1.1 vee  1.5 S'],d:'run',far:70,dark:1,go(r){r.L=[];r.C=Array.from({length:16},(_,i)=>{const a=r.R()*6.28,q=Math.sqrt(r.R())*430;return{m:r.m('dcloud'),x:S(a)*q,z:C(a)*q,s:5+r.R()*3}});boltFx(r.ex,r.ez,r.pal)},
  st(r,dt,e,o){const N=15,g=.33,k=sm(r.t/.6)*(1-sm((r.t-N*g-.8)/.6));for(const c of r.C){c.m.position.set(c.x+r.t*9,430+(1-k)*300,c.z);c.m.scale.set(c.s,c.s*.6,c.s)}while(r.n<N&&r.t>.45+r.n*g){const s=r.n%3===0?30:120,x=o.pos.x+o.v.x*.3+r.RR(s),z=o.pos.z+o.v.z*.3+r.RR(s);r.L.push({x,z,t:0,m:r.mark(66,x,z)});r.x=x;r.q=z;r.n++}
   for(const l of r.L){if(l.d)continue;l.t+=dt;r.aim(l.m,l.t/.48,l.x,l.z);if(l.t>.48){l.d=1;l.m.visible=false;boltFx(l.x,l.z,r.pal);boltFx(l.x,l.z,r.pal);r.puff(l.x,20,l.z,1.2);jolt(7);if(r.near(72,420,l.x,l.z))r.hit(5,{k:60,stun:.35,from:[l.x,l.z]})}}return r.t>N*g+1.5}}];
// ======== ICE
X.ice=[
 {c:[.6,[.22],'0 S  .14 back tx=.6  .24 bow!  .4 bow  .6 S'],d:'jump',go(r,e){r.x=e.pos.x+r.fx*50;r.q=e.pos.z+r.fz*50;r.h=r.a;r.P=r.m('penguin',0,0,0,1.7);r.K=r.m('beak',0,0,0,1.7);r.r=40},
  st(r,dt,e,o){const sp=430+r.t*420;r.h+=clamp(wrap(Math.atan2(o.pos.x-r.x,o.pos.z-r.q)-r.h),-.9*dt,.9*dt);r.x+=S(r.h)*sp*dt;r.q+=C(r.h)*sp*dt;const y=14+abs(S(r.t*9))*3;r.P.position.set(r.x,y,r.q);r.P.rotation.set(0,r.h+S(r.t*9)*.25,S(r.t*11)*.22);r.K.position.set(r.x+S(r.h)*46,y+6,r.q+C(r.h)*46);r.K.rotation.y=r.h;for(let i=0;i<2;i++)flame(r.x+rnd(14),3,r.q+rnd(14),-S(r.h)*120+rnd(70),50+rand()*50,-C(r.h)*120+rnd(70),7+rand()*5,.45,-160,r.pal);
   if(!r.done&&r.near(48,48)){r.done=1;r.hit(8,{up:260,k:90,a:r.h,spin:true});r.puff(r.x,20,r.q,1)}if(!gnd(r.x,r.q)||solidW(r.x,30,r.q)||r.t>1.7){r.puff(r.x,14,r.q,1);return true}}},
 {c:[.8,[.3],'0 S  .2 knee  .32 stomp!  .5 surf  .8 S'],d:'run',go(r,e){r.x=(r.x+e.pos.x)/2;r.q=(r.q+e.pos.z)/2;r.F=r.m('rink',r.x,0,r.q,.01);r.r=250;r.c=.8;r.puff(e.pos.x,10,e.pos.z,1.5)},
  st(r,dt,e,o){const T=6.5,k=sm(r.t/.35)*(1-sm((r.t-T+.3)/.3)),R=265*k;r.F.scale.set(k+.01,1,k+.01);r.F.position.y=-9;if(own()){if(hyp(o.pos.x-r.x,o.pos.z-r.q)<R&&o.pos.y<20)o.S.slip=.15;if(hyp(e.pos.x-r.x,e.pos.z-r.q)<R&&e.pos.y<20)e.S.skate=.15}for(const q of[e,o])if(hyp(q.v.x,q.v.z)>150&&hyp(q.pos.x-r.x,q.pos.z-r.q)<R&&q.pos.y<10&&rand()<dt*40)flame(q.pos.x+rnd(10),4,q.pos.z+rnd(10),rnd(60),60,rnd(60),6,.35,-120,r.pal);
   r.c-=dt;if(r.c<=0&&o.S.slip>0&&hyp(o.v.x,o.v.z)>170&&!o.stun&&!o.air){r.c=1.5;r.hit(4,{k:200,stun:.75,a:Math.atan2(o.v.x,o.v.z)});if(own())o.f.play('slipup')}return r.t>T}},
 {c:[.7,[.24],'0 S  .16 cross  .26 push!  .45 push  .7 S'],go(r,e,o){const y=e.f.yaw;for(let i=0;i<50;i++){const a=y+rnd(.45),q=200+rand()*320;flame(e.pos.x+S(y)*40,e.pos.y+70+rnd(20),e.pos.z+C(y)*40,S(a)*q,rnd(40),C(a)*q,8+rand()*8,.4,0,r.pal)}if(r.front(200,.7)){const h=r.hit(4,{k:0,stun:.3});if(h===true){o.S.puck=0;K.freeze(o,2.1,r.el);r.ok=1}else r.ok=h==='net'}},
  st(r,dt,e,o){if(!r.ok)return true;if(isGuest())return r.t>.2&&!(o.ice>0);if(!(o.ice>0)||o.hp<=0){if(r.go2&&o.hp>0){r.hit(8,{up:340,k:120,a:Math.atan2(r.px,r.pz)})}return true}
   if(o.S.puck>0){if(!r.go2){r.go2=1;o.ice=o.stun=Math.max(o.ice,1.5);const a=o.pucka;r.px=S(a)*950;r.pz=C(a)*950}let x=o.pos.x+r.px*dt,z=o.pos.z+r.pz*dt;const wall=blocked(x,z,o.pos.y),edge=!gnd(x,z)||hyp(x,z)>760;if(wall||edge){const n=Math.atan2(o.pos.x,o.pos.z),nx=-S(n),nz=-C(n);if(edge){const d=r.px*nx+r.pz*nz;if(d<0){r.px-=2*d*nx;r.pz-=2*d*nz}}else{r.px*=-1;r.pz*=-1}r.px*=.85;r.pz*=.85;x=o.pos.x;z=o.pos.z;sap(o,4);r.puff(x,40,z,1.2)}o.pos.x=x;o.pos.z=z;r.px*=Math.exp(-dt*.5);r.pz*=Math.exp(-dt*.5);flame(x+rnd(20),4,z+rnd(20),rnd(40),50,rnd(40),9,.4,-100,r.pal);jolt(2)}}},
 {c:[1.6,[.45],'0 S  .25 up  .5 hug!  1 hug  1.2 curl  1.35 tee!  1.6 S'],d:'run',far:90,go(r){r.M=r.mark(135);r.B=r.m('globeB',0,-200,0,1.1);r.G=r.add(sphere(0xcdf3ff,.3));r.P=[0,1,2].map(i=>r.m('pine',0,-300,0,1))},
  st(r,dt,e,o){const T=1.15,E=3.9;if(r.t<T){if(r.t<.85)r.chase(190,dt);r.aim(r.M,r.t/T);r.G.visible=false;for(let i=0;i<2;i++)flame(r.x+rnd(120),220,r.q+rnd(120),0,-160,0,7,.8,0,r.pal);return}const t=r.t-T,k=sm(t/.22);if(!r.in){r.in=1;r.M.visible=false;r.puff(r.x,40,r.q,2);if(r.near(140,200))r.grab()}
   const sh=t>.5&&t<2.5?1:0,w=sh*S(t*13),X=r.x+w*46,Y=70+sh*abs(S(t*6.5))*70,Z=r.q;r.B.position.set(X,Y-70-60*(1-k),Z);r.B.rotation.set(0,0,-w*.42);r.G.visible=true;r.G.position.set(X+w*30,Y+78,Z);r.G.scale.setScalar(135*k+.1);r.P.forEach((m,i)=>{const a=i*2.1+.5;m.position.set(X+S(a)*74+w*12,Y-18,Z+C(a)*74);m.rotation.z=-w*.42;m.visible=k>.9});for(let i=0;i<5;i++)flame(X+rnd(95),Y+60+rnd(90),Z+rnd(95),sh*rnd(380),rnd(120)-40,sh*rnd(380),6+rand()*4,.35,-60,r.pal);
   if(r.got)r.carry(X+w*70,Y+20+sh*50*abs(S(t*9)),Z+30*S(t*7),0);if(sh&&own()&&r.got&&t>.6+r.n*.45&&r.n<4){r.n++;r.hit(3.6,{k:0,w:0});if(o.hp>0)o.S.held=.12;jolt(5)}if(t>E-T){for(const m of r.objs)m.visible=false;r.bang(X,Z,150,2.4);blaze(X,Y+80,Z,120,700,18,r.pal,-80);r.letgo(16,{up:940,k:200,a:r.a,spin:true});return true}}}];
// ======== METAL
X.metal=[
 {c:[.65,[.2],'0 S  .13 sw0  .23 sw1!  .45 sw1  .65 S'],go(r,e){Object.assign(r,shotAt(r,820));r.M=r.m('gear',0,0,0,1.5)},
  st(r,dt,e,o){const B=r.t>.52;if(B){const a=angTo(r.p,e.pos),k=Math.min(1,dt*7);r.v.x+=(S(a)*930-r.v.x)*k;r.v.z+=(C(a)*930-r.v.z)*k;r.v.y+=((e.pos.y+60-r.p.y)*4-r.v.y)*k;if(flat(r.p,e.pos)<46&&r.t>.65)return true}r.c=(r.c||0)-dt;const h=fly(r,r,dt,56);r.p.y=Math.max(16,r.p.y);if(h==='hit'&&r.c<=0){r.c=.4;r.hit(6,{k:B?60:110,a:Math.atan2(r.v.x,r.v.z)});r.puff(r.p.x,r.p.y,r.p.z,.8,PAL('fire'))}r.M.position.copy(r.p);r.M.rotation.set(.2,r.t*26,0);if(rand()<dt*60)flame(r.p.x+rnd(20),r.p.y,r.p.z+rnd(20),rnd(120),rnd(60),rnd(120),5,.25,-100,PAL('fire'));return r.t>2.4}},
 {c:[.7,[.22],'0 S  .13 sky  .24 snap!  .45 snap2!  .7 S'],d:'run',go(r){r.M=r.mark(66);r.A=r.m('anvil',0,2000,0,1.35,r.R()*6)},
  st(r,dt,e,o){const T=.72;if(r.t<T){if(r.t<.5)r.chase(330,dt);r.aim(r.M,r.t/T);const u=clamp((r.t-.42)/(T-.42),0,1);r.A.visible=u>0;r.A.position.set(r.x,900*(1-u*u),r.q);return}if(!r.done){r.done=1;r.M.visible=false;rubble(r.x,0,r.q,20,240,7);dust(r.x,0,r.q,16,300);jolt(9);if(r.near(72,170)&&r.hit(11,{k:0,stun:1.5})===true)r.give('squash',1.4)}const u=r.t-T;r.A.position.y=(u<.12?Math.abs(S(u*26))*14:0)+(o.S.squash>0?18:0);return u>.75&&(r.puff(r.x,20,r.q,.8),true)}},
 {c:[.5,[.2],'0 S  .1 tuck y=18  .2 curl! y=26 rx=3  .5 S rx=6.28',{cancel:.22}],buff:{time:4.6,ball:1,armor:.7,speed:1.75},go(r,e){r.buff();r.M=r.m('sball',e.pos.x,e.pos.y+44,e.pos.z,1.5);r.px=e.pos.x;r.pz=e.pos.z;r.c=0;r.r=70;r.puff(e.pos.x,e.pos.y+40,e.pos.z,1.2);jolt(4)},
  st(r,dt,e,o){const p=e.pos,dx=p.x-r.px,dz=p.z-r.pz,d=hyp(dx,dz),sp=d/Math.max(dt,1e-3);r.px=p.x;r.pz=p.z;r.x=p.x;r.q=p.z;r.c-=dt;const h=d>.3?Math.atan2(dx,dz):r.h??e.f.yaw;r.h=h;r.ro=(r.ro||0)+d/44;r.M.position.set(p.x,p.y+44,p.z);r.M.rotation.set(r.ro,h,0);r.M.scale.setScalar(1.5*Math.min(1,.5+r.t*5));if(sp>150&&!e.air){flame(p.x+rnd(14),4,p.z+rnd(14),-S(h)*160+rnd(60),60+rand()*70,-C(h)*160+rnd(60),6,.3,-200,PAL('fire'));if(sp>420)jolt(1.2)}
   if(sp>170&&r.c<=0&&r.near(94,p.y+120,p.x,p.z,p.y-120)){r.c=.95;r.hit(7,{up:330,k:300,a:h,spin:true});r.puff((p.x+o.pos.x)/2,p.y+50,(p.z+o.pos.z)/2,1.3,PAL('fire'));jolt(7);if(own()){e.v.x*=-.5;e.v.z*=-.5}}if(!r.on()&&r.t>.25){r.puff(p.x,p.y+44,p.z,1.2);return true}}},
 {c:[3.1,[.35,.95],'0 S  .3 sw0  .7 up  .95 sw0  1.05 sw1!  1.5 sw1 ry=6.28  2 sw1 ry=6.28  2.1 sw0 ry=6.28  2.6 sw1 ry=12.56  3.1 S ry=12.56',{cancel:2.9}],d:'jump',far:110,go(r,e){r.r=480;r.B=r.m('bsword',e.pos.x,-600,e.pos.z,1.12);jolt(6)},
  st(r,dt,e,o){const p=e.pos;r.x=p.x;r.q=p.z;if(e.f.act?.name!==r.w.id&&own())return true;const up=sm(r.t/.4),t=r.t-.7;if(t<0){r.B.position.set(p.x+r.fz*10,p.y+110-(1-up)*500,p.z-r.fx*10);r.B.rotation.set(-.12,r.a,0);lightAt(p.x,300,p.z,2);return}const k=sm(t/.15),turn=t<.12?0:t<.95?sm((t-.12)/.83):t<1.15?1:1+sm((t-1.15)/.75),A=r.a-1.6+turn*6.283,low=turn<1?34:74;r.B.position.set(p.x+S(A)*20,p.y+low,p.z+C(A)*20);r.B.rotation.set(PI/2*k,A,k*PI/2,'YXZ');
   for(let i=0;i<8;i++){const q=80+rand()*420;flame(p.x+S(A)*q,p.y+low+rnd(12),p.z+C(A)*q,rnd(30),rnd(30),rnd(30),12+rand()*12,.28,0,r.pal)}const oa=angTo(p,o.pos),pa=r.pa??A;r.pa=A;if(turn>0&&turn<2){jolt(5);const d=wrap(oa-pa),sw=A-pa;if(sw>0&&d>=-.05&&d<=sw+.05&&r.c!==(turn|0)&&r.near(520,p.y+low+16,p.x,p.z,p.y-80)){r.c=turn|0;r.hit(22,{up:620,k:460,a:A+1.3});r.puff(o.pos.x,o.pos.y+50,o.pos.z,2)}}return t>2.1}}];
// ======== CRYSTAL
X.crystal=[
 {c:[.7,[.2],'0 S  .13 pray  .22 push!  .4 push  .7 S'],d:'run',far:45,go(r,e){let s=62;r.L=[.7,.9,1.1,1.35,1.65,2,2.5].map(k=>{const x=r.ex+r.fx*s,z=r.ez+r.fz*s,d={s,x,z,k,H:86*k,m:r.m('domino',x,-260,z,k,r.a),ok:gnd(x,z)};s+=86*k*.6;return d});r.r=90;jolt(3)},
  st(r,dt,e,o){r.L.forEach((d,i)=>{const T=.34+i*.09,u=clamp((r.t-T)/(.18+i*.022),0,1),up=sm((r.t-i*.02)/.2),big=i/6;d.m.visible=d.ok&&r.t<1.95+i*.03;if(!d.ok)return;const a=r.t-T-.18-i*.022,hop=u>=1?abs(S(a*20))*Math.exp(-a*9)*.09*big:0;d.m.position.set(d.x,-d.H*1.05*(1-up),d.z);d.m.rotation.x=u*u*(i===6?1.5:1.12)-hop;if(u<1||d.d)return;d.d=1;
     // the bigger the domino, the harder it lands
     const X=d.x+r.fx*d.H*.6,Z=d.z+r.fz*d.H*.6;r.x=X;r.q=Z;jolt(2+15*big*big);dust(X,0,Z,4+22*big|0,130+300*big);rubble(X,0,Z,2+22*big*big|0,150+330*big,5+7*big);for(let q=0;q<8+16*big;q++){const w=rnd(26*d.k),l=d.H*(.3+rand()*.7);flame(d.x+r.fx*l+r.fz*w,6,d.z+r.fz*l-r.fx*w,rnd(160+260*big),80+rand()*(160+300*big),rnd(160+260*big),6+4*d.k,.4+.2*big,-200,r.pal)}if(i>3)ringFx(X,4,Z,40*d.k,r.pal,20+i*4,9+i,120+60*i);if(i===6)r.bang(X,Z,130,2.4);
     // only the biggest one that reaches them counts
     const dx=o.pos.x-r.ex,dz=o.pos.z-r.ez,al=dx*r.fx+dz*r.fz,la=abs(dx*r.fz-dz*r.fx),nx=r.L[i+1];if(al>d.s-14&&al<d.s+d.H+18&&la<25*d.k+26&&!(nx?.ok&&al>nx.s-14)&&r.near(9e3,d.H*.8)&&r.hit([5,6.5,8,10.5,13.5,17.5,23][i],[{k:90,stun:.5},{k:120,stun:.55},{k:170,stun:.6},{k:260,up:210},{k:360,up:340},{k:500,up:500},{k:700,up:740,spin:true}].map(h=>({...h,a:r.a}))[i])===true)r.puff(o.pos.x,o.pos.y+50,o.pos.z,.8+1.6*big)});if(r.t>1.9&&!r.x9){r.x9=1;for(const d of r.L)if(d.ok)r.puff(d.x+r.fx*40,14,d.z+r.fz*40,.5)}return r.t>2.2}},
 {c:[.75,[.26],'0 S  .16 hug  .3 curl!  .5 curl  .75 S'],d:'run',go(r,e,o){r.x=clamp(r.x+o.v.x*.25,-RAD,RAD);r.q=clamp(r.q+o.v.z*.25,-RAD,RAD);r.M=r.mark(112);r.L=Array.from({length:11},(_,i)=>{const a=i/11*6.283;return r.m('crystal',r.x+S(a)*108,-200,r.q+C(a)*108,1.02+.16*(i%3),r.R()*6)});r.c=0},
  st(r,dt,e,o){const T=.42,E=4.3,t=r.t-T,k=sm(t/.12)*(1-sm((r.t-E)/.15));r.aim(r.M,r.t/T);r.L.forEach((m,i)=>{m.position.y=-165*(1-k);m.rotation.z=t<.3?S(t*40+i)*.05:0});if(t<0)return;if(!r.up){r.up=1;r.M.visible=false;jolt(6);r.in=hyp(o.pos.x-r.x,o.pos.z-r.q)<100;chunks(r.x,0,r.q,26,200,7,r.pal)}r.c-=dt;const dx=o.pos.x-r.x,dz=o.pos.z-r.q,d=hyp(dx,dz)||1;if(r.in&&k>.8&&o.pos.y<130&&!o.heldBy&&!(o.S.held>0)){if(d>76){if(own()&&d<135){o.pos.x=r.x+dx/d*76;o.pos.z=r.q+dz/d*76}if(r.c<=0&&d<135){r.c=.65;r.hit(4.5,{k:300,a:Math.atan2(-dx,-dz),stun:.3,w:.7});blaze(o.pos.x,o.pos.y+50,o.pos.z,14,200,8,r.pal,0)}}}if(r.t>E&&!r.x9){r.x9=1;for(const m of r.L)chunks(m.position.x,40,m.position.z,4,220,7,r.pal);jolt(4)}return r.t>E+.2}},
 {c:[.85,[.3],'0 S  .18 cross  .32 vee!  .6 vee  .85 S'],d:'run',far:35,go(r,e,o){r.x=clamp(r.x+o.v.x*.2,-RAD+120,RAD-120);r.q=clamp(r.q+o.v.z*.2,-RAD+120,RAD-120);r.M=r.mark(178);r.L=[];r.c=1.15;const add=(R,a,turn,k)=>{const A=a+turn,x=r.x+S(a)*R,z=r.q+C(a)*R,L={x,z,A,k,w:68*k,h:160*k,hp:2,up:r.L.length*.022,m:r.m('mmir',x,-400,z,k,A),g:r.add(K.glass(e)),n:r.add(slab(0xe9d2ff,.34))};r.L.push(L)},w=r.R()*6.283;for(let i=0;i<8;i++)add(172,w+i/8*6.283,0,1.08);for(let i=0;i<3;i++)add(82,w+.3+i/3*6.283,.75,.62);jolt(3)},
  // breaking one: two punches, one big move, or stay inside until they all burst
  smash(r,p,who){p.hp=0;p.m.visible=p.g.visible=p.n.visible=false;for(let i=0;i<3;i++)r.puff(p.x+rnd(50),40+i*45*p.k,p.z+rnd(50),.9);chunks(p.x,60,p.z,16,330,8,r.pal)},
  st(r,dt,e,o){const T=.45,E=6.4,t=r.t-T,op=o.pos,near=hyp(op.x-r.x,op.z-r.q);r.aim(r.M,r.t/T);
   for(const p of r.L){if(p.hp<=0)continue;const k=sm((t-p.up+.12)/.16),y=-172*p.k*(1-k),j=p.sh>0?rnd(3.5):0;p.sh-=dt;p.m.position.set(p.x+j,y,p.z+j);p.g.position.set(p.x+j,y+80*p.k,p.z+j);p.g.rotation.set(0,p.A,0);p.g.scale.set(104*p.k,140*p.k,1);p.n.position.set(p.x+j,y+80*p.k,p.z+j);p.n.rotation.set(0,p.A,0);p.n.scale.set(110*p.k,140*p.k,3);if(rand()<dt*.7)flame(p.x+rnd(50),y+rand()*150,p.z+rnd(50),0,12,0,5,.5,0,r.pal)}
   if(t<0)return;if(!r.up){r.up=1;r.M.visible=false;jolt(7);r.in=near<172&&op.y<150;chunks(r.x,0,r.q,30,240,8,r.pal)}
   const free=!o.heldBy&&!(o.S.held>0)&&!armored(o);
   // they cannot walk through glass; you can
   if(own()&&free)for(const p of r.L){if(p.hp<=0)continue;const n=S(p.A),c=C(p.A),dx=op.x-p.x,dz=op.z-p.z,al=dx*c-dz*n;let q=dx*n+dz*c;if(op.y>p.h||abs(al)>p.w+8){p.s=0;continue}const sd=p.s||(q<0?-1:1);p.s=sd;if(q*sd<25&&abs(q)<90){q=sd*25;op.x=p.x+n*q+c*al;op.z=p.z+c*q-n*al}}
   const a=o.f.act,A=a&&a.name;if(r.in&&A&&a!==r.sa&&a.t>.1&&!/^(hurt|getup|block|dance|slipup)/.test(A)){r.sa=a;let b=null,bd=88;for(const p of r.L){if(p.hp<=0)continue;const dx=p.x-op.x,dz=p.z-op.z,q=abs(dx*S(p.A)+dz*C(p.A)),al=abs(dx*C(p.A)-dz*S(p.A)),fc=S(o.f.yaw)*dx+C(o.f.yaw)*dz;if(al<p.w+14&&fc>0&&q<bd){bd=q;b=p}}
    if(b){b.hp-=/^([pa]\d|dash)$/.test(A)?1:2;if(b.hp<=0)r.w.smash(r,b);else{b.sh=.35;r.puff(b.x-(b.x-op.x)*.3,75,b.z-(b.z-op.z)*.3,.8)}}}
   if(r.in&&near>212){r.in=0;r.out=r.t}
   if(r.in&&own())o.S.maze=.25;
   // every mirror they are near can shoot
   r.c-=dt;if(r.in&&r.c<=0&&r.t<E-.5){r.c=.95;const L=r.L.filter(p=>p.hp>0),p=L[r.R()*L.length|0];if(p){r.F={p,t:0};p.sh=.35;r.B=r.B||r.add(rayOf('crystal'))}}
   if(r.F){const f=r.F,p=f.p;f.t+=dt;if(f.t<.38)for(let i=0;i<3;i++){const u=rand()*6.283;flame(p.x+S(u)*60,80+C(u)*60,p.z+S(u*2)*30,-S(u)*150,-C(u)*150,0,9,.25,0,WHITE)}else{if(!f.d){f.d=1;f.x=op.x;f.z=op.z;f.y=op.y+55;f.go=.12;r.B.visible=true;r.B.position.set(p.x,85,p.z);r.B.lookAt(p.x+(f.x-p.x)*1.4,85+(f.y-85)*1.4,p.z+(f.z-p.z)*1.4);lightAt(f.x,80,f.z,2)}const k=f.t-.38,l=hyp(f.x-p.x,f.z-p.z)*1.4,s=26*(1-k/.24);r.B.scale.set(s+.1,s+.1,l);if(!f.h&&k>.03&&r.near(38,170,f.x,f.z)){f.h=1;r.hit(4.5,{k:90,stun:.3,a:Math.atan2(f.x-p.x,f.z-p.z),w:.6});r.puff(op.x,op.y+60,op.z,.7)}if(k>.24){r.B.visible=false;r.F=null}}}
   if(r.t>E||r.out&&r.t>r.out+.5){for(const p of r.L)if(p.hp>0)r.w.smash(r,p);if(r.in&&r.near(200,170))r.hit(10,{up:460,k:120});jolt(8);if(r.B)r.B.visible=false;return true}}},
 {c:[1.7,[.4],'0 S  .25 tee  .95 tee  1.12 pray!  1.4 pray  1.7 S'],d:'run',far:110,go(r){r.M=r.mark(125);r.G=[r.m('geode',0,-400,0,1.15),r.m('geode',0,-400,0,1.15)]},
  st(r,dt,e,o){const T=1.2,H=1.05;if(r.t<.85)r.chase(200,dt);const c=clamp((r.t-.95)/(T-.95),0,1),D=290*(1-c*c)+(r.t>T?0:3),up=sm(r.t/.6);r.G.forEach((m,i)=>{const s=i?1:-1,a=r.a+PI/2;m.position.set(r.x+S(a)*s*(D+6),150-(1-up)*460+(r.t>T?rnd(2.5):0),r.q+C(a)*s*(D+6));m.rotation.set(0,a+(i?0:PI),0)});if(r.t<T){r.aim(r.M,r.t/T);jolt(1.5);return}const t=r.t-T;if(!r.in){r.in=1;r.M.visible=false;r.bang(r.x,r.q,140,1.6);if(r.near(135,290))r.grab()}r.carry(r.x,90,r.q,1);lightAt(r.x,150,r.q,t*3);for(let i=0;i<t*6;i++)flame(r.x+rnd(130),30+rand()*250,r.q+rnd(130),rnd(60),rnd(60),rnd(60),8,.3,0,r.pal);if(t>H){r.G.forEach(m=>m.visible=false);r.bang(r.x,r.q,170,2.6);blaze(r.x,150,r.q,130,760,20,r.pal,0);r.letgo(35,{up:960,k:220,a:r.a,spin:true});return true}}}];
Object.assign(X,morePowers({...K,Act,gnd,rope,trail,along,body,run,fly,back,shotAt,lob,face,outside,HAND,T0,own,WHITE,lookSpot,twin:K.twin,dressTwin:K.dressTwin,shaft:K.shaft,camD:K.camD}));
return{X,Act,clip,Q}};

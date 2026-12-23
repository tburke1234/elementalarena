// Skeleton, poses and moves. Angles are radians. For arms and legs a negative x angle swings forward;
// arm z is out to the side and arm y is inward, both mirrored so left and right use the same sign.
const BONES=['base','root','torso','head','armR','armL','foreR','foreL','thighR','thighL','shinR','shinL','footR','footL'];
const PIV={root:[0,44,0],torso:[0,46,0],head:[0,82,-1],armR:[-12.3,75,-.3],armL:[12.3,75,-.3],foreR:[-16.6,60.5,-1.2],foreL:[16.6,60.5,-1.2],
  thighR:[-6,43,0],thighL:[6,43,0],shinR:[-6.7,18,.4],shinL:[6.7,18,.4],footR:[-7.2,5-LEG,-.4],footL:[7.2,5-LEG,-.4]};
const PARENT={torso:'root',head:'torso',armR:'torso',armL:'torso',foreR:'armR',foreL:'armL',thighR:'root',thighL:'root',shinR:'thighR',shinL:'thighL',footR:'shinR',footL:'shinL'};
const sm=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
// which bones move a vertex: [boneA, boneB, weight of B]. g is the voxel group from model.js
function skinOf(g,x,y,z,mantle){const Y=y-LEG,s=Math.abs(x),r=x<0;
  if(g===0)return[0,0,0];
  if(g===1){if(mantle&&s>9&&Y>69)return[2,x<0?4:5,sm((s-9)/5)];return[1,2,sm((Y-42)/7)]}
  if(g===7)return[1,2,1];
  if(g===6)return[2,3,sm((Y-79)/4)];
  if(g===2||g===3){const R=g===2;return[R?4:5,R?6:7,sm((63.5-Y)/6)]}
  const R=g===4;if(Y>30)return[R?8:9,1,sm((Y-38)/9)];if(Y>8)return[R?8:9,R?10:11,sm((22-Y)/8)];return[R?10:11,R?12:13,sm((12-LEG-Y)/4)]}

// how loose the clothing is at a vertex: [amount, centre line x, drawstring swing]. Hands, face and shoes stay firm.
function looseOf(g,x,y,z){const Y=y-LEG,hump=(a,b,c,d)=>sm((Y-a)/(b-a))*sm((d-Y)/(d-c));
  if(g===1)return[Math.max(sm((60-Y)/14),.35*hump(60,68,72,80)),0,0];
  if(g===2||g===3)return[hump(47,53,62,74)*.9,g===2?-16.5:16.5,0];
  if(g===4||g===5)return[hump(1-LEG+10,8,26,40)*.8,g===4?-6.6:6.6,0];
  if(g===6)return[sm((-z-1)/8)*hump(80,86,96,106)*.9,0,0];
  if(g===7)return[0,0,Math.max(0,(81-Y)/17)];return[0,0,0]}

// ---- loose body: every joint carries a springy extra angle on top of its pose, driven by spinning and by touch
const SPRING={tx:[95,9],ty:[95,8],tz:[80,7],hx:[85,7],hy:[75,6.5],hz:[70,6.5],lax:[42,4.2],rax:[42,4.2],laz:[42,4.6],raz:[42,4.6],le:[60,5],re:[60,5],lh:[90,10],rh:[90,10],lz:[90,10],rz:[90,10],lk:[90,9],rk:[90,9]};
const LIMIT={tx:.45,ty:.6,tz:.4,hx:.55,hy:.9,hz:.45,lax:1.9,rax:1.9,laz:1.5,raz:1.5,le:1.6,re:1.6,lh:.7,rh:.7,lz:.5,rz:.5,lk:.9,rk:.9};
class Loose{
  constructor(){this.x={};this.v={};for(const k in SPRING)this.x[k]=this.v[k]=0}
  kick(k,a){this.v[k]+=a}
  // push a body part; X,Y,Z is the finger's movement in the figure's own directions
  push(bone,X,Y,Z,g){const K=(k,a)=>this.kick(k,a*g),L=bone.endsWith('L'),s=L?'l':'r',o=L?1:-1;
    if(bone==='head'){K('hz',-X*1.1);K('hy',X*1.3);K('hx',Z*1.1-Y*1.2);K('tz',-X*.3);K('tx',Z*.3)}
    else if(bone==='torso'){K('tz',-X);K('ty',X*.7);K('tx',Z-Y*.4);K('hz',X*.8);K('hx',-Z*.7);K('lax',Z*.7);K('rax',Z*.7);K('laz',-X*.6);K('raz',X*.6)}
    else if(/^(arm|fore)/.test(bone)){const f=bone[0]==='f';K(s+'ax',(-Z-Math.max(0,Y)*.8)*(f?1.5:1.1));K(s+'az',X*o*1.6);if(f)K(s+'e',-Math.abs(Z)*1.1-Math.max(0,Y)*1.3);K('ty',-Z*o*.35);K('tz',-X*.2)}
    else{const f=bone[0]==='s';K(s+'h',(-Z-Math.max(0,Y))*(f?.7:1));K(s+'z',X*o*.9);K(s+'k',(f?-Z:0)*1.2+Math.max(0,Y)*1.6);K('tz',X*.35);K('tx',-Z*.3)}}
  step(h,w,a,fall){const W=Math.abs(w),out=Math.min(1.35,w*w*.022),T={laz:out,raz:out,lax:-w*.05,rax:w*.05,le:-out*.25,re:-out*.25,ty:-w*.035,hy:-w*.045,tx:Math.min(.12,W*.012),lz:Math.min(.22,W*.022),rz:Math.min(.22,W*.022),lk:Math.min(.3,W*.03),rk:Math.min(.3,W*.03),lh:-Math.min(.18,W*.018),rh:-Math.min(.18,W*.018)};
    const A={lax:-a*.9,rax:a*.9,ty:-a*.75,hy:-a*1,lh:-a*.35,rh:a*.35,tz:0,laz:fall*.5,raz:fall*.5};let e=0;
    for(const k in SPRING){const[K,c]=SPRING[k];this.v[k]+=(K*((T[k]||0)-this.x[k])-c*this.v[k]+(A[k]||0))*h;this.x[k]+=this.v[k]*h;const m=LIMIT[k];if(Math.abs(this.x[k])>m){this.x[k]=Math.sign(this.x[k])*m;this.v[k]*=-.2}e=Math.max(e,Math.abs(this.v[k]),Math.abs(this.x[k])*.5)}
    return e}
  add(p,amt){const q={...p};for(const k in this.x)q[k]+=this.x[k]*amt;
    for(const s of['l','r']){q[s+'e']=Math.min(0,q[s+'e']);q[s+'k']=Math.max(0,q[s+'k']);q[s+'az']=Math.max(-.06,q[s+'az'])}return q}
}

// ---- poses
const REST={y:0,z:0,rx:0,ry:0,roll:0,tx:0,ty:0,tz:0,hx:0,hy:0,hz:0,lax:0,laz:0,lay:0,le:0,rax:0,raz:0,ray:0,re:0,lh:0,lz:0,lk:0,lf:0,rh:0,rz:0,rk:0,rf:0};
const KEYS=Object.keys(REST);
const both=o=>{const r={};for(const k in o){if(/^[ae]/.test(k)||/^[hkf]$/.test(k)){r['l'+k]=o[k];r['r'+k]=o[k]}else r[k]=o[k]}return r};
const GUARD={tx:.12,hx:-.05,lax:-.95,le:-2,lay:.3,rax:-.8,re:-2.1,ray:.35,lh:-.5,lk:.55,rh:.25,rk:.4,rf:.35};
const STANCE={tx:.16,ty:-.2,hx:-.1,hy:.16,lax:-.62,le:-1.5,lay:.18,laz:.14,rax:-.4,re:-1.75,ray:.22,raz:.16,lh:-.45,lk:.6,lz:.05,rh:.18,rk:.55,rf:.28,rz:.1};
const CROUCH=both({tx:.55,hx:-.35,h:-1.15,k:1.75,ax:.8,az:.2,e:-.3});
const TUCK={tx:.1,lh:-1.15,lk:1.5,lf:.5,rh:-.2,rk:1.25,rf:.9};
const DOWN={rx:-1.5,y:6,hx:.1,laz:1.1,raz:.9,lax:-.1,rax:.1,le:-.3,re:-.5,lh:-.18,lk:.3,rh:-.05,rk:.1,lz:.15,rz:.15,lf:-1.2,rf:-1.2};
// landing after being knocked away: upright, knees bent, catching his balance
const BRACE={...both({ax:-.25,az:.55,e:-.7,h:-1,k:1.6,z:.14}),tx:.55,hx:-.4,rh:-.55,rk:1.45,rf:.4};
const BLOCK={tx:.2,ty:-.12,hx:.08,hy:.1,lax:-1.35,le:-2.05,lay:.62,laz:.1,rax:-1.25,re:-2.1,ray:.6,raz:.1,lh:-.6,lk:.8,rh:.2,rk:.65,rf:.35,lz:.08,rz:.1};
const JABL={...GUARD,ry:-.18,ty:-.5,hy:.5,tz:.05,z:4,lax:-1.52,le:-.08,lay:-.38,rax:-.7,re:-2.2,lh:-.75,lk:.72,rh:.45,rk:.32,rf:.7};
const JABR={...GUARD,ry:.24,ty:.66,hy:-.7,tz:-.07,z:6,rax:-1.52,re:-.06,ray:-.62,lax:-.7,le:-2.2,lh:-.7,lk:.8,rh:.6,rk:.35,rf:1};
const HOOKL={...GUARD,ry:-.3,ty:-.72,hy:.75,tz:.14,z:7,lax:-1.45,le:-1.15,lay:.35,laz:.55,rax:-.8,re:-2.1,lh:-.55,lk:.85,lf:.5,rh:.4,rk:.6,rf:.5};
const UP0={...GUARD,ry:-.26,ty:-.66,tx:.5,tz:-.2,hx:-.45,hy:.6,rax:.6,raz:.2,re:-1.4,ray:0,lh:-1.1,lk:1.6,rh:-.6,rk:1.5,rf:.4};
const UP1={y:7,z:9,rx:-.08,ry:.34,ty:.68,tx:-.24,tz:.12,hx:-.36,hy:-.6,rax:-2.25,raz:.14,re:-.8,ray:-.45,lax:.45,laz:.4,le:-1.5,lh:-.6,lk:.85,lf:.7,rh:.22,rk:.08,rf:1.05};
const air=(o,x)=>({...TUCK,...o,...x,lf:.6,rf:.9});
// Every move: len seconds, keys [time, pose, 1 = snap], ev [[time, name]] for the game, cancel = when the next move may cut in.
const MOVES={
  p1:{len:.46,fade:.05,cancel:.19,ev:[[.1,'hit']],keys:[[0,STANCE],[.05,{...GUARD,ty:.3,ry:.08,lax:-.7,le:-2.2}],[.11,JABL,1],[.19,JABL],[.46,STANCE]]},
  p2:{len:.48,fade:.05,cancel:.2,ev:[[.11,'hit']],keys:[[0,JABL],[.05,{...GUARD,ty:-.6,rax:-.5,re:-2.3}],[.12,JABR,1],[.21,JABR],[.48,STANCE]]},
  p3:{len:.52,fade:.05,cancel:.22,ev:[[.13,'hit']],keys:[[0,JABR],[.07,{...GUARD,ty:.6,ry:.2,lax:-.6,laz:.7,le:-1.5}],[.14,HOOKL,1],[.23,HOOKL],[.52,STANCE]]},
  p4:{len:.78,fade:.06,cancel:.3,ev:[[.21,'hit']],keys:[[0,HOOKL],[.13,UP0],[.22,UP1,1],[.42,{...UP1,y:3}],[.78,STANCE]]},
  a1:{len:.42,fade:.05,cancel:.17,ev:[[.09,'hit']],keys:[[0,TUCK],[.04,air(GUARD,{ty:.35})],[.1,air(JABL),1],[.2,air(JABL)],[.42,air(GUARD)]]},
  a2:{len:.42,fade:.05,cancel:.17,ev:[[.09,'hit']],keys:[[0,TUCK],[.04,air(GUARD,{ty:-.5})],[.1,air(JABR,{lh:-.3,lk:1.4,rh:-1.1,rk:1.2}),1],[.2,air(JABR)],[.42,air(GUARD)]]},
  a3:{len:.46,fade:.05,cancel:.2,ev:[[.13,'hit']],keys:[[0,TUCK],[.06,air(GUARD,{rx:.2,rh:-.2,rk:2})],[.13,air({rx:-.55,tx:-.2,hx:.35,rh:-1.75,rk:.05,lax:.6,laz:.7,rax:.5,raz:.8,le:-.7,re:-.7}),1],[.25,air({rx:-.5,rh:-1.6,rk:.2,lax:.6,laz:.7,rax:.5,raz:.8})],[.46,air(GUARD)]]},
  a4:{len:.62,fade:.06,cancel:.6,ev:[[.24,'hit']],keys:[[0,TUCK],[.15,air(both({ax:-3,e:-.9,ay:.3,tx:-.4,hx:-.1}),{rx:-.25,lk:1.9,rk:1.7})],[.25,{...both({ax:-.6,e:-.1,ay:.35,tx:.7,hx:-.2,h:-.3,k:.9,f:1}),rx:.55},1],[.4,both({ax:-.45,e:-.15,ay:.35,tx:.6,h:-.4,k:.8,f:.9})],[.62,TUCK]]},
  boulder:{len:.92,cancel:.8,ev:[[.18,'rise'],[.5,'throw']],keys:[[0,STANCE],[.1,{...both({ax:.3,e:-.6,az:.3,tx:.35}),lh:-1.5,lk:1.6,rh:.05,rk:.25}],[.18,{...both({ax:-.35,e:-.7,az:.35,tx:.45,hx:-.3,h:-.8,k:1.25}),rh:-.3,rk:1.1},1],[.36,{...both({ax:-1.35,e:-.9,ay:.1,tx:-.2,hx:-.05}),lh:-.2,lk:.35,rh:.1,rk:.3,ry:.25,ty:.2}],
    [.44,{...both({ax:-.9,e:-1.9,tx:-.1}),ry:.3,ty:.3,lh:-.6,lk:.9,rh:.2,rk:.5}],[.51,{...both({ax:-1.6,e:-.05,ay:.2,tx:.42,hx:-.35}),z:12,ry:-.1,lh:-1.05,lk:.95,rh:.72,rk:.2,rf:1},1],[.66,{...both({ax:-1.5,e:-.15,ay:.2,tx:.38,hx:-.3}),z:12,lh:-1,lk:.95,rh:.68,rk:.25,rf:1}],[.92,STANCE]]},
  boulderAir:{len:.74,cancel:.7,ev:[[.05,'lift'],[.4,'throw']],keys:[[0,TUCK],[.14,air(both({ax:-2.4,e:-.8,az:.25,tx:-.1}))],[.3,air(both({ax:-3,e:-.25,az:.12,tx:-.38,hx:-.1}),{rx:-.22,lk:1.8,rk:1.8})],[.41,{...both({ax:-1.2,e:-.1,ay:.2,tx:.62,hx:-.3,h:-.25,k:.7,f:1}),rx:.35},1],[.74,TUCK]]},
  spikes:{len:.85,cancel:.72,ev:[[.27,'spikes']],keys:[[0,STANCE],[.14,{y:8,tx:-.25,rx:-.1,ty:.5,rax:-2.9,re:-.6,lax:.3,laz:.5,le:-.8,lh:-1.3,lk:1.5,rh:.1,rk:.4,rf:.8}],[.27,{z:8,tx:.95,rx:.1,ty:-.25,hx:-.75,rax:-.75,re:-.1,ray:.2,lax:.6,laz:.6,le:-.6,lh:-1.5,lk:1.75,rh:.15,rk:1.45,rf:1.2},1],[.5,{z:8,tx:.9,rx:.1,ty:-.2,hx:-.8,rax:-.7,re:-.15,ray:.2,lax:.5,laz:.6,le:-.6,lh:-1.5,lk:1.75,rh:.15,rk:1.45,rf:1.2}],[.85,STANCE]]},
  grab:{len:.72,cancel:.7,ev:[],keys:[[0,STANCE],[.07,CROUCH],[.15,{...both({ax:-1.35,e:-.35,az:.35,tx:.45,hx:-.6}),rx:.42,z:8,lh:-1.2,lk:1,rh:.7,rk:.3,rf:1.2},1],[.42,{...both({ax:-1.4,e:-.3,az:.3,tx:.45,hx:-.6}),rx:.42,z:8,rh:-.9,rk:.9,lh:.6,lk:.4,lf:1.2}],[.54,{...both({ax:-1.2,e:-1.2,ay:.4,tx:.35}),lh:-.8,lk:.8,rh:.3,rk:.6,rf:.5}],[.72,STANCE]]},
  slam:{len:1.05,cancel:.95,fade:.08,ev:[[.52,'slam']],keys:[[0,both({ax:-1.4,e:-.5,ay:.15,tx:.2,h:-.5,k:.8})],[.12,{...both({ax:-1.2,e:-1,tx:.35,h:-.95,k:1.5})}],[.32,{...both({ax:-2.95,e:-.2,tx:-.3,hx:-.2,h:.05,k:.1,f:.7}),y:10}],[.42,{...both({ax:-3,e:-.35,tx:-.42,hx:-.1,h:-.15,k:.5,f:.8}),y:14}],[.53,{...both({ax:-.75,e:-.08,tx:.95,hx:-.6}),z:6,lh:-1.45,lk:1.7,rh:-.2,rk:1.3,rf:.9},1],[.75,{...both({ax:-.7,e:-.15,tx:.9,hx:-.6}),z:6,lh:-1.4,lk:1.65,rh:-.2,rk:1.3,rf:.9}],[1.05,STANCE]]},
  mountain:{len:1.75,cancel:1.6,ev:[[.05,'mark'],[1.1,'erupt']],keys:[[0,STANCE],[.25,{...both({ax:.25,az:1,e:-.3,tx:.4,hx:-.3,h:-.85,k:1.35,z:.22})}],[.7,both({ax:-.5,az:.8,e:-.9,tx:.5,hx:-.35,h:-1.05,k:1.65,z:.25})],[.98,both({ax:-.3,az:.5,e:-1.3,tx:.6,hx:-.4,h:-1.2,k:1.85,z:.25})],[1.1,both({ax:-2.75,az:.35,e:-.15,tx:-.28,hx:-.25,h:-.12,k:.2,z:.22,y:4,f:.4}),1],[1.4,both({ax:-2.7,az:.4,e:-.2,tx:-.25,hx:-.25,h:-.15,k:.25,z:.2})],[1.75,STANCE]]},
  // ---- fire
  fireball:{len:.56,fade:.06,cancel:.4,ev:[[.2,'fireball']],keys:[[0,STANCE],[.1,{...GUARD,ty:-.7,ry:-.2,tx:.05,rax:.5,raz:.35,re:-1.9,lax:-1.3,le:-.4,lay:-.1,lh:-.6,lk:.8,rh:.3,rk:.7,rf:.5}],[.2,{...GUARD,ty:.75,ry:.25,hy:-.75,tx:.3,z:9,rax:-1.55,re:-.02,ray:-.65,lax:.5,laz:.4,le:-1.6,lh:-1,lk:.95,rh:.68,rk:.2,rf:1.1},1],[.34,{...GUARD,ty:.7,ry:.22,hy:-.7,tx:.26,z:9,rax:-1.5,re:-.1,ray:-.6,lax:.45,laz:.4,le:-1.6,lh:-.95,lk:.95,rh:.62,rk:.25,rf:1}],[.56,STANCE]]},
  fireballAir:{len:.72,fade:.06,cancel:.6,ev:[[.13,'fireball'],[.29,'fireball'],[.45,'fireball']],keys:[[0,TUCK],[.06,air(GUARD,{ty:.4})],[.13,air(JABL,{tx:.5,lax:-1.1}),1],[.21,air(GUARD,{ty:-.4,tx:.3})],[.29,air(JABR,{tx:.5,rax:-1.1}),1],[.37,air(GUARD,{ty:.4,tx:.3})],[.45,air({...both({ax:-1.1,e:-.05,ay:.2,tx:.6,hx:-.4})}),1],[.72,TUCK]]},
  breath:{len:1.45,cancel:1.35,ev:[[.28,'breath']],keys:[[0,STANCE],[.18,{...both({ax:.2,az:.7,e:-1.7,tx:-.28,hx:-.25}),lh:-.3,lk:.5,rh:.1,rk:.4}],[.28,{...both({ax:-1.5,e:-.18,ay:.24,tx:.34,hx:-.35}),z:8,lh:-1.05,lk:1.05,rh:.62,rk:.35,rf:1},1],[.7,{...both({ax:-1.46,e:-.24,ay:.24,tx:.28,hx:-.3}),z:6,ty:.08,lh:-1,lk:1.05,rh:.58,rk:.4,rf:.95}],[1.15,{...both({ax:-1.5,e:-.18,ay:.24,tx:.36,hx:-.35}),z:8,ty:-.06,lh:-1.05,lk:1.1,rh:.62,rk:.35,rf:1}],[1.45,STANCE]]},
  aura:{len:1.15,cancel:.95,ev:[[.02,'charge'],[.55,'powerup']],keys:[[0,STANCE],[.2,{...CROUCH,...both({ax:-.5,az:.5,e:-2,tx:.6,hx:.1}),lz:.15,rz:.15}],[.5,{...CROUCH,...both({ax:-.6,az:.45,e:-2.1,tx:.68,hx:.15}),lz:.18,rz:.18}],[.6,{...both({ax:.3,az:.75,e:-1.1,h:-.45,k:.8,tx:-.3,hx:-.5}),lz:.32,rz:.32},1],[.92,{...both({ax:.26,az:.7,e:-1.15,h:-.42,k:.78,tx:-.24,hx:-.42}),lz:.3,rz:.3}],[1.15,STANCE]]},
  sun:{len:4.75,fade:.25,ev:[[.5,'sun'],[4.15,'hurl']],keys:[[0,TUCK],[.5,{...both({ax:-2.75,az:.32,e:-.35,tx:-.12,hx:-.4}),lh:-.25,lk:.5,lf:.8,rh:.1,rk:.3,rf:.9}],[1.6,{...both({ax:-2.95,az:.22,e:-.2,tx:-.16,hx:-.5}),lh:-.4,lk:.75,lf:.8,rh:.05,rk:.4,rf:.9}],[2.8,{...both({ax:-2.85,az:.34,e:-.3,tx:-.12,hx:-.45}),lh:-.2,lk:.5,lf:.8,rh:-.05,rk:.55,rf:.9}],[3.7,{...both({ax:-3,az:.3,e:-.12,tx:-.3,hx:-.4}),rx:-.1,lh:-.1,lk:.7,lf:.8,rh:.3,rk:.9,rf:.9}],[3.98,{...both({ax:-3.2,az:.3,e:-.4,tx:-.42,hx:-.3}),rx:-.18,lh:.1,lk:.9,lf:.8,rh:.4,rk:1.1,rf:.9}],[4.15,{...both({ax:-1.1,az:.12,e:-.05,tx:.65,hx:-.45}),rx:.25,lh:-.7,lk:.6,lf:.8,rh:.35,rk:.4,rf:.9},1],[4.5,{...both({ax:-.95,az:.15,e:-.1,tx:.6,hx:-.45}),rx:.2,lh:-.6,lk:.6,lf:.8,rh:.3,rk:.45,rf:.9}],[4.75,TUCK]]},
  // ---- water
  beam:{len:3.3,fade:.08,cancel:3.15,ev:[[.2,'beam']],keys:[[0,STANCE],[.1,{...GUARD,ty:-.6,tx:.1,...both({ax:.2,az:.25,e:-1.9}),lh:-.6,lk:.8,rh:.3,rk:.7}],[.2,{...both({ax:-1.5,e:-.06,ay:.3,tx:.3,hx:-.25}),z:9,lh:-1.05,lk:1.05,rh:.66,rk:.3,rf:1},1],[1,{...both({ax:-1.46,e:-.16,ay:.3,tx:.24,hx:-.2}),z:6,ty:.05,lh:-1,lk:1.1,rh:.6,rk:.36,rf:1}],[2,{...both({ax:-1.5,e:-.08,ay:.3,tx:.3,hx:-.25}),z:8,ty:-.05,lh:-1.05,lk:1.08,rh:.64,rk:.32,rf:1}],[3,{...both({ax:-1.46,e:-.16,ay:.3,tx:.24,hx:-.2}),z:6,lh:-1,lk:1.1,rh:.6,rk:.36,rf:1}],[3.3,STANCE]]},
  whip:{len:.86,cancel:.62,ev:[[.22,'lash']],keys:[[0,STANCE],[.13,{...GUARD,ty:-.6,ry:-.15,tx:-.2,rax:-2.9,raz:.3,re:-.9,lax:-.9,le:-.8}],[.22,{...GUARD,ty:.6,ry:.2,tx:.4,hy:-.5,z:7,rax:-1.45,re:-.03,ray:-.4,lax:.5,laz:.5,le:-1.2,lh:-1,lk:.95,rh:.6,rk:.25,rf:1},1],[.36,{...GUARD,ty:.5,ry:.15,tx:.35,z:7,rax:-1.4,re:-.1,ray:-.35,lax:.5,laz:.5,le:-1.2,lh:-1,lk:.95,rh:.6,rk:.25,rf:1}],[.5,{...GUARD,ty:-.65,ry:-.2,tx:-.25,hy:.4,rax:-.35,re:-2.1,raz:.3,lax:-.8,le:-1.6,lh:-.7,lk:.6,rh:.5,rk:.9,rf:.5},1],[.86,STANCE]]},
  tsunami:{len:2.1,cancel:1.75,ev:[[.1,'swell'],[1.3,'crash']],keys:[[0,STANCE],[.3,{...both({ax:.4,az:.7,e:-.2,tx:.6,hx:-.2,h:-1.1,k:1.7}),lz:.15,rz:.15}],[1.05,{...both({ax:-2.6,az:.55,e:-.2,tx:-.3,hx:-.45}),y:2,lz:.16,rz:.16,lh:-.1,lk:.2,rh:-.1,rk:.2}],[1.2,{...both({ax:-2.9,az:.5,e:-.3,tx:-.38,hx:-.4}),y:3,lz:.16,rz:.16}],[1.32,{...both({ax:-1.4,az:.15,e:-.05,tx:.5,hx:-.45}),z:9,lh:-1.1,lk:1.1,rh:.6,rk:.4,rf:1},1],[1.65,{...both({ax:-1.3,az:.15,e:-.1,tx:.45,hx:-.4}),z:9,lh:-1.05,lk:1.1,rh:.55,rk:.45,rf:1}],[2.1,STANCE]]},
  // ---- air
  slash:{len:.5,fade:.05,cancel:.34,ev:[[.15,'fireball']],keys:[[0,STANCE],[.08,{...GUARD,ty:.75,ry:.2,tx:.1,lax:-1.1,le:-1.9,lay:.9,rax:.2,raz:.4,re:-1.4}],[.16,{...GUARD,ty:-.75,ry:-.25,hy:.7,tx:.2,z:7,lax:-1.5,le:-.03,lay:-.7,laz:.45,rax:.5,raz:.5,re:-1.2,lh:-.9,lk:.9,rh:.6,rk:.25,rf:1},1],[.26,{...GUARD,ty:-.8,ry:-.25,hy:.7,tx:.2,z:7,lax:-1.4,le:-.1,lay:-.8,laz:.55,rax:.5,raz:.5,re:-1.2,lh:-.9,lk:.9,rh:.6,rk:.25,rf:1}],[.5,STANCE]]},
  gust:{len:.78,cancel:.6,ev:[[.24,'gust']],keys:[[0,STANCE],[.16,{...both({ax:.5,az:.5,e:-1.9,tx:-.2,hx:-.1}),lh:-.4,lk:.7,rh:.2,rk:.6}],[.24,{...both({ax:-1.5,e:-.03,ay:.12,tx:.45,hx:-.4}),z:13,lh:-1.2,lk:1.15,rh:.72,rk:.2,rf:1.1},1],[.48,{...both({ax:-1.45,e:-.1,ay:.12,tx:.4,hx:-.38}),z:12,lh:-1.15,lk:1.15,rh:.68,rk:.25,rf:1.1}],[.78,STANCE]]},
  step:{len:.74,fade:.05,cancel:.36,ev:[[.13,'blink'],[.27,'upper']],keys:[[0,STANCE],[.11,{...CROUCH,...both({ax:.5,az:.1,e:-1.8,tx:.7})}],[.19,UP0],[.28,UP1,1],[.44,{...UP1,y:3}],[.74,STANCE]]},
  tornado:{len:1.6,cancel:1.35,ev:[[.05,'mark'],[1.1,'erupt']],keys:[[0,STANCE],[.25,{...both({ax:.3,az:1.1,e:-.3,tx:.4,h:-.7,k:1.1}),ty:-.8}],[.5,{...both({ax:-1.2,az:1.2,e:-.3,tx:.1}),ty:.8,y:2}],[.75,{...both({ax:-2.2,az:.9,e:-.3,tx:-.1,hx:-.3}),ty:-.8,y:3}],[.98,{...both({ax:-2.9,az:.5,e:-.2,tx:-.25,hx:-.4}),ty:.6,y:4}],[1.1,{...both({ax:-1.6,az:.35,e:-.05,tx:.3,hx:-.3}),z:7,lh:-1,lk:1,rh:.55,rk:.4,rf:1},1],[1.3,{...both({ax:-1.5,az:.35,e:-.1,tx:.28,hx:-.3}),z:7,lh:-1,lk:1,rh:.55,rk:.4,rf:1}],[1.6,STANCE]]},
  hurtL:{len:.42,fade:.03,ev:[],keys:[[0,STANCE],[.06,{rx:-.16,tx:-.2,ty:.55,tz:-.22,hx:-.35,hy:.75,hz:-.3,lax:.2,laz:.5,le:-1,rax:-.4,raz:.4,re:-1.1,lh:-.3,lk:.6,rh:.3,rk:.7,rf:.4},1],[.42,STANCE]]},
  hurtR:{len:.42,fade:.03,ev:[],keys:[[0,STANCE],[.06,{rx:-.16,tx:-.2,ty:-.55,tz:.22,hx:-.35,hy:-.75,hz:.3,lax:-.4,laz:.4,le:-1.1,rax:.2,raz:.5,re:-1,lh:-.4,lk:.6,rh:.25,rk:.7,rf:.4},1],[.42,STANCE]]},
  getup:{len:.3,cancel:.2,ev:[],keys:[[0,BRACE],[.3,STANCE]]},
  dash:{len:.34,fade:.05,cancel:.24,ev:[],keys:[[0,STANCE],[.07,{...both({ax:.85,az:.3,e:-.5}),rx:.42,tx:.3,hx:-.55,lh:-1.35,lk:1.1,rh:.65,rk:.35,rf:1.1},1],[.2,{...both({ax:.8,az:.3,e:-.5}),rx:.4,tx:.3,hx:-.55,lh:-1.2,lk:1.1,rh:.6,rk:.5,rf:1.1}],[.34,STANCE]]},
  blockhit:{len:.24,fade:.03,cancel:.1,ev:[],keys:[[0,BLOCK],[.05,{...BLOCK,rx:-.16,tx:.05,hx:.2,lax:-1.15,rax:-1.05,lk:1,rk:.9},1],[.24,BLOCK]]}
};
MOVES.bubble={...MOVES.fireball};MOVES.slashAir={...MOVES.fireballAir,len:.6,cancel:.5,ev:[[.13,'fireball'],[.29,'fireball']]};
const pose0=()=>({...REST});
const lerpPose=(a,b,t)=>{const r={};for(const k of KEYS)r[k]=a[k]+(b[k]-a[k])*t;return r};
// Poses flow through each other on a smooth curve instead of stopping at every key; joints further down a limb trail slightly.
const TRAIL={le:.022,re:.022,hx:.02,hy:.02,lax:.008,rax:.008,lf:.015,rf:.015};
function clipPose(m,t){const K=m.keys,n=K.length,p={},val=(i,k)=>K[i][1][k]??REST[k];
  for(const k of KEYS){const u=Math.max(0,t-(t<m.len-.03?TRAIL[k]||0:0));let i=1;while(i<n-1&&u>K[i][0])i++;const a=K[i-1][0],b=K[i][0],h=b-a,q=Math.max(0,Math.min(1,(u-a)/h)),A=val(i-1,k),B=val(i,k);
    if(K[i][2]){p[k]=A+(B-A)*(1-(1-q)**3);continue}
    const tan=j=>j<=0||j>=n-1||K[j][2]?0:(val(j+1,k)-val(j-1,k))/(K[j+1][0]-K[j-1][0])*.62,q2=q*q,q3=q2*q;
    p[k]=(2*q3-3*q2+1)*A+(q3-2*q2+q)*h*tan(i-1)+(3*q2-2*q3)*B+(q3-q2)*h*tan(i)}
  return p}
function runPose(ph){const p=pose0(),S=Math.sin,C=Math.cos;
  for(const[s,a]of[['l',ph],['r',ph+Math.PI]]){p[s+'h']=-.33-.84*S(a)-.08*C(a*2);p[s+'k']=.26+1.3*Math.max(0,C(a+.4))**1.35+.16*Math.max(0,S(a*2));p[s+'f']=1.15*Math.max(0,C(a+.75))-.25*Math.max(0,S(a));p[s+'ax']=-.12+.78*S(a-.12);p[s+'e']=-1.38+.32*S(a-.3);p[s+'ay']=.16-.12*S(a);p[s+'az']=.12}
  p.tx=.13+.03*S(ph*2);p.rx=.2;p.hx=-.2-.03*S(ph*2-.5);p.ty=.24*S(ph-.1);p.ry=-.12*S(ph);p.hy=-.12*S(ph);p.tz=.045*C(ph);p.hz=-.035*C(ph);p.y=4.6*Math.abs(S(ph+.5));p.z=1.5*S(ph*2);return p}
// fighting stance: light bounce on the balls of the feet
function stancePose(t){const p={...REST,...STANCE},b=Math.sin(t*6.2),c=Math.sin(t*3.1);p.lk+=.09*b;p.rk+=.09*b;p.lh-=.045*b;p.rh-=.045*b;p.tx+=.03*b;p.lax+=.07*c;p.rax-=.06*c;p.le+=.06*b;p.re-=.05*b;p.ty+=.05*c;p.tz=.03*c;p.hz=-.03*c;p.roll=.015*c;return p}
// in the air: tuck on the way up, spread on the way down; flip 0..1 turns a full somersault
function airPose(vy,t,flip){const u=Math.max(-1,Math.min(1,vy/520)),a=lerpPose({...REST,tx:.18,hx:-.3,lax:-.75,rax:-.55,laz:1.15,raz:1.2,le:-.45,re:-.5,lh:-.55,lk:.75,lf:.45,rh:-.05,rk:.6,rf:.75},{...REST,tx:-.06,hx:-.2,lax:-1.9,laz:.4,le:-.7,rax:.65,raz:.45,re:-.9,lh:-1.35,lk:1.6,lf:.6,rh:.3,rk:.35,rf:1.1},sm(u*.5+.5));
  a.lax+=.12*Math.sin(t*17)*(u<0?1:0);a.rax-=.12*Math.sin(t*17)*(u<0?1:0);
  if(flip>0&&flip<1){const k=Math.sin(flip*Math.PI),q=lerpPose(a,{...REST,tx:.7,hx:.35,lax:-1.1,rax:-1.1,le:-1.6,re:-1.6,lay:.3,ray:.3,lh:-1.9,rh:-1.9,lk:2.2,rk:2.2,lf:1,rf:1},Math.min(1,k*1.5));q.rx=6.2832*sm(flip);return q}return a}
// knocked into the air: stays upright, leaning back with arms and legs flailing
function launchedPose(t,big){const a=t*(big?15:11),S=Math.sin,k=big?1.25:1;return{...REST,rx:-.24-.08*S(a*.5),roll:.12*S(a*.45)*k,tx:-.16+.08*S(a*.5),tz:.1*S(a*.5),hx:.22+.1*S(a*.6),hz:.12*S(a*.45),lax:-.7+.75*S(a)*k,rax:-.7-.75*S(a)*k,laz:1.05+.25*S(a*.8),raz:1.05-.25*S(a*.8),le:-.75,re:-.75,lh:-.55+.45*S(a+.6)*k,lk:.85,rh:-.35-.45*S(a+.6)*k,rk:.85,lf:.5,rf:.5,lz:.12,rz:.12}}
const HELD={...REST,rx:-.2,tx:-.15,hx:.3,lax:-1,rax:-.8,laz:.9,raz:1,le:-.7,re:-.8,lh:-.7,lk:.9,rh:-.2,rk:.9,lf:.4,rf:.5};
const WIN=t=>({...REST,...both({k:.12,h:-.06,z:.1}),tx:-.08,hx:-.15,rax:-2.9+.06*Math.sin(t*7),raz:.12,re:-.25,lax:.1,laz:.5,le:-1.7,lay:.5,y:0,roll:.02*Math.sin(t*3.5)});
function idlePose(t,calm){const p={...pose0(),le:-.2,re:-.24,laz:.05,raz:.05,lz:.035,rz:.035,lh:-.05,lk:.08,rk:.05,rh:0};if(calm)return p;const b=Math.sin(t*1.9);p.tx=.012*b;p.hx=-.012*b;p.lax=.03+.02*b;p.rax=.01+.02*b;p.laz=p.raz=.05+.015*b;p.hy=.1*Math.sin(t*.6);const w=Math.sin(t*.8);p.tz=.015*w;p.hz=-.012*w;p.ty=.02*Math.sin(t*.5);return p}

class Rig{
  constructor(parent){this.b={};this.list=BONES.map(n=>{const o=new THREE.Bone();o.name=n;this.b[n]=o;return o});
    for(const n of BONES){const p=PIV[n];if(!p){parent.add(this.b[n]);continue}const q=PARENT[n],c=q?PIV[q]:[0,-LEG,0];(q?this.b[q]:parent).add(this.b[n]);this.b[n].position.set(p[0]-c[0],p[1]-c[1],p[2]-c[2])}
    for(const n of['armR','armL'])this.b[n].rotation.order='YXZ';parent.updateMatrixWorld(true);this.skeleton=new THREE.Skeleton(this.list);
    this.home=this.b.root.position.clone();this.px={};for(const n of['armR','armL','thighR','thighL'])this.px[n]=this.b[n].position.x}
  // wide shoulders and hips for the mech
  fit(k){for(const n in this.px){const x=this.px[n];this.b[n].position.x=x+Math.sign(x)*k*(n[0]==='a'?23:7)}}
  apply(p,air=0){const b=this.b,R=(n,x,y=0,z=0)=>b[n].rotation.set(x,y,z);
    R('root',p.rx,p.ry,p.roll);R('torso',p.tx,p.ty,p.tz);R('head',p.hx,p.hy,p.hz);R('armL',p.lax,-p.lay,p.laz);R('armR',p.rax,p.ray,-p.raz);R('foreL',p.le);R('foreR',p.re);
    let reach=0;this.legZ=[]; // plant the lowest foot on the ground, whatever the pose
    for(const[s,S]of[['l','L'],['r','R']]){const h=p[s+'h'],k=p[s+'k'],f=p[s+'f'],A=p.rx+h,B=A+k;R('thigh'+S,h,0,s==='l'?p.lz:-p.rz);R('shin'+S,k);R('foot'+S,f-B);
      reach=Math.max(reach,Math.cos(p.rx)+25*Math.cos(A)+23*Math.cos(B)+Math.max(5*Math.cos(f)+9*Math.sin(f),5*Math.cos(f)-6*Math.sin(f)));
      const kz=-25*Math.sin(h);this.legZ.push([kz,kz-23*Math.sin(h+k)])}
    b.root.position.set(0,reach+(44+LEG-reach)*air+p.y,p.z)}
}

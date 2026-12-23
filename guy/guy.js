'use strict';
const VER=(document.currentScript.src.split('?')[1]||'');
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),PI=Math.PI,sin=Math.sin,cos=Math.cos,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=x=>{x=clamp(x);return x*x*(3-2*x)};
const cv=document.getElementById('c'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'}),lin=h=>new THREE.Color(h).convertSRGBToLinear();
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.setPixelRatio(Math.min(devicePixelRatio||1,2));
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.05,40);
// ---- studio light: a dark room with big soft panels, turned into reflections
{const e=new THREE.Scene(),box=(w,h,d,c,side)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:lin(c),side}));const room=box(12,8,12,0x5a5f6a,THREE.BackSide);room.position.y=3;e.add(room);
 const pan=(x,y,z,w,h,c,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:lin(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,1.4,0);e.add(m)};
 pan(3.6,4,4,3,3.4,0xfff1e0,6);pan(-4.6,2.6,2.4,2.4,4,0xe6ebf7,3);pan(-2,4.5,-4.6,4,1.6,0xdfeaff,8);pan(4.6,2.5,-3.4,1.2,4,0xffe0c0,6);pan(0,6.8,0,5,5,0xffffff,1.2);
 const pm=new THREE.PMREMGenerator(R);S.environment=pm.fromScene(e,.03).texture}
const key=new THREE.DirectionalLight(0xfff0de,.95);key.position.set(2.1,3.7,3);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-1.3,right:1.3,top:1.5,bottom:-1.5,near:1,far:8});key.shadow.bias=-.0004;key.shadow.normalBias=.006;key.shadow.radius=3.5;key.target.position.set(0,.85,0);S.add(key,key.target);
const rim=new THREE.DirectionalLight(0xbfd6ff,.75);rim.position.set(-2.4,2.6,-3);S.add(rim);
// ---- backdrop: a curved studio wall
{const bg=(()=>{const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d'),a=g.createRadialGradient(256,230,20,256,256,370);a.addColorStop(0,'#6d727c');a.addColorStop(.55,'#434750');a.addColorStop(1,'#202329');g.fillStyle=a;g.fillRect(0,0,512,512);const d=g.getImageData(0,0,512,512);for(let i=0;i<d.data.length;i+=4){const n=(Math.random()-.5)*5;d.data[i]+=n;d.data[i+1]+=n;d.data[i+2]+=n}g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t})();S.background=bg}
const floor=new THREE.Mesh(new THREE.CircleGeometry(4.2,96),new THREE.ShaderMaterial({transparent:true,lights:true,uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.lights,{}]),vertexShader:`varying vec3 vP;
#include <common>
#include <shadowmap_pars_vertex>
void main(){#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <project_vertex>
#include <worldpos_vertex>
#include <shadowmap_vertex>
vP=(modelMatrix*vec4(position,1.)).xyz;}`.replace('{#','{\n#'),fragmentShader:`varying vec3 vP;
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec4 feet;void main(){float r=length(vP.xz);float s=1.-getShadowMask();float k=smoothstep(4.2,.6,r);vec3 c=mix(vec3(.052,.056,.066),vec3(.18,.175,.17),exp(-r*r*.38));float a=k*.92;
 float o=max(exp(-dot(vP.xz-feet.xy,vP.xz-feet.xy)*42.),exp(-dot(vP.xz-feet.zw,vP.xz-feet.zw)*42.))*.75+exp(-r*r*5.)*.25;c*=(1.-.72*s)*(1.-.62*clamp(o,0.,1.));gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`}));floor.material.uniforms.feet={value:new THREE.Vector4(.12,.02,-.12,.02)};floor.rotation.x=-PI/2;floor.receiveShadow=true;S.add(floor);
// ---- materials
const TL=new THREE.TextureLoader(),tx=(f,srgb=1,rep)=>{const t=TL.load(f+'?'+VER);if(srgb)t.encoding=THREE.sRGBEncoding;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
// extras on top of three's material: soft skin light, small weave close up, fuzz, dark creases, cut edges with gold trim, hair shine
const patch=(m,o)=>{m.customProgramCacheKey=()=>JSON.stringify([o.skin,o.fine&&1,o.fuzz,o.ed,o.hair,o.ao,o.fade]);m.onBeforeCompile=s=>{let v=s.vertexShader,f=s.fragmentShader;const vh=[],fh=[];
 if(o.ao){vh.push('attribute float ao;varying float vAo;');fh.push('varying float vAo;');v=v.replace('#include <begin_vertex>','#include <begin_vertex>\nvAo=ao;')}
 if(o.ed){vh.push('attribute float ed;varying float vEd;');fh.push('varying float vEd;');v=v.replace('#include <begin_vertex>','#include <begin_vertex>\nvEd=ed;');f=f.replace('#include <map_fragment>',`#include <map_fragment>
 if(vEd<0.)discard;float gt=smoothstep(.0265,.0255,vEd)*smoothstep(.0035,.0045,vEd);diffuseColor.rgb=mix(diffuseColor.rgb*(gl_FrontFacing?1.:.42),vec3(.62,.33,.055)*(.8+.35*sin(vEd*2600.)*.5+.25*sin((vUv.x+vUv.y)*900.)),gt);`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.42,gt);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(0.,.55,gt);')}
 if(o.fine){s.uniforms.fineM={value:o.fine[0]};s.uniforms.fineK={value:new THREE.Vector3(o.fine[1],o.fine[2],o.fine[3])};fh.push('uniform sampler2D fineM;uniform vec3 fineK;');f=f.replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;','mapN.xy*=normalScale;mapN.xy+=(texture2D(fineM,vUv*fineK.xy).xy*2.-1.)*fineK.z;'))}
 if(o.skin)f=f.replace('#include <lights_physical_pars_fragment>',THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','vec3 wr=vec3(.26,.10,.06);float nl0=dot(geometry.normal,directLight.direction);vec3 irradiance=clamp((vec3(nl0)+wr)/((1.+wr)*(1.+wr)),0.,1.)*directLight.color;'));
 if(o.hair){vh.push('attribute vec4 tan;varying vec3 vT;varying float vA;');fh.push('varying vec3 vT;varying float vA;');v=v.replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nvec3 tt=tan.xyz;\n#ifdef USE_SKINNING\ntt=(skinMatrix*vec4(tt,0.)).xyz;\n#endif\nvT=normalMatrix*tt;vA=tan.w;');
  f=f.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);geometryNormal=normal;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.22,1.1,smoothstep(0.,.95,vA));')}
 f=f.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 float nv0=saturate(dot(normal,normalize(vViewPosition)));
 ${o.fuzz?`{float fz=pow(1.-nv0,3.5)*${o.fuzz.toFixed(3)};reflectedLight.indirectDiffuse+=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+.012)*fz;}`:''}
 ${o.fade?'diffuseColor.a*=vAo;':o.ao?`{float a=vAo;reflectedLight.indirectDiffuse*=${o.skin?'pow(vec3(a),vec3(.72,1.05,1.15))':'a'};reflectedLight.indirectSpecular*=a*a;reflectedLight.directDiffuse*=${o.skin?'mix(vec3(.72,.5,.46),vec3(1.),a)':'mix(.5,1.,a)'};reflectedLight.directSpecular*=a;}`:''}
 ${o.hair?`{reflectedLight.directSpecular*=.15;reflectedLight.directDiffuse*=.8;vec3 T=normalize(vT),E=normalize(vViewPosition);
 #if NUM_DIR_LIGHTS > 0
 for(int i=0;i<NUM_DIR_LIGHTS;i++){vec3 L=directionalLights[i].direction,H=normalize(L+E);float w=smoothstep(-.1,.5,dot(normal,L));float a=dot(normalize(T+normal*.12),H),b=dot(normalize(T-normal*.16),H);float s1=pow(max(0.,sqrt(1.-a*a)),120.),s2=pow(max(0.,sqrt(1.-b*b)),26.);
  reflectedLight.directSpecular+=directionalLights[i].color*w*vA*vA*(vec3(.07,.06,.05)*s1+diffuseColor.rgb*1.5*s2);}
 #endif
 reflectedLight.indirectSpecular*=.35;
 }`:''}`);
 s.vertexShader=vh.join('')+'\n'+v;s.fragmentShader=fh.join('')+'\n'+f};return m};
const std=(p,o={})=>patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide,...p}),o),knit=tx('knit.webp',0,1),wool=tx('wool.webp',0,1),pores=tx('pores.webp',0,1),flatN=(()=>{const t=new THREE.DataTexture(new Uint8Array([128,128,255,255]),1,1,THREE.RGBAFormat);t.needsUpdate=true;return t})();
const RED=0x9c1420,M={skin:patch(new THREE.MeshPhysicalMaterial({map:tx('skin.webp'),normalMap:flatN,roughness:.5,envMapIntensity:.8,clearcoat:.12,clearcoatRoughness:.35}),{skin:1,ao:1,fine:[pores,11,11,.26]}),
 top:std({map:tx('top.webp'),normalMap:tx('topn.webp',0),roughness:.93,envMapIntensity:.9},{ao:1,fuzz:1.5,fine:[knit,34,34,.34]}),hood:std({map:tx('fleece.webp',1,1),normalMap:flatN,roughness:.93,envMapIntensity:.9},{ao:1,fuzz:1.5,fine:[knit,3.4,3.4,.34]}),
 jeans:std({map:tx('jeans.webp'),normalMap:tx('clothn.webp',0),roughness:.86,envMapIntensity:.9},{ao:1,fuzz:.5,fine:[wool,40,40,.3]}),shoes:std({map:tx('shoes.webp'),roughness:.55},{ao:1}),
 mantle:std({color:lin(RED),normalMap:flatN,roughness:.82},{ao:1,ed:1,fuzz:2,fine:[wool,14,14,.3]}),cape:std({color:lin(RED),normalMap:flatN,roughness:.82},{ed:1,fuzz:2,fine:[wool,40,40,.3]}),
 cord:std({color:lin(0xd9d6cf),roughness:.85,normalMap:flatN},{ao:1,fine:[wool,.5,6,1.1]}),clasp:std({color:0xc9ccd2,roughness:.24,metalness:1},{}),eyes:patch(new THREE.MeshPhysicalMaterial({map:tx('eye.webp'),color:0xffffff,roughness:.3,clearcoat:1,clearcoatRoughness:.02,alphaTest:.5}),{ao:1}),
 brows:new THREE.MeshStandardMaterial({map:tx('brow.webp'),color:lin(0x4a3326),transparent:true,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2}),lash:new THREE.MeshStandardMaterial({map:tx('lash.webp'),color:0x0a0706,transparent:true,depthWrite:false,roughness:.8,side:THREE.DoubleSide}),
 cap:std({map:tx('hair.webp'),roughness:1,transparent:true,depthWrite:false,color:lin(0x3a2a20),envMapIntensity:.4},{ao:1,fade:1}),hair:std({map:tx('strand.webp',1),roughness:1,alphaTest:.4,color:lin(0x523824),envMapIntensity:.6},{hair:1}),hair2:std({map:tx('strand.webp',1),roughness:1,alphaTest:.12,transparent:true,depthWrite:false,color:lin(0x523824),envMapIntensity:.6},{hair:1})};M.tip=M.clasp;
// ---- load him
const G={bone:{},mesh:{},rest:{}},root=new THREE.Group();S.add(root);let skel,bones,cape=null;
const deq=(b,m,k,n,lo,hi)=>{const q=new Uint16Array(b,m[k],m.nv*n),o=new Float32Array(m.nv*n);for(let i=0;i<q.length;i++)o[i]=lo[i%n]+(hi[i%n]-lo[i%n])*q[i]/65535;return o};
const ready=Promise.all([fetch('guy.json?'+VER).then(r=>r.json()),fetch('guy.bin?'+VER).then(r=>r.arrayBuffer())]).then(([J,b])=>{bones=J.bones.map(([n,p,h])=>{const o=new THREE.Bone();o.name=n;G.bone[n]=o;G.rest[n]=V(...h);return o});
 J.bones.forEach(([n,p,h],i)=>{const o=bones[i],q=p<0?[0,0,0]:J.bones[p][2];o.position.set(h[0]-q[0],h[1]-q[1],h[2]-q[2]);o.userData.p=o.position.clone();(p<0?root:bones[p]).add(o)});root.updateMatrixWorld(true);skel=new THREE.Skeleton(bones);
 const add=(n,geo)=>{M[n].skinning=true;const m=new THREE.SkinnedMesh(geo,M[n]);m.castShadow=!/lash|brows|hair|cap/.test(n);m.receiveShadow=true;m.frustumCulled=false;m.renderOrder={cap:1,brows:1,lash:3,hair2:2}[n]||0;m.bind(skel,new THREE.Matrix4());root.add(m);G.mesh[n]=m;return m};
 for(const n in J.mesh){const m=J.mesh[n],g=new THREE.BufferGeometry(),at=(k,a,s,z)=>g.setAttribute(k,new THREE.BufferAttribute(a,s,z));at('position',deq(b,m,'p',3,m.lo,m.hi),3);at('normal',new Int16Array(b,m.n,m.nv*3),3,true);at('uv',deq(b,m,'u',2,m.ul,m.uh),2);at('skinIndex',new Uint8Array(b,m.j,m.nv*4),4);at('skinWeight',new Uint8Array(b,m.w,m.nv*4),4,true);g.setIndex(new THREE.BufferAttribute(new(m.big?Uint32Array:Uint16Array)(b,m.t,m.nt*3),1));
  if(m.tan!==undefined)at('tan',new Int16Array(b,m.tan,m.nv*4),4,true);if(m.ao!==undefined)at('ao',new Uint8Array(b,m.ao,m.nv),1,true);if(m.ed!==undefined)at('ed',new Float32Array(b,m.ed,m.nv),1);add(n,g);if(n==='hair')add('hair2',g)}
 rig();root.rotation.y=.38;root.updateMatrixWorld(true);cape=makeCape(J.pins);body(0);cape.reset()});
// ---- posing: every arm and leg is told where the hand or foot goes, and bends to reach it
const L={};
const frame=(u,n)=>{const z=n.clone().addScaledVector(u,-n.dot(u)).normalize(),x=u.clone().cross(z);return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u,z,x))};
function rig(){const r=G.rest;for(const s of['L','R']){const k=s==='L'?1:-1,mk=(a,b,c,bend)=>{const A=r[a+'.'+s],B=r[b+'.'+s],C=r[c+'.'+s],u=B.clone().sub(A),v=C.clone().sub(B),q={a:u.length(),b:v.length(),u:u.normalize(),v:v.normalize()};q.f1=frame(q.u,bend).invert();q.f2=frame(q.v,bend).invert();return q};
  L['arm'+s]=mk('upperarm01','lowerarm01','wrist',r['lowerarm01.'+s].clone().sub(r['upperarm01.'+s]).cross(r['wrist.'+s].clone().sub(r['lowerarm01.'+s])).normalize());L['leg'+s]=mk('upperleg01','lowerleg01','foot',V(1,0,0));
  // which way each finger curls
  const pal=r['finger2-1.'+s].clone().sub(r['wrist.'+s]).cross(r['finger5-1.'+s].clone().sub(r['wrist.'+s])).normalize().multiplyScalar(k);G['pal'+s]=pal;{const ix=r['finger2-1.'+s],fw=r['finger3-2.'+s].clone().sub(r['finger3-1.'+s]).normalize(),ac=r['finger5-1.'+s].clone().sub(ix).normalize(),pm=pal.clone().negate(),vv=(a,b,c)=>fw.clone().multiplyScalar(a).addScaledVector(ac,b).addScaledVector(pm,c).normalize();G['th'+s]=[vv(.75,.12,.75),vv(.35,.85,.42),vv(-.05,1,.12)]}for(let f=1;f<6;f++)for(let j=1;j<4;j++){const n='finger'+f+'-'+j+'.'+s,b=j<3?r['finger'+f+'-'+(j+1)+'.'+s]:null,d=b?b.clone().sub(r[n]).normalize():G.bone['finger'+f+'-2.'+s].userData.d.clone();G.bone[n].userData.d=d;G.bone[n].userData.ax=f===1?pal.clone().cross(d).normalize().lerp(pal.clone().multiplyScalar(-k),.45).normalize():d.clone().cross(pal).normalize().multiplyScalar(-1)}}}
const tq=Q(),tw=n=>G.bone[n].getWorldQuaternion(Q()),setW=(n,q)=>{const b=G.bone[n];b.parent.getWorldQuaternion(tq).invert();b.quaternion.copy(tq.multiply(q));b.updateMatrixWorld(true)};
function reach(kind,s,T,pole,twist=0){const l=L[kind+s],arm=kind==='arm',n1=(arm?'upperarm01.':'upperleg01.')+s,n2=(arm?'lowerarm01.':'lowerleg01.')+s,A=V().setFromMatrixPosition(G.bone[n1].matrixWorld),d=T.clone().sub(A);let D=clamp(d.length(),.12,(l.a+l.b)*.9985);d.normalize();const c=clamp((l.a*l.a+D*D-l.b*l.b)/(2*l.a*D),-1,1),h=Math.acos(c),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),u=d.clone().multiplyScalar(cos(h)).addScaledVector(p,sin(h)),E=A.clone().addScaledVector(u,l.a),v=A.clone().addScaledVector(d,D).sub(E).normalize();
 const n=arm?u.clone().cross(v):p.clone().cross(d);if(arm&&n.lengthSq()<1e-6)n.copy(d).cross(p).negate();n.normalize();if(!arm)n.normalize();setW(n1,frame(u,n).multiply(l.f1));const q2=frame(v,n).multiply(l.f2);setW(n2,q2);if(arm&&twist){const h2=Q().setFromAxisAngle(l.v,twist*.5);G.bone['lowerarm02.'+s].quaternion.copy(h2);G.bone['lowerarm02.'+s].updateMatrixWorld(true)}}
const rotL=(n,x,y,z)=>{G.bone[n].quaternion.setFromEuler(new THREE.Euler(x,y,z,'YXZ'))},fing=(s,c)=>{let pr=Q();const kt=sm((c-.55)/.7);for(let j=1;j<4;j++){const b=G.bone['finger1-'+j+'.'+s],d=b.userData.d,g=d.clone().lerp(G['th'+s][j-1],Math.max(kt,.16*c)).normalize(),w=Q().setFromUnitVectors(d,g);b.quaternion.copy(pr.invert().multiply(w));pr=w}for(let f=2;f<6;f++)for(let j=1;j<4;j++){const b=G.bone['finger'+f+'-'+j+'.'+s],k=(c+(f-2)*.045*(c<1?1:0))*[1.15,1.5,.95][j-1];b.quaternion.setFromAxisAngle(b.userData.ax,k)}};
// one pose = numbers; poses blend into each other
const wave=(t,p=0)=>sin((t+p)*2*PI);
const POSE={
 stand(t){const b=sin(t*1.55),w=sin(t*.42);return{hx:.022+.012*w,hy:-.012-.0025*b,hz:-.005,pr:.055+.02*w,py:.04,px:.0,sx:-.02+.012*b,sy:-.05+.02*sin(t*.31),sr:-.05-.02*w,nx:.03,ny:.0,shr:.012*b,
  FL:[.135,0,.075,.30],FR:[-.115,0,-.055,-.22],lift:[0,0],AL:[.285+.004*b,.86,.055,.25],AR:[-.285-.004*b,.862,.03,-.25],eL:[.55,0,-1],eR:[-.55,0,-1],hL:[.05,-.25,.06],hR:[.05,.25,-.06],cL:.38,cR:.34,tL:-.55,tR:.55}},
 walk(t){const p=t*.92,f=(q)=>{q=((q%1)+1)%1;const st=q<.6,k=st?q/.6:(q-.6)/.4,z=st?mix(.34,-.36,k):mix(-.36,.34,sm(k)),y=st?(k>.72?.055*((k-.72)/.28)**1.5:0):.055+.075*sin(k*PI)-.055*k,a=st?(k<.16?-.34*(1-k/.16):k>.62?.72*((k-.62)/.38)**1.4:0):mix(.95,-.34,sm(k*1.12));return[z,y,a]},a=f(p),b=f(p+.5),s=wave(p,.05);return{hx:.018*wave(p,-.05),hy:-.035+.02*cos(p*4*PI+.6),hz:0,pr:.05*wave(p,-.02),py:.13*s,px:.05,sx:.02,sy:-.24*s,sr:-.05*wave(p,-.02),nx:.0,ny:.11*s,shr:0,
  FL:[.075,a[1],a[0],.08],FR:[-.075,b[1],b[0],-.08],lift:[a[2],b[2]],AL:[.27,.90+.05*Math.abs(s),.05-.25*s,.2],AR:[-.27,.90+.05*Math.abs(s),.05+.25*s,-.2],eL:[.5,0,-1],eR:[-.5,0,-1],hL:[.1,-.1,0],hR:[.1,.1,0],cL:.5,cR:.5,tL:-.5,tR:.5,spd:1.25}},
 run(t){const p=t*1.42,f=q=>{q=((q%1)+1)%1;const st=q<.36,k=st?q/.36:(q-.36)/.64,z=st?mix(.27,-.44,k):mix(-.44,.27,sm(k)),y=st?(k>.6?.10*((k-.6)/.4)**1.4:0):.10+.36*sin(Math.pow(k,.8)*PI)*(1-.35*k)-.10*k,a=st?(k>.45?.95*((k-.45)/.55):-.08):mix(1.35,-.12,sm(k*1.05));return[z,y,a]},a=f(p),b=f(p+.5),s=wave(p,.03);return{hx:.012*wave(p),hy:-.075+.045*sin(p*4*PI-1.9),hz:0,pr:.05*wave(p),py:.20*s,px:.20,sx:.09,sy:-.42*s,sr:-.04*wave(p),nx:-.20,ny:.2*s,shr:.02,
  FL:[.055,a[1],a[0],.04],FR:[-.055,b[1],b[0],-.04],lift:[a[2],b[2]],AL:[mix(.16,.27,sm(.5+.5*s)),1.14-.12*s,.17-.31*s,.2],AR:[-mix(.16,.27,sm(.5-.5*s)),1.14+.12*s,.17+.31*s,-.2],eL:[.35,-.15,-1],eR:[-.35,-.15,-1],hL:[0,0,.1],hR:[0,0,-.1],cL:.95,cR:.95,tL:-.9,tR:.9,spd:3.4}},
 punch(t){const T=3.1,q=t%T,hit=(a,w=.1,r=.26)=>{const x=q-a;return x<-w?0:x<0?sm((x+w)/w)**1.6:x<.07?1:1-sm((x-.07)/r)},j=hit(.45),c=hit(.92,.12),j2=hit(1.4),u=hit(2.02,.16,.42),ld=(x=>x<0||x>1?0:sin(x*PI))((q-1.55)/.42),bo=.012*sin(t*7.5),tz=j+j2;
  const g=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k)),AL=g([.115,1.46,.33,.2],[.0,1.50,.70,.2],Math.min(1,tz));let AR=g([-.105,1.43,.25,-.2],[-.02,1.51,.69,-.2],c);AR=g(AR,[-.24,1.02,.12,-.2],ld);AR=g(AR,[-.02,1.70,.44,-.2],u);
  return{hx:0,hy:-.085+bo-.09*ld+.075*u,hz:.03*tz+.06*c+.05*u,pr:0,py:-.42+.10*tz+.62*c-.22*ld+.62*u,px:.06,sx:.13+.10*ld-.16*u,sy:-.12+.26*-tz*.4+.35*c-.25*ld+.35*u,sr:-.10*ld,nx:-.06-.02*u,ny:.42-.02*tz-.72*c+.3*ld-.72*u,shr:.03,
  FL:[.14,0,.24,.35],FR:[-.15,.03+.05*Math.max(c,u),-.24,-.75+.45*Math.max(c,u)],lift:[0,.35+.45*Math.max(c,u)],AL,AR,eL:[.5,-1,-.2],eR:mix(0,1,u)>.5?[-.5,-1,-.3]:[-.55,-1,-.2],hL:[0,0,.05],hR:[0,0,-.05],cL:1.32,cR:1.32,tL:mix(-.2,.9,Math.min(1,tz)),tR:mix(mix(.2,-.9,c),1.4,u)}}};
const lerpP=(a,b,k)=>{const o={};for(const n in b){const x=a[n]??b[n],y=b[n];o[n]=Array.isArray(y)?y.map((v,i)=>mix(x[i],v,k)):mix(x,y,k)}return o};
const st={mode:'stand',from:null,k:1,t:0,mt:0,look:[0,0],lk:[0,0],blink:2,bl:0,sac:[0,0],sct:0,spd:0};let cur=null;
function body(dt){st.t+=dt;st.mt+=dt;const tgt=POSE[st.mode](st.mode==='stand'?st.t:st.mt);st.k=Math.min(1,st.k+dt/.38);const p=st.from?lerpP(st.from,tgt,sm(st.k)):tgt;cur=p;for(const b of bones)b.quaternion.identity(),b.position.copy(b.userData.p);
 const B=G.bone;B.root.position.x+=p.hx;B.root.position.y+=p.hy;B.root.position.z+=p.hz;rotL('root',p.px,p.py,p.pr);for(const n of['spine04','spine03','spine02','spine01'])rotL(n,p.sx/4,p.sy/4,p.sr/4);
 st.lk[0]+=(st.look[0]-st.lk[0])*Math.min(1,dt*5);st.lk[1]+=(st.look[1]-st.lk[1])*Math.min(1,dt*5);const hy=p.ny+st.lk[0]*.62,hx=p.nx+st.lk[1]*.6;for(const n of['neck01','neck02','neck03','head'])rotL(n,hx/4,hy/4,0);
 for(const s of['L','R']){const k=s==='L'?1:-1;rotL('clavicle.'+s,0,0,k*(p.shr-.05))}
 root.updateMatrixWorld(true);
 for(const[i,s]of['L','R'].entries()){const k=i?-1:1,F=p['F'+s],a=p.lift[i],yaw=F[3],rf=G.rest['foot.'+s],toe=V(0,-rf.y+.012,.115),an=V(0,rf.y,0),e=Q().setFromEuler(new THREE.Euler(Math.max(a,0),yaw,0,'YXZ')),e0=Q().setFromEuler(new THREE.Euler(a,yaw,0,'YXZ'));
   // heel lifts: the foot turns around the ball of the foot
   const T=V(F[0],rf.y+F[1],F[2]);if(a>0){const v=toe.clone(),w=v.clone().applyQuaternion(Q().setFromEuler(new THREE.Euler(0,yaw,0))),r=v.clone().applyQuaternion(e);T.add(w).sub(r)}else if(a<0)T.y+=.03*Math.min(1,-a*3);
   const pole=V(sin(yaw)*.9,0,cos(yaw));reach('leg',s,T.applyMatrix4(root.matrixWorld),pole.transformDirection(root.matrixWorld));setW('foot.'+s,root.getWorldQuaternion(Q()).multiply(e0));if(a>.05)G.bone['toe1-1.'+s].quaternion.setFromAxisAngle(V(1,0,0),-Math.min(.75,a*.75));
   const A=p['A'+s];reach('arm',s,V(A[0],A[1],A[2]).applyMatrix4(root.matrixWorld),V(...p['e'+s]).transformDirection(root.matrixWorld),p['t'+s]);const h=p['h'+s],w=G.bone['wrist.'+s];rotL('wrist.'+s,h[0],h[1],h[2]);w.quaternion.premultiply(Q().setFromAxisAngle(L['arm'+s].v,p['t'+s]*.5));fing(s,p['c'+s])}
 // eyes: small quick jumps, and a blink every few seconds
 st.sct-=dt;if(st.sct<0){st.sct=.5+Math.random()*1.8;st.sac=[(Math.random()-.5)*.09,(Math.random()-.5)*.05]}for(const s of['L','R'])rotL('eye.'+s,st.lk[1]*.3+st.sac[1],st.lk[0]*.35+st.sac[0],0);
 st.blink-=dt;if(st.blink<0)st.blink=1.8+Math.random()*3.6,st.bl=.0001;let bk=0;if(st.bl>0){st.bl+=dt;bk=st.bl<.07?st.bl/.07:st.bl<.11?1:Math.max(0,1-(st.bl-.11)/.12);if(st.bl>.24)st.bl=0}bk=Math.max(bk,st.shut||0);for(const s of['L','R']){rotL('orbicularis03.'+s,bk*.62+.02,0,0);rotL('orbicularis04.'+s,-bk*.10,0,0)}
 root.updateMatrixWorld(true);const fv=floor.material.uniforms.feet.value,a=V().setFromMatrixPosition(B['foot.L'].matrixWorld),b=V().setFromMatrixPosition(B['foot.R'].matrixWorld);fv.set(a.x,-(-a.z-.04),b.x,-(-b.z-.04))}
// ---- the cape: a net of points that falls, blows and slides off his back
function makeCape(pins){const W=pins.length,Hh=46,len=1.13,N=W*Hh,X=new Float32Array(N*3),O=new Float32Array(N*3),pw=[];const wid=j=>1+.62*Math.pow(j/(Hh-1),.8),dx=[];for(let i=0;i<W-1;i++)dx.push(Math.hypot(pins[i+1][0]-pins[i][0],pins[i+1][1]-pins[i][1],pins[i+1][2]-pins[i][2])*1.26);
 const C=[],id=(i,j)=>j*W+i,dy=len/(Hh-1);for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){if(i<W-1)C.push([id(i,j),id(i+1,j),dx[i]*wid(j),1]);if(j<Hh-1)C.push([id(i,j),id(i,j+1),dy,1]);if(i<W-1&&j<Hh-1){const d=Math.hypot(dx[i]*wid(j+.5),dy);C.push([id(i,j),id(i+1,j+1),d,.25],[id(i+1,j),id(i,j+1),d,.25])}for(const[q,k]of[[2,.19],[5,.15]])if(i<W-q){let l=0;for(let a=0;a<q;a++)l+=dx[i+a];C.push([id(i,j),id(i+q,j),l*wid(j)*.97,k])}for(const[q,k]of[[2,.19],[6,.12]])if(j<Hh-q)C.push([id(i,j),id(i,j+q),dy*q*.98,k])}
 const ca=new Uint16Array(C.length*2),cl=new Float32Array(C.length),ck=new Float32Array(C.length);C.forEach((c,i)=>{ca[i*2]=c[0];ca[i*2+1]=c[1];cl[i]=c[2];ck[i]=c[3]});
 // drawn twice as fine as it is simulated
 const w2=W*2-1,h2=Hh*2-1,g=new THREE.BufferGeometry(),P2=new Float32Array(w2*h2*3),N2=new Float32Array(w2*h2*3),uv=new Float32Array(w2*h2*2),ed=new Float32Array(w2*h2),ix=[];let tot=dx.reduce((a,b)=>a+b,0);for(let j=0;j<h2;j++){let x=0;const f=wid(j/2);for(let i=0;i<w2;i++){const k=j*w2+i,v=j/2*dy;uv[k*2]=x*f;uv[k*2+1]=v;ed[k]=Math.min(x*f,(tot-x)*f,len-v)+.0036;if(i<w2-1)x+=dx[i>>1]/2;if(i<w2-1&&j<h2-1)ix.push(k,k+1,k+w2,k+1,k+w2+1,k+w2)}}
 g.setAttribute('position',new THREE.BufferAttribute(P2,3));g.setAttribute('normal',new THREE.BufferAttribute(N2,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('ed',new THREE.BufferAttribute(ed,1));g.setIndex(ix);const mesh=new THREE.Mesh(g,M.cape);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;S.add(mesh);G.mesh.cape=mesh;
 const PN=new Float32Array(W*3),v=V(),r=V(),m=new THREE.Matrix4();const pin=()=>{for(let i=0;i<W;i++){const p=pins[i];r.set(0,0,0);for(let k=0;k<4;k++){if(!p[7+k])continue;m.multiplyMatrices(bones[p[3+k]].matrixWorld,skel.boneInverses[p[3+k]]);r.addScaledVector(v.set(p[0],p[1],p[2]).applyMatrix4(m),p[7+k])}PN[i*3]=r.x;PN[i*3+1]=r.y;PN[i*3+2]=r.z-.011*(1-cos(i/(W-1)*7*2*PI))}};
 // his body as rounded sticks the cloth cannot pass
 const CAP=[['upperarm01.L','upperarm01.R',.066,-.02],['spine01','spine01',.118,.0,.085],['spine01','spine01',.118,.0,-.085],['spine02','spine03',.125,.0,.065],['spine02','spine03',.125,.0,-.065],['spine04','root',.125,.0,.07],['spine04','root',.125,.0,-.07],['upperarm01.L','lowerarm01.L',.07],['upperarm01.R','lowerarm01.R',.07],['lowerarm01.L','wrist.L',.056],['lowerarm01.R','wrist.R',.056],['upperleg01.L','lowerleg01.L',.095],['upperleg01.R','lowerleg01.R',.095],['lowerleg01.L','foot.L',.072],['lowerleg01.R','foot.R',.072]],cp=CAP.map(()=>[V(),V(),0]),qq=Q();
 const caps=()=>CAP.forEach((c,i)=>{const o=cp[i];o[0].setFromMatrixPosition(G.bone[c[0]].matrixWorld);o[1].setFromMatrixPosition(G.bone[c[1]].matrixWorld);o[2]=c[2];if(c[4]!==undefined||c[3]){G.bone[c[0]].getWorldQuaternion(qq);v.set(c[4]||0,0,c[3]||0).applyQuaternion(qq);o[0].add(v);o[1].add(v)}});
 let time=0,acc=0,wind=[0,0,0];const push=[0,0,0];
 const sub=h=>{time+=h;pin();caps();const sY=sin(root.rotation.y),cY=cos(root.rotation.y),gust=.5+.5*sin(time*.9)*sin(time*.37+1),bz=-(.55+1.0*gust)-(cur?.spd||0)*3.6;for(let i=W;i<N;i++){const k=i*3,x=X[k],y=X[k+1],z=X[k+2],dr=.988,n=sin(x*5+time*2.3+y*3)+sin(x*9-time*3.1+y*5)*.6;const vx=(x-O[k])*dr,vy=(y-O[k+1])*dr,vz=(z-O[k+2])*dr;O[k]=x;O[k+1]=y;O[k+2]=z;const f=(i/W|0)/Hh;const wx=push[0]+n*.35*(1+(cur?.spd||0)),wz=bz*(1+.35*n);X[k]=x+vx+(wx*cY+wz*sY)*f*h*h;X[k+1]=y+vy-9.8*h*h+(cur?.spd||0)*.35*n*f*h*h;X[k+2]=z+vz+(wz*cY-wx*sY)*f*h*h}
  push[0]*=.9;push[2]*=.9;
  for(let it=0;it<9;it++){for(let i=0;i<W;i++)for(let a=0;a<3;a++)X[i*3+a]=PN[i*3+a];for(let c=0;c<cl.length;c++){const a=ca[c*2]*3,b=ca[c*2+1]*3,x=X[b]-X[a],y=X[b+1]-X[a+1],z=X[b+2]-X[a+2],l=Math.sqrt(x*x+y*y+z*z)||1e-6;let f=(l-cl[c])/l*ck[c];if(ck[c]<.2&&l>cl[c])continue;const wa=a<W*3?0:1,wb=b<W*3?0:1,s=wa+wb;if(!s)continue;f/=s;if(wa){X[a]+=x*f;X[a+1]+=y*f;X[a+2]+=z*f}if(wb){X[b]-=x*f;X[b+1]-=y*f;X[b+2]-=z*f}}
   if(it%3===2)for(const[A,B,R0]of cp){const bx=B.x-A.x,by=B.y-A.y,bz2=B.z-A.z,bb=bx*bx+by*by+bz2*bz2||1e-9,rr=R0+.012;for(let i=W;i<N;i++){const k=i*3,px=X[k]-A.x,py=X[k+1]-A.y,pz=X[k+2]-A.z,t=clamp((px*bx+py*by+pz*bz2)/bb),qx=px-bx*t,qy=py-by*t,qz=pz-bz2*t,d2=qx*qx+qy*qy+qz*qz;if(d2<rr*rr){const d=Math.sqrt(d2)||1e-6;let nx=qx/d,ny=qy/d,nz=qz/d;const fw=nx*sY+nz*cY;if(fw>0){nx-=sY*fw*1.2;nz-=cY*fw*1.2;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l}X[k]=A.x+bx*t+nx*rr;X[k+1]=A.y+by*t+ny*rr;X[k+2]=A.z+bz2*t+nz*rr;O[k]+=(X[k]-O[k])*.25;O[k+1]+=(X[k+1]-O[k+1])*.25;O[k+2]+=(X[k+2]-O[k+2])*.25}}}}
  for(let i=W;i<N;i++)if(X[i*3+1]<.012){X[i*3+1]=.012;O[i*3]+=(X[i*3]-O[i*3])*.5;O[i*3+2]+=(X[i*3+2]-O[i*3+2])*.5}};
 const get=(i,j,a)=>X[(clamp(j,0,Hh-1)*W+clamp(i,0,W-1))*3+a],mid=(a,b,c,d)=>(-a+9*b+9*c-d)/16;
 const draw=()=>{for(let a=0;a<3;a++){for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){const k=(j*2*w2+i*2)*3+a;P2[k]=X[(j*W+i)*3+a];if(i<W-1)P2[k+3]=i&&i<W-2?mid(get(i-1,j,a),get(i,j,a),get(i+1,j,a),get(i+2,j,a)):(get(i,j,a)+get(i+1,j,a))/2}for(let j=0;j<Hh-1;j++)for(let i=0;i<w2;i++){const k=((j*2+1)*w2+i)*3+a,s=w2*2*3,q=(j*2*w2+i)*3+a;P2[k]=j&&j<Hh-2?mid(P2[q-s],P2[q],P2[q+s],P2[q+2*s]):(P2[q]+P2[q+s])/2}}
  for(let j=0;j<h2;j++)for(let i=0;i<w2;i++){const l=(j*w2+Math.max(0,i-1))*3,r=(j*w2+Math.min(w2-1,i+1))*3,u=(Math.max(0,j-1)*w2+i)*3,d=(Math.min(h2-1,j+1)*w2+i)*3,ax=P2[r]-P2[l],ay=P2[r+1]-P2[l+1],az=P2[r+2]-P2[l+2],bx=P2[d]-P2[u],by=P2[d+1]-P2[u+1],bz=P2[d+2]-P2[u+2];const x=bz*ay-by*az,y=bx*az-bz*ax,z=by*ax-bx*ay;const n=Math.hypot(x,y,z)||1,k=(j*w2+i)*3;N2[k]=x/n;N2[k+1]=y/n;N2[k+2]=z/n}g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true};
 return{mesh,push,step(dt){acc=Math.min(acc+dt,.05);while(acc>=1/90){sub(1/90);acc-=1/90}draw()},reset(){pin();for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){const k=(j*W+i)*3,t=j/(Hh-1),f=mix(1,1.5,t);const a=root.rotation.y,c=cos(a),s=sin(a),x=PN[i*3]*c-PN[i*3+2]*s,z=PN[i*3]*s+PN[i*3+2]*c,x2=x*f,z2=Math.min(z,-.05)-.10-t*.12-.03*sin(i*.9)*t;X[k]=O[k]=x2*c+z2*s;X[k+1]=O[k+1]=PN[i*3+1]-t*len*.93;X[k+2]=O[k+2]=z2*c-x2*s}for(let i=0;i<260;i++)sub(1/90);draw()}}}
// ---- camera and buttons
const view={yaw:0,pitch:.03,dist:4.7,y:.9},want={dist:4.7,y:.9,pitch:.03},$=q=>document.querySelector(q);let spin=0,close=false;
const far=()=>innerWidth<innerHeight?5.2:4.7;
function size(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?32:28;cam.updateProjectionMatrix();if(!close)want.dist=far()}addEventListener('resize',size);size();view.dist=want.dist;
function draw(){const c=cos(view.pitch);cam.position.set(sin(view.yaw)*c*view.dist,Math.max(.12,view.y+sin(view.pitch)*view.dist),cos(view.yaw)*c*view.dist);cam.lookAt(0,view.y,0);R.render(S,cam)}
const go=m=>{if(st.mode===m)return;st.from=cur;st.k=0;st.mode=m;st.mt=0;for(const b of document.querySelectorAll('[data-m]'))b.setAttribute('aria-pressed',b.dataset.m===m)};
const zoom=c=>{close=c;want.dist=c?1.05:far();want.y=c?1.60:.9;want.pitch=c?0:.03;$('#face').setAttribute('aria-pressed',c)};
function tick(dt){root.rotation.y+=spin*dt;body(dt);cape.step(dt)}
const pts=new Map();let pinch=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;spin=0});
cv.addEventListener('pointermove',e=>{const h=innerHeight,p=pts.get(e.pointerId);
 // his eyes follow the mouse or finger
 {const a=root.rotation.y,f=Math.atan2(sin(a),cos(a)),hy=(.5-(1.62-view.y)/(2*Math.tan(cam.fov*PI/360)*view.dist))*h,x=(e.clientX-innerWidth/2)/h*2,y=(e.clientY-hy)/h*2;const on=Math.abs(f)<1.35;st.look=on?[clamp(Math.atan(x*1.1)-f,-1,1),clamp(Math.atan(y*.8),-.4,.45)]:[0,0]}
 if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];if(pts.size===2){const o=[...pts.entries()].find(q=>q[0]!==e.pointerId)[1],d=Math.hypot(e.clientX-o[0],e.clientY-o[1]);if(pinch)want.dist=clamp(want.dist*pinch/d,.75,7);pinch=d;want.y=mix(1.60,.9,clamp((want.dist-1)/2.6));close=want.dist<1.8}
 else{const t=performance.now(),r=dx*.0085;root.rotation.y+=r;spin=mix(spin,clamp(r/Math.max(.008,(t-(p[2]||t-16))/1000),-9,9),.5);want.pitch=clamp(want.pitch+dy*.0025,-.12,.7);p[2]=t}p[0]=e.clientX;p[1]=e.clientY});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{const p=pts.get(e.pointerId);if(p&&performance.now()-(p[2]||0)>90)spin=0;pts.delete(e.pointerId);pinch=0});
cv.addEventListener('wheel',e=>{e.preventDefault();want.dist=clamp(want.dist*Math.exp(e.deltaY*.0012),.75,7);want.y=mix(1.60,.9,clamp((want.dist-1)/2.6));close=want.dist<1.8;$('#face').setAttribute('aria-pressed',close)},{passive:false});
for(const b of document.querySelectorAll('[data-m]'))b.onclick=()=>go(b.dataset.m);$('#face').onclick=()=>zoom(!close);
addEventListener('keydown',e=>{const m={Digit1:'stand',Digit2:'walk',Digit3:'run',Digit4:'punch'}[e.code];if(m)go(m);if(e.code==='ArrowLeft'||e.code==='ArrowRight'){spin=clamp(spin+(e.code==='ArrowLeft'?-1.6:1.6),-6,6);e.preventDefault()}});
let last=0,slow=0,pr=R.getPixelRatio();
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000||.016);if(last&&now-last>26&&!document.hidden)slow++;else slow=Math.max(0,slow-.5);last=now;if(slow>45&&pr>.8){slow=0;pr=Math.max(.8,pr*.8);R.setPixelRatio(pr);size()}
 if(!pts.size)spin*=Math.exp(-dt*1.6);const k=1-Math.exp(-dt*5);for(const n in want)view[n]+=(want[n]-view[n])*k;tick(dt);draw()}
self.guy={G,view,want,draw,ready,root,M,st,go,tick,zoom,V,key,rim,R,S,body,get cape(){return cape},get spin(){return spin},set spin(v){spin=v}};
ready.then(()=>{$('#wait').remove();if(!self.STILL)requestAnimationFrame(loop)}).catch(e=>{$('#wait').textContent='He could not load. Check your internet and refresh.';console.error(e)});

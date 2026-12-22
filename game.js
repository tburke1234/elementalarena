{
const $=i=>document.getElementById(i),cv=$('c'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,rnd=(a=1)=>(Math.random()*2-1)*a,hyp=Math.hypot;
let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}catch(e){$('msg').textContent=self.THREE?'This browser has 3D graphics (WebGL) turned off.':'The 3D library did not load. Reload to try again.'}
if(R){
// ---- tuning: everything you would tweak for balance is here
const RUN=430,JUMP=600,GRAV=1080,ARENA=545;
const DMG={p1:3,p2:3,p3:4,p4:6,a1:3,a2:3,a3:4,a4:9,boulder:10,boulderAir:11,spikes:12,slam:15,mountain:24,fall:15,fireball:7,fireballAir:4,breath:2,aura:4,sun:38,beam:1.6,bubble:3,pop:11,whip:6,tsunami:26,slash:6,slashAir:5,gust:4,step:10,suck:2.2,fling:11};
const DASH={cd:1.1,speed:1250,time:.2},CHIP={p1:0,p2:0,p3:0,p4:.1,a1:0,a2:0,a3:0,a4:.15,boulder:.25,boulderAir:.25,spikes:.25,fireball:.2,breath:.1,beam:.15,bubble:.25,whip:.2,slash:.2,slashAir:.2,gust:.25,step:.25},GUARD_COST={fireball:16,breath:6,beam:6,bubble:28,whip:24,slash:13,slashAir:13,gust:45,step:32,p1:9,p2:9,p3:11,p4:22,a1:9,a2:9,a3:11,a4:26,boulder:34,boulderAir:34,spikes:36}; // blocking stops everything except grabs and every number 4 power
// r = the distance the bot likes to use it from; air = the version used while jumping
const ELEMENTS={
  earth:{name:'Earth',sub:'Heavy and slow',powers:[{id:'boulder',air:'boulderAir',name:'Boulder',cd:4,r:[150,900]},{id:'spikes',name:'Spikes',cd:6.5,r:[150,520]},{id:'grab',name:'Grab',cd:8,r:[150,330]},{id:'mountain',name:'Mountain',cd:20,r:[150,430]}]},
  fire:{name:'Fire',sub:'Fast, burns',powers:[{id:'fireball',air:'fireballAir',name:'Fireball',cd:2.4,r:[130,900]},{id:'breath',name:'Flames',cd:7,r:[60,200]},{id:'aura',name:'Power',cd:20,r:[0,900]},{id:'sun',air:'sun',name:'Sun',cd:60,r:[200,900]}]},
  water:{name:'Water',sub:'Stun and trap',powers:[{id:'beam',air:'beam',name:'Beam',cd:5,r:[110,650]},{id:'bubble',name:'Bubble',cd:9,r:[130,650]},{id:'whip',name:'Whip',cd:7,r:[150,420]},{id:'tsunami',name:'Tsunami',cd:45,r:[0,900]}]},
  air:{name:'Air',sub:'Quick, big pushes',powers:[{id:'slash',air:'slashAir',name:'Blade',cd:1.8,r:[120,900]},{id:'gust',name:'Gust',cd:6,r:[50,260]},{id:'step',name:'Step',cd:7,r:[150,500]},{id:'tornado',name:'Tornado',cd:45,r:[130,520]}]}};
const FLASH=.36; // seconds a fighter blinks red after a hit
const BEAM={min:.45,max:2.7,tick:.17,stun:.95,reach:720},BUBBLE={time:2.6,rise:135,R:76};
const TORNADO={R:115,pull:400,speed:105,len:5.5,hold:1.6,scale:14.5},TSUNAMI={ahead:270,speed:450,top:235,H:390,W:1500,Z:215};
const BURN=1.8; // burn damage per second
const AURA={time:10,run:1.38,dmg:1.25,burn:2.5};
const SUN={rise:150,R:295,from:.5,grow:3.3,speed:235,blast:335,fire:250,burns:8,fizzle:12}; // R 295 = five times as tall as a fighter
const LEVELS=[{dmg:.55,think:[.55,1],dodge:.25,combo:.45,power:.35},{dmg:.8,think:[.3,.65],dodge:.55,combo:.75,power:.6},{dmg:1,think:[.12,.35],dodge:.85,combo:.95,power:.85}];
// ---- scene
R.setPixelRatio(Math.min(devicePixelRatio,1.75));R.outputEncoding=THREE.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.localClippingEnabled=true;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(48,1,4,4500);
const hemi=new THREE.HemisphereLight(0xffffff,0xb89a90,.62);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff3dc,.78);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=1.6;sun.shadow.bias=-.0006;Object.assign(sun.shadow.camera,{left:-430,right:430,top:430,bottom:-430,near:20,far:1700});scene.add(sun,sun.target);
const rim=new THREE.DirectionalLight(0xdfeaff,.3);rim.position.set(90,70,-80);scene.add(rim);
// the island; anything between the camera and the player is cut away with a dotted edge
const see={camP:{value:new THREE.Vector3()},heroP:{value:new THREE.Vector3(0,1e6,0)},cut:{value:330}},mapMat=new THREE.MeshLambertMaterial({vertexColors:true,map:bevel});
mapMat.onBeforeCompile=s=>{Object.assign(s.uniforms,see);s.vertexShader='varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');
  s.fragmentShader='varying vec3 vAt;uniform vec3 camP,heroP;uniform float cut;\n'+s.fragmentShader.replace('void main() {',`void main() {
  {vec3 l=heroP-camP,q=vAt-camP;float near=length(q);if(heroP.y<9e5&&vAt.y>11.&&(near<cut||(near<cut+50.&&mod(floor(gl_FragCoord.x/3.)+floor(gl_FragCoord.y/3.),2.)<.5)))discard;
   float t=dot(q,l)/dot(l,l);if(t<.93&&vAt.y>heroP.y-60.){float d=length(q-l*max(t,0.)),R=6.+66.*clamp(t,0.,1.);
   if(d<R||(d<R*1.22&&mod(floor(gl_FragCoord.x/3.)+floor(gl_FragCoord.y/3.),2.)<.5))discard;}}`)};
const MAPS={shrine:{name:'Shrine',sky:'linear-gradient(#4aa3da,#a9dcee 55%,#fbe3da)',hemi:[0xffffff,0xb89a90,.62],sun:[0xfff3dc,.78],cloud:[0xffffff,0x8899aa],bit:0xf7a9c0,rise:-24},
  volcano:{name:'Volcano',sky:'linear-gradient(#2a1626,#7a2b2b 50%,#f08a3c)',hemi:[0xffd9c4,0x9a3a20,.7],sun:[0xffc48a,.72],cloud:[0x5a4048,0x3a1c1c],bit:0xff8a2a,rise:46},
  frozen:{name:'Frozen',sky:'linear-gradient(#25406e,#6f9fd0 50%,#e6dcf2)',hemi:[0xeaf4ff,0x8fa6c8,.6],sun:[0xfff0e0,.66],cloud:[0xf2f7ff,0x7f93b8],bit:0xffffff,rise:-52}};
const built={},getMap=k=>{if(!built[k]){const m=buildMap(k);built[k]={m,geo:meshVoxels(m,[-MO,MW-MO,-MY,MH-MY,-MO,MW-MO],MS,m.names.map(n=>n?lin(MAPCOL[n]):null))}}return built[k]};
let M=getMap('shrine').m,mapKey='shrine';const land=new THREE.Mesh(getMap('shrine').geo,mapMat);
function setMap(k){const b=getMap(k),t=MAPS[k];M=b.m;mapKey=k;land.geometry=b.geo;document.body.style.background=t.sky;hemi.color.set(t.hemi[0]);hemi.groundColor.set(t.hemi[1]);hemi.intensity=t.hemi[2];sun.color.set(t.sun[0]);sun.intensity=t.sun[1];clouds.material.color.set(t.cloud[0]);clouds.material.emissive.set(t.cloud[1]);petals.material.color.set(t.bit);petals.material.emissive.set(k==='volcano'?0xff5a10:0)}
land.castShadow=land.receiveShadow=true;scene.add(land);
const R0=(i,k)=>{const q=Math.sin(i*91.7+k*47.3)*43758.5;return q-Math.floor(q)},puffs=[];for(let i=0;i<18;i++){const a=i/18*6.283+R0(i,1)*.3,d=1050+R0(i,2)*900,y=-420+R0(i,3)*700;for(let k=0;k<9;k++)puffs.push([Math.cos(a)*d+(R0(i,k+4)-.5)*290,y+(R0(i,k+20)-.5)*55,Math.sin(a)*d+(R0(i,k+40)-.5)*290,65+R0(i,k+60)*95])}
const clouds=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xffffff,emissive:0x8899aa}),puffs.length),tm=new THREE.Matrix4();puffs.forEach(([x,y,z,s],i)=>clouds.setMatrixAt(i,tm.makeScale(s*1.5,s*.5,s*1.5).setPosition(x,y,z)));clouds.frustumCulled=false;scene.add(clouds);
const petals=new THREE.InstancedMesh(new THREE.BoxGeometry(5,1.5,5),new THREE.MeshLambertMaterial({color:0xf7a9c0}),80),PT=Array.from({length:80},(_,i)=>[R0(i,1)*1100-550,R0(i,2)*330,R0(i,3)*1100-550,R0(i,4)*6]);petals.frustumCulled=false;scene.add(petals);
const solidW=(x,y,z)=>M.solidAt(Math.floor(x/MS),Math.floor(y/MS),Math.floor(z/MS));
const floorAt=(x,z,y)=>{const i=Math.floor(x/MS),k=Math.floor(z/MS);for(let j=Math.floor((y+22)/MS)-1;j>=-MY;j--)if(M.solidAt(i,j,k))return(j+1)*MS;return-1e9};
const RING=Array.from({length:8},(_,i)=>[Math.cos(i*.7854)*16,Math.sin(i*.7854)*16]),blocked=(x,z,y)=>{for(const[a,b]of RING)for(let h=24;h<108;h+=MS)if(solidW(x+a,y+h,z+b))return true;return false};
// ---- rock pieces, all voxel-built once
const rockMat=new THREE.MeshLambertMaterial({vertexColors:true,map:bevel,clippingPlanes:[new THREE.Plane(new THREE.Vector3(0,1,0),1)],clipShadows:true}),RC=[null,'#8c7a68','#6f5f52','#a8937b','#7fae4a','#f4f1ea','#b5713a','#57493f'].map(c=>c&&lin(c));
function rockGeo(r,h,S,f){const w=r*2+1,part=new Uint8Array(w*h*w),shade=new Float32Array(w*h*w),at=(x,y,z)=>x<-r||z<-r||y<0||x>r||z>r||y>=h?-1:(x+r)+w*(y+h*(z+r)),hs=(x,y,z)=>{const s=Math.sin(x*91.7+y*233.3+z*51.9)*43758.5;return s-Math.floor(s)};
  for(let z=-r;z<=r;z++)for(let y=0;y<h;y++)for(let x=-r;x<=r;x++){const p=f(x,y,z,hs);if(p){const i=at(x,y,z);part[i]=p;shade[i]=.86+.26*hs(x,y,z)}}return meshVoxels({part,shade,at},[-r,r+1,0,h,-r,r+1],S,RC)}
const boulderGeo=rockGeo(6,13,6,(x,y,z,h)=>{const d=hyp(x,y-6,z)+h(x>>1,y>>1,z>>1)*1.3;return d<6.3?(h(x,y,z)<.12?6:h(x>>1,y>>1,z>>1)<.35?2:h(z,x,y)<.2?3:1):0});boulderGeo.translate(-3,-39,-3);
const spikeGeo=rockGeo(5,26,6,(x,y,z,h)=>{const q=1-y/26,lean=y*.05;const a=hyp(x-lean,z)<4.6*q+.35+h(x,y>>2,z)*.7,b=y<15&&hyp(x+3-y*.02,z-2)<2.2*(1-y/15)+.3,c=y<12&&hyp(x-2,z+3+y*.05)<2*(1-y/12)+.3;return a||b||c?(y>21?3:(y+x)%5===0?2:h(x,y,z)<.1?6:1):0});spikeGeo.translate(-3,-156,-3);
const mountGeo=rockGeo(13,34,9,(x,y,z,h)=>{const q=1-y/34,a=Math.atan2(z,x),rad=12.6*Math.pow(q,1.12)*(1+.16*Math.sin(a*5+y*.25)+.1*Math.sin(a*9))+h(x>>1,y>>1,z>>1)*.9;if(hyp(x,z)>rad)return 0;return y>25-h(x,3,z)*3?5:y<9&&h(x>>1,y,z>>1)<.3?4:(y+(h(x>>2,1,z>>2)*4|0))%5===0?2:h(x,y,z)<.08?6:h(x>>1,y>>1,z>>1)<.3?7:1});mountGeo.translate(-4.5,-306,-4.5);
const rock=(g)=>{const m=new THREE.Mesh(g,rockMat);m.castShadow=m.receiveShadow=true;m.visible=false;scene.add(m);return m};
// fire: unlit glowing cubes that cool from white to red to smoke
const HEAT=['#fff6cf','#ffe066','#ffb02e','#ff7a1a','#e8401c','#8f2417','#3d2a2a'].map(lin),FN=900,fmesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),FN),flames=[];fmesh.frustumCulled=false;fmesh.setColorAt(0,HEAT[0]);fmesh.count=0;scene.add(fmesh);
const AQUA=['#ffffff','#dcf7ff','#a6e6f8','#63cbee','#36a5dc','#2680c0','#1f659e'].map(lin),WIND=['#ffffff','#e4fbf1','#bff0dc','#97e2c6','#78d1b2','#5dbb9b','#4aa487'].map(lin),FROST=['#ffffff','#effbff','#d3f3fc','#b5e6f6','#96d6ee','#7cc3e2','#69b2d6'].map(lin);
const flame=(x,y,z,vx,vy,vz,size,life,rise=120,pal=HEAT)=>{if(flames.length<FN)flames.push({p:[x,y,z],v:[vx,vy,vz],size,life,age:0,rise,pal,r:Math.random()*6})};
const blaze=(x,y,z,n,pow,size=10,pal=HEAT,rise=120)=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,u=Math.random()*1.5-.35,q=pow*(.35+Math.random()*.65),c=Math.cos(u);flame(x,y,z,Math.cos(a)*c*q,Math.sin(u)*q,Math.sin(a)*c*q,size*(.6+Math.random()*.8),.35+Math.random()*.4,rise,pal)}};
const glow=new THREE.PointLight(0xff8a30,0,520,1.6);scene.add(glow);let glowI=0;const lightAt=(x,y,z,i)=>{if(i>=glowI){glowI=i;glow.position.set(x,y,z)}};
const HC=[null,...HEAT],hotMat=new THREE.MeshBasicMaterial({vertexColors:true,map:bevel}),RCsave=RC.slice();
const ballGeo=(()=>{RC.splice(0,RC.length,...HC);const g=rockGeo(4,9,4.6,(x,y,z,h)=>{const d=hyp(x,y-4,z)+h(x,y,z)*.9;return d<4.4?(d<2.6?1:h(x,y,z)<.3?1:h(z,y,x)<.55?2:3):0});RC.splice(0,RC.length,...RCsave);g.translate(-2.3,-20.7,-2.3);return g})();
const sunGeo=(()=>{RC.splice(0,RC.length,...HC);const n=(x,y,z)=>Math.sin(x*.52+y*.31)+Math.sin(y*.47-z*.4)+Math.sin(z*.55+x*.28),g=rockGeo(15,31,1/15,(x,y,z,h)=>{const q=n(x,y-15,z)+(h(x,y,z)-.5)*.9;return hyp(x,y-15,z)<14.4+(q>1.1?.9:0)?(q>1.1?4:q>.2?3:q>-1?2:1):0});RC.splice(0,RC.length,...RCsave);g.translate(-.5/15,-15.5/15,-.5/15);return g})();
// the power-up aura: three flickering shells of flame tongues around the body
const auraGeo=[0,1,2].map(v=>{RC.splice(0,RC.length,...HC);const g=rockGeo(8,34,5.6,(x,y,z,h)=>{const a=Math.atan2(z,x),t=15+v+9*Math.abs(Math.sin(a*2.5+v*1.9))+7*Math.abs(Math.sin(a*1.5+v*2.6)),R=y<5?4.4+y*.45:Math.max(.6,6.7-(y-5)*.02-Math.pow(Math.max(0,y-15)/19,1.4)*6),d=hyp(x,z);return y<t&&Math.abs(d-R)<.62?(y>t-4?4:y>t-9?3:h(x,y,z)<.3?3:2):0});RC.splice(0,RC.length,...RCsave);g.translate(-2.8,0,-2.8);return g});
const auraMat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.4,depthWrite:false}),lit=(g,m,sh)=>{const o=new THREE.Mesh(g,m);o.castShadow=sh;o.visible=false;scene.add(o);return o};
// water, ice and wind shapes
const tint=(cols,f)=>{RC.splice(0,RC.length,null,...cols);const g=f();RC.splice(0,RC.length,...RCsave);return g};
const DEEP=['#ffffff','#c9f1fb','#6fd0ee','#2fa4dc','#1c7fc4','#1563a4','#104c85'].map(lin);
const beamMat=new THREE.MeshLambertMaterial({vertexColors:true,map:bevel,emissive:0x0d3a55,transparent:true,opacity:.92});
// ---- the tsunami: one long curling sheet of water. The curve below is its side view (forward, up), from the sea behind, over the lip, down the hollow face to the foam at its foot
const TS_CURVE=new THREE.CatmullRomCurve3([[-1.02,-1.7],[-1,-.15],[-.93,.12],[-.8,.4],[-.62,.68],[-.36,.92],[.05,1.03],[.45,1.02],[.76,.93],[.97,.79],[1.03,.66],[.9,.71],[.72,.8],[.48,.81],[.24,.7],[.1,.5],[.1,.3],[.24,.14],[.55,.05],[1,.02],[1.45,-.03],[1.55,-1.7]].map(([z,y])=>new THREE.Vector3(0,y,z)),false,'centripetal');
// how the crest line bends and breaks along its width; the same sums run in the shader and for the loose foam
const tsShape=(x,t)=>{const e=Math.min(1,Math.max(0,(750-Math.abs(x))/330)),q=e*e*(3-2*e);return[(.3+.7*q)*(.93+.07*Math.sin(x*.0075+t*.9)+.045*Math.sin(x*.021-t*1.7)),-90*(x/750)**2+26*Math.sin(x*.008-t*.8)+9*Math.sin(x*.027+t*2)]};
const tsuGeo=(()=>{const nu=110,nv=130,P=[],Q=[],I=[],pts=TS_CURVE.getSpacedPoints(nu);for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){P.push((j/nv-.5)*TSUNAMI.W,pts[i].y,pts[i].z);Q.push(i/nu)}for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;I.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('along',new THREE.Float32BufferAttribute(Q,1));g.setIndex(I);return g})();
const TS_LIP=(()=>{let b=0,z=-9;TS_CURVE.getSpacedPoints(110).forEach((p,i)=>{if(p.y>.4&&p.z>z){z=p.z;b=i/110}});return b})(),TS_LEN=TS_CURVE.getLength()*300;
const tsuMat=()=>new THREE.ShaderMaterial({side:THREE.DoubleSide,extensions:{derivatives:true},uniforms:{t:{value:0},fade:{value:0},camP:see.camP,size:{value:new THREE.Vector2(TSUNAMI.H,TSUNAMI.Z)},sunCol:{value:new THREE.Color(1,1,1)}},
  vertexShader:`attribute float along;uniform float t;uniform vec2 size;varying vec3 vW,vV;varying vec2 vS;varying float vH;
  void main(){float x=position.x,e=clamp((750.-abs(x))/330.,0.,1.),q=e*e*(3.-2.*e);float h=(.3+.7*q)*(.93+.07*sin(x*.0075+t*.9)+.045*sin(x*.021-t*1.7));float f=-90.*(x/750.)*(x/750.)+26.*sin(x*.008-t*.8)+9.*sin(x*.027+t*2.);
   float y=position.y;vH=y;float up=smoothstep(0.,.9,y);vec3 p=vec3(x,(y>0.?y*h:y)*size.x+up*5.*sin(x*.05+t*5.+along*30.),position.z*size.y*(.75+.25*q)+f+up*(14.*sin(x*.013+t*1.3)));
   vS=vec2(x,along);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vec4 v=viewMatrix*w;vV=v.xyz;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`uniform float t,fade;uniform vec3 camP,sunCol;varying vec3 vW,vV;varying vec2 vS;varying float vH;
  float h2(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*7.13);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
  void main(){
   vec2 b=mod(floor(gl_FragCoord.xy/2.),4.);if(fade>.02){vec2 b1=mod(b,2.),b2=floor(b/2.);float o=(4.*mod(2.*b1.x+3.*b1.y,4.)+mod(2.*b2.x+3.*b2.y,4.)+.5)/16.;if(o<fade)discard;}   // the whole wave thins out evenly while it washes over you, never a cut-out
   const float C=9.;float L=${TS_LEN.toFixed(1)},lip=${TS_LIP.toFixed(4)};float s=vS.y;vec2 c=vec2(floor(vS.x/C),floor(s*L/C));  // square pixels stuck to the water
   float sq=c.y*C/L,face=step(lip,sq),run=t*9.;
   vec3 n=normalize(cross(dFdx(vV),dFdy(vV)));n=normalize((vec4(n,0.)*viewMatrix).xyz);if(dot(n,camP-vW)<0.)n=-n;
   float H=clamp(floor(vH*26.)/26.,0.,1.1);
   vec3 deep=vec3(.012,.085,.17),mid=vec3(.015,.24,.38),teal=vec3(.05,.5,.58),lit=vec3(.3,.86,.8);
   // the hollow face: dark at the foot, sunlight shining through where the water is thin near the top
   vec3 col=mix(deep,mid,smoothstep(-.1,.4,H));col=mix(col,teal,smoothstep(.3,.72,H)*mix(.55,1.,face));col=mix(col,lit,smoothstep(.62,1.,H)*mix(.22,.85,face));
   float dir=face>.5?1.:-1.;
   float str=vn(vec2(c.x*.34,c.y*.05+dir*run*.16))*.6+vn(vec2(c.x*.8+7.,c.y*.09+dir*run*.24))*.4;col*=.72+.6*floor(str*6.)/6.;   // water dragged up the face
   float veins=1.-abs(vn(vec2(c.x*.13+vn(c*.07)*3.,c.y*.1+dir*run*.12))*2.-1.),dl=(sq-lip)*L;
   float foam=0.;foam+=smoothstep(.86,.97,veins)*(.35+.5*smoothstep(.15,.8,H));
   foam+=face>.5?1.25*(1.-smoothstep(0.,70.+90.*vn(vec2(c.x*.16,run*.12)),dl)):1.3*(1.-smoothstep(0.,60.+130.*vn(vec2(c.x*.11+4.,run*.08)),-dl));   // white lip, dripping unevenly down both sides
   float foot=face*smoothstep(.3,.03,H+.16*vn(vec2(c.x*.14,run*.2)));foam+=foot*1.25;foam+=(1.-face)*smoothstep(.16,.0,H)*.55*vn(vec2(c.x*.1,c.y*.12+run*.1));
   foam+=(1.-face)*1.35*smoothstep(.66,.98,H+.42*(vn(vec2(c.x*.12,c.y*.05-run*.1))-.5));   // from behind: a white crest with foam streaming down the back
   foam+=(1.-face)*.95*smoothstep(.6,.86,vn(vec2(c.x*.3,c.y*.035-run*.09)))*smoothstep(.1,.75,H);foam+=(1.-face)*1.3*smoothstep(.2,.02,H+.2*vn(vec2(c.x*.13,run*.15)));
   float g=h2(c+floor(t*7.)*.37);float white=step(.52+.4*(g-.5),foam);float pale=step(.3+.45*(g-.5),foam);
   col=mix(col,vec3(.38,.76,.84),pale*.65);col=mix(col,mix(vec3(.74,.9,.95),vec3(1.),g),white);
   if(vH<-.02)col*=mix(1.,.45,clamp(-vH*1.2,0.,1.));
   float li=.62+.5*max(0.,dot(n,normalize(vec3(-.45,.75,.35))));col*=li*(.93+.14*h2(c));
   vec3 hv=normalize(normalize(camP-vW)+normalize(vec3(-.45,.75,.35)));col+=vec3(.9,1.,1.)*pow(max(0.,dot(n,hv)),40.)*step(.5,h2(c+3.))*.45*(1.-white);
   vec2 gr=fract(vec2(vS.x/C,s*L/C));col*=1.-.13*step(.86,max(gr.x,gr.y));
   gl_FragColor=vec4(col*sunCol,1.);
   #include <encodings_fragment>
  }`});
// chunky foam riding on the lip and boiling at the foot
const TF=640,foamMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({emissive:0x5a6c74}),TF),foamAt=Array.from({length:TF},(_,i)=>({x:(R0(i,1)-.5)*1420,k:i%4,a:R0(i,2),b:R0(i,3),s:R0(i,4)}));foamMesh.frustumCulled=false;foamMesh.visible=false;foamAt.forEach((f,i)=>foamMesh.setColorAt(i,DEEP[f.s<.72?0:f.s<.92?1:2]));scene.add(foamMesh);
const fq=new THREE.Quaternion(),fe=new THREE.Euler(),fp=new THREE.Vector3(),fs=new THREE.Vector3(),fm=new THREE.Matrix4();
function rideFoam(m,t,fade){m.updateMatrixWorld();foamMesh.visible=true;const H=TSUNAMI.H,Z=TSUNAMI.Z,cp=cam.position;foamAt.forEach((f,i)=>{const[h,z]=tsShape(f.x,t),u=(f.a+t*(f.k===2?.9:.55)*(.6+f.b*.6))%1;let y,zz,s;
    if(f.k===0){y=(1.02-.1*f.b+.05*Math.sin(t*6+i))*h*H;zz=(.35+.6*f.b)*Z+z;s=13+17*f.s}                          // sitting on the crest
    else if(f.k===1){y=(.84-.8*u*u)*h*H;zz=(1.02+.22*u)*Z+z+12*Math.sin(i);s=(8+15*f.s)*(1-u*.5)}                // falling off the lip
    else if(f.k===3){y=(1.0+.16*Math.sin(u*3.14)*f.a-.12*f.b)*h*H;zz=(.25-.75*u)*Z+z;s=(9+20*f.s)*(1-u*.7)}   // spray torn back off the crest
    else{y=(6+80*Math.sin(u*3.14)*f.b);zz=(.55+1.0*u)*Z+z;s=(16+26*f.s)*Math.sin(Math.min(1,u*1.2+.12)*3.14*.86)} // boiling at the foot
    fp.set(f.x,y,zz).applyMatrix4(m.matrixWorld);const near=fp.distanceTo(cp)<330;fq.setFromEuler(fe.set(t*2+i,i,t*1.6));fm.compose(fp,fq,fs.setScalar(near?0:Math.max(0,s*(1-fade))));foamMesh.setMatrixAt(i,fm)});foamMesh.instanceMatrix.needsUpdate=true}
const windMat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide});
const beamGeo=[0,1].map(v=>{const g=tint(DEEP,()=>rockGeo(3,7,4.4,(x,y,z,n)=>{y-=3;const a=Math.atan2(y,x)/6.283,d=hyp(x,y),k=(((a*2+(z+3)/7+v*.5)%1)+1)%1;return d<3.1-(k<.35?0:.75)?(d<1.2?1:k<.18?1:k<.35?2:n(x,y,z)<.3?3:4):0}));g.translate(-2.2,-15.4,-2.2);return g});
const bubGeo=tint(FROST,()=>rockGeo(9,19,1/9,(x,y,z,n)=>{y-=9;const d=hyp(x,y,z);return Math.abs(d-8.7)<.55?(x<-2&&y>3&&z>-2&&hyp(x+4.5,y-6)<2.4||hyp(x-5,y+5.5,z-4)<1.7?1:(x+y*2+z*3)%7===0?2:n(x>>1,y>>1,z>>1)<.3?6:4):0}));bubGeo.translate(-.5/9,-9.5/9,-.5/9);
const bubMat=new THREE.MeshLambertMaterial({vertexColors:true,map:bevel,emissive:0x1c4a60,transparent:true,opacity:.42,depthWrite:false});
const bladeGeo=tint(WIND,()=>rockGeo(8,2,6.5,(x,y,z,n)=>{const d=hyp(x,z+4),o=hyp(x,(z+7)*1.05);return z>-4&&d<8.2&&o>7.6&&!(y&&d>7.2)?(d>7?1:3):0}));bladeGeo.translate(-3.2,-6,-3.2);
const tornGeo=[0,1].map(v=>tint(WIND,()=>rockGeo(14,40,1,(x,y,z,n)=>{const a=Math.atan2(z,x)/6.283,R=(v?.62:1)*(1.6+y*.2+Math.pow(y/40,3)*4.5),d=hyp(x,z),b=(((a*(v?2:3)+y*(v?.07:.05))%1)+1)%1;return Math.abs(d-R)<.62&&b<(v?.55:.5)+.15*n(x,y,z)?(y<3?6:b<.12?1:n(x,y,z)<.3?2:4+(y%3?0:1)):0})));for(const g of tornGeo)g.translate(-.5,0,-.5);
const pool={beam:Array.from({length:64},(_,i)=>lit(beamGeo[i&1],beamMat,false)),tsu:[0,1].map(()=>{const m=lit(tsuGeo,tsuMat(),false);m.frustumCulled=false;return m}),bub:Array.from({length:5},()=>{const m=lit(bubGeo,bubMat,false);m.renderOrder=2;return m}),blade:Array.from({length:8},()=>lit(bladeGeo,windMat,false)),torn:[0,1].map(()=>{const o=new THREE.Group();o.visible=false;for(const g of tornGeo)o.add(new THREE.Mesh(g,windMat));scene.add(o);return o}),ball:Array.from({length:10},()=>lit(ballGeo,hotMat,false)),sun:[0,1].map(()=>{const m=lit(sunGeo,hotMat,false);return m}),shell:[0,1].map(()=>lit(new THREE.IcosahedronGeometry(1,5),new THREE.MeshBasicMaterial({color:0xff9a2a,transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide}),false)),scorch:[0,1,2].map(()=>{const m=lit(new THREE.CircleGeometry(1,28),new THREE.MeshBasicMaterial({color:0x1d1210,transparent:true,opacity:.6,depthWrite:false}),false);m.rotation.x=-Math.PI/2;return m}),boulder:[0,1].map(()=>rock(boulderGeo)),spike:Array.from({length:18},()=>rock(spikeGeo)),mount:[0,1].map(()=>rock(mountGeo))},take=k=>pool[k].find(m=>!m.visible);
// warning circles
const zones=[0,1].map(()=>{const g=new THREE.Group(),mk=(geo,c,o)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false}));m.rotation.x=-Math.PI/2;g.add(m);return m};
  const base=mk(new THREE.CircleGeometry(1,40),0xe02020,.28),fill=mk(new THREE.CircleGeometry(1,40),0xff3a20,.5),ring=mk(new THREE.RingGeometry(.93,1,40),0xffffff,.95);fill.position.y=.4;ring.position.y=.8;g.visible=false;scene.add(g);return{g,fill,ring,base}});
// loose rubble and dust
const FX=420,cubes=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial(),FX),bits=[],EARTH=[RC[1],RC[2],RC[3],RC[6],RC[7]],DUST=lin('#e9d3ae');cubes.frustumCulled=false;cubes.setColorAt(0,DUST);cubes.count=0;scene.add(cubes);
const bit=(x,y,z,vx,vy,vz,size,life,col,g=700)=>{if(bits.length<FX)bits.push({p:[x,y,z],v:[vx,vy,vz],size,life,age:0,col,g,r:Math.random()*6})};
const rubble=(x,y,z,n,pow,size=6)=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,q=pow*(.3+Math.random()*.7);bit(x+Math.cos(a)*10,y+4,z+Math.sin(a)*10,Math.cos(a)*q,pow*(.5+Math.random()),Math.sin(a)*q,size*(.5+Math.random()),.7+Math.random()*.5,EARTH[i%5])}};
const dust=(x,y,z,n,pow)=>{for(let i=0;i<n;i++){const a=i/n*6.283+rnd(.2);bit(x+Math.cos(a)*12,y+3,z+Math.sin(a)*12,Math.cos(a)*pow,20+rnd(15),Math.sin(a)*pow,5+rnd(2),.45,DUST,60)}};
// everything thrown in a straight line shares one mover; this is how each kind looks and hits
const SHOT={fireball:{pool:'ball',pal:HEAT,dmg:'fireball',id:'fireball',sp:900,size:1.1,k:190,burn:2.2,puff:11},fireballAir:{pool:'ball',pal:HEAT,dmg:'fireballAir',id:'fireball',sp:860,size:.8,k:90,burn:1.2,puff:8},
  bubble:{pool:'bub',pal:FROST,dmg:'bubble',id:'bubble',sp:430,size:30,k:0,puff:5,wide:10,trap:1},
  slash:{pool:'blade',pal:WIND,dmg:'slash',id:'slash',sp:1080,size:1,k:170,puff:3,aim:1,wide:14},slashAir:{pool:'blade',pal:WIND,dmg:'slashAir',id:'slashAir',sp:980,size:.95,k:110,puff:3,aim:1,wide:14}};
// ---- fighters
const mkEnt=i=>{const f=new Fighter(scene);const aura=lit(auraGeo[0],auraMat,false);aura.renderOrder=3;return{i,f,aura,el:'earth',pos:new THREE.Vector3(),v:new THREE.Vector3(),hp:100,cds:[0,0,0,0],want:{mx:0,mz:0},buf:{}}};
const P=mkEnt(0),B=mkEnt(1),ents=[P,B],foe=e=>e===P?B:P;let outfit=0,mask=0,level=1,mode='menu',phase='',clock=0,wins=[0,0],slow=0,shake=0,camA=0,lock=false,pitch=.22,zoom=1,lookHold=0,hits=0,hitsT=0,things=[],round=1,train=false,waits=false,dummyBlocks=false,dealt=0;
const blink=(e,k)=>{for(const m of[e.f.mat,e.f.capeMat]){m.color.setRGB(1,1-.8*k,1-.8*k);m.emissive.setRGB(.62*k,.02*k,.02*k)}};
const reset=(e,x,z,yaw)=>{e.pos.set(x,0,z);e.v.set(0,0,0);Object.assign(e,{air:false,stun:0,inv:0,down:0,combo:0,comboT:0,airN:0,chase:0,float:0,launched:false,follow:0,victim:null,heldBy:null,rock:null,slammed:false,land:0,buf:{},cds:[0,0,0,0],guard:100,guardT:0,block:false,dashT:0,dashCd:0,airDash:false,burn:0,power:0,jumps:0,quiet:9,bubble:0,flash:0,hold:0});blink(e,0);if(e.bub){e.bub.visible=false;e.bub=null}e.f.act=null;e.f.yaw=e.f.lastYaw=yaw;e.f.set('stance');e.want.mx=e.want.mz=0};
const angTo=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z),wrap=d=>((d+Math.PI)%6.28319+6.28319)%6.28319-Math.PI,flat=(a,b)=>hyp(a.x-b.x,a.z-b.z);
const say=(t,c)=>{$('banner').textContent=t;$('banner').style.color=c||'#fff'};
// ---- getting hit
function hurt(o,dmg,h={}){const e=foe(o);if(o.inv>0||mode!=='fight'||phase!=='fight'&&!h.force)return false;
  if(h.id in CHIP&&o.blocking&&Math.abs(wrap((h.a??angTo(e.pos,o.pos))+Math.PI-o.f.yaw))<1.35){o.guard-=GUARD_COST[h.id];o.guardT=1.1;const a=h.a??angTo(e.pos,o.pos);o.v.x=Math.sin(a)*(h.id[0]==='p'?90:240);o.v.z=Math.cos(a)*(h.id[0]==='p'?90:240);
    if(o.guard<=0){o.guard=40;o.guardT=2.5;o.blocking=false;o.stun=1;o.f.play('hurtL');shake=Math.max(shake,3);o.f.loose.kick('tx',-5);bars();return false}   // guard broken
    o.f.play('blockhit');o.f.loose.kick('tx',-2);const chip=dmg*CHIP[h.id]*(e===B?LEVELS[level].dmg:1);o.hp=Math.max(1,o.hp-chip);bars();return'blocked'}
  if(o.bubble>0){dmg+=DMG.pop;popBubble(o)}
  if(e===B)dmg*=LEVELS[level].dmg;if(e.power>0&&!h.force){dmg*=AURA.dmg;o.burn=Math.max(o.burn,AURA.burn)}o.quiet=0;if(dmg>0&&!(h.id==='beam'&&o.flash>0))o.flash=FLASH;o.hp=Math.max(train?1:0,o.hp-dmg);dropRock(o);if(o.f.act&&o.f.act.name!=='hurtL'&&o.f.act.name!=='hurtR')o.f.act=null;o.follow=0;o.chase=0;
  if(e===P){if(hitsT<=0)hits=dealt=0;hits++;dealt+=dmg;hitsT=train?2.4:1.4}
  const a=h.a??angTo(e.pos,o.pos),k=h.k||0;o.v.x=Math.sin(a)*k;o.v.z=Math.cos(a)*k;o.down=0;
  if(h.up){o.air=true;o.launched=true;o.v.y=h.up;o.f.spin=!!h.spin;o.f.act=null;o.f.state='';o.f.set('launched',.06)}
  else if(o.air||o.launched){o.air=true;o.launched=true;o.f.spin=false;o.f.act=null;o.f.state='';o.f.set('launched',.05)}
  else{o.stun=h.stun||.42;o.f.play(h.left?'hurtL':'hurtR')}
  const L=o.f.loose;L.kick('hz',(h.left?-1:1)*6);L.kick('hx',-5);L.kick('ty',(h.left?1:-1)*5);
  if(o.hp<=0){if(!o.air){o.air=true;o.launched=true;o.v.y=260;o.v.x*=1.6;o.v.z*=1.6;o.f.act=null;o.f.state='';o.f.set('launched',.06)}endRound(e)}
  bars();return true}
function popBubble(o){o.bubble=0;o.air=true;if(o.bub){o.bub.visible=false;o.bub=null}const y=o.pos.y+55;blaze(o.pos.x,y,o.pos.z,64,430,11,AQUA,-520);blaze(o.pos.x,y,o.pos.z,22,260,8,FROST,-100);shake=Math.max(shake,5);slow=.05}
function trap(o){const m=take('bub');o.bubble=o.stun=BUBBLE.time;o.bubY=o.pos.y;o.bubT=0;o.burn=0;o.air=true;o.launched=false;o.f.act=null;o.f.state='';o.f.set('held',.15);o.v.multiplyScalar(.15);if(m){m.visible=true;o.bub=m}blaze(o.pos.x,o.pos.y+50,o.pos.z,26,190,8,AQUA,-200)}
// where a held beam points: with shift lock, at whatever is under the dot; otherwise level, tipping toward a target in front
function beamAim(e,O){const o=foe(e),mid=new THREE.Vector3(o.pos.x,o.pos.y+58,o.pos.z);if(e===P&&lock){const c=cam.position,w=cam.getWorldDirection(new THREE.Vector3()),v=mid.clone().sub(c),k=v.dot(w);if(k>0&&v.addScaledVector(w,-k).length()<46)return mid.sub(O).normalize();let t=w.y<-.02?(c.y-(P.pos.y+4))/-w.y:1500;return c.clone().addScaledVector(w,clamp(t,flat(c,P.pos)+160,1500)).sub(O).normalize()}
  const y=e.f.yaw,D=flat(O,mid),near=Math.abs(wrap(angTo(e.pos,o.pos)-y))<.3;return new THREE.Vector3(Math.sin(y),near?clamp((mid.y-O.y)/Math.max(D,40),-.9,1.2):0,Math.cos(y)).normalize()}
const inFront=(e,range,half,dy=110)=>{const o=foe(e),d=flat(e.pos,o.pos);return!o.heldBy&&d<range&&Math.abs(o.pos.y-e.pos.y)<dy&&(d<30||Math.abs(wrap(angTo(e.pos,o.pos)-e.f.yaw))<half)};
function dropRock(e){if(e.rock&&e.rock.phase==='held'){smash(e.rock);e.rock=null}if(e.victim){e.victim.heldBy=null;e.victim=null}}
// ---- starting moves
const facing=()=>wrap(camA+Math.PI),aimAt=e=>{const a=angTo(e.pos,foe(e).pos);if(e!==P||!lock)return a;const d=wrap(a-facing());return Math.abs(d)<.5?a:facing()},onAim=e=>e!==P||!lock||Math.abs(wrap(angTo(e.pos,foe(e).pos)-facing()))<.5;
const faceNow=e=>{e.f.yaw+=wrap(aimAt(e)-e.f.yaw)};
function start(e,n){const o=foe(e);if(flat(e.pos,o.pos)<420||n[0]!=='p')faceNow(e);e.f.play(n);e.hit=false}
function useful(e){return!e.stun&&!e.down&&!e.launched&&!e.heldBy&&(!e.f.act||e.f.act.m.cancel&&e.f.act.t>=e.f.act.m.cancel)}
function tryMoves(e){const b=e.buf,o=foe(e),act=e.f.act,n=act&&act.name;if(phase!=='fight')return;
  if(b.jump>0&&!e.air&&!e.stun&&!e.down&&!e.heldBy&&!e.launched&&(!act||/^p/.test(n)&&act.t>.14||useful(e))){b.jump=0;const chase=e.follow>0&&o.launched;e.f.act=null;e.air=true;e.airN=0;e.jumpT=0;e.v.y=JUMP;e.f.flip=1;
    if(chase){e.chase=1.3;e.v.y=Math.max(JUMP,o.v.y+260);o.float=.3}else e.flips=hyp(e.v.x,e.v.z)>250;e.follow=0;dust(e.pos.x,e.pos.y,e.pos.z,10,110);e.f.state='';e.f.set('air',.07);return}
  // second jump, once per flight; knocked off the island it breaks the tumble and is strong enough to get back
  const off=e.air&&floorAt(e.pos.x,e.pos.z,Math.max(e.pos.y,30))<-50,saved=off&&e.launched&&e.v.y<120;
  if(b.jump>0&&e.air&&e.jumps<1&&!e.heldBy&&!(e.chase>0)&&(saved||!e.stun&&!e.launched)&&n!=='sun'){b.jump=0;e.jumps++;e.launched=false;e.stun=0;e.f.act=null;e.v.y=off?clamp(Math.sqrt(2*GRAV*Math.max(0,130-e.pos.y)),JUMP,1080):JUMP*.95;e.jumpT=0;e.flips=true;e.f.flip=0;
    const w=e.want,l=hyp(w.mx,w.mz);if(l>.15){e.v.x=w.mx/l*RUN;e.v.z=w.mz/l*RUN}for(let i=0;i<14;i++){const a=i/14*6.283;bit(e.pos.x+Math.cos(a)*14,e.pos.y+2,e.pos.z+Math.sin(a)*14,Math.cos(a)*150,-30,Math.sin(a)*150,6,.4,DUST,40)}e.f.state='';e.f.set('air',.07);return}
  if(b.dash>0&&e.dashCd<=0&&!e.stun&&!e.down&&!e.launched&&!e.heldBy&&!(e.air&&e.airDash)&&(!act||/^[pa]\d$/.test(n)&&act.t>.13||useful(e))){b.dash=0;e.dashCd=DASH.cd;e.dashT=DASH.time;e.airDash=e.air;const w=e.want,m=hyp(w.mx,w.mz)>.15;e.dashA=m?Math.atan2(w.mx,w.mz):e===P&&lock?facing():e.f.yaw;if(!(e===P&&lock))e.f.yaw+=wrap(e.dashA-e.f.yaw);e.chase=0;e.f.play('dash');dust(e.pos.x,e.pos.y,e.pos.z,8,90);return}
  if(!useful(e))return;
  for(let k=0;k<4;k++)if(b['m'+(k+1)]>0){const pw=ELEMENTS[e.el].powers[k];if(e.air&&!pw.air)continue;if(pw.id==='sun'&&(off||things.some(t=>t.kind==='sun'&&t.e===e)))continue;b['m'+(k+1)]=0;if(e.cds[k]>0)continue;e.cds[k]=train&&!waits?.4:pw.cd;start(e,e.air?pw.air:pw.id);if(e.air&&pw.id!=='sun'){e.float=/^(fireball|slash|beam)$/.test(pw.id)?.55:.42;e.v.y=Math.max(e.v.y,40)}return}
  if(b.punch>0){b.punch=0;
    if(e.air){if(e.airN>=4)return;e.airN++;start(e,'a'+e.airN);if(onAim(e)&&flat(e.pos,o.pos)<260&&Math.abs(e.pos.y-o.pos.y)<220&&(o.air||e.airN>1))e.chase=Math.max(e.chase,.3);e.float=Math.max(e.float,.2)}
    else{e.combo=e.comboT>0&&e.combo<4?e.combo+1:1;e.comboT=.85;start(e,'p'+e.combo)}}}
// ---- what happens at the key moment of each move
function onEvent(e,ev,name){if(mode!=='fight')return;const o=foe(e),p=e.pos,yaw=e.f.yaw,fx=Math.sin(yaw),fz=Math.cos(yaw);
  if(ev==='hit'){const d=flat(p,o.pos),dy=o.pos.y-p.y,front=Math.abs(wrap(angTo(p,o.pos)-yaw))<1.1,airy=name[0]==='a';if(o.heldBy||d>(airy?105:86)||Math.abs(dy)>(airy?115:75)||!front&&d>30)return;
    const left=name==='p1'||name==='p3'||name==='a1';
    if(name==='p4'){if(hurt(o,DMG.p4,{id:name,up:640,k:60})===true){e.follow=.9;shake=3;slow=.05}}
    else if(name==='a4'){if(hurt(o,DMG.a4,{id:name,up:-1350,k:120})===true){o.slammed=true;e.float=.25;shake=3;slow=.06}}
    else if(airy){if(hurt(o,DMG[name],{id:name,up:70,k:25,left})===true){o.float=.55;e.float=.5;e.chase=.5}}
    else if(hurt(o,DMG[name],{id:name,k:name==='p3'?95:70,stun:.5,left})){}}
  else if(ev==='rise'||ev==='lift'){const m=take('boulder');if(!m)return;const r={kind:'boulder',m,e,phase:'held',air:ev==='lift',t:0,p:new THREE.Vector3(),v:new THREE.Vector3()};m.visible=true;m.rotation.set(rnd(3),rnd(3),0);e.rock=r;things.push(r);if(!r.air){rubble(p.x+fx*62,0,p.z+fz*62,14,190);shake=Math.max(shake,1.5)}}
  else if(ev==='throw'){const r=e.rock;if(!r)return;e.rock=null;r.phase='go';r.t=0;faceNow(e);const y=e.f.yaw;if(r.air&&!onAim(e)){r.v.set(Math.sin(y)*760,-140,Math.cos(y)*760);e.v.y=120}else if(r.air){const T=Math.max(.22,flat(r.p,o.pos)/780),q=.7;r.v.set((o.pos.x+o.v.x*T*q-r.p.x)/T,(o.pos.y+40-r.p.y)/T,(o.pos.z+o.v.z*T*q-r.p.z)/T);e.v.y=120}else{r.p.y=36;r.v.set(Math.sin(y)*560,0,Math.cos(y)*560)}}
  else if(ev==='fireball'){const S=SHOT[name],m=take(S.pool);if(!m)return;const airy=/Air/.test(name),n=airy?(e.f.act.t<.2?0:e.f.act.t<.4?1:2):0,side=airy&&!n?14:-14,sp=S.sp,r={kind:'ball',S,m,e,t:0,air:airy,tilt:name==='slash'?rnd(.25)+.2:name==='slashAir'?(n?.9:-.9):0,p:new THREE.Vector3(p.x+fx*52+fz*side*.4,p.y+76,p.z+fz*52-fx*side*.4),v:new THREE.Vector3()};
    const a=aimAt(e),D=Math.max(40,flat(r.p,o.pos)),T=D/sp,on=onAim(e),spread=airy?rnd(.05):0;if(airy&&on)r.v.set((o.pos.x+o.v.x*T*.6-r.p.x)/T+rnd(30),(o.pos.y+45-r.p.y)/T,(o.pos.z+o.v.z*T*.6-r.p.z)/T+rnd(30));else r.v.set(Math.sin(a+spread)*sp,airy?-240:on?clamp((o.pos.y+52-r.p.y)/T,-260,420):-20,Math.cos(a+spread)*sp);
    m.visible=true;m.scale.setScalar(S.size);things.push(r);blaze(r.p.x,r.p.y,r.p.z,12,130,7,S.pal,S.pal===HEAT?120:0);if(airy)e.v.y=Math.max(e.v.y,50)}
  else if(ev==='beam'){e.burn=0;things.push({kind:'beam',e,t:0,tick:0,n:0,len:0,seg:[],dir:new THREE.Vector3(fx,0,fz)});shake=Math.max(shake,2)}
  else if(ev==='lash'){things.push({kind:'whip',e,t:0,hit:inFront(e,440,.4,170)&&onAim(e)})}
  else if(ev==='swell'){const m=take('tsu');if(!m)return;m.visible=true;const a=aimAt(e),c=e.pos.x*Math.sin(a)+e.pos.z*Math.cos(a),s=c+TSUNAMI.ahead;m.material.uniforms.fade.value=0;things.push({kind:'tsunami',e,m,t:0,a,s,c,end:Math.max(560,s+420),go:false})}
  else if(ev==='crash'){const t=things.find(t=>t.kind==='tsunami'&&t.e===e&&!t.go);if(t){t.go=true;shake=Math.max(shake,6)}}
  else if(ev==='gust'){for(let i=0;i<90;i++){const a=yaw+rnd(.5),q=500+Math.random()*560;flame(p.x+fx*40+rnd(14),p.y+20+Math.random()*90,p.z+fz*40+rnd(14),Math.sin(a)*q,rnd(90),Math.cos(a)*q,5+Math.random()*13,.35+Math.random()*.3,40,WIND)}dust(p.x+fx*40,p.y,p.z+fz*40,20,330);shake=Math.max(shake,5);
    if(inFront(e,300,.75)&&hurt(o,DMG.gust,{id:'gust',up:300,k:760,a:yaw})===true)slow=.04;
    for(const r of things)if(r.e===o&&!r.dead&&r.p&&(r.kind==='ball'||r.kind==='boulder'&&r.phase==='go')&&flat(r.p,p)<330&&Math.abs(wrap(angTo(p,r.p)-yaw))<1){r.e=e;r.t=0;r.hit=false;const s=hyp(r.v.x,r.v.z)*1.15;r.v.set(Math.sin(yaw)*s,Math.max(0,r.v.y*-.3),Math.cos(yaw)*s)}}   // a gust sends shots back
  else if(ev==='blink'){const d=flat(p,o.pos),puff=()=>blaze(p.x,p.y+55,p.z,34,230,10,WIND,60);puff();const spot=(x,z)=>floorAt(x,z,Math.max(p.y,30))>-50&&!blocked(x,z,Math.max(p.y,0));
      if(onAim(e)&&d<540&&!o.heldBy){const a=angTo(p,o.pos);for(const k of[46,-46]){const x=o.pos.x+Math.sin(a)*k,z=o.pos.z+Math.cos(a)*k;if(spot(x,z)){p.x=x;p.z=z;break}}if(o.pos.y>30){p.y=o.pos.y;e.air=true;e.v.y=60;e.float=.4}e.f.yaw=angTo(p,o.pos)}else for(const k of[300,200,100])if(spot(p.x+fx*k,p.z+fz*k)){p.x+=fx*k;p.z+=fz*k;break}
      e.f.lastYaw=e.f.yaw;puff();e.v.x=e.v.z=0}
  else if(ev==='upper'){if(inFront(e,95,1.4)&&hurt(o,DMG.step,{id:'step',up:620,k:50,a:yaw})===true){e.follow=.95;shake=4;slow=.05;blaze(o.pos.x,o.pos.y+30,o.pos.z,26,300,9,WIND,200)}}
  else if(ev==='charge')things.push({kind:'charge',e,t:0});
  else if(ev==='powerup'){e.power=AURA.time;blaze(p.x,p.y+50,p.z,60,420,13);blaze(p.x,p.y+8,p.z,40,520,10);dust(p.x,p.y,p.z,24,380);shake=Math.max(shake,8);if(!o.heldBy&&flat(p,o.pos)<115&&Math.abs(o.pos.y-p.y)<110)hurt(o,DMG.aura,{up:260,k:380})}
  else if(ev==='sun'){const m=take('sun');if(!m)return;m.visible=true;m.scale.setScalar(6);things.push({kind:'sun',e,m,t:0,R:6,r:SUN.blast,p:new THREE.Vector3(p.x,p.y+140,p.z),v:new THREE.Vector3()})}
  else if(ev==='hurl'){const t=things.find(t=>t.kind==='sun'&&t.e===e&&!t.go);if(!t)return;t.go=true;const on=onAim(e);let x=on?o.pos.x:p.x+fx*300,q=on?o.pos.z:p.z+fz*300;const l=hyp(x,q);if(l>290){x*=290/l;q*=290/l}t.x=x;t.q=q;t.v.set(x-t.p.x,SUN.R*.45-t.p.y,q-t.p.z).normalize().multiplyScalar(SUN.speed);shake=Math.max(shake,5);
    const z=zones.find(z=>!z.g.visible);if(z){t.z=z;t.len=(t.p.y-SUN.R*.45)/-t.v.y;t.t=0;z.g.visible=true;z.g.scale.set(t.r,1,t.r);z.g.position.set(x,1.4,q)}}
  else if(ev==='breath'){things.push({kind:'breath',e,t:0,tick:0,n:0})}
  else if(ev==='spikes'){const a=aimAt(e),d=flat(p,o.pos)<30?yaw:a;things.push({kind:'spikes',e,t:0,n:0,x:p.x,z:p.z,a:d,list:[],hit:false});rubble(p.x+fx*30,p.y,p.z+fz*30,16,210);shake=Math.max(shake,3)}
  else if(ev==='slam'){const w=e.victim;if(!w)return;e.victim=null;w.heldBy=null;w.pos.set(p.x+fx*58,p.y,p.z+fz*58);w.inv=0;if(hurt(w,DMG.slam,{up:330,k:120,a:yaw})){rubble(w.pos.x,w.pos.y,w.pos.z,34,330,8);dust(w.pos.x,w.pos.y,w.pos.z,18,230);shake=9;slow=.1}}
  else if(ev==='mark'){const z=zones.find(z=>!z.g.visible);if(!z)return;const on=onAim(e),x=clamp(on?o.pos.x+o.v.x*.25:p.x+fx*230,-450,450),q=clamp(on?o.pos.z+o.v.z*.25:p.z+fz*230,-450,450);const R=100;z.g.visible=true;z.g.scale.set(R,1,R);z.g.position.set(x,1.4,q);const t={kind:'zone',e,z,t:0,x,q,r:R,big:name};things.push(t);e.zone=t}
  else if(ev==='erupt'){const t=e.zone;if(t)t.go=true}}
for(const e of ents)e.f.onEvent=(ev,n)=>onEvent(e,ev,n);
function smash(r){if(r.dead)return;r.dead=true;r.m.visible=false;rubble(r.p.x,Math.max(0,r.p.y-15),r.p.z,30,300,9);shake=Math.max(shake,4)}
// ---- things in the world: boulders, spikes, mountains
function stepThings(dt){for(const r of things){r.t+=dt;const e=r.e,o=foe(e);
  if(r.kind==='boulder'){
    if(r.phase==='held'){const y=e.f.yaw,k=Math.min(1,r.t/.2);if(e.rock!==r||!e.f.act){smash(r);e.rock=null;continue}if(r.air)r.p.set(e.pos.x+Math.sin(y)*4,e.pos.y+100+44*k,e.pos.z+Math.cos(y)*4);else r.p.set(e.pos.x+Math.sin(y)*70,-38+(1-(1-k)**2)*(86+10*Math.sin(r.t*6)),e.pos.z+Math.cos(y)*70);r.m.scale.setScalar(r.air?.3+.7*k:1)}
    else{if(!r.air){if(r.t<.55&&Math.abs(wrap(angTo(r.p,o.pos)-Math.atan2(r.v.x,r.v.z)))<.7){const sp=hyp(r.v.x,r.v.z),a=Math.atan2(r.v.x,r.v.z)+clamp(wrap(angTo(r.p,o.pos)-Math.atan2(r.v.x,r.v.z)),-1.5*dt,1.5*dt);r.v.x=Math.sin(a)*sp;r.v.z=Math.cos(a)*sp}
        const f=floorAt(r.p.x,r.p.z,Math.max(0,r.p.y-36));if(f<-50){r.v.y-=GRAV*dt;r.p.y+=r.v.y*dt}else r.p.y+=(f+36-r.p.y)*Math.min(1,dt*14);const s=hyp(r.v.x,r.v.z);r.m.rotateOnWorldAxis(new THREE.Vector3(r.v.z/s,0,-r.v.x/s),s*dt/36);if(Math.random()<dt*40&&f>-50)bit(r.p.x+rnd(20),4,r.p.z+rnd(20),rnd(40),90+rnd(40),rnd(40),6,.5,Math.random()<.5?DUST:EARTH[1],300)}
      else{r.p.y+=r.v.y*dt;r.v.y-=240*dt;r.m.rotateX(dt*7)}
      r.p.x+=r.v.x*dt;r.p.z+=r.v.z*dt;const dy=o.pos.y+45-r.p.y;
      if(!o.heldBy&&flat(r.p,o.pos)<56&&Math.abs(dy)<(r.air?80:72)){const y=Math.atan2(r.v.x,r.v.z);if(o.inv<=0&&hurt(o,DMG[r.air?'boulderAir':'boulder'],{id:'boulder',up:330,k:290,a:y})){smash(r);slow=.05;continue}}
      if(r.air&&r.p.y<34&&floorAt(r.p.x,r.p.z,30)>-50){if(flat(r.p,o.pos)<95&&o.pos.y<40&&!o.heldBy)hurt(o,DMG.boulderAir*.6,{id:'boulder',up:260,k:180});dust(r.p.x,0,r.p.z,16,220);smash(r);continue}
      if(solidW(r.p.x,r.p.y+10,r.p.z)||r.t>2.6||r.p.y<-500)smash(r)}
    r.m.position.copy(r.p)}
  else if(r.kind==='ball'){const S=r.S,hot=S.pal===HEAT;r.p.addScaledVector(r.v,dt);r.m.position.copy(r.p);if(S.aim){r.m.lookAt(r.p.x+r.v.x,r.p.y+r.v.y,r.p.z+r.v.z);r.m.rotateZ(r.tilt)}else if(S.trap){const w=S.size*Math.min(1,.4+r.t*3);r.m.scale.set(w*(1+.07*Math.sin(r.t*13)),w*(1-.07*Math.sin(r.t*13)),w);r.m.rotation.y=r.t*2;const a=Math.atan2(r.v.x,r.v.z),d=wrap(angTo(r.p,o.pos)-a);if(Math.abs(d)<.8){const b=a+clamp(d,-1.1*dt,1.1*dt),q=hyp(r.v.x,r.v.z);r.v.x=Math.sin(b)*q;r.v.z=Math.cos(b)*q}}else r.m.rotation.set(r.t*9,r.t*7,0);if(hot)lightAt(r.p.x,r.p.y,r.p.z,1.1);for(let i=0;i<(Math.random()<dt*110?2:1);i++)flame(r.p.x+rnd(9+(S.wide||0)*2),r.p.y+rnd(9),r.p.z+rnd(9+(S.wide||0)*2),r.v.x*.12+rnd(25),rnd(25),r.v.z*.12+rnd(25),S.puff,.34,hot?120:0,S.pal);
    const pop=()=>{r.dead=true;r.m.visible=false;blaze(r.p.x,r.p.y,r.p.z,26,230,11,S.pal,hot?120:-300);if(hot)lightAt(r.p.x,r.p.y,r.p.z,2);shake=Math.max(shake,1.5)};
    if(!o.heldBy&&flat(r.p,o.pos)<38+(S.wide||0)&&r.p.y>o.pos.y-12&&r.p.y<o.pos.y+122&&o.inv<=0){const a=Math.atan2(r.v.x,r.v.z),h=hurt(o,DMG[S.dmg],{id:S.id,k:S.k,stun:.42,a,left:Math.random()<.5});if(h===true){if(S.burn)o.burn=Math.max(o.burn,S.burn);if(S.trap&&o.hp>0)trap(o)}pop();continue}
    const rk=things.find(q=>q.kind==='boulder'&&q.e!==e&&!q.dead&&q.phase==='go'&&q.p.distanceTo(r.p)<60);if(rk&&hot){smash(rk);pop();continue}   // fire breaks a rolling boulder
    if(r.p.y<8&&floorAt(r.p.x,r.p.z,20)>-50||solidW(r.p.x,r.p.y,r.p.z)||r.t>(S.trap?2.3:1.5))pop()}
  else if(r.kind==='beam'){const act=e.f.act,on=act?.name==='beam'&&phase==='fight'&&r.t<BEAM.max&&(r.t<BEAM.min||e.hold);
    if(!on){r.dead=true;for(const m of r.seg)m.visible=false;if(act?.name==='beam')act.t=Math.max(act.t,3.02);if(!train||waits)e.cds[0]=ELEMENTS.water.powers[0].cd;blaze(r.end?.x??e.pos.x,r.end?.y??e.pos.y+70,r.end?.z??e.pos.z,24,220,9,AQUA,-500);continue}
    const y=e.f.yaw,O=new THREE.Vector3(e.pos.x+Math.sin(y)*46,e.pos.y+77,e.pos.z+Math.cos(y)*46),D=beamAim(e,O),d=r.dir.lerp(D,Math.min(1,dt*14)).normalize();
    r.len=Math.min(BEAM.reach,r.len+dt*2600);let L=r.len,hitO=false;for(let q=20;q<L;q+=14){const X=O.x+d.x*q,Y=O.y+d.y*q,Z=O.z+d.z*q;if(solidW(X,Y,Z)){L=q;break}if(!o.heldBy&&hyp(X-o.pos.x,Z-o.pos.z)<(o.bubble>0?60:30)&&Y>o.pos.y-8&&Y<o.pos.y+124){L=q;hitO=true;break}}
    const E=r.end=O.clone().addScaledVector(d,L),need=Math.min(64,Math.ceil(L/26));while(r.seg.length<need){const m=take('beam');if(!m)break;m.visible=true;r.seg.push(m)}
    r.seg.forEach((m,i)=>{const q=(i+.5)/need*L,w=(1+.1*Math.sin(r.t*26-i*1.1))*Math.min(1,r.t/.1)*(.8+.35*i/need);m.visible=i<need;m.position.set(O.x+d.x*q,O.y+d.y*q,O.z+d.z*q);m.lookAt(E.x+d.x*50,E.y+d.y*50,E.z+d.z*50);m.rotateZ(-r.t*15+i*.5);m.scale.set(w,w,L/need/30)});
    for(let i=0;i<4;i++)flame(E.x+rnd(10),E.y+rnd(10),E.z+rnd(10),-d.x*170+rnd(210),90+rnd(170),-d.z*170+rnd(210),7+rnd(4),.45,-620,AQUA);for(let i=0;i<2;i++){const q=Math.random()*L;flame(O.x+d.x*q+rnd(12),O.y+d.y*q+rnd(12),O.z+d.z*q+rnd(12),d.x*420+rnd(40),rnd(50),d.z*420+rnd(40),5+rnd(2),.3,-260,AQUA)}
    shake=Math.max(shake,1.1);for(const q of things)if(q.e===o&&!q.dead&&q.kind==='ball'){const u=q.p.clone().sub(O),k=u.dot(d);if(k>0&&k<L&&u.addScaledVector(d,-k).length()<42){q.dead=true;q.m.visible=false;blaze(q.p.x,q.p.y,q.p.z,16,170,8,q.S.pal)}}   // washes shots away
    r.tick-=dt;if(hitO&&r.tick<=0&&o.inv<=0){r.tick=BEAM.tick;r.n++;if(hurt(o,DMG.beam,{id:'beam',k:75,stun:BEAM.stun,a:Math.atan2(d.x,d.z),left:r.n&1})===true)o.burn=0}}
  else if(r.kind==='whip'){const y=e.f.yaw,hx=e.pos.x+Math.sin(y)*30+Math.cos(y)*-8,hz=e.pos.z+Math.cos(y)*30+Math.sin(y)*8,hy=e.pos.y+82,out=Math.min(1,r.t/.11),tx=r.hit?o.pos.x:e.pos.x+Math.sin(y)*400,tz=r.hit?o.pos.z:e.pos.z+Math.cos(y)*400,ty=(r.hit?o.pos.y:e.pos.y)+60;
    if(e.f.act?.name!=='whip'||r.t>.5){r.dead=true;continue}const n=24;if(!r.back||r.hit)for(let i=0;i<=n;i++){const u=i/n*out*(r.t>.3&&!r.hit?Math.max(0,1-(r.t-.3)/.2):1),w=Math.sin(u*9-r.t*30)*16*u*(1-u)*(r.pull?.4:1.6);flame(hx+(tx-hx)*u+Math.cos(y)*w,hy+(ty-hy)*u+Math.sin(u*3.14)*(r.pull?6:34)+w*.4,hz+(tz-hz)*u-Math.sin(y)*w,0,-10,0,9-u*2+rnd(1.5),.07,0,AQUA)}
    if(out>=1&&r.hit&&!r.pull){r.pull=true;const d=flat(e.pos,o.pos);if(o.inv>0||hurt(o,DMG.whip,{id:'whip',up:340,k:Math.min(820,Math.max(0,d-58)*1.75),a:angTo(o.pos,e.pos)})!==true)r.hit=false;else{e.follow=1;o.burn=0;shake=3;blaze(o.pos.x,o.pos.y+55,o.pos.z,24,240,9,AQUA,-400)}}}
  else if(r.kind==='tsunami'){const dx=Math.sin(r.a),dz=Math.cos(r.a);if(!r.go&&e.f.act?.name!=='tsunami'){r.dead=true;r.m.visible=foamMesh.visible=false;if(!train||waits)e.cds[3]=Math.min(e.cds[3],12);continue}
    if(r.go)r.s+=TSUNAMI.speed*dt;const rise=r.go?1:sm(r.t/1.15),fall=clamp((r.s-r.end)/260,0,1),X=dx*r.s,Z=dz*r.s;r.m.position.set(X,-2-(TSUNAMI.H+60)*(1-rise)-(TSUNAMI.H+80)*fall,Z);r.m.rotation.y=r.a;const U=r.m.material.uniforms;U.t.value=r.t;U.sunCol.value.setRGB(.55,.55,.55).lerp(sun.color,.55).multiplyScalar(1.12);{const cf=cam.position.x*dx+cam.position.z*dz,hf=P.pos.x*dx+P.pos.z*dz,on=Math.min(cf,hf)<r.s+250&&Math.max(cf,hf)>r.s-(e===P?200:250);U.fade.value+=((on?.72:0)-U.fade.value)*Math.min(1,dt*9)}rideFoam(r.m,r.t,U.fade.value);shake=Math.max(shake,r.go?5:1+3*rise);
    for(let i=0;i<8;i++){const w=rnd(560),[h,zz]=tsShape(w,r.t),f=(Math.random()<.4?TSUNAMI.Z*.95:Math.random()<.5?-TSUNAMI.Z*.2:TSUNAMI.Z*1.3)+zz,x=X+dz*w+dx*f,z=Z-dx*w+dz*f;if(hyp(x-cam.position.x,z-cam.position.z)<360)continue;flame(x,Math.max(5,r.m.position.y+(f>TSUNAMI.Z*1.2+zz?10:TSUNAMI.H*h)),z,dx*330+rnd(90),150+rnd(130),dz*330+rnd(90),14+rnd(8),.8,-520,AQUA)}
    const of=o.pos.x*dx+o.pos.z*dz,fw=of-r.s,up=r.s<r.c+TSUNAMI.ahead+70&&of>r.c-20;if(r.go&&!r.hit&&!o.heldBy&&fw<TSUNAMI.Z*1.05&&(fw>20||up)&&fall<.5&&o.inv<=0&&o.pos.y<TSUNAMI.top&&o.pos.y>-200){r.hit=true;if(hurt(o,DMG.tsunami,{up:560,k:640,a:r.a,spin:true})===true)o.burn=0;blaze(o.pos.x,o.pos.y+50,o.pos.z,70,480,18,AQUA,-500);slow=.08}
    if(e.burn>0&&r.go)e.burn=0;if(r.s>r.end+260){r.dead=true;r.m.visible=foamMesh.visible=false}}
  else if(r.kind==='tornado'){const g=Math.min(1,r.t/.7)*clamp((r.len-r.t)/.6,0,1),S=TORNADO.scale*g;if(!r.hold){const d=hyp(o.pos.x-r.x,o.pos.z-r.q);if(d>5&&r.t>.5){r.x+=(o.pos.x-r.x)/d*TORNADO.speed*dt;r.q+=(o.pos.z-r.q)/d*TORNADO.speed*dt}const l=hyp(r.x,r.q);if(l>430){r.x*=430/l;r.q*=430/l}}
    r.m.position.set(r.x,0,r.q);r.m.scale.set(S,S*(1+.03*Math.sin(r.t*9)),S);r.m.children[0].rotation.y=-r.t*9;r.m.children[1].rotation.y=-r.t*15;r.m.rotation.z=.05*Math.sin(r.t*3);r.m.rotation.x=.05*Math.cos(r.t*2.3);shake=Math.max(shake,2.2*g);
    for(let i=0;i<3;i++){const a=Math.random()*6.283,q=60+Math.random()*190;flame(r.x+Math.cos(a)*q,4+Math.random()*30,r.q+Math.sin(a)*q,-Math.sin(a)*260-Math.cos(a)*120,60+Math.random()*120,Math.cos(a)*260-Math.sin(a)*120,6+rnd(3),.55,240,WIND)}if(Math.random()<dt*30){const a=Math.random()*6.283;bit(r.x+Math.cos(a)*50,6,r.q+Math.sin(a)*50,-Math.sin(a)*240,260+Math.random()*200,Math.cos(a)*240,7+rnd(4),.9,EARTH[Math.random()*5|0],120)}
    const dx=r.x-o.pos.x,dz=r.q-o.pos.z,d=hyp(dx,dz)||1;
    if(r.hold){r.hold+=dt;const h=r.hold/TORNADO.hold,a=r.ang+r.hold*11,q=40+60*h;o.pos.set(r.x+Math.cos(a)*q,30+h*270,r.q+Math.sin(a)*q);o.v.set(0,0,0);o.air=o.launched=true;o.f.yaw-=dt*13;o.f.g.position.copy(o.pos);r.tick-=dt;if(r.tick<=0&&o.hp>0){r.tick=.3;hurt(o,DMG.suck,{up:1,k:0})}
      if(h>=1||o.hp<=0){r.hold=0;r.done=true;r.t=Math.max(r.t,r.len-.6);if(o.hp>0)hurt(o,DMG.fling,{up:620,k:480,a:Math.atan2(o.pos.x-r.x,o.pos.z-r.q),spin:true});slow=.06}}
    else if(!r.done&&g>.6&&!o.heldBy&&phase==='fight'&&o.pos.y>-60&&o.pos.y<420){if(d<TORNADO.R*.75&&o.inv<=0){if(hurt(o,3,{up:200,k:0})){r.hold=.001;r.tick=.3;r.ang=Math.atan2(-dz,-dx)}}else if(d<TORNADO.pull){const f=230*(1-d/TORNADO.pull)*dt,X=o.pos.x+dx/d*f,Z=o.pos.z+dz/d*f;if(!blocked(X,Z,o.pos.y)){o.pos.x=X;o.pos.z=Z}}}
    if(r.t>=r.len){r.dead=true;r.m.visible=false}}
  else if(r.kind==='breath'){const on=e.f.act?.name==='breath';if(!on||r.t>.92||phase!=='fight'){r.dead=true;continue}const y=e.f.yaw,sx=Math.sin(y),sz=Math.cos(y),hx=e.pos.x+sx*50,hz=e.pos.z+sz*50,hy=e.pos.y+76;lightAt(hx+sx*80,hy,hz+sz*80,1.7);shake=Math.max(shake,.8);
    r.acc=(r.acc||0)+dt*230;while(r.acc>1){r.acc--;const a=y+rnd(.3),q=430+rnd(110);flame(hx+rnd(5),hy+rnd(6),hz+rnd(5),Math.sin(a)*q,rnd(70)-15,Math.cos(a)*q,8+Math.random()*13,.38+Math.random()*.2,150)}
    r.tick-=dt;if(r.tick<=0){r.tick=.13;const d=flat(e.pos,o.pos);if(!o.heldBy&&d<225&&Math.abs(wrap(angTo(e.pos,o.pos)-y))<.5+20/Math.max(d,20)&&Math.abs(o.pos.y-e.pos.y)<95){r.n++;if(hurt(o,DMG.breath,{id:'breath',k:r.n>5?330:45,stun:.3,a:y,left:r.n&1})===true)o.burn=Math.max(o.burn,2.5)}}}
  else if(r.kind==='charge'){if(e.f.act?.name!=='aura'||r.t>.95){r.dead=true;continue}const q=e.pos;shake=Math.max(shake,1.2+r.t*2);if(Math.random()<dt*50)bit(q.x+rnd(70),q.y+2,q.z+rnd(70),rnd(8),70+Math.random()*90,rnd(8),5+rnd(3),.8,EARTH[Math.random()*5|0],-60);for(let i=0;i<2;i++){const a=Math.random()*6.28;flame(q.x+Math.cos(a)*34,q.y+3,q.z+Math.sin(a)*34,-Math.cos(a)*20,80,-Math.sin(a)*20,7,.4,200)}lightAt(q.x,q.y+50,q.z,r.t*1.5)}
  else if(r.kind==='sun'){const surf=(n,s)=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,u=rnd(1),c=Math.sqrt(1-u*u),R=r.R*1.02;flame(r.p.x+Math.cos(a)*c*R,r.p.y+u*R,r.p.z+Math.sin(a)*c*R,Math.cos(a)*c*60,u*60,Math.sin(a)*c*60,s*(.5+Math.random()),.6,90)}};
    if(!r.go){if(e.f.act?.name!=='sun'){r.dead=true;r.m.visible=false;blaze(r.p.x,r.p.y,r.p.z,Math.min(120,20+r.R*.5),120+r.R,8+r.R*.06);if(!train||waits)e.cds[3]=Math.min(e.cds[3],SUN.fizzle);continue}   // hit while charging: it bursts
      const g=Math.min(1,r.t/SUN.grow);r.R=6+(SUN.R-6)*g*g*(3-2*g)*(1+.012*Math.sin(r.t*22));r.p.set(e.pos.x,e.pos.y+132+r.R,e.pos.z);
      if(g<1)for(let i=0;i<2;i++){const a=Math.random()*6.283,u=rnd(1),c=Math.sqrt(1-u*u),D=r.R+90+Math.random()*60;flame(r.p.x+Math.cos(a)*c*D,r.p.y+u*D,r.p.z+Math.sin(a)*c*D,-Math.cos(a)*c*260,-u*260,-Math.sin(a)*c*260,7,.45,0)}shake=Math.max(shake,.4+g*1.6)}
    else{r.p.addScaledVector(r.v,dt);shake=Math.max(shake,2);if(r.z){const k=Math.min(1,r.t/r.len);r.z.fill.scale.set(k,k,1);r.z.ring.material.opacity=.6+.4*Math.sin(r.t*(8+18*k))}if(!o.heldBy&&hyp(flat(r.p,o.pos),o.pos.y+50-r.p.y)<r.R&&o.inv<=0)o.burn=Math.max(o.burn,1.5)}
    r.m.position.copy(r.p);r.m.scale.setScalar(r.R);r.m.rotation.set(r.t*.25,r.m.rotation.y+dt*.7,0);surf(Math.random()<.5?2:3,6+r.R*.07);lightAt(r.p.x,Math.max(60,r.p.y-r.R*1.1),r.p.z,1+r.R/110);
    if(r.go&&r.p.y<=SUN.R*.46){r.dead=true;r.up=1;if(r.z)r.z.g.visible=false;shake=26;slow=.12;const X=r.p.x,Z=r.p.z;blaze(X,90,Z,190,900,40);blaze(X,20,Z,170,1250,24);rubble(X,0,Z,110,760,18);dust(X,0,Z,50,760);lightAt(X,160,Z,8);
      const sh=take('shell');if(sh){sh.visible=true;sh.position.set(X,40,Z);things.push({kind:'shell',e,m:sh,core:r.m,t:0})}else r.m.visible=false;
      const d=hyp(X-o.pos.x,Z-o.pos.z);if(!o.heldBy&&d<SUN.blast&&o.pos.y<420&&hurt(o,DMG.sun*(d<190?1:.7),{up:1050,k:330,a:d>8?Math.atan2(o.pos.x-X,o.pos.z-Z):e.f.yaw,spin:true})===true)o.burn=4;
      const m=take('scorch');if(m){m.visible=true;m.position.set(X,.9,Z);m.scale.setScalar(SUN.fire);things.push({kind:'burn',e,m,t:0,len:SUN.burns,x:X,q:Z,r:SUN.fire})}}}
  else if(r.kind==='shell'){const k=r.t/1.1,X=r.m.position.x,Z=r.m.position.z,c=r.t<.22?SUN.R*(1+.55*Math.sin(r.t/.22*1.57)):SUN.R*1.55*Math.max(0,1-((r.t-.22)/.5)**2);   // the core swells, then burns away into a rising column
    if(c>1){r.core.scale.setScalar(c);r.core.position.set(X,60+r.t*160,Z);r.core.rotation.y+=dt*4}else r.core.visible=false;
    if(r.t<.95){r.acc=(r.acc||0)+dt*420;while(r.acc>1){r.acc--;const a=Math.random()*6.283,q=Math.random()*SUN.R*(.5+.5*Math.random()),h=Math.random();flame(X+Math.cos(a)*q*(1-h*.4),20+h*r.t*620,Z+Math.sin(a)*q*(1-h*.4),Math.cos(a)*(120+260*h),220+260*Math.random(),Math.sin(a)*(120+260*h),30+Math.random()*34,.55+Math.random()*.4,160)}lightAt(X,200,Z,7*(1-k));shake=Math.max(shake,14*(1-k))}
    r.m.scale.setScalar(SUN.R*.6+(SUN.blast*1.35-SUN.R*.6)*(1-(1-Math.min(1,k))**3));r.m.material.opacity=.6*Math.max(0,1-k);if(k>=1){r.dead=true;r.m.visible=r.core.visible=false}}
  else if(r.kind==='burn'){r.m.material.opacity=.6*Math.min(1,(r.len-r.t)*1.5);if(r.t<r.len-.5){r.acc=(r.acc||0)+dt*380;while(r.acc>1){r.acc--;const a=Math.random()*6.28,q=Math.sqrt(Math.random())*r.r;const X=r.x+Math.cos(a)*q,Z=r.q+Math.sin(a)*q;if(floorAt(X,Z,10)>-50)flame(X,3,Z,rnd(10),70+Math.random()*90,rnd(10),14+Math.random()*20,.7)}lightAt(r.x,60,r.q,1.6);if(!o.air&&hyp(o.pos.x-r.x,o.pos.z-r.q)<r.r&&o.inv<=0)o.burn=Math.max(o.burn,.7)}if(r.t>r.len){r.dead=true;r.m.visible=false}}
  else if(r.kind==='spikes'){const N=9;while(r.n<N&&r.t>r.n*.065){const d=62+r.n*54,x=r.x+Math.sin(r.a)*d,z=r.z+Math.cos(r.a)*d;r.n++;if(floorAt(x,z,10)<-50)continue;const m=take('spike');if(!m)continue;const h=34+r.n*13.5;m.visible=true;m.position.set(x,0,z);m.rotation.y=r.n*2.1;const s=.62+r.n*.055;m.scale.set(s,1,s);r.list.push({m,h,t:0,x,z});rubble(x,0,z,5,120+r.n*12,5);shake=Math.max(shake,1.2+r.n*.25)}
    for(const s of r.list){s.t+=dt;const up=Math.min(1,s.t/.09),k=s.t<.09?1-(1-up)**2:s.t<.95?1:Math.max(0,1-(s.t-.95)/.3);s.m.position.y=s.h*k;if(!r.hit&&s.t<.3&&!o.heldBy&&hyp(s.x-o.pos.x,s.z-o.pos.z)<44&&o.pos.y<s.h*k+6)r.hit=hurt(o,DMG.spikes,{id:'spikes',up:400+s.h*1.6,k:130,a:r.a});if(s.t>1.25)s.m.visible=false}
    if(r.n>=N&&r.list.every(s=>s.t>1.25))r.dead=true}
  else if(r.kind==='zone'){const T=1.05,k=Math.min(1,r.t/T);r.z.fill.scale.set(k,k,1);r.z.ring.material.opacity=.6+.4*Math.sin(r.t*(10+22*k));if(r.t<T&&Math.random()<dt*50*k){const a=Math.random()*6.28,q=Math.random()*r.r;bit(r.x+Math.cos(a)*q,3,r.q+Math.sin(a)*q,0,120+Math.random()*120*k,0,6,.5,EARTH[Math.random()*5|0])}shake=Math.max(shake,1.6*k*(r.up?0:1));
    if(!r.go&&!/^(mountain|tornado)$/.test(e.f.act?.name||'')&&!r.up){r.dead=true;r.z.g.visible=false;continue}
    if(r.go&&r.big==='tornado'){r.dead=true;r.z.g.visible=false;const m=take('torn');if(m){m.visible=true;things.push({kind:'tornado',e,m,t:0,len:TORNADO.len,x:r.x,q:r.q,r:230})}continue}
    if(r.go&&!r.up){r.up=.0001;r.m=take('mount');r.z.g.visible=false;if(!r.m){r.dead=true;continue}r.m.visible=true;r.m.rotation.y=Math.random()*6;r.m.position.set(r.x,0,r.q);shake=16;rubble(r.x,0,r.q,70,560,14);dust(r.x,0,r.q,30,420);if(!o.heldBy&&hyp(r.x-o.pos.x,r.q-o.pos.z)<r.r+8&&o.pos.y<230&&hurt(o,DMG.mountain,{up:1080,k:60,spin:true}))slow=.14}
    if(r.up){r.up+=dt;const t=r.up;r.m.position.y=310*(t<.16?1-(1-t/.16)**3:t<1.9?1:Math.max(0,1-(t-1.9)/.6));const c=95*Math.min(1,r.m.position.y/310);for(const w of ents)if(!w.heldBy&&w.pos.y<200){const dx=w.pos.x-r.x,dz=w.pos.z-r.q,d=hyp(dx,dz)||1,q=c*(1-w.pos.y/310)+14;if(d<q){w.pos.x=r.x+dx/d*q;w.pos.z=r.q+dz/d*q}}if(t>2.5){r.dead=true;r.m.visible=false}}}
  }things=things.filter(r=>!r.dead)}
const clearThings=()=>{foamMesh.visible=false;for(const k in pool)for(const m of pool[k])m.visible=false;for(const z of zones)z.g.visible=false;things=[];for(const e of ents){e.rock=null;e.bub=null;e.bubble=0}flames.length=0};
// ---- moving a fighter
function stepEnt(e,dt){const o=foe(e),f=e.f,p=e.pos,v=e.v,w=e.want,locked=e===P&&lock;e.dashCd=Math.max(0,e.dashCd-dt);e.dashT=Math.max(0,e.dashT-dt);if(e.guardT>0)e.guardT-=dt;else e.guard=Math.min(100,e.guard+30*dt);for(const k in e.buf)e.buf[k]-=dt;for(const k of['stun','inv','comboT','chase','float','follow'])e[k]=Math.max(0,e[k]-dt);for(let k=0;k<4;k++)e.cds[k]=Math.max(0,e.cds[k]-dt);
  if(e.down>0){e.down-=dt;if(e.down<=0&&e.hp>0){e.down=0;e.inv=.75;f.state='stance';f.play('getup')}}
  if(e.burn>0){e.burn-=dt;if(phase==='fight'&&e.hp>1){const q=BURN*dt*(e===P?LEVELS[level].dmg:1);e.hp=Math.max(1,e.hp-q);e.quiet=0;if(e===B&&hitsT>0)dealt+=q;e.bt=(e.bt||0)+dt;if(e.bt>.2){e.bt=0;bars()}}if(Math.random()<dt*34)flame(p.x+rnd(13),p.y+15+Math.random()*85,p.z+rnd(13),rnd(10),45,rnd(10),6+rnd(2),.45)}
  if(e.flash>0){e.flash=Math.max(0,e.flash-dt);const u=1-e.flash/FLASH;blink(e,e.flash<=0?0:u<.38||u>.6&&u<.92?1:0)}
  e.power=Math.max(0,e.power-dt);e.aura.visible=e.power>0&&(e.power>1.5||Math.sin(T*40)>0);
  if(e.aura.visible){e.aura.geometry=auraGeo[(T*13|0)%3];e.aura.position.copy(p);e.aura.rotation.y=(T*13|0)*1.7;const s=1+.05*Math.sin(T*31);e.aura.scale.set(s,s*(1+.05*Math.sin(T*23)),s);lightAt(p.x,p.y+60,p.z,1.5);for(let i=Math.random()<dt*75?2:0;i--;){const a=Math.random()*6.283,q=30+rnd(6);flame(p.x+Math.cos(a)*q,p.y+Math.random()*60,p.z+Math.sin(a)*q,-Math.cos(a)*25+v.x*.3,150,-Math.sin(a)*25+v.z*.3,6+Math.random()*6,.5,260)}}
  tryMoves(e);const act=f.act,n=act&&act.name;e.blocking=e.block&&!e.air&&!e.stun&&!e.down&&!e.launched&&!e.heldBy&&phase==='fight'&&(!act||n==='blockhit'||n==='getup');
  if(e.bubble>0&&!e.heldBy){e.bubble-=dt;e.bubT+=dt;const k=sm(e.bubT/1.1);v.x*=Math.exp(-dt*2);v.z*=Math.exp(-dt*2);p.x+=v.x*dt;p.z+=v.z*dt;p.y=e.bubY+BUBBLE.rise*k+7*Math.sin(e.bubT*3);v.y=0;e.air=true;f.set('held',.15);f.yaw+=dt*1.1;f.roll=.22*Math.sin(e.bubT*2.1);
    if(e.bub){const g=Math.min(1,e.bubT/.2),w=BUBBLE.R*(.5+.5*g)*(e.bubble<.45?1+.09*Math.sin(e.bubT*45):1),q=.05*Math.sin(e.bubT*5);e.bub.position.set(p.x,p.y+57,p.z);e.bub.scale.set(w*(1+q),w*(1-q),w*(1+q));e.bub.rotation.y=e.bubT*.8}if(Math.random()<dt*14)flame(p.x+rnd(40),p.y+20+Math.random()*60,p.z+rnd(40),0,30,0,5,.6,40,FROST);
    if(e.bubble<=0){e.bubble=1e-6;e.stun=0;if(hurt(e,0,{up:240,k:60})!==true){popBubble(e);e.air=true;e.stun=0}}}
  else if(e.heldBy){const h=e.heldBy,a=h.f.act,t=a&&a.name==='slam'?a.t:0,y=h.f.yaw,up=sm((t-.1)/.22),dn=sm((t-.42)/.1),dist=38-34*up+54*dn,hy=(8+68*up)*(1-dn)+4*dn+(t>.3?h.f.cur.y*(1-dn):0);p.set(h.pos.x+Math.sin(y)*dist,h.pos.y+hy,h.pos.z+Math.cos(y)*dist);f.yaw=y+Math.PI;v.set(0,0,0);f.set('held',.1);if(!a||a.name!=='slam'){e.heldBy=null;e.air=true;h.victim=null}}
  else{
    let len=hyp(w.mx,w.mz),mx=w.mx,mz=w.mz;if(len>1){mx/=len;mz/=len;len=1}const canMove=!e.stun&&!e.down&&!e.launched&&(phase==='fight'||phase==='ko'&&e.hp>0),busy=!!act&&n!=='getup'&&n!=='blockhit';let tx=0,tz=0,acc=e.air?5:busy?14:13;
    const fly=n==='sun'&&act.t<4.3,beam=n==='beam';if(beam&&e.air){e.float=Math.max(e.float,.1);v.y=Math.min(v.y,60)}if(beam&&!locked){const d=wrap((e===P&&len>.25?Math.atan2(mx,mz):angTo(p,o.pos))-f.yaw),s=e===P?len>.25?2.3:.55:.5+LEVELS[level].dodge*.9;f.yaw+=clamp(d,-s*dt,s*dt)}
    if(fly&&!e.air){e.air=true;v.y=0;e.jumpT=9;dust(p.x,p.y,p.z,16,170)}
    if((n==='breath'||fly)&&!locked)f.yaw+=clamp(wrap(aimAt(e)-f.yaw),-1.7*dt,1.7*dt);if(locked&&canMove)f.yaw+=wrap(facing()-f.yaw)*Math.min(1,dt*(busy&&!beam?6:20));else if(e.blocking)f.yaw+=wrap(angTo(p,o.pos)-f.yaw)*Math.min(1,dt*12);
    let hip=0;f.back=false;if(locked&&len>.12&&!busy){let d=wrap(Math.atan2(mx,mz)-f.yaw);if(Math.abs(d)>1.75){f.back=true;d=wrap(d+Math.PI)}hip=clamp(d,-1.25,1.25)}f.hip+=(hip-f.hip)*Math.min(1,dt*12);
    if(canMove&&len>.12&&!busy){const pace=(e.blocking?.28:f.back?.8:1)*(e.power>0?AURA.run:1);tx=mx*RUN*pace;tz=mz*RUN*pace;const d=locked||e.blocking?0:wrap(Math.atan2(mx,mz)-f.yaw),turn=clamp(d,-1,1);f.yaw+=d*Math.min(1,dt*(e.air?6:13));f.roll+=(-turn*.42-f.roll)*Math.min(1,dt*9)}else f.roll+=(0-f.roll)*Math.min(1,dt*9);
    if(e.launched||e.down)acc=e.down?8:.6;else if(e.stun)acc=4;
    if(act&&/^p[1-4]$/.test(n)&&act.t<.13&&!e.stun){const d=flat(p,o.pos),a=angTo(p,o.pos),s=onAim(e)&&d<230&&Math.abs(p.y-o.pos.y)<80?clamp((d-46)*9,-120,620):150,q=onAim(e)&&d<230?a:f.yaw;v.x=Math.sin(q)*s;v.z=Math.cos(q)*s;acc=0}
    if(e.dashT>0){v.x=Math.sin(e.dashA)*DASH.speed;v.z=Math.cos(e.dashA)*DASH.speed;if(e.air)v.y=Math.max(v.y,30);acc=0;const side=wrap(e.dashA-f.yaw);f.roll+=(-Math.sin(side)*.5-f.roll)*Math.min(1,dt*20)}else if(n==='dash')acc=9;
    if(n==='grab'&&act.t>.09&&act.t<.42){if(act.t<.3)f.yaw+=clamp(wrap(aimAt(e)-f.yaw),-5*dt,5*dt);v.x=Math.sin(f.yaw)*980;v.z=Math.cos(f.yaw)*980;acc=0;if(Math.random()<dt*60)bit(p.x,3,p.z,rnd(40),70,rnd(40),6,.4,DUST,150);if(flat(p,o.pos)<62&&Math.abs(p.y-o.pos.y)<75&&o.inv<=0&&!o.down&&!o.heldBy&&!(o.bubble>0)&&phase==='fight'){dropRock(o);o.f.act=null;o.blocking=false;o.heldBy=e;o.launched=false;o.stun=0;e.victim=o;v.set(0,0,0);f.play('slam');shake=2;slow=.04}}
    if(e.chase>0&&e.air&&(o.air||o.launched)){const a=angTo(o.pos,p),gx=o.pos.x+Math.sin(a)*48,gz=o.pos.z+Math.cos(a)*48,k=Math.min(1,dt*13);p.x+=(gx-p.x)*k;p.z+=(gz-p.z)*k;v.y+=(clamp((o.pos.y+4-p.y)*11,-500,900)-v.y)*Math.min(1,dt*16);f.yaw+=wrap(a+Math.PI-f.yaw)*Math.min(1,dt*18);v.x*=.8;v.z*=.8}
    const k=Math.min(1,dt*acc);v.x+=(tx-v.x)*k;v.z+=(tz-v.z)*k;
    const st=Math.max(1,Math.ceil(hyp(v.x,v.z)*dt/8));for(let i=0;i<st;i++){const dx=v.x*dt/st,dz=v.z*dt/st,in0=blocked(p.x,p.z,p.y);if(in0||!blocked(p.x+dx,p.z,p.y))p.x+=dx;else v.x*=.4;if(in0||!blocked(p.x,p.z+dz,p.y))p.z+=dz;else v.z*=.4}
    const gnd=floorAt(p.x,p.z,p.y);if(!e.air){if(gnd<p.y-25){e.air=true;v.y=0}else p.y+=(gnd-p.y)*Math.min(1,dt*18)}
    if(e.air){e.jumpT=(e.jumpT||0)+dt;const fl=e.float>0&&!e.slammed;if(fly){const h=Math.max(0,floorAt(p.x,p.z,p.y))+SUN.rise+7*Math.sin(T*2.6);v.y+=(clamp((h-p.y)*3,-220,330)-v.y)*Math.min(1,dt*6)}else if(fl&&!(e.chase>0))v.y+=(20-v.y)*Math.min(1,dt*9);else if(!(e.chase>0&&(o.air||o.launched)))v.y-=GRAV*(e.launched?.78:1)*dt;p.y+=v.y*dt;f.flip=e.flips?clamp((e.jumpT-.12)/.62,0,1):1;
      if(v.y<=0&&p.y<=gnd){p.y=gnd;e.air=false;e.airN=0;e.jumps=0;e.airDash=false;e.chase=e.float=0;const hard=-v.y;v.y=0;if(e.launched){e.launched=false;if(e.slammed){e.slammed=false;rubble(p.x,p.y,p.z,36,360,8);dust(p.x,p.y,p.z,20,260);shake=9}else{dust(p.x,p.y,p.z,12,140);shake=Math.max(shake,2.5)}e.down=e.hp>0?.3:99;v.x*=.35;v.z*=.35;f.act=null;f.state='';f.set(e.hp>0?'down':'ko',.09)}
        else{f.squash=clamp(hard/700,.25,1);if(/^(a\d|boulderAir|fireballAir|slashAir|sun)$/.test(f.act?.name||''))f.stop();dust(p.x,p.y,p.z,10,120)}}}
    if(p.y<-650){hurt(e,DMG.fall,{force:true});if(e.hp>0){const c=e.cds,pw=e.power;reset(e,0,e===P?120:-120,e===P?Math.PI:0);e.cds=c;e.power=pw;p.y=260;e.air=true;e.inv=1.2}else{p.set(0,0,0);v.set(0,0,0);e.air=false;e.launched=false;e.down=99}}
    // pick the body state
    const sp=hyp(v.x,v.z);f.speed=sp;const s=e.down?(e.hp>0?'down':'ko'):e.launched?'launched':e.air?'air':phase==='over'&&e.hp>0||phase==='ko'&&e.hp>0&&o.hp<=0&&clock>.8?'win':len>.12&&canMove&&!busy&&sp>70&&!e.blocking?'run':e.blocking?'block':'stance';f.set(s,s==='run'?.1:.13);
    const acl=(sp-(e.sp||0))/Math.max(dt,.001);e.sp=sp;f.lean+=(clamp(acl*.00022,-.35,.3)-f.lean)*Math.min(1,dt*8);
    if(s==='run'&&Math.random()<dt*14)bit(p.x+rnd(6),p.y+2,p.z+rnd(6),-v.x*.12+rnd(15),45+rnd(20),-v.z*.12+rnd(15),4.5,.38,DUST,120)}
  f.vy=v.y;f.sink=e.power>0?-70-25*Math.sin(T*17):n==='sun'?-22:e.launched||e.air?v.y*.22:0;f.wind=Math.max(0,(v.x*Math.sin(f.yaw)+v.z*Math.cos(f.yaw))*.85);f.g.position.copy(p)}
function separate(){const a=P.pos,b=B.pos;if(P.heldBy||B.heldBy||Math.abs(a.y-b.y)>85)return;let dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz);if(d<34){if(d<.1){dx=1;d=1}const k=(34-d)/2/d;a.x-=dx*k;a.z-=dz*k;b.x+=dx*k;b.z+=dz*k}}
// ---- the bot
const bot={t:0,plan:'near',side:1,seen:new Set()};
function think(dt){const e=B,o=P,L=LEVELS[level],d=flat(e.pos,o.pos),w=e.want,b=e.buf,press=k=>{b[k]=.25};bot.t-=dt;if(phase!=='fight'){w.mx=w.mz=0;return}
  if(train){w.mx=w.mz=0;e.block=dummyBlocks;if(!e.f.act&&!e.stun&&!e.down&&!e.launched)e.f.yaw+=wrap(angTo(e.pos,o.pos)-e.f.yaw)*Math.min(1,dt*6);return}
  const a=angTo(e.pos,o.pos),go=(ang,s=1)=>{w.mx=Math.sin(ang)*s;w.mz=Math.cos(ang)*s};
  // off the island: steer home and spend the second jump, if the level is good enough to react
  if(e.air&&floorAt(e.pos.x,e.pos.z,Math.max(e.pos.y,30))<-50){if(bot.save===undefined)bot.save=Math.random()<.25+L.dodge*.8;go(Math.atan2(-e.pos.x,-e.pos.z));if(bot.save&&e.v.y<60&&e.pos.y<40&&e.jumps<1)press('jump');return}bot.save=undefined;
  // dodge what is coming, once per threat, only as often as the level allows
  for(const r of things)if(r.e===P&&!bot.seen.has(r)){const near=r.kind==='ball'&&flat(r.p,e.pos)<260||r.kind==='breath'&&d<240||r.kind==='boulder'&&r.phase==='go'&&flat(r.p,e.pos)<190||r.kind==='spikes'&&r.t>.05&&d>150||r.kind==='zone'&&r.t>.25||r.kind==='sun'&&r.go||r.kind==='beam'&&d<700||r.kind==='tornado'||r.kind==='tsunami'&&r.t>.6&&e.pos.x*Math.sin(r.a)+e.pos.z*Math.cos(r.a)-r.s<(r.go?330:240);if(near){bot.seen.add(r);if(Math.random()<L.dodge){if(r.kind==='tsunami'){press('jump');bot.dj=.34}else if(r.kind==='zone'||r.kind==='sun'||r.kind==='tornado'){bot.run=r;if(Math.random()<.5)press('dash')}else if(r.kind==='breath'||r.kind==='beam'||Math.random()<.4)bot.guard=r.kind==='ball'||r.kind==='boulder'?.6:1;else press('jump')}}}
  e.hold=e.f.act?.name==='beam'&&e.f.act.t<(bot.beam||1);if(!e.hold&&e.f.act?.name!=='beam')bot.beam=.7+Math.random()*1.7;
  if(bot.dj>0){bot.dj-=dt;if(bot.dj<=0)press('jump')}
  if(bot.run){const r=bot.run,q=hyp(r.x-e.pos.x,r.q-e.pos.z);if(r.dead||r.up||q>r.r+45)bot.run=null;else{const c=r.kind==='zone'&&hyp(e.pos.x,e.pos.z)>330?Math.atan2(-e.pos.x,-e.pos.z):hyp(e.pos.x,e.pos.z)>455?Math.atan2(-e.pos.x,-e.pos.z)+1.5:Math.atan2(e.pos.x-r.x,e.pos.z-r.q);go(c);return}}
  if(e.follow>0&&o.launched&&!e.air){if(!bot.jumped){bot.jumped=true;if(Math.random()<L.combo)bot.chase=.12}if(bot.chase>0){bot.chase-=dt;if(bot.chase<=0)press('jump')}}else if(!e.follow)bot.jumped=false;
  if(e.air&&(o.launched&&e.airN<4&&(e.chase>0||d<110)))press('punch');
  const n=e.f.act&&e.f.act.name;if(/^p[123]$/.test(n||'')&&(o.stun>0||d<90)&&e.f.act.t<.05)bot.next=Math.random()<L.combo;if(/^p[123]$/.test(n||'')&&bot.next)press('punch');
  if(bot.t<=0){bot.t=L.think[0]+Math.random()*(L.think[1]-L.think[0]);if(Math.random()<.35)bot.side*=-1;const down=o.down||o.inv>0,rdy=k=>e.cds[k]<=0&&Math.random()<L.power;
    if(!down&&!o.air||!down&&d>150){const pw=ELEMENTS[e.el].powers;for(const k of[3,1,2,0]){if(pw[k].id==='sun'&&!o.down&&!o.launched&&Math.random()<.6||pw[k].id==='aura'&&e.power>0||d<pw[k].r[0]||d>pw[k].r[1]||!rdy(k))continue;if(k===0&&Math.random()<.35){press('jump');bot.late=.28}else press('m'+(k+1));break}}
    bot.plan=down?'wait':d>300?'near':Math.random()<.72?'near':Math.random()<.5?'circle':'back'}
  if(bot.late>0){bot.late-=dt;if(bot.late<=0&&e.air)press('m1')}
  if(bot.guard>0){bot.guard-=dt;e.block=true;if(d>150&&!things.length)bot.guard=0}else e.block=false;
  const on=o.f.act&&o.f.act.name;if(/^p[123]$/.test(on||'')&&o.f.act!==bot.sawHit&&d<120){bot.sawHit=o.f.act;if(!e.f.act&&!e.stun&&Math.random()<L.dodge*.55)bot.guard=.45+Math.random()*.4}
  if(e.el!=='fire'&&e.el!=='air'&&o.blocking&&d<160&&e.cds[2]<=0&&Math.random()<dt*4*L.power)press('m3');
  const r=hyp(e.pos.x,e.pos.z);if(r>430)go(Math.atan2(-e.pos.x,-e.pos.z));
  else if(bot.plan==='near'){if(d>260&&Math.random()<dt*1.2*L.power)press('dash');if(d>66)go(a+(d>200?.25*bot.side:0));else{w.mx=w.mz=0;if(!n&&!o.down&&bot.t<L.think[0]*1.4)press('punch')}}
  else if(bot.plan==='circle')go(a+1.45*bot.side,.8);else if(bot.plan==='back')go(a+Math.PI+.6*bot.side,.9);else if(d<120)go(a+Math.PI+.5*bot.side,.6);else w.mx=w.mz=0;
  if(!w.mx&&!w.mz&&!e.f.act&&!e.stun&&!e.down&&!e.launched)e.f.yaw+=wrap(a-e.f.yaw)*Math.min(1,dt*8)}
// ---- rounds
function bars(){ents.forEach((e,i)=>{$('h'+i).style.transform=$('g'+i).style.transform=`scaleX(${e.hp/100})`;$('h'+i).style.background=e.hp<30?'#e0402f':e.hp<60?'#f0b32c':'#58c04d';$('b'+i).style.transform=`scaleX(${e.guard/100})`;[...$('w'+i).children].forEach((s,k)=>s.className=k<wins[i]?'on':'')})}
function startRound(){clearThings();for(const e of ents)e.hp=100;reset(P,0,210,Math.PI);reset(B,0,-210,0);for(const e of ents)e.cds[3]={earth:6,fire:15}[e.el]||12;bot.t=.6;bot.guard=0;B.block=P.block=false;bot.run=null;bot.late=bot.chase=0;bot.seen.clear();phase='intro';clock=0;camA=.25;pitch=.2;hits=0;bars();say('Round '+round);$('end').hidden=true;if(train){phase='fight';say('');P.pos.z=100;B.pos.z=-100;P.cds[3]=0}}
function startMatch(){mode='fight';wins=[0,0];round=1;$('menu').hidden=true;$('hud').hidden=false;B.f.g.visible=true;B.f.look(train?DUMMY:outfit===2?0:2,1);$('tools').hidden=!train;$('w0').hidden=$('w1').hidden=train;B.el=botEl==='random'?Object.keys(ELEMENTS)[Math.random()*4|0]:botEl;$('bn').textContent=train?'Dummy':'Bot · '+ELEMENTS[B.el].name;setButtons();startRound();document.activeElement?.blur()}
function endRound(w){if(phase!=='fight')return;phase='ko';clock=0;slow=.5;wins[w.i]++;say('K.O.!','#ffd23f');bars()}
function toMenu(){setLock(false);mode='menu';phase='';$('menu').hidden=false;$('hud').hidden=true;clearThings();reset(P,0,0,.35);P.f.set('idle');P.hp=100;B.f.g.visible=P.aura.visible=B.aura.visible=false;P.f.loose=new Loose();zoom=1;pitch=.08;camA=0;say('')}
function stepPhase(dt){clock+=dt;if(train){for(const e of ents){e.quiet+=dt;if(e.quiet>2.4&&e.hp<100){e.hp=Math.min(100,e.hp+90*dt);bars()}}return}if(phase==='intro'){if(clock>1.1&&clock-dt<=1.1)say('Fight!');if(clock>1.75){say('');phase='fight'}}
  else if(phase==='ko'&&clock>2.6){if(Math.max(...wins)>=2){phase='over';setLock(false);const won=wins[0]>=2;say(won?'You win!':'You lose',won?'#ffd23f':'#fff');$('end').hidden=false}else{round++;startRound()}}}
// ---- input
const keys={},stick={x:0,y:0,id:null},pad=$('stick'),press=k=>{if(mode!=='fight')return;if(k==='lock')setLock(!lock);else if(k==='block')P.block=true;else{if(k==='m1')P.hold=1;P.buf[k]=k==='punch'?.3:.22}},release=k=>{if(k==='m1')P.hold=0;if(k==='block')P.block=false};
// shift lock: the mouse steers the camera, he always faces the way you look
let grabbed=false;function setLock(on){on=on&&mode==='fight'&&phase!=='over';lock=on;$('dot').hidden=!on;document.querySelector('[data-k=lock]').setAttribute('aria-pressed',on);
  if(on&&matchMedia('(pointer:fine)').matches){try{const q=cv.requestPointerLock?.();q?.catch?.(()=>{})}catch(e){}}else if(!on&&document.pointerLockElement)document.exitPointerLock()}
document.addEventListener('pointerlockchange',()=>{const g=!!document.pointerLockElement;if(grabbed&&!g&&lock)setLock(false);grabbed=g});document.addEventListener('pointerlockerror',()=>{});
const look=(dx,dy,k=1)=>{camA-=dx*.007*k;pitch=clamp(pitch+dy*.005*k,-.05,1.2);lookHold=1.6};
let edge=0; // no mouse capture inside a panel: resting the mouse at the left or right edge keeps turning
document.documentElement.addEventListener('mouseleave',e=>{if(e.clientY<=0||e.clientY>=innerHeight)edge=0});
addEventListener('mousemove',e=>{const u=e.clientX/innerWidth;edge=e.target===cv&&!document.pointerLockElement?u<.07?-1:u>.93?1:0:0;if(mode==='fight'&&lock)look(clamp(e.movementX,-120,120),clamp(e.movementY,-120,120),.5)});
cv.addEventListener('mousedown',e=>{if(mode!=='fight')return;e.preventDefault();if(e.button===0)press('punch');else if(e.button===2)press('block')});addEventListener('mouseup',e=>{if(e.button===2)release('block')});
addEventListener('contextmenu',e=>{if(mode==='fight')e.preventDefault()});
const setStick=e=>{const b=pad.getBoundingClientRect(),r=b.width/2;let x=(e.clientX-b.left-r)/r,y=(e.clientY-b.top-r)/r;const l=hyp(x,y);if(l>1){x/=l;y/=l}stick.x=x;stick.y=y;$('knob').style.transform=`translate(${x*r*.6}px,${y*r*.6}px)`};
pad.onpointerdown=e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);stick.id=e.pointerId;setStick(e)};pad.onpointermove=e=>{if(e.pointerId===stick.id)setStick(e)};pad.onpointerup=pad.onpointercancel=()=>{stick.id=null;stick.x=stick.y=0;$('knob').style.transform=''};
const KEY={Digit1:'m1',Digit2:'m2',Digit3:'m3',Digit4:'m4',Numpad1:'m1',Numpad2:'m2',Numpad3:'m3',Numpad4:'m4',Space:'jump',KeyQ:'dash',ShiftLeft:'lock',ShiftRight:'lock',KeyF:'block',KeyJ:'punch'},WALK={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d'};
addEventListener('keydown',e=>{if(mode!=='fight'||e.ctrlKey||e.metaKey||e.altKey||phase==='over')return;if(WALK[e.code]){keys[WALK[e.code]]=1;e.preventDefault()}else if(KEY[e.code]){e.preventDefault();if(!e.repeat)press(KEY[e.code])}});
addEventListener('keyup',e=>{delete keys[WALK[e.code]];if(KEY[e.code])release(KEY[e.code])});addEventListener('blur',()=>{for(const k in keys)delete keys[k];P.block=false;P.hold=0});
function readPlayer(){const x=(keys.d?1:0)-(keys.a?1:0)+stick.x,y=(keys.s?1:0)-(keys.w?1:0)+stick.y,c=Math.cos(camA),q=Math.sin(camA);P.want.mx=x*c+y*q;P.want.mz=-x*q+y*c}
// touch: put a thumb anywhere on the left and the stick appears under it
const zone=$('zone');let zid=null,zx=0,zy=0;const goTouch=()=>document.body.classList.add('touch');if(matchMedia('(pointer:coarse)').matches)goTouch();addEventListener('pointerdown',e=>{if(e.pointerType==='touch')goTouch()},true);
const zMove=e=>{const R=pad.offsetWidth/2;let x=(e.clientX-zx)/R,y=(e.clientY-zy)/R;const l=hyp(x,y);if(l>1){x/=l;y/=l}$('knob').style.transform=`translate(${x*R*.6}px,${y*R*.6}px)`;stick.x=l<.14?0:x;stick.y=l<.14?0:y},
  zEnd=()=>{zid=null;stick.x=stick.y=0;$('knob').style.transform='';pad.style.left=pad.style.top=pad.style.bottom=''};
zone.onpointerdown=e=>{e.preventDefault();zid=e.pointerId;try{zone.setPointerCapture(zid)}catch{}const R=pad.offsetWidth/2,z=zone.getBoundingClientRect();zx=clamp(e.clientX,z.left+R+6,Math.max(z.left+R+6,z.right-R-6));zy=clamp(e.clientY,R+6,innerHeight-R-6);pad.style.left=zx-R+'px';pad.style.top=zy-R+'px';pad.style.bottom='auto';zMove(e)};
zone.onpointermove=e=>{if(e.pointerId===zid)zMove(e)};zone.onlostpointercapture=e=>{if(e.pointerId===zid)zEnd()};for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId===zid)zEnd()});
document.addEventListener('touchend',e=>{if(zid!==null&&!e.touches.length)zEnd()});addEventListener('blur',()=>{if(zid!==null)zEnd()});document.addEventListener('visibilitychange',()=>{if(document.hidden){zEnd();P.hold=0;P.block=false}});
// drag: look around in a fight; in the menu, swipe the hero or flick to spin him
const pts=new Map(),ray=new THREE.Raycaster();let gap=0,held=null,coast=0,flick=0,flickT=0;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);gap=0;held=null;coast=0;flick=0;if(mode==='menu'&&pts.size===1){cam.updateMatrixWorld();ray.setFromCamera(new THREE.Vector2(e.clientX/cv.clientWidth*2-1,1-e.clientY/cv.clientHeight*2),cam);held=P.f.pick(ray);if(held&&!held.cape)P.f.push(held,camA,0,0,5)}};
cv.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const[a,b]=[...pts.values()],d=hyp(a[0]-b[0],a[1]-b[1]);if(gap)zoom=clamp(zoom*d/gap,.6,3);gap=d;return}
  if(mode==='fight'){if(!(lock&&e.pointerType==='mouse'))look(dx,dy);return}
  const k=2*Math.tan(cam.fov*Math.PI/360)*330/zoom/cv.clientHeight;if(held)P.f.push(held,camA,dx*k,-dy*k);if(!held||!held.cape){P.f.yaw+=dx*.009;pitch=clamp(pitch+dy*.004,-.05,.9);const g=Math.max(8,e.timeStamp-flickT)/1000;flick+=(dx*.009/g-flick)*.5;flickT=e.timeStamp}};
cv.onpointerup=cv.onpointercancel=e=>{if(mode==='menu'&&pts.size===1&&!(held&&held.cape)&&e.timeStamp-flickT<90)coast=clamp(flick,-13,13);pts.delete(e.pointerId);gap=0;held=null};
for(const el of[cv,pad,zone,$('acts')])el.addEventListener('touchstart',e=>e.preventDefault(),{passive:false}); // keep swipes from swallowing the next tap
cv.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0015),.6,3)},{passive:false});
// ---- buttons: small pixel icons
const ICON={beam:['........','......##','##..####','########','########','##..####','......##','........'],bubble:['..####..','.#....#.','#.##...#','#.#....#','#......#','#......#','.#....#.','..####..'],whip:['......##','.....##.','....##..','.##.##..','#..##...','#.......','##......','.######.'],tsunami:['..####..','.######.','###..###','##....##','##......','###...##','########','########'],slash:['...####.','.....###','......##','......##','......##','.....###','...####.','........'],gust:['.....##.','.......#','#######.','........','######..','......#.','####..#.','....##..'],step:['...##...','..####..','.##..##.','##....##','...##...','..####..','.##..##.','##....##'],tornado:['########','.######.','..#####.','..####..','...###..','...##...','....#...','...##...'],fireball:['...#....','...##.#.','.#.###..','.######.','###..##.','##....##','##....##','.######.'],breath:['......#.','...#.##.','.##.####','########','########','.##.####','...#.##.','......#.'],aura:['...#....','.#.##.#.','.####.#.','###.####','##.#.###','##...###','.##.###.','..####..'],sun:['#..##..#','..####..','.######.','########','########','.######.','..####..','#..##..#'],punch:['..####..','.######.','.######.','#######.','#######.','.#####..','.####...','.####...'],jump:['...##...','..####..','.######.','########','...##...','...##...','........','.######.'],boulder:['..####..','.######.','###.####','########','####.###','########','.######.','..####..'],spikes:['.......#','.......#','....#..#','....#.##','.#..#.##','.#.##.##','##.#####','########'],block:['########','#......#','#.####.#','#.####.#','#.####.#','.#.##.#.','..#..#..','...##...'],dash:['........','#..#....','.#..#...','..#..###','..#..###','.#..#...','#..#....','........'],lock:['...##...','...##...','..#..#..','##.##.##','##.##.##','..#..#..','...##...','...##...'],grab:['#.#.#.#.','#.#.#.#.','#######.','#######.','#######.','.#####..','..###...','########'],mountain:['...#....','..###...','..###.#.','.#######','.#######','########','########','########']};
const svg=n=>`<svg viewBox="0 0 8 8" fill="currentColor">${ICON[n].map((r,y)=>[...r].map((c,x)=>c==='#'?`<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`:'').join('')).join('')}</svg>`;
$('acts').innerHTML=[['m1','boulder','Boulder',1],['m2','spikes','Spikes',2],['m3','grab','Grab',3],['m4','mountain','Mountain',4],['dash','dash','Dash','Q'],['lock','lock','Lock','⇧'],['block','block','Block','R-click'],['punch','punch','Punch','Click'],['jump','jump','Jump','Space']].map(([k,i,n,key])=>`<button data-k="${k}" ${k==='m4'?'class="big"':''} aria-label="${n}">${svg(i)}${+key?`<b>${key}</b>`:''}<span>${n}</span><kbd>${key==='⇧'?'Shift':key}</kbd><i class="cd"></i><em></em></button>`).join('');
function setButtons(){ELEMENTS[P.el].powers.forEach((w,k)=>{const b=document.querySelector(`[data-k=m${k+1}]`);b.setAttribute('aria-label',w.name);b.querySelector('svg').outerHTML=svg(w.id);b.querySelector('span').textContent=w.name})}
document.querySelectorAll('#acts button').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}press(b.dataset.k);if(b.dataset.k!=='lock')b.classList.add('down')};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{b.classList.remove('down');release(b.dataset.k)};b.onclick=e=>{if(e.detail===0)press(b.dataset.k)}});
// the ring round a button empties as it cools down; the button pops when it is ready again
const ring=(b,p)=>{p=Math.ceil(clamp(p,0,1)*48)/48;if(b._p===p)return;if(p===0&&b._p>0){b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');setTimeout(()=>b.classList.remove('pop'),450)}b._p=p;b.style.setProperty('--p',p)};
const dashUI=document.querySelector('[data-k=dash] .cd');
const cdUI=[1,2,3,4].map(k=>{const b=document.querySelector(`[data-k=m${k}]`);return[b.querySelector('.cd'),b.querySelector('em')]});
$('els').innerHTML=Object.entries(ELEMENTS).map(([k,E])=>`<button id="e-${k}" aria-pressed="${k==='earth'}">${E.name}<small>${E.sub}</small></button>`).join('');
$('maps').insertAdjacentHTML('beforeend',Object.entries(MAPS).map(([k,m])=>`<button id="map-${k}" aria-pressed="${k==='shrine'}">${m.name}</button>`).join(''));
let botEl='random';const TIPS={earth:'1 Boulder: rolls at them. In the air, lift it and throw it.|2 Spikes: grow taller along a line.|3 Grab: dash in and slam them.|4 Mountain: erupts inside the red circle.',fire:'1 Fireball: fast shot. In the air, fires three.|2 Flames: a flamethrower up close.|3 Power: flames cover you for 10 seconds. You run faster, hit harder and set them on fire.|4 Sun: float up and grow a giant sun, then throw it. Getting hit while it grows pops it.',water:'1 Beam: hold the button to keep it going. It stuns, and you can aim it: with shift lock it follows the dot, without it use your move keys or stick.|2 Bubble: traps them in a floating bubble. It hurts when it pops, and hitting them pops it early.|3 Whip: grabs them from far away and yanks them to you. Jump right after to combo.|4 Tsunami: a giant wave crosses the whole island. A double jump clears it.',air:'1 Blade: a very fast wind slash. In the air, throws two.|2 Gust: blows them far away and sends their shots back.|3 Step: appear behind them with an uppercut. Jump right after to combo.|4 Tornado: chases them, sucks them in, spins them up and throws them.'};
const showTips=()=>{$('tips').innerHTML=TIPS[P.el].split('|').map(t=>`<li>${t}</li>`).join('')};
function pickElement(k){P.el=k;document.querySelectorAll('#els button').forEach(b=>{if(!b.disabled)b.setAttribute('aria-pressed',b.id==='e-'+k)});showTips();
  P.f.play({earth:'spikes',fire:'fireball',water:'bubble',air:'slash'}[k]);const y=P.f.yaw,X=Math.sin(y)*50,Z=Math.cos(y)*50,pal={fire:HEAT,water:AQUA,air:WIND}[k];setTimeout(()=>{if(mode!=='menu')return;if(pal){for(let i=0;i<34;i++)flame(X+rnd(8),76+rnd(8),Z+rnd(8),Math.sin(y)*90+rnd(75),rnd(75),Math.cos(y)*90+rnd(75),4+rnd(2),.35+Math.random()*.35,k==='fire'?120:-60,pal)}else rubble(X*.7,0,Z*.7,26,230,7)},210)}
for(const k in ELEMENTS)$('e-'+k).onclick=()=>pickElement(k);showTips();
const group=(sel,set)=>document.querySelectorAll(sel).forEach((b,i,all)=>b.onclick=()=>{all.forEach((x,k)=>x.setAttribute('aria-pressed',k===i));set(i)});
$('fits').insertAdjacentHTML('beforeend',OUTFITS.map((f,i)=>`<button id="f${i}" aria-label="${f.n}" title="${f.n}" aria-pressed="${!i}"><i style="background:${f.cape}"></i><i style="background:${f.hoodie}"></i></button>`).join(''));
group('#fits button',i=>{outfit=i;P.f.look(outfit,mask)});group('#m0,#m1',i=>{mask=i;P.f.look(outfit,mask)});group('#lvl button',i=>{level=i});group('#mode button',i=>{train=!!i;$('foe').hidden=$('lvl').hidden=train;$('go').textContent=train?'Train':'Fight'});
$('t-cd').onclick=()=>{waits=!waits;$('t-cd').textContent='Cooldowns: '+(waits?'On':'Off');if(!waits)P.cds.fill(0)};$('t-bl').onclick=()=>{dummyBlocks=!dummyBlocks;$('t-bl').textContent='Dummy: '+(dummyBlocks?'Blocks':'Stands')};$('t-re').onclick=startRound;
group('#foe button',i=>{botEl=['random','earth','fire','water','air'][i]});group('#maps button',i=>setMap(Object.keys(MAPS)[i]));setMap('shrine');
$('go').onclick=startMatch;$('again').onclick=startMatch;$('quit').onclick=$('back').onclick=toMenu;
// ---- main loop
// inside a panel the page only hears keys while it has focus, so every press takes it back
const hasMouse=matchMedia('(any-pointer:fine)').matches,refocus=()=>{try{self.focus();if(mode==='fight'&&phase!=='over')cv.focus({preventScroll:true})}catch(e){}};
addEventListener('pointerdown',refocus,true);addEventListener('click',refocus);setInterval(()=>{$('keys').hidden=!(hasMouse&&mode==='fight'&&phase!=='over'&&!document.hasFocus())},250);
function size(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}addEventListener('resize',size);
let T=0,bigSun=0,mid=new THREE.Vector3(),cd=380,fov=48;
function advance(real){let dt=real;if(slow>0){slow-=real;dt*=phase==='ko'?.3:.1}T+=dt;shake*=Math.exp(-real*8);
  if(mode==='fight'){stepPhase(real);readPlayer();think(dt);for(const e of ents)stepEnt(e,dt);separate();stepThings(dt);for(const e of ents)e.f.update(dt);hitsT-=dt;if(hitsT<=0)hits=0;const c=train?hits?`${hits} hit${hits>1?'s':''} · ${Math.round(dealt)} damage`:'':hits>1?hits+' hits':'';if($('combo').textContent!==c)$('combo').textContent=c;
    ents.forEach((e,i)=>{if(e.guard!==e.gs){e.gs=e.guard;$('b'+i).style.transform=`scaleX(${Math.max(0,e.guard)/100})`}});dashUI.style.height=P.dashCd/DASH.cd*100+'%';ring(dashUI.parentNode,P.dashCd/DASH.cd);
    cdUI.forEach(([i,t],k)=>{const c=P.cds[k];i.style.height=c/ELEMENTS[P.el].powers[k].cd*100+'%';ring(t.parentNode,c/ELEMENTS[P.el].powers[k].cd);const s=c>0?String(Math.ceil(c)):'';if(t.textContent!==s){t.textContent=s;t.parentNode.classList.toggle('wait',!!s)}})}
  else{const f=P.f;if(coast){f.yaw+=coast*dt;coast*=Math.exp(-dt*1.1);if(Math.abs(coast)<.05)coast=0}f.set('idle');f.wind=0;f.sink=0;f.speed=0;f.g.position.copy(P.pos);f.update(dt)}
  let n=0;const m=new THREE.Matrix4(),eu=new THREE.Euler();for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.age+=dt;if(b.age>=b.life){bits.splice(i,1);continue}b.v[1]-=b.g*dt;for(let k=0;k<3;k++)b.p[k]+=b.v[k]*dt;if(b.p[1]<2&&hyp(b.p[0],b.p[2])<560){b.p[1]=2;b.v[1]*=-.3;b.v[0]*=.7;b.v[2]*=.7}const s=Math.max(.01,b.size*(1-(b.age/b.life)**2));m.makeRotationFromEuler(eu.set(b.r+b.age*5,b.r,b.age*4)).scale(new THREE.Vector3(s,s,s)).setPosition(b.p[0],b.p[1],b.p[2]);cubes.setMatrixAt(n,m);cubes.setColorAt(n++,b.col)}
  let fn=0;for(let i=flames.length-1;i>=0;i--){const b=flames[i];b.age+=dt;if(b.age>=b.life){flames.splice(i,1);continue}const q=b.age/b.life,dr=Math.exp(-dt*2.2);b.v[0]*=dr;b.v[2]*=dr;b.v[1]=b.v[1]*dr+b.rise*dt;for(let k=0;k<3;k++)b.p[k]+=b.v[k]*dt;if(b.p[1]<3)b.p[1]=3;const s=b.size*(q<.15?.5+q*3.3:1-(q-.15)*.95);m.makeRotationFromEuler(eu.set(b.r+b.age*4,b.r*2,b.age*3)).scale(new THREE.Vector3(s,s,s)).setPosition(b.p[0],b.p[1],b.p[2]);fmesh.setMatrixAt(fn,m);fmesh.setColorAt(fn++,b.pal[Math.min(6,Math.max(0,q*6+b.r*.42-.9|0))])}
  fmesh.count=fn;fmesh.instanceMatrix.needsUpdate=true;fmesh.instanceColor.needsUpdate=true;glow.distance=520+bigSun*4;glow.intensity=glowI*(.85+.15*Math.sin(T*40));glowI*=Math.exp(-real*9);if(glowI<.01)glowI=0;
  cubes.count=n;cubes.instanceMatrix.needsUpdate=true;cubes.instanceColor.needsUpdate=true;
  if(!calm){PT.forEach(([x,y,z,o],i)=>{m.makeRotationFromEuler(eu.set(T+o,o,T*1.3+o)).setPosition(x+Math.sin(T*.8+o)*26,(()=>{const u=(y+T*MAPS[mapKey].rise)%330;return u<0?u+330:u})(),z+Math.cos(T*.6+o)*26);petals.setMatrixAt(i,m)});petals.instanceMatrix.needsUpdate=true;clouds.rotation.y=T*.006}
  aim(real)}
function aim(dt){if(lock&&edge&&mode==='fight'&&document.hasFocus())camA-=edge*2.4*dt;const p=P.pos,j=calm?.25:1,jx=rnd(shake)*j,jy=rnd(shake)*j;
  if(mode==='menu'){const tall=cam.aspect<.85,side=innerWidth>640,d=(side?tall?470:340:730)/zoom,ty=62,off=side?-Math.min(400,innerWidth*.46)/2:0;cam.fov=26*(side&&!tall?1.05:1.15);cam.setViewOffset(innerWidth,innerHeight,off,side?0:innerHeight*.3,innerWidth,innerHeight);camA=0;
    cam.position.set(0,ty+Math.sin(pitch)*d,Math.cos(pitch)*d);cam.lookAt(0,ty,0);see.heroP.value.set(0,1e6,0);mid.set(0,0,0)}
  else{const S=things.find(t=>t.kind==='sun'),sb=S?S.R*(S.go?.8:1):things.some(t=>t.kind==='shell')?SUN.R*.95:things.some(t=>t.kind==='tsunami')?150:things.some(t=>t.kind==='tornado')?130:0;bigSun+=(sb-bigSun)*Math.min(1,dt*3);cam.view&&cam.clearViewOffset();const o=B.pos,d=flat(p,o);lookHold-=dt;if(!lock&&lookHold<=0&&d>30){camA+=wrap(Math.atan2(p.x-o.x,p.z-o.z)+.3-camA)*Math.min(1,dt*2.6*clamp(d/170,.15,1));pitch+=((d<140?.27:.2)-pitch)*Math.min(1,dt*1.5)}
    const hi=Math.max(p.y,Math.min(o.y,420)),want=lock?(cam.aspect<.8?430:330)/zoom:(cam.aspect<.8?520:390)/zoom+Math.min(130,d*.16)+Math.max(0,hi-60)*.55+0;const far=bigSun*(cam.aspect<.8?3.4:2.3);cd+=(want+far-cd)*Math.min(1,dt*4);const k=Math.min(.36,60/Math.max(d,1)+.16),sx=Math.cos(camA)*34,sz=-Math.sin(camA)*34,tx=lock?p.x+sx:p.x+(o.x-p.x)*k,tz=lock?p.z+sz:p.z+(o.z-p.z)*k,ty=lock?84+p.y:70+p.y*.55+Math.max(0,Math.min(o.y,420))*.3+bigSun*.75;mid.x+=(tx-mid.x)*Math.min(1,dt*(lock?22:9));mid.z+=(tz-mid.z)*Math.min(1,dt*(lock?22:9));mid.y+=(ty-mid.y)*Math.min(1,dt*7);
    fov+=((P.f.act?.name==='grab'?58:P.f.state==='run'?53:48)-fov)*Math.min(1,dt*5);cam.fov=fov;cam.position.set(mid.x+Math.sin(camA)*Math.cos(pitch)*cd+jx,mid.y+Math.sin(pitch)*cd+jy,mid.z+Math.cos(camA)*Math.cos(pitch)*cd);cam.lookAt(mid.x+jx,mid.y+jy,mid.z);see.cut.value=330+bigSun*(cam.aspect<.8?3:2);see.camP.value.copy(cam.position);see.heroP.value.set(p.x,p.y+74,p.z)}
  cam.updateProjectionMatrix();sun.position.set(mid.x-340,660,mid.z+310);sun.target.position.set(mid.x,30,mid.z)}
let last=0,paused=false;function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(!paused&&dt>0){advance(dt);R.render(scene,cam)}requestAnimationFrame(frame)}
P.f.look(outfit,mask);B.f.look(2,1);for(const e of ents)reset(e,0,0,0);size();toMenu();$('msg').remove();requestAnimationFrame(frame);
self.game={P,B,setMap,release,train(v){train=v},get things(){return things},flames,pickElement,foeEl(k){botEl=k},press,release,get lock(){return lock},stick,bot,start:startMatch,get phase(){return phase},get things(){return things},wins,skip(){phase='fight';say('')},ai(on){think=on?think0:()=>{}},cam(a,p){camA=a;pitch=p;lookHold=9},tick(t){paused=true;for(let k=Math.round(t*60);k>0;k--)advance(1/60)},draw(){R.render(scene,cam)}};
const think0=think;
}}

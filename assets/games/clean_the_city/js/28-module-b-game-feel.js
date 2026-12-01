/* ===================== MODULE B: game feel & rendering tech ===================== */
(function(){'use strict';
// Module B: wind, juice, day & night, ambience, air distortion, photo mode.
const B={};
{const rm=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 S.b=Object.assign({dn:1,sh:rm?0:1,u:.3},(S.b&&typeof S.b==='object')?S.b:{});
 if(!(S.b.u>=0&&S.b.u<1))S.b.u=.3;}
const bV3=new THREE.Vector3();
function bScr(x,y,z,out){bV3.set(x,y,z).project(camera);out[0]=(bV3.x+1)/2;out[1]=(bV3.y+1)/2;return bV3.z>-1&&bV3.z<1&&out[0]>-.2&&out[0]<1.2&&out[1]>-.2&&out[1]<1.2;}

/* ---------- 1. wind: GPU vertex animation (litter flutter + tree sway) ---------- */
const WU={wT:{value:0},wD:{value:new THREE.Vector4(.94,.34,1,1)}};
const B_WIND=`uniform float wT;uniform vec4 wD;
float bGust(vec2 q){float a=dot(q,wD.xy),b=dot(q,vec2(-wD.y,wD.x));float w=sin(a*.16-wT*.95+sin(b*.05+wT*.21)*2.2)+.45*sin(a*.37-wT*2.1+b*.11);return smoothstep(.25,1.35,w)*wD.z;}
float bHash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
`;
function gustAt(x,z){const d=WU.wD.value,t=WU.wT.value,a=x*d.x+z*d.y,b=-x*d.y+z*d.x;const w=Math.sin(a*.16-t*.95+Math.sin(b*.05+t*.21)*2.2)+.45*Math.sin(a*.37-t*2.1+b*.11);const u=clamp((w-.25)/1.1,0,1);return u*u*(3-2*u)*d.z;}
const B_PV=THREE.ShaderChunk.project_vertex.replace('mvPosition = instanceMatrix * mvPosition;','mvPosition = instanceMatrix * mvPosition;\n\tmvPosition.xyz += bWo;');
const B_WPV=THREE.ShaderChunk.worldpos_vertex.replace('worldPosition = instanceMatrix * worldPosition;','worldPosition = instanceMatrix * worldPosition;\n\t\tworldPosition.xyz += bWo;');
// flat litter: the windward edge lifts and curls, the sheet hops a little, gusts travel across the square
const B_LITTER=`vec3 bWo=vec3(0.0);vBFl=0.0;
#ifdef USE_INSTANCING
{vec3 ip=vec3(instanceMatrix[3]);
float amt=(1.0-smoothstep(.3,.55,ip.y))*(1.0-smoothstep(13.0,24.0,distance(ip.xz,cameraPosition.xz)));
if(amt>0.001){float g=bGust(ip.xz),ph=bHash(ip.xz)*6.2832,isc=length(vec3(instanceMatrix[0]));
vec3 wv=mat3(instanceMatrix)*transformed;float r=length(wv.xz)+1e-4,sd=dot(wv.xz/r,wD.xy);
float fl=sin(wT*(8.0+ph)+ph+sd*2.4);
float lift=g*(.55+.45*fl)*(.65-.35*sd)*r*.45+g*isc*.055*(.6+.4*sin(wT*4.3+ph*3.0));
float calm=.035*r*sin(wT*2.1+ph+sd*1.7)*wD.w;
bWo=(vec3(wD.x,0.0,wD.y)*(g*r*.16*(1.0-sd)+g*isc*.04)+vec3(0.0,max(0.0,lift+calm),0.0))*amt;
vBFl=fl*g*.16*amt;}}
#endif
`;
{const ob=flatMat.onBeforeCompile;
 flatMat.onBeforeCompile=(sh,r)=>{ob(sh,r);sh.uniforms.wT=WU.wT;sh.uniforms.wD=WU.wD;
  sh.vertexShader=B_WIND+'varying float vBFl;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+B_LITTER).replace('#include <project_vertex>',B_PV).replace('#include <worldpos_vertex>',B_WPV);
  sh.fragmentShader='varying float vBFl;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=1.0+vBFl;');};
 flatMat.customProgramCacheKey=()=>'flat-litter-bwind';flatMat.needsUpdate=true;}
// trees and bushes (the only users of VCIC): canopies bend with the gusts, shadows follow
const B_TREE=`vec3 bWo=vec3(0.0);
#ifdef USE_INSTANCING
{vec3 ip=vec3(instanceMatrix[3]);float isc=length(vec3(instanceMatrix[0]));
float h=max(0.0,position.y-1.3)*isc*isc;float g=bGust(ip.xz);float ph=bHash(ip.xz)*6.2832;
vec2 sw=wD.xy*(g*.05+.01)*h+vec2(sin(wT*1.7+ph),cos(wT*1.3+ph*1.7))*(.007+.014*g)*h;
bWo=vec3(sw.x,-dot(sw,sw)*.6,sw.y);}
#endif
`;
function bSway(sh){sh.uniforms.wT=WU.wT;sh.uniforms.wD=WU.wD;sh.vertexShader=B_WIND+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+B_TREE).replace('#include <project_vertex>',B_PV).replace('#include <worldpos_vertex>',B_WPV);}
VCIC.onBeforeCompile=bSway;VCIC.customProgramCacheKey=()=>'b-sway';VCIC.needsUpdate=true;
const bSwayDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});bSwayDepth.onBeforeCompile=bSway;bSwayDepth.customProgramCacheKey=()=>'b-sway-depth';
for(const o of world.children)if(o.isInstancedMesh&&o.material===VCIC)o.customDepthMaterial=bSwayDepth;

/* ---------- 2. post pass: air distortion, shock rings, speed lines, flash, night grade ---------- */
B.post=false;
{const fs=FinalShader.fragmentShader,a1='void main(){vec3 c=tm(vUv);vec3 nb=tm(vUv+vec2(px.x,0.0))+tm(vUv-vec2(px.x,0.0))+tm(vUv+vec2(0.0,px.y))+tm(vUv-vec2(0.0,px.y));',a2='c*=1.0-dot(d,d)*vig;gl_FragColor=vec4(c,1.0);}';
 if(fs.includes(a1)&&fs.includes(a2)){
  Object.assign(FinalShader.uniforms,{bT:{value:0},bSpd:{value:0},bNg:{value:0},bShA:{value:0},bSw:{value:new THREE.Vector4()},bSh:{value:new THREE.Vector4()},bWv:{value:new THREE.Vector4()},bFl:{value:new THREE.Vector4(1,1,1,0)}});
  const fn=`uniform float bT,bSpd,bNg,bShA;uniform vec4 bSw,bSh,bWv,bFl;
vec2 bWarp(vec2 u){vec2 asp=vec2(px.y/px.x,1.0);
if(bWv.w>0.0){vec2 d=(u-bWv.xy)*asp;float L=length(d);float x=(L-bWv.z)*13.0;u-=d/(L+1e-4)/asp*exp(-x*x)*x*bWv.w*.035;}
if(bSw.w!=0.0){vec2 d=(u-bSw.xy)*asp;float f=max(0.0,1.0-length(d)/bSw.z);f*=f;float a=f*bSw.w;float s=sin(a),co=cos(a);d=mat2(co,s,-s,co)*d*(1.0-f*.1*min(1.0,abs(bSw.w)));u=bSw.xy+d/asp;}
if(bShA>0.0){vec2 ab=bSh.zw-bSh.xy;float h=clamp(dot(u-bSh.xy,ab)/max(dot(ab,ab),1e-5),0.0,1.0);vec2 q=(u-bSh.xy-ab*h)*asp;float w=.02+.09*h;float m=(1.0-smoothstep(0.0,w,length(q)))*smoothstep(0.0,.15,h);
 u+=vec2(sin(u.y*170.0+bT*31.0+sin(u.x*90.0)*2.0),cos(u.x*150.0-bT*27.0+sin(u.y*80.0)*2.0))*m*bShA*.0045;}
return u;}
vec3 bPost(vec3 c,vec2 u){
if(bSpd>0.0){vec2 d=(u-.5)*vec2(px.y/px.x,1.0);float r=length(d);float a=atan(d.y,d.x)*7.64;float sg=floor(a);float h=fract(sin(sg*91.7+floor(bT*14.0)*17.3)*43758.5);
 float th=1.0-abs(fract(a)-.5)*2.0;float st=.4+.32*fract(h*7.13);c=mix(c,vec3(1.0),step(.76,h)*smoothstep(.3,.92,th)*smoothstep(st,st+.28,r)*bSpd*.6);}
if(bNg>0.0){float l=dot(c,vec3(.299,.587,.114));c=mix(c,c*vec3(.92,.98,1.1)+vec3(0.0,.008,.024)*(1.0-l),bNg);}
if(bFl.w>0.0)c=mix(c,bFl.rgb,bFl.w);
return c;}
`;
  FinalShader.fragmentShader=fs.replace(a1,fn+'void main(){vec2 uv=bWarp(vUv);vec3 c=tm(uv);vec3 nb=tm(uv+vec2(px.x,0.0))+tm(uv-vec2(px.x,0.0))+tm(uv+vec2(0.0,px.y))+tm(uv-vec2(0.0,px.y));').replace(a2,'c*=1.0-dot(d,d)*vig;c=bPost(c,vUv);gl_FragColor=vec4(c,1.0);}');
  B.post=true;}}

/* ---------- 3. day & night ---------- */
const NIGHT_GLSL=`{float bHz=max(direction.y,0.0);vec3 bNc=mix(vec3(.06,.085,.17),vec3(.014,.024,.07),pow(bHz,.5));
if(bStar>0.5){vec3 sp=direction*230.0;vec3 si=floor(sp);vec3 sf=fract(sp)-.5;float sh=fract(sin(dot(si,vec3(12.9898,78.233,45.164)))*43758.5453);
 float st=step(.9972,sh)*max(0.0,1.0-length(sf)*2.4)*smoothstep(.03,.3,direction.y);st*=.55+.45*sin(bT*(2.0+sh*3.0)+sh*400.0);bNc+=vec3(.9,.95,1.0)*st*1.5;}
float bMd=dot(direction,bMoon);
bNc+=vec3(1.0,.96,.86)*smoothstep(.9994,.99965,bMd)*1.3+vec3(.5,.62,1.0)*(pow(max(bMd,0.0),350.0)*.35+pow(max(bMd,0.0),12.0)*.05);
retColor=mix(retColor,bNc,bNight);}
`;
function bPatchSky(m){if(!m||!m.fragmentShader||!m.fragmentShader.includes('gl_FragColor = vec4( retColor, 1.0 );'))return false;
 m.uniforms.bNight={value:0};m.uniforms.bMoon={value:new THREE.Vector3(0,1,0)};m.uniforms.bT={value:0};m.uniforms.bStar={value:1};
 m.fragmentShader='uniform float bNight,bT,bStar;uniform vec3 bMoon;\n'+m.fragmentShader.replace('gl_FragColor = vec4( retColor, 1.0 );',NIGHT_GLSL+'gl_FragColor = vec4( retColor, 1.0 );');m.needsUpdate=true;return true;}
const skyNight=sky?bPatchSky(sky.material):false;
// keyframes by sun elevation (degrees); the first column is the original afternoon look
const KE=[28,14,6,1,-3,-8,-14];
const KC=a=>a.map(h=>lin(h));
const DK={lC:KC(['#ffeed6','#ffd9ab','#ffbf84','#ff9a5a','#b4c6ff','#a9c1ff','#a9c1ff']),lI:[2.6,2.4,1.75,.7,0,.55,.85],
 hS:KC(['#cfe6ff','#f0e2d6','#ffd2b0','#e8a994','#8f90cc','#7088d0','#6a84d0']),hG:KC(['#8a7a62','#8a7660','#7a5e50','#5e4a52','#403e5c','#34385e','#303658']),hI:[.3,.3,.32,.36,.48,.66,.76],
 fog:KC(['#cddfe8','#efdcc8','#f4c9a6','#d9a28e','#6a6c9a','#3a4670','#2e3a60']),
 cR:[1.7,1.75,1.8,1.45,.62,.3,.2],cG:[1.66,1.6,1.32,.88,.52,.33,.23],cB:[1.6,1.45,1.02,.78,.72,.5,.38],
 ex:[.6,.6,.61,.64,.7,.8,.84],ray:[1.25,1.4,1.9,2.6,3,3,3],tur:[4.2,4.8,6,7.5,8,8,8],mie:[.004,.0045,.0055,.0065,.007,.007,.007],
 nt:[0,0,0,0,.55,.92,1],lamp:[0,0,0,.6,1,1,1],win:[0,0,0,.35,.8,1,1],ng:[0,0,0,0,.35,.75,1],gnd:[1,.95,.8,.5,.22,.1,.08],emb:[.6,.6,.6,.8,1.2,1.5,1.5]};
function kIdx(e){const L=KE.length-1;if(e>=KE[0])return 0;if(e<=KE[L])return L;for(let i=0;i<L;i++)if(e>KE[i+1]){const t=(KE[i]-e)/(KE[i]-KE[i+1]);return i+t*t*(3-2*t);}return L;}
const kN=(a,f)=>{const i=Math.min(a.length-2,Math.floor(f)),t=f-i;return a[i]+(a[i+1]-a[i])*t;};
const kC=(a,f,o)=>{const i=Math.min(a.length-2,Math.floor(f)),t=f-i;return o.copy(a[i]).lerp(a[i+1],t);};
const U_DES=.38701,DAY_RATE=.777/540;   // about 9 minutes per full day (nights run faster)
const elevOf=u=>4+46*Math.sin(TAU*u);
const DN={u:S.b.dn?S.b.u:.38701,e:34,f:0,exp:.6,lamp:0,win:0,ng:0,key:'day',envT:-99,ff:false,lastPh:'',phT:0};
const SUNV=new THREE.Vector3(),MOONV=new THREE.Vector3(),LDIR=new THREE.Vector3();
// environment lighting: re-rendered rarely, in 3 degree steps, only around dusk and dawn
const ENV_DAY=scene.environment;let pmG=null,envScene=null,envSky=null,envGnd=null,envRT=null;const GND0=lin('#7d776c');
if(sky&&skyNight&&THREE.Sky){try{pmG=new THREE.PMREMGenerator(renderer);envScene=new THREE.Scene();envSky=new THREE.Sky();envSky.scale.setScalar(80);bPatchSky(envSky.material);envSky.material.uniforms.bStar.value=0;envScene.add(envSky);
 envGnd=new THREE.Mesh(new THREE.CircleGeometry(70,32),new THREE.MeshBasicMaterial({color:GND0.clone()}));envGnd.rotation.x=-PI/2;envGnd.position.y=-3;envScene.add(envGnd);}catch(e){pmG=null;}}
function envSet(key,f){DN.key=key;if(!pmG)return;
 if(key==='day'&&!B.envOv){scene.environment=ENV_DAY;if(envRT){envRT.dispose();envRT=null;}return;}
 const U=envSky.material.uniforms,V=sky.material.uniforms;for(const k of['turbidity','rayleigh','mieCoefficient','mieDirectionalG'])U[k].value=V[k].value;U.sunPosition.value.copy(V.sunPosition.value);U.bNight.value=V.bNight.value;U.bMoon.value.copy(V.bMoon.value);
 envGnd.material.color.copy(GND0).multiplyScalar(kN(DK.gnd,f));
 const rt=pmG.fromScene(envScene,.035);scene.environment=rt.texture;if(envRT)envRT.dispose();envRT=rt;}
if(pmG){try{const t=pmG.fromScene(envScene,.035);t.dispose();}catch(e){pmG=null;}}   // warm up the shaders while loading
// lit windows at night: every bay-floor quad of the facades gets its own random value
const WINU={value:0};
for(const o of world.children)if(o.isMesh&&o.material===facade&&o.geometry.attributes.position){const g=o.geometry,n=g.attributes.position.count,a=new Float32Array(n),sd=o.castShadow?1:2;for(let q=0;q<n;q+=6){const h=hash2(q/6,sd,77);for(let k=q;k<q+6&&k<n;k++)a[k]=h;}g.setAttribute('bWin',new THREE.BufferAttribute(a,1));}
facade.onBeforeCompile=sh=>{sh.uniforms.bWinOn=WINU;
 sh.vertexShader='attribute float bWin;varying float vBWin;varying float vBY;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBWin=bWin;vBY=transformed.y;');
 sh.fragmentShader='uniform float bWinOn;varying float vBWin;varying float vBY;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
#ifdef USE_ROUGHNESSMAP
if(bWinOn>0.001){float bGl=1.0-smoothstep(.07,.16,texelRoughness.g);if(bGl>0.0){float sh=1.0-step(3.62,vBY);float lit=step(.4,fract(vBWin*7.31+.13));
 vec3 wc=mix(vec3(1.0,.6,.28),vec3(1.0,.84,.55),fract(vBWin*13.7));wc=mix(wc,vec3(.55,.75,1.0),step(.88,fract(vBWin*3.3)));
 totalEmissiveRadiance+=bGl*bWinOn*(sh*(diffuseColor.rgb*1.5+vec3(.25,.18,.08))+(1.0-sh)*lit*wc*(.75+.6*fract(vBWin*29.0)));}}
#endif`);};
facade.customProgramCacheKey=()=>'b-facade';facade.needsUpdate=true;
// street lamps: glowing bulbs, soft halos and fake light pools on the ground (no real lights)
const LU={value:0};
const bLampIM=world.children.find(o=>o.isInstancedMesh&&o.geometry===PG.lamp);
if(bLampIM){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});
 m.onBeforeCompile=sh=>{sh.uniforms.bLamp=LU;sh.fragmentShader='uniform float bLamp;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance+=step(.6,vColor.g)*bLamp*vec3(5.0,3.8,2.1);\n#endif');};
 m.customProgramCacheKey=()=>'b-lamp';bLampIM.material=m;}
let bPools=null,bHalos=null;
{const LP=PROPS.lamp.map(l=>{const th=l.ry+PI;return[l.x+Math.sin(th)*.8,(l.y||0)+4.42,l.z+Math.cos(th)*.8];});
 if(LP.length){const pos=[],uv=[],idx=[],R=5;LP.forEach(([x,y,z],k)=>{const gy=CURB+.06;pos.push(x-R,gy,z-R,x+R,gy,z-R,x+R,gy,z+R,x-R,gy,z+R);uv.push(0,0,1,0,1,1,0,1);const b=k*4;idx.push(b,b+2,b+1,b,b+3,b+2);});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();
  bPools=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{bOn:LU,bCol:{value:new THREE.Color(.95,.62,.3)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,
   vertexShader:'varying vec2 vU;varying float vF;void main(){vU=uv*2.0-1.0;vec4 mv=modelViewMatrix*vec4(position,1.0);vF=1.0-smoothstep(70.0,170.0,-mv.z);gl_Position=projectionMatrix*mv;}',
   fragmentShader:'uniform float bOn;uniform vec3 bCol;varying vec2 vU;varying float vF;void main(){float r2=dot(vU,vU);float a=max(0.0,1.0-r2);a=a*(.35+.65*a*a);gl_FragColor=vec4(bCol*a*bOn*vF,1.0);}'}));
  bPools.renderOrder=2;bPools.frustumCulled=false;bPools.visible=false;world.add(bPools);
  const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(LP.flatMap(p=>[p[0],p[1]-.06,p[2]]),3));
  bHalos=new THREE.Points(hg,new THREE.ShaderMaterial({uniforms:{bOn:LU,scale:pMat.uniforms.scale},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   vertexShader:'uniform float scale;varying float vF;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=2.8*scale/max(.6,-mv.z);vF=1.0-smoothstep(80.0,180.0,-mv.z);gl_Position=projectionMatrix*mv;}',
   fragmentShader:'uniform float bOn;varying float vF;void main(){vec2 d=gl_PointCoord-.5;float r2=dot(d,d)*4.0;float a=(exp(-r2*5.0)*.55+exp(-r2*45.0)*1.3)*bOn*vF;if(a<.004)discard;gl_FragColor=vec4(vec3(1.0,.78,.48)*a,1.0);}'}));
  bHalos.renderOrder=9;bHalos.frustumCulled=false;bHalos.visible=false;world.add(bHalos);}}
const bPh=e=>e>8?'day':e>-1?'dusk':e>-6?'blue':'night';
function dnStep(dt){
 const ff=!!(keys.KeyT&&playing&&!shopOpen&&S.b.dn);DN.ff=ff;
 if(S.b.dn){const e0=elevOf(DN.u),k=e0<-4?2.2:e0<0?1.5:1;DN.u=(DN.u+dt*DAY_RATE*k*(ff?45:1))%1;}
 else{let d=U_DES-DN.u;if(d>.5)d-=1;if(d<-.5)d+=1;const st=Math.max(DAY_RATE*60*dt,0);DN.u=Math.abs(d)<=st?U_DES:(DN.u+Math.sign(d)*st+1)%1;}
 S.b.u=DN.u;
 const u=DN.u,e=elevOf(u),az=212+(u-U_DES)*360,f=kIdx(e);DN.e=e;DN.f=f;
 SUNV.setFromSphericalCoords(1,(90-e)*PI/180,az*PI/180);
 const me=22+.8*clamp(-e-3,0,40);MOONV.setFromSphericalCoords(1,(90-me)*PI/180,(az+180)*PI/180);
 if(e>-3)LDIR.setFromSphericalCoords(1,(90-Math.max(e,9))*PI/180,az*PI/180);else LDIR.copy(MOONV);
 sunDir.copy(LDIR);sun.position.set(P.x+LDIR.x*90,LDIR.y*90,P.z+LDIR.z*90);
 sun.intensity=kN(DK.lI,f);kC(DK.lC,f,sun.color);
 kC(DK.hS,f,hemi.color);kC(DK.hG,f,hemi.groundColor);hemi.intensity=kN(DK.hI,f);
 kC(DK.fog,f,scene.fog.color);if(scene.background&&scene.background.isColor)scene.background.copy(scene.fog.color);
 if(cloudMat)cloudMat.uniforms.col.value.set(kN(DK.cR,f),kN(DK.cG,f),kN(DK.cB,f));
 if(sky){const U=sky.material.uniforms;U.sunPosition.value.copy(SUNV);U.rayleigh.value=kN(DK.ray,f);U.turbidity.value=kN(DK.tur,f);U.mieCoefficient.value=kN(DK.mie,f);
  if(U.bNight){U.bNight.value=kN(DK.nt,f);U.bMoon.value.copy(MOONV);U.bT.value=time%1000;}}
 DN.exp=kN(DK.ex,f);DN.ng=kN(DK.ng,f);DN.lamp=kN(DK.lamp,f);DN.win=kN(DK.win,f);
 LU.value=DN.lamp;WINU.value=DN.win;if(bPools){const on=DN.lamp>.01;bPools.visible=on;bHalos.visible=on;}
 if(station.emblem)station.emblem.material.emissiveIntensity=kN(DK.emb,f);
 const key=e>=28?'day':String(Math.round(clamp(e,-14,28)/3));
 if(key!==DN.key&&pmG){const now=performance.now()/1000;if(now-DN.envT>(ff||!S.b.dn?.35:4)){DN.envT=now;envSet(key,f);}}
 // short sky-change notes
 const ph=bPh(e);if(ph!==DN.lastPh){if(DN.lastPh&&S.b.dn&&playing)skyNote(ph);DN.lastPh=ph;}}
function clockOf(u){const v=((u+.0139)%1+1)%1;const h=v<.528?6+v/.528*13:19+(v-.528)/.472*11;return h%24;}
function clockTxt(u){const h=clockOf(u);let hh=Math.floor(h),mm=Math.floor((h-hh)*60/5)*5;const ap=hh>=12?'PM':'AM';hh=hh%12||12;return hh+':'+String(mm).padStart(2,'0')+' '+ap;}

/* ---------- 4. juice: shake, FOV punch, hit-stop, speed lines, distortion, coins ---------- */
const J={tr:0,fx:0,fv:0,spdF:0,lines:0,rx:0,ry:0,rz:0,on:false,fovD:0,hs:0,hsCd:0,ms:S.ms,fz:frenzy,sold:0,dumpSum:0,dumpIdle:0,roll:0,rollT:0,hot:false,dumpOn:false,bigCd:0,
 sw:{t:9,dur:.5,c:[.5,.5],r:.1,s:0},sh:{t:9,dur:.5,a:[.5,.5],b:[.5,.5]},wv:{t:9,dur:.7,c:[.5,.5],s:0},fl:{t:9,dur:.18,a:0,r:1,g:1,b:1}};
const trauma=a=>{if(S.b.sh)J.tr=Math.min(1,J.tr+a);};
const fovKick=d=>{if(S.b.sh)J.fv+=d*16;};
function shock(x,y,z,s){if(x===undefined||!bScr(x,y,z,J.wv.c)){J.wv.c[0]=.5;J.wv.c[1]=.5;}J.wv.t=0;J.wv.s=s||1;}
function flash(a,col){J.fl.t=0;J.fl.a=a;tmpC.set(col||'#ffffff');J.fl.r=tmpC.r;J.fl.g=tmpC.g;J.fl.b=tmpC.b;}
// hit-stop: a brief near-freeze of the simulation on huge grabs (mouse look stays live)
{const base=update;update=function(dt){let k=1;if(J.hs>0){J.hs-=dt;k=J.hs>.12?.07:lerp(1,.07,clamp(J.hs/.12,0,1));}base(dt*k);};}
function hitStop(){if(J.hsCd>0)return;J.hs=.2;J.hsCd=3;flash(.16);}
// gold coins that burst out of the bins when you dump
const CN=90,coins=[],coinGeo=new THREE.CylinderGeometry(.11,.11,.024,14,1);
const coinIM=new THREE.InstancedMesh(coinGeo,new THREE.MeshStandardMaterial({color:lin('#ffc93a'),metalness:.85,roughness:.3,emissive:lin('#8a5200'),emissiveIntensity:.45,envMapIntensity:1.4}),CN);
coinIM.frustumCulled=false;coinIM.visible=false;coinIM.count=0;coinIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(coinIM);
function spawnCoin(x,y,z,vx,vy,vz,life){if(coins.length>=CN)coins.shift();coins.push({x,y,z,vx,vy,vz,rx:rnd(0,6),ry:rnd(0,6),wx:rnd(-14,14),wy:rnd(-9,9),life:life||rnd(1.4,2),max:0,s:rnd(.85,1.15)});coins[coins.length-1].max=coins[coins.length-1].life;}
function binCoins(b,n){const bin=station.bins[b];if(!bin)return;const bx=bin.position.x,bz=bin.position.z;for(let k=0;k<n;k++){const a=rnd(-PI*.85,-PI*.15),s=rnd(1.2,3.2);spawnCoin(bx+rnd(-.5,.5),CURB+1.75,bz+rnd(-.3,.3),Math.cos(a)*s,rnd(4.2,6.8),-Math.sin(a)*s+.6);}}
function coinShower(n){const f=fwd();for(let k=0;k<n;k++){const a=rnd(0,TAU),r=rnd(.8,4.5);spawnCoin(P.x+f[0]*2.5+Math.cos(a)*r,P.y+rnd(5,9),P.z+f[1]*2.5+Math.sin(a)*r,rnd(-.5,.5),rnd(-2,0),rnd(-.5,.5),rnd(2.2,3));}}
function updCoins(dt){for(let q=coins.length-1;q>=0;q--){const c=coins[q];c.life-=dt;if(c.life<=0){coins.splice(q,1);continue;}
 c.vy-=14*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;c.rx+=c.wx*dt;c.ry+=c.wy*dt;const gy=hAt(c.x,c.z)+.014;
 if(c.y<gy){c.y=gy;if(c.vy<-1.2){c.vy*=-.42;c.vx*=.7;c.vz*=.7;c.wx*=.6;if(Math.random()<.25&&Math.hypot(c.x-P.x,c.z-P.z)<14)tone(rnd(2400,3200),.05,'sine',.012);}else{c.vy=0;c.vx*=1-dt*6;c.vz*=1-dt*6;c.wx*=1-dt*8;c.wy*=1-dt*8;c.rx=lerp(c.rx,Math.round(c.rx/PI)*PI+PI/2,dt*8);}}}}
function drawCoins(){coinIM.visible=coins.length>0;if(!coins.length)return;for(let q=0;q<coins.length;q++){const c=coins[q],sc=c.s*Math.min(1,c.life/.3);dm.position.set(c.x,c.y,c.z);dm.rotation.set(c.rx,c.ry,0);dm.scale.setScalar(sc);dm.updateMatrix();coinIM.setMatrixAt(q,dm.matrix);}coinIM.count=coins.length;coinIM.instanceMatrix.needsUpdate=true;}
// vortex: dust that spirals into a vacuum
const SWP=[];
function spawnSwirl(cx,cy,cz,R,n){for(let k=0;k<n&&parts.length<PMAX;k++){const a=rnd(0,TAU),r=R*rnd(.75,1.3);addP(cx+Math.cos(a)*r,cy+rnd(.03,.2),cz+Math.sin(a)*r,0,0,0,rnd(.35,.6),rnd(.035,.075),k%3?'#ffffff':'#cfe9ff',0,0);SWP.push({p:parts[parts.length-1],cx,cy,cz,a,r,w:rnd(8,12),y:0});}}
function updSwirl(dt){for(let q=SWP.length-1;q>=0;q--){const s=SWP[q],p=s.p;if(p.life<=0){SWP[q]=SWP[SWP.length-1];SWP.pop();continue;}s.r*=1-dt*3.4;s.a+=dt*s.w*(1+.5/(s.r+.25));s.y+=dt*(.6+1.5/(s.r+.4));p.x=s.cx+Math.cos(s.a)*s.r;p.z=s.cz+Math.sin(s.a)*s.r;p.y=s.cy+.05+s.y*.25;p.vx=p.vy=p.vz=0;}}
// wind-blown specks in strong gusts
const LEAF=[],LEAFC=['#e76f51','#e9c46a','#9c4a2a','#f4f3ee','#c9b994'];
function updLeaves(dt){const g=gustAt(P.x,P.z),d=WU.wD.value;
 if(g>.45&&LEAF.length<26&&parts.length<PMAX&&Math.random()<dt*g*9){const a=rnd(-1,1),dd=rnd(4,12);const x=P.x-d.x*dd+(-d.y)*a*7,z=P.z-d.y*dd+d.x*a*7;addP(x,hAt(x,z)+rnd(.05,1.4),z,0,0,0,rnd(1.6,2.6),rnd(.04,.07),LEAFC[(Math.random()*5)|0],0,0);LEAF.push({p:parts[parts.length-1],ph:rnd(0,6)});}
 for(let q=LEAF.length-1;q>=0;q--){const l=LEAF[q],p=l.p;if(p.life<=0){LEAF[q]=LEAF[LEAF.length-1];LEAF.pop();continue;}const gg=.4+gustAt(p.x,p.z);p.vx=d.x*4.2*gg+Math.sin(time*5+l.ph)*.6;p.vz=d.y*4.2*gg+Math.cos(time*4+l.ph)*.6;p.vy=Math.sin(time*3+l.ph)*.5+(p.y<.15?.6:-.05);}}

/* ---------- 5. sound: per-type pickups, dump, ambience bed, adaptive music ---------- */
const PKT={};
const PKS=[
 r=>noise(.07,2600*r,4800*r,1.4,.032,'bandpass'),                                                                 // paper rustle
 r=>{tone(2650*r,.09,'sine',.034);tone(3950*r,.06,'sine',.018);tone(1290*r,.05,'triangle',.016);},              // can clink
 r=>{tone(1720*r,.17,'sine',.036,1.01);tone(3440*r,.1,'sine',.014);noise(.03,5000,6000,4,.012);},               // bottle glass
 r=>{noise(.05,1500*r,900,2,.035);tone(540*r,.05,'triangle',.026,.8);},                                           // paper cup
 r=>{tone(150*r,.12,'sine',.07,.6);noise(.09,700,260,1,.05,'lowpass');},                                          // pizza box thud
 r=>{noise(.16,2300*r,3600,3,.03);tone(95*r,.13,'sine',.06,.7);},                                                 // trash bag
 r=>tone(250*r,.15,'sine',.05,1.65),                                                                              // ball boing
 r=>{noise(.12,900*r,240,1.5,.05,'lowpass');tone(210*r,.08,'triangle',.02,.5);},                                  // banana squish
 r=>{tone(112*r,.16,'sine',.08,.55);noise(.11,520,190,1,.06,'lowpass');},                                         // cardboard box
 r=>{noise(.08,1800*r,900,1.5,.04);tone(185*r,.08,'sine',.04,.6);}];                                              // takeout
function pkSound(t){const n=performance.now();if(n-(PKT[t]||0)<60||n-(PKT.g||0)<16)return;PKT[t]=n;PKT.g=n;const f=PKS[t]||PKS[0];f(rnd(.9,1.12));}
function kaChing(n){tone(1568,.1,'square',.035);tone(2093,.32,'triangle',.11,1,.06);tone(2637,.42,'sine',.08,1,.12);tone(3136,.5,'sine',.05,1,.18);noise(.45,6500,9000,1,.04,'highpass',.06);if(n>1)tone(1046,.2,'triangle',.06,1,0);}
const AU={ok:false};
const mf=m=>440*2**((m-69)/12);
const CHORDS=[[48,52,55],[45,48,52],[45,48,53],[43,47,50]];
function auInit(){if(AU.ok||!AC||!master)return;AU.ok=true;try{
 const sr=AC.sampleRate,len=sr*4,bb=AC.createBuffer(1,len,sr),d=bb.getChannelData(0);let l=0;for(let i=0;i<len;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l;}const dr=(d[len-1]-d[0])/len;let mx=0;for(let i=0;i<len;i++){d[i]-=dr*i;mx=Math.max(mx,Math.abs(d[i]));}for(let i=0;i<len;i++)d[i]/=mx||1;AU.brown=bb;
 const G=v=>{const g=AC.createGain();g.gain.value=v;return g;};
 AU.amb=G(0);AU.amb.connect(master);AU.mus=G(0);AU.mus.connect(master);
 const tr=AC.createBufferSource();tr.buffer=bb;tr.loop=true;const tf=AC.createBiquadFilter();tf.type='lowpass';tf.frequency.value=300;AU.trG=G(0);tr.connect(tf);tf.connect(AU.trG);AU.trG.connect(AU.amb);tr.start();
 const wn=AC.createBufferSource();wn.buffer=noiseBuf;wn.loop=true;AU.wF=AC.createBiquadFilter();AU.wF.type='bandpass';AU.wF.frequency.value=450;AU.wF.Q.value=.7;AU.wG=G(0);wn.connect(AU.wF);AU.wF.connect(AU.wG);AU.wG.connect(AU.amb);wn.start();
 AU.cr=[[4650,-.55,.67],[5230,.6,.83]].map(([f,pan,per])=>{const o=AC.createOscillator();o.frequency.value=f;const g=G(0);o.connect(g);let out=g;if(AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=pan;g.connect(p);out=p;}out.connect(AU.amb);o.start();return{g,per,next:0};});
 AU.padF=AC.createBiquadFilter();AU.padF.type='lowpass';AU.padF.frequency.value=700;AU.padG=G(0);AU.padF.connect(AU.padG);AU.padG.connect(AU.mus);
 AU.pad=CHORDS[0].map(m=>{const o1=AC.createOscillator(),o2=AC.createOscillator();o1.type='triangle';o2.type='sawtooth';o1.frequency.value=o2.frequency.value=mf(m);o2.detune.value=8;const g2=G(.18);o1.connect(AU.padF);o2.connect(g2);g2.connect(AU.padF);o1.start();o2.start();return[o1,o2];});
 AU.arpG=G(0);AU.arpG.connect(AU.mus);AU.percG=G(0);AU.percG.connect(AU.mus);AU.lowG=G(0);AU.lowG.connect(AU.mus);
 AU.step=0;AU.nextT=AC.currentTime+.2;AU.birdT=AC.currentTime+2;AU.carT=AC.currentTime+3;AU.int=0;AU.updT=0;AU.chord=-1;}catch(e){AU.ok=false;AU.dead=true;}}
function auPan(v){if(!AC.createStereoPanner)return null;const p=AC.createStereoPanner();p.pan.value=v;return p;}
function auBird(t,vol){const n=2+(Math.random()*4|0),f0=rnd(2500,4300),pan=auPan(rnd(-.85,.85)),sp=rnd(.07,.12),kind=Math.random();for(let k=0;k<n;k++){const o=AC.createOscillator(),g=AC.createGain(),t0=t+k*sp,f=f0*rnd(.92,1.08);o.type='sine';
 if(kind<.5){o.frequency.setValueAtTime(f,t0);o.frequency.exponentialRampToValueAtTime(f*1.3,t0+.055);}else{o.frequency.setValueAtTime(f*1.15,t0);o.frequency.exponentialRampToValueAtTime(f*.82,t0+.08);}
 g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(vol,t0+.012);g.gain.exponentialRampToValueAtTime(.0001,t0+.075);o.connect(g);if(pan){g.connect(pan);}else g.connect(AU.amb);o.start(t0);o.stop(t0+.09);}if(pan)pan.connect(AU.amb);}
function auCar(t,vol){const s=AC.createBufferSource();s.buffer=AU.brown;s.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=.9;f.frequency.setValueAtTime(330,t);f.frequency.linearRampToValueAtTime(640,t+1.7);f.frequency.linearRampToValueAtTime(380,t+3.6);
 const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+1.6);g.gain.exponentialRampToValueAtTime(.0001,t+3.6);const p=auPan(Math.random()<.5?-.9:.9);s.connect(f);f.connect(g);
 if(p){p.pan.setValueAtTime(p.pan.value,t);p.pan.linearRampToValueAtTime(-p.pan.value,t+3.6);g.connect(p);p.connect(AU.amb);}else g.connect(AU.amb);s.start(t,Math.random()*3);s.stop(t+3.7);}
function auNote(t,f,dur,vol,type,dest,slide){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(f*slide,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+.02);}
function auHat(t,vol){const s=AC.createBufferSource();s.buffer=noiseBuf;const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=7200;const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+.04);s.connect(f);f.connect(g);g.connect(AU.percG);s.start(t,Math.random()*.5);s.stop(t+.05);}
const ARP=[0,1,2,1,2,3,2,1];
function auTick(active){if(!AU.ok){if(AC&&!AU.dead)auInit();if(!AU.ok)return;}
 const t=AC.currentTime,e=DN.e,dayF=clamp((e+2)/10,0,1),nightF=clamp((-e-2)/8,0,1);
 if(t-AU.updT>.1){AU.updT=t;const g=gustAt(P.x,P.z);
  AU.amb.gain.setTargetAtTime(S.mute?0:active?1:.55,t,.4);
  AU.trG.gain.setTargetAtTime(.05*(.35+.65*dayF),t,.8);
  AU.wG.gain.setTargetAtTime(.01+g*.05,t,.35);AU.wF.frequency.setTargetAtTime(340+g*650,t,.35);
  const tgt=active?Math.min(1,clamp(combo/35,0,1)*.75+(frenzy>0?1:0)):0;AU.int+=(tgt-AU.int)*(tgt>AU.int?.06:.014);const I=AU.int;
  AU.mus.gain.setTargetAtTime(S.mute?0:1,t,.3);
  AU.padG.gain.setTargetAtTime(.045*clamp(I*2.2,0,1),t,.5);AU.padF.frequency.setTargetAtTime(500+I*1400,t,.5);
  AU.arpG.gain.setTargetAtTime(.05*clamp((I-.3)*3,0,1),t,.3);AU.percG.gain.setTargetAtTime(.06*clamp((I-.55)*3,0,1),t,.3);AU.lowG.gain.setTargetAtTime(frenzy>0&&active?.09:0,t,.2);}
 if(S.mute)return;
 if(dayF>.2&&t>AU.birdT){auBird(t+.05,.012+.012*dayF);AU.birdT=t+rnd(1.6,5.5)/dayF;}
 if(t>AU.carT){auCar(t+.05,.03*(.35+.65*dayF));AU.carT=t+rnd(5,12)*(1.5-dayF*.5);}
 for(const c of AU.cr){if(nightF<.12){c.next=0;continue;}if(c.next<t)c.next=t+rnd(.1,.5);while(c.next<t+.25){const v=.011*nightF;for(let p=0;p<3;p++){const t0=c.next+p*.048;c.g.gain.setValueAtTime(0,t0);c.g.gain.linearRampToValueAtTime(v,t0+.008);c.g.gain.linearRampToValueAtTime(0,t0+.03);}c.next+=c.per*rnd(.9,1.2);}}
 if(AU.int>.04){const st=60/104/2;if(AU.nextT<t)AU.nextT=t+.05;while(AU.nextT<t+.15){const s=AU.step,ch=Math.floor(s/16)%4,T=AU.nextT,cd=CHORDS[ch];
   if(ch!==AU.chord){AU.chord=ch;AU.pad.forEach((pp,k)=>{const fq=mf(cd[k]);pp[0].frequency.setTargetAtTime(fq,T,.12);pp[1].frequency.setTargetAtTime(fq,T,.12);});}
   if(AU.int>.3){const n=ARP[s%8],m=n<3?cd[n]+24:cd[0]+36;auNote(T,mf(m),.24,.6,'triangle',AU.arpG);}
   if(AU.int>.55)auHat(T,s%2?.5:.22);
   if(frenzy>0&&s%2===0){auNote(T,120,.16,.9,'sine',AU.lowG,.38);if(s%8===0||s%8===4)auNote(T,mf(cd[0]-12),.26,.5,'triangle',AU.lowG);}
   AU.step++;AU.nextT+=st;}}else AU.nextT=0;}

/* ---------- hooks ---------- */
HOOK.collect.push((i,owner,val)=>{if(owner!==P)return;pkSound(sty[i]);if(sgold[i]){trauma(.14);fovKick(1.2);}});
HOOK.pick.push((n,cx,cz,R,id)=>{if(!n)return;const cy=hAt(cx,cz);
 if(n>=6){trauma(Math.min(.3,.03+n/240));fovKick(-Math.min(2.6,.4+n/26));}
 const vac=id==='backvac'||id==='megavac'||id==='sweeper';
 if(vac){spawnSwirl(cx,cy,cz,R,Math.min(36,10+n));if(bScr(cx,cy+.1,cz,J.sw.c)){const dd=Math.max(.6,camera.position.distanceTo(bV3.set(cx,cy,cz)));J.sw.r=clamp(R*1.6/(dd*2*Math.tan(camera.fov*PI/360)),.06,.5);J.sw.t=0;J.sw.s=id==='backvac'?2.2:2.8;}}
 else if(id==='blower'){if(bScr(MK.tip.x,MK.tip.y,MK.tip.z,J.sh.a)&&bScr(cx,cy+.1,cz,J.sh.b))J.sh.t=0;}
 if(n>=28&&J.bigCd<=0){J.bigCd=1.2;shock(cx,cy+.1,cz,.8);tone(90,.25,'sine',.12,.5);if(P.spd<2.5)hitStop();}});
HOOK.sell.push((v,kind)=>{if(kind!=='sell')return;J.sold++;J.dumpSum+=v;J.dumpIdle=.7;});
HOOK.update.push(dt=>{
 J.bigCd-=dt;
 if(J.sold){let b=0;for(let k=1;k<3;k++)if(station.bounce[k]>station.bounce[b])b=k;binCoins(b,Math.min(3,J.sold)+(Math.random()<.5?1:0));if(J.dumpSum>0)trauma(.025);J.sold=0;}
 if(J.dumpSum>0){if(!J.dumpOn){J.dumpOn=true;J.roll=0;fovKick(1.5);tone(320,.18,'triangle',.05,1.6);}J.dumpIdle-=dt;if(J.dumpIdle<=0)dumpFinale();}
 if(S.ms>J.ms){J.ms=S.ms;trauma(.6);fovKick(5);shock(undefined,0,0,1.3);flash(.22,'#fff6d0');coinShower(45);}
 if(frenzy>0&&J.fz<=0){trauma(.45);fovKick(6);shock(undefined,0,0,1.1);flash(.2,'#ffd6f0');}J.fz=frenzy;
 updCoins(dt);updSwirl(dt);updLeaves(dt);});
function dumpFinale(){const sum=J.dumpSum;J.dumpSum=0;J.dumpOn=false;J.rollT=1.3;J.roll=sum;
 kaChing(sum>0?2:1);trauma(.35);fovKick(4);const b=station.bins[1];shock(b.position.x,1.2,b.position.z,1.1);for(let k=0;k<3;k++)binCoins(k,5);
 const el=$('b-roll');if(el){el.textContent='+'+fmt(sum);el.classList.remove('b-pop');void el.offsetWidth;el.classList.add('b-pop');}bump('coinPill');uiBurst($('coinPill'));}
let bLastNow=performance.now();const EL={pause:$('pause'),win:$('win')};
HOOK.visuals.push(dt=>{
 const now=performance.now(),rdt=Math.min(.1,(now-bLastNow)/1000);bLastNow=now;
 WU.wT.value=B.wT!=null?B.wT:time%3600;{const w=WU.wD.value,a=.36+.22*Math.sin(time*.011);w.x=Math.cos(a);w.y=Math.sin(a);w.z=B.wS!=null?B.wS:.68+.32*Math.sin(time*.031+1.2)*Math.sin(time*.017+.4);}
 dnStep(dt);
 // FOV: punch spring + widen when sprinting or driving
 J.fv+=(-110*J.fx-13*J.fv)*rdt;J.fx+=J.fv*rdt;if(Math.abs(J.fx)<.002&&Math.abs(J.fv)<.01){J.fx=0;J.fv=0;}
 const sp=Math.max(.1,speedOf()),rr=P.spd/sp,sprA=clamp((rr-1.18)/.25,0,1),veh=S.tool==='sweeper'?clamp(rr,0,1):0;
 J.spdF=lerp(J.spdF,S.b.sh?sprA*5+veh*3:0,Math.min(1,rdt*4));J.lines=lerp(J.lines,dt>0?Math.max(sprA,veh*.5):0,Math.min(1,rdt*6));
 const fd=clamp(J.fx+J.spdF,-8,12),base=camera.fov-J.fovD;if(Math.abs(base+fd-camera.fov)>.005){camera.fov=base+fd;camera.updateProjectionMatrix();pMat.uniforms.scale.value=H*PR/(2*Math.tan(camera.fov*PI/360));}J.fovD=fd;
 // camera shake (trauma squared, smooth noise); undone again before the next gameplay tick
 const s=J.tr*J.tr;if(s>.0004&&dt>0&&S.b.sh){const t=now/1000;J.rx=.02*s*(Math.sin(t*37.3)+.6*Math.sin(t*23.1+1.7));J.ry=.02*s*(Math.sin(t*31.7+.5)+.6*Math.sin(t*19.3+2.9));J.rz=.028*s*(Math.sin(t*27.1+1.1)+.5*Math.sin(t*41.9));camera.rotation.x+=J.rx;camera.rotation.y+=J.ry;camera.rotation.z+=J.rz;camera.updateMatrixWorld();J.on=true;}
 J.tr=Math.max(0,J.tr-rdt*1.5);J.hsCd-=rdt;
 // post uniforms
 if(finalPass&&finalPass.uniforms.bT){const U=finalPass.uniforms;U.bT.value=time%1000;U.exposure.value=DN.exp;U.bNg.value=DN.ng;U.bSpd.value=J.lines>.01?J.lines:0;
  const sw=J.sw;sw.t+=rdt;if(sw.t<sw.dur){const p=sw.t/sw.dur;U.bSw.value.set(sw.c[0],sw.c[1],sw.r,sw.s*Math.sin(PI*Math.min(1,p*2))*(1-p*.6));}else U.bSw.value.w=0;
  const sh=J.sh;sh.t+=rdt;if(sh.t<sh.dur){const p=sh.t/sh.dur;U.bSh.value.set(sh.a[0],sh.a[1],sh.b[0],sh.b[1]);U.bShA.value=Math.sin(PI*Math.min(1,p*3))*(1-p);}else U.bShA.value=0;
  const wv=J.wv;wv.t+=rdt;if(wv.t<wv.dur){const p=wv.t/wv.dur;U.bWv.value.set(wv.c[0],wv.c[1],.05+p*.85,wv.s*(1-p)*(1-p));}else U.bWv.value.w=0;
  const fl=J.fl;fl.t+=rdt;if(fl.t<fl.dur){U.bFl.value.set(fl.r,fl.g,fl.b,fl.a*(1-fl.t/fl.dur));}else U.bFl.value.w=0;}
 else if(!usePost)renderer.toneMappingExposure=DN.exp;
 drawCoins();
 if(AC)auTick(dt>0);});
HOOK.hud.push(dt=>{
 if(J.on){camera.rotation.x-=J.rx;camera.rotation.y-=J.ry;camera.rotation.z-=J.rz;camera.updateMatrixWorld();J.on=false;}
 // rolling coin counter inside the coin pill
 const el=$('b-roll');if(el){if(J.dumpSum>0){J.roll+=(J.dumpSum-J.roll)*Math.min(1,dt*7);if(!el.classList.contains('b-on')){el.classList.remove('b-pop');el.classList.add('b-on');}const tx='+'+fmt(J.roll);if(el.textContent!==tx)el.textContent=tx;}
  else if(J.rollT>0){J.rollT-=dt;if(J.rollT<=0)el.classList.remove('b-on','b-pop');}}
 const hot=J.dumpSum>0||J.rollT>.6;if(hot!==J.hot){J.hot=hot;$('coinPill').classList.toggle('b-hot',hot);}
 // sky pill: shows while time-lapsing or briefly when the light changes
 const sk=$('b-sky');if(sk){DN.phT-=dt;const show=S.b.dn&&(DN.ff||DN.phT>0);sk.classList.toggle('b-on',show);if(show){const e=DN.e;setTxt('b-skyI',e>8?'☀️':e>-1?'🌇':e>-6?'🌆':'🌙');setTxt('b-skyT',clockTxt(DN.u)+(DN.ff?' ⏩':''));}}
 if(B.photo&&(shopOpen||!EL.pause.classList.contains('hidden')||!EL.win.classList.contains('hidden')))setPhoto(false);});
function skyNote(ph){const up=Math.cos(TAU*DN.u)>0;const t=up?{blue:'Dawn',dusk:'Sunrise',day:'Good morning!',night:'Night'}[ph]:{dusk:'Sunset',blue:'Evening',night:'Night falls, lamps on',day:'Daytime'}[ph];setTxt('b-skyL',t);DN.phT=4.5;}

/* ---------- photo mode (P) and time-lapse (hold T) ---------- */
B.photo=false;
function setPhoto(on){B.photo=on;document.body.classList.toggle('b-photo',on);rig.visible=!on;reachRing.visible=!on;const h=$('b-photoHint');if(h){h.classList.toggle('b-on',on);clearTimeout(setPhoto.t);if(on)setPhoto.t=setTimeout(()=>h.classList.remove('b-on'),3200);}}
HOOK.key.push((c,e)=>{if(c==='KeyP'&&playing&&!shopOpen&&!e.repeat){setPhoto(!B.photo);return true;}return false;});

/* ---------- pause menu rows ---------- */
{const row=$('sSeg')&&$('sSeg').closest('.row');if(row){row.insertAdjacentHTML('afterend','<div class="row">Screen shake <span class="seg" id="b-shSeg"><button data-v="1">On</button><button data-v="0">Off</button></span></div><div class="row">Day &amp; night <span class="seg" id="b-dnSeg"><button data-v="1">On</button><button data-v="0">Off</button></span></div><div class="note b-note"><kbd>P</kbd> photo mode · hold <kbd>T</kbd> to speed up time</div>');
 const mark=()=>{document.querySelectorAll('#b-shSeg button').forEach(b=>b.classList.toggle('on',+b.dataset.v===(S.b.sh?1:0)));document.querySelectorAll('#b-dnSeg button').forEach(b=>b.classList.toggle('on',+b.dataset.v===(S.b.dn?1:0)));};
 document.querySelectorAll('#b-shSeg button').forEach(b=>b.onclick=()=>{S.b.sh=+b.dataset.v;if(!S.b.sh){J.tr=0;J.fv=0;J.fx=0;}mark();save();});
 document.querySelectorAll('#b-dnSeg button').forEach(b=>b.onclick=()=>{S.b.dn=+b.dataset.v;mark();save();});mark();}}
{const cc=$('coinCol');if(cc&&!$('b-roll'))cc.insertAdjacentHTML('afterend','<b id="b-roll"></b>');}

HOOK.start.push(()=>{dnStep(0);DN.lastPh=bPh(DN.e);});
window.__gB={B,DN,J,WU,DK,WINU,LU,get bPools(){return bPools;},get envSky(){return envSky;},coins,gustAt,setU:u=>{DN.u=S.b.u=((u%1)+1)%1;dnStep(0);},elevOf,dnStep,envSet,get envKey(){return DN.key;},
 shock,trauma,flash,hitStop,binCoins,coinShower,setPhoto,get composer(){return composer;},get AU(){return AU;},
 info:()=>{const r=renderer;r.info.autoReset=false;r.info.reset();if(usePost&&composer)composer.render();else r.render(scene,camera);const o={calls:r.info.render.calls,tris:r.info.render.triangles,points:r.info.render.points};r.info.autoReset=true;return o;}};
})();

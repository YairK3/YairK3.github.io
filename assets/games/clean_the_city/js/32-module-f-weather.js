/* ===================== MODULE F: immersion, life & weather ===================== */
/*@@MODULE_F@@*/
(function(){'use strict';
// Module F: weather, wildlife, spatial audio, body presence and little touches of life.
// Writes ENV (storm, wet, dark, fog) for the realism module; never touches materials, lights, sky or post.
const F={};
S.f=Object.assign({w:1,ws:'clear',wt:150,wet:0},(S.f&&typeof S.f==='object')?S.f:{});
const GB=window.__gB||null;                                   // module B handle: day/night + wind (optional)
const sunE=()=>GB&&GB.DN?GB.DN.e:34;                          // sun elevation in degrees
const dayF=()=>clamp((sunE()+2)/10,0,1);
const gust=(x,z)=>GB&&GB.gustAt?GB.gustAt(x,z):.35;
const WD0={x:.94,y:.34,z:1};const windD=()=>GB&&GB.WU?GB.WU.wD.value:WD0;
const shOK=()=>!(S.b&&S.b.sh===0);                           // module B screen-shake toggle
const o3=new THREE.Object3D();o3.rotation.order='YXZ';
const ZERO=new THREE.Matrix4().makeScale(0,0,0);
const cellOf=(x,z)=>clamp(Math.floor(z/CS),0,GH-1)*GW+clamp(Math.floor(x/CS),0,GW-1);
const fadd=(x,y,z,vx,vy,vz,life,size,col,gr,dim)=>{if(parts.length>=PMAX-200)return null;addP(x,y,z,vx,vy,vz,life,size,col,gr,0);const p=parts[parts.length-1];if(dim)p.max=life*dim;return p;};

/* ---------- 1. cover map: awnings, shelter, stalls (rain stops under them, sound gets muffled) ---------- */
const CV=new Uint8Array(GW*GH);                               // cover height above ground in 1/32 m (0 = open sky)
const coverR=(x0,z0,x1,z1,h)=>paint(x0,z0,x1,z1,i=>{const v=Math.min(255,Math.round(h*32));if(v>CV[i])CV[i]=v;});
const DRIP=[];
function dripLine(x0,z0,x1,z1,y){const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/.4));for(let k=0;k<=n;k++){const t=k/n;DRIP.push(x0+(x1-x0)*t,y,z0+(z1-z0)*t);}}
for(const s of PROPS.shelter){const y=2.42;coverR(s.x-2.3,s.z-.8,s.x+2.3,s.z+.8,y);dripLine(s.x-2.3,s.z-.82,s.x+2.3,s.z-.82,y+CURB);dripLine(s.x-2.3,s.z+.82,s.x+2.3,s.z+.82,y+CURB);}
for(const s of PROPS.stall){const y=2.1;coverR(s.x-1.5,s.z-1.05,s.x+1.5,s.z+1.05,y);dripLine(s.x-1.5,s.z-1.08,s.x+1.5,s.z-1.08,y+CURB);dripLine(s.x-1.5,s.z+1.08,s.x+1.5,s.z+1.08,y+CURB);}
for(const o of world.children){if(!o.isMesh||o.isInstancedMesh||!o.geometry)continue;const p=o.geometry.attributes.position;if(!p||!p.count||p.count%6)continue;   // the shop awnings: the only mesh living between 2.3 m and 3.45 m
 let ok=true;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<2.3||y>3.45){ok=false;break;}}if(!ok)continue;
 for(let q=0;q<p.count;q+=6){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y0=1e9;for(let k=q;k<q+6;k++){const x=p.getX(k),z=p.getZ(k),y=p.getY(k);if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z;if(y<y0)y0=y;}
  if(y0>2.6)coverR(x0,z0,x1,z1,2.6-CURB);else dripLine(x0,z0,x1,z1,2.38);}}
for(const t of PROPS.tree){const s=t.s||1;for(let k=0;k<5;k++){const a=k*1.26+t.c*6,r=1.25*s;DRIP.push(t.x+Math.cos(a)*r,(t.y||0)+2.2*s+(t.park?1:0),t.z+Math.sin(a)*r);}}
const VTF=!!renderer.capabilities.vertexTextures;
const HT=new Uint8Array(GW*GH*4);
for(let i=0;i<GW*GH;i++){HT[i*4]=CV[i];HT[i*4+1]=Math.min(255,Math.round(hgt[i]*255));HT[i*4+2]=grid[i]||CV[i]?0:surf[i]===SU.grass?70:255;HT[i*4+3]=255;}
const hTex=new THREE.DataTexture(HT,GW,GH,THREE.RGBAFormat);hTex.needsUpdate=true;
const nearTree=(x,z,r)=>{for(const t of PROPS.tree){const dx=t.x-x,dz=t.z-z;if(dx*dx+dz*dz<r*r*(t.s||1))return true;}return false;};

/* ---------- 2. weather: rain streaks, ground ripples, low mist (camera-local GPU particles) ---------- */
const DEFS=VTF?{F_VTF:1}:{};
const RAIN_N=8000;
const rainGeo=new THREE.InstancedBufferGeometry();
rainGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));rainGeo.setIndex([0,1,2,0,2,3]);
{const a=new Float32Array(RAIN_N*4);for(let i=0;i<a.length;i++)a[i]=Math.random();rainGeo.setAttribute('aSeed',new THREE.InstancedBufferAttribute(a,4));}
rainGeo.instanceCount=0;
const RU={uCam:{value:new THREE.Vector3()},uT:{value:0},uBox:{value:new THREE.Vector3(26,12.5,26)},uVel:{value:new THREE.Vector3(0,-9,0)},uLen:{value:.4},uCol:{value:new THREE.Color(1,1,1)},uA:{value:0},uH:{value:hTex},uMap:{value:new THREE.Vector2(MW,MD)}};
const rainMat=new THREE.ShaderMaterial({uniforms:RU,defines:DEFS,transparent:true,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:`attribute vec4 aSeed;uniform vec3 uCam,uBox,uVel;uniform float uT,uLen,uA;uniform sampler2D uH;uniform vec2 uMap;varying float vA;varying vec2 vQ;
void main(){float sp=.82+.36*aSeed.w;vec3 v=uVel*sp;vec3 c=uCam+vec3(0.,uBox.y*.5-2.7,0.);
vec3 p=aSeed.xyz*uBox+v*uT;p=c+mod(p-c+uBox*.5,uBox)-uBox*.5;
vec3 dir=normalize(v);vec3 tc=uCam-p;float dc=length(tc);vec3 sd=normalize(cross(tc/max(dc,1e-3),dir));
float w=max(.008,dc*.0042);vec3 wp=p+sd*position.x*w-dir*position.y*uLen*sp;
float a=uA*(.45+.55*fract(aSeed.w*7.13))*(1.-smoothstep(uBox.x*.3,uBox.x*.5,length(p.xz-uCam.xz)))*smoothstep(.4,1.5,dc);
#ifdef F_VTF
vec4 h=texture2D(uH,p.xz/uMap);float ch=h.r*7.97;if(p.y<h.g||(ch>0.&&p.y<h.g+ch))a=0.;
#else
if(p.y<0.)a=0.;
#endif
vA=a;vQ=vec2(position.x*2.,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`uniform vec3 uCol;varying float vA;varying vec2 vQ;void main(){float a=vA*(1.-abs(vQ.x))*(1.-vQ.y*.6);if(a<.004)discard;gl_FragColor=vec4(uCol,a);}`});
const rain=new THREE.Mesh(rainGeo,rainMat);rain.frustumCulled=false;rain.renderOrder=7;rain.visible=false;scene.add(rain);
// splash ripples on the ground near the player
const RIP_N=240;
const ripGeo=new THREE.InstancedBufferGeometry();
ripGeo.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,-1,1,0,-1,1,0,1,-1,0,1],3));ripGeo.setIndex([0,2,1,0,3,2]);
{const a=new Float32Array(RIP_N*4);for(let i=0;i<a.length;i++)a[i]=Math.random();ripGeo.setAttribute('aSeed',new THREE.InstancedBufferAttribute(a,4));}
ripGeo.instanceCount=0;
const PU={uCam:RU.uCam,uT:RU.uT,uA:{value:0},uR:{value:7.5},uCol:{value:new THREE.Color(1,1,1)},uH:{value:hTex},uMap:RU.uMap};
const ripMat=new THREE.ShaderMaterial({uniforms:PU,defines:DEFS,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
 vertexShader:`attribute vec4 aSeed;uniform vec3 uCam;uniform float uT,uA,uR;uniform sampler2D uH;uniform vec2 uMap;varying float vA;varying vec2 vU;
void main(){float per=.5+.45*aSeed.x;float tt=uT/per+aSeed.y;float k=floor(tt);float ph=fract(tt);
float h1=fract(sin(k*12.9898+aSeed.z*78.233)*43758.5453),h2=fract(sin(k*39.3468+aSeed.w*11.135)*24634.6345);
vec2 xz=uCam.xz+vec2(cos(h2*6.2832),sin(h2*6.2832))*uR*sqrt(h1);float s=.05+.2*ph*(.7+.6*aSeed.z);float a=uA*(1.-ph)*(1.-ph);float gy=.012;
#ifdef F_VTF
vec4 h=texture2D(uH,xz/uMap);gy+=h.g;a*=h.b;
#endif
vA=a;vU=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(xz.x+position.x*s,gy,xz.y+position.z*s,1.);}`,
 fragmentShader:`uniform vec3 uCol;varying float vA;varying vec2 vU;void main(){float d=length(vU);float r=smoothstep(.62,.84,d)*(1.-smoothstep(.86,1.,d))+.35*smoothstep(.25,.38,d)*(1.-smoothstep(.4,.52,d));float a=vA*r;if(a<.004)discard;gl_FragColor=vec4(uCol,a);}`});
const ripples=new THREE.Mesh(ripGeo,ripMat);ripples.frustumCulled=false;ripples.renderOrder=6;ripples.visible=false;scene.add(ripples);
// soft low mist banks (morning mist, and a light haze in heavy rain)
const MIST_N=40;
const mistGeo=new THREE.InstancedBufferGeometry();
mistGeo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));mistGeo.setIndex([0,1,2,0,2,3]);
{const a=new Float32Array(MIST_N*4);for(let i=0;i<a.length;i++)a[i]=Math.random();mistGeo.setAttribute('aSeed',new THREE.InstancedBufferAttribute(a,4));}
mistGeo.instanceCount=MIST_N;
const MU={uCam:RU.uCam,uT:RU.uT,uA:{value:0},uW:{value:new THREE.Vector2(1,0)},uCol:{value:new THREE.Color(1,1,1)}};
const mistMat=new THREE.ShaderMaterial({uniforms:MU,transparent:true,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:`attribute vec4 aSeed;uniform vec3 uCam;uniform float uT,uA;uniform vec2 uW;varying float vA;varying vec2 vU;
void main(){vec2 p=aSeed.xy*64.+uW*uT*(.35+.4*aSeed.z);p=uCam.xz+mod(p-uCam.xz+32.,64.)-32.;float s=4.5+5.5*aSeed.w;
vec3 c=vec3(p.x,.1+s*.3,p.y);vec3 R=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec3 wp=c+R*position.x*s+vec3(0.,1.,0.)*position.y*s*.5;
float d=length(p-uCam.xz);vA=uA*(1.-smoothstep(17.,31.,d))*smoothstep(2.5,7.,d)*(.6+.4*aSeed.z);vU=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`uniform vec3 uCol;varying float vA;varying vec2 vU;void main(){float r=dot(vU,vU);float f=max(0.,1.-r);float a=vA*f*f*smoothstep(-1.,-.3,vU.y)*1.5;if(a<.003)discard;gl_FragColor=vec4(uCol,a);}`});
const mist=new THREE.Mesh(mistGeo,mistMat);mist.frustumCulled=false;mist.renderOrder=5;mist.visible=false;scene.add(mist);

// weather states: targets for ENV, how long they last, what the HUD says
const WX={clear:{storm:0,dark:0,fog:1,mist:0,d:[150,300]},cloudy:{storm:0,dark:.2,fog:1.08,mist:0,d:[90,170]},overcast:{storm:0,dark:.42,fog:1.28,mist:0,d:[60,120]},
 rain:{storm:.38,dark:.55,fog:1.42,mist:0,d:[80,150]},shower:{storm:.9,dark:.68,fog:1.65,mist:0,d:[45,75]},mist:{storm:0,dark:.14,fog:2.1,mist:1,d:[90,160]}};
F.wx={st:WX[S.f.ws]?S.f.ws:'clear',prev:'clear',t:clamp(+S.f.wt||150,20,400),label:'',labelT:0};F.mist=WX[F.wx.st].mist;
const isMorning=()=>{const d=GB&&GB.DN;if(!d||!S.b||!S.b.dn)return false;return Math.cos(TAU*d.u)>0&&d.e>-8&&d.e<14;};
function nextWx(cur){const r=Math.random();switch(cur){
 case'clear':return isMorning()&&r<.45?'mist':r<.78?'cloudy':'clear';
 case'cloudy':return r<.42?'clear':'overcast';
 case'overcast':return r<.58?'rain':'cloudy';
 case'rain':return F.wx.prev==='shower'?(r<.85?'overcast':'rain'):(r<.28?'shower':'overcast');
 case'shower':return'rain';default:return'clear';}}
const WXL={clear:'Clear skies',cloudy:'Clouds rolling in',overcast:'Overcast',rain:'Light rain',shower:'Heavy shower',mist:'Morning mist'};
function setWx(st,instant){const w=F.wx;if(!WX[st])return;w.prev=w.st;w.st=st;const D=WX[st].d;w.t=rnd(D[0],D[1]);
 w.label=st==='clear'&&(w.prev==='cloudy'||w.prev==='overcast'||w.prev==='mist')?'Clearing up':st==='rain'&&w.prev==='shower'?'Easing off':WXL[st];w.labelT=4.5;
 if(instant){const T=WX[st];ENV.storm=T.storm;ENV.dark=T.dark;ENV.fog=T.fog;F.mist=T.mist;if(T.storm>0)ENV.wet=Math.max(ENV.wet,.85);}}
function wxStep(dt){const w=F.wx,on=!!S.f.w;
 if(on){w.t-=dt;if(w.t<=0)setWx(nextWx(w.st));}
 const T=on?WX[w.st]:WX.clear,k=1-Math.exp(-dt/26),ks=1-Math.exp(-dt/(T.storm>ENV.storm?14:20));
 ENV.storm+=(T.storm-ENV.storm)*ks;ENV.dark+=(T.dark-ENV.dark)*k;ENV.fog+=(T.fog-ENV.fog)*k;F.mist+=(T.mist-F.mist)*k;
 if(ENV.storm>.03)ENV.wet=Math.min(1,ENV.wet+dt*ENV.storm*.022*(1.15-ENV.wet));
 else{const sunny=clamp(sunE()/30,0,1)*(1-ENV.dark);ENV.wet=Math.max(0,ENV.wet-dt*(.0018+.0035*sunny)*(on?1:3));}
 if(ENV.storm<1e-4)ENV.storm=0;if(ENV.dark<1e-4)ENV.dark=0;if(ENV.fog<1.0001)ENV.fog=1;if(F.mist<1e-4)F.mist=0;}
{const sv=+S.f.wet;if(sv>0&&sv<=1)ENV.wet=sv;const T=WX[F.wx.st];if(S.f.w){ENV.storm=T.storm;ENV.dark=T.dark;ENV.fog=T.fog;}}
// rain extras: splash droplets near the player, drips from awnings, shelters and trees
const dripNear=[];let dripT=0;
function rainFx(dt){const st=ENV.storm;dripT-=dt;
 if(dripT<=0){dripT=.5;dripNear.length=0;if(st>.03||ENV.wet>.45)for(let i=0;i<DRIP.length;i+=3){const dx=DRIP[i]-P.x,dz=DRIP[i+2]-P.z;if(dx*dx+dz*dz<144)dripNear.push(i);}}
 const dr=clamp(st*1.6+Math.max(0,ENV.wet-.5)*.25,0,1.3)*28;
 if(dripNear.length&&dr>0){let n=dr*dt;while(n>0){if(n<1&&Math.random()>n)break;n--;const i=dripNear[(Math.random()*dripNear.length)|0];fadd(DRIP[i]+rnd(-.05,.05),DRIP[i+1],DRIP[i+2]+rnd(-.05,.05),0,-.3,0,.9,.035,'#d2e3ee',9.8);}}
 if(st>.25){let n=st*36*dt;while(n>0){if(n<1&&Math.random()>n)break;n--;const a=rnd(0,TAU),r=rnd(.8,5.5),x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r,c=cellOf(x,z);if(grid[c]||CV[c]||surf[c]===SU.grass)continue;
  for(let q=0;q<2;q++)fadd(x,hAt(x,z)+.02,z,rnd(-.5,.5),rnd(.8,1.5),rnd(-.5,.5),.28,.022,'#e2edf4',9);}}}

/* ---------- 3. wildlife: pigeons, birds overhead, park squirrels (instanced, wings flap in the vertex shader) ---------- */
function partsGeo(list){const A={p:[],n:[],c:[]},pa=[];for(const[g,m,c,pt] of list){const n0=A.p.length/3;addGeo(A,g,m,c);for(let k=n0;k<A.p.length/3;k++)pa.push(pt);}const geo=toGeo(A);geo.setAttribute('aPart',new THREE.Float32BufferAttribute(pa,1));return geo;}
const LS=ni(new THREE.SphereGeometry(1,8,6)),LC=ni(new THREE.ConeGeometry(1,1,5));
// pigeon, facing +z; parts: 0 body, 1 left wing, 2 right wing, 3 head/neck, 4 tail (squirrel)
const pigGeo=partsGeo([
 [LS,Mx(0,.12,0,0,.074,.07,.15),'#8e95a3',0],[LS,Mx(0,.124,.075,0,.066,.07,.075),'#887e96',0],
 [LS,Mx(0,.185,.1,0,.042,.056,.042,-.35),'#5f8174',3],[LS,Mx(0,.232,.122,0,.036,.034,.045),'#7f8694',3],[LC,Mx(0,.227,.168,0,.011,.034,.011,PI/2),'#3b3b3b',3],
 [G.box,Mx(0,.116,-.18,0,.074,.014,.12,-.14),'#5d6470',0],[G.box,Mx(.026,.035,.012,0,.012,.07,.012),'#c25a50',0],[G.box,Mx(-.026,.035,.012,0,.012,.07,.012),'#c25a50',0],
 [G.box,Mx(-.105,.155,-.012,0,.1,.008,.13),'#a6adb8',1],[G.box,Mx(-.2,.155,-.03,0,.1,.006,.1),'#4a5059',1],
 [G.box,Mx(.105,.155,-.012,0,.1,.008,.13),'#a6adb8',2],[G.box,Mx(.2,.155,-.03,0,.1,.006,.1),'#4a5059',2]]);
const sqGeo=partsGeo([
 [LS,Mx(0,.09,0,0,.055,.06,.1,-.25),'#9b5a32',0],[LS,Mx(0,.07,-.045,0,.062,.056,.066),'#93552f',0],[LS,Mx(0,.15,.085,0,.04,.042,.05),'#a3663b',0],
 [LS,Mx(0,.142,.132,0,.015,.015,.018),'#4a3020',0],[LC,Mx(.02,.196,.08,0,.012,.03,.012),'#8a4e2b',0],[LC,Mx(-.02,.196,.08,0,.012,.03,.012),'#8a4e2b',0],
 [LS,Mx(0,.1,.035,0,.034,.042,.05),'#e6cfaa',0],[G.box,Mx(.028,.03,.06,0,.014,.06,.014),'#7a4526',0],[G.box,Mx(-.028,.03,.06,0,.014,.06,.014),'#7a4526',0],
 [LS,Mx(0,.12,-.13,0,.045,.08,.045,.5),'#8c4f2b',4],[LS,Mx(0,.23,-.16,0,.06,.09,.055,-.1),'#96582f',4],[LS,Mx(0,.32,-.12,0,.05,.06,.05,-.6),'#a0643a',4]]);
const WL_A='attribute float aPart;attribute vec4 aAnim;\n';
const WL_N=`{if(aPart>.5&&aPart<2.5){float sd=aPart<1.5?-1.:1.;float a2=mix(sin(aAnim.x)*aAnim.y+.12,-1.25,aAnim.w)*sd;float c=cos(a2),s=sin(a2);objectNormal.xy=vec2(objectNormal.x*c-objectNormal.y*s,objectNormal.x*s+objectNormal.y*c);}}`;
const WL_P=`{if(aPart>.5&&aPart<2.5){float sd=aPart<1.5?-1.:1.;float fo=aAnim.w;float a2=mix(sin(aAnim.x)*aAnim.y+.12,-1.25,fo)*sd;
vec2 q=vec2(transformed.x-sd*.055,transformed.y-.155);q.x*=mix(1.,.35,fo);float c=cos(a2),s=sin(a2);q=vec2(q.x*c-q.y*s,q.x*s+q.y*c);transformed.x=sd*.055+q.x;transformed.y=.155+q.y;transformed.z-=fo*.03;}
else if(aPart>2.5&&aPart<3.5){float a=aAnim.z*1.3;float c=cos(a),s=sin(a);vec2 q=transformed.yz-vec2(.165,.085);transformed.yz=vec2(.165,.085)+vec2(q.x*c-q.y*s,q.x*s+q.y*c);}
else if(aPart>3.5){float a=aAnim.z;float c=cos(a),s=sin(a);vec2 q=transformed.yz-vec2(.1,-.09);transformed.yz=vec2(.1,-.09)+vec2(q.x*c-q.y*s,q.x*s+q.y*c);}}`;
const wlMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85});
wlMat.onBeforeCompile=sh=>{sh.vertexShader=WL_A+sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+WL_N).replace('#include <begin_vertex>','#include <begin_vertex>\n'+WL_P);};wlMat.customProgramCacheKey=()=>'f-wild';
const wlDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
wlDepth.onBeforeCompile=sh=>{sh.vertexShader=WL_A+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+WL_P);};wlDepth.customProgramCacheKey=()=>'f-wild-d';
function wlMesh(geo,n){const an=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);an.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('aAnim',an);
 const im=new THREE.InstancedMesh(geo,wlMat,n);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.castShadow=true;im.receiveShadow=false;im.customDepthMaterial=wlDepth;im.frustumCulled=false;for(let k=0;k<n;k++)im.setMatrixAt(k,ZERO);world.add(im);return{im,an:an.array,attr:an};}
// landing spots: open ground in the plaza, park, market, court and car park
const SPOTS=[];
{const R=mulberry(777);for(const b of blocks){if(!['plaza','park','market','court','parking'].includes(b.t))continue;let n=0;
 for(let k=0;k<400&&n<(b.t==='plaza'||b.t==='park'?16:9);k++){const x=lerp(b.ix0+2,b.ix1-2,R()),z=lerp(b.iz0+2,b.iz1-2,R());if(Math.hypot(x-ST.x,z-ST.z)<15)continue;
  let ok=true;for(const[dx,dz] of[[0,0],[1.3,0],[-1.3,0],[0,1.3],[0,-1.3]]){const c=cellOf(x+dx,z+dz);if(!cellFree(x+dx,z+dz)||CV[c]){ok=false;break;}}if(ok){SPOTS.push({x,z});n++;}}}}
const bldTop=(x,z)=>{for(const b of blds)if(x>=b.x0-.5&&x<=b.x1+.5&&z>=b.z0-.5&&z<=b.z1+.5)return b.h+(b.roof==='gable'?3.4:1);return 0;};
function pathAlt(x0,z0,x1,z1){let m=0;for(let k=1;k<16;k++){const t=k/16;m=Math.max(m,bldTop(lerp(x0,x1,t),lerp(z0,z1,t)));}return Math.max(7,m+3.5);}
const NF=4,NPF=8,NGULL=4,NCROSS=5,NBIRD=NF*NPF+NGULL+NCROSS;
const BW=wlMesh(pigGeo,NBIRD);
const FLOCK=[],BIRDS=[];
{const pick=(pred)=>{const L=SPOTS.filter(pred);return L.length?L[(Math.random()*L.length)|0]:SPOTS[(Math.random()*SPOTS.length)|0];};
 const inB=t=>s=>{const b=blocks.find(b=>b.t===t);return b&&s.x>b.ix0&&s.x<b.ix1&&s.z>b.iz0&&s.z<b.iz1;};
 const starts=[pick(inB('plaza')),pick(inB('plaza')),pick(inB('park')),pick(inB('market'))];
 for(let f=0;f<NF&&SPOTS.length;f++){const sp=starts[f]||SPOTS[f%SPOTS.length];const fl={cx:sp.x,cz:sp.z,tx:sp.x,tz:sp.z,alt:8,st:0,birds:[],coo:rnd(2,8),v:null,chk:0};FLOCK.push(fl);
  for(let k=0;k<NPF;k++){let ox=0,oz=0;for(let q=0;q<6;q++){const a=rnd(0,TAU),r=rnd(.2,1.7);ox=Math.cos(a)*r;oz=Math.sin(a)*r;if(cellFree(sp.x+ox,sp.z+oz))break;ox=oz=0;}
   const b={i:BIRDS.length,fl,x:sp.x+ox,z:sp.z+oz,y:hAt(sp.x+ox,sp.z+oz),h:rnd(0,TAU),vx:0,vy:0,vz:0,st:0,ph:rnd(0,6),amp:0,fold:1,peck:0,pk:0,pt:rnd(.2,2),wt:rnd(0,2),walk:false,wx:0,wz:0,wph:0,ox,oz,dl:0,pitch:0,roll:0,sc:rnd(.92,1.08),hv:0};
   fl.birds.push(b);BIRDS.push(b);BW.im.setColorAt(b.i,tmpC2.setScalar(rnd(.85,1.08)));}}}
const SKY=[];
for(let k=0;k<NGULL;k++)SKY.push({i:NF*NPF+k,kind:0,a:k/NGULL*TAU+rnd(-.3,.3),r:rnd(22,34),alt:rnd(34,46),w:rnd(.16,.24)*(k%2?1:.9),ph:rnd(0,6),flapT:rnd(0,6)});
for(let k=0;k<NCROSS;k++)SKY.push({i:NF*NPF+NGULL+k,kind:1,k,ph:rnd(0,6)});
for(const s of SKY)BW.im.setColorAt(s.i,tmpC2.setScalar(s.kind?.45:1.25));
const GULL={cx:MW/2,cz:MD/2,t:0},CROSS={on:false,t:rnd(25,60),x:0,z:0,dx:1,dz:0,alt:38,len:0};
// squirrels in the park
const parkB=blocks.find(b=>b.t==='park');
const parkTrees=parkB?PROPS.tree.filter(t=>t.x>parkB.ix0&&t.x<parkB.ix1&&t.z>parkB.iz0&&t.z<parkB.iz1):[];
const SQ=[],SW=parkB&&parkTrees.length?wlMesh(sqGeo,2):null;
const onLawn=(x,z)=>{const c=cellOf(x,z);return parkB&&x>parkB.ix0+.5&&x<parkB.ix1-.5&&z>parkB.iz0+.5&&z<parkB.iz1-.5&&!grid[c]&&surf[c]===SU.grass;};
if(SW)for(let k=0;k<2;k++){const t=parkTrees[(k*7)%parkTrees.length];SW.im.setColorAt(k,tmpC2.setScalar(1));SQ.push({i:k,x:t.x+1.5,z:t.z+.5,y:0,h:rnd(0,TAU),st:'idle',t:rnd(1,3),tx:0,tz:0,tree:null,ph:0,tail:0,tt:rnd(0,6),climb:0,away:0,pitch:0});}
function flush(fl){if(fl.st)return;const cand=SPOTS.filter(s=>{const dp=Math.hypot(s.x-P.x,s.z-P.z),dc=Math.hypot(s.x-fl.cx,s.z-fl.cz);return dp>20&&dp<75&&dc>12&&!FLOCK.some(o=>o!==fl&&Math.hypot(o.tx-s.x,o.tz-s.z)<6);});
 const sp=cand.length?cand[(Math.random()*cand.length)|0]:SPOTS[(Math.random()*SPOTS.length)|0];fl.tx=sp.x;fl.tz=sp.z;fl.alt=pathAlt(fl.cx,fl.cz,fl.tx,fl.tz)+rnd(0,3);fl.st=1;
 for(const b of fl.birds){let ox=b.ox,oz=b.oz;if(!cellFree(sp.x+ox,sp.z+oz)){ox*=.3;oz*=.3;}b.ox=ox;b.oz=oz;b.st=1;b.dl=rnd(0,.4);b.walk=false;
  let ax=b.x-P.x,az=b.z-P.z;const al=Math.hypot(ax,az)||1;let tx=fl.tx-b.x,tz=fl.tz-b.z;const tl=Math.hypot(tx,tz)||1;ax=ax/al*.6+tx/tl*.4;az=az/al*.6+tz/tl*.4;b.vx=ax*3.2;b.vz=az*3.2;b.vy=rnd(2.6,3.6);}
 if(FA.ok&&fl.v&&!S.mute){fl.v.x=fl.cx;fl.v.z=fl.cz;const t=AC.currentTime;flaps(fl.v,t+.02,15);flaps(fl.v,t+.13,12);}}
F.flush=flush;
function setB(i,x,y,z,h,pitch,roll,sc,ph,amp,peck,fold){o3.position.set(x,y,z);o3.rotation.set(pitch,h,roll);o3.scale.setScalar(sc);o3.updateMatrix();BW.im.setMatrixAt(i,o3.matrix);const a=BW.an,o=i*4;a[o]=ph;a[o+1]=amp;a[o+2]=peck;a[o+3]=fold;}
let alarmT=0;
function birdsStep(dt){
 alarmT-=dt;const chk=alarmT<=0;if(chk)alarmT=.25;
 const thr=S.tool==='sweeper'?10:P.spd>5.5?7.5:4.8;
 for(const fl of FLOCK){
  if(fl.st===0&&chk){let a=false;for(const b of fl.birds){const dx=b.x-P.x,dz=b.z-P.z;if(dx*dx+dz*dz<thr*thr){a=true;break;}}
   if(!a)for(const r of robots)if(Math.hypot(r.x-fl.cx,r.z-fl.cz)<3.5){a=true;break;}
   if(!a)for(const r of trucks)if(Math.hypot(r.x-fl.cx,r.z-fl.cz)<7){a=true;break;}
   if(!a)for(const r of drones)if(Math.hypot(r.x-fl.cx,r.z-fl.cz)<5){a=true;break;}
   if(a)flush(fl);}
  let landed=0;
  for(const b of fl.birds){
   if(b.st===0){// on the ground: wander, peck, head-bob
    b.wt-=dt;if(b.wt<=0){b.wt=rnd(1.2,3.6);b.walk=false;if(Math.random()<.55){for(let q=0;q<4;q++){const a=rnd(0,TAU),r=rnd(.3,1.8),x=(fl.st?fl.tx:fl.cx)+Math.cos(a)*r,z=(fl.st?fl.tz:fl.cz)+Math.sin(a)*r;if(cellFree(x,z)){b.wx=x;b.wz=z;b.walk=true;break;}}}}
    if(b.walk){const dx=b.wx-b.x,dz=b.wz-b.z,d=Math.hypot(dx,dz);if(d<.05)b.walk=false;else{const s=Math.min(d,.34*dt);b.x+=dx/d*s;b.z+=dz/d*s;b.h=angLerp(b.h,Math.atan2(dx,dz),dt*6);b.wph+=dt*13;b.peck=.12+.14*Math.sin(b.wph);}}
    else{b.pt-=dt;if(b.pt<=0){b.pt=rnd(.5,2.2);b.pk=1;if(Math.random()<.3)b.hv=rnd(-1.2,1.2);}if(b.pk>0){b.pk=Math.max(0,b.pk-dt*3.6);b.peck=Math.sin(PI*(1-b.pk))*1.05;}else b.peck=lerp(b.peck,0,Math.min(1,dt*6));if(b.hv){const s=Math.sign(b.hv)*Math.min(Math.abs(b.hv),dt*3);b.h+=s;b.hv-=s;if(Math.abs(b.hv)<.01)b.hv=0;}}
    b.y=hAt(b.x,b.z);b.fold=Math.min(1,b.fold+dt*3.5);b.amp=0;b.pitch=lerp(b.pitch,b.peck*.38,Math.min(1,dt*10));b.roll=0;landed++;
    setB(b.i,b.x,b.y,b.z,b.h,b.pitch,0,b.sc,b.ph,0,b.peck,b.fold);continue;}
   if(b.dl>0){b.dl-=dt;setB(b.i,b.x,b.y,b.z,b.h,b.pitch,0,b.sc,b.ph,0,0,b.fold);continue;}
   // in the air: climb, cruise over the roofs, glide down and flare to land
   const tx=fl.tx+b.ox,tz=fl.tz+b.oz,dx=tx-b.x,dz=tz-b.z,dh=Math.hypot(dx,dz)||1e-3,gy=hAt(tx,tz);
   const far=dh>11,desY=far?fl.alt:gy+Math.max(0,dh-.4)*.6,sp=far?7.2:Math.max(.9,dh*.75);
   const k=Math.min(1,dt*(b.st===1&&b.y-gy<1.5&&!far?3.5:2.2));
   b.vx+=(dx/dh*sp-b.vx)*k;b.vz+=(dz/dh*sp-b.vz)*k;b.vy+=(clamp((desY-b.y)*1.4,-3.2,4.2)-b.vy)*Math.min(1,dt*2.6);
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const gh=hAt(b.x,b.z);if(b.y<gh)b.y=gh;
   const hs=Math.hypot(b.vx,b.vz);const nh=hs>.3?Math.atan2(b.vx,b.vz):b.h;let dhd=nh-b.h;while(dhd>PI)dhd-=TAU;while(dhd<-PI)dhd+=TAU;b.h+=dhd*Math.min(1,dt*6);
   b.roll=lerp(b.roll,clamp(-dhd*1.6,-.7,.7),Math.min(1,dt*4));b.pitch=lerp(b.pitch,clamp(-Math.atan2(b.vy,Math.max(hs,.5))*.6,-.6,.5),Math.min(1,dt*5));
   const flare=!far&&dh<1.6,climb=b.vy>.6;let rate=16,amp=.85;
   if(flare){rate=26;amp=1.1;}else if(climb){rate=22;amp=1.05;}else if(!far||(Math.sin(time*.9+b.i)>.55)){rate=3;amp=.18;}
   b.ph+=dt*rate;b.amp=lerp(b.amp,amp,Math.min(1,dt*8));b.fold=Math.max(0,b.fold-dt*5);
   if(dh<.3&&b.y-gy<.2){b.st=0;b.y=gy;b.vx=b.vy=b.vz=0;b.pk=0;b.wt=rnd(.5,1.5);b.pitch=0;}
   setB(b.i,b.x,b.y,b.z,b.h,b.pitch,b.roll,b.sc,b.ph,b.amp,0,b.fold);}
  if(fl.st===1&&landed===fl.birds.length){fl.st=0;fl.cx=fl.tx;fl.cz=fl.tz;}}
 // gulls circling high up, sometimes a little flock crossing the sky
 GULL.t+=dt;GULL.cx=MW/2+Math.sin(GULL.t*.013)*35;GULL.cz=MD/2+Math.cos(GULL.t*.009)*35;
 for(const s of SKY){if(s.kind===0){s.a+=dt*s.w;const x=GULL.cx+Math.cos(s.a)*s.r,z=GULL.cz+Math.sin(s.a)*s.r,y=s.alt+Math.sin(GULL.t*.3+s.ph)*2;s.flapT-=dt;if(s.flapT<-1.6)s.flapT=rnd(4,10);const fl=s.flapT<0;s.ph+=dt*(fl?11:2);
   setB(s.i,x,y,z,-s.a,0,.42,2.6,s.ph,fl?.75:.12,0,0);}
  else{if(!CROSS.on){BW.im.setMatrixAt(s.i,ZERO);continue;}const f=s.k,row=Math.ceil(f/2),side=f%2?1:-1;const back=row*2.6,lat=side*row*2.2;
   const x=CROSS.x+CROSS.dx*(CROSS.len-back)-CROSS.dz*lat,z=CROSS.z+CROSS.dz*(CROSS.len-back)+CROSS.dx*lat;s.ph+=dt*(Math.sin(time*.7+f)>-.3?15:2);
   setB(s.i,x,CROSS.alt+Math.sin(time+f)*.6,z,Math.atan2(CROSS.dx,CROSS.dz),0,0,1.5,s.ph,Math.sin(time*.7+f)>-.3?.9:.15,0,0);}}
 if(CROSS.on){CROSS.len+=dt*10.5;if(CROSS.len>340){CROSS.on=false;CROSS.t=rnd(45,100);}}
 else if((CROSS.t-=dt)<=0&&ENV.storm<.5){const a=rnd(0,TAU);CROSS.dx=Math.cos(a);CROSS.dz=Math.sin(a);const o=rnd(-50,50);CROSS.x=P.x-CROSS.dx*170-CROSS.dz*o;CROSS.z=P.z-CROSS.dz*170+CROSS.dx*o;CROSS.len=0;CROSS.alt=rnd(28,44);CROSS.on=true;}
 // squirrels: hop about on the lawns, dash up a tree when you come close
 for(const q of SQ){const dp=Math.hypot(q.x-P.x,q.z-P.z),scare=dp<(P.spd>5.5?8:5)||(S.tool==='sweeper'&&dp<11);q.tt+=dt;
  if(scare&&(q.st==='idle'||q.st==='hop')){let best=null,bd=14;for(const t of parkTrees){const d=Math.hypot(t.x-q.x,t.z-q.z);if(d<bd&&Math.hypot(t.x-P.x,t.z-P.z)>2){bd=d;best=t;}}if(best){q.tree=best;q.st='flee';}else{q.st='hop';const a=Math.atan2(q.x-P.x,q.z-P.z);q.tx=q.x+Math.sin(a)*5;q.tz=q.z+Math.cos(a)*5;}}
  let gy=hAt(q.x,q.z),y=gy,pitch=0,tail=Math.sin(q.tt*2.1)*.12;
  if(q.st==='idle'){q.t-=dt;pitch=-.35;tail+=Math.max(0,Math.sin(q.tt*9))*Math.max(0,Math.sin(q.tt*.9))*.6;if(q.t<=0){for(let k=0;k<6;k++){const a=rnd(0,TAU),r=rnd(1.5,6),x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r;if(onLawn(x,z)){q.tx=x;q.tz=z;q.st='hop';break;}}q.t=rnd(1.5,4.5);}}
  else if(q.st==='hop'||q.st==='flee'){const tx=q.st==='flee'?q.tree.x:q.tx,tz=q.st==='flee'?q.tree.z:q.tz;const dx=tx-q.x,dz=tz-q.z,d=Math.hypot(dx,dz)||1e-3,sp=q.st==='flee'?3.6:1.5,stop=q.st==='flee'?.16*(q.tree.s||1)+.07:.05;
   if(d<=stop+.02){if(q.st==='flee'){q.st='up';q.climb=0;q.away=0;}else{q.st='idle';q.t=rnd(1.5,4.5);}}
   else{const s=Math.min(d-stop,sp*dt);q.x+=dx/d*s;q.z+=dz/d*s;q.h=angLerp(q.h,Math.atan2(dx,dz),dt*10);q.ph+=dt*(q.st==='flee'?20:13);y=gy+Math.abs(Math.sin(q.ph))*(q.st==='flee'?.05:.08);pitch=Math.cos(q.ph)*.15;tail=-.25+Math.sin(q.ph)*.2;}}
  else{const t=q.tree,ts=t.s||1,top=1.9*ts;if(q.st==='up'){q.climb=Math.min(top,q.climb+dt*2.4);if(q.climb>=top&&dp>10){q.away+=dt;if(q.away>3)q.st='down';}else q.away=0;}
   else{q.climb=Math.max(0,q.climb-dt*1.6);if(q.climb<=0){q.st='idle';q.t=rnd(1,3);const a=Math.atan2(q.x-t.x,q.z-t.z);q.x=t.x+Math.sin(a)*.45;q.z=t.z+Math.cos(a)*.45;}}
   const a=Math.atan2(q.x-t.x,q.z-t.z),r=.16*ts+.06;q.x=t.x+Math.sin(a)*r;q.z=t.z+Math.cos(a)*r;q.h=a+PI;y=(t.y||0)+q.climb;pitch=q.st==='up'?-1.45:1.45;if(q.st==='down')q.h=a;tail=Math.sin(q.tt*6)*.15;}
  o3.position.set(q.x,y,q.z);o3.rotation.set(pitch,q.h,0);o3.scale.setScalar(1.15);o3.updateMatrix();SW.im.setMatrixAt(q.i,o3.matrix);const an=SW.an,o=q.i*4;an[o]=0;an[o+1]=0;an[o+2]=tail;an[o+3]=0;}
 BW.im.instanceMatrix.needsUpdate=true;BW.attr.needsUpdate=true;if(SW){SW.im.instanceMatrix.needsUpdate=true;SW.attr.needsUpdate=true;}}
HOOK.pick.push((n,cx,cz)=>{for(const fl of FLOCK)if(fl.st===0&&Math.hypot(cx-fl.cx,cz-fl.cz)<6)flush(fl);});

/* ---------- 4. little touches: blowing leaves, steam vents, flies, a plane now and then, traffic outside ---------- */
// leaves and the odd newspaper page tumbling across the ground in gusts
const LVN=14,LVS=[];
const lvGeo=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5,0,.1,0],3));g.setIndex([4,1,0,4,2,1,4,3,2,4,0,3]);g.computeVertexNormals();return g;})();
const lvIM=new THREE.InstancedMesh(lvGeo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,side:THREE.DoubleSide}),LVN);
lvIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);lvIM.frustumCulled=false;lvIM.receiveShadow=true;world.add(lvIM);
{const LVC=['#b5651d','#d9a441','#8b4513','#c97b2a','#a0522d','#cfa24a'];for(let k=0;k<LVN;k++){const paper=k%5===4;LVS.push({on:false,paper,x:0,y:0,z:0,vx:0,vy:0,vz:0,rx:0,ry:0,rz:0,wx:0,wy:0,wz:0,life:0,age:0,sc:paper?rnd(.22,.28):rnd(.1,.14)});
 lvIM.setColorAt(k,tmpC2.set(paper?(k%10===4?'#ebe7dd':'#d3cfc6'):LVC[k%LVC.length]).convertSRGBToLinear());lvIM.setMatrixAt(k,ZERO);}}
let lvAny=false;
function leavesStep(dt){const g0=gust(P.x,P.z),wd=windD();
 if(g0>.42&&Math.random()<dt*g0*1.8*(1-ENV.wet*.85)){const l=LVS.find(l=>!l.on);if(l){const a=rnd(-1,1),d=rnd(5,13),x=P.x-wd.x*d-wd.y*a*8,z=P.z-wd.y*d+wd.x*a*8;if(cellFree(x,z)){Object.assign(l,{on:true,x,z,y:hAt(x,z)+.01,vx:0,vy:rnd(0,1),vz:0,rx:0,ry:rnd(0,TAU),rz:0,wx:rnd(-9,9),wy:rnd(-4,4),wz:rnd(-9,9),life:rnd(4,7),age:0});}}}
 lvAny=false;
 for(let k=0;k<LVN;k++){const l=LVS[k];if(!l.on)continue;lvAny=true;l.age+=dt;l.life-=dt;
  const g=.25+gust(l.x,l.z),tvx=wd.x*(.6+3.6*g)-wd.y*Math.sin(l.age*1.7+k)*.7,tvz=wd.y*(.6+3.6*g)+wd.x*Math.sin(l.age*1.7+k)*.7;
  const gy=hAt(l.x,l.z)+.008,air=l.y>gy+.01;
  l.vx+=(tvx*(air?1:.75)-l.vx)*Math.min(1,dt*(air?2:1.2));l.vz+=(tvz*(air?1:.75)-l.vz)*Math.min(1,dt*(air?2:1.2));
  if(!air){l.y=gy;if(l.vy<0)l.vy=0;if(g>.75&&Math.random()<dt*2.5)l.vy=rnd(.5,1.5)*(l.paper?.6:1);}else l.vy-=dt*(l.paper?3.2:4.5);
  l.x+=l.vx*dt;l.y+=l.vy*dt;l.z+=l.vz*dt;const sp=Math.hypot(l.vx,l.vz)*.4;
  if(l.y>gy+.01){l.rx+=l.wx*dt*sp;l.rz+=l.wz*dt*sp;}else{l.rx=lerp(l.rx,Math.round(l.rx/PI)*PI,Math.min(1,dt*5));l.rz=lerp(l.rz,Math.round(l.rz/PI)*PI,Math.min(1,dt*5));}l.ry+=l.wy*dt*sp*.5;
  if(!cellFree(l.x,l.z))l.life=Math.min(l.life,.25);if(Math.hypot(l.x-P.x,l.z-P.z)>45)l.life=0;
  if(l.life<=0){l.on=false;lvIM.setMatrixAt(k,ZERO);continue;}
  const f=Math.min(1,l.life/.5,l.age/.3);o3.position.set(l.x,l.y,l.z);o3.rotation.set(l.rx,l.ry,l.rz);o3.scale.set(l.sc*(l.paper?1:.62)*f,l.sc*f,l.sc*f);o3.updateMatrix();lvIM.setMatrixAt(k,o3.matrix);}
 lvIM.visible=lvAny;if(lvAny)lvIM.instanceMatrix.needsUpdate=true;}
// steam rising from a few manholes in the streets
const VENTS=[];
for(const[x,z] of[[RX[0]+2.2,18],[RX[1]-2.2,62],[62,RZ[0]+2.2],[118,RZ[1]-2.2],[RX[0]-2.2,120],[84,RZ[1]+2.2],[RX[1]+2.2,126],[22,RZ[0]-2.2]]){const c=cellOf(x,z);if(!grid[c]&&surf[c]===SU.road)VENTS.push({x,z,acc:rnd(0,1)});}
let mhIM=null;
if(VENTS.length){const tx=mk(128,128,g=>{g.fillStyle='#3a3936';circ(g,64,64,62);g.fill();g.strokeStyle='#26251f';g.lineWidth=7;circ(g,64,64,56);g.stroke();g.save();circ(g,64,64,50);g.clip();g.strokeStyle='#4c4a45';g.lineWidth=4;for(let k=-60;k<70;k+=12){g.beginPath();g.moveTo(k,0);g.lineTo(k+64,128);g.stroke();g.beginPath();g.moveTo(128-k,0);g.lineTo(64-k,128);g.stroke();}g.restore();g.fillStyle='#1d1c19';for(const[a,b] of[[50,64],[78,64]]){rrect(g,a-6,b-2.5,12,5,2);g.fill();}});
 const tex=new THREE.CanvasTexture(tx);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=Math.min(4,maxAniso);
 const cg=new THREE.CircleGeometry(.38,20);cg.rotateX(-PI/2);
 mhIM=new THREE.InstancedMesh(cg,new THREE.MeshStandardMaterial({map:tex,roughness:.6,metalness:.55,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),VENTS.length);
 VENTS.forEach((v,k)=>mhIM.setMatrixAt(k,Mx(v.x,hAt(v.x,v.z)+.006,v.z,rnd(0,TAU))));mhIM.receiveShadow=true;world.add(mhIM);}
function steamStep(dt){const wd=windD(),cool=1+ENV.wet*1.5+F.mist*2+(sunE()<4?1.2:0);
 for(const v of VENTS){const d=Math.hypot(v.x-P.x,v.z-P.z);if(d>42)continue;v.acc+=dt*2.6*cool;while(v.acc>1){v.acc--;const life=rnd(2.2,3.4);fadd(v.x+rnd(-.2,.2),.06,v.z+rnd(-.2,.2),wd.x*.35+rnd(-.08,.08),rnd(.3,.55),wd.y*.35+rnd(-.08,.08),life,rnd(.45,.75),'#eef0f1',-.04,4.5);}}}
// flies buzzing round the trash bags near you
const FLIES=[];let flyT=0;
function fliesStep(dt){flyT-=dt;const ok=dayF()>.3&&ENV.storm<.25;
 if(flyT<=0){flyT=.6;const near=[];if(ok)query(P.x,P.z,8,i=>{if(salive[i]!==1||sty[i]!==5)return;const dx=sx[i]+sox[i]-P.x,dz=sz[i]+soz[i]-P.z,d=dx*dx+dz*dz;if(d<64&&hash2(i,5,3)<.6)near.push(d,i);});
  const keep=[];for(let q=0;q<near.length;q+=2)keep.push(q);keep.sort((a,b)=>near[a]-near[b]);const want=keep.slice(0,3).map(q=>near[q+1]);
  for(const f of FLIES)if(!want.includes(f.i))f.gone=true;
  for(const i of want)if(!FLIES.some(f=>f.i===i&&!f.gone)){const ps=[];for(let k=0;k<4;k++){const p=fadd(sx[i],sy[i]+.3,sz[i],0,0,0,30,.02,'#151515',0);if(p)ps.push({p,a:rnd(0,TAU),w:rnd(5,9)*(k%2?1:-1),r:rnd(.15,.35),h:rnd(.12,.45),ph:rnd(0,6)});}FLIES.push({i,ps,gone:false});}}
 for(let q=FLIES.length-1;q>=0;q--){const f=FLIES[q],i=f.i;if(f.gone||salive[i]!==1){for(const s of f.ps){s.p.life=Math.min(s.p.life,.5);s.p.max=s.p.life;s.p.vx=rnd(-2,2);s.p.vy=rnd(.5,2);s.p.vz=rnd(-2,2);}FLIES.splice(q,1);continue;}
  const cx=sx[i]+sox[i],cy=sy[i],cz=sz[i]+soz[i];for(const s of f.ps){s.a+=s.w*dt;const r=s.r*(1+.3*Math.sin(time*3.1+s.ph));s.p.x=cx+Math.cos(s.a)*r;s.p.z=cz+Math.sin(s.a*1.3)*r;s.p.y=cy+s.h+Math.sin(time*7+s.ph)*.08;s.p.vx=s.p.vy=s.p.vz=0;s.p.life=s.p.max;}}}
// an airliner crossing high overhead every couple of minutes
const planeGeo=mergeGeos([[G.cyl,Mx(0,0,0,0,1.9,28,1.9,PI/2),'#f4f5f7'],[G.sph,Mx(0,0,14,0,1.9,1.9,3.4),'#f4f5f7'],[G.cone,Mx(0,.35,-16.5,0,1.85,5,1.85,-PI/2),'#f4f5f7'],
 [G.box,Mx(0,-.7,1,0,33,.45,4.6),'#dfe3e8'],[G.box,Mx(0,.5,-16.5,0,11,.3,2.6),'#dfe3e8'],[G.box,Mx(0,3.4,-16.8,0,.4,5.8,3.6),'#2f6fb5'],
 [G.cyl,Mx(7,-1.7,3.5,0,1.05,3.6,1.05,PI/2),'#c3c8d0'],[G.cyl,Mx(-7,-1.7,3.5,0,1.05,3.6,1.05,PI/2),'#c3c8d0'],[G.box,Mx(0,-1.05,0,0,3.85,.25,26),'#b9bec6']]);
const plane=new THREE.Mesh(planeGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.25,fog:false}));plane.visible=false;plane.frustumCulled=false;scene.add(plane);
const PL={on:false,t:rnd(35,80),x:0,z:0,y:150,dx:1,dz:0,s:0,len:2800,spd:78};
function planeStep(dt){if(!PL.on){if((PL.t-=dt)<=0){if(ENV.storm>.3){PL.t=30;return;}const a=rnd(0,TAU);PL.dx=Math.cos(a);PL.dz=Math.sin(a);const o=rnd(130,330)*(Math.random()<.5?-1:1);PL.x=MW/2-PL.dx*PL.len/2-PL.dz*o;PL.z=MD/2-PL.dz*PL.len/2+PL.dx*o;PL.y=rnd(138,160);PL.s=0;PL.on=true;plane.visible=true;plane.rotation.set(0,Math.atan2(PL.dx,PL.dz),0);}return;}
 PL.s+=PL.spd*dt;if(PL.s>PL.len){PL.on=false;plane.visible=false;PL.t=rnd(90,170);return;}plane.position.set(PL.x+PL.dx*PL.s,PL.y,PL.z+PL.dz*PL.s);}
// traffic on the ring road just outside the square (decorative, nothing collides)
const carGeo=(()=>{const A={p:[],n:[],c:[]};for(const g of[PG.car,PG.carGlass]){const p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;for(let i=0;i<p.count;i++){A.p.push(p.getX(i),p.getY(i),p.getZ(i));A.n.push(n.getX(i),n.getY(i),n.getZ(i));if(g===PG.carGlass)A.c.push(.012,.02,.035);else A.c.push(c.getX(i),c.getY(i),c.getZ(i));}}return toGeo(A);})();
const LANES=[{ax:0,c:-5,d:1},{ax:0,c:-8.2,d:-1},{ax:0,c:MD+5,d:-1},{ax:0,c:MD+8.2,d:1},{ax:1,c:-5,d:-1},{ax:1,c:-8.2,d:1},{ax:1,c:MW+5,d:1},{ax:1,c:MW+8.2,d:-1}];
const NCAR=12,CARS=[];
const carIM=new THREE.InstancedMesh(carGeo,carMat,NCAR);carIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);carIM.frustumCulled=false;carIM.receiveShadow=true;world.add(carIM);
// the river (module I) lies south of the riverside road: north-south lanes turn onto it instead of crossing the water
const QA=MD+5,QB=MD+8.2,laneOf=(ax,c)=>LANES.find(l=>l.ax===ax&&l.c===c);
for(let k=0;k<NCAR;k++){const L=LANES[k%LANES.length];let s=rnd(-90,230);if(L.ax===1&&s>QA-4)s=rnd(-90,QA-8);CARS.push({L,s,v:rnd(9,14),x:0,z:0,vx:0,vz:0});carIM.setColorAt(k,tmpC2.set(CARC[(k*5+3)%CARC.length]).convertSRGBToLinear());}
function carsStep(dt){for(let k=0;k<NCAR;k++){const c=CARS[k];let L=c.L;const prev=c.s;c.s+=L.d*c.v*dt;
  if(L.ax===1&&L.d>0){const tz=L.c<MW/2?QB:QA;if(c.s>=tz){c.L=laneOf(0,tz);c.s=L.c;}}// southbound: turn along the river
  else if(L.ax===0&&(L.c===QA||L.c===QB)){const tx=L.c===QB?MW+8.2:-5;if((prev-tx)*(c.s-tx)<=0&&Math.random()<.5){c.L=laneOf(1,tx);c.s=L.c;}}// riverside: sometimes turn north
  if(c.s>235||c.s<-95){if(c.L.ax===1){c.L=laneOf(0,QB);c.s=-95;}else c.s=c.L.d>0?-95:235;c.v=rnd(9,14);}L=c.L;
  if(L.ax===0){c.x=c.s;c.z=L.c;c.vx=L.d*c.v;c.vz=0;}else{c.x=L.c;c.z=c.s;c.vx=0;c.vz=L.d*c.v;}
  o3.position.set(c.x,0,c.z);o3.rotation.set(0,L.ax===0?(L.d>0?0:PI):(L.d>0?-PI/2:PI/2),0);o3.scale.setScalar(1);o3.updateMatrix();carIM.setMatrixAt(k,o3.matrix);}
 carIM.instanceMatrix.needsUpdate=true;}

/* ---------- 5. spatial audio: fountain, machinery, traffic, birds, pigeons, rain, steps (all synthesised) ---------- */
const FA={ok:false,dead:false,V:[],t:0,birdT:0,thT:20,pat:0};
const bq=(type,f,q)=>{const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;if(q)b.Q.value=q;return b;};
const gn=v=>{const g=AC.createGain();g.gain.value=v;return g;};
function aTone(dest,t,f,dur,type,vol,f1){const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f1&&f1!==f)o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.012,dur*.3));g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+.03);}
function aNoise(dest,t,dur,f0,f1,q,vol,type,buf){const s=AC.createBufferSource();s.buffer=buf||noiseBuf;const fl=bq(type||'bandpass',f0,q||1);if(f1&&f1!==f0)fl.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.015,dur*.3));g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl);fl.connect(g);g.connect(dest);s.start(t,Math.random()*.5);s.stop(t+dur+.05);}
function aInit(){if(FA.ok||FA.dead||!AC||!master||!noiseBuf)return;try{
 const sr=AC.sampleRate,mkBuf=(sec,fn)=>{const b=AC.createBuffer(1,Math.floor(sr*sec),sr),d=b.getChannelData(0);fn(d);const dr=(d[d.length-1]-d[0])/d.length;let mx=0;for(let i=0;i<d.length;i++){d[i]-=dr*i;mx=Math.max(mx,Math.abs(d[i]));}for(let i=0;i<d.length;i++)d[i]/=mx||1;return b;};
 FA.pink=mkBuf(2,d=>{let b0=0,b1=0,b2=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b0=.99765*b0+w*.099;b1=.963*b1+w*.2965;b2=.57*b2+w*1.0526;d[i]=b0+b1+b2+w*.1848;}});
 FA.brown=mkBuf(4,d=>{let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l;}});
 FA.bus=gn(0);FA.bus.connect(master);FA.sfx=gn(1);FA.sfx.connect(master);
 FA.stepP=[-.13,.13].map(v=>{if(!AC.createStereoPanner)return FA.sfx;const p=AC.createStereoPanner();p.pan.value=v;p.connect(FA.sfx);return p;});
 const src=(buf,rate)=>{const s=AC.createBufferSource();s.buffer=buf;s.loop=true;if(rate)s.playbackRate.value=rate;s.start(0,Math.random()*buf.duration*.9);return s;};
 const voice=(x,y,z,ref,vol,on)=>{const g=gn(0),p=AC.createStereoPanner?AC.createStereoPanner():null;if(p){g.connect(p);p.connect(FA.bus);}else g.connect(FA.bus);const v={g,p,x,y,z,ref,vol,on:on!==false,lv:0};FA.V.push(v);return v;};
 FA.voice=voice;
 if(fountainSpray){const v=voice(fountainSpray.x,CURB+1.2,fountainSpray.z,5.5,.085),a=src(FA.pink),f1=bq('bandpass',2300,.55),b=src(FA.brown,1.7),f2=bq('lowpass',650),m=gn(.8),g2=gn(.7);a.connect(f1);f1.connect(m);b.connect(f2);f2.connect(g2);g2.connect(m);
  const lfo=AC.createOscillator();lfo.frequency.value=2.3;const lg=gn(.16);lfo.connect(lg);lg.connect(m.gain);lfo.start();m.connect(v.g);FA.fount=v;}
 {const v=voice(ST.x,2.5,ST.z,8,.05),o1=AC.createOscillator(),o2=AC.createOscillator();o1.type='sawtooth';o1.frequency.value=49;o2.type='square';o2.frequency.value=98.6;const f=bq('lowpass',230,.9),m=gn(.75),g2=gn(.22);o1.connect(f);o2.connect(g2);g2.connect(f);f.connect(m);
  const lfo=AC.createOscillator();lfo.frequency.value=.55;const lg=gn(.25);lfo.connect(lg);lg.connect(m.gain);m.connect(v.g);o1.start();o2.start();lfo.start();FA.hum=v;}
 {const v=voice(0,1,0,28,.032),s=src(FA.brown,.8),f=bq('lowpass',320);s.connect(f);f.connect(v.g);FA.edge=v;}
 FA.cars=[0,1].map(()=>{const v=voice(0,.6,0,15,.05,false),s=src(FA.brown,1),f=bq('bandpass',420,.8);s.connect(f);f.connect(v.g);v.s=s;v.car=null;return v;});
 FA.tree=voice(0,4,0,9,1);
 for(const fl of FLOCK)fl.v=voice(fl.cx,.3,fl.cz,6,1);
 {const v=voice(0,.3,0,2.6,.022,false),s=src(FA.pink),f=bq('highpass',3200);s.connect(f);f.connect(v.g);FA.hiss=v;}
 {const v=voice(0,.4,0,1,.016,false),o=AC.createOscillator();o.type='sawtooth';o.frequency.value=210;const lfo=AC.createOscillator();lfo.frequency.value=6.5;const lg=gn(30);lfo.connect(lg);lg.connect(o.frequency);const f=bq('bandpass',640,1.4);o.connect(f);f.connect(v.g);o.start();lfo.start();FA.buzz=v;}
 {const v=voice(0,150,0,260,.075,false),s=src(FA.brown,.65),f=bq('lowpass',430);s.connect(f);f.connect(v.g);FA.plane=v;}
 {const s=src(FA.pink),hp=bq('highpass',420),lp=bq('lowpass',7500),g=gn(0);s.connect(hp);hp.connect(lp);lp.connect(g);g.connect(FA.bus);FA.rG=g;FA.rLP=lp;const b=src(FA.brown,1.25),f=bq('lowpass',360),g2=gn(0);b.connect(f);f.connect(g2);g2.connect(FA.bus);FA.rB=g2;}
 FA.birdT=AC.currentTime+3;FA.ok=true;}catch(e){FA.dead=true;}}
function vUpd(v,t){let g=0,pn=0;if(v.on&&v.vol>0){const dx=v.x-P.x,dz=v.z-P.z,dy=v.y-(P.y+1.6),d=Math.hypot(dx,dy,dz),c=Math.cos(P.yaw),s=Math.sin(P.yaw),lx=dx*c-dz*s,lf=-dx*s-dz*c,hd=Math.hypot(lx,lf)||1;
  pn=clamp(lx/hd,-1,1)*.8*Math.min(1,hd/(hd+Math.abs(dy)*.4));const q=d/v.ref;g=v.vol/(1+q*q)*(.82+.18*lf/hd);}
 if(Math.abs(g-v.lv)>1e-6||g>0){v.g.gain.setTargetAtTime(g,t,.1);v.lv=g;}if(v.p)v.p.pan.setTargetAtTime(pn,t,.1);}
function chirp(t,kind,vol){const d=FA.tree.g;
 if(kind===0){const n=3+(Math.random()*4|0),f0=rnd(3100,4400),gap=rnd(.09,.14);for(let k=0;k<n;k++)aTone(d,t+k*gap,f0*rnd(.92,1.08),.06,'sine',vol,f0*rnd(1.15,1.35));}
 else if(kind===1){let tt=t;for(let k=0;k<5+(Math.random()*3|0);k++){const f=rnd(1700,3300),du=rnd(.07,.16);aTone(d,tt,f,du,'sine',vol*.8,f*rnd(.72,1.38));tt+=du+rnd(.02,.07);}}
 else{for(const o of[0,.42,.7,1.12,1.4])aTone(d,t+o,rnd(470,500),.28,'sine',vol*1.4,430);}}
function coo(v,t){const os=AC.createOscillator(),am=AC.createOscillator(),ag=gn(.6),lg=gn(.4),eg=gn(0);os.type='sine';am.frequency.value=rnd(24,32);am.connect(lg);lg.connect(ag.gain);os.connect(ag);ag.connect(eg);eg.connect(v.g);
 let tt=t;for(const[du,f] of[[.22,rnd(395,425)],[.36,rnd(440,470)],[.26,rnd(385,410)]]){os.frequency.setValueAtTime(f,tt);os.frequency.exponentialRampToValueAtTime(f*.86,tt+du);eg.gain.setValueAtTime(.0001,tt);eg.gain.exponentialRampToValueAtTime(.06,tt+.05);eg.gain.exponentialRampToValueAtTime(.0001,tt+du);tt+=du+.07;}
 os.start(t);am.start(t);os.stop(tt+.05);am.stop(tt+.05);}
function flaps(v,t,n){const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;const f=bq('bandpass',rnd(900,1300),.7),g=AC.createGain();g.gain.setValueAtTime(0,t);let tt=t;
 for(let k=0;k<n;k++){const a=.14*(1-k/n*.75);g.gain.setValueAtTime(0,tt);g.gain.linearRampToValueAtTime(a,tt+.012);g.gain.exponentialRampToValueAtTime(.001,tt+.065);tt+=rnd(.072,.095);}
 s.connect(f);f.connect(g);g.connect(v.g);s.start(t,Math.random()*.5);s.stop(tt+.1);}
function thunder(t){const s=AC.createBufferSource();s.buffer=FA.brown;s.loop=true;s.playbackRate.value=rnd(.45,.75);const f=bq('lowpass',rnd(140,260),.7),g=AC.createGain(),v=rnd(.1,.18);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v*.5,t+rnd(.25,.7));g.gain.exponentialRampToValueAtTime(v,t+rnd(.9,1.5));g.gain.exponentialRampToValueAtTime(v*.4,t+rnd(2.2,3));g.gain.exponentialRampToValueAtTime(.0001,t+rnd(5.5,7.5));
 s.connect(f);f.connect(g);g.connect(FA.bus);s.start(t,Math.random()*3);s.stop(t+8);}
// footsteps by surface (stone, asphalt, grass, gravel) with splashes when it is wet
const SURFK=[1,0,0,2,1,0,1,3];   // road, side, plaza, grass, parking, market, court, path -> 0 stone, 1 asphalt, 2 grass, 3 gravel
F.side=0;
function stepSnd(){if(!AC||S.mute)return;if(!FA.ok)aInit();if(!FA.ok)return;
 const land=!P.onGround&&P.vy<-3,t=AC.currentTime+.005,k=SURFK[surf[cellOf(P.x,P.z)]]||0,run=P.spd>speedOf()*1.2,v=(land?1.5:1)*(run?1.2:1)*rnd(.85,1.1);F.side^=1;const d=FA.stepP[F.side];
 if(land){BD.dipV-=clamp((-P.vy-3)/7,0,1)*1.05+.25;aNoise(d,t,.12,300,140,.8,.09*v,'lowpass');}
 if(k===0){aNoise(d,t,.035,rnd(2300,2900),1800,1.3,.05*v);aTone(d,t,rnd(120,150),.05,'triangle',.035*v,90);}
 else if(k===1){aNoise(d,t,.055,rnd(1200,1600),900,.9,.045*v);aNoise(d,t+.01,.03,4500,4000,1,.012*v,'highpass');}
 else if(k===2){aNoise(d,t,.13,rnd(2800,3500),2400,.6,.03*v);aTone(d,t,85,.06,'sine',.02*v,60);}
 else{aNoise(d,t,.08,rnd(1800,2300),1500,.7,.045*v);aNoise(d,t+.025,.05,2600,2200,.9,.025*v);}
 if(ENV.wet>.4&&!CV[cellOf(P.x,P.z)]){const w=(ENV.wet-.4)/.6;if(k===2)aNoise(d,t,.11,800,500,.8,.03*w*v,'lowpass');else{aNoise(d,t+.008,.15,rnd(1000,1300),2700,1.4,.05*w*v);aTone(d,t+.02,rnd(480,600),.05,'sine',.012*w*v,950);}}}
sfx.step=stepSnd;
function aTick(dt,active){if(!FA.ok){if(AC&&!FA.dead&&AC.state==='running')aInit();if(!FA.ok)return;}
 const t=AC.currentTime,st=ENV.storm;FA.acc=(FA.acc||0)+dt;
 FA.bus.gain.setTargetAtTime(S.mute?0:active?1:.4,t,.3);
 // covered? (awnings, the bus shelter, stalls; trees a little)
 F.cov=lerp(F.cov||0,FA.cov||0,Math.min(1,dt*4));
 if(t-FA.t>.05){FA.t=t;FA.cov=CV[cellOf(P.x,P.z)]?1:nearTree(P.x,P.z,1.6)?.45:0;
  FA.rG.gain.setTargetAtTime(.11*Math.pow(st,.8)*(1-.45*F.cov),t,.3);FA.rB.gain.setTargetAtTime(.07*Math.pow(st,1.4)*(1-.25*F.cov),t,.3);FA.rLP.frequency.setTargetAtTime(7500-5600*F.cov,t,.2);
  let ei=0,m=P.z;if(MD-P.z<m){m=MD-P.z;ei=1;}if(P.x<m){m=P.x;ei=2;}if(MW-P.x<m){m=MW-P.x;ei=3;}FA.edge.x=ei===2?-10:ei===3?MW+10:P.x;FA.edge.z=ei===0?-10:ei===1?MD+10:P.z;FA.edge.vol=.032*(1-st*.5);
  for(const v of FA.cars){if(!v.car||Math.random()<.1){let best=null,bd=1e9;for(const c2 of CARS){if(FA.cars.some(o=>o!==v&&o.car===c2))continue;const d=Math.hypot(c2.x-P.x,c2.z-P.z);if(d<bd){bd=d;best=c2;}}v.car=best;}
   if(v.car){v.on=true;v.x=v.car.x;v.z=v.car.z;const dx=P.x-v.x,dz=P.z-v.z,dl=Math.hypot(dx,dz)||1,vr=(v.car.vx*dx+v.car.vz*dz)/dl;v.s.playbackRate.setTargetAtTime(clamp(1+vr/90,.75,1.25),t,.2);}}
  if(FA.plane){FA.plane.on=PL.on;if(PL.on){FA.plane.x=plane.position.x;FA.plane.y=plane.position.y;FA.plane.z=plane.position.z;}}
  let hv=null,hd=15;for(const v of VENTS){const d=Math.hypot(v.x-P.x,v.z-P.z);if(d<hd){hd=d;hv=v;}}FA.hiss.on=!!hv;if(hv){FA.hiss.x=hv.x;FA.hiss.z=hv.z;}
  const f0=FLIES[0];FA.buzz.on=!!f0&&salive[f0.i]===1;if(FA.buzz.on){let best=f0,bd=1e9;for(const f of FLIES){const d=Math.hypot(sx[f.i]-P.x,sz[f.i]-P.z);if(d<bd){bd=d;best=f;}}FA.buzz.x=sx[best.i]+sox[best.i];FA.buzz.z=sz[best.i]+soz[best.i];FA.buzz.y=sy[best.i]+.35;}
  for(const fl of FLOCK){if(!fl.v)continue;if(fl.st===0){fl.v.x=fl.cx;fl.v.z=fl.cz;fl.v.y=.3;}else{const b=fl.birds[0];fl.v.x=b.x;fl.v.y=b.y;fl.v.z=b.z;}}
  for(const v of FA.V)vUpd(v,t);}
 if(S.mute||!active)return;
 const df=dayF();
 if(t>FA.birdT){FA.birdT=t+rnd(2,6)/Math.max(.25,df);if(df>.3&&st<.15){let best=null,n=0;for(const tr of PROPS.tree){const d=Math.hypot(tr.x-P.x,tr.z-P.z);if(d<24&&d>2.5&&Math.random()<1/(++n)){best=tr;}}
   if(best){FA.tree.x=best.x;FA.tree.y=(best.y||0)+3.2*(best.s||1);FA.tree.z=best.z;vUpd(FA.tree,t);const r=Math.random();chirp(t+.08,r<.55?0:r<.88?1:2,.028*(1-st));}}}
 for(const fl of FLOCK){if(fl.st!==0||!fl.v)continue;fl.coo-=dt;if(fl.coo<=0){fl.coo=rnd(3,9);if(Math.hypot(fl.cx-P.x,fl.cz-P.z)<20)coo(fl.v,t+.05);}}
 if(st>.6){FA.thT-=dt;if(FA.thT<=0){FA.thT=rnd(16,34);const lag=rnd(1.2,4);thunder(t+lag);if(shOK()&&GB&&GB.flash){setTimeout(()=>{if(ENV.storm>.5)GB.flash(.05,'#e6edff');},rnd(0,400));}}}else FA.thT=Math.max(FA.thT,8);
 if(F.cov>.6&&st>.1){FA.pat+=dt*st*14;while(FA.pat>1){FA.pat--;aNoise(FA.sfx,t+rnd(0,.05),.025,rnd(2500,4200),0,2,.008*st,'bandpass');}}}

/* ---------- 6. body presence: breathing, arm sway that trails the mouse, landing dip, strafe tilt ---------- */
const BD={ly:null,lp:0,ry:0,gy:0,lx:0,lz:0,dip:0,dipV:0,br:0,ex:0,tilt:0,vyl:0};
rig.rotation.order='YXZ';
FCAM.f=(dt)=>{const veh=S.tool==='sweeper',sh=shOK();
 if(BD.ly===null){BD.ly=P.yaw;BD.lp=P.pitch;}
 if(dt>0){let dy=P.yaw-BD.ly;while(dy>PI)dy-=TAU;while(dy<-PI)dy+=TAU;const dp=P.pitch-BD.lp;BD.ly=P.yaw;BD.lp=P.pitch;
  const k=Math.min(1,dt*9),c=Math.cos(P.yaw),s=Math.sin(P.yaw),vl=P.vx*c-P.vz*s,vf=-P.vx*s-P.vz*c;
  BD.ry=lerp(BD.ry,clamp(-dy/dt*.014,-.085,.085),k);BD.gy=lerp(BD.gy,clamp(-dp/dt*.01,-.03,.03),k);
  const ka=Math.min(1,dt*6);BD.lx=lerp(BD.lx,clamp(-vl*.0055,-.03,.03),ka);BD.lz=lerp(BD.lz,clamp(vf*.0035,-.02,.025),ka);
  BD.vyl=lerp(BD.vyl,clamp(-P.vy*.006,-.035,.035),Math.min(1,dt*10));
  BD.tilt=lerp(BD.tilt,clamp(-vl/Math.max(3,speedOf())*.016,-.02,.02),Math.min(1,dt*5));
  BD.ex=clamp(BD.ex+(P.spd>speedOf()*1.15?dt*.12:-dt*.05),0,1);BD.br+=dt*TAU*(.23+.2*BD.ex);
  BD.dipV+=(-BD.dip*140-BD.dipV*17)*dt;BD.dip=clamp(BD.dip+BD.dipV*dt,-.12,.05);}
 const br=Math.sin(BD.br),idle=1-P.bob*.7,cs=veh?.25:1,ds=sh?1:.45;
 FCAM.cx=0;FCAM.cz=0;FCAM.ry=0;
 FCAM.cy=(sh?br*.005*(1+BD.ex)*idle*cs:0)+BD.dip*ds;FCAM.rx=(sh?br*.0024*idle*cs:0)+BD.dip*.15*ds;FCAM.rz=sh?BD.tilt*cs:0;
 const lx=BD.lx*cs,ly=(br*.004*(1+BD.ex)+BD.gy+BD.vyl+BD.dip*.4)*cs,lz=BD.lz*cs,c=Math.cos(P.yaw),s=Math.sin(P.yaw);
 FCAM.gx=lx*c+lz*s;FCAM.gz=-lx*s+lz*c;FCAM.gy=ly;FCAM.gr=BD.ry*cs;FCAM.gp=br*.004*idle*cs;FCAM.gk=BD.tilt*.8*cs;};

/* ---------- 7. HUD weather badge, pause-menu switch, hooks ---------- */
const WXI=$('f-wx');let wxShowT=0,wxIcon='',wxLab='';
function iconNow(){const st=ENV.storm,night=sunE()<-2;if(!S.f.w)return night?'🌙':'☀️';if(st>.55)return'🌧️';if(st>.06)return ENV.dark>.6?'🌧️':'🌦️';if(F.mist>.4)return'🌫️';if(ENV.dark>.3)return'☁️';if(ENV.dark>.08)return night?'☁️':'⛅';return night?'🌙':'☀️';}
{const row=$('b-dnSeg')?$('b-dnSeg').closest('.row'):$('sSeg')?$('sSeg').closest('.row'):null;if(row){row.insertAdjacentHTML('afterend','<div class="row">Weather <span class="seg" id="f-wSeg"><button data-v="1">On</button><button data-v="0">Off</button></span></div>');
 const mark=()=>document.querySelectorAll('#f-wSeg button').forEach(b=>b.classList.toggle('on',+b.dataset.v===(S.f.w?1:0)));
 document.querySelectorAll('#f-wSeg button').forEach(b=>b.onclick=()=>{S.f.w=+b.dataset.v;if(!S.f.w){F.wx.st='clear';F.wx.t=200;}mark();save();});mark();}}
let saveAcc=0;
HOOK.update.push(dt=>{
 wxStep(dt);rainFx(dt);birdsStep(dt);leavesStep(dt);steamStep(dt);fliesStep(dt);planeStep(dt);carsStep(dt);
 RU.uT.value=(RU.uT.value+dt)%1000;
 if(F.wx.labelT>0)F.wx.labelT-=dt;
 if((saveAcc+=dt)>1){saveAcc=0;S.f.ws=F.wx.st;S.f.wt=Math.round(F.wx.t);S.f.wet=+ENV.wet.toFixed(3);}});
const rc=new THREE.Color();
HOOK.visuals.push(dt=>{
 const st=ENV.storm,wd=windD();RU.uCam.value.copy(camera.position);
 rain.visible=st>.01;if(rain.visible){rainGeo.instanceCount=Math.round(RAIN_N*clamp(st,0,1));const g=gust(P.x,P.z),ws=1+2.6*st*(.5+g);RU.uVel.value.set(wd.x*ws,-(7.4+2.6*st),wd.y*ws);RU.uLen.value=.34+.3*st;
  rc.copy(scene.fog.color);const l=rc.r*.3+rc.g*.6+rc.b*.1;rc.lerp(tmpC.setRGB(l,l,l),.5).multiplyScalar(.92).addScalar(.05);RU.uCol.value.copy(rc);RU.uA.value=(.28+.34*st)*(sunE()<-3?.75:1);}
 const rp=st*(.35+.65*ENV.wet);ripples.visible=rp>.03;if(ripples.visible){ripGeo.instanceCount=Math.round(RIP_N*clamp(st*1.1,0,1));PU.uA.value=.38*(.4+.6*ENV.wet);PU.uCol.value.copy(rc);}
 const ma=Math.max(F.mist,st*.45);mist.visible=ma>.02;if(mist.visible){MU.uA.value=.27*ma;MU.uW.value.set(wd.x*.5,wd.y*.5);MU.uCol.value.copy(scene.fog.color).multiplyScalar(1.06);}
 if(AC)aTick(dt,dt>0);});
HOOK.hud.push(dt=>{if(!WXI)return;const ic=iconNow();if(ic!==wxIcon){wxIcon=ic;setTxt('f-wxI',ic);}
 const lab=F.wx.labelT>0&&S.f.w?F.wx.label:'';if(lab&&lab!==wxLab){wxLab=lab;setTxt('f-wxT',lab);WXI.classList.remove('f-show');void WXI.offsetWidth;WXI.classList.add('f-show');wxShowT=4.2;}
 if(wxShowT>0){wxShowT-=dt;if(wxShowT<=0){WXI.classList.remove('f-show');wxLab='';}}
 WXI.classList.toggle('f-off',!S.f.w);});
HOOK.start.push(()=>{if(S.f.w&&F.wx.st==='clear'&&F.wx.t>200)F.wx.t=rnd(120,200);});

window.__gF={F,ENV,rain,ripples,mist,RU,PU,MU,BW,SW,lvIM,carIM,planeMesh:plane,mhIM,BIRDS,FLOCK,SQ,CARS,PL,CROSS,LVS,VENTS,FLIES,BD,get FA(){return FA;},
 setWeather:(st,instant)=>{setWx(st,instant);return st;},state:()=>({st:F.wx.st,t:+F.wx.t.toFixed(1),storm:+ENV.storm.toFixed(3),wet:+ENV.wet.toFixed(3),dark:+ENV.dark.toFixed(3),fog:+ENV.fog.toFixed(3),mist:+F.mist.toFixed(3)}),
 simulate:(sec,step)=>{step=step||5;const log=[];const keep={st:F.wx.st,t:F.wx.t,prev:F.wx.prev,lt:F.wx.labelT,lab:F.wx.label,storm:ENV.storm,wet:ENV.wet,dark:ENV.dark,fog:ENV.fog,mist:F.mist};for(let s=0;s<=sec;s+=step){if(s%30===0)log.push([s,F.wx.st,+ENV.storm.toFixed(2),+ENV.wet.toFixed(2),+ENV.dark.toFixed(2),+ENV.fog.toFixed(2),+F.mist.toFixed(2)]);wxStep(step);}
  F.wx.st=keep.st;F.wx.t=keep.t;F.wx.prev=keep.prev;F.wx.labelT=keep.lt;F.wx.label=keep.lab;ENV.storm=keep.storm;ENV.wet=keep.wet;ENV.dark=keep.dark;ENV.fog=keep.fog;F.mist=keep.mist;return log;},
 flush:k=>flush(FLOCK[k||0]),plane:()=>{PL.t=0;},cross:()=>{CROSS.t=0;},cover:(x,z)=>CV[cellOf(x,z)]/32,spots:SPOTS,drips:()=>DRIP.length/3};
})();

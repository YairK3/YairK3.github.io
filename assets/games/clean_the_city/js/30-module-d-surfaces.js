/* ===================== MODULE D: realistic surfaces & lighting ===================== */
/*@@MODULE_D@@*/
/* Module D: realistic surfaces, materials, lighting and image. Reads ENV every frame (wet, dark, fog). */
(()=>{'use strict';
const gB=window.__gB||{},dDK=gB.DK,dDN=gB.DN||{e:30};
const D={wet:0,dark:0,fog:1,dq:0,hemiG:new THREE.Color(),tmp:new THREE.Color(),grey:new THREE.Color(.62,.65,.7)};
const DU={dEnv:{value:new THREE.Vector4(0,0,0,0)},dRoom:{value:new THREE.Vector3(.3,0,0)}};
/* ---------- D1. shared noise texture (tileable, 3 octave bands in R G B) ---------- */
const dNz=(()=>{const N=256;const c=mk(N,N,g=>{const im=g.createImageData(N,N),d=im.data;
 const per=(x,y,o,s)=>hash2(((x%o)+o)%o,((y%o)+o)%o,o*7+s);
 const vn=(x,y,o,s)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),a=per(xi,yi,o,s),b=per(xi+1,yi,o,s),c=per(xi,yi+1,o,s),e=per(xi+1,yi+1,o,s);return a+(b-a)*u+(c-a)*v+(a-b-c+e)*u*v;};
 const fbm=(x,y,o0,oct,s)=>{let f=0,a=.5,o=o0,t=0;for(let k=0;k<oct;k++){f+=vn(x/N*o,y/N*o,o,s+k*13)*a;t+=a;a*=.5;o*=2;}return f/t;};
 const st=(v)=>Math.max(0,Math.min(255,Math.round((v-.5)*1.7*255+128)));
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4;d[i]=st(fbm(x,y,4,4,1));d[i+1]=st(fbm(x,y,8,4,5));d[i+2]=st(fbm(x,y,32,3,9));d[i+3]=255;}
 g.putImageData(im,0,0);});
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,maxAniso);return t;})();
DU.dNz={value:dNz};
/* ---------- D2. world mask over the 140 m map: R contact shadow / AO, G where water pools, B grime and oil ---------- */
const dMaskCv=mk(1024,1024),dMask=new THREE.CanvasTexture(dMaskCv);dMask.anisotropy=Math.min(4,maxAniso);
DU.dMask={value:dMask};
const D_AO_EXTRA=[];// [x,z,w,d,ry,alpha] rectangles other modules can add with __gD.addAO()
function dPaintMask(){const N=1024,K=N/MW;
 // each layer is drawn sharp on a scratch canvas, then blurred onto its channel in ONE filtered drawImage (fast)
 const lay=()=>{const c=mk(N,N),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,N,N);return[c,g];};
 const scr=mk(N,N),sg=scr.getContext('2d');
 const pass=(dst,blur,fn,op)=>{sg.globalCompositeOperation='source-over';sg.clearRect(0,0,N,N);fn(sg);dst.save();dst.globalCompositeOperation=op||'lighter';dst.filter=blur>0?`blur(${(blur*K).toFixed(1)}px)`:'none';dst.drawImage(scr,0,0);dst.restore();};
 const rect=(g,x,z,w,d,ry)=>{g.save();g.translate(x*K,z*K);g.rotate(-(ry||0));g.fillRect(-w*K/2,-d*K/2,w*K,d*K);g.restore();};
 const disc=(g,x,z,r)=>{g.beginPath();g.arc(x*K,z*K,r*K,0,TAU);g.fill();};
 const rr=(g,x0,z0,x1,z1,r)=>{rrect(g,x0*K,z0*K,(x1-x0)*K,(z1-z0)*K,r*K);g.fill();};
 // --- R: occlusion (gutters along the curbs, wall bases, under cars and street furniture)
 const[aC,a]=lay();
 pass(a,.22,g=>{g.fillStyle='rgba(255,255,255,.75)';for(const b of blocks)rr(g,b.x0-.05,b.z0-.05,b.x1+.05,b.z1+.05,1.4);});
 pass(a,0,g=>{g.fillStyle='#fff';for(const b of blocks)rr(g,b.x0,b.z0,b.x1,b.z1,1.4);},'destination-out');
 pass(a,.5,g=>{g.fillStyle='rgba(255,255,255,.9)';for(const b of blds)g.fillRect(b.x0*K,b.z0*K,(b.x1-b.x0)*K,(b.z1-b.z0)*K);g.fillRect((ST.x-6.5)*K,(ST.z-4.2)*K,13*K,8.4*K);});
 pass(a,1.4,g=>{g.fillStyle='rgba(255,255,255,.28)';for(const b of blds)g.fillRect(b.x0*K,b.z0*K,(b.x1-b.x0)*K,(b.z1-b.z0)*K);});
 pass(a,.35,g=>{g.fillStyle='rgba(255,255,255,.85)';for(const c of PROPS.car)rect(g,c.x,c.z,1.75,3.9,c.ry);
  g.fillStyle='rgba(255,255,255,.5)';for(const p of PROPS.dumpster)rect(g,p.x,p.z,2,2.2,p.ry);for(const p of PROPS.stall)rect(g,p.x,p.z,3.4,2.4,p.ry);for(const p of PROPS.planter)rect(g,p.x,p.z,3.4,3.4,0);for(const p of PROPS.shelter)rect(g,p.x,p.z,4.8,1.4,0);
  g.fillStyle='rgba(255,255,255,.32)';for(const p of PROPS.bench)rect(g,p.x,p.z,2.1,.8,p.ry);
  g.fillStyle='rgba(255,255,255,.45)';for(const p of[...PROPS.bin,...PROPS.hydrant,...PROPS.bollard,...PROPS.lamp,...PROPS.cone])disc(g,p.x,p.z,.3);
  g.fillStyle='rgba(255,255,255,.22)';for(const p of PROPS.tree)disc(g,p.x,p.z,1.1*(p.s||1));for(const p of PROPS.bush)disc(g,p.x,p.z,.9*(p.s||1));
  for(const[x,z,w,d,ry,al] of D_AO_EXTRA){g.fillStyle=`rgba(255,255,255,${al})`;rect(g,x,z,w,d,ry);}});
 // --- G: where puddles form (low spots: gutters, car park, plaza, random dips)
 const[gC,g0]=lay();
 pass(g0,.3,g=>{g.fillStyle='rgba(255,255,255,.42)';g.fillRect(0,0,N,N);g.fillStyle='#000';for(const b of blocks)rr(g,b.x0,b.z0,b.x1,b.z1,1.4);
  g.fillStyle='rgba(255,255,255,.22)';for(const b of blocks)rr(g,b.x0,b.z0,b.x1,b.z1,1.4);
  for(const b of blocks){const al={plaza:.38,parking:.5,market:.34,court:.3,park:0}[b.t];if(al===undefined)continue;g.fillStyle=b.t==='park'?'#000':`rgba(255,255,255,${al})`;rr(g,b.ix0,b.iz0,b.ix1,b.iz1,.8);
   if(b.t==='park'){const cx=(b.ix0+b.ix1)/2,cz=(b.iz0+b.iz1)/2;g.fillStyle='rgba(255,255,255,.4)';g.fillRect(b.ix0*K,(cz-1.3)*K,(b.ix1-b.ix0)*K,2.6*K);g.fillRect((cx-1.3)*K,b.iz0*K,2.6*K,(b.iz1-b.iz0)*K);disc(g,cx,cz,5);}}},'source-over');
 pass(g0,.45,g=>{g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=.9*K;for(const b of blocks){rrect(g,(b.x0-.45)*K,(b.z0-.45)*K,(b.x1-b.x0+.9)*K,(b.z1-b.z0+.9)*K,1.85*K);g.stroke();}});
 pass(g0,0,g=>{g.fillStyle='#fff';for(const b of blds)g.fillRect(b.x0*K,b.z0*K,(b.x1-b.x0)*K,(b.z1-b.z0)*K);},'destination-out');
 // --- B: grime, oil drips down the middle of each lane, darker wheel tracks, stains under parked cars
 const[bC,bb]=lay();const R=mulberry(606);
 const strip=(g,horiz,c,off,w,al)=>{for(let s=0;s<MW;s+=1.6){const v=al*(.35+.65*R());g.fillStyle=`rgba(255,255,255,${v.toFixed(3)})`;if(horiz)g.fillRect(s*K,(c+off-w/2)*K,1.7*K,w*K);else g.fillRect((c+off-w/2)*K,s*K,w*K,1.7*K);}};
 pass(bb,.25,g=>{for(const Z of RZ)for(const sd of[-1,1])strip(g,true,Z,sd*RHW/2,.55,.55);for(const X of RX)for(const sd of[-1,1])strip(g,false,X,sd*RHW/2,.55,.55);});
 pass(bb,.12,g=>{for(const Z of RZ)for(const sd of[-1,1])for(const o of[-.85,.85])strip(g,true,Z,sd*RHW/2+o,.35,.22);for(const X of RX)for(const sd of[-1,1])for(const o of[-.85,.85])strip(g,false,X,sd*RHW/2+o,.35,.22);});
 pass(bb,.5,g=>{g.fillStyle='rgba(255,255,255,.22)';for(const X of RX)for(const Z of RZ)g.fillRect((X-RHW)*K,(Z-RHW)*K,2*RHW*K,2*RHW*K);
  for(const b of blocks)if(b.bays)for(const by of b.bays){g.fillStyle=`rgba(255,255,255,${(.25+R()*.4).toFixed(2)})`;g.beginPath();g.ellipse(by.x*K,by.z*K,.7*K,1.1*K,0,0,TAU);g.fill();}
  for(let k=0;k<420;k++){const x=R()*MW,z=R()*MD,r=.15+R()*.5;g.fillStyle=`rgba(255,255,255,${(.08+R()*.22).toFixed(2)})`;disc(g,x,z,r);}});
 // combine into the mask (keep a neutral 2-texel border so clamping outside the map stays clean)
 const A=a.getImageData(0,0,N,N).data,Gd=g0.getImageData(0,0,N,N).data,Bd=bb.getImageData(0,0,N,N).data;
 const mg=dMaskCv.getContext('2d'),out=mg.createImageData(N,N),o=out.data;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,edge=x<2||y<2||x>N-3||y>N-3;o[i]=edge?0:A[i];o[i+1]=edge?110:Gd[i];o[i+2]=edge?40:Bd[i];o[i+3]=255;}
 mg.putImageData(out,0,0);dMask.needsUpdate=true;}
dPaintMask();
/* ---------- D3. ground, road, curb and marking shader (one program per surface kind) ---------- */
const D_GV='varying vec3 vDW;\n',D_GVP='#include <project_vertex>\nvDW=(modelMatrix*vec4(transformed,1.0)).xyz;';
const D_GF_PARS=`uniform sampler2D dMask,dNz;uniform vec4 dEnv;varying vec3 vDW;
`;
const D_GF_MAP=`#include <map_fragment>
vec4 dM=texture2D(dMask,vec2(vDW.x,140.0-vDW.z)*(1.0/140.0));
vec3 dNs=texture2D(dNz,vDW.xz*.021).rgb;float dNh=texture2D(dNz,vDW.xz*.19+.37).b;
float dAO=dM.r;
#if D_KIND==3
diffuseColor.rgb*=mix(vec3(1.1,1.04,.78),vec3(.86,1.0,.92),dNs.r)*(.86+.24*dNs.g);
#else
diffuseColor.rgb*=(.8+.34*dNs.r)*(.92+.14*dNs.g)*(1.0-dM.b*D_OIL*(.6+.4*dNh));
#endif
#if D_KIND==9
diffuseColor.a*=mix(.45,1.0,smoothstep(.16,.5,dNh*.7+dNs.g*.5-.04));
#endif
#ifdef D_CURB
diffuseColor.rgb*=mix(.6,1.0,smoothstep(0.0,.15,vDW.y));
#endif
float dWt=clamp(dEnv.x*1.25,0.0,1.0);
float dPud=D_PUD*smoothstep(.0,.06,dM.g*1.15+dNs.g*.55+dNh*.22-1.32+dEnv.x*.62)*smoothstep(.15,.6,dEnv.x);
diffuseColor.rgb*=mix(1.0,D_WD,max(dWt,dPud*1.15));
`;
const D_GF_RGH=`#include <roughnessmap_fragment>
roughnessFactor*=(.86+.26*dNh)*(1.0-dM.b*D_OIL*.35);
roughnessFactor=mix(roughnessFactor,D_WR,dWt*.85);
roughnessFactor=mix(roughnessFactor,.02,dPud);
`;
const D_GF_NRM=`#include <normal_fragment_maps>
normal=normalize(mix(normal,geometryNormal,clamp(dPud*1.25+dWt*.3,0.0,1.0)));
`;
const D_GF_AO=`#include <aomap_fragment>
reflectedLight.indirectDiffuse*=(1.0-dAO*.85)*D_IBL;reflectedLight.indirectSpecular*=1.0-dAO*.75;reflectedLight.directDiffuse*=1.0-dAO*.35;
`;
function dGround(sh){Object.assign(sh.uniforms,{dMask:DU.dMask,dNz:DU.dNz,dEnv:DU.dEnv});
 sh.vertexShader=D_GV+sh.vertexShader.replace('#include <project_vertex>',D_GVP);
 sh.fragmentShader=D_GF_PARS+sh.fragmentShader.replace('#include <map_fragment>',D_GF_MAP).replace('#include <roughnessmap_fragment>',D_GF_RGH).replace('#include <normal_fragment_maps>',D_GF_NRM).replace('#include <aomap_fragment>',D_GF_AO);}
function dUseGround(m,kind,o){if(!m||m.userData.dG)return;m.userData.dG=1;m.defines=Object.assign(m.defines||{},{D_KIND:kind,D_PUD:(o.pud||0).toFixed(2),D_WD:(o.wd||.6).toFixed(2),D_WR:(o.wr||.3).toFixed(2),D_OIL:(o.oil||0).toFixed(2),D_IBL:(o.ibl||.72).toFixed(2)},o.curb?{D_CURB:1}:{});
 m.onBeforeCompile=dGround;m.customProgramCacheKey=()=>'d-ground';m.needsUpdate=true;}
dUseGround(M_ASPH,1,{pud:1,wd:.55,wr:.22,oil:1});dUseGround(M_PAV,2,{pud:.75,wd:.62,wr:.3,oil:.3});dUseGround(M_COB,2,{pud:.9,wd:.58,wr:.26,oil:.3});
dUseGround(M_TILE,2,{pud:.7,wd:.66,wr:.2,oil:.3});dUseGround(M_GRAV,4,{pud:.8,wd:.62,wr:.45,oil:0});dUseGround(M_CURB,2,{pud:0,wd:.62,wr:.3,oil:.2,curb:1});
dUseGround(M_GRASS,3,{pud:0,wd:.7,wr:.5,ibl:.8});dUseGround(M_COURT,2,{pud:.6,wd:.7,wr:.2,oil:0});
M_ASPH.normalScale.set(1.1,1.1);M_COB.normalScale.set(1.1,1.1);
// real paving reflects far less light than fresh paint: pull the bright stone albedos down a little
M_PAV.color.setScalar(.8);M_COB.color.setScalar(.86);M_TILE.color.setScalar(.88);M_CURB.color.setScalar(.84);M_GRAV.color.setScalar(.9);
// road paint: worn, slightly off-white, shares the wet response
{const seen=new Set();world.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;const m=o.material;if(seen.has(m))return;if(m===M_DASH||m===M_ZEBRA||m===M_BAY||(m.map&&(m.map.image===M_DASH.map.image))){seen.add(m);m.color.setRGB(.86,.85,.8);m.roughness=.6;dUseGround(m,9,{pud:.6,wd:.8,wr:.22,oil:.5,ibl:.8});}});}
/* ---------- D4. facades: weathering, base grime, wet darkening, glass that shows rooms behind it ---------- */
const D_FV='varying vec3 vDW;varying vec3 vDN;\n',D_FVP='#include <project_vertex>\nvDW=(modelMatrix*vec4(transformed,1.0)).xyz;vDN=normalize(mat3(modelMatrix)*objectNormal);';
const D_FF_PARS=`uniform sampler2D dNz;uniform vec4 dEnv;uniform vec3 dRoom;varying vec3 vDW;varying vec3 vDN;
`;
const D_FF=`float dBK=1.0;
{vec3 dN=normalize(vDN);float dWall=1.0-step(.5,abs(dN.y));vec3 dT=vec3(dN.z,0.0,-dN.x);
 vec2 dWp=vec2(dot(vDW,dT),vDW.y);
 float dNa=texture2D(dNz,dWp*vec2(.05,.07)+dN.xz*.31).r;float dSt=texture2D(dNz,dWp*vec2(.22,.022)+dN.xz*.17).b;
 float dGl0=1.0-smoothstep(.07,.16,texelRoughness.g);
 diffuseColor.rgb*=mix(1.0,(.87+.2*dNa)*(1.0-(1.0-dGl0)*clamp((dSt-.6)*.45,0.0,.09)),dWall);
 diffuseColor.rgb*=mix(1.0,mix(.6,1.0,smoothstep(.12,1.3,vDW.y)),dWall);
 diffuseColor.rgb*=1.0-.2*dEnv.x;roughnessFactor*=1.0-.4*dEnv.x;
 float dEl=dWall*step(3.7,vDW.y)*max(step(.75,vUv.y),step(.5,vUv.y)*step(vUv.x,.5));
 float dG=dGl0*dEl;
 if(dG>.002){
  vec2 dc=fract(vUv*4.0);vec3 dV=normalize(vDW-cameraPosition);
  vec3 r=vec3(dot(dV,dT),dV.y,max(-dot(dV,dN),.02));r.x=abs(r.x)<1e-4?1e-4:r.x;r.y=abs(r.y)<1e-4?1e-4:r.y;
  vec3 RS=vec3(3.0,3.2,3.4);vec3 p=vec3(dc*RS.xy,0.0);
  vec3 tt=(step(0.0,r)*RS-p)/r;float t=min(min(tt.x,tt.y),tt.z);vec3 h=p+r*t;vec3 hn=h/RS;
  float rn=fract(vBWin*17.13),rn2=fract(vBWin*5.71),rn3=fract(vBWin*3.93);
  vec3 wc=mix(vec3(.82,.76,.66),vec3(.66,.72,.66),step(.55,rn));wc=mix(wc,vec3(.78,.66,.58),step(.82,rn));
  vec3 col;float dCl=0.0;
  if(t==tt.y){if(r.y<0.0)col=mix(vec3(.36,.24,.15),vec3(.5,.36,.24),step(.5,fract(h.x*2.6+step(.5,fract(h.z*.8))*.5)))*(.8+.4*rn2);else{col=vec3(.7,.69,.66);dCl=1.0-smoothstep(.05,.26,length(hn.xz-vec2(.5,.45)));}}
  else if(t==tt.x)col=wc*.66;
  else{col=wc;float fu=step(hn.y,.3)*step(.18+rn3*.2,hn.x)*step(hn.x,.62+rn3*.2);col=mix(col,mix(vec3(.32,.22,.16),vec3(.25,.3,.38),step(.5,rn2)),fu);
   float pic=step(.45,hn.y)*step(hn.y,.68)*step(.36,hn.x)*step(hn.x,.6)*step(.4,rn3);col=mix(col,vec3(.3,.38,.42)*(.7+.6*rn),pic);}
  float lit=step(.4,fract(vBWin*7.31+.13));
  vec3 lc=mix(vec3(1.0,.6,.28),vec3(1.0,.84,.55),fract(vBWin*13.7));lc=mix(lc,vec3(.55,.75,1.0),step(.88,fract(vBWin*3.3)));
  float wx=(dc.x-.3047)/.3906;float cur=step(.75,vUv.y)*step(rn2,.6)*(1.0-step(.2,wx)*step(wx,.8));
  float bl=(1.0-step(.75,vUv.y))*step(rn3,.55)*step(1.0-(.25+.5*rn),dc.y)*(.75+.25*step(.5,fract(dc.y*36.0)));
  vec3 fab=mix(vec3(.86,.8,.68),mix(vec3(.62,.25,.22),vec3(.35,.5,.42),step(.5,rn)),step(.6,rn3));
  float dep=hn.z*(1.0-cur)*(1.0-bl);
  col=mix(col,fab,cur*.9);col=mix(col,vec3(.8,.8,.78),bl);
  vec3 dI=col*dRoom.x*(1.15-.75*dep)+col*lit*dRoom.y*lc*(1.25-.5*dep)+lit*dRoom.y*lc*dCl*2.5*(1.0-cur);
  totalEmissiveRadiance+=dG*dI;
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.06,dG);
  roughnessFactor=mix(roughnessFactor,.02+.1*rn2*rn2,dG);
  dBK=1.0-dEl;}}
#include <emissivemap_fragment>`;
{const fB=facade.onBeforeCompile;facade.onBeforeCompile=(sh,r)=>{if(fB)fB(sh,r);Object.assign(sh.uniforms,{dNz:DU.dNz,dEnv:DU.dEnv,dRoom:DU.dRoom});
 sh.vertexShader=D_FV+sh.vertexShader.replace('#include <project_vertex>',D_FVP);
 let f=sh.fragmentShader;if(!f.includes('varying float vBWin'))f='varying float vBWin;\n'+f;
 f=f.replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=.84;').replace('#include <emissivemap_fragment>',D_FF).replace('(1.0-sh)*lit*wc*','(1.0-sh)*lit*wc*dBK*');
 sh.fragmentShader=D_FF_PARS+f;};
 facade.customProgramCacheKey=()=>'d-facade';facade.envMapIntensity=1.0;facade.needsUpdate=true;}
// other building parts (trim, parapets, roofs) get a touch of weathering via the same noise
/* ---------- D5. litter materials ---------- */
// flat sprites: crumple / fold / vein relief and per-sprite gloss (foil wrappers shine, paper stays matte)
{const N=512,C=N/4,src=mk(N,N,g=>g.drawImage(litterAtlas.image,0,0,N,N)).getContext('2d').getImageData(0,0,N,N).data;
 const K=[ // folds, fold strength, luminance relief, rough, metal
  [9,1,.25,.92,0],[5,.6,.15,.9,0],[4,.4,.2,.85,0],[18,1.3,.15,.45,.3],[14,1.1,.15,.5,.25],[2,.3,.9,.75,0],[2,.3,.9,.75,0],[3,.4,.8,.85,0],
  [7,.8,.15,.95,0],[6,.7,.2,.55,0],[3,.35,.5,.95,0],[12,.7,.1,.4,0],[0,0,.6,.8,0],[0,0,.9,.35,.75],[5,.5,.2,.6,0],[0,0,.7,.4,0]];
 const H=mk(N,N),RM=mk(N,N),hg=H.getContext('2d'),rg=RM.getContext('2d'),hi=hg.createImageData(N,N),ri=rg.createImageData(N,N);const R=mulberry(91);
 for(let k=0;k<16;k++){const[nf,fs,ls,ro,me]=K[k],ox=(k%4)*C,oy=Math.floor(k/4)*C;const F=[];for(let i=0;i<nf;i++){const a=R()*TAU;F.push([Math.cos(a),Math.sin(a),(R()-.5)*.9,(R()<.5?-1:1)*(.5+R())*fs]);}
  for(let y=0;y<C;y++)for(let x=0;x<C;x++){const u=x/C-.5,v=y/C-.5,i=((oy+y)*N+ox+x)*4;let h=0;for(const f of F)h+=Math.abs(u*f[0]+v*f[1]-f[2]*.5)*f[3];
   const l=(src[i]*.3+src[i+1]*.59+src[i+2]*.11)/255;h=.5+h*.35+(l-.5)*ls*.5;if(k===10)h+=Math.sin((u*.8+v)*90)*.04;
   const hv=Math.max(0,Math.min(255,h*255));hi.data[i]=hi.data[i+1]=hi.data[i+2]=hv;hi.data[i+3]=255;
   const n=hash2(ox+x,oy+y,7)*.12-.06;ri.data[i]=255;ri.data[i+1]=Math.max(10,Math.min(255,(ro+n)*255));ri.data[i+2]=me*255*(k===3||k===4?(.4+.6*l):1);ri.data[i+3]=255;}}
 hg.putImageData(hi,0,0);rg.putImageData(ri,0,0);
 const nm=new THREE.CanvasTexture(toNormal(H,2.2,N)),rm=new THREE.CanvasTexture(RM);for(const t of[nm,rm]){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=Math.min(4,maxAniso);}
 const fb=flatMat.onBeforeCompile;flatMat.onBeforeCompile=(sh,r)=>{fb(sh,r);sh.uniforms.dEnv=DU.dEnv;sh.fragmentShader='uniform vec4 dEnv;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\ndiffuseColor.rgb*=1.0-.2*dEnv.x;roughnessFactor*=1.0-.45*dEnv.x;');};flatMat.customProgramCacheKey=()=>'flat-litter-bwind-d';
 flatMat.normalMap=nm;flatMat.normalScale.set(1.1,1.1);flatMat.roughnessMap=rm;flatMat.metalnessMap=rm;flatMat.roughness=1;flatMat.metalness=1;flatMat.needsUpdate=true;}
// 3D litter: real metal cans, glossy tinted glass, paper and card stay matte; all darken where they touch the ground
{const P=T3M;P[0].metalness=.9;P[0].roughness=.26;P[0].envMapIntensity=1.25;
 P[1].metalness=0;P[1].roughness=.03;P[1].envMapIntensity=2.3;P[1].color.setRGB(.62,.66,.64);
 P[4].roughness=.36;P[4].envMapIntensity=1.1;P[2].roughness=.78;P[3].roughness=.9;P[6].roughness=.6;P[7].roughness=.93;
 const pb=sh=>{sh.vertexShader='varying float vDY;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDY=transformed.y;');
  sh.fragmentShader='varying float vDY;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.42,1.0,smoothstep(0.0,.075,vDY));');};
 P.forEach((m,i)=>{m.onBeforeCompile=pb;m.customProgramCacheKey=()=>'d-t3';m.needsUpdate=true;});}
/* ---------- D6. sky, clouds, fog, grade and light balance (works with Module B's day/night keyframes) ---------- */
// natural daylight: deeper blue sky, a little less flat ambient, softer moonlit night
if(dDK){dDK.tur[0]=2.6;dDK.tur[1]=3.4;dDK.ray[0]=1.55;dDK.ray[1]=1.7;dDK.mie[0]=.0035;
dDK.lI[0]=3.0;dDK.lI[1]=2.75;dDK.hI[0]=.22;dDK.hI[1]=.24;
dDK.hS[0]=lin('#bcd6f2');dDK.hG[0]=lin('#7d6e58');
dDK.lI[5]=.42;dDK.lI[6]=.62;dDK.hI[4]=.42;dDK.hI[5]=.5;dDK.hI[6]=.56;dDK.ex[5]=.82;dDK.ex[6]=.86;
dDK.hS[5]=lin('#6f84bf');dDK.hS[6]=lin('#6a80bd');dDK.lC[5]=lin('#a9bde8');dDK.lC[6]=lin('#a9bde8');
dDK.fog[0]=lin('#c9d9e6');dDK.ex[0]=.53;dDK.ex[1]=.55;}
FinalShader.uniforms.sat.value=1.02;
const DSKY={dOv:{value:0},dSkS:{value:1.25}};
function dPatchSky(m){if(!m||!m.fragmentShader||!m.fragmentShader.includes('gl_FragColor = vec4( retColor, 1.0 );'))return;m.uniforms.dOv=DSKY.dOv;m.uniforms.dSkS=DSKY.dSkS;
 m.fragmentShader='uniform float dOv,dSkS;\n'+m.fragmentShader.replace('gl_FragColor = vec4( retColor, 1.0 );','{float dL=dot(retColor,vec3(.3,.59,.11));retColor=max(mix(vec3(dL),retColor,dSkS),0.0);vec3 dOc=mix(vec3(.93,.96,1.0),vec3(.78,.83,.9),clamp(direction.y*1.6,0.0,1.0))*min(dL,.95)*.92;retColor=mix(retColor,dOc,dOv);}\ngl_FragColor = vec4( retColor, 1.0 );');m.needsUpdate=true;}
if(sky)dPatchSky(sky.material);if(gB.envSky)dPatchSky(gB.envSky.material);
const DCLD={dCov:{value:0}};
if(cloudMat){cloudMat.uniforms.dCov=DCLD.dCov;cloudMat.fragmentShader='uniform float dCov;\n'+cloudMat.fragmentShader.replace('float m=smoothstep(0.18,0.72,a*0.8+b*0.5-0.05);','float m=smoothstep(0.18-dCov*.12,0.72-dCov*.3,a*0.8+b*0.5-0.05+dCov*.55);').replace('gl_FragColor=vec4(col*(0.78+0.22*(1.0-b)),m*0.92);','gl_FragColor=vec4(col*(0.78+0.22*(1.0-b))*(1.0-dCov*.35*b),m*mix(0.92,0.99,dCov));');cloudMat.needsUpdate=true;}
// colour grade folded into FinalShader: white balance, cool shadows / warm highlights, gentle contrast
{const fs=FinalShader.fragmentShader,a1='c=mix(vec3(l),c,sat);c=toSRGB(c);c=mix(c,c*c*(3.0-2.0*c),0.2);';
 if(fs.includes(a1)&&fs.includes('void main(){')){Object.assign(FinalShader.uniforms,{dWB:{value:new THREE.Vector3(1,1,1)},dSh:{value:new THREE.Vector3(.97,1.0,1.04)},dHi:{value:new THREE.Vector3(1.03,1.0,.95)},dCon:{value:.16}});
  FinalShader.fragmentShader=fs.replace('void main(){','uniform vec3 dWB,dSh,dHi;uniform float dCon;\nvec3 dGrade(vec3 c,float l){c*=dWB;float s=smoothstep(.02,.45,l),h=smoothstep(.35,.95,l);c*=mix(dSh,vec3(1.0),s);c*=mix(vec3(1.0),dHi,h);return c;}\nvoid main(){')
   .replace(a1,'c=mix(vec3(l),c,sat);c=dGrade(c,l);c=toSRGB(c);c=mix(c,c*c*(3.0-2.0*c),dCon);');D.grade=true;}}
// overcast days light the city from a grey sky: Module B re-renders its environment light when the cover changes (see B.envOv)
const D_FOG0={n:scene.fog.near,f:scene.fog.far};
const D_POOL=new THREE.Color(.95,.62,.3);
HOOK.visuals.push(dt=>{
 const wet=clamp(+ENV.wet||0,0,1),dark=clamp(+ENV.dark||0,0,1),fg=Math.max(1,+ENV.fog||1);
 D.wet=wet;D.dark=dark;D.fog=fg;
 const e=dDN.e,day=clamp((e+3)/12,0,1);
 DU.dEnv.value.set(wet,0,dark,time%1000);
 // overcast: dimmer, softer sun, brighter flatter sky light, greyer fog and clouds
 if(dark>0){sun.intensity*=1-.78*dark;hemi.intensity*=1+.9*dark*day;hemi.color.lerp(D.tmp.setRGB(.7,.74,.8),dark*.7);hemi.groundColor.lerp(D.tmp.setRGB(.33,.32,.3),dark*.5);
  const fc=scene.fog.color,l=fc.r*.3+fc.g*.59+fc.b*.11;fc.lerp(D.tmp.setRGB(l*.95,l,l*1.06),dark*.75);if(scene.background&&scene.background.isColor)scene.background.copy(fc);
  if(cloudMat)cloudMat.uniforms.col.value.multiplyScalar(1-.42*dark);}
 DSKY.dOv.value=dark*.88;DSKY.dSkS.value=1.0+.42*day*(1-dark);DCLD.dCov.value=dark;
 scene.fog.near=D_FOG0.n/(fg*(1+.35*dark));scene.fog.far=D_FOG0.f/(fg*(1+.6*dark));
 // rebuild the overcast environment light in a few steps (Module B renders it, rate-limited)
 const dq=Math.round(dark*4);if(dq!==D.dq&&gB.B&&gB.DN){D.dq=dq;gB.B.envOv=dq;gB.DN.key='~';}
 // rooms behind windows: daylight level and lamp-lit evenings
 DU.dRoom.value.set((hemi.intensity*.75+sun.intensity*.085)*(e>-3?1:.35)*(1-.3*dark),(gB.WINU?gB.WINU.value:0)*1.1,0);
 // grade: neutral-warm by day, cooler and flatter when overcast
 if(finalPass&&finalPass.uniforms.dWB){const U=finalPass.uniforms;const nt=clamp((-e-2)/8,0,1);U.sat.value=1.02-.16*dark-.22*nt;U.dWB.value.set(1.0-.03*dark,1.0,1.0+.05*dark);U.dCon.value=.16-.06*dark;
  if(U.exposure)U.exposure.value*=1+.22*dark;}
 else if(!usePost)renderer.toneMappingExposure*=1+.22*dark;
 const bp=gB.bPools;if(bp)bp.material.uniforms.bCol.value.copy(D_POOL).multiplyScalar(1+.9*wet);});
window.__gD={D,DU,ENV,dMask,dNz,repaintMask:dPaintMask,addAO:(list)=>{for(const r of list)D_AO_EXTRA.push(r);dPaintMask();},
 set:(o)=>{Object.assign(ENV,o);}};
})();

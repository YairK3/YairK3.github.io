/* ===================== trash ===================== */
const T3=['can','bottle','cup','pizza','bag','ball','banana','box','takeout'];
const T3V=[3,4,3,5,8,2,3,6,4];
const T3W_URB=[3,2,3,1,1,3,1.2,.8,1.5],T3W_MKT=[1.5,1,2,1.5,1,1.5,3,2,3],T3W_PARK=[2,2,2,.5,.8,2,1.5,.4,1];
function displace(g,amt,seed){const p=g.attributes.position;for(let i=0;i<p.count;i++){_v.fromBufferAttribute(p,i);const n=1+(hash2(Math.round(_v.x*400),Math.round(_v.y*400),Math.round(_v.z*400)+seed)-.5)*amt;p.setXYZ(i,_v.x*n,_v.y*n,_v.z*n);}g.computeVertexNormals();return g;}
const lathe=(pts,seg)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
const T3G=[
 (()=>{const g=lathe([[0,0],[.03,0],[.046,.008],[.046,.16],[.038,.17],[.035,.172],[0,.172]],14);g.rotateX(PI/2);g.translate(0,.046,-.086);return g;})(),
 (()=>{const g=lathe([[0,0],[.04,0],[.043,.012],[.043,.17],[.036,.21],[.016,.245],[.016,.29],[.019,.295],[.017,.31],[0,.31]],12);g.rotateX(PI/2);g.translate(0,.043,-.155);return g;})(),
 (()=>{const g=lathe([[0,0],[.033,0],[.035,.004],[.047,.13],[.051,.134],[.049,.14],[0,.14]],14);g.rotateX(PI/2);g.translate(0,.045,-.07);return g;})(),
 (()=>{const g=new THREE.BoxGeometry(.42,.05,.42);g.translate(0,.025,0);return g;})(),
 (()=>{const g=displace(new THREE.IcosahedronGeometry(.25,2),.35,3);g.scale(1,.78,1);g.translate(0,.19,0);const k=new THREE.ConeGeometry(.05,.12,8);k.translate(0,.43,0);const A={p:[],n:[],c:[]};addGeo(A,g,new THREE.Matrix4(),'#ffffff');addGeo(A,ni(k),new THREE.Matrix4(),'#f4d35e');return toGeo(A);})(),
 (()=>{const g=displace(new THREE.IcosahedronGeometry(.075,1),.5,7);g.translate(0,.065,0);return g;})(),
 (()=>{const g=new THREE.TorusGeometry(.085,.028,6,14,PI*.95);g.rotateX(-PI/2);g.translate(0,.028,0);return g;})(),
 (()=>{const g=new THREE.BoxGeometry(.34,.26,.3);g.translate(0,.13,0);return g;})(),
 (()=>{const g=new THREE.CylinderGeometry(.1,.075,.1,4,1);g.rotateY(PI/4);g.translate(0,.05,0);return g;})()];
const T3M=[
 new THREE.MeshStandardMaterial({map:canTex,metalness:.6,roughness:.32}),
 new THREE.MeshStandardMaterial({roughness:.06,metalness:.15,envMapIntensity:1.7}),
 new THREE.MeshStandardMaterial({map:cupTex,roughness:.7}),
 new THREE.MeshStandardMaterial({map:pizzaTex,roughness:.85}),
 new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.05,envMapIntensity:1.3}),
 new THREE.MeshStandardMaterial({roughness:.95}),
 new THREE.MeshStandardMaterial({roughness:.55}),
 new THREE.MeshStandardMaterial({map:boardTex,roughness:.9}),
 new THREE.MeshStandardMaterial({roughness:.7})];
const T3C=[['#d62828','#1d6fb8','#2a9d8f','#e9c46a','#c0c4ca','#ff7b00','#6a4c93'],['#3caa5f','#8a5a2b','#a8d0e6','#2d6a4f'],['#ffffff','#e9d8a6'],['#ffffff'],['#2b2d42','#1b1f24','#2d4a35','#f1f1f1'],['#f8f9fa','#efe9da'],['#f4c430','#d9a521'],['#ffffff'],['#ffffff','#e63946']];
const flatMat=new THREE.MeshStandardMaterial({map:litterAtlas,alphaTest:.45,side:THREE.DoubleSide,roughness:.85});
const A2CU={value:0},GL=renderer.getContext();
function a2cOn(){if(A2CU.value)GL.enable(GL.SAMPLE_ALPHA_TO_COVERAGE);}function a2cOff(){if(A2CU.value)GL.disable(GL.SAMPLE_ALPHA_TO_COVERAGE);}
flatMat.onBeforeCompile=sh=>{sh.uniforms.a2c=A2CU;sh.vertexShader='attribute vec2 uvOff;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvUv=vUv*0.25+uvOff;');
 sh.fragmentShader='uniform float a2c;\n'+sh.fragmentShader.replace('#include <alphatest_fragment>','#if __VERSION__ >= 300\nif(a2c>0.5){float aw=max(fwidth(diffuseColor.a),1e-4);diffuseColor.a=clamp((diffuseColor.a-0.45)/aw+0.5,0.0,1.0);if(diffuseColor.a<0.01)discard;}else if(diffuseColor.a<0.45)discard;\n#else\nif(diffuseColor.a<0.45)discard;\n#endif');};flatMat.customProgramCacheKey=()=>'flat-litter';
// generate slots
const MAXS=240000;
let sx=new Float32Array(MAXS),sz=new Float32Array(MAXS),sy=new Float32Array(MAXS),syaw=new Float32Array(MAXS),stilt=new Float32Array(MAXS),ssc=new Float32Array(MAXS),sty=new Uint8Array(MAXS),sspr=new Uint8Array(MAXS);
let NS=0;
{const R=mulberry(4242);const DENS=[7.5,12,12,8,8,19,10,12];const pick=(w)=>{let t=0;for(const v of w)t+=v;let k=R()*t;for(let i=0;i<w.length;i++){k-=w[i];if(k<=0)return i;}return w.length-1;};
 for(let r=0;r<GH;r++)for(let c=0;c<GW;c++){const i=r*GW+c;if(grid[i])continue;const x=(c+.5)*CS,z=(r+.5)*CS;if(Math.hypot(x-ST.x,z-ST.z)<7.2)continue;if(fountainB&&Math.hypot(x-fountainB.fountain.x,z-fountainB.fountain.z)<3.3)continue;
  const su=surf[i],h=hgt[i];let edge=0;for(const[dc,dr] of[[1,0],[-1,0],[0,1],[0,-1]]){const cc=c+dc,rr=r+dr;if(cc<0||rr<0||cc>=GW||rr>=GH)continue;if(hgt[rr*GW+cc]!==h||grid[rr*GW+cc])edge=1;}
  const e=DENS[su]*CS*CS*(.55+.9*vnoise(x/9,z/9,3))*(edge?1.6:1);let n=Math.floor(e+R());
  while(n-->0&&NS<MAXS){const px=x+(R()-.5)*CS,pz=z+(R()-.5)*CS;const park=su===SU.grass||su===SU.path,mkt=su===SU.market;const p3=mkt?.13:park?.05:.09;
   if(R()<p3){const t=pick(mkt?T3W_MKT:park?T3W_PARK:T3W_URB);sty[NS]=t+1;ssc[NS]=.9+R()*.25;stilt[NS]=(t===4||t===5||t===7)?(R()-.5)*.3:(R()-.5)*.08;sy[NS]=h+.002;}
   else{const sp=pick(mkt?SPR_MKT:park?SPR_PARK:SPR_URB);sty[NS]=0;sspr[NS]=sp;ssc[NS]=SPR_SIZE[sp]*(.8+R()*.45);stilt[NS]=(R()-.5)*.12;sy[NS]=h+.003+R()*.03;}
   sx[NS]=px;sz[NS]=pz;syaw[NS]=R()*TAU;NS++;}}}
sx=sx.slice(0,NS);sz=sz.slice(0,NS);sy=sy.slice(0,NS);syaw=syaw.slice(0,NS);stilt=stilt.slice(0,NS);ssc=ssc.slice(0,NS);sty=sty.slice(0,NS);sspr=sspr.slice(0,NS);
const sox=new Float32Array(NS),soz=new Float32Array(NS),salive=new Uint8Array(NS).fill(1),sgold=new Uint8Array(NS),smi=new Int32Array(NS),sch=new Uint8Array(NS),sclaim=new Int16Array(NS),deadPos=new Int32Array(NS).fill(-1);
const NCH=5,CHS=MW/NCH;
for(let i=0;i<NS;i++)sch[i]=Math.min(NCH-1,Math.floor(sx[i]/CHS))+Math.min(NCH-1,Math.floor(sz[i]/CHS))*NCH;
const MESH=new Array(NCH*NCH*10).fill(null),MLIST=[];
const flatHi=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5,0,.042,0],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,1,0,0,0,.5,.5],2));g.setIndex([4,1,0,4,2,1,4,3,2,4,0,3]);g.computeVertexNormals();return g;})();
const flatLo=(()=>{const g=new THREE.PlaneGeometry(1,1);g.rotateX(-PI/2);g.translate(0,.012,0);return g;})();
const T3L=[
 (()=>{const g=lathe([[0,0],[.046,0],[.046,.172],[0,.172]],7);g.rotateX(PI/2);g.translate(0,.046,-.086);return g;})(),
 (()=>{const g=lathe([[0,0],[.043,0],[.043,.17],[.016,.245],[.016,.31],[0,.31]],6);g.rotateX(PI/2);g.translate(0,.043,-.155);return g;})(),
 (()=>{const g=lathe([[0,0],[.034,0],[.05,.14],[0,.14]],7);g.rotateX(PI/2);g.translate(0,.045,-.07);return g;})(),
 T3G[3],
 (()=>{const g=displace(new THREE.IcosahedronGeometry(.25,0),.3,3);g.scale(1,.78,1);g.translate(0,.19,0);const A={p:[],n:[],c:[]};addGeo(A,g,new THREE.Matrix4(),'#ffffff');return toGeo(A);})(),
 (()=>{const g=displace(new THREE.IcosahedronGeometry(.075,0),.4,7);g.translate(0,.065,0);return g;})(),
 (()=>{const g=new THREE.TorusGeometry(.085,.028,3,6,PI*.95);g.rotateX(-PI/2);g.translate(0,.028,0);return g;})(),
 T3G[7],T3G[8]];
{const cnt=new Int32Array(NCH*NCH*10);for(let i=0;i<NS;i++)cnt[sch[i]*10+sty[i]]++;const fill=new Int32Array(NCH*NCH*10);
 for(let k=0;k<cnt.length;k++){if(!cnt[k])continue;const ch=Math.floor(k/10),ty=k%10;const geo=(ty===0?flatHi:T3G[ty-1]).clone(),geoL=(ty===0?flatLo:T3L[ty-1]).clone();const cx=(ch%NCH+.5)*CHS,cz=(Math.floor(ch/NCH)+.5)*CHS;
  const bs=new THREE.Sphere(new THREE.Vector3(cx,.5,cz),CHS*.7072+3.2);geo.boundingSphere=bs;geoL.boundingSphere=bs;
  let uv=null;if(ty===0){uv=new THREE.InstancedBufferAttribute(new Float32Array(cnt[k]*2),2);geo.setAttribute('uvOff',uv);geoL.setAttribute('uvOff',uv);}
  const mat=ty===0?flatMat:T3M[ty-1];const im=new THREE.InstancedMesh(geo,mat,cnt[k]),imL=new THREE.InstancedMesh(geoL,mat,cnt[k]);
  imL.instanceMatrix=im.instanceMatrix;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for(const m of[im,imL]){m.receiveShadow=true;m.castShadow=false;m.matrixAutoUpdate=false;if(ty===0){m.onBeforeRender=a2cOn;m.onAfterRender=a2cOff;}world.add(m);}imL.visible=false;
  const e={im,imL,lo:1e9,hi:-1,clo:1e9,chi:-1,dirty:false,cdirty:false,uv,live:cnt[k],slot:new Int32Array(cnt[k]),x0:cx-CHS/2,x1:cx+CHS/2,z0:cz-CHS/2,z1:cz+CHS/2,bs,near:true};MESH[k]=e;MLIST.push(e);}
 for(let i=0;i<NS;i++){const k=sch[i]*10+sty[i];smi[i]=fill[k]++;MESH[k].slot[smi[i]]=i;}}
function wm(i,x,y,z,yaw,tilt,s){const m=MESH[sch[i]*10+sty[i]],a=m.im.instanceMatrix.array,o=smi[i]*16;const cy=Math.cos(yaw),sn=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
 a[o]=cy*s;a[o+1]=0;a[o+2]=-sn*s;a[o+3]=0;a[o+4]=sn*st*s;a[o+5]=ct*s;a[o+6]=cy*st*s;a[o+7]=0;a[o+8]=sn*ct*s;a[o+9]=-st*s;a[o+10]=cy*ct*s;a[o+11]=0;a[o+12]=x;a[o+13]=y;a[o+14]=z;a[o+15]=1;
 markM(m,smi[i]);}
function restSlot(i){wm(i,sx[i]+sox[i],sy[i],sz[i]+soz[i],syaw[i],stilt[i],ssc[i]);}
function markM(m,k){if(k<m.lo)m.lo=k;if(k>m.hi)m.hi=k;m.dirty=true;}
function markC(m,k){if(k<m.clo)m.clo=k;if(k>m.chi)m.chi=k;m.cdirty=true;}
function hideSlot(i){const m=MESH[sch[i]*10+sty[i]],k=smi[i],last=m.live-1;if(k>last)return;
 if(k!==last){const j=m.slot[last];m.im.instanceMatrix.array.copyWithin(k*16,last*16,last*16+16);const c=m.im.instanceColor;if(c)c.array.copyWithin(k*3,last*3,last*3+3);if(m.uv)m.uv.array.copyWithin(k*2,last*2,last*2+2);m.slot[k]=j;smi[j]=k;m.slot[last]=i;smi[i]=last;markM(m,k);markC(m,k);}
 m.live=last;m.im.count=m.imL.count=last;}
function colorSlot(i){const t=sty[i],m=MESH[sch[i]*10+t];if(t===0){const v=.62+hash2(i,7,1)*.33;tmpC2.setRGB(v,v*.98,v*.94);}else{const cs=T3C[t-1];tmpC2.set(sgold[i]?'#ffc933':cs[Math.floor(hash2(i,3,9)*cs.length)]).convertSRGBToLinear();}m.im.setColorAt(smi[i],tmpC2);markC(m,smi[i]);}
const deadList=[];
function pushDead(i){deadPos[i]=deadList.length;deadList.push(i);}
function removeDead(i){const p=deadPos[i];if(p<0)return;const last=deadList.pop();if(last!==i){deadList[p]=last;deadPos[last]=p;}deadPos[i]=-1;}
// macro cells (4m) for minimap + robot search
const MC=4,MCW=Math.ceil(MW/MC),MCH=Math.ceil(MD/MC);const mcAlive=new Int32Array(MCW*MCH),mcTotal=new Int32Array(MCW*MCH);
const mcOf=i=>Math.min(MCH-1,Math.floor(sz[i]/MC))*MCW+Math.min(MCW-1,Math.floor(sx[i]/MC));
for(let i=0;i<NS;i++){mcTotal[mcOf(i)]++;mcAlive[mcOf(i)]++;}
let aliveN=NS;
// world signature: saved trash bits are only applied to the world they were saved from
const WSIG=(()=>{let h=NS|0;for(let i=0;i<NS;i+=97)h=(Math.imul(h,31)+Math.round(sx[i]*64)+Math.round(sz[i]*64))|0;return h;})();
if(savedBits&&S.wsig&&S.wsig!==WSIG)savedBits=null;S.wsig=WSIG;
if(savedBits){try{const s=atob(savedBits);if(s.length===Math.ceil(NS/8)){for(let i=0;i<NS;i++)if(!((s.charCodeAt(i>>3)>>(i&7))&1)){salive[i]=0;aliveN--;mcAlive[mcOf(i)]--;pushDead(i);}}}catch(e){}}
const goldSet=new Set();
for(let i=0;i<NS;i++){if(sty[i]&&salive[i]&&Math.random()<goldChance()){sgold[i]=1;goldSet.add(i);}if(sty[i]===0){const m=MESH[sch[i]*10],sp=sspr[i];m.uv.setXY(smi[i],(sp%4)*.25,(3-Math.floor(sp/4))*.25);}colorSlot(i);restSlot(i);}
for(let i=0;i<NS;i++)if(!salive[i])hideSlot(i);
for(const m of MLIST){m.imL.instanceColor=m.im.instanceColor;m.im.instanceMatrix.needsUpdate=true;if(m.im.instanceColor)m.im.instanceColor.needsUpdate=true;if(m.uv)m.uv.needsUpdate=true;m.dirty=m.cdirty=false;m.lo=m.clo=1e9;m.hi=m.chi=-1;}
// spatial grid (2m)
const TC=2,TCW=Math.ceil(MW/TC),TCH=Math.ceil(MD/TC);const cStart=new Int32Array(TCW*TCH+1),cItems=new Int32Array(NS);
{const cnt=new Int32Array(TCW*TCH),ci=new Int32Array(NS);for(let i=0;i<NS;i++){const c=Math.min(TCH-1,Math.floor(sz[i]/TC))*TCW+Math.min(TCW-1,Math.floor(sx[i]/TC));ci[i]=c;cnt[c]++;}let acc=0;for(let c=0;c<TCW*TCH;c++){cStart[c]=acc;acc+=cnt[c];}cStart[TCW*TCH]=acc;const f=cStart.slice(0,TCW*TCH);for(let i=0;i<NS;i++)cItems[f[ci[i]]++]=i;}
const MAXD=2.4;
function query(x,z,r,cb){const rr=r+MAXD,c0=Math.max(0,Math.floor((x-rr)/TC)),c1=Math.min(TCW-1,Math.floor((x+rr)/TC)),r0=Math.max(0,Math.floor((z-rr)/TC)),r1=Math.min(TCH-1,Math.floor((z+rr)/TC));for(let a=r0;a<=r1;a++)for(let b=c0;b<=c1;b++){const ci=a*TCW+b;for(let k=cStart[ci],e=cStart[ci+1];k<e;k++)cb(cItems[k]);}}
const VIS=[];for(let t=0;t<10;t++){const n=40,geo=(t===0?flatHi:T3G[t-1]).clone();if(t===0){const ua=new Float32Array(n*2);for(let k=0;k<n;k++){const sp=k%16;ua[k*2]=(sp%4)*.25;ua[k*2+1]=(3-Math.floor(sp/4))*.25;}geo.setAttribute('uvOff',new THREE.InstancedBufferAttribute(ua,2));}const im=new THREE.InstancedMesh(geo,t===0?flatMat:T3M[t-1],n);for(let k=0;k<n;k++){im.setMatrixAt(k,new THREE.Matrix4().makeScale(0,0,0));im.setColorAt(k,t===0?tmpC2.setRGB(1,1,1):tmpC2.set(T3C[t-1][k%T3C[t-1].length]).convertSRGBToLinear());}im.frustumCulled=false;if(t===0){im.onBeforeRender=a2cOn;im.onAfterRender=a2cOff;}world.add(im);VIS.push({im,next:0,n,dirty:false});}

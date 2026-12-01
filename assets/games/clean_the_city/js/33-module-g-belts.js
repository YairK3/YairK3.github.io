/* ===================== MODULE G: conveyor belts ===================== */
/* Module G: conveyor belts. Bought in the shop (Robots tab); press B for build mode.
   Belts sit on a 2 m tile grid and each piece points one of four ways. Standing next to a belt empties
   the player's bag onto it as bundles; bundles ride from piece to piece and are sold when they leave a
   belt inside the drop-off zone. Belts are walk-through: they never write to grid or the flow field.
   Placing a piece moves alive trash out of its footprint (within MAXD of home, same ground height);
   trash that cannot move stays where it is and can still be picked up.
   Save key: S.g ({b:[[tile,dir]], p:[[tile,t,inDir,val,n,type,box]]}). Debug: window.__gG */
(()=>{'use strict';
HOOK.mini=HOOK.mini||[];
const TL=2,TW=Math.floor(MW/TL),TH=Math.floor(MD/TL),SEG=Math.round(TL/CS),MAXB=200,MAXP=1500,GAP=.32,BUILD_R=14;
const DIRS=[[0,1],[1,0],[0,-1],[-1,0]];
const beltCap=l=>Math.min(MAXB,l*15);
const beltSpd=()=>2.2*(1+.2*lv('bspd'));
const SG=S.g=Object.assign({v:1,b:[],p:[],tip:0},(S.g&&typeof S.g==='object')?S.g:{});
if(!Array.isArray(SG.b))SG.b=[];if(!Array.isArray(SG.p))SG.p=[];
const tiles=new Map(),list=[];
const st={rot:0,lmb:false,rmb:false,last:-1,stroke:new Set(),aim:-1,dumpT:0,warnT:0,frame:0,dirty:true,panel:'',delivered:0};

/* ---------- shop ---------- */
const GUPG=[
 {id:'belts',name:'Conveyor Belts',base:2500,gr:1.6,max:12,ic:'belt',eff:l=>`Build ${beltCap(l)} → ${beltCap(l+1)} belt pieces (press B). They carry your trash to the Recycling Center`},
 {id:'bspd',name:'Belt Motors',base:4000,gr:2.05,max:10,ic:'beltspd',need:()=>lv('belts')?null:'Needs Conveyor Belts',eff:l=>`Belt speed +${l*20}% → +${(l+1)*20}%`}];
SPECS.auto.push({h:'Conveyor belts'},...GUPG.map(upgSpec));
function drawBelt(g,fast){g.save();g.rotate(-.35);g.fillStyle='#2b2d42';rrect(g,-15,-5,30,10,4);g.fill();g.fillStyle='#4a4e69';rrect(g,-14,-3.5,28,7,3);g.fill();
 g.strokeStyle='#ffb703';g.lineWidth=1.6;for(let k=-2;k<=2;k++){const x=k*5.5;g.beginPath();g.moveTo(x-1.5,-2.2);g.lineTo(x+1.2,0);g.lineTo(x-1.5,2.2);g.stroke();}
 g.fillStyle='#8d99ae';for(const x of[-11,11]){g.beginPath();g.arc(x,7,2.2,0,TAU);g.fill();}
 g.fillStyle='#d4a373';rrect(g,-5,-14,10,9,1.5);g.fill();g.strokeStyle='#a47148';g.lineWidth=1;g.beginPath();g.moveTo(0,-14);g.lineTo(0,-5);g.stroke();g.restore();
 if(fast){g.strokeStyle='#ffffff';g.lineWidth=2;for(let k=0;k<3;k++){g.beginPath();g.moveTo(-17,-12+k*5);g.lineTo(-9,-12+k*5);g.stroke();}}}
for(const[k,f] of[['belt',false],['beltspd',true]])ICON[k]=mk(88,88,g=>{g.translate(44,44);g.scale(2.6,2.6);g.lineCap='round';g.lineJoin='round';drawBelt(g,f);}).toDataURL();
HOOK.buy.push(id=>{if(id==='belts'&&lv('belts')===1)toast('🛤️ Conveyor belts! Press B to build, hold and drag to draw a path to the Recycling Center');});

/* ---------- meshes ---------- */
const frameGeo=mergeGeos([
 [ni(new THREE.BoxGeometry(.13,.16,TL)),Mx(-.66,.25,0),'#f2b705'],[ni(new THREE.BoxGeometry(.13,.16,TL)),Mx(.66,.25,0),'#f2b705'],
 [ni(new THREE.BoxGeometry(1.2,.07,TL-.02)),Mx(0,.2,0),'#3a3f47'],
 ...[[-.62,-.7],[.62,-.7],[-.62,.7],[.62,.7]].map(([x,z])=>[ni(new THREE.BoxGeometry(.08,.2,.08)),Mx(x,.08,z),'#59606b']),
 [ni(new THREE.CylinderGeometry(.07,.07,1.22,10)),Mx(0,.25,TL/2-.08,0,1,1,1,0,PI/2),'#8d99ae'],[ni(new THREE.CylinderGeometry(.07,.07,1.22,10)),Mx(0,.25,-TL/2+.08,0,1,1,1,0,PI/2),'#8d99ae']]);
const frameMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.25});
// belt surface: canvas v=1 is the piece's back end, so chevrons point down the canvas (towards +z, the way it moves)
const beltTex=ctex(mk(64,128,(g,w,h)=>{g.fillStyle='#24272c';g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.05)';for(let y=0;y<h;y+=8)g.fillRect(0,y,w,3);
 g.strokeStyle='#c9a227';g.lineWidth=7;g.lineCap='round';g.lineJoin='round';for(const y of[24,88]){g.beginPath();g.moveTo(14,y);g.lineTo(32,y+18);g.lineTo(50,y);g.stroke();}}),1,1);
const beltGeo=new THREE.PlaneGeometry(1.19,TL);beltGeo.rotateX(-PI/2);beltGeo.translate(0,.306,0);
const beltMat=new THREE.MeshStandardMaterial({map:beltTex,roughness:.85});
const frameIM=new THREE.InstancedMesh(frameGeo,frameMat,MAXB),beltIM=new THREE.InstancedMesh(beltGeo,beltMat,MAXB);
for(const m of[frameIM,beltIM]){m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(m);}frameIM.castShadow=true;
// bundles: trash bags and cardboard boxes
const bagGeo=T3G[4].clone();bagGeo.scale(.9,.9,.9);
const packMats=[new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.05}),T3M[7].clone()];// own materials: a shader compiled for another mesh's instance colours must not be shared
const packIM=[new THREE.InstancedMesh(bagGeo,packMats[0],MAXP),new THREE.InstancedMesh(T3G[7],packMats[1],MAXP)];
const BAGC=['#2b2d42','#1b1f24','#2d4a35','#3d5a80','#f1f1f1'];
for(const m of packIM){m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(MAXP*3),3);m.count=0;/* colours allocated up front: setColorAt sizes the buffer from the current count */m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(m);}
for(let k=0;k<MAXP;k++){packIM[0].setColorAt(k,tmpC2.set(BAGC[k%BAGC.length]).convertSRGBToLinear());const v=.82+.18*hash2(k,5,77);packIM[1].setColorAt(k,tmpC2.setRGB(v,v*.97,v*.92));}
// build preview
const ghostMat=new THREE.MeshBasicMaterial({color:'#3ee89a',transparent:true,opacity:.45,depthWrite:false});
const arrowShape=new THREE.Shape();arrowShape.moveTo(0,-.62);arrowShape.lineTo(.42,.18);arrowShape.lineTo(.15,.18);arrowShape.lineTo(.15,.6);arrowShape.lineTo(-.15,.6);arrowShape.lineTo(-.15,.18);arrowShape.lineTo(-.42,.18);arrowShape.closePath();
const arrowGeo=new THREE.ShapeGeometry(arrowShape);arrowGeo.rotateX(-PI/2);arrowGeo.translate(0,.42,0);
const ghost=new THREE.Group();ghost.add(new THREE.Mesh(frameGeo,ghostMat));ghost.add(new THREE.Mesh(arrowGeo,new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide})));
ghost.visible=false;ghost.renderOrder=9;world.add(ghost);

/* ---------- tiles ---------- */
const tileAt=(c,r)=>c<0||r<0||c>=TW||r>=TH?null:tiles.get(r*TW+c)||null;
// null if a piece cannot go here, else {y: ground height to stand on}
function tileInfo(c,r){const x0=c*TL,z0=r*TL;if(x0<.5||z0<.5||x0+TL>MW-.5||z0+TL>MD-.5)return null;
 if(Math.abs(x0+TL/2-ST.x)<6.5+TL/2+.4&&Math.abs(z0+TL/2-ST.z)<4.2+TL/2+.4)return null;
 const c0=Math.round(x0/CS),r0=Math.round(z0/CS);let lo=1e9,hi=-1e9;
 for(let a=0;a<SEG;a++)for(let b=0;b<SEG;b++){const k=(r0+a)*GW+c0+b;if(grid[k])return null;const h=hgt[k];if(h<lo)lo=h;if(h>hi)hi=h;}
 return hi-lo>.2?null:{y:hi};}
function onBelt(x,z,m){const c=Math.floor(x/TL),r=Math.floor(z/TL);for(let a=r-1;a<=r+1;a++)for(let b=c-1;b<=c+1;b++){const t=tileAt(b,a);if(t&&Math.abs(x-t.x)<TL/2+m&&Math.abs(z-t.z)<TL/2+m)return true;}return false;}
// nearest free resting spot for item i: same ground height, off every belt, within MAXD of its home
function freeSpot(i,x,z){const hc=Math.floor(x/CS),hr=Math.floor(z/CS),h0=hgt[hr*GW+hc];let best=null,bd=1e9;
 for(let dr=-6;dr<=6;dr++)for(let dc=-6;dc<=6;dc++){const c=hc+dc,r=hr+dr;if(c<1||r<1||c>=GW-1||r>=GH-1)continue;const k=r*GW+c;if(grid[k]||Math.abs(hgt[k]-h0)>.01)continue;
  const tx=(c+.5)*CS+(hash2(i,c,61)-.5)*.26,tz=(r+.5)*CS+(hash2(i,r,62)-.5)*.26;if(Math.hypot(tx-sx[i],tz-sz[i])>MAXD-.06||onBelt(tx,tz,.18))continue;
  const d=(tx-x)*(tx-x)+(tz-z)*(tz-z);if(d<bd){bd=d;best=[tx,tz];}}return best;}
function clearFoot(t){const m=.12;let moved=0;query(t.x,t.z,TL*.75,i=>{if(salive[i]!==1)return;const x=sx[i]+sox[i],z=sz[i]+soz[i];if(Math.abs(x-t.x)>TL/2+m||Math.abs(z-t.z)>TL/2+m)return;
 const p=freeSpot(i,x,z);if(!p)return;sox[i]=p[0]-sx[i];soz[i]=p[1]-sz[i];restSlot(i);moved++;});return moved;}
function addTile(c,r,dir,quiet){if(tileAt(c,r))return tileAt(c,r);if(list.length>=beltCap(lv('belts'))){if(!quiet)warn('All '+beltCap(lv('belts'))+' belt pieces are in use. Buy more in the shop');return null;}
 const inf=tileInfo(c,r);if(!inf){if(!quiet)warn('Can’t build there');return null;}
 const t={ti:r*TW+c,c,r,x:c*TL+TL/2,z:r*TL+TL/2,y:inf.y,dir:dir&3,q:[]};tiles.set(t.ti,t);list.push(t);clearFoot(t);st.dirty=true;
 if(!quiet){tone(520,.06,'square',.03,1.2);burst(t.x,t.y+.35,t.z,10,['#f2b705','#ffffff'],1.2,.07,.4,3);}return t;}
function removeTile(t){const k=list.indexOf(t);if(k<0)return;list.splice(k,1);tiles.delete(t.ti);st.dirty=true;
 let n=0,v=0;for(const p of t.q){n+=p.n;v+=p.val;}if(n){bag.n+=n;bag.val+=v;bump('bagPill');ftext(t.x,t.y+1,t.z,'+'+n+' back in your bag','#ffffff',18,1);}
 tone(260,.08,'triangle',.05,.7);burst(t.x,t.y+.35,t.z,8,['#59606b','#f2b705'],1,.07,.4,3);}
function setDir(t,d){if(t.dir!==(d&3)){t.dir=d&3;st.dirty=true;}}
function warn(msg){if(time-st.warnT<1.2)return;st.warnT=time;toast(msg);sfx.full();}

/* ---------- build mode ---------- */
const _d=new THREE.Vector3();
function aimTile(){camera.getWorldDirection(_d);const o=camera.position;let x,z;
 if(_d.y<-.02){const t=(o.y-P.y)/(-_d.y);x=o.x+_d.x*t;z=o.z+_d.z*t;}else{const h=Math.hypot(_d.x,_d.z)||1;x=o.x+_d.x/h*BUILD_R;z=o.z+_d.z/h*BUILD_R;}
 const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);if(d>BUILD_R){x=P.x+dx/d*BUILD_R;z=P.z+dz/d*BUILD_R;}
 const c=Math.floor(x/TL),r=Math.floor(z/TL);return c<0||r<0||c>=TW||r>=TH?-1:r*TW+c;}
function setBuild(on){if(on&&!lv('belts')){warn('Buy Conveyor Belts in the shop (Robots tab) first');return;}MODE.build=on;st.lmb=st.rmb=false;st.last=-1;st.stroke.clear();ghost.visible=false;
 if(on){lmb=false;actQ=false;}$('g-build').classList.toggle('hidden',!on);tone(on?660:440,.08,'triangle',.06,on?1.3:.8);}
function rotate(){const t=st.aim>=0?tiles.get(st.aim):null;if(t){setDir(t,t.dir+1);st.rot=t.dir;}else st.rot=(st.rot+1)%4;tone(700,.04,'square',.025);}
function stepTo(c,r){// lay pieces from the last one towards (c,r), one axis step at a time, pointing each along the drag
 let lc=st.last%TW,lr=(st.last/TW)|0,guard=0;
 while((lc!==c||lr!==r)&&guard++<14){const ex=c-lc,ez=r-lr;let nc=lc,nr=lr;if(ex&&(Math.abs(ex)>=Math.abs(ez)||!ez))nc+=Math.sign(ex);else nr+=Math.sign(ez);
  const d=DIRS.findIndex(v=>v[0]===nc-lc&&v[1]===nr-lr),prev=tileAt(lc,lr);if(prev&&st.stroke.has(prev.ti))setDir(prev,d);
  const had=!!tileAt(nc,nr),t=addTile(nc,nr,d);if(!t){st.last=r*TW+c;return;}if(!had)st.stroke.add(t.ti);st.rot=t.dir;lc=nc;lr=nr;}
 st.last=lr*TW+lc;}
function buildStep(){const ti=st.aim=aimTile();if(ti<0)return;const c=ti%TW,r=(ti/TW)|0;
 if(st.lmb&&ti!==st.last){if(st.last>=0)stepTo(c,r);else{const had=!!tiles.get(ti),t=addTile(c,r,st.rot);if(t&&!had)st.stroke.add(ti);st.last=ti;}}
 if(st.rmb){const t=tiles.get(ti);if(t)removeTile(t);}}

/* ---------- bundles ---------- */
function deliver(t,p){const[dx,dz]=DIRS[t.dir],v=p.val*sellMult(),k=Math.min(3,p.n);for(let q=0;q<k;q++)launchFly(t.x+dx*.9,t.y+.45,t.z+dz*.9,v/k,'belt',q?undefined:p.ty);st.delivered+=p.n;}
function stepPackets(dt){const adv=beltSpd()*dt/TL,f=st.frame;
 for(const t of list){const q=t.q;for(let k=0;k<q.length;k++){const p=q[k];if(p.f===f)continue;p.f=f;
  let nt=p.t+adv;if(k>0)nt=Math.min(nt,q[k-1].t-GAP);
  if(k===0&&nt>=1){const[dx,dz]=DIRS[t.dir],n=tileAt(t.c+dx,t.r+dz);
   if(n){const back=n.q[n.q.length-1];if(!back||back.t>=GAP){q.shift();k--;p.t=Math.max(0,Math.min(nt-1,back?back.t-GAP:1));p.in=t.dir;n.q.push(p);continue;}}
   else if(Math.hypot(t.x+dx*TL/2-ST.x,t.z+dz*TL/2-ST.z)<zoneR()){q.shift();k--;deliver(t,p);continue;}
   nt=1;}
  if(nt>p.t)p.t=Math.min(nt,1);}}}
function dumpStep(dt){if(bag.n<=0||(MODE.build&&st.lmb))return;if(Math.hypot(P.x-ST.x,P.z-ST.z)<zoneR())return;
 if((st.dumpT-=dt)>0)return;st.dumpT=.11;
 const pc=Math.floor(P.x/TL),pr=Math.floor(P.z/TL);let best=null,bd=2.3*2.3,total=0;for(const t of list)total+=t.q.length;if(total>=MAXP)return;
 for(let r=pr-2;r<=pr+2;r++)for(let c=pc-2;c<=pc+2;c++){const t=tileAt(c,r);if(!t)continue;const d=(t.x-P.x)**2+(t.z-P.z)**2;if(d>=bd)continue;const back=t.q[t.q.length-1];if(back&&back.t<GAP)continue;bd=d;best=t;}
 if(!best)return;const n=Math.min(bag.n,Math.max(1,Math.ceil(bag.n/8))),v=bag.val*n/bag.n;bag.n-=n;bag.val-=v;if(bag.n<=0){bag.n=0;bag.val=0;}
 const ty=bag.types.length?bag.types[Math.floor(Math.random()*bag.types.length)]:0;
 best.q.push({t:0,in:best.dir,val:v,n,ty,yaw:Math.random()*TAU,box:Math.random()<.3?1:0,f:st.frame});
 burst(best.x,best.y+.5,best.z,6,['#ffffff','#9ff0c8'],1,.06,.35,3);sfx.pop(.3);bump('bagPill');
 if(!SG.tip){SG.tip=1;toast('🛤️ Your bag empties onto the belt. It rides to the Recycling Center and gets sold there');}}

/* ---------- per frame ---------- */
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_p=new THREE.Vector3(),_s=new THREE.Vector3(1,1,1),_up=new THREE.Vector3(0,1,0);
function writeTiles(){for(let k=0;k<list.length;k++){const t=list[k];const[dx,dz]=DIRS[t.dir];_q.setFromAxisAngle(_up,Math.atan2(dx,dz));_p.set(t.x,t.y,t.z);_m.compose(_p,_q,_s);frameIM.setMatrixAt(k,_m);beltIM.setMatrixAt(k,_m);}
 frameIM.count=beltIM.count=list.length;frameIM.instanceMatrix.needsUpdate=beltIM.instanceMatrix.needsUpdate=true;st.dirty=false;}
function writePackets(){const cnt=[0,0];
 for(const t of list){const[dx,dz]=DIRS[t.dir];for(const p of t.q){const[ix,iz]=DIRS[p.in];let x,z;
  if(p.t<.5){const u=1-p.t*2;x=t.x-ix*u*TL/2;z=t.z-iz*u*TL/2;}else{const u=(p.t-.5)*2;x=t.x+dx*u*TL/2;z=t.z+dz*u*TL/2;}
  const m=packIM[p.box],k=cnt[p.box]++;_q.setFromAxisAngle(_up,p.yaw);_p.set(x,t.y+.31,z);_m.compose(_p,_q,_s);m.setMatrixAt(k,_m);}}
 for(let b=0;b<2;b++){const m=packIM[b];if(cnt[b]||m.count){m.count=cnt[b];m.instanceMatrix.needsUpdate=true;}}}
function updGhost(){const ti=st.aim;if(!MODE.build||ti<0){ghost.visible=false;return;}const c=ti%TW,r=(ti/TW)|0,t=tiles.get(ti);
 const inf=t?null:tileInfo(c,r),full=!t&&list.length>=beltCap(lv('belts'));const d=t?t.dir:st.rot;
 ghostMat.color.set(t?'#4facfe':(inf&&!full)?'#3ee89a':'#ff4d4d');ghost.position.set(c*TL+TL/2,t?t.y+.02:inf?inf.y:hAt(c*TL+1,r*TL+1),r*TL+TL/2);ghost.rotation.y=Math.atan2(DIRS[d][0],DIRS[d][1]);ghost.visible=true;}
function updPanel(){if(!MODE.build)return;const cap=beltCap(lv('belts')),s=list.length+'/'+cap;if(s!==st.panel){st.panel=s;const e=$('g-cnt');e.textContent=s+' pieces';e.classList.toggle('g-full',list.length>=cap);}}
HOOK.update.push(dt=>{st.frame++;if(MODE.build)buildStep();if(list.length){stepPackets(dt);dumpStep(dt);}});
HOOK.visuals.push(dt=>{if(st.dirty)writeTiles();if(list.length||packIM[0].count||packIM[1].count)writePackets();if(dt>0)beltTex.offset.y=(beltTex.offset.y+beltSpd()*dt/TL)%1;updGhost();updPanel();});
HOOK.mini.push(g=>{if(!list.length)return;g.fillStyle='#f2b705';for(const t of list)g.fillRect(t.x-.95,t.z-.95,1.9,1.9);g.fillStyle='#2b2d42';for(const t of list){const[dx,dz]=DIRS[t.dir];g.fillRect(t.x+dx*.55-.35,t.z+dz*.55-.35,.7,.7);}});
HOOK.save.push(()=>{SG.b=list.map(t=>[t.ti,t.dir]);const p=[];for(const t of list)for(const q of t.q)p.push([t.ti,+q.t.toFixed(3),q.in,+q.val.toFixed(3),q.n,q.ty,q.box]);SG.p=p;});

/* ---------- input ---------- */
HOOK.key.push((c,e)=>{if(c==='KeyB'&&playing&&!shopOpen){if(!e.repeat)setBuild(!MODE.build);return true;}
 if(!MODE.build)return false;if(c==='KeyR'){if(!e.repeat)rotate();return true;}
 if(c==='KeyX'||c==='Delete'){const t=st.aim>=0?tiles.get(st.aim):null;if(t)removeTile(t);return true;}return false;});
HOOK.mouse.push((b,e)=>{if(!MODE.build)return false;if(b===0){st.lmb=true;st.last=-1;st.stroke.clear();buildStep();return true;}if(b===2&&locked){st.rmb=true;buildStep();return true;}return false;});
addEventListener('mouseup',e=>{if(e.button===0){st.lmb=false;st.last=-1;st.stroke.clear();}if(e.button===2)st.rmb=false;});
addEventListener('blur',()=>{st.lmb=st.rmb=false;});
let wAcc=0,wT=0;addEventListener('wheel',e=>{if(!MODE.build||!(locked||dragLook))return;wAcc+=e.deltaY;const now=performance.now();if(Math.abs(wAcc)<40||now-wT<110)return;wT=now;st.rot=(st.rot+(wAcc>0?1:3))%4;wAcc=0;tone(700,.04,'square',.025);},{passive:true});
$('hud').insertAdjacentHTML('beforeend','<div id="g-build" class="hidden"><b>Building belts</b><span id="g-cnt"></span><div class="g-keys"><span><kbd>Click</kbd>place · hold to draw</span><span><kbd>RMB</kbd>remove</span><span><kbd>R</kbd>rotate</span><span><kbd>B</kbd>done</span></div></div>');

/* ---------- load saved belts ---------- */
for(const a of SG.b){if(!Array.isArray(a))continue;const ti=a[0]|0;addTile(ti%TW,(ti/TW)|0,a[1]|0,true);}
for(const a of SG.p){if(!Array.isArray(a))continue;const t=tiles.get(a[0]|0);if(!t||!(a[3]>=0)||!(a[4]>0))continue;t.q.push({t:clamp(+a[1]||0,0,1),in:(a[2]|0)&3,val:+a[3],n:a[4]|0,ty:clamp(a[5]|0,0,9),yaw:Math.random()*TAU,box:a[6]?1:0,f:-1});}
for(const t of list)t.q.sort((a,b)=>b.t-a.t);

window.__gG={st,tiles,list,SG,place:(c,r,d)=>addTile(c,r,d||0,true),remove:(c,r)=>{const t=tileAt(c,r);if(t)removeTile(t);},tileAt,tileInfo,setBuild,
 packets:()=>{let n=0;for(const t of list)n+=t.q.length;return n;},get delivered(){return st.delivered;},beltCap:()=>beltCap(lv('belts')),TL,TW};
})();

/* ===================== player & tool rig ===================== */
const P={x:S.px,z:S.pz,y:CURB,vy:0,yaw:S.yaw||0,pitch:-.42,vx:0,vz:0,walk:0,onGround:true,incoming:0,kind:'player',spd:0,sellT:0,bob:0,crouch:0};
function blocked(x,z,r){if(x-r<.4||z-r<.4||x+r>MW-.4||z+r>MD-.4)return true;const c0=Math.floor((x-r)/CS),c1=Math.floor((x+r)/CS),r0=Math.floor((z-r)/CS),r1=Math.floor((z+r)/CS);for(let a=r0;a<=r1;a++)for(let b=c0;b<=c1;b++)if(grid[a*GW+b])return true;return false;}
// the player: a slim hitbox, and solid cells with a TOP within reach of the feet can be stepped or jumped onto (cars, benches, dumpsters)
const P_R=.22,STEP=.35,MANTLE=.55;// step up while walking; pull up onto things while in the air
const reachUp=()=>P.onGround?STEP:MANTLE;
function blockedP(x,z,r,feet){if(x-r<.4||z-r<.4||x+r>MW-.4||z+r>MD-.4)return true;const c0=Math.floor((x-r)/CS),c1=Math.floor((x+r)/CS),r0=Math.floor((z-r)/CS),r1=Math.floor((z+r)/CS);for(let a=r0;a<=r1;a++)for(let b=c0;b<=c1;b++){const k=a*GW+b;if(grid[k]&&!(TOP[k]>0&&TOP[k]<=feet+reachUp()))return true;}return false;}
function movePlayer(dx,dz,r){const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.1)),ddx=dx/n,ddz=dz/n;for(let k=0;k<n;k++){if(ddx&&!blockedP(P.x+ddx,P.z,r,P.y))P.x+=ddx;if(ddz&&!blockedP(P.x,P.z+ddz,r,P.y))P.z+=ddz;}}
function groundAt(x,z,r,feet){let h=hAt(x,z);const c0=Math.floor((x-r)/CS),c1=Math.floor((x+r)/CS),r0=Math.floor((z-r)/CS),r1=Math.floor((z+r)/CS);for(let a=r0;a<=r1;a++)for(let b=c0;b<=c1;b++){const k=a*GW+b,t=TOP[k];if(t>h&&grid[k]&&t<=feet+reachUp())h=t;}return h;}
function moveEnt(e,dx,dz,r){const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.1)),ddx=dx/n,ddz=dz/n;let moved=false;for(let k=0;k<n;k++){if(ddx&&!blocked(e.x+ddx,e.z,r)){e.x+=ddx;moved=true;}if(ddz&&!blocked(e.x,e.z+ddz,r)){e.z+=ddz;moved=true;}}return moved;}
if(blocked(P.x,P.z,.4)){P.x=70;P.z=86;}
P.y=hAt(P.x,P.z);
const fwd=()=>[-Math.sin(P.yaw),-Math.cos(P.yaw)];
const UPV=new THREE.Vector3(0,1,0),FWDV=new THREE.Vector3(0,0,-1);
function tmesh(geo,col,r,me,parent,sx_,sy_,sz_,x,y,z,rx,ry,rz){const m=new THREE.Mesh(geo,sm(col,r,me));m.scale.set(sx_,sy_,sz_);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);m.castShadow=true;parent.add(m);return m;}
function cylB(a,b,r,col,parent,rough){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),L=d.length();const m=new THREE.Mesh(G.cyl8,sm(col,rough||.6));m.scale.set(r,L,r);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(UPV,d.normalize());m.castShadow=true;parent.add(m);return m;}
const rig=new THREE.Group();world.add(rig);const toolRoot=new THREE.Group();rig.add(toolRoot);
// arms with gloves
const nmat=(c,r)=>new THREE.MeshStandardMaterial({color:lin(c),roughness:r}),SLEEVE=nmat('#ff7b00',.85),GLOVE=nmat('#f4a261',.72),GLOVE2=nmat('#d9844a',.8),CUFF=nmat('#fff35c',.55);
{const fab=ctex(mk(64,64,g=>{g.fillStyle='#fff';g.fillRect(0,0,64,64);for(let k=0;k<900;k++){g.fillStyle=`rgba(0,0,0,${Math.random()*.07})`;g.fillRect(Math.random()*64|0,Math.random()*64|0,1+(Math.random()*2|0),1);}for(let k=0;k<300;k++){g.fillStyle=`rgba(255,255,255,${Math.random()*.15})`;g.fillRect(Math.random()*64|0,Math.random()*64|0,1,1);}}),2,4);SLEEVE.map=fab;GLOVE.map=fab;GLOVE2.map=fab;}
const ARMG=ni(new THREE.CylinderGeometry(.8,1,1,18,1)),SEG=ni(new THREE.SphereGeometry(1,12,8));
function mkArm(side){const a={grip:0,fing:[]};a.sleeve=new THREE.Mesh(ARMG,SLEEVE);a.cuff=new THREE.Mesh(G.cyl,CUFF);a.cuff.scale.set(.034,.034,.034);a.hand=new THREE.Group();
 const palm=new THREE.Mesh(SEG,GLOVE);palm.scale.set(.042,.02,.047);palm.position.z=-.008;a.hand.add(palm);
 const back=new THREE.Mesh(SEG,GLOVE2);back.scale.set(.034,.011,.03);back.position.set(0,.013,-.012);a.hand.add(back);
 const wrist=new THREE.Mesh(SEG,GLOVE);wrist.scale.set(.032,.024,.03);wrist.position.z=.03;a.hand.add(wrist);
 for(let f=0;f<4;f++){const L=[.86,1,.95,.78][f],x=(-.027+f*.018)*-side;const g1=new THREE.Group();g1.position.set(x,-.002,-.046);g1.rotation.y=(f-1.5)*.07*side;
  const s1=new THREE.Mesh(SEG,GLOVE);s1.scale.set(.0095,.009,.019*L);s1.position.z=-.016*L;g1.add(s1);const g2=new THREE.Group();g2.position.z=-.032*L;g1.add(g2);
  const s2=new THREE.Mesh(SEG,GLOVE);s2.scale.set(.0088,.0084,.016*L);s2.position.z=-.012*L;g2.add(s2);a.hand.add(g1);a.fing.push([g1,g2]);}
 const t1=new THREE.Group();t1.position.set(side*.036,-.006,-.012);t1.rotation.set(0,side*.75,side*.35);const ts=new THREE.Mesh(SEG,GLOVE);ts.scale.set(.0115,.0105,.021);ts.position.z=-.017;t1.add(ts);
 const t2=new THREE.Group();t2.position.z=-.033;t1.add(t2);const ts2=new THREE.Mesh(SEG,GLOVE);ts2.scale.set(.0098,.009,.016);ts2.position.z=-.012;t2.add(ts2);a.hand.add(t1);a.thumb=[t1,t2];
 a.sleeve.castShadow=true;rig.add(a.sleeve,a.cuff,a.hand);return a;}
const ARM_R=mkArm(-1),ARM_L=mkArm(1);
const _va=new THREE.Vector3(),_vb=new THREE.Vector3(),_vd=new THREE.Vector3(),_ve=new THREE.Vector3();
function poseArm(arm,sh,hd,grip){_va.set(sh[0],sh[1],sh[2]);_vb.set(hd[0],hd[1],hd[2]);_vd.copy(_vb).sub(_va);const L=Math.max(.05,_vd.length());_vd.multiplyScalar(1/L);_ve.copy(_vb).addScaledVector(_vd,-.065);
 arm.sleeve.position.copy(_va).add(_ve).multiplyScalar(.5);arm.sleeve.scale.set(.037,Math.max(.02,_va.distanceTo(_ve)),.037);arm.sleeve.quaternion.setFromUnitVectors(UPV,_vd);
 arm.cuff.position.copy(_ve);arm.cuff.quaternion.copy(arm.sleeve.quaternion);arm.hand.position.copy(_vb);arm.hand.quaternion.setFromUnitVectors(FWDV,_vd);
 arm.grip=lerp(arm.grip,grip?1:0,.35);const gq=arm.grip;for(const[g1,g2] of arm.fing){g1.rotation.x=-.18-gq*1.05;g2.rotation.x=-.12-gq*1.25;}arm.thumb[0].rotation.x=-gq*.55;arm.thumb[1].rotation.x=-.1-gq*.6;}
// trash bag (held in the left hand or hung on the belt)
const bagG=new THREE.Group();rig.add(bagG);
function smoothN(g){const p=g.attributes.position,n=g.attributes.normal,acc=new Map(),key=i=>Math.round(p.getX(i)*1e4)+','+Math.round(p.getY(i)*1e4)+','+Math.round(p.getZ(i)*1e4);for(let i=0;i<p.count;i++){const k=key(i);let a=acc.get(k);if(!a){a=[0,0,0];acc.set(k,a);}a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);}for(let i=0;i<p.count;i++){const a=acc.get(key(i)),l=Math.hypot(a[0],a[1],a[2])||1;n.setXYZ(i,a[0]/l,a[1]/l,a[2]/l);}return g;}
const bagGeo=(()=>{const g=smoothN(displace(new THREE.IcosahedronGeometry(1,3),.2,19));g.translate(0,-1,0);return g;})();
const bagMesh=new THREE.Mesh(bagGeo,new THREE.MeshStandardMaterial({color:lin('#1d2b24'),roughness:.26,metalness:.05,envMapIntensity:1.4}));bagMesh.castShadow=true;bagG.add(bagMesh);
const bagKnot=new THREE.Mesh(G.cone,sm('#1d2b24',.3));bagKnot.scale.set(.028,.06,.028);bagKnot.position.y=.025;bagG.add(bagKnot);
const bagTie=new THREE.Mesh(G.tor,sm('#f4d35e',.5));bagTie.scale.setScalar(.026);bagTie.rotation.x=PI/2;bagTie.position.y=.005;bagG.add(bagTie);
let bagBulge=0,dumpAmt=0;
// tools
const POSE={hands:{rest:[.26,1.02,-.44]},grabber:{piv:[.25,1.0,-.36],tip:[.12,.32,-1.22],L:1.15},broom:{piv:[.2,1.02,-.32],tip:[0,.07,-1.32],L:1.45,g2:.55},rake:{piv:[.2,1.02,-.32],tip:[0,.06,-1.42],L:1.52,g2:.55},blower:{piv:[.27,.94,-.4],tip:[.08,.32,-1.3],L:1.1,g2:.3},backvac:{piv:[.2,.95,-.32],tip:[0,.08,-1.48],L:1.55,g2:.6},megavac:{cart:[.45,0,-1.45],noz:-.6},sweeper:{}};
const TR={pole:null,head:null,jaws:[],cart:null,brushes:[],beacon:null};let builtTool='';
function buildTool(){while(toolRoot.children.length)toolRoot.remove(toolRoot.children[0]);TR.pole=null;TR.head=null;TR.jaws=[];TR.cart=null;TR.brushes=[];TR.beacon=null;const id=S.tool,p=POSE[id];builtTool=id;
 if(p.L){const pole=new THREE.Group();toolRoot.add(pole);TR.pole=pole;const L=p.L,thick=id==='backvac'||id==='blower';
  const sh=new THREE.Mesh(G.cyl8,sm({grabber:'#a8b2bc',broom:'#8d5a2b',rake:'#8d5a2b',blower:'#3a3d40',backvac:'#3a3d40'}[id],id==='grabber'?.3:.7,id==='grabber'?.7:0));sh.scale.set(thick?.035:.02,L,thick?.035:.02);sh.rotation.x=PI/2;sh.position.z=L/2;sh.castShadow=true;pole.add(sh);
  if(id==='grabber'){tmesh(G.box,'#e63946',.5,0,pole,.05,.11,.1,0,-.05,.05);tmesh(G.box,'#222',.6,0,pole,.025,.06,.035,0,-.09,.08);const claw=new THREE.Group();claw.position.z=L;pole.add(claw);for(const sd of[-1,1]){const j=new THREE.Group();j.position.x=sd*.018;tmesh(G.box,'#e63946',.5,0,j,.012,.03,.1,0,0,.05);tmesh(G.box,'#e63946',.5,0,j,.03,.03,.014,-sd*.012,0,.1);claw.add(j);TR.jaws.push(j);}}
  if(id==='broom'||id==='rake'||id==='backvac'){const head=new THREE.Group();head.position.z=L;pole.add(head);TR.head=head;
   if(id==='broom'){tmesh(G.box,'#c0392b',.6,0,head,.6,.06,.12,0,.06,0);tmesh(G.box,'#e2b65a',.95,0,head,.58,.1,.17,0,0,0);for(let k=0;k<14;k++)tmesh(G.box,'#d9a845',.95,0,head,.03,.08,.16,-.27+k*.042,-.06,0);}
   else if(id==='rake'){tmesh(G.box,'#2a9d8f',.5,.2,head,.8,.045,.07,0,.03,0);for(let k=0;k<11;k++)tmesh(G.box,'#b8bec6',.35,.8,head,.022,.022,.2,-.38+k*.076,0,.08);}
   else{tmesh(G.box,'#2b2d30',.5,0,head,.7,.06,.2,0,0,0);tmesh(G.box,'#e63946',.45,0,head,.72,.025,.22,0,.04,0);}}
  if(id==='blower'){tmesh(G.box,'#f77f00',.45,0,pole,.12,.16,.22,0,-.02,.02);tmesh(G.box,'#2b2d30',.6,0,pole,.08,.03,.14,0,.075,.02);tmesh(G.cyl,'#f77f00',.5,0,pole,.05,.14,.05,0,0,L,PI/2,0,0);}}
 else if(id==='megavac'){const cart=new THREE.Group();toolRoot.add(cart);TR.cart=cart;tmesh(G.box,'#ffc300',.5,0,cart,.9,.5,.7,0,.4,0);tmesh(G.box,'#e0a800',.5,0,cart,.92,.06,.72,0,.62,0);tmesh(G.sph,'#e63946',.35,0,cart,.24,.17,.24,0,.66,0);for(const[x,z] of[[-.42,.25],[.42,.25],[-.42,-.25],[.42,-.25]])tmesh(G.cyl,'#1d1d1d',.7,0,cart,.12,.08,.12,x,.12,z,0,0,PI/2);
  tmesh(G.box,'#2b2d30',.5,0,cart,1.3,.1,.26,0,.06,p.noz);tmesh(G.box,'#e63946',.45,0,cart,1.32,.03,.28,0,.12,p.noz);cylB([0,.35,-.3],[0,.1,p.noz+.1],.065,'#3a3d40',cart);cylB([.25,.9,.75],[.25,.6,.3],.022,'#3a3d40',cart);cylB([-.25,.9,.75],[-.25,.6,.3],.022,'#3a3d40',cart);tmesh(G.cyl,'#3a3d40',.5,0,cart,.022,.5,.022,0,.9,.75,0,0,PI/2);}
 else if(id==='sweeper'){tmesh(G.box,'#f0a500',.6,.05,toolRoot,2.0,.45,1.0,0,.55,-1.45);tmesh(G.box,'#d99400',.65,.05,toolRoot,1.9,.06,.9,0,.8,-1.45);tmesh(G.box,'#fb8500',.5,0,toolRoot,2.2,.3,.3,0,.3,-2.05);tmesh(G.box,'#2b2d30',.55,0,toolRoot,1.1,.07,.26,0,1.58,-.62,-.35,0,0);
  tmesh(G.tor,'#1d1d1d',.5,0,toolRoot,.15,.15,.15,0,1.66,-.5,-1.05,0,0);tmesh(G.cyl8,'#1d1d1d',.5,0,toolRoot,.02,.3,.02,0,1.55,-.58,-.5,0,0);
  for(const sx_ of[-1.08,1.08])tmesh(G.box,'#ffb703',.35,.1,toolRoot,.09,1.9,.09,sx_,2.1,-.45);tmesh(G.box,'#ffb703',.35,.1,toolRoot,2.3,.08,1.4,0,3.1,.15);
  for(const sd of[-1,1]){const b=new THREE.Group();b.position.set(sd*.85,.07,-2.25);tmesh(G.cyl,'#e2b65a',.95,0,b,.6,.1,.6,0,0,0);for(let k=0;k<6;k++)tmesh(G.box,'#a87a2a',.9,0,b,1.18,.12,.05,0,.02,0,0,k*PI/6,0);toolRoot.add(b);TR.brushes.push(b);}
  TR.beacon=new THREE.Mesh(G.sph,new THREE.MeshBasicMaterial({color:lin('#ff9f1c')}));TR.beacon.scale.setScalar(.13);TR.beacon.position.set(0,3.25,.15);toolRoot.add(TR.beacon);}
 toolRoot.traverse(o=>{if(o.isMesh)o.castShadow=true;});}
buildTool();
// action state + markers
const MK={hand:new THREE.Vector3(),tip:new THREE.Vector3(),bag:new THREE.Vector3(),noz:new THREE.Vector3(),dump:new THREE.Vector3()};
const act={t:-1,dur:.4,pickAt:.4,A:[0,0,-1.4],Aw:[0,0,0],picked:false,start:0,stroke:null};
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
const L3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const _w=new THREE.Vector3(),_w2=new THREE.Vector3();
function toLocal(x,y,z){_w.set(x,y,z);rig.worldToLocal(_w);return[_w.x,_w.y,_w.z];}
function toWorld(v,out){out.set(v[0],v[1],v[2]);rig.localToWorld(out);return out;}
function poseRig(dt){const id=S.tool,p=POSE[id],a=act.t,on=a>=0,veh=id==='sweeper';
 const sway=[Math.sin(time*1.6)*.008,Math.sin(time*2.3)*.008],wk=P.bob*Math.sin(P.walk*3.9)*.015;
 const cr=P.crouch,shR=veh?[.22,2.1,.06]:[.2,1.22,.09-cr*.45],shL=veh?[-.22,2.1,.06]:[-.2,1.22,.09-cr*.3];
 const bagHand=id==='hands'||id==='grabber',belt=id==='broom'||id==='rake'||id==='blower';
 dumpAmt=lerp(dumpAmt,dumping?1:0,Math.min(1,dt*5));bagBulge=Math.max(0,bagBulge-dt*5);
 const fill=Math.min(1,bag.n/cap()),rb=.066+.125*fill;
 let bagPos=bagHand?[-.33,.93+wk,-.43]:[-.42,.84+wk,-.1];bagPos=L3(bagPos,[-.14,1.3,-.74],ease(dumpAmt));
 bagG.visible=!veh&&(bagHand||belt);bagG.position.set(bagPos[0],bagPos[1],bagPos[2]);bagG.rotation.set(-dumpAmt*.3,0,dumpAmt*2.5+Math.sin(time*28)*.12*dumpAmt);
 const bs=rb*(1+bagBulge*.18);bagMesh.scale.set(bs*.92,bs*1.15,bs*.92);
 const bagMouth=[bagPos[0]+.02,bagPos[1]+.05,bagPos[2]];
 let hR,hL=bagPos,gR=false,gL=true,tipL=null,nozL=null;
 if(id==='hands'){const R0=[p.rest[0]+sway[0],p.rest[1]+sway[1]+wk,p.rest[2]];
  if(on){let A=[act.A[0],act.A[1]+.05,act.A[2]];{const dx=A[0]-shR[0],dy=A[1]-shR[1],dz=A[2]-shR[2],dl=Math.hypot(dx,dy,dz),mx=.78;if(dl>mx)A=[shR[0]+dx/dl*mx,shR[1]+dy/dl*mx,shR[2]+dz/dl*mx];}const up=[bagMouth[0]+.07,bagMouth[1]+.13,bagMouth[2]-.02];if(a<.26)hR=L3(R0,A,ease(a/.26));else if(a<.58)hR=L3(A,up,ease((a-.26)/.32));else hR=L3(up,R0,ease((a-.58)/.42));gR=a>.22&&a<.6;}else hR=R0;tipL=hR;}
 else if(p.L){const rest=[p.tip[0]+sway[0],p.tip[1]+sway[1]+wk,p.tip[2]];let tip=rest;
  if(on){const A=act.A;let tA=A,tB=A;
   if(id==='broom'){const w=Math.max(.3,radius()*.55);tA=[A[0]+w,A[1]+.06,A[2]];tB=[A[0]-w,A[1]+.03,A[2]+.12];}
   else if(id==='rake'){tA=[A[0],A[1]+.05,A[2]-.4];tB=[A[0],A[1]+.03,A[2]+.35];}
   else if(id==='blower'){tA=[A[0]*.55+p.tip[0]*.45,.4,A[2]*.55+p.tip[2]*.45];tB=tA;}
   else if(id==='backvac'){tA=[A[0]+.1,A[1]+.06,A[2]];tB=[A[0]-.1,A[1]+.06,A[2]];}
   else{tA=[A[0],A[1]+.05,A[2]];tB=tA;}
   act.stroke=tB;
   if(id==='grabber'){const up=[bagMouth[0]+.04,bagMouth[1]+.1,bagMouth[2]];if(a<.28)tip=L3(rest,tA,ease(a/.28));else if(a<.58)tip=L3(tA,up,ease((a-.28)/.3));else tip=L3(up,rest,ease((a-.58)/.42));}
   else{if(a<.26)tip=L3(rest,tA,ease(a/.26));else if(a<.55)tip=L3(tA,tB,ease((a-.26)/.29));else tip=L3(tB,rest,ease((a-.55)/.45));if(id==='backvac'&&a>.24&&a<.58)tip=[tip[0]+Math.sin(time*40)*.03,tip[1],tip[2]];}}
  if(dumpAmt>.05&&(id==='backvac'||id==='blower')){tip=L3(tip,[.05,1.05,-1.2],ease(dumpAmt));tip[0]+=Math.sin(time*30)*.02*dumpAmt;}
  const piv=[p.piv[0],p.piv[1]+wk,p.piv[2]],dx=piv[0]-tip[0],dy=piv[1]-tip[1],dz=piv[2]-tip[2],dd=Math.hypot(dx,dy,dz)||1;let pv=[tip[0]+dx/dd*p.L,tip[1]+dy/dd*p.L,tip[2]+dz/dd*p.L];
  const ex=pv[0]-shR[0],ey=pv[1]-shR[1],ez=pv[2]-shR[2],el=Math.hypot(ex,ey,ez);if(el>.72)pv=[shR[0]+ex/el*.72,shR[1]+ey/el*.72,shR[2]+ez/el*.72];
  TR.pole.position.set(pv[0],pv[1],pv[2]);TR.pole.lookAt(toWorld(tip,_w2));
  const qx=tip[0]-pv[0],qy=tip[1]-pv[1],qz=tip[2]-pv[2],ql=Math.hypot(qx,qy,qz)||1;const realTip=[pv[0]+qx/ql*p.L,pv[1]+qy/ql*p.L,pv[2]+qz/ql*p.L];
  if(TR.head)TR.head.quaternion.copy(TR.pole.quaternion).invert();
  if(TR.jaws.length){const open=on?(a<.27||(a>.58&&a<.8)?1:0):.3;TR.jaws[0].rotation.y=open*.4;TR.jaws[1].rotation.y=-open*.4;}
  hR=pv;gR=true;tipL=realTip;nozL=realTip;
  if(p.g2&&!(belt&&dumpAmt>.05))hL=[pv[0]+qx/ql*p.g2,pv[1]+qy/ql*p.g2,pv[2]+qz/ql*p.g2];}
 else if(id==='megavac'){let c=[...p.cart];if(on){const tgt=[clamp(act.A[0],-1.2,1.2),0,clamp(act.A[2]-p.noz,-3.2,-1.5)];const k=a<.28?ease(a/.28):a<.58?1:1-ease((a-.58)/.42);c=L3(p.cart,tgt,k);if(a>.28&&a<.58)c[0]+=Math.sin(time*35)*.02;}
  if(dumpAmt>.05)c=L3(c,[.1,0,-1.4],ease(dumpAmt));TR.cart.position.set(c[0],c[1],c[2]);TR.cart.rotation.x=-dumpAmt*.22;
  hR=[c[0]+.25,c[1]+.9,c[2]+.75];hL=[c[0]-.25,c[1]+.9,c[2]+.75];gR=true;nozL=[c[0],.12+dumpAmt*.5,c[2]+p.noz];tipL=nozL;}
 else{hR=[.16,1.68,-.47];hL=[-.16,1.68,-.47];gR=true;nozL=[0,.75,-1.9];tipL=nozL;for(const b of TR.brushes)b.rotation.y+=dt*(on?40:8);if(TR.beacon)TR.beacon.visible=Math.sin(time*10)>0;}
 poseArm(ARM_R,shR,hR,gR);poseArm(ARM_L,shL,hL,gL);
 toWorld(hR,MK.hand);toWorld(tipL||hR,MK.tip);toWorld(bagMouth,MK.bag);toWorld(nozL||hR,MK.noz);
 if(bagHand||belt)toWorld([bagPos[0],bagPos[1]-rb*1.1,bagPos[2]],MK.dump);else toWorld(nozL||hR,MK.dump);}
const reachRing=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:ctex(station.ringTex),transparent:true,depthWrite:false,opacity:.85,polygonOffset:true,polygonOffsetFactor:-4}));reachRing.rotation.x=-PI/2;reachRing.renderOrder=3;world.add(reachRing);

/* ===================== visuals per frame ===================== */
const _pmat=new THREE.Matrix4(),_frus=new THREE.Frustum(),FCAM={f:null,cx:0,cy:0,cz:0,rx:0,ry:0,rz:0,gx:0,gy:0,gz:0,gr:0,gp:0,gk:0};// camera & arm offsets from module F (breathing, sway, landing dip, strafe tilt)
function updVisuals(dt){
 if(builtTool!==S.tool)buildTool();
 const id=S.tool,veh=id==='sweeper',on=act.t>=0;
 P.crouch=0;
 const eye=veh?2.45:1.65,mv=P.spd>.6&&P.onGround;P.bob=lerp(P.bob,mv?1:0,Math.min(1,dt*8));
 const bobY=Math.sin(P.walk*3.9)*.04*P.bob*(veh?.3:1),bobX=Math.cos(P.walk*1.95)*.025*P.bob;
 if(FCAM.f)FCAM.f(dt);camera.position.set(P.x+Math.cos(P.yaw)*bobX+FCAM.cx,P.y+eye+bobY+FCAM.cy,P.z-Math.sin(P.yaw)*bobX+FCAM.cz);camera.rotation.set(P.pitch+FCAM.rx,P.yaw+FCAM.ry,FCAM.rz);camera.updateMatrixWorld();
 {const hn=clamp(.06+(camera.position.y-hAt(P.x,P.z)-1.6)*.012,.06,1.2);if(Math.abs(hn-camera.near)>camera.near*.08){camera.near=hn;camera.updateProjectionMatrix();}}// near plane grows with height: depth precision for flying, close-up detail on foot
 rig.position.set(P.x+FCAM.gx,P.y+bobY*.5+FCAM.gy,P.z+FCAM.gz);rig.rotation.set(FCAM.gp,P.yaw+FCAM.gr,FCAM.gk);rig.updateMatrixWorld();
 if(on)act.A=toLocal(act.Aw[0],act.Aw[1],act.Aw[2]);
 poseRig(dt);
 const aim=aimPoint(),R=radius(),ready=cdT<=0,full=bag.n>=cap();
 reachRing.position.set(aim[0],aim[1]+.075,aim[2]);reachRing.scale.set(R*2,R*2,1);reachRing.rotation.z+=dt*.5;
 if(frenzy>0)reachRing.material.color.setHSL((time*.6)%1,.9,.6);else reachRing.material.color.set(full?0xff5a6e:ready?0xffffff:0x9aa6b2);reachRing.material.opacity=full||ready?.85:.35;
 const zr=zoneR(),actv=bag.n>0;station.ring.scale.set(zr*2,zr*2,1);station.ring.rotation.z+=dt*.3;station.ring.material.color.copy(actv?lin('#3ee89a'):lin('#ffffff'));station.ring.material.opacity=actv?.7+.25*Math.sin(time*6):.45;
 station.emblem.rotation.y+=dt*.9;if(cloudMat)cloudMat.uniforms.off.value.set(time*.0035,time*.0012);M_WATER.normalMap.offset.set(time*.02,time*.015);
 sun.position.set(P.x+sunDir.x*90,sunDir.y*90,P.z+sunDir.z*90);sun.target.position.set(P.x,0,P.z);sun.target.updateMatrixWorld();
 if(AC&&motorGain){const mg=(id==='backvac'||id==='megavac')?.02:veh?.045:id==='blower'?.018:0;motorGain.gain.setTargetAtTime(S.mute?0:mg*(on?2:1),AC.currentTime,.08);motorOsc.frequency.setTargetAtTime((veh?55:id==='blower'?140:95)*(on?1.35:1),AC.currentTime,.08);}
 _pmat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_frus.setFromProjectionMatrix(_pmat);const LD2=LODD*LODD;
 for(const m of MLIST){const live=m.live>0,dx=Math.max(m.x0-P.x,0,P.x-m.x1),dz=Math.max(m.z0-P.z,0,P.z-m.z1),near=dx*dx+dz*dz<LD2;m.im.visible=live&&near;m.imL.visible=live&&!near;
  if(!live||!(m.dirty||m.cdirty)||!_frus.intersectsSphere(m.bs))continue;
  if(m.dirty){const a=m.im.instanceMatrix;a.updateRange.offset=m.lo*16;a.updateRange.count=(m.hi-m.lo+1)*16;a.needsUpdate=true;m.dirty=false;m.lo=1e9;m.hi=-1;}
  if(m.cdirty){const c=m.im.instanceColor,o=m.clo,n=m.chi-m.clo+1;if(c){c.updateRange.offset=o*3;c.updateRange.count=n*3;c.needsUpdate=true;}if(m.uv){m.uv.updateRange.offset=o*2;m.uv.updateRange.count=n*2;m.uv.needsUpdate=true;}m.cdirty=false;m.clo=1e9;m.chi=-1;}}
 for(const V of VIS)if(V.dirty){V.im.instanceMatrix.needsUpdate=true;V.dirty=false;}
 const n=parts.length;for(let q=0;q<n;q++){const p=parts[q];pPos[q*3]=p.x;pPos[q*3+1]=p.y;pPos[q*3+2]=p.z;pCol[q*3]=p.r;pCol[q*3+1]=p.g;pCol[q*3+2]=p.b;const uu=p.life/p.max;pSize[q]=p.tw?p.size*(.4+.6*Math.sin(PI*uu)):p.size*(1.4-uu*.4);pAlpha[q]=p.tw?Math.min(1,uu*2):uu*.9;}
 pGeo.setDrawRange(0,n);for(const k of['position','pcol','psize','palpha'])pGeo.attributes[k].needsUpdate=true;
 fire('visuals',dt);}
function updTexts(dt){for(let q=FT.length-1;q>=0;q--){const t=FT[q];t.life-=dt;t.y+=dt*1.2;if(t.life<=0){t.e.style.display='none';FTpool.push(t.e);FT.splice(q,1);continue;}const[x,y,z]=w2s(t.x,t.y,t.z);if(z>1){t.e.style.opacity=0;continue;}const uu=t.life/t.max,sc=uu>.85?1+(uu-.85)*3:1;t.e.style.opacity=Math.min(1,uu*2.5);t.e.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%) scale(${sc})`;}
 const se=$('streak');if(streak.v>0){const[x,y,z]=w2s(ST.x,9.6,ST.z);se.style.display=z>1?'none':'block';se.textContent='+'+fmt(streak.v);se.style.opacity=Math.min(1,streak.t*2);se.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%) scale(${streak.s})`;}else se.style.display='none';}

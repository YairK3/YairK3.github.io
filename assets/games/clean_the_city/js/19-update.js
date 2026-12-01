/* ===================== update ===================== */
const _aimD=new THREE.Vector3();
function aimPoint(){const id=S.tool;if(id==='sweeper'){const f=fwd(),x=P.x+f[0]*2.6,z=P.z+f[1]*2.6;return[x,hAt(x,z),z,false];}
 camera.getWorldDirection(_aimD);const o=camera.position,maxD=reachD(),minD=id==='megavac'?1.7:id==='hands'?.55:.75;let hx,hz;
 if(_aimD.y<-.03){const t=(o.y-(P.y+.03))/(-_aimD.y);hx=o.x+_aimD.x*t;hz=o.z+_aimD.z*t;}else{hx=o.x+_aimD.x*1e3;hz=o.z+_aimD.z*1e3;}
 let dx=hx-P.x,dz=hz-P.z;const d=Math.hypot(dx,dz);let far=false;if(d>maxD){dx*=maxD/d;dz*=maxD/d;far=true;}else if(d<minD){if(d<.01){const f=fwd();dx=f[0]*minD;dz=f[1]*minD;}else{dx*=minD/d;dz*=minD/d;}}
 let x=P.x+dx,z=P.z+dz;if(!cellFree(x,z)){for(let k=1;k<=8;k++){const t=1-k/9,xx=P.x+dx*t,zz=P.z+dz*t;if(cellFree(xx,zz)){x=xx;z=zz;break;}}}
 return[x,hAt(x,z),z,far];}
function startAction(){const id=S.tool,a=aimPoint(),cd=cooldown();cdT=cd;lastCd=cd;act.t=0;act.dur=clamp(cd*.7,.26,.46);act.pickAt={hands:.24,grabber:.28,broom:.3,rake:.32,blower:.18,backvac:.2,megavac:.26,sweeper:.1}[id];act.Aw=[a[0],a[1],a[2]];act.picked=false;act.start=time;act.stroke=null;rig.updateMatrixWorld();act.A=toLocal(a[0],a[1],a[2]);sfx.act(id);}
function seqFor(id){switch(id){case'hands':return{seq:[()=>MK.hand,()=>MK.bag],hold:true};case'grabber':return{seq:[()=>MK.tip,()=>MK.bag],hold:true};
 case'broom':case'rake':{const se=act.stroke?toWorld(act.stroke,new THREE.Vector3()):new THREE.Vector3(...act.Aw);se.y=act.Aw[1]+.03;return{seq:[()=>se,()=>MK.bag],slide:true};}
 case'blower':return{seq:[()=>MK.bag]};default:return{seq:[()=>MK.noz]};}}
function doPick(){const id=S.tool,[cx,cy,cz]=act.Aw,R=radius();let space=cap()-bag.n-P.incoming;
 burst(cx,cy+.05,cz,id==='hands'||id==='grabber'?4:10,DUST,1.2,.14,.6,3,.6);
 if(space<=0){query(cx,cz,R,i=>{if(salive[i]!==1)return;const dx=sx[i]+sox[i]-cx,dz=sz[i]+soz[i]-cz,d=Math.hypot(dx,dz);if(d>R)return;const k=(R-d)/R*.5+.1,nx=sox[i]+dx/(d||1)*k,nz=soz[i]+dz/(d||1)*k;if(nx*nx+nz*nz<MAXD*MAXD&&cellFree(sx[i]+nx,sz[i]+nz)){sox[i]=nx;soz[i]=nz;restSlot(i);}});sfx.full();ftext(cx,cy+.9,cz,'BAG FULL!','#ff8fa3',24,1.1);return;}
 const cand=[];query(cx,cz,R,i=>{if(salive[i]!==1)return;const dx=sx[i]+sox[i]-cx,dz=sz[i]+soz[i]-cz,d2=dx*dx+dz*dz;if(d2<=R*R)cand.push(i,d2);});
 const n0=cand.length/2,idx=[];for(let q=0;q<n0;q++)idx.push(q);idx.sort((a,b)=>cand[a*2+1]-cand[b*2+1]);const n=Math.min(n0,grabN(),space);
 const plan=seqFor(id),rel=act.start+.55*act.dur,vac=id==='backvac'||id==='megavac'||id==='sweeper';
 for(let q=0;q<n;q++){const i=cand[idx[q]*2],d=Math.sqrt(cand[idx[q]*2+1]);startFly(i,P,plan.seq,{hold:plan.hold,ldur:plan.hold?.1:0,release:rel,slide:plan.slide,delay:vac?d*.07+q*.003:q*.006,hop:plan.hold?.22:vac?.15:.4,sp:plan.slide?2:3});}
 if(n===0)sfx.whiff();else sfx.grab(n);fire('pick',n,cx,cz,R,id);
 if(id==='blower'){const f=fwd();for(let q=0;q<26;q++)addP(MK.tip.x,MK.tip.y,MK.tip.z,(cx-MK.tip.x)*rnd(1.5,2.6)+rnd(-.6,.6),rnd(-.4,.3),(cz-MK.tip.z)*rnd(1.5,2.6)+rnd(-.6,.6),.35,.05,'#ffffff',0,0);void f;}
 if(vac)for(let q=0;q<30;q++){const an=Math.random()*TAU,rr=R*rnd(.6,1.1);addP(cx+Math.cos(an)*rr,cy+.12,cz+Math.sin(an)*rr,-Math.cos(an)*rr*2.4,.4,-Math.sin(an)*rr*2.4,.4,.06,q%2?'#ffffff':'#d0ecff',0,0);}
 if(id==='broom'||id==='rake')for(let q=0;q<14;q++)addP(cx+rnd(-R,R)*.6,cy+.08,cz+rnd(-R,R)*.6,rnd(-.8,.8),rnd(.3,.9),rnd(-.8,.8),.9,rnd(.15,.32),DUST[q%3],0,0);}
const DUST=['#b8a684','#c9b994','#a89878'];
function update(dt){
 time+=dt;S.play=(S.play||0)+dt;
 if(frenzy>0){frenzy-=dt;if(frenzy<=0){frenzy=0;toast('Frenzy over! Charge it up again');}}
 if(keys.ArrowLeft)P.yaw+=dt*2.2;if(keys.ArrowRight)P.yaw-=dt*2.2;if(keys.ArrowUp)P.pitch=clamp(P.pitch+dt*1.5,-1.45,1.2);if(keys.ArrowDown)P.pitch=clamp(P.pitch-dt*1.5,-1.45,1.2);
 const f=fwd(),rt=[Math.cos(P.yaw),-Math.sin(P.yaw)];let mx=0,mz=0;
 if(keys.KeyW){mx+=f[0];mz+=f[1];}if(keys.KeyS){mx-=f[0];mz-=f[1];}if(keys.KeyD){mx+=rt[0];mz+=rt[1];}if(keys.KeyA){mx-=rt[0];mz-=rt[1];}
 const ml=Math.hypot(mx,mz);if(ml>0){mx/=ml;mz/=ml;}
 const sprint=(keys.ShiftLeft||keys.ShiftRight)&&ml>0?1.5:1;const sp=speedOf()*sprint;const k=1-Math.exp(-dt*(P.onGround?10:3));P.vx=lerp(P.vx,mx*sp,k);P.vz=lerp(P.vz,mz*sp,k);
 if(DEV.fly&&DEV.flyStep)DEV.flyStep(dt);else{
 movePlayer(P.vx*dt,P.vz*dt,S.tool==='sweeper'?1.15:P_R);P.spd=Math.hypot(P.vx,P.vz);
 const gh=groundAt(P.x,P.z,S.tool==='sweeper'?0:P_R,P.y);P.vy-=15*dt;P.y+=P.vy*dt;if(P.y<=gh){if(!P.onGround&&P.vy<-3)sfx.step();P.y=gh;P.vy=0;P.onGround=true;}else if(P.y-gh>.02&&P.vy<0)P.onGround=false;if(P.onGround&&P.y<gh+.2)P.y=lerp(P.y,gh,Math.min(1,dt*20));}
 if(P.onGround&&P.spd>.5){P.walk+=P.spd*dt;const ph=Math.floor(P.walk/1.6);if(ph!==stepPhase){stepPhase=ph;if(S.tool!=='sweeper')sfx.step();}}
 // click to clean
 cdT=Math.max(0,cdT-dt);passT=Math.max(0,passT-dt);
 if(cdT<=0&&(actQ||(lmb&&lv('steady')))){actQ=false;startAction();}
 if(act.t>=0){act.t+=dt/act.dur;if(!act.picked&&act.t>=act.pickAt){act.picked=true;doPick();}if(act.t>=1)act.t=-1;}
 if(comboT>0)comboT-=dt;else combo=0;
 // dumping at the recycling center
 const inZone=Math.hypot(P.x-ST.x,P.z-ST.z)<zoneR();
 if(inZone&&bag.n>0){if(!dumpStarted){dumpStarted=true;fullDump=bag.n>=cap();}dumpLinger=.5;autoT=0;
  if(dumpAmt>.55){P.sellT-=dt;const iv=.035/(1+lv('magnet')*.15);while(P.sellT<=0&&bag.n>0){P.sellT+=iv;const kk=Math.max(1,Math.ceil(bag.n/30)),v=bag.val*kk/bag.n;bag.n-=kk;bag.val-=v;if(bag.n<=0){bag.n=0;bag.val=0;if(fullDump&&lv('full'))ftext(ST.x,6.2,ST.z,'Full load +'+(8*lv('full'))+'%','#ffe066',24,1.4);}const bonus=sellMult()*(fullDump?1+.08*lv('full'):1);launchFly(MK.dump.x+rnd(-.05,.05),MK.dump.y,MK.dump.z+rnd(-.05,.05),v*bonus,'sell',bag.types.length?bag.types[Math.floor(Math.random()*bag.types.length)]:undefined);}
   if(!S.firstSell){S.firstSell=1;toast('💰 Nice! Press E to open the shop and buy a better tool');}}}
 else P.sellT=0;
 dumpLinger=Math.max(0,dumpLinger-dt);dumping=inZone&&(bag.n>0||dumpLinger>0);if(bag.n===0&&dumpLinger<=0)dumpStarted=false;
 if(S.shipT>0)S.shipT=Math.max(0,S.shipT-dt);
 if(lv('autosell')&&bag.n>=cap()&&!inZone&&S.shipT<=0){autoT+=dt;if(autoT>.7){autoT=0;S.shipT=shipCd(lv('autosell'));const v=bag.val*shipVal(lv('autosell'))*sellMult();addCoins(v);ftext(P.x+f[0]*2.5,P.y+1.6,P.z+f[1]*2.5,'📦 Shipped +'+fmt(v),'#ffe066',22,1.4);for(let q=0;q<14;q++)shipFly();coinFly(P.x+f[0]*2,P.y+1.4,P.z+f[1]*2,8);sfx.whoosh();bag.n=0;bag.val=0;}}
 // flying trash
 for(let q=flying.length-1;q>=0;q--){const fl=flying[q];if(fl.delay>0){fl.delay-=dt;continue;}
  const tg=fl.seq[fl.k](),last=fl.k===fl.seq.length-1;
  if(fl.stuck){if(time>=fl.release){fl.stuck=false;fl.k++;fl.u=0;fl.lx=fl.x;fl.ly=fl.y;fl.lz=fl.z;fl.sp=2;continue;}fl.x=tg.x+fl.off[0];fl.y=tg.y+fl.off[1];fl.z=tg.z+fl.off[2];wm(fl.i,fl.x,fl.y,fl.z,syaw[fl.i]+fl.spin,stilt[fl.i]+.6,ssc[fl.i]*.62);continue;}
  const slideLeg=fl.slide&&fl.k===0,ld=Math.max(.05,Math.hypot(tg.x-fl.lx,tg.y-fl.ly,tg.z-fl.lz));if(fl.ldur)fl.u=Math.min(1,fl.u+dt/fl.ldur);else{fl.sp+=dt*(slideLeg?10:40);fl.u=Math.min(1,fl.u+fl.sp*dt/ld);}const e=fl.u*(2-fl.u);
  fl.x=fl.lx+(tg.x-fl.lx)*e;fl.z=fl.lz+(tg.z-fl.lz)*e;fl.y=fl.ly+(tg.y-fl.ly)*e+(slideLeg?0:Math.sin(PI*fl.u)*fl.hop);fl.spin+=dt*(slideLeg?4:12);
  if(fl.u>=1){if(!last){if(fl.hold&&time<fl.release){fl.stuck=true;continue;}fl.k++;fl.u=0;fl.lx=fl.x;fl.ly=fl.y;fl.lz=fl.z;fl.sp=2;continue;}
   flying.splice(q,1);const i=fl.i;salive[i]=0;hideSlot(i);pushDead(i);collect(i,fl.owner);continue;}
  const s=ssc[fl.i]*(last?(fl.k>0||!fl.hold?1-.7*fl.u:1):(fl.hold?lerp(1,.62,fl.u):1));wm(fl.i,fl.x,fl.y,fl.z,syaw[fl.i]+fl.spin,stilt[fl.i]+fl.spin*.3,Math.max(.01,s));}
 if(goldSet.size){let c=0;for(const i of goldSet){if(Math.abs(sx[i]-P.x)<30&&Math.abs(sz[i]-P.z)<30&&Math.random()<dt*5)addP(sx[i]+rnd(-.15,.15),sy[i]+.2,sz[i]+rnd(-.15,.15),0,rnd(.4,.9),0,.8,.09,'#fff3a3',0,1);if(++c>400)break;}}
 // last pieces helper
 listT-=dt;if(listT<=0){listT=.5;if(aliveN<1500){aliveList.length=0;let best=-1,bd=1e9;for(let i=0;i<NS;i++)if(salive[i]===1){aliveList.push(i);const d2=(sx[i]-P.x)**2+(sz[i]-P.z)**2;if(d2<bd){bd=d2;best=i;}}nearestT=best;}else{aliveList.length=0;nearestT=-1;}}
 if(aliveN<1500&&aliveList.length&&Math.random()<dt*20){const i=aliveList[Math.floor(Math.random()*aliveList.length)];if(salive[i]===1&&Math.abs(sx[i]-P.x)<25&&Math.abs(sz[i]-P.z)<25)addP(sx[i],sy[i]+.25,sz[i],0,rnd(.5,1),0,1,.12,'#9ff0c8',0,1);}
 for(const r of robots)updBot(r,dt,false);for(const r of drones)updBot(r,dt,true);updTrucks(dt);
 // sell flyers
 for(let q=flyers.length-1;q>=0;q--){const fl=flyers[q];fl.t+=dt/fl.dur;fl.spin+=dt*10;const V=VIS[fl.ti];
  if(fl.t>=1){flyers.splice(q,1);V.im.setMatrixAt(fl.k,new THREE.Matrix4().makeScale(0,0,0));V.dirty=true;if(fl.kind==='ship')continue;addCoins(fl.v,fl.kind==='robot');fire('sell',fl.v,fl.kind);station.bounce[fl.bi]=1;burst(fl.x1,fl.y1+.2,fl.z1,4,['#ffe066','#ffffff','#9ff0c8'],1.6,.1,.45,3);
   if(fl.kind==='sell'){streak.v+=fl.v;streak.t=1.8;streak.s=1.3;streak.n++;sfx.coin(streak.n);coinFly(fl.x1,fl.y1,fl.z1,1);}else{station.atv+=fl.v;station.at=1.4;}continue;}
  const e=fl.t,x=lerp(fl.x0,fl.x1,e),y=lerp(fl.y0,fl.y1,e)+(fl.kind==='ship'?0:Math.sin(PI*e)*2.2),z=lerp(fl.z0,fl.z1,e),s=fl.sc*(fl.kind==='ship'?1-e*.4:1-e*.3);
  dm.position.set(x,y,z);dm.rotation.set(fl.spin,fl.spin*.7,0);dm.scale.setScalar(s);dm.updateMatrix();V.im.setMatrixAt(fl.k,dm.matrix);V.dirty=true;}
 streak.t-=dt;if(streak.t<=0){streak.v=0;streak.n=0;}streak.s=lerp(streak.s,1,Math.min(1,dt*10));
 for(let b=0;b<3;b++){if(station.bounce[b]>0){station.bounce[b]=Math.max(0,station.bounce[b]-dt*4);const bb=station.bounce[b];station.bins[b].scale.set(1+bb*.1,1-bb*.15+Math.sin(bb*PI*3)*bb*.12,1+bb*.1);station.lid[b].rotation.x=-bb*.9;station.lid[b].position.z=-bb*.4;}}
 if(station.at>0){station.at-=dt;if(station.at<=0){if(station.atv>0&&Math.hypot(ST.x-P.x,ST.z-P.z)<45)ftext(ST.x,6.5,ST.z,'🤖 +'+fmt(station.atv),'#9ff0c8',20,1.3);station.atv=0;}}
 if(fountainSpray&&Math.random()<dt*40){const fz=fountainSpray;addP(fz.x+rnd(-.15,.15),CURB+2.6,fz.z+rnd(-.15,.15),rnd(-.9,.9),rnd(2.4,3.4),rnd(-.9,.9),1,.08,'#d4f1ff',7,0);}
 for(let q=parts.length-1;q>=0;q--){const p=parts[q];p.life-=dt;if(p.life<=0){parts[q]=parts[parts.length-1];parts.pop();continue;}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=p.gr*dt;const dr=1-dt*1.8;p.vx*=dr;p.vz*=dr;if(p.y<.02&&p.gr>0){p.y=.02;p.vy*=-.3;}}
 bucketT+=dt;if(bucketT>=1){bucketT-=1;autoBuckets.push(autoAcc);itemBuckets.push(autoItems);autoAcc=0;autoItems=0;if(autoBuckets.length>30){autoBuckets.shift();itemBuckets.shift();}autoRate=autoBuckets.reduce((a,b)=>a+b,0)/autoBuckets.length;itemRate=itemBuckets.reduce((a,b)=>a+b,0)/itemBuckets.length;}
 // milestones and the win
 while(S.ms<MS.length&&cleanPct()>=MS[S.ms].p){const m=MS[S.ms];S.ms++;addCoins(m.g);sfx.big();toast(`🏅 ${Math.round(m.p*100)}% clean! City grant +$${fmt(m.g)}`);for(let q=0;q<20;q++)fcoins.push({sx:W/2+rnd(-60,60),sy:80,t:-q*.04,dur:rnd(.5,.8),cx:rnd(0,W/2),cy:rnd(100,260)});burst(P.x+f[0]*3,P.y+2.5,P.z+f[1]*3,70,['#ffd23f','#3ad59f','#4facfe','#ff5f6d','#ffffff'],4,.15,1.4,4,4);save();}
 if(!S.won&&aliveN===0&&flying.length===0){S.won=1;save();showWin();}
 fire('update',dt);}
// robots: claims are released whenever a target is dropped; stuck robots detour, skip unreachable trash for a while, and step out of obstacles
function botFree(r){if(r.tgt>=0){if(sclaim[r.tgt]===r.id)sclaim[r.tgt]=0;r.tgt=-1;}}
function botAvoid(r,i){return r.av&&time<r.av.t&&(sx[i]+sox[i]-r.av.x)**2+(sz[i]+soz[i]-r.av.z)**2<2.25;}
function botEscape(r){for(let d=.25;d<=3;d+=.25)for(let a=0;a<16;a++){const x=r.x+Math.cos(a/16*TAU)*d,z=r.z+Math.sin(a/16*TAU)*d;if(!blocked(x,z,BOT_R)){r.x=x;r.z=z;return true;}}return false;}
function botUnstick(r,tx,tz,dt){r.sT+=dt;if(r.sT<1)return;const moved=Math.hypot(r.x-r.sx,r.z-r.sz);r.sT=0;r.sx=r.x;r.sz=r.z;
 if(blocked(r.x,r.z,BOT_R)){botEscape(r);r.stk=0;return;}
 if(tx===null||moved>.35){r.stk=0;return;}
 r.stk=(r.stk||0)+1;
 if(r.mode!=='ret'&&r.tgt>=0&&r.stk>=2){r.av={x:tx,z:tz,t:time+12};botFree(r);r.stk=0;return;}
 r.detA=Math.atan2(tz-r.z,tx-r.x)+(r.stk%2?1:-1)*PI/2*(1+.3*Math.random());r.detT=.6+.3*r.stk;
 if(r.stk>=4){let best=null,bd=Math.hypot(tx-r.x,tz-r.z);for(let d=.5;d<=2.5;d+=.5)for(let k=0;k<12;k++){const x=r.x+Math.cos(k/12*TAU)*d,z=r.z+Math.sin(k/12*TAU)*d;if(blocked(x,z,BOT_R))continue;const dd=Math.hypot(tx-x,tz-z);if(dd<bd-.3){bd=dd;best=[x,z];}}
  if(best){r.x=best[0];r.z=best[1];r.sx=r.x;r.sz=r.z;}r.stk=0;r.detT=0;}}
function updBot(r,dt,fly){const spd=(fly?7:3.2)*rMul(),capR=rcapAt(lv('rcap'))*(fly?3:1),rad=fly?1.6:.85,rate=(fly?9:3.2)*rArm();r.blink+=dt;
 if(r.mode!=='ret'&&(r.n+r.incoming>=capR||(aliveN===0&&r.n>0&&r.incoming===0))){r.mode='ret';botFree(r);}let tx=null,tz=null;
 if(r.mode==='ret'&&r.incoming>0){if((r.inT=(r.inT||0)+dt)>3){r.inT=0;let n=0;for(const f of flying)if(f.owner===r)n++;r.incoming=n;}}else r.inT=0;
 if(r.mode==='ret'){const dist=Math.hypot(r.x-ST.x,r.z-ST.z);
  if(dist<zoneR()*.8&&r.incoming===0){if(r.n>0){const n=Math.min(r.n,6);for(let q=0;q<n;q++)launchFly(r.x,r.fy,r.z,r.val/n*sellMult(),'robot');}r.n=0;r.val=0;r.mode='seek';botFree(r);}
  else if(fly){tx=ST.x;tz=ST.z;}else{const c=Math.floor(r.x/CS),rw=Math.floor(r.z/CS);let best=FF[rw*GW+c],bi=-1;for(let oy=-2;oy<=2;oy++)for(let ox=-2;ox<=2;ox++){if(!ox&&!oy)continue;const cc=c+ox,rr=rw+oy;if(cc<0||rr<0||cc>=GW||rr>=GH)continue;const v=FF[rr*GW+cc];if(v<best){best=v;bi=rr*GW+cc;}}if(bi>=0){tx=((bi%GW)+.5)*CS;tz=(((bi/GW)|0)+.5)*CS;}else{tx=ST.x;tz=ST.z;}}}
 else{if(r.tgt>=0&&(salive[r.tgt]!==1||sclaim[r.tgt]!==r.id))r.tgt=-1;r.think-=dt;
  if(r.tgt<0&&r.think<=0&&aliveN>0){r.think=.35+Math.random()*.3;let best=-1,bd=1e9;query(r.x,r.z,5,i=>{if(salive[i]!==1||sclaim[i]||botAvoid(r,i))return;const d2=(sx[i]-r.x)**2+(sz[i]-r.z)**2;if(d2<bd){bd=d2;best=i;}});
   if(best<0){const mc0=Math.floor(r.x/MC),mr0=Math.floor(r.z/MC);let found=-1;for(let ring=1;ring<36&&found<0;ring++){let bd2=1e9;for(let dy=-ring;dy<=ring;dy++)for(let dx=-ring;dx<=ring;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==ring)continue;const a=mc0+dx,b=mr0+dy;if(a<0||b<0||a>=MCW||b>=MCH)continue;const kk=b*MCW+a;if(mcAlive[kk]>0){const d2=dx*dx+dy*dy;if(d2<bd2){bd2=d2;found=kk;}}}}
    if(found>=0){const gx=(found%MCW+.5)*MC,gz=(Math.floor(found/MCW)+.5)*MC;query(gx,gz,2.5,i=>{if(salive[i]!==1||sclaim[i]||botAvoid(r,i))return;const d2=(sx[i]-r.x)**2+(sz[i]-r.z)**2;if(d2<bd){bd=d2;best=i;}});}}
   if(best>=0){sclaim[best]=r.id;r.tgt=best;}}
  if(r.tgt>=0){tx=sx[r.tgt]+sox[r.tgt];tz=sz[r.tgt]+soz[r.tgt];}}
 if(tx!==null){let dx=tx-r.x,dz=tz-r.z;const d=Math.hypot(dx,dz)||1,mv=Math.min(d,spd*dt);dx/=d;dz/=d;if(!fly&&r.detT>0){r.detT-=dt;dx=Math.cos(r.detA);dz=Math.sin(r.detA);}if(fly){r.x=clamp(r.x+dx*mv,1,MW-1);r.z=clamp(r.z+dz*mv,1,MD-1);}else moveEnt(r,dx*mv,dz*mv,BOT_R);r.ang=angLerp(r.ang,Math.atan2(dx,dz),dt*8);}
 if(!fly)botUnstick(r,tx,tz,dt);
 const gy=fly?4.2:hAt(r.x,r.z);r.tv.set(r.x,gy+(fly?0:.45),r.z);
 r.acc=Math.min(r.acc+rate*dt,rate*.3+1);let space=capR-r.n-r.incoming;if(space>0&&r.acc>=1){query(r.x,r.z,rad,i=>{if(r.acc<1||space<=0||salive[i]!==1||(sclaim[i]&&sclaim[i]!==r.id))return;const dx=sx[i]+sox[i]-r.x,dz=sz[i]+soz[i]-r.z;if(dx*dx+dz*dz<rad*rad){startFly(i,r,[()=>r.tv],{hop:fly?.2:.25});space--;r.acc-=1;}});}
 const fill=Math.min(1,r.n/capR);
 if(fly){r.g.position.set(r.x,0,r.z);r.top.position.y=4.2+Math.sin(time*3+r.bob)*.2;r.top.rotation.y=r.ang;for(const q of r.rot)q.rotation.y+=dt*40;r.basket.scale.set(.42,.1+.35*fill,.42);r.beam.material.opacity=.08+.06*Math.sin(time*8);}
 else{r.g.position.set(r.x,gy,r.z);r.g.rotation.y=r.ang+PI;for(const b of r.br)b.rotation.y+=dt*20;r.domeM.color.setRGB(lerp(.04,1,fill),lerp(.5,.65,fill),lerp(.95,.05,fill));r.led.visible=(r.blink%1.2)>.15;}}
function updTrucks(dt){if(!trucks.length)return;const pts=[[RX[0],RZ[0]],[RX[1],RZ[0]],[RX[1],RZ[1]],[RX[0],RZ[1]]],segs=[];let per=0;for(let i=0;i<4;i++){const a=pts[i],b=pts[(i+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]);segs.push({a,b,l});per+=l;}
 for(const t of trucks){t.s=(t.s+dt*5*(1+.05*lv('rspd')))%per;let s=t.s;for(const g of segs){if(s<=g.l){const u=s/g.l;t.x=lerp(g.a[0],g.b[0],u);t.z=lerp(g.a[1],g.b[1],u);t.ang=angLerp(t.ang,Math.atan2(g.b[0]-g.a[0],g.b[1]-g.a[1]),dt*4);break;}s-=g.l;}
  t.tv.set(t.x,1.6,t.z);t.pacc=Math.min(t.pacc+40*rArm()*dt,20);query(t.x,t.z,2.8,i=>{if(t.pacc<1||salive[i]!==1)return;const dx=sx[i]+sox[i]-t.x,dz=sz[i]+soz[i]-t.z;if(dx*dx+dz*dz<2.8*2.8){startFly(i,t,[()=>t.tv],{hop:.6});t.pacc-=1;}});
  t.accT+=dt;if(t.accT>1.3){t.accT=0;if(t.acc>0){if(Math.hypot(t.x-P.x,t.z-P.z)<28)ftext(t.x,4,t.z,'🚛 +'+fmt(t.acc),'#9ff0c8',18,1.1);t.acc=0;}}
  t.g.position.set(t.x,0,t.z);t.g.rotation.y=t.ang;for(const b of t.br)b.rotation.y+=dt*15;t.beacon.visible=Math.sin(time*9)>0;}}

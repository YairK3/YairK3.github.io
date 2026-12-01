/* ===================== MODULE C: new mechanics & tools ===================== */
// Module C: perfect-timing clicks, right-click tool abilities, gadgets (G / Q), tool hotbar (1-8, wheel), prestige.
// Wraps startAction / doPick / showWin / drawIcon and drives the C_MUL multipliers declared in the state section.
(()=>{
/* ---------- icons ---------- */
const cIco={
 c_scoop(g){g.fillStyle='#ffd23f';g.fillRect(-10,-15,6,6);g.fillStyle='#4facfe';g.save();g.translate(3,-12);g.rotate(.6);g.fillRect(-3,-3,6,6);g.restore();g.fillStyle='#e63946';circ(g,10,-7,3);g.fill();
  g.fillStyle='#f4a261';g.beginPath();g.moveTo(-15,-3);g.quadraticCurveTo(-15,14,0,14);g.quadraticCurveTo(15,14,15,-3);g.lineTo(10,-3);g.quadraticCurveTo(9,8,0,8);g.quadraticCurveTo(-9,8,-10,-3);g.closePath();g.fill();g.fillStyle='#ff7b00';g.fillRect(-16,-5,7,3);g.fillRect(9,-5,7,3);},
 c_sweep(g){g.strokeStyle='#4facfe';g.lineWidth=2.5;g.beginPath();g.arc(0,9,15,PI*1.18,PI*1.85);g.stroke();g.fillStyle='#4facfe';g.beginPath();g.moveTo(-16,-1);g.lineTo(-9,-3);g.lineTo(-13,5);g.closePath();g.fill();
  g.save();g.translate(3,2);g.rotate(.5);g.strokeStyle='#8d5a2b';g.lineWidth=2.5;g.beginPath();g.moveTo(0,-12);g.lineTo(0,4);g.stroke();g.fillStyle='#e9c46a';g.beginPath();g.moveTo(-5,3);g.lineTo(5,3);g.lineTo(8,13);g.lineTo(-8,13);g.closePath();g.fill();g.fillStyle='#d62828';g.fillRect(-5,2,10,3);g.restore();},
 c_blast(g){g.fillStyle='rgba(142,202,230,.55)';g.beginPath();g.moveTo(-2,-2);g.lineTo(16,-13);g.lineTo(16,9);g.closePath();g.fill();g.fillStyle='#f77f00';rrect(g,-16,-8,11,13,3);g.fill();g.fillStyle='#495057';g.fillRect(-6,-4,8,4);
  g.fillStyle='#a47148';g.beginPath();g.moveTo(4,14);g.lineTo(9,7);g.lineTo(14,14);g.closePath();g.fill();g.fillStyle='#e63946';g.fillRect(7,10,3,3);g.fillStyle='#ffd23f';g.fillRect(10,11,3,3);g.strokeStyle='#ffffff';g.lineWidth=1.6;for(let q=0;q<3;q++){g.beginPath();g.moveTo(4,-6+q*3.5);g.lineTo(12,-10+q*5);g.stroke();}},
 c_beam(g){const gr=g.createLinearGradient(-6,0,16,0);gr.addColorStop(0,'rgba(110,195,255,.95)');gr.addColorStop(1,'rgba(110,195,255,.15)');g.fillStyle=gr;g.beginPath();g.moveTo(-6,-3);g.lineTo(16,-13);g.lineTo(16,13);g.lineTo(-6,3);g.closePath();g.fill();
  g.fillStyle='#343a40';rrect(g,-14,-4,10,8,2);g.fill();g.fillStyle='#e63946';g.fillRect(-17,-5,4,10);g.strokeStyle='#ffffff';g.lineWidth=1.8;for(const y of[-6,0,6]){const yy=y*.45;g.beginPath();g.moveTo(13,y);g.lineTo(2,yy);g.moveTo(2,yy);g.lineTo(5.5,yy-2.5);g.moveTo(2,yy);g.lineTo(5.5,yy+2.5);g.stroke();}},
 c_turbo(g){g.strokeStyle='#ff9f1c';g.lineWidth=2.5;for(const[y,l] of[[-6,8],[0,12],[6,8]]){g.beginPath();g.moveTo(-17,y);g.lineTo(-17+l,y);g.stroke();}g.fillStyle='#ffb703';rrect(g,-5,-9,20,16,4);g.fill();g.fillStyle='#fb8500';rrect(g,-5,-9,6,16,3);g.fill();g.fillStyle='#bde0fe';rrect(g,7,-6,6,7,2);g.fill();g.fillStyle='#212529';circ(g,1,9,3.5);g.fill();circ(g,11,9,3.5);g.fill();},
 c_mag(g){g.save();g.translate(-2,0);g.rotate(-.5);g.strokeStyle='#e63946';g.lineWidth=7;g.beginPath();g.arc(0,-2,8,PI,0);g.stroke();g.fillStyle='#e9edf1';g.fillRect(-11.5,-2,7,8);g.fillRect(4.5,-2,7,8);g.restore();
  g.strokeStyle='#ffd23f';g.lineWidth=2;for(const[a,b,c,d] of[[7,9,11,13],[11,4,15,6],[2,12,3,16]]){g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();}g.fillStyle='#4facfe';g.fillRect(12,11,4,4);g.fillStyle='#2ec27e';g.fillRect(5,15,3,3);},
 c_boost(g){g.fillStyle='#1d2b24';g.beginPath();g.ellipse(-3,4,11,10,0,0,TAU);g.fill();g.fillStyle='#f4d35e';g.fillRect(-5,-8,4,4);g.fillStyle='#3ee89a';g.beginPath();g.moveTo(11,-15);g.lineTo(17,-7);g.lineTo(13.5,-7);g.lineTo(13.5,1);g.lineTo(8.5,1);g.lineTo(8.5,-7);g.lineTo(5,-7);g.closePath();g.fill();
  g.fillStyle='#ffffff';g.font='800 10px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('×2',-3,5);},
 c_swarm(g){for(const[x,y,s] of[[-8,5,.8],[8,5,.8],[0,-3,1]]){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#3a3d40';rrect(g,-8,5,16,4,2);g.fill();g.fillStyle='#ffd23f';rrect(g,-7,-2,14,9,3);g.fill();g.fillStyle='#8fe3ff';g.beginPath();g.arc(0,-2,5.5,PI,0);g.fill();g.strokeStyle='#3a3d40';g.lineWidth=1.2;g.beginPath();g.moveTo(0,-7.5);g.lineTo(0,-10);g.stroke();g.fillStyle='#ff5f6d';circ(g,0,-11,1.8);g.fill();g.restore();}},
 c_rate(g){g.fillStyle='#2b2d42';rrect(g,-13,-8,24,16,3);g.fill();g.fillRect(11,-3.5,3,7);g.fillStyle='#3ee89a';rrect(g,-11,-6,8,12,2);g.fill();g.fillStyle='#9ad8ff';rrect(g,-2,-6,6,12,2);g.fill();
  g.fillStyle='#ffd23f';g.strokeStyle='#5a3a00';g.lineWidth=1;g.beginPath();g.moveTo(3,-15);g.lineTo(-5,0);g.lineTo(0,0);g.lineTo(-3,15);g.lineTo(7,-3);g.lineTo(2,-3);g.closePath();g.fill();g.stroke();},
 c_pow(g){g.fillStyle='#ff5f6d';g.beginPath();for(let q=0;q<16;q++){const a=q/16*TAU,r=q%2?7:15;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();g.fillStyle='#ffd23f';g.beginPath();for(let q=0;q<16;q++){const a=q/16*TAU+.2,r=q%2?4.5:9.5;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();
  g.fillStyle='#ffffff';g.beginPath();g.moveTo(0,-6);g.lineTo(5,1);g.lineTo(2,1);g.lineTo(2,6);g.lineTo(-2,6);g.lineTo(-2,1);g.lineTo(-5,1);g.closePath();g.fill();},
 c_win(g){g.lineWidth=4;g.strokeStyle='#d5ccbb';circ(g,0,0,11);g.stroke();g.strokeStyle='#ffd23f';g.beginPath();g.arc(0,0,11,-PI/2,PI*1.2);g.stroke();g.strokeStyle='#21c27a';g.lineWidth=5.5;g.beginPath();g.arc(0,0,11,PI*1.22,PI*1.5);g.stroke();
  g.strokeStyle='#21a368';g.lineWidth=3;g.beginPath();g.moveTo(-5,0);g.lineTo(-1,4);g.lineTo(6,-4);g.stroke();},
 c_belt(g){g.fillStyle='#8d5a2b';g.fillRect(-17,-4,34,7);g.fillStyle='#ffd23f';rrect(g,-4,-6,8,11,2);g.fill();g.fillStyle='#8d5a2b';g.fillRect(-2,-3,4,5);g.fillStyle='#a47148';rrect(g,-15,2,10,11,2);g.fill();rrect(g,5,2,10,11,2);g.fill();
  g.fillStyle='#e63946';g.fillRect(-13,5,6,4);g.fillStyle='#4facfe';g.fillRect(7,5,6,4);},
 c_city(g){g.fillStyle='#7cc4ff';g.fillRect(-15,-2,8,16);g.fillStyle='#ffb703';g.fillRect(-6,-9,9,23);g.fillStyle='#2ec27e';g.fillRect(4,-4,10,18);g.fillStyle='#fff7e8';
  for(const[x,y] of[[-13,1],[-13,7],[-4,-6],[-4,0],[0,-6],[0,0],[-4,6],[0,6],[6,0],[10,0],[6,6],[10,6]])g.fillRect(x,y,2.4,3);g.fillStyle='#c77dff';star(g,10,-11,3.2);}};
const _cIcon=drawIcon;drawIcon=function(g,k){const f=cIco[k];if(f)f(g);else _cIcon(g,k);};

/* ---------- save data & prestige ---------- */
const C_PKEY=KEY+'_prestige',C_KEEP=['sens','q','mute','firstSell','b'];
let cPres={n:0,hist:[],moved:0};
try{const r=localStorage.getItem(C_PKEY);if(r)cPres=Object.assign(cPres,JSON.parse(r)||{});}catch(e){}
cPres.n=Math.max(0,cPres.n|0);if(!Array.isArray(cPres.hist))cPres.hist=[];
C_MUL.v=1+.25*cPres.n;
const cSavePres=()=>{try{localStorage.setItem(C_PKEY,JSON.stringify(cPres));}catch(e){}};
S.c=Object.assign({ch:0,sel:0,bt:0,best:0,perf:0},S.c||{});
S.c.g=Object.assign({mag:0,boost:0,swarm:0},S.c.g||{});
S.c.L=Object.assign({rate:0,pow:0,win:0,belt:0},S.c.L||{});
S.c.tips=S.c.tips||{};
if(!(S.c.ch>=0))S.c.ch=0;S.c.sel=clamp(S.c.sel|0,0,2);
const CL=k=>S.c.L[k]||0;
if(S.c.bt>0)C_MUL.cap=2;
if((S.bagN||0)>bag.n){bag.n=S.bagN|0;if(bag.n>cap())C_MUL.capMin=bag.n;}
const C={mags:[],bots:[],swarmT:0,rmb:false,hotT:0,armP:false,throwT:-1,throwFired:false,tw:[],twN:0,twT:0,twDur:.42,inAb:false,pickPerf:false,chipT:0,tipT:2,stuckT:0,sndT:0,botGen:0,welcome:!!cPres.moved};
const cPerfV=new Uint8Array(NS),cV=new THREE.Vector3();
const cActive=()=>!MODE.build&&playing&&!shopOpen&&$('pause').classList.contains('hidden')&&$('win').classList.contains('hidden')&&$('modal').classList.contains('hidden');
const gBase=()=>curTool().grab*(1+.2*tl(S.tool).p);
const cSpace=()=>cap()-bag.n-P.incoming;
const cRt=()=>[Math.cos(P.yaw),-Math.sin(P.yaw)];
// alive items within R of (cx,cz) that pass test(x,z,i), nearest to (ox,oz) first, at most max
function cGather(cx,cz,R,test,max,ox,oz){if(!(max>0))return[];const c=[],o1=ox===undefined?cx:ox,o2=oz===undefined?cz:oz;
 query(cx,cz,R,i=>{if(salive[i]!==1)return;const x=sx[i]+sox[i],z=sz[i]+soz[i],dx=x-cx,dz=z-cz;if(dx*dx+dz*dz>R*R)return;if(test&&!test(x,z,i))return;c.push(i,(x-o1)*(x-o1)+(z-o2)*(z-o2));});
 const n=c.length>>1;if(!n)return[];const idx=new Array(n);for(let q=0;q<n;q++)idx[q]=q;idx.sort((a,b)=>c[a*2+1]-c[b*2+1]);
 const m=Math.min(n,max),out=new Array(m);for(let q=0;q<m;q++)out[q]=c[idx[q]*2];return out;}

/* ---------- perfect timing (active reload) ---------- */
const PF={streak:0,pend:false,pendAt:-9,lock:false,readyAt:-9,act:false,lastT:-9};
const pwE=()=>.1+.015*CL('win'),pwL=()=>.07+.012*CL('win');
const pfGrab=()=>1.25+.025*Math.min(PF.streak,10);
function cJudge(){if(PF.lock)return;const d=time-PF.readyAt;
 if(d>=-pwE()&&d<=pwL()){PF.pend=true;PF.pendAt=time;}
 else if(d<-pwE()){PF.lock=true;PF.pend=false;cBreak(true);}
 else if(PF.streak)cBreak(false);}
function cBreak(early){if(PF.streak>=3)cPtxt('Streak over','best ×'+Math.max(S.c.best||0,PF.streak),true);PF.streak=0;if(early)tone(196,.08,'square',.03,.8);}
function cPtxt(a,b,bad){const el=$('c-ptxt');el.querySelector('b').textContent=a;$('c-pts').textContent=b;el.classList.toggle('bad',!!bad);el.classList.remove('go');void el.offsetWidth;el.classList.add('go');}
const _cStart=startAction;
startAction=function(){const pf=PF.pend&&!PF.lock&&time-PF.pendAt<.4;PF.pend=false;PF.lock=false;PF.act=pf;
 if(pf){PF.streak++;PF.lastT=time;S.c.perf=(S.c.perf||0)+1;if(PF.streak>(S.c.best||0))S.c.best=PF.streak;C_MUL.cd=.88;}
 try{_cStart();}finally{C_MUL.cd=1;}
 PF.readyAt=time+cdT;
 if(pf)cPerfFx();};
function cPerfFx(){const s=PF.streak,g=Math.round((pfGrab()-1)*100);cPtxt('PERFECT!',s>1?'×'+s+' streak · +'+g+'% grab':'+'+g+'% grab · faster swing',false);
 const sh=$('c-shock');sh.classList.remove('go');void sh.offsetWidth;sh.classList.add('go');
 const f=2**(Math.min(s,12)/12);tone(880*f,.11,'triangle',.11,1.5);tone(1320*f,.16,'sine',.06,1,.05);
 if(!S.c.tips.pf){S.c.tips.pf=1;toast('✨ Perfect! Keep clicking right as the ring fills to chain them');}}
const _cPick=doPick;
doPick=function(){const pf=PF.act;PF.act=false;let g=1,r=1;if(pf){g=pfGrab();r=1.1;}
 const pile=S.tool==='blower'&&AB.pile>0;if(pile){g*=2;AB.pile--;}
 const og=C_MUL.grab,or=C_MUL.r,f0=flying.length;C_MUL.grab=og*g;C_MUL.r=or*r;C.pickPerf=pf;
 try{_cPick();}finally{C_MUL.grab=og;C_MUL.r=or;C.pickPerf=false;}
 const[cx,cy,cz]=act.Aw;
 if(pf){const vb=Math.min(PF.streak,10)*2;for(let q=f0;q<flying.length;q++){const fl=flying[q];if(fl.owner===P)cPerfV[fl.i]=vb;}burst(cx,cy+.1,cz,16,['#ffd23f','#fff3a3','#7fffc4'],1.8,.1,.6,3,1.2);}
 if(pile)ftext(cx,cy+.8,cz,'Pile-up! ×2','#9ff0c8',20,.9);};
HOOK.collect.push((i,owner,val)=>{if(owner===P&&cPerfV[i]){bag.val+=val*cPerfV[i]/100;cPerfV[i]=0;}});

/* ---------- ability charge ---------- */
const FAM={hands:'scoop',grabber:'scoop',broom:'sweep',rake:'sweep',blower:'blast',backvac:'beam',megavac:'beam',sweeper:'turbo'};
const ABN={scoop:'Scoop',sweep:'Wide Sweep',blast:'Blast',beam:'Pull Beam',turbo:'Turbo'};
const ABI={scoop:'c_scoop',sweep:'c_sweep',blast:'c_blast',beam:'c_beam',turbo:'c_turbo'};
const AB={kind:null,t:0,dur:.6,fired:false,A:null,pile:0,turbo:0,tick:0};
const abPow=()=>1+.15*CL('pow');
function cAddCharge(x){const was=S.c.ch;S.c.ch=Math.min(1,S.c.ch+x*(1+.2*CL('rate')));if(was<1&&S.c.ch>=1)cReady();}
function cReady(){[0,4,7,12].forEach((s,k)=>tone(660*2**(s/12),.12,'triangle',.07,1,k*.05));uiBurst($('c-ab'));
 if(!S.c.tips.ab){S.c.tips.ab=1;toast('✨ '+ABN[FAM[S.tool]]+' is ready! Right-click to use it');}}
HOOK.pick.push((n,cx,cz,R,id)=>{if(C.inAb||!(n>0))return;cAddCharge(.028*Math.min(1.2,n/Math.max(1,gBase()))*(C.pickPerf?1.5:1));});

/* ---------- abilities (right mouse button while the mouse is locked) ---------- */
function cCardFx(id,cls){const el=$(id);el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);}
function cNoCharge(){cCardFx('c-ab','no');tone(160,.1,'triangle',.05,.8);}
function cFull(){sfx.full();const a=aimPoint();ftext(a[0],a[1]+.9,a[2],'BAG FULL!','#ff8fa3',24,1.1);}
function cBlockClicks(d){if(cdT<d){cdT=d;lastCd=Math.max(lastCd,d);}PF.readyAt=time+cdT;PF.pend=false;}
function cAbPicked(n,cx,cz,R){C.inAb=true;try{fire('pick',n,cx,cz,R,S.tool);}finally{C.inAb=false;}if(n>0)sfx.grab(n);}
function cAbPress(){C.rmb=true;if(AB.kind||!cActive())return;const fam=FAM[S.tool];
 if(fam==='beam'){if(S.c.ch<.1)return cNoCharge();if(cSpace()<=0)return cFull();AB.kind='beam';AB.t=0;AB.tick=0;C.sndT=0;return;}
 if(S.c.ch<1)return cNoCharge();
 if((fam==='scoop'||fam==='sweep')&&cSpace()<=0)return cFull();
 S.c.ch=0;AB.kind=fam;AB.t=0;AB.fired=false;
 if(fam==='scoop'){AB.dur=.62;AB.A=aimPoint();cBlockClicks(.55);noise(.3,1200,3000,1,.12);}
 else if(fam==='sweep'){AB.dur=.75;cBlockClicks(.65);noise(.5,900,3600,.8,.2);}
 else if(fam==='blast'){AB.dur=.55;cBlockClicks(.45);noise(.7,250,1800,.6,.32,'lowpass');}
 else if(fam==='turbo'){AB.turbo=4*(1+.1*CL('pow'));AB.tick=0;C_MUL.spd=2;tone(90,.7,'sawtooth',.09,2.4);noise(.8,300,1400,.7,.18,'lowpass');const f=fwd();ftext(P.x+f[0]*4,P.y+2.2,P.z+f[1]*4,'TURBO!','#ffb703',30,1);}}
function cAbEnd(){if(AB.kind==='turbo'){C_MUL.spd=1;toolRoot.rotation.set(0,0,0);}AB.kind=null;AB.turbo=0;cBeamM.visible=false;}
function cAbFire(k){const f=fwd(),rt=cRt();
 if(k==='scoop'){const a=AB.A,R=Math.max(.9,radius()*2.4)*(1+.04*CL('pow')),max=Math.round(gBase()*5*abPow());
  const L=cGather(a[0],a[2],R,null,Math.min(max,cSpace())),hand=S.tool==='hands',rel=time+.28*AB.dur;
  for(let q=0;q<L.length;q++)startFly(L[q],P,hand?[()=>MK.hand,()=>MK.bag]:[()=>MK.tip,()=>MK.bag],{hold:true,ldur:.12,release:rel,delay:q*.004,hop:.25,sp:3});
  cAbPicked(L.length,a[0],a[2],R);burst(a[0],a[1]+.05,a[2],22,DUST,1.8,.16,.7,3,.8);ftext(a[0],a[1]+.9,a[2],'SCOOP! +'+L.length,'#ffe066',22,1);}
 else if(k==='sweep'){const Rs=(reachD()*1.1+radius())*(1+.05*CL('pow')),half=1.25,max=Math.min(Math.round(gBase()*6*abPow()),cSpace());
  const L=cGather(P.x,P.z,Rs,(x,z)=>{const dx=x-P.x,dz=z-P.z;if(dx*dx+dz*dz<.3)return true;return Math.abs(Math.atan2(dx*rt[0]+dz*rt[1],dx*f[0]+dz*f[1]))<=half;},max);
  const gp=new THREE.Vector3(P.x+f[0]*.9,0,P.z+f[1]*.9);gp.y=hAt(gp.x,gp.z)+.04;
  for(let q=0;q<L.length;q++){const i=L[q],dx=sx[i]+sox[i]-P.x,dz=sz[i]+soz[i]-P.z,ang=Math.atan2(dx*rt[0]+dz*rt[1],dx*f[0]+dz*f[1]);startFly(i,P,[()=>gp,()=>MK.bag],{slide:true,delay:Math.max(0,(half-ang)/(2*half)*.3),hop:.3,sp:4});}
  cAbPicked(L.length,P.x+f[0]*Rs*.5,P.z+f[1]*Rs*.5,Rs);ftext(P.x+f[0]*2.2,P.y+1.2,P.z+f[1]*2.2,'SWEEP! +'+L.length,'#ffe066',22,1);}
 else if(k==='blast')cBlast(f,rt);}
function cBlast(f,rt){cTweenEnd();const Lb=7.5*(1+.06*CL('pow')),tn=Math.tan(.55),piles=[2.8,4.9,7,9.1],M2=(MAXD*.97)**2,T=C.tw;let n=0;
 query(P.x+f[0]*Lb*.5,P.z+f[1]*Lb*.5,Lb*.62,i=>{if(n>=1500||salive[i]!==1)return;const ox=sox[i],oz=soz[i],x=sx[i]+ox,z=sz[i]+oz,dx=x-P.x,dz=z-P.z,lf=dx*f[0]+dz*f[1];if(lf<.5||lf>Lb)return;
  const lx=dx*rt[0]+dz*rt[1];if(Math.abs(lx)>lf*tn+.3)return;
  let tf=lf+1.3,best=piles[0];for(const p of piles)if(Math.abs(p-tf)<Math.abs(best-tf))best=p;tf=lerp(tf,best,.75);const tx=lx*.22;
  const ddx=P.x+f[0]*tf+rt[0]*tx-x,ddz=P.z+f[1]*tf+rt[1]*tx-z,a=ddx*ddx+ddz*ddz;if(a<1e-4)return;
  const b=2*(ox*ddx+oz*ddz),c=ox*ox+oz*oz-M2;if(c>=0)return;let s=Math.min(1,(-b+Math.sqrt(b*b-4*a*c))/(2*a));if(s<.03)return;
  const h0=hAt(sx[i],sz[i]);for(let k=0;k<3;k++){const nx=ox+ddx*s,nz=oz+ddz*s,wx=sx[i]+nx,wz=sz[i]+nz;if(cellFree(wx,wz)&&Math.abs(hAt(wx,wz)-h0)<.05){T[n*5]=i;T[n*5+1]=x;T[n*5+2]=z;T[n*5+3]=wx;T[n*5+4]=wz;sox[i]=nx;soz[i]=nz;n++;return;}s*=.5;}});
 C.twN=n;C.twT=0;AB.pile=3;
 const tp=MK.tip;for(let q=0;q<110;q++){const sp=rnd(5,11),a=rnd(-.5,.5),dx=f[0]*Math.cos(a)-f[1]*Math.sin(a),dz=f[1]*Math.cos(a)+f[0]*Math.sin(a);addP(tp.x,tp.y,tp.z,dx*sp,rnd(-.6,.8),dz*sp,rnd(.35,.7),rnd(.05,.12),q%3?'#ffffff':'#d8f3ff',0,0);}
 for(let q=0;q<40;q++){const d=rnd(1,Lb),a=rnd(-.5,.5);addP(P.x+(f[0]*Math.cos(a)-f[1]*Math.sin(a))*d,P.y+.1,P.z+(f[1]*Math.cos(a)+f[0]*Math.sin(a))*d,f[0]*rnd(1,3),rnd(.3,1.2),f[1]*rnd(1,3),rnd(.6,1),rnd(.15,.35),DUST[q%3],0,0);}
 ftext(P.x+f[0]*3.5,P.y+1.4,P.z+f[1]*3.5,'BLAST! '+n+' piled up','#9ff0c8',22,1.1);}
function cTweenEnd(){const T=C.tw;for(let q=0;q<C.twN;q++){const i=T[q*5];if(salive[i]===1)restSlot(i);}C.twN=0;}
function cTweenUpd(dt){if(!C.twN)return;C.twT+=dt;const u=Math.min(1,C.twT/C.twDur),e=ease(u),h=Math.sin(PI*u),T=C.tw;
 for(let q=0;q<C.twN;q++){const o=q*5,i=T[o];if(salive[i]!==1)continue;const x0=T[o+1],z0=T[o+2],x1=T[o+3],z1=T[o+4],d=Math.hypot(x1-x0,z1-z0);wm(i,x0+(x1-x0)*e,sy[i]+h*.16*d,z0+(z1-z0)*e,syaw[i]+e*d*1.5,stilt[i],ssc[i]);}
 if(u>=1)cTweenEnd();}
function cAbUpdate(dt){const k=AB.kind;if(!k)return;
 if(k==='beam'){AB.t+=dt;if(!C.rmb||S.c.ch<=0||FAM[S.tool]!=='beam'||!locked){cAbEnd();return;}
  S.c.ch=Math.max(0,S.c.ch-dt/(3.2*(1+.1*CL('pow'))));
  C.sndT-=dt;if(C.sndT<=0){C.sndT=.28;noise(.34,500,2600,1,.09);}
  AB.tick-=dt;if(AB.tick<=0){AB.tick=.1;const sp=cSpace();if(sp<=0){cFull();cAbEnd();return;}
   const f=fwd(),rt=cRt(),Lv=7*(1+.05*CL('pow')),tn=Math.tan(.42),per=Math.max(2,Math.round(gBase()*4*abPow()*.1));
   const L=cGather(P.x+f[0]*Lv*.5,P.z+f[1]*Lv*.5,Lv*.62,(x,z)=>{const dx=x-P.x,dz=z-P.z,lf=dx*f[0]+dz*f[1];return lf>.5&&lf<Lv&&Math.abs(dx*rt[0]+dz*rt[1])<lf*tn+.35;},Math.min(per,sp),P.x,P.z);
   for(let q=0;q<L.length;q++)startFly(L[q],P,[()=>MK.noz],{hop:.12,sp:1.5,delay:q*.006});
   if(L.length)cAbPicked(L.length,P.x+f[0]*Lv*.5,P.z+f[1]*Lv*.5,Lv*.5);
   const nz=MK.noz;for(let q=0;q<8;q++){const d=rnd(1.5,Lv),a=rnd(-.4,.4),x=P.x+(f[0]*Math.cos(a)-f[1]*Math.sin(a))*d,z=P.z+(f[1]*Math.cos(a)+f[0]*Math.sin(a))*d,y=hAt(x,z)+.15;addP(x,y,z,(nz.x-x)*2.6,(nz.y-y)*2.6,(nz.z-z)*2.6,.38,.07,q%2?'#ffffff':'#bfe9ff',0,0);}}
  return;}
 if(k==='turbo'){AB.turbo-=dt;if(AB.turbo<=0||S.tool!=='sweeper'){cAbEnd();return;}
  AB.tick-=dt;if(AB.tick<=0){AB.tick=.1;const f=fwd(),cx=P.x+f[0]*2.5,cz=P.z+f[1]*2.5,R=radius()*1.25;
   const L=cGather(cx,cz,R,null,Math.min(cSpace(),Math.max(4,Math.round(gBase()*.3*abPow()))));
   for(let q=0;q<L.length;q++)startFly(L[q],P,[()=>MK.noz],{hop:.15,sp:3,delay:q*.003});if(L.length)cAbPicked(L.length,cx,cz,R);}
  const f=fwd();for(let q=0;q<2;q++)addP(P.x-f[0]*.6+rnd(-1,1),P.y+.15,P.z-f[1]*.6+rnd(-1,1),-f[0]*2+rnd(-.5,.5),rnd(.3,1),-f[1]*2+rnd(-.5,.5),.7,rnd(.2,.4),DUST[q%3],0,0);
  if(Math.random()<dt*20)addP(P.x+rnd(-1,1),P.y+.4,P.z+rnd(-1,1),rnd(-1,1),rnd(1,2),rnd(-1,1),.4,.06,'#ffd23f',4,1);
  return;}
 AB.t+=dt/AB.dur;if(!AB.fired&&AB.t>=(k==='scoop'?.28:k==='sweep'?.22:.16)){AB.fired=true;cAbFire(k);}
 if(AB.t>=1)AB.kind=null;}
// beam cone mesh (shared, one draw call)
const cBeamM=(()=>{const g=new THREE.ConeGeometry(1,1,20,1,true);g.translate(0,-.5,0);g.rotateX(-PI/2);
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:lin('#bfe9ff'),transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));m.visible=false;m.frustumCulled=false;m.renderOrder=6;world.add(m);return m;})();

/* ---------- rig animation overrides (run after poseRig) ---------- */
const C_SHR=[.2,1.22,.09],C_SHL=[-.2,1.22,.09];
function cReach(sh,v,mx){const dx=v[0]-sh[0],dy=v[1]-sh[1],dz=v[2]-sh[2],d=Math.hypot(dx,dy,dz);mx=mx||.8;return d>mx?[sh[0]+dx/d*mx,sh[1]+dy/d*mx,sh[2]+dz/d*mx]:v;}
function cPolePose(tip){const p=POSE[S.tool];if(!p||!p.L||!TR.pole)return;
 const dx=p.piv[0]-tip[0],dy=p.piv[1]-tip[1],dz=p.piv[2]-tip[2],dd=Math.hypot(dx,dy,dz)||1;let pv=[tip[0]+dx/dd*p.L,tip[1]+dy/dd*p.L,tip[2]+dz/dd*p.L];
 const ex=pv[0]-C_SHR[0],ey=pv[1]-C_SHR[1],ez=pv[2]-C_SHR[2],el=Math.hypot(ex,ey,ez);if(el>.72)pv=[C_SHR[0]+ex/el*.72,C_SHR[1]+ey/el*.72,C_SHR[2]+ez/el*.72];
 TR.pole.position.set(pv[0],pv[1],pv[2]);TR.pole.lookAt(toWorld(tip,cV));
 const qx=tip[0]-pv[0],qy=tip[1]-pv[1],qz=tip[2]-pv[2],ql=Math.hypot(qx,qy,qz)||1,tp=[pv[0]+qx/ql*p.L,pv[1]+qy/ql*p.L,pv[2]+qz/ql*p.L];
 if(TR.head)TR.head.quaternion.copy(TR.pole.quaternion).invert();
 poseArm(ARM_R,C_SHR,pv,true);if(p.g2)poseArm(ARM_L,C_SHL,[pv[0]+qx/ql*p.g2,pv[1]+qy/ql*p.g2,pv[2]+qz/ql*p.g2],true);
 toWorld(pv,MK.hand);toWorld(tp,MK.tip);toWorld(tp,MK.noz);return tp;}
function cAbPose(dt){const id=S.tool,p=POSE[id],k=AB.kind,t=clamp(AB.t,0,1);
 if(k==='scoop'&&id==='hands'){const R0=p.rest,A=toLocal(AB.A[0],AB.A[1],AB.A[2]);
  const S1=cReach(C_SHR,[A[0]+.28,A[1]+.05,A[2]]),S2=cReach(C_SHR,[A[0]-.18,A[1]+.08,A[2]+.12]);
  const h=t<.28?L3(R0,S1,ease(t/.28)):t<.58?L3(S1,S2,ease((t-.28)/.3)):L3(S2,R0,ease((t-.58)/.42));
  const b0=[bagG.position.x,bagG.position.y,bagG.position.z],bt=cReach(C_SHL,[A[0]-.3,A[1]+.12,A[2]+.15]),kb=t<.25?ease(t/.25):t<.62?1:1-ease((t-.62)/.38),bp=L3(b0,bt,kb);
  bagG.position.set(bp[0],bp[1],bp[2]);bagG.rotation.x=-kb*.6;
  poseArm(ARM_R,C_SHR,h,t>.25&&t<.6);poseArm(ARM_L,C_SHL,bp,true);toWorld(h,MK.hand);toWorld(h,MK.tip);toWorld([bp[0]+.02,bp[1]+.05,bp[2]],MK.bag);}
 else if(k==='scoop'&&p.L){const rest=p.tip,A=toLocal(AB.A[0],AB.A[1],AB.A[2]),Ag=[A[0],A[1]+.05,A[2]],bm=[bagG.position.x+.04,bagG.position.y+.12,bagG.position.z];let tip;
  if(t<.2)tip=L3(rest,Ag,ease(t/.2));else if(t<.55){const w=(t-.2)/.35*TAU*2;tip=[Ag[0]+Math.cos(w)*.2,Ag[1]+.02,Ag[2]+Math.sin(w)*.2];}else if(t<.78)tip=L3([Ag[0]+.2,Ag[1],Ag[2]],bm,ease((t-.55)/.23));else tip=L3(bm,rest,ease((t-.78)/.22));
  cPolePose(tip);if(TR.jaws.length){const o=t<.2?1:t<.55?(Math.sin(t*70)>0?1:0):t<.8?0:1;TR.jaws[0].rotation.y=o*.4;TR.jaws[1].rotation.y=-o*.4;}}
 else if(k==='sweep'&&p.L){const rest=p.tip,rr=p.L*.92,a0=1.05,a1=-1.05,arc=a=>[Math.sin(a)*rr,.07,-Math.cos(a)*rr+.12];
  const tip=t<.2?L3(rest,arc(a0),ease(t/.2)):t<.6?arc(lerp(a0,a1,ease((t-.2)/.4))):L3(arc(a1),rest,ease((t-.6)/.4));const tp=cPolePose(tip);
  if(tp&&t>.2&&t<.6&&dt>0){toWorld(tp,cV);for(let q=0;q<2;q++)addP(cV.x+rnd(-.25,.25),cV.y+.05,cV.z+rnd(-.25,.25),rnd(-.8,.8),rnd(.3,.9),rnd(-.8,.8),.7,rnd(.15,.3),DUST[q],0,0);}}
 else if(k==='blast'&&p.L){const rest=p.tip,th=[rest[0]*.3,.42,-1.5];
  const tip=t<.15?L3(rest,th,ease(t/.15)):t<.45?[th[0]+Math.sin(time*70)*.02,th[1]+Math.sin(time*53)*.015,th[2]+.06*Math.sin((t-.15)/.3*PI)]:L3(th,rest,ease((t-.45)/.55));cPolePose(tip);}
 else if(k==='beam'){if(id==='backvac')cPolePose([.02+Math.sin(time*45)*.012,.22+Math.sin(time*31)*.01,-1.55]);
  else if(id==='megavac'&&TR.cart){const c=TR.cart.position;c.z-=.12;c.x+=Math.sin(time*40)*.015;poseArm(ARM_R,C_SHR,[c.x+.25,c.y+.9,c.z+.75],true);poseArm(ARM_L,C_SHL,[c.x-.25,c.y+.9,c.z+.75],true);toWorld([c.x,.12,c.z+p.noz],MK.noz);}}
 else if(k==='turbo'&&id==='sweeper'){for(const b of TR.brushes)b.rotation.y+=dt*50;toolRoot.rotation.x=Math.sin(time*37)*.006;if(TR.beacon)TR.beacon.visible=Math.sin(time*30)>0;}}
function cThrowPose(){const k=C.throwT,back=[-.34,1.38,.22],fw=[-.12,1.42,-.62],rest=[-.3,1.0,-.45];
 const h=k<.35?L3(rest,back,ease(k/.35)):k<.6?L3(back,fw,ease((k-.35)/.25)):L3(fw,rest,ease((k-.6)/.4));poseArm(ARM_L,C_SHL,h,k<.5);}

/* ---------- gadgets ---------- */
const cGAD=[{id:'mag',name:'Trash Magnet',ic:'c_mag',max:3,need:'grabber'},{id:'boost',name:'Bag Booster',ic:'c_boost',max:2,need:'broom'},{id:'swarm',name:'Robot Swarm',ic:'c_swarm',max:2,need:'rake'}];
const cVal=()=>1.3*vmult()*sellMult();
const cBest=()=>{let b=TOOLS[0];for(const t of TOOLS)if(S.owned[t.id])b=t;return b;};
const cMagCap=()=>{const b=cBest(),p=S.tl[b.id]?S.tl[b.id].p:0;return Math.round(clamp(b.grab*(1+.2*p)*5,40,400));};
const cMagR=()=>4.3+cBest().r*.75;
const cSwarmEst=()=>4*3.2*rArm()*30*.55;
const cGMax=g=>g.max+CL('belt');
const cGPrice=g=>Math.max(g.id==='mag'?30:g.id==='boost'?60:150,Math.round((g.id==='mag'?cMagCap():g.id==='boost'?capAt(lv('bag')):cSwarmEst())*cVal()*.6));
const cGDesc=g=>g.id==='mag'?`Throw it with G. It pulls in up to ${cMagCap()} pieces around where it lands, then ships them for cash`:g.id==='boost'?`Doubles your bag for 45 seconds (${fmt(capAt(lv('bag')))} → ${fmt(capAt(lv('bag'))*2)})`:'Calls four helper robots that clean around you for 30 seconds';
// magnet + swarm bot models (merged, one draw call each)
let cMagGeo=null,cBotGeo=null,cBotSpin=null;
const cMagG=()=>cMagGeo||(cMagGeo=mergeGeos([[ni(new THREE.TorusGeometry(.16,.055,8,18,PI)),new THREE.Matrix4(),'#e63946'],[G.box,Mx(-.16,-.06,0,0,.115,.12,.115),'#e9edf1'],[G.box,Mx(.16,-.06,0,0,.115,.12,.115),'#e9edf1'],[G.sph,Mx(0,.21,0,0,.045),'#ffd23f']]));
const cRingGeo=new THREE.PlaneGeometry(1,1),cRingM=new THREE.MeshBasicMaterial({map:reachRing.material.map,transparent:true,depthWrite:false,color:lin('#ff6b9a'),opacity:.85,polygonOffset:true,polygonOffsetFactor:-4});
function cMkBot(){if(!cBotGeo){cBotGeo=mergeGeos([[G.cyl,Mx(0,.06,0,0,.3,.08,.3),'#3a3d40'],[G.cyl,Mx(0,.19,0,0,.27,.2,.27),'#ffd23f'],[G.cyl,Mx(0,.3,0,0,.29,.04,.29),'#f4a300'],[G.sph,Mx(0,.31,0,0,.19,.15,.19),'#8fe3ff'],[G.sph,Mx(-.07,.36,-.15,0,.035),'#1d2433'],[G.sph,Mx(.07,.36,-.15,0,.035),'#1d2433'],[G.cyl8,Mx(0,.52,0,0,.012,.16,.012),'#3a3d40'],[G.sph,Mx(0,.61,0,0,.045),'#ff5f6d']]);
  cBotSpin=mergeGeos([[G.box,Mx(0,0,0,0,.52,.02,.04),'#e2b65a'],[G.box,Mx(0,0,0,PI/3,.52,.02,.04),'#e2b65a'],[G.box,Mx(0,0,0,-PI/3,.52,.02,.04),'#e2b65a']]);}
 const g=new THREE.Group(),b=new THREE.Mesh(cBotGeo,VCM),s=new THREE.Mesh(cBotSpin,VCM);b.castShadow=true;s.position.y=.025;g.add(b,s);world.add(g);return{g,br:[s],domeM:{color:new THREE.Color()},led:{visible:true}};}
function cThrow(){const veh=S.tool==='sweeper';camera.getWorldDirection(cV);const hl=Math.hypot(cV.x,cV.z)||1,hx=cV.x/hl,hz=cV.z/hl,hs=8.5+6*Math.max(0,cV.y+.35),up=4.6+cV.y*4,rt=cRt(),o=camera.position;
 const x0=o.x+hx*.5-rt[0]*(veh?0:.22),z0=o.z+hz*.5-rt[1]*(veh?0:.22),y0=o.y-(veh?.6:.3);
 const m={kind:'magnet',st:'fly',x:x0,y:y0,z:z0,gy:0,vx:hx*hs+P.vx*.6,vy:up,vz:hz*hs+P.vz*.6,age:0,t:0,dur:3.6,tick:0,n:0,val:0,incoming:0,cap:cMagCap(),R:cMagR(),bounce:0,spin:0,hov:0,tv:new THREE.Vector3(x0,y0,z0)};
 m.g=new THREE.Mesh(cMagG(),VCM);m.g.castShadow=true;m.g.scale.setScalar(.55);m.g.position.set(x0,y0,z0);world.add(m.g);
 m.ring=new THREE.Mesh(cRingGeo,cRingM);m.ring.rotation.x=-PI/2;m.ring.renderOrder=3;m.ring.visible=false;world.add(m.ring);
 C.mags.push(m);tone(500,.25,'sine',.06,1.8);noise(.25,800,2400,1,.05);}
function cMagLand(m){m.st='pull';m.g.scale.setScalar(1.7);m.gy=hAt(m.x,m.z);m.y=m.gy;m.t=0;m.ring.visible=true;m.ring.position.set(m.x,m.gy+.08,m.z);tone(180,.35,'sawtooth',.05,2.5);burst(m.x,m.gy+.2,m.z,24,['#ff6b9a','#ffffff','#ffd23f'],2.4,.12,.6,4,1.5);}
function cMagUpd(m,dt){if(m.st==='fly'){m.age+=dt;m.vy-=18*dt;const nx=m.x+m.vx*dt,nz=m.z+m.vz*dt;if(cellFree(nx,nz)){m.x=nx;m.z=nz;}else{m.vx*=-.3;m.vz*=-.3;}m.y+=m.vy*dt;m.spin+=dt*14;const gh=hAt(m.x,m.z);
  if(m.y<=gh+.1&&m.vy<0){if(m.bounce<1&&m.vy<-3.5){m.bounce++;m.vy*=-.32;m.vx*=.45;m.vz*=.45;m.y=gh+.1;tone(260,.06,'triangle',.05,.8);}else cMagLand(m);}else if(m.age>4)cMagLand(m);
  m.tv.set(m.x,m.y,m.z);return;}
 if(m.st!=='pull')return;m.t+=dt;m.hov=Math.min(1,m.hov+dt*3);const hy=m.gy+.25+.45*m.hov;m.y=hy;m.tv.set(m.x,hy-.08,m.z);
 m.tick-=dt;if(m.t<m.dur&&m.n+m.incoming<m.cap&&m.tick<=0){m.tick=.1;const per=Math.max(2,Math.ceil(m.cap/(m.dur*10)*1.15)),L=cGather(m.x,m.z,m.R,null,Math.min(per,m.cap-m.n-m.incoming)),ca=Math.cos(1.1),sa=Math.sin(1.1);
  for(let q=0;q<L.length;q++){const i=L[q],dx=sx[i]+sox[i]-m.x,dz=sz[i]+soz[i]-m.z,mid=new THREE.Vector3(m.x+(dx*ca-dz*sa)*.55,m.gy+.35,m.z+(dx*sa+dz*ca)*.55);startFly(i,m,[()=>mid,()=>m.tv],{hop:.2,sp:1.4,delay:Math.random()*.08});}}
 if(Math.random()<dt*50){const a=Math.random()*TAU,r=m.R*rnd(.5,1),c=Math.cos(a),s=Math.sin(a);addP(m.x+c*r,m.gy+.1,m.z+s*r,(-c*1.8-s*1.2)*r*.6,.35,(-s*1.8+c*1.2)*r*.6,.5,.08,Math.random()<.5?'#ff9fbf':'#ffffff',0,0);}
 if((m.t>=m.dur||(m.n+m.incoming>=m.cap&&m.t>.6))&&m.incoming===0||m.t>m.dur+4)cMagDone(m);}
function cMagDone(m){m.st='done';world.remove(m.g);world.remove(m.ring);const v=m.val*sellMult();
 if(m.n>0){const k=Math.min(m.n,6);for(let q=0;q<k;q++)launchFly(m.x,m.y+.3,m.z,v/k,'robot');ftext(m.x,m.y+1,m.z,'🧲 '+fmt(m.n)+' pieces · +$'+fmt(v),'#ffb3cf',22,1.6);}
 else ftext(m.x,m.y+1,m.z,'🧲 Nothing to grab here','#ffffff',18,1.2);
 burst(m.x,m.y,m.z,30,['#ff6b9a','#ffd23f','#ffffff'],3,.14,.8,4,2);tone(1046,.12,'triangle',.08);}
function cBoost(){S.c.bt=Math.min(150,(S.c.bt||0)+45);C_MUL.cap=2;bump('bagPill');burst(MK.bag.x,MK.bag.y+.2,MK.bag.z,30,['#7cf0b8','#ffffff','#ffd23f'],2,.1,.8,2,1.5);[0,5,9,12].forEach((s,k)=>tone(440*2**(s/12),.14,'triangle',.08,1,k*.05));toast('🎒 Bag Booster! Double bag space for 45 seconds');}
function cSwarm(){const n=4;C.swarmT=30;C.botGen=(C.botGen+1)%6;
 for(let k=0;k<n;k++){let x=P.x,z=P.z;for(let tr=0;tr<16;tr++){const a=k/n*TAU+tr*.55+P.yaw,r=1.8+tr*.12,xx=P.x+Math.cos(a)*r,zz=P.z+Math.sin(a)*r;if(!blocked(xx,zz,.45)){x=xx;z=zz;break;}}
  const m=cMkBot(),y=hAt(x,z),r={...m,id:300+C.botGen*5+k,x,z,ang:Math.random()*TAU,n:0,val:0,incoming:0,mode:'seek',tgt:-1,think:Math.random()*.3,sx:x,sz:z,sT:0,blink:0,kind:'robot',fy:.45,acc:0,tv:new THREE.Vector3(x,y+.45,z),swarm:true,gone:false};
  m.g.position.set(x,y,z);C.bots.push(r);burst(x,y+.4,z,18,['#ffd23f','#8fe3ff','#ffffff'],2.2,.12,.6,3,1.6);}
 [0,7,12,7,12,19].forEach((s,k)=>tone(784*2**(s/12),.08,'square',.04,1,k*.06));toast('🤖 Robot Swarm! Four helpers for 30 seconds');}
function cShipBot(r){if(r.n>0){const k=Math.min(r.n,3),v=r.val*sellMult();for(let q=0;q<k;q++)launchFly(r.x,.7,r.z,v/k,'robot');r.n=0;r.val=0;}}
function cBotsUpd(dt){if(!C.bots.length)return;C.swarmT-=dt;const th=Math.min(12,rcapAt(lv('rcap'))*.5);
 for(const r of C.bots){if(r.gone)continue;
  if(C.swarmT>0){if(r.n>=th)cShipBot(r);r.mode='seek';updBot(r,dt,false);}
  else{if(r.tgt>=0){if(sclaim[r.tgt]===r.id)sclaim[r.tgt]=0;r.tgt=-1;}
   if(r.incoming===0){cShipBot(r);world.remove(r.g);r.gone=true;burst(r.x,hAt(r.x,r.z)+.4,r.z,20,['#ffd23f','#ffffff','#8fe3ff'],2.6,.12,.6,2,2);}else r.g.rotation.y+=dt*8;}}
 let all=true;for(const r of C.bots)if(!r.gone){all=false;break;}if(all){C.bots.length=0;C.swarmT=0;toast('🤖 The swarm went home. Their haul is on its way');}}
function cGadPing(){cCardFx('c-gad','ping');}
function cUseGad(){const g=cGAD[S.c.sel];
 if(!(S.c.g[g.id]>0)){const k=cGAD.findIndex(x=>S.c.g[x.id]>0);if(k>=0){S.c.sel=k;cGadPing();toast('Out of '+g.name+'s. Switched to '+cGAD[k].name+': press G again');}else toast(S.owned.grabber?'No gadgets left. Buy more in the shop (E, then Gear)':'Gadgets unlock with the Litter Picker');tone(160,.1,'triangle',.05,.8);return;}
 if(g.id==='mag'){if(C.mags.length>=3||C.throwT>=0){toast('Three magnets are already working');return;}C.throwT=S.tool==='sweeper'?.5:0;C.throwFired=false;}
 else if(g.id==='boost')cBoost();
 else if(g.id==='swarm'){if(C.bots.length){toast('Your swarm is already out');return;}cSwarm();}
 S.c.g[g.id]--;cGadPing();}
function cNextGad(){S.c.sel=(S.c.sel+1)%cGAD.length;cGadPing();tone(900,.04,'square',.03);}

/* ---------- tool hotbar ---------- */
const cHotShow=()=>{C.hotT=performance.now()+2600;};
function cHotNo(id){const k=TOOLS.findIndex(t=>t.id===id),el=$('c-hot').children[k];if(el){el.classList.remove('no');void el.offsetWidth;el.classList.add('no');}cHotShow();tone(160,.1,'triangle',.05,.8);}
function cUnstick(maxR){for(let r=.5;r<=maxR;r+=.5)for(let a=0;a<16;a++){const x=P.x+Math.cos(a/16*TAU)*r,z=P.z+Math.sin(a/16*TAU)*r;if(!blocked(x,z,1.15)){P.x=x;P.z=z;P.y=hAt(x,z);return true;}}return false;}
function cSetTool(id){if(!S.owned[id]){cHotNo(id);toast('🔒 '+TB[id].name+': buy it in the shop first');return false;}
 if(S.tool===id){cHotShow();return true;}
 if(id==='sweeper'&&blocked(P.x,P.z,1.15)&&!cUnstick(2.5)){cHotNo(id);toast('Not enough room for the sweeper here');return false;}
 if(AB.kind)cAbEnd();S.tool=id;act.t=-1;tone(1100,.04,'square',.03);tone(1650,.05,'triangle',.04,1,.03);cHotShow();refreshShop();return true;}
function cCycle(dir){const own=TOOLS.filter(t=>S.owned[t.id]);if(own.length<2){cHotShow();return;}let k=own.findIndex(t=>t.id===S.tool);for(let n=0;n<own.length;n++){k=(k+dir+own.length)%own.length;if(cSetTool(own[k].id))return;}}

/* ---------- input ---------- */
HOOK.mouse.push((b,e)=>{if(b===0){if(!MODE.build)cJudge();return false;}if(b===2&&locked){cAbPress();return true;}return false;});
addEventListener('mouseup',e=>{if(e.button===2)C.rmb=false;});
addEventListener('blur',()=>{C.rmb=false;});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==cv)C.rmb=false;});
HOOK.key.push((c,e)=>{if(c!=='KeyG'&&c!=='KeyQ'&&!(c.length===6&&c.startsWith('Digit')))return false;if(!cActive())return false;if(e&&e.repeat)return true;
 if(c==='KeyG')cUseGad();else if(c==='KeyQ')cNextGad();else{const k=+c[5];if(k>=1&&k<=8)cSetTool(TOOLS[k-1].id);else return false;}return true;});
let cWAcc=0,cWT=0;
addEventListener('wheel',e=>{if(!cActive()||!(locked||dragLook))return;cWAcc+=e.deltaY;const now=performance.now();if(Math.abs(cWAcc)<40||now-cWT<110)return;cWT=now;const d=cWAcc>0?1:-1;cWAcc=0;cCycle(d);},{passive:true});
// "Reset all progress" (second click) also clears prestige; "Move to a new city" keeps it
{const rb=$('resetBtn'),o=rb.onclick;rb.onclick=function(e){if(armed){try{localStorage.removeItem(C_PKEY);}catch(_){}}return o.call(this,e);};}

/* ---------- per-tick update ---------- */
HOOK.update.push(dt=>{
 if(C.welcome){C.welcome=false;cPres.moved=0;cSavePres();toast(`🏙️ Welcome to city #${cPres.n+1}! Trash here is worth ×${C_MUL.v.toFixed(2)}`);}
 if(PF.streak&&time-PF.lastT>Math.max(2.2,lastCd*3))cBreak(false);
 if(S.c.bt>0){S.c.bt-=dt;if(S.c.bt<=0){S.c.bt=0;C_MUL.cap=1;if(bag.n+P.incoming>cap())C_MUL.capMin=bag.n+P.incoming;toast('🎒 Bag Booster used up');}}
 if(C_MUL.capMin){if(bag.n<=Math.floor(capAt(lv('bag'))*C_MUL.cap))C_MUL.capMin=0;else C_MUL.capMin=Math.min(C_MUL.capMin,bag.n+P.incoming);}
 cAbUpdate(dt);cTweenUpd(dt);
 if(C.throwT>=0){C.throwT+=dt/.42;if(!C.throwFired&&C.throwT>=.5){C.throwFired=true;cThrow();}if(C.throwT>=1)C.throwT=-1;}
 if(C.mags.length){let done=false;for(const m of C.mags){cMagUpd(m,dt);if(m.st==='done')done=true;}if(done)C.mags=C.mags.filter(m=>m.st!=='done');}
 cBotsUpd(dt);
 if(S.tool==='sweeper'&&blocked(P.x,P.z,1.15)){if((C.stuckT+=dt)>.3){C.stuckT=0;cUnstick(4);}}else C.stuckT=0;
 C.tipT-=dt;if(C.tipT<=0){C.tipT=1;let own=0;for(const t of TOOLS)if(S.owned[t.id])own++;
  if(own>=2&&!S.c.tips.hot){S.c.tips.hot=1;toast('Tip: press 1 to 8 or scroll the mouse wheel to switch tools');cHotShow();}
  else if(!S.c.tips.pfh&&(S.items||0)>=60){S.c.tips.pfh=1;toast('Tip: click again right as the ring fills (the green tick) for a Perfect!');}}});

/* ---------- per-frame visuals ---------- */
HOOK.visuals.push(dt=>{const id=S.tool;
 if(AB.kind&&builtTool===id)cAbPose(dt);
 if(C.throwT>=0&&id!=='sweeper')cThrowPose();
 if(AB.kind==='beam'){const f=fwd(),Lv=7*(1+.05*CL('pow')),tx=P.x+f[0]*Lv*.8,tz=P.z+f[1]*Lv*.8;cBeamM.visible=true;cBeamM.position.copy(MK.noz);cV.set(tx,hAt(tx,tz)+.05,tz);const len=cBeamM.position.distanceTo(cV),rad=Lv*.8*Math.tan(.42);cBeamM.lookAt(cV);cBeamM.scale.set(rad,rad*.5,len);cBeamM.material.opacity=.15+.06*Math.sin(time*30);}
 else if(cBeamM.visible)cBeamM.visible=false;
 for(const m of C.mags){if(m.st==='fly'){m.g.position.set(m.x,m.y,m.z);m.g.rotation.set(m.spin,m.spin*.6,0);m.g.scale.setScalar(.55+1.15*Math.min(1,m.age/.45));}
  else if(m.st==='pull'){m.g.position.set(m.x,m.y+Math.sin(time*5)*.05,m.z);m.g.rotation.set(0,time*6,Math.sin(time*9)*.15);const k=Math.min(1,m.t*3),pu=1+Math.sin(time*10)*.03;m.ring.scale.set(m.R*2*k*pu,m.R*2*k*pu,1);m.ring.rotation.z-=dt*2.5;}}
 if(C.mags.length)cRingM.opacity=.6+.25*Math.sin(time*8);});

/* ---------- HUD ---------- */
const cSlots=[],cMinis=[];
{const hot=$('c-hot');TOOLS.forEach((t,k)=>{const d=document.createElement('div');d.className='c-slot lock';d.innerHTML=`<img src="${icon(t.id)}" alt=""><b>${k+1}</b>`;hot.appendChild(d);cSlots.push(d);});
 const row=$('c-gRow');cGAD.forEach(g=>{const d=document.createElement('div');d.className='c-mini';d.innerHTML=`<img src="${icon(g.ic)}" alt=""><i>0</i>`;row.appendChild(d);cMinis.push(d);});}
let cHFam='',cHG='',cHKey=-1,cHOn=null,cFxS='';
HOOK.hud.push(dt=>{
 const fam=FAM[S.tool];if(fam!==cHFam){cHFam=fam;$('c-abIc').src=icon(ABI[fam]);setTxt('c-abNm',ABN[fam]);}
 const ch=S.c.ch;setSt('c-abFill','width',(ch*100).toFixed(1)+'%');const ab=$('c-ab');ab.classList.toggle('ready',ch>=1&&!AB.kind);ab.classList.toggle('act',!!AB.kind);
 let sub;if(AB.kind==='beam')sub='Pulling! Keep holding';else if(AB.kind==='turbo')sub='TURBO '+Math.max(0,AB.turbo).toFixed(1)+'s';else if(AB.pile>0&&S.tool==='blower')sub='Pile-up: '+AB.pile+' double grabs';
 else if(dragLook&&!locked)sub='Needs the mouse locked';else if(fam==='beam')sub=ch>=.1?'Hold right mouse to pull':'Charges as you clean';else sub=ch>=1?'Ready! Right-click':'Charges as you clean';setTxt('c-abSub',sub);
 const unl=!!(S.owned.grabber||S.c.g.mag||S.c.g.boost||S.c.g.swarm);$('c-gad').classList.toggle('hidden',!unl);
 if(unl){const g=cGAD[S.c.sel],key=S.c.sel+'|'+S.c.g.mag+'|'+S.c.g.boost+'|'+S.c.g.swarm;if(key!==cHG){cHG=key;$('c-gIc').src=icon(g.ic);setTxt('c-gNm',g.name);setTxt('c-gN',''+S.c.g[g.id]);$('c-gad').classList.toggle('empty',!(S.c.g[g.id]>0));
   cGAD.forEach((x,k)=>{const el=cMinis[k];el.classList.toggle('on',k===S.c.sel);el.classList.toggle('has',S.c.g[x.id]>0);el.querySelector('i').textContent=S.c.g[x.id];});}}
 if((C.chipT-=dt)<=0){C.chipT=.1;let s='';if(S.c.bt>0)s+=`<div class="c-chip">🎒 Booster ${Math.ceil(S.c.bt)}s</div>`;if(C.bots.length&&C.swarmT>0)s+=`<div class="c-chip">🤖 Swarm ${Math.ceil(C.swarmT)}s</div>`;
  let am=0;for(const m of C.mags)if(m.st!=='done')am++;if(am)s+=`<div class="c-chip">🧲 Magnet${am>1?' ×'+am:''} at work</div>`;if(PF.streak>=2)s+=`<div class="c-chip c-pchip">✨ Perfect streak ×${PF.streak}</div>`;if(s!==cFxS){cFxS=s;$('c-fx').innerHTML=s;}}
 $('bagPill').classList.toggle('c-boost',S.c.bt>0);
 // perfect window on the cooldown ring
 const pw=$('c-pw'),d=time-PF.readyAt;let on=false,inw=false;
 if(cdT>0){on=true;inw=d>=-pwE();setSt('c-pw','--p0',clamp((1-pwE()/Math.max(.05,lastCd))*100,0,99).toFixed(1)+'%');}else if(d>=0&&d<=pwL()){on=true;inw=true;}
 pw.classList.toggle('on',on);pw.classList.toggle('in',on&&inw&&!PF.lock);pw.classList.toggle('lock',on&&PF.lock);
 // hotbar
 let hk=TOOLS.findIndex(t=>t.id===S.tool);for(let k=0;k<8;k++)if(S.owned[TOOLS[k].id])hk|=1<<(k+4);
 if(hk!==cHKey){if(cHKey>=0)cHotShow();cHKey=hk;cSlots.forEach((el,k)=>{el.classList.toggle('lock',!S.owned[TOOLS[k].id]);el.classList.toggle('cur',S.tool===TOOLS[k].id);});}
 const hon=performance.now()<C.hotT;if(hon!==cHOn){cHOn=hon;$('c-hot').classList.toggle('on',hon);}});

/* ---------- shop: Gear tab ---------- */
const cUPG=[{id:'rate',name:'Quick Charge',ic:'c_rate',base:500,gr:2.15,max:10,eff:l=>`Your ability charges ${l*20}% faster → ${(l+1)*20}%`},
 {id:'pow',name:'Ability Power',ic:'c_pow',base:800,gr:2.25,max:10,eff:l=>`Abilities are ${l*15}% stronger → ${(l+1)*15}%`},
 {id:'win',name:'Rhythm Gloves',ic:'c_win',base:300,gr:2.4,max:5,eff:l=>`Perfect window ${Math.round((.17+.027*l)*1000)}ms → ${Math.round((.17+.027*(l+1))*1000)}ms`},
 {id:'belt',name:'Gadget Belt',ic:'c_belt',base:2500,gr:3.2,max:3,eff:l=>`Carry ${l} more of each gadget → ${l+1} more`}];
const cUpgSpec=u=>({ic:()=>u.ic,name:()=>u.name,lvl:()=>'Lv '+CL(u.id),desc:()=>CL(u.id)>=u.max?'Maxed out!':u.eff(CL(u.id)),price:()=>CL(u.id)>=u.max?null:Math.ceil(u.base*u.gr**CL(u.id)),label:()=>CL(u.id)>=u.max?'MAX':null,
 buy:el=>{S.c.L[u.id]=CL(u.id)+1;buyFx(el,CL(u.id),'Lv '+CL(u.id));fire('buy','c_'+u.id);}});
const cGadSpec=g=>({ic:()=>g.ic,name:()=>g.name,lvl:()=>S.c.g[g.id]+'/'+cGMax(g),desc:()=>cGDesc(g),need:()=>S.owned[g.need]?null:'Buy the '+TB[g.need].name+' first',price:()=>S.c.g[g.id]>=cGMax(g)?null:cGPrice(g),label:()=>S.c.g[g.id]>=cGMax(g)?'FULL':null,
 buy:el=>{S.c.g[g.id]++;S.c.sel=cGAD.indexOf(g);buyFx(el,5,'+1');fire('buy','c_'+g.id);if(!S.c.tips.gad){S.c.tips.gad=1;toast('Gadget ready! Press G to use it, Q to switch gadgets');}}});
const cCity={ic:()=>'c_city',name:()=>'Move to a new city',lvl:()=>'City #'+(cPres.n+1),
 desc:()=>aliveN>0?`Clean this city to 100% first (${fmt(aliveN)} left). Every move makes trash worth +25% more, forever.`:`Start over in a fresh, messy city. Trash there is worth ×${(1+.25*(cPres.n+1)).toFixed(2)}, forever.`,
 price:()=>null,label:()=>aliveN>0?'🔒':C.armP?'Sure?':'MOVE',cls:()=>aliveN>0?'off':'eq',
 click:el=>{if(aliveN>0){el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');sfx.full();return;}if(!C.armP){C.armP=true;setTimeout(()=>{C.armP=false;refreshShop();},3000);refreshShop();return;}cPrestige();}};
SPECS.gear=[{h:cPres.n?`★ City #${cPres.n+1}: trash is worth ×${C_MUL.v.toFixed(2)} here`:'Gadgets: press G to use, Q to switch'},...(cPres.n?[{h:'Gadgets: press G to use, Q to switch'}]:[]),...cGAD.map(cGadSpec),
 {h:'Abilities: right mouse button, charge by cleaning'},cUpgSpec(cUPG[0]),cUpgSpec(cUPG[1]),{h:'Skills'},cUpgSpec(cUPG[2]),cUpgSpec(cUPG[3]),{h:'New city'},cCity];
{const tabs=document.querySelector('#shop .tabs');if(tabs){const b=document.createElement('button');b.dataset.tab='gear';b.innerHTML='Gear<span class="tb" id="tb_gear"></span>';tabs.appendChild(b);
  b.onclick=()=>{tab='gear';document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));renderTab();$('list').scrollTop=0;};}
 if(cPres.n){const cl=$('closeShop');if(cl){const p=document.createElement('div');p.className='pill c-star';p.id='c-star';p.textContent='★ '+cPres.n;p.title='Cities cleaned';cl.parentNode.insertBefore(p,cl);}}}

/* ---------- prestige: move to a new city ---------- */
function cPrestige(){const keep={};for(const k of C_KEEP)if(S[k]!==undefined)keep[k]=S[k];if(S.a&&S.a.ach)keep.a={ach:S.a.ach,st:S.a.st};
 cPres.n=(cPres.n||0)+1;cPres.hist=cPres.hist.concat([Math.max(1,Math.round((S.play||0)/60))]).slice(-20);cPres.moved=1;cSavePres();
 try{localStorage.setItem(KEY,JSON.stringify(keep));localStorage.removeItem(KEY+'_t');}catch(e){}
 resetting=true;location.reload();}
const _cWin=showWin;showWin=function(){_cWin.apply(this,arguments);try{cWinBtn();}catch(e){}};
function cWinBtn(){const m=$('win');if(!m||$('c-move'))return;const pnl=m.querySelector('.panel')||m,d=document.createElement('div');d.className='c-movebox';
 d.innerHTML=`<button class="big c-move" id="c-move">🏙️ Move to a new city</button><div class="c-movenote">Start over in a fresh, messy city as city #${cPres.n+2}. Trash there is worth <b>×${(1+.25*(cPres.n+1)).toFixed(2)}</b>, forever.</div>`;
 pnl.appendChild(d);$('c-move').onclick=()=>{initAudio();sfx.big();cPrestige();};const nb=$('newBtn');if(nb)nb.style.display='none';}

/* ---------- start screen hints ---------- */
{const c=document.querySelector('#start .ctrls');if(c)c.insertAdjacentHTML('beforeend','<div class="c-startx" style="grid-column:1/-1"><kbd>RMB</kbd>Tool ability · <kbd>G</kbd>Gadget (<kbd>Q</kbd> to switch) · <kbd>1-8</kbd>Tools</div>');
 const n=document.querySelector('#start .note');if(n)n.insertAdjacentHTML('beforeend','<span class="c-startx"> Click again right as it fills (the green tick) for a <b>Perfect</b>.</span>');}

/* ---------- test handle ---------- */
window.__gC={PF,AB,C,C_MUL,get st(){return{ch:+S.c.ch.toFixed(3),streak:PF.streak,best:S.c.best,perf:S.c.perf,lock:PF.lock,readyIn:+(PF.readyAt-time).toFixed(3),cdT:+cdT.toFixed(3),ab:AB.kind,turbo:+AB.turbo.toFixed(2),pile:AB.pile,g:{...S.c.g},sel:S.c.sel,mags:C.mags.map(m=>m.st+':'+m.n),bots:C.bots.length,swarmT:+C.swarmT.toFixed(1),bt:+S.c.bt.toFixed(1),cap:cap(),mul:{...C_MUL},pres:{...cPres},tool:S.tool,bag:bag.n,inc:P.incoming,fly:flying.length,spd:+speedOf().toFixed(2),tw:C.twN};},
 time:()=>time,charge:v=>{S.c.ch=v;},give:(id,n)=>{S.c.g[id]=n;},own:()=>{TOOLS.forEach(t=>S.owned[t.id]=1);},tool:id=>cSetTool(id),lock:v=>{locked=!!v;},judge:cJudge,ability:cAbPress,release:()=>{C.rmb=false;},
 useGadget:cUseGad,nextGad:cNextGad,sel:k=>{S.c.sel=k;},prestige:cPrestige,pres:()=>({...cPres}),swarmLeft:v=>{C.swarmT=v;},
 offsets:()=>{let n=0,bad=0;for(let i=0;i<NS;i++){const o2=sox[i]*sox[i]+soz[i]*soz[i];if(o2>0)n++;if(o2>MAXD*MAXD+1e-6)bad++;if(o2>0&&salive[i]===1&&!cellFree(sx[i]+sox[i],sz[i]+soz[i]))bad++;}return{moved:n,bad};}};
})();

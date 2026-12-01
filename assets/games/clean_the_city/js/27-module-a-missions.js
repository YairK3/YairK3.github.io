/* ===================== MODULE A: missions, events & progression ===================== */
{
/* Module A: missions, districts, world events, achievements. Save key: S.a. Debug: window.__gA */
HOOK.mini=HOOK.mini||[];
const A=S.a=Object.assign({v:1,m:[],md:0,ach:{},dd:0,vis:0,st:{},rw:0,evT:0,evN:0,lastEv:''},(S.a&&typeof S.a==='object')?S.a:{});
A.st=Object.assign({gold:0,chest:0,rac:0,party:0,full:0,maxc:0,ev:0,gift:0},A.st||{});
if(!Array.isArray(A.m))A.m=[];if(!A.ach||typeof A.ach!=='object')A.ach={};
const freshA=!(S.items>0)&&!A.md;
let aT=0,ready=false,dbgHold=1;
const rnow=()=>performance.now()/1000;
const nice=v=>{if(!(v>0))return 1;if(v<100)return Math.max(1,Math.round(v));const p=10**(Math.floor(Math.log10(v))-1);return Math.round(v/p)*p;};
const niceN=v=>{v=Math.max(1,Math.round(v));if(v<20)return v;if(v<100)return Math.round(v/5)*5;const p=10**(Math.floor(Math.log10(v))-1);return Math.round(v/p)*p;};
const popc=m=>{let c=0;while(m){c+=m&1;m>>>=1;}return c;};
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const pickW=o=>{let t=0;for(const k in o)t+=o[k];let r=Math.random()*t;for(const k in o){r-=o[k];if(r<=0)return k;}return Object.keys(o)[0];};
const stDist=()=>Math.hypot(P.x-ST.x,P.z-ST.z);
const hudEl=$('hud');

/* ---------- districts ---------- */
const DNAME={old:'Old Town',shops:'Shop Street',park:'Sunny Park',parking:'Car Park',plaza:'Central Plaza',office:'Office Row',court:'Sports Court',market:'Market Square',old2:'Cobble Corner'};
const DICO={old:'🏘️',shops:'🛍️',park:'🌳',parking:'🚗',plaza:'♻️',office:'🏢',court:'🏀',market:'🍎',old2:'🏰'};
const BTF=[].concat(...BT),DN=BTF.map(t=>DNAME[t]||t),DIC=BTF.map(t=>DICO[t]||'📍');
const XB=[0,RX[0],RX[1],MW],ZB=[0,RZ[0],RZ[1],MD];
const dCol=x=>x<RX[0]?0:x<RX[1]?1:2,dRow=z=>z<RZ[0]?0:z<RZ[1]?1:2,dAt=(x,z)=>dRow(z)*3+dCol(x);
const dRect=d=>{const c=d%3,r=(d/3)|0;return[XB[c],ZB[r],XB[c+1],ZB[r+1]];};
const dOf=new Uint8Array(NS),dTot=new Int32Array(9),dAl=new Int32Array(9),dTmp=new Int32Array(9),tCnt=new Float64Array(10),tAl=new Int32Array(10),tTmp=new Int32Array(10);
for(let i=0;i<NS;i++){const d=dAt(sx[i],sz[i]);dOf[i]=d;dTot[d]++;tCnt[sty[i]]++;}
const tSh=Array.from(tCnt,c=>c/NS);
const REMN=120,rem=[],remN=[];for(let d=0;d<9;d++){rem.push([]);remN.push([]);}
let dCur=0;
const dRecount=()=>{dAl.fill(0);tAl.fill(0);for(let i=0;i<NS;i++)if(salive[i]!==0){dAl[dOf[i]]++;tAl[sty[i]]++;}dCur=0;dTmp.fill(0);tTmp.fill(0);};
const dPct=d=>dTot[d]?(1-Math.max(0,dAl[d])/dTot[d])*100:100;
const dPctS=d=>{if(dAl[d]<=0)return'100%';const p=dPct(d);return(p<10?Math.floor(p*10)/10:Math.min(99,Math.floor(p)))+'%';};
const nDone=()=>popc(A.dd);
const dBonus=()=>.03*nDone();

/* ---------- rates (for rewards scaled to progress) ---------- */
let exT=0,rate=0,rsT=0,lastMs=S.ms,lastTot=S.total;const RS=[];
const rsTick=()=>{const v=S.total-exT;if(RS.length&&v<RS[RS.length-1][1])RS.length=0;RS.push([aT,v]);if(RS.length>37)RS.shift();const a=RS[0],b=RS[RS.length-1];if(b[0]-a[0]>=20)rate=Math.max(0,(b[1]-a[1])/(b[0]-a[0]));};
const PB=new Float32Array(24),SB=new Float64Array(24);let pbI=0,pbT=0,pbN=0;
const bSum=B=>{let s=0;for(let k=0;k<24;k++)s+=B[k];return s/Math.max(20,Math.min(120,pbN*5+pbT));};
const baseGrab=()=>Math.round(curTool().grab*(1+.2*tl(S.tool).p));
const baseCd=()=>curTool().cd*.94**lv('quick');
const prEff=()=>Math.max(bSum(PB),baseGrab()/baseCd()*.3);
const income=()=>Math.max(rate,prEff()*1.1*vmult()*sellMult()*.6);
const rwd=IS=>nice(Math.max(IS*4*vmult(),income()*IS));
const pay=(v,auto)=>{addCoins(v,auto);exT+=v;A.rw+=v;};
const QB=new Uint16Array(64);let qbI=0,qbT=0;
const qSum=T=>{let s=0;const n=Math.min(63,Math.round(T*2));for(let k=0;k<n;k++)s+=QB[(qbI-k)&63];return s;};
let avgV=0,tripV=0,tripT=-9,wasFull=false;

/* ---------- landmarks ---------- */
const LM=[];
const freeNear=(x,z)=>{for(let r=0;r<9;r+=.5)for(let a=0;a<(r?16:1);a++){const xx=x+Math.cos(a/16*TAU)*r,zz=z+Math.sin(a/16*TAU)*r;if(cellFree(xx,zz)&&!blocked(xx,zz,.45))return[xx,zz];}return null;};
const addLM=(n,x,z,r)=>{const p=freeNear(x,z);if(p)LM.push({n,x:p[0],z:p[1],r:r||4});};
if(fountainB)addLM('the park fountain',fountainB.fountain.x,fountainB.fountain.z+4.2,5);
for(const b of blocks){const cx=(b.ix0+b.ix1)/2,cz=(b.iz0+b.iz1)/2;
 if(b.t==='court')addLM('the basketball court',cx,cz,5);else if(b.t==='market')addLM('the market stalls',cx,cz+1,5);else if(b.t==='parking')addLM('the car park',cx,cz,5);else if(b.t==='office')addLM('the office towers',b.x0+1.6,b.z1-1.6);}
if(PROPS.shelter[0])addLM('the bus stop',PROPS.shelter[0].x,PROPS.shelter[0].z-1.6);
for(const[x,z,nm] of[[2.5,2.5,'north-west'],[MW-2.5,2.5,'north-east'],[2.5,MD-2.5,'south-west'],[MW-2.5,MD-2.5,'south-east']])addLM(`the ${nm} corner of ${DN[dAt(x,z)]}`,x,z,4.5);

/* ---------- missions ---------- */
const TN=['paper scraps','cans','bottles','cups','pizza boxes','trash bags','paper balls','banana peels','cardboard boxes','takeout boxes'];
const TIC=['📰','🥫','🍾','🥤','🍕','🗑️','🧻','🍌','📦','🥡'];
const KW={ty:3,flat:1,bag:1.2,combo:1,gold:.8,dist:1.6,trip:1,quick:1,visit:1.1,earn:.6,frenzy:.7};
const KIC={bag:'♻️',combo:'🔥',gold:'✨',dist:'🧹',trip:'💰',quick:'⏱️',visit:'📍',earn:'💵',frenzy:'⚡',none:'🌟'};
let curD=-1;
const gen=k=>{const pr=prEff(),m={k,p:0,age:0,IS:5};
 switch(k){
 case'ty':{const c=[];for(let t=1;t<10;t++){if(pr*150*tSh[t]>=3&&tAl[t]>40)c.push(t);}if(!c.length)return null;const t=pick(c);m.ty=t;m.n=Math.max(3,niceN(pr*rnd(80,150)*tSh[t]));if(tAl[t]<m.n*2)return null;m.IS=5;break;}
 case'flat':m.ty=0;m.n=niceN(pr*rnd(60,110)*tSh[0]);if(tAl[0]<m.n*2)return null;m.IS=4;break;
 case'bag':{const ft=(cap()-bag.n)/pr;if(bag.n>=cap()*.9||ft>200||aliveN<cap()*3)return null;m.IS=5;break;}
 case'combo':{if(aliveN<5000)return null;m.n=Math.max(15,Math.round(baseGrab()*rnd(6,10)/5)*5);m.IS=4;break;}
 case'gold':if(goldSet.size<2)return null;m.n=1;m.IS=6;break;
 case'dist':{const c=[];for(let d=0;d<9;d++)if(dAl[d]>0)c.push(d);if(!c.length)return null;const d=(c.includes(curD)&&Math.random()<.5)?curD:pick(c);
  const tot=dTot[d],cl=tot-dAl[d],add=(pr+itemRate)*rnd(110,170);let tg;if(dAl[d]<=add*.6)tg=100;else tg=Math.min(99,Math.ceil((cl+add)/tot*100));if(tg<100&&dPct(d)>=tg)return null;m.d=d;m.n=tg;m.IS=tg>=100?8:6;break;}
 case'trip':{if(aliveN<cap()*3||cap()*.7/pr>200)return null;const av=avgV||1.25*vmult();m.n=nice(cap()*av*sellMult()*rnd(.55,.8));m.IS=5;break;}
 case'quick':{if(aliveN<8000)return null;m.T=15;m.n=niceN(baseGrab()*(m.T/baseCd())*.45);if(cap()-bag.n<m.n*1.1)return null;m.IS=4;break;}
 case'visit':{const c=LM.filter(l=>Math.hypot(l.x-P.x,l.z-P.z)>45);if(!c.length)return null;const l=pick(c);m.lm=LM.indexOf(l);m.d0=Math.hypot(l.x-P.x,l.z-P.z);m.IS=Math.min(6,3+m.d0/35);break;}
 case'earn':{if(aliveN<5000)return null;m.n=nice(Math.max(bSum(SB),income()*.5)*rnd(90,140));m.IS=4;break;}
 case'frenzy':{if(aliveN<5000||(frenzy<=0&&S.fc<FNf()*.5))return null;m.n=niceN(baseGrab()*1.5*(frenzyDur()/(baseCd()*.7))*.4);m.IS=5;break;}
 default:return null;}
 m.rw=rwd(m.IS);return m;};
const newMission=()=>{const have={};for(const m of A.m)if(m&&!m.done)have[m.k]=1;const w={};for(const k in KW)if(!have[k])w[k]=KW[k];
 for(let t=0;t<14;t++){const k=pickW(w);const m=gen(k);if(m)return m;delete w[k];if(!Object.keys(w).length)break;}
 return{k:'none',p:0,age:0,n:1,IS:0,rw:0};};
const mValid=m=>m&&KW[m.k]!==undefined&&!m.done&&(m.k!=='visit'||LM[m.lm])&&(m.k!=='dist'||(m.d>=0&&m.d<9))&&(m.n>0||m.k==='bag'||m.k==='visit');
const mProg=m=>{switch(m.k){
 case'ty':case'flat':case'gold':case'earn':case'frenzy':return m.p/m.n;
 case'bag':return m.p?1:Math.min(.99,bag.n/cap());
 case'combo':return Math.min(1,combo/m.n);
 case'dist':return m.n>=100?(dAl[m.d]<=0?1:Math.min(.99,dPct(m.d)/100)):dPct(m.d)/m.n;
 case'trip':return tripV/m.n;
 case'quick':return qSum(m.T)/m.n;
 case'visit':{const l=LM[m.lm],d=Math.hypot(l.x-P.x,l.z-P.z);return d<l.r?1:clamp(1-(d-l.r)/Math.max(1,m.d0-l.r),0,.99);}
 default:return 0;}};
const mText=m=>{switch(m.k){
 case'ty':case'flat':return`Pick up ${fmt(m.n)} ${TN[m.ty]}`;
 case'bag':return'Dump a full bag at the ♻';
 case'combo':return`Reach a ×${fmt(m.n)} combo`;
 case'gold':return m.n>1?`Find ${m.n} golden pieces`:'Find a golden piece';
 case'dist':return m.n>=100?`Finish cleaning ${DN[m.d]}`:`Clean ${DN[m.d]} to ${m.n}%`;
 case'trip':return`Dump $${fmt(m.n)} in one trip`;
 case'quick':return`Grab ${fmt(m.n)} pieces in ${m.T}s`;
 case'visit':return`Visit ${LM[m.lm].n}`;
 case'earn':return`Earn $${fmt(m.n)} by dumping`;
 case'frenzy':return`Grab ${fmt(m.n)} during a Frenzy`;
 default:return'All caught up for now!';}};
const mHint=m=>{switch(m.k){case'gold':return'Shown on your map';case'visit':return'Follow the light beam';case'bag':return'Fill it right up first';case'combo':return'Keep picking without a break';case'quick':return'Find a thick pile';case'dist':return DIC[m.d]+' Outlined on your map';case'frenzy':return S.fc>=FNf()&&frenzy<=0?'Press F now!':'Charge it, then press F';default:return'';}};
const mLab=m=>{switch(m.k){case'ty':case'flat':case'gold':case'frenzy':return fmt(Math.min(m.p,m.n))+'/'+fmt(m.n);
 case'bag':return m.p?'✓':Math.floor(Math.min(1,bag.n/cap())*100)+'%';
 case'combo':return'×'+fmt(combo);
 case'dist':return dPctS(m.d);
 case'trip':return'$'+fmt(tripV);
 case'quick':return fmt(qSum(m.T))+'/'+fmt(m.n);
 case'visit':{const l=LM[m.lm];return Math.round(Math.hypot(l.x-P.x,l.z-P.z))+'m';}
 case'earn':return'$'+fmt(Math.min(m.p,m.n));default:return'';}};
const mIcon=m=>m.k==='ty'||m.k==='flat'?TIC[m.ty]:KIC[m.k]||'⭐';

/* ---------- HUD refs ---------- */
const misEl=$('a-mis'),mlEl=$('a-ml'),achsEl=$('a-achs'),evEl=$('a-ev'),distEl=$('a-dist'),logEl=$('a-log');
const cards=[];
const mkCard=(k,anim)=>{const e=document.createElement('div');e.className='a-mc'+(anim?' a-in':'');e.innerHTML='<div class="a-mi"></div><div class="a-mm"><div class="a-mt"></div><div class="a-ms"></div><div class="a-mb"><i></i></div></div><div class="a-mr"><b></b><small></small></div>';
 const c={el:e,ic:e.querySelector('.a-mi'),t:e.querySelector('.a-mt'),s:e.querySelector('.a-ms'),bar:e.querySelector('.a-mb i'),rw:e.querySelector('.a-mr b'),lab:e.querySelector('.a-mr small'),L:{},out:false};
 if(cards[k]&&cards[k].el.parentNode)mlEl.replaceChild(e,cards[k].el);else mlEl.appendChild(e);cards[k]=c;return c;};
const setC=(c,key,el,v,html)=>{if(c.L[key]!==v){c.L[key]=v;if(html)el.innerHTML=v;else el.textContent=v;}};
const coinsFrom=(elx,n)=>{const r=elx.getBoundingClientRect(),x=r.left+r.width*.75,y=r.top+r.height/2;for(let k=0;k<n&&fcoins.length<70;k++)fcoins.push({sx:x+rnd(-20,20),sy:y+rnd(-10,10),t:-k*.05,dur:rnd(.5,.8),cx:x+rnd(-40,120),cy:y-rnd(30,110)});};
const misSnd=()=>{[0,4,7,12,16].forEach((s,k)=>tone(523*2**(s/12),.18,'triangle',.13,1,k*.06));tone(2093,.35,'sine',.05,1,.34);};
const achSnd=()=>{[0,7,12,19,24].forEach((s,k)=>tone(659*2**(s/12),.24,'sine',.11,1,k*.08));};
const evSnd=()=>{tone(392,.12,'square',.05);tone(523,.12,'square',.05,1,.1);tone(784,.28,'triangle',.12,1,.2);tone(1047,.3,'triangle',.08,1,.32);};
const chitter=()=>{for(let k=0;k<4;k++)tone(1500+Math.random()*700,.05,'square',.03,1.5,k*.065);};
const misDone=k=>{const m=A.m[k];if(!m||m.done||m.k==='none')return;m.done=1;m.dT=rnow();const r=rwd(m.IS);m.rw=r;pay(r);A.md++;
 const c=cards[k];if(c){c.el.classList.remove('a-in');c.el.classList.add('a-done');setC(c,'ic',c.ic,'✓');setC(c,'t',c.t,'Mission complete!');setC(c,'s',c.s,mText(m));setC(c,'rw',c.rw,'+$'+fmt(r));setC(c,'lab',c.lab,'');c.bar.style.width='100%';uiBurst(c.el,'+$'+fmt(r));coinsFrom(c.el,Math.min(12,6+Math.floor(m.IS)));}
 misSnd();achCheck();};
const misReplace=(k,anim)=>{A.m[k]=newMission();mkCard(k,anim);};

/* ---------- achievements ---------- */
const ACH=[
 {id:'p1k',ic:'🧹',n:'Thousand Club',d:'Pick up 1,000 pieces',c:()=>S.items>=1e3},
 {id:'p10k',ic:'🧽',n:'Litter Legend',d:'Pick up 10,000 pieces',c:()=>S.items>=1e4},
 {id:'p100k',ic:'🌟',n:'Unstoppable',d:'Pick up 100,000 pieces',c:()=>S.items>=1e5},
 {id:'gold1',ic:'✨',n:'Gold Digger',d:'Find your first golden piece',c:()=>A.st.gold>=1},
 {id:'gold25',ic:'👑',n:'Midas Touch',d:'Find 25 golden pieces',c:()=>A.st.gold>=25},
 {id:'full',ic:'♻️',n:'Full Load',d:'Dump a completely full bag',c:()=>A.st.full>=1},
 {id:'combo',ic:'🔥',n:'Combo King',d:'Reach a ×100 combo',c:()=>A.st.maxc>=100},
 {id:'d1',ic:'🏅',n:'Spotless Block',d:'Clean a whole district',c:()=>nDone()>=1},
 {id:'d3',ic:'🏆',n:'Neighbourhood Hero',d:'Clean 3 districts',c:()=>nDone()>=3},
 {id:'m10',ic:'📋',n:'Go-Getter',d:'Complete 10 missions',c:()=>A.md>=10},
 {id:'m50',ic:'🎖️',n:'Mission Master',d:'Complete 50 missions',c:()=>A.md>=50},
 {id:'rac',ic:'🦝',n:'Raccoon Wrangler',d:'Catch a thieving raccoon',c:()=>A.st.rac>=1},
 {id:'chest',ic:'💎',n:'Treasure Hunter',d:'Open a buried treasure chest',c:()=>A.st.chest>=1},
 {id:'party',ic:'🎉',n:'Party Animal',d:'Dump trash at a Street Party',c:()=>A.st.party>=1},
 {id:'explore',ic:'🧭',n:'Explorer',d:'Visit all 9 districts',c:()=>popc(A.vis)>=9},
 {id:'mil',ic:'💰',n:'Millionaire',d:'Earn $1M in total',c:()=>S.total>=1e6}];
const achQ=[];let achT=0;
const nAch=()=>ACH.reduce((n,a)=>n+(A.ach[a.id]?1:0),0);
const achUnlock=(a,silent)=>{if(A.ach[a.id])return;A.ach[a.id]=1;if(silent)return;const r=rwd(4);pay(r);achQ.push({a,r});};
const achCheck=silent=>{for(const a of ACH)if(!A.ach[a.id]&&a.c())achUnlock(a,silent);};
const achShow=()=>{const q=achQ.shift();if(!q)return;const e=document.createElement('div');e.className='a-ap';e.innerHTML=`<div class="a-api">${q.a.ic}</div><div><small>Achievement unlocked!</small><b></b><span></span></div>`;e.querySelector('b').textContent=q.a.n;e.querySelector('span').textContent=q.a.d+' · +$'+fmt(q.r);
 while(achsEl.children.length>=2)achsEl.firstChild.remove();achsEl.appendChild(e);setTimeout(()=>e.remove(),4300);achSnd();setTimeout(()=>{if(e.isConnected){uiBurst(e.querySelector('.a-api'));coinsFrom(e,6);}},250);};

/* ---------- top banners ---------- */
let distT=0,evShown=false;
const topSync=()=>{const off=(evShown?60:0)+(distT>rnow()?46:0);hudEl.style.setProperty('--a-top',off+'px');};
const showDist=(d,big,sub)=>{distEl.className=big?'a-big':'';distEl.innerHTML=`<span class="a-di">${big?'🏆':DIC[d]}</span><div><b></b><span class="a-ds"></span></div>`;
 distEl.querySelector('b').textContent=big?DN[d]+' is spotless!':DN[d];distEl.querySelector('.a-ds').textContent=sub||(A.dd>>d&1?'Spotless ✨':dPctS(d)+' clean');
 distEl.style.animation='none';void distEl.offsetWidth;distEl.style.animation='';distT=rnow()+(big?5.5:3.2)*dbgHold;topSync();};
const dComplete=(d,silent)=>{if(A.dd>>d&1)return;A.dd|=1<<d;if(silent)return;const r=rwd(15);pay(r);
 showDist(d,true,`+$${fmt(r)} · dumping now pays +${Math.round(dBonus()*100)}%`);sfx.big();setTimeout(achSnd,700);
 burst(P.x,P.y+2.6,P.z,150,['#ffd23f','#3ad59f','#4facfe','#ff5f6d','#c77dff','#ffffff'],5,.16,1.6,4,5);
 for(let q=0;q<24&&fcoins.length<70;q++)fcoins.push({sx:W/2+rnd(-90,90),sy:118,t:-q*.04,dur:rnd(.5,.85),cx:rnd(0,W/2),cy:rnd(120,260)});
 for(let q=0;q<4;q++)setTimeout(()=>{if(distEl.isConnected)uiBurst(distEl);},q*260);
 toast(`🏆 District bonus: dumping now pays +${Math.round(dBonus()*100)}%`);achCheck();};
const dCheck=()=>{for(let d=0;d<9;d++)if(dAl[d]<=0&&!(A.dd>>d&1))dComplete(d);};
const dScan=n=>{const e=Math.min(NS,dCur+n);for(let i=dCur;i<e;i++){const a=salive[i];if(a!==0){const d=dOf[i];dTmp[d]++;tTmp[sty[i]]++;if(a===1&&dAl[d]<=REMN&&remN[d].length<REMN)remN[d].push(i);}}dCur=e;
 if(dCur>=NS){for(let d=0;d<9;d++){dAl[d]=dTmp[d];const t=rem[d];rem[d]=remN[d];remN[d]=t;t.length=0;}for(let t=0;t<10;t++)tAl[t]=tTmp[t];dTmp.fill(0);tTmp.fill(0);dCur=0;dCheck();}};

/* ---------- 3D props for events (cheap merged primitives) ---------- */
const segM=(a,b,r)=>{const o=new THREE.Object3D(),d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length();o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);o.quaternion.setFromUnitVectors(UPV,d.normalize());o.scale.set(r,L,r);o.updateMatrix();return o.matrix.clone();};
const addMesh=(geo,mat,shadow)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=!!shadow;m.receiveShadow=false;m.visible=false;m.rotation.order='YXZ';world.add(m);return m;};
// raccoon (faces +z)
const RAC={on:false,x:0,z:0,ang:0,state:'flee',st:0,rt:0,spd:0,seed:0,poof:0,tt:0,ct:0};
RAC.m=addMesh(mergeGeos([[G.sph,Mx(0,.26,0,0,.2,.17,.3),'#7b7b84'],[G.sph,Mx(0,.21,.04,0,.15,.11,.22),'#b9b9c2'],[G.sph,Mx(0,.37,.3,0,.15,.13,.14),'#8b8b94'],[G.box,Mx(0,.395,.4,0,.27,.06,.07),'#232328'],
 [G.sph,Mx(.065,.405,.43,0,.03),'#ffffff'],[G.sph,Mx(-.065,.405,.43,0,.03),'#ffffff'],[G.sph,Mx(.068,.405,.455,0,.015),'#111111'],[G.sph,Mx(-.068,.405,.455,0,.015),'#111111'],
 [G.sph,Mx(0,.34,.44,0,.06,.05,.07),'#e4e4ea'],[G.sph,Mx(0,.355,.505,0,.022),'#111111'],[G.cone,Mx(.09,.5,.28,0,.05,.09,.04),'#55555c'],[G.cone,Mx(-.09,.5,.28,0,.05,.09,.04),'#55555c'],
 ...[[.11,.16],[-.11,.16],[.11,-.16],[-.11,-.16]].map(([x,z])=>[G.cyl8,Mx(x,.08,z,0,.035,.16,.035),'#3a3a40']),
 ...[0,1,2,3,4].map(k=>[G.sph,Mx(0,.3+k*.045,-.3-k*.085,0,.075-k*.006,.075-k*.006,.07),k%2?'#2b2b30':'#c4c4cc']),
 [G.sph,Mx(0,.47,-.06,0,.14,.13,.14),'#1d2b24'],[G.cone,Mx(0,.61,-.06,0,.035,.07,.035),'#1d2b24'],[G.tor,Mx(0,.585,-.06,0,.032,.032,.032,PI/2),'#f4d35e']]),VCM,true);
// litter bug pedestrian (faces +z)
const LB={on:false,x:0,z:0,x1:0,z1:0,spd:1.7,dropT:1,caught:false,fade:0,walk:0,ang:0};
LB.m=addMesh(mergeGeos([[G.cyl8,Mx(.1,.42,0,0,.075,.84,.075),'#2f3e66'],[G.cyl8,Mx(-.1,.42,0,0,.075,.84,.075),'#2f3e66'],[G.box,Mx(.1,.05,.05,0,.13,.1,.24),'#222222'],[G.box,Mx(-.1,.05,.05,0,.13,.1,.24),'#222222'],
 [G.cyl,Mx(0,1.13,0,0,.22,.62,.16),'#7cb518'],[G.cyl8,Mx(.27,1.1,0,0,.055,.56,.055,0,.18),'#7cb518'],[G.cyl8,Mx(-.27,1.1,0,0,.055,.56,.055,0,-.18),'#7cb518'],[G.sph,Mx(.32,.8,0,0,.06),'#f1c27d'],[G.sph,Mx(-.32,.8,0,0,.06),'#f1c27d'],
 [G.sph,Mx(0,1.6,0,0,.15,.17,.15),'#f1c27d'],[G.sph,Mx(.055,1.63,.135,0,.022),'#222222'],[G.sph,Mx(-.055,1.63,.135,0,.022),'#222222'],[G.cyl,Mx(0,1.73,0,0,.16,.08,.16),'#e63946'],[G.box,Mx(0,1.7,.15,0,.26,.025,.17),'#e63946'],
 [G.sph,Mx(-.18,1.15,-.24,0,.22,.27,.18),'#c1121f'],[G.sph,Mx(-.1,1.43,-.2,0,.06),'#ffd23f']]),VCM,true);
// buried treasure chest (lid separate)
const chestMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.15,emissive:lin('#ffb703'),emissiveIntensity:0});
const CH={on:false,x:0,z:0,ang:0,open:0,opening:false,sink:0,endT:0,hot:0};
CH.g=new THREE.Group();CH.g.visible=false;world.add(CH.g);
{const b=new THREE.Mesh(mergeGeos([[G.box,Mx(0,.22,0,0,.8,.44,.52),'#8b5a2b'],[G.box,Mx(.3,.22,0,0,.07,.46,.54),'#ffd23f'],[G.box,Mx(-.3,.22,0,0,.07,.46,.54),'#ffd23f'],[G.box,Mx(0,.36,.265,0,.12,.14,.03),'#ffd23f'],[G.box,Mx(0,.42,0,0,.74,.03,.46),'#ffe066'],
 ...[0,1,2,3,4,5].map(k=>[G.cyl,Mx(-.25+k*.1,.45,(k%2)*.08-.04,0,.05,.015,.05),'#ffd23f'])]),chestMat);b.castShadow=true;CH.g.add(b);
 CH.lid=new THREE.Group();CH.lid.position.set(0,.44,-.26);CH.g.add(CH.lid);
 const lg=new THREE.CylinderGeometry(1,1,1,14,1,false,0,PI);const l=new THREE.Mesh(mergeGeos([[ni(lg),Mx(0,0,.26,0,.26,.8,.26,0,PI/2),'#9a6634'],[ni(lg),Mx(.3,0,.26,0,.27,.07,.27,0,PI/2),'#ffd23f'],[ni(lg),Mx(-.3,0,.26,0,.27,.07,.27,0,PI/2),'#ffd23f']]),chestMat);l.castShadow=true;CH.lid.add(l);}
// party balloons around the recycling center
const BAL={on:false,fly:0,y:0};
{const parts=[],cols=['#ff5d8f','#ffd23f','#4facfe','#3ad59f','#c77dff','#ff7b00'];let q=0;
 for(const cx of[-7.6,7.6]){const cz=5.4,ay=CURB+.3;parts.push([G.box,Mx(cx,CURB+.15,cz,0,.3,.3,.3),'#e63946']);
  for(let k=0;k<6;k++){const a=k/6*TAU,bx=cx+Math.cos(a)*.55,bz=cz+Math.sin(a)*.55,by=3.5+((k*37)%10)/10*1.1;parts.push([G.sph,Mx(bx,by,bz,0,.36,.44,.36),cols[q++%cols.length]]);parts.push([G.cone,Mx(bx,by-.47,bz,0,.06,.08,.06),cols[(q-1)%cols.length]]);parts.push([G.cyl8,segM([bx,by-.5,bz],[cx,ay,cz],.012),'#f4f4f4']);}}
 BAL.m=addMesh(mergeGeos(parts),VCM,false);BAL.m.position.set(ST.x,0,ST.z);}
// bonus gifts (one instanced mesh)
const GMAX=40,GF=[];
const giftMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,emissive:lin('#ff9ec4'),emissiveIntensity:.18});
const giftIM=new THREE.InstancedMesh(mergeGeos([[G.box,Mx(0,.16,0,0,.3,.3,.3),'#ffffff'],[G.box,Mx(0,.16,0,0,.316,.316,.08),'#fff0b0'],[G.box,Mx(0,.16,0,0,.08,.316,.316),'#fff0b0'],[G.sph,Mx(.06,.34,0,0,.07,.05,.05),'#fff0b0'],[G.sph,Mx(-.06,.34,0,0,.07,.05,.05),'#fff0b0']]),giftMat,GMAX);
{const gc=['#ff4d8d','#4facfe','#ffb703','#3ad59f','#c77dff'];for(let k=0;k<GMAX;k++)giftIM.setColorAt(k,tmpC2.set(gc[k%5]).convertSRGBToLinear());giftIM.count=0;giftIM.frustumCulled=false;giftIM.visible=false;giftIM.castShadow=false;world.add(giftIM);}
const gdm=new THREE.Object3D();
// light beam marking a visit target
const beamTex=new THREE.CanvasTexture(mk(4,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.6,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=gr;g.fillRect(0,0,w,h);}));
const beam=new THREE.Mesh(new THREE.CylinderGeometry(.75,1,22,18,1,true),new THREE.MeshBasicMaterial({map:beamTex,color:lin('#ffd23f'),transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false}));
beam.visible=false;beam.renderOrder=4;world.add(beam);

/* ---------- click detection on event objects (works through the normal clean click) ---------- */
let lastAct=-1;
const aimHit=(x,z,rad,ax,az,R)=>{if(Math.hypot(ax-x,az-z)<R+rad)return true;const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);if(d>reachD()+1.3+rad)return false;if(d<1.3)return true;const f=fwd();return(dx*f[0]+dz*f[1])/d>.88;};
const clickCheck=()=>{if(act.t<0||act.start===lastAct)return;lastAct=act.start;const ax=act.Aw[0],az=act.Aw[2],R=Math.max(1.05,radius()+.55);
 if(EV&&!EV.endT&&EV.d.hit)EV.d.hit(EV,ax,az,R);
 for(const g of GF)if(g.fly<0&&Math.hypot(g.x-ax,g.z-az)<Math.max(1,radius()+.35)){g.fly=0;g.v=rwd(1.2);g.x0=g.x;g.y0=g.y;g.z0=g.z;}};

/* ---------- world events ---------- */
let EV=null;
const dropGift=(x,z)=>{if(GF.length>=GMAX)return;const p=freeNear(x,z)||[x,z];GF.push({x:p[0],z:p[1],y:hAt(p[0],p[1]),t:0,fly:-1,ph:Math.random()*6,v:0});};
const EVD={
 raccoon:{ic:'🦝',name:'Raccoon Raid!',dur:35,th:'rac',w:1,ok:()=>bag.n>=Math.max(6,cap()*.25)&&stDist()>zoneR()+4,
  start(e){const f=fwd(),fa=Math.atan2(f[0],f[1]);let sp=null;for(let k=0;k<30&&!sp;k++){const a=fa+(k%2?1:-1)*(.5+k*.1),r=2.6+k*.06,x=P.x+Math.sin(a)*r,z=P.z+Math.cos(a)*r;if(!blocked(x,z,.35))sp=[x,z];}if(!sp)return false;
   const n=Math.max(1,Math.ceil(bag.n*.35)),v=bag.val*n/bag.n;bag.n-=n;bag.val=Math.max(0,bag.val-v);e.n=n;e.v=v;
   Object.assign(RAC,{on:true,x:sp[0],z:sp[1],state:'flee',st:2.4,rt:0,spd:0,seed:Math.random()*9,poof:0,tt:2,ct:0,ang:Math.atan2(sp[0]-P.x,sp[1]-P.z)});RAC.m.visible=true;RAC.m.scale.setScalar(1.7);
   chitter();ftext(MK.bag.x,MK.bag.y+.4,MK.bag.z,'-'+fmt(n),'#ff8fa3',28,1.3);burst(MK.bag.x,MK.bag.y,MK.bag.z,18,['#1d2b24','#c9b994','#ffffff'],2,.08,.6,3);},
  sub:e=>`It stole ${fmt(e.n)} pieces! Click it to get them back`,
  upd(e,dt){const r=RAC,dx=r.x-P.x,dz=r.z-P.z,d=Math.hypot(dx,dz)||.01;r.spd=0;
   if(r.state==='rest'){r.rt-=dt;if(r.rt<=0){r.state='flee';r.st=rnd(2.8,4.2);}}
   else if(r.state==='taunt'){r.ang=angLerp(r.ang,Math.atan2(-dx,-dz),dt*6);r.tt-=dt;if(r.tt<=0){r.tt=rnd(2.5,4);ftext(r.x,1.5,r.z,pick(['Hee hee!','😜','Too slow!','Nyah!']),'#ffffff',20,1.1);chitter();}if(d<9){r.state='flee';r.st=Math.max(r.st,2);}}
   else{if(d>14)r.state='taunt';else{r.spd=Math.min(speedOf()*1.18,8.5);r.st-=dt;if(r.st<=0){r.state='rest';r.rt=rnd(1.3,1.8);}}}
   if(r.spd>0){let vx=dx/d,vz=dz/d;vx+=(r.x<14?1:r.x>MW-14?-1:0)*1.4;vz+=(r.z<14?1:r.z>MD-14?-1:0)*1.4;const want=Math.atan2(vx,vz)+Math.sin(aT*1.7+r.seed)*.55,step=r.spd*dt;let moved=false;
    for(const off of[0,.45,-.45,.9,-.9,1.4,-1.4,2,-2,2.6,-2.6]){const a=want+off,mx=Math.sin(a)*step,mz=Math.cos(a)*step;if(!blocked(r.x+mx,r.z+mz,.32)){r.x+=mx;r.z+=mz;r.ang=angLerp(r.ang,a,dt*12);moved=true;break;}}
    if(!moved){r.state='rest';r.rt=1;}}
   r.ct-=dt;if(r.ct<=0&&d<22){r.ct=rnd(2,3.5);chitter();}},
  hit(e,ax,az,R){if(!aimHit(RAC.x,RAC.z,.5,ax,az,R))return;const space=Math.max(0,cap()-bag.n-P.incoming),ret=Math.min(e.n,space),vr=e.v*ret/e.n,over=e.v-vr;bag.n+=ret;bag.val+=vr;if(over>0)addCoins(over*sellMult());
   const b=rwd(4);pay(b);A.st.rac++;ftext(RAC.x,1.5,RAC.z,'Got it! +$'+fmt(b),'#ffe066',30,1.6);burst(RAC.x,.7,RAC.z,50,['#8b8b94','#c4c4cc','#ffd23f','#ffffff'],3,.12,.9,4);sfx.gold();chitter();bagBulge=1;
   e.res=`Caught it! ${fmt(e.n)} pieces back${over>0?' (extra sold)':''} and +$${fmt(b)}`;RAC.on=false;RAC.poof=.35;evFinish('ok');},
  end(e,why){if(why!=='ok'){e.res='The raccoon got away with your trash…';if(RAC.on){burst(RAC.x,.5,RAC.z,24,['#c9b994','#ffffff'],2,.15,.7,2);RAC.on=false;RAC.poof=.35;}}}},
 golden:{ic:'✨',name:'Golden Hour!',dur:30,th:'gold',w:1,ok:()=>aliveN>3000,
  start(e){e.N=clamp(Math.round(income()*30/(24*3.9*vmult())),6,160);e.L=[];e.S=new Set();e.got=0;e.tt=1.5;e.near=0;if(!goldMark(e,Math.ceil(e.N*.6),16)&&!goldMark(e,Math.ceil(e.N*.6),32))return false;
   sfx.gold();burst(P.x,P.y+1.6,P.z,70,['#ffd23f','#fff3a3','#ffb703'],4,.13,1.3,3,3);},
  sub:e=>e.near>0?`${e.near} golden piece${e.near>1?'s':''} near you, each worth ×25!`:'Keep cleaning, more trash is turning gold!',
  upd(e,dt){let c=0,nr=0;for(const i of e.L){if(salive[i]!==1||!sgold[i])continue;const ax=Math.abs(sx[i]-P.x),az=Math.abs(sz[i]-P.z);if(ax<26&&az<26){nr++;if(Math.random()<dt*3.5)addP(sx[i]+rnd(-.15,.15),sy[i]+.25,sz[i]+rnd(-.15,.15),0,rnd(.7,1.3),0,.9,.13,'#ffe066',0,1);}if(++c>200)break;}e.near=nr;
   e.tt-=dt;if(e.tt<=0&&e.L.length<e.N){e.tt=1.5;goldMark(e,Math.max(1,Math.round(e.N*.4/18)),7);}},
  end(e){for(const i of e.L)if(salive[i]===1&&sgold[i]){sgold[i]=0;goldSet.delete(i);colorSlot(i);}e.res=e.got?`You grabbed ${e.got} golden piece${e.got>1?'s':''}!`:'The golden glow faded away';}},
 chest:{ic:'💎',name:'Treasure Hunt!',dur:60,th:'chest',w:1,ok:()=>true,
  start(e){const s=findSpot();if(!s)return false;Object.assign(CH,{on:true,x:s[0],z:s[1],ang:Math.random()*TAU,open:0,opening:false,sink:0,endT:0,hot:0,up:0,rise:0});CH.g.visible=true;CH.g.scale.setScalar(1.25);
   const a=Math.random()*TAU,r=rnd(3,8);e.hx=s[0]+Math.cos(a)*r;e.hz=s[1]+Math.sin(a)*r;e.pd=Math.hypot(s[0]-P.x,s[1]-P.z);e.trend=0;e.tt=0;e.bt=0;},
  sub(e){const d=Math.hypot(CH.x-P.x,CH.z-P.z),h=d<5?'🔥 Red hot! Right here, click it!':d<12?'🔥 Hot!':d<25?'♨️ Warm':d<45?'❄️ Cool':'🧊 Cold';return h+(d<5?'':e.trend>0?' · getting warmer':e.trend<0?' · getting colder':' · find the buried chest');},
  upd(e,dt){const d=Math.hypot(CH.x-P.x,CH.z-P.z);e.tt-=dt;if(e.tt<=0){e.tt=.7;e.trend=d<e.pd-.7?1:d>e.pd+.7?-1:0;e.pd=d;}CH.hot=clamp(1-d/14,0,1);if(d<6&&!CH.up){CH.up=1;burst(CH.x,hAt(CH.x,CH.z)+.2,CH.z,26,['#c9b994','#b8a684','#ffe066'],2.2,.14,.7,4,2.5);tone(330,.2,'triangle',.08,2);}
   if(d<14&&Math.random()<dt*(d<6?16:6))addP(CH.x+rnd(-.5,.5),hAt(CH.x,CH.z)+.35,CH.z+rnd(-.5,.5),0,rnd(.9,1.8),0,1.1,.15,'#ffe066',0,1);
   e.bt-=dt;if(d<38&&e.bt<=0){e.bt=clamp(d/14,.18,2.4);tone(500+(1-d/38)*900,.06,'sine',.06);}},
  hit(e,ax,az,R){if(CH.opening||!aimHit(CH.x,CH.z,.6,ax,az,R))return;CH.opening=true;const r=rwd(15);pay(r);A.st.chest++;
   const y=hAt(CH.x,CH.z)+.6;ftext(CH.x,y+1,CH.z,'+$'+fmt(r),'#ffe066',36,1.9);burst(CH.x,y,CH.z,90,['#ffd23f','#fff3a3','#ffb703','#ffffff'],3.5,.14,1.4,6,6);coinFly(CH.x,y,CH.z,16);sfx.big();
   e.res=`You found the treasure! +$${fmt(r)}`;evFinish('ok');},
  end(e,why){CH.endT=rnow()+(why==='ok'?3:0);if(why!=='ok')e.res='The treasure stayed hidden this time…';}},
 litter:{ic:'🎁',name:'Litter Bug!',dur:46,th:'litter',w:1,ok:()=>true,
  start(e){const o=[];for(const X of RX)o.push({v:1,c:X,d:Math.abs(P.x-X)});for(const Z of RZ)o.push({v:0,c:Z,d:Math.abs(P.z-Z)});o.sort((a,b)=>a.d-b.d);const r=o[Math.random()<.75?0:1];
   const side=(r.v?P.x:P.z)<r.c?-1:1,lane=r.c+side*1.6,along=r.v?P.z:P.x,lim=r.v?MD:MW;let dir=Math.random()<.5?1:-1;let s0=clamp(along-dir*20,6,lim-6),s1=clamp(s0+dir*46,6,lim-6);
   if(Math.abs(s1-s0)<30){dir=-dir;s0=clamp(along-dir*20,6,lim-6);s1=clamp(s0+dir*46,6,lim-6);}if(Math.abs(s1-s0)<20)return false;
   const p0=r.v?[lane,s0]:[s0,lane],p1=r.v?[lane,s1]:[s1,lane];Object.assign(LB,{on:true,x:p0[0],z:p0[1],x1:p1[0],z1:p1[1],spd:1.7,dropT:1.2,caught:false,fade:0,walk:0,ang:Math.atan2(p1[0]-p0[0],p1[1]-p0[1])});LB.m.visible=true;LB.m.scale.setScalar(1);e.got=0;e.gv=0;},
  sub(e){let n=0;for(const g of GF)if(g.fly<0)n++;return LB.on?`Grab the gifts they drop! ${n} on the ground`:n?`Grab them before they vanish! ${n} left`:'All gifts collected!';},
  upd(e,dt){if(LB.on){const dx=LB.x1-LB.x,dz=LB.z1-LB.z,d=Math.hypot(dx,dz);if(d<.3){LB.on=false;LB.fade=.5;burst(LB.x,1,LB.z,20,['#ffffff','#c7f9ff'],2,.15,.6,2);}else{const s=Math.min(d,LB.spd*dt);LB.x+=dx/d*s;LB.z+=dz/d*s;LB.walk+=s;LB.ang=Math.atan2(dx,dz);}
    LB.dropT-=dt;if(LB.on&&LB.dropT<=0){LB.dropT=LB.caught?.9:1.45;const f=[Math.sin(LB.ang),Math.cos(LB.ang)];dropGift(LB.x-f[0]*.6+rnd(-.5,.5),LB.z-f[1]*.6+rnd(-.5,.5));}}
   if(e.t<5)for(const g of GF)g.blink=1;},
  hit(e,ax,az,R){if(!LB.on||LB.caught||!aimHit(LB.x,LB.z,.45,ax,az,R))return;LB.caught=true;LB.spd=3.1;ftext(LB.x,2.2,LB.z,'Oops! Sorry!','#ffffff',26,1.5);for(let k=0;k<4;k++){const a=k/4*TAU+.4;dropGift(LB.x+Math.cos(a)*1.2,LB.z+Math.sin(a)*1.2);}tone(300,.15,'square',.05,.7);},
  end(e){e.res=e.got?`You grabbed ${e.got} gift${e.got>1?'s':''} for +$${fmt(e.gv)}!`:'The gifts vanished…';for(const g of GF)if(g.fly<0)g.gone=.3;if(LB.on){LB.on=false;LB.fade=.5;}}},
 party:{ic:'🎉',name:'Street Party!',dur:40,th:'party',w:.9,ok:()=>!!S.firstSell,
  start(e){BAL.on=true;BAL.fly=0;BAL.m.visible=true;BAL.m.position.y=0;e.v=0;e.max=rwd(25);e.bt=0;e.bi=0;e.nt=0;if(stDist()>30)toast('🎉 Street Party at the ♻ Recycling Center! Dumping pays double');},
  sub:e=>e.v>=e.max?`Party bonus maxed out! +$${fmt(e.v)}`:e.v>0?`Double coins! Bonus so far +$${fmt(e.v)}`:'Dump at the ♻ for double coins!',
  upd(e,dt){const d=stDist();if(d<75){const n=Math.random()<dt*45?2:0;for(let k=0;k<n;k++)addP(ST.x+rnd(-12,12),rnd(7,10),ST.z+rnd(-9,12),rnd(-.5,.5),rnd(-.4,0),rnd(-.5,.5),4,rnd(.12,.2),pick(['#ff5d8f','#ffd23f','#4facfe','#3ad59f','#c77dff','#ff7b00']),1.2,0);}
   e.bt-=dt;if(e.bt<=0){e.bt=.19;const sc=[0,4,7,9,12,9,7,4,2,5,9,12,14,12,9,5],v=.045*clamp(1-d/55,0,1);if(v>.004)tone(392*2**(sc[e.bi%16]/12),.16,'triangle',v);if(e.bi%4===0&&v>.004)noise(.08,2400,1800,1,v*.8);e.bi++;}
   if(dumping){e.nt-=dt;if(e.nt<=0){e.nt=.7;ftext(ST.x+rnd(-2.5,2.5),5.6,ST.z+4.5,'×2!','#ff5fa2',32,1);}}},
  end(e){BAL.fly=1;e.res=e.v>0?`Party's over! You earned an extra $${fmt(e.v)}`:'The party wrapped up. Catch the next one!';}},
 sprint:{ic:'⏱️',name:'Clean Sprint!',dur:30,th:'sprint',w:.8,ok:()=>bag.n<cap()*.5&&aliveN>8000,
  start(e){const sp=cap()-bag.n-P.incoming;e.n=niceN(Math.min(baseGrab()*(30/baseCd())*.5,sp*.9));if(e.n<10)return false;e.p=0;},
  sub:e=>`Pick up ${fmt(e.n)} pieces in time: ${fmt(e.p)}/${fmt(e.n)}`,prog:e=>e.p/e.n,
  end(e,why){if(why==='ok'){const r=rwd(8);pay(r);e.res=`Sprint complete! +$${fmt(r)}`;ftext(P.x+fwd()[0]*2.5,P.y+1.8,P.z+fwd()[1]*2.5,'+$'+fmt(r),'#ffe066',30,1.5);misSnd();coinFly(P.x+fwd()[0]*2,P.y+1.4,P.z+fwd()[1]*2,10);}else e.res=`Time's up! ${fmt(e.p)}/${fmt(e.n)}. So close!`;}}};
const goldMark=(e,n,R)=>{const c=[];query(P.x,P.z,R,i=>{if(sty[i]&&salive[i]===1&&!sgold[i]){const dx=sx[i]-P.x,dz=sz[i]-P.z;if(dx*dx+dz*dz<R*R)c.push(i);}});if(!c.length)return false;
 for(let k=0;k<n&&c.length&&e.L.length<e.N;k++){const j=Math.floor(Math.random()*c.length),i=c[j];c[j]=c[c.length-1];c.pop();sgold[i]=1;goldSet.add(i);colorSlot(i);e.L.push(i);e.S.add(i);if(R<10)burst(sx[i],sy[i]+.2,sz[i],8,['#ffd23f','#fff3a3'],1.2,.08,.6,2);}return true;};
const findSpot=()=>{for(let k=0;k<400;k++){const i=Math.floor(Math.random()*NS);if(salive[i]!==1)continue;const x=sx[i],z=sz[i],d=Math.hypot(x-P.x,z-P.z);if(d<30||d>75||Math.hypot(x-ST.x,z-ST.z)<12||blocked(x,z,.65))continue;return[x,z];}
 for(let k=0;k<300;k++){const a=Math.random()*TAU,r=rnd(30,70),x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r;if(x<3||z<3||x>MW-3||z>MD-3||blocked(x,z,.65))continue;return[x,z];}return null;};
const evIc=evEl.querySelector('.a-evi'),evT=evEl.querySelector('.a-evt'),evS=evEl.querySelector('.a-evs'),evB=evEl.querySelector('.a-evb i'),evTm=evEl.querySelector('.a-evtm');const EL={};
const evStart=k=>{const d=EVD[k];if(!d)return false;const e={k,d,t:d.dur,dur:d.dur,res:'',endT:0};EV=e;if(d.start(e)===false){EV=null;return false;}
 A.evN++;A.st.ev++;A.lastEv=k;evEl.dataset.th=d.th;evEl.classList.remove('hidden','a-end');evEl.style.animation='none';void evEl.offsetWidth;evEl.style.animation='';evIc.textContent=d.ic;evT.textContent=d.name;for(const q in EL)delete EL[q];evShown=true;topSync();evSnd();return true;};
const evFinish=why=>{const e=EV;if(!e||e.endT)return;e.endT=rnow();try{e.d.end&&e.d.end(e,why);}catch(err){}evEl.classList.add('a-end');A.evT=rnd(120,240);
 if(why==='ok')setTimeout(()=>{if(evEl.isConnected&&!evEl.classList.contains('hidden'))uiBurst(evEl);},60);};
const evRandom=()=>{const w={};for(const k in EVD)if(k!==A.lastEv&&EVD[k].ok())w[k]=EVD[k].w;if(A.evN===0&&w.chest)return evStart('chest');for(let t=0;t<6;t++){const ks=Object.keys(w);if(!ks.length)break;const k=pickW(w);if(evStart(k))return true;delete w[k];}A.evT=25;return false;};

/* ---------- mission log (J) ---------- */
let logOpen=false,logT=0;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const logRender=()=>{let h='<div class="a-lc"><h3>Missions <small>'+A.md+' done</small></h3>';
 for(const m of A.m){if(!m)continue;const p=m.done?1:clamp(mProg(m),0,1);h+=`<div class="a-lm"><span>${m.done?'✓':mIcon(m)}</span><div><b>${esc(mText(m))}</b><i style="width:${(p*100).toFixed(1)}%"></i></div><em>${m.k==='none'?'':'+$'+fmt(m.rw||0)}</em></div>`;}
 h+='<h3>Districts <small>'+nDone()+'/9 spotless'+(nDone()?' · dumping +'+Math.round(dBonus()*100)+'%':'')+'</small></h3>';
 for(let d=0;d<9;d++){const done=A.dd>>d&1,p=done?100:dPct(d);h+=`<div class="a-ld${done?' a-ok':''}${d===curD?' a-here':''}"><span>${DIC[d]}</span><b>${DN[d]}</b><div><i style="width:${p.toFixed(1)}%"></i></div><em>${done?'✨':dPctS(d)}</em></div>`;}
 h+='</div><div class="a-lc"><h3>Achievements <small>'+nAch()+'/'+ACH.length+'</small></h3><div class="a-lg">';
 for(const a of ACH){const ok=A.ach[a.id];h+=`<div class="a-la${ok?' a-ok':''}"><span>${ok?a.ic:'🔒'}</span><div><b>${esc(a.n)}</b><small>${esc(a.d)}</small></div></div>`;}
 h+=`</div><div class="a-lst">Events seen <b>${A.st.ev}</b> · Chests <b>${A.st.chest}</b> · Raccoons caught <b>${A.st.rac}</b> · Golden pieces <b>${fmt(A.st.gold)}</b></div><div class="a-lft">Press <kbd>J</kbd> to close</div></div>`;logEl.innerHTML=h;};
const toggleLog=v=>{logOpen=v===undefined?!logOpen:!!v;logEl.classList.toggle('hidden',!logOpen);misEl.classList.toggle('a-hide',logOpen);if(logOpen){logRender();logT=.5;tone(880,.06,'triangle',.06);}else tone(660,.06,'triangle',.05);};

/* ---------- fx overlay: compact markers for raccoon / visit target / litter bug ---------- */
const markAt=(x,y,z,ic,col)=>{const g=fctx,dx=x-P.x,dz=z-P.z,dist=Math.hypot(dx,dz),[px,py,pz]=w2s(x,y,z);g.save();
 if(pz<1&&px>40&&px<W-40&&py>70&&py<H-120){const b=Math.sin(aT*4)*4;g.translate(px,py-24+b);g.font='800 15px "Baloo 2",sans-serif';const t=ic+' '+Math.round(dist)+'m',w=g.measureText(t).width+18;g.fillStyle=col;rrect(g,-w/2,-13,w,25,12);g.fill();g.beginPath();g.moveTo(-6,11);g.lineTo(6,11);g.lineTo(0,19);g.closePath();g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,0,0);}
 else{const rt=[Math.cos(P.yaw),-Math.sin(P.yaw)],f=fwd(),a=Math.atan2(dx*rt[0]+dz*rt[1],dx*f[0]+dz*f[1]);const ex=W/2+Math.sin(a)*W*.38,ey=clamp(H/2-Math.cos(a)*H*.34,95,H-150);g.translate(ex,ey);
  g.fillStyle=col;g.strokeStyle='#fff';g.lineWidth=3;circ(g,0,0,18);g.fill();g.stroke();g.save();g.rotate(a);g.beginPath();g.moveTo(-8,-21);g.lineTo(0,-31);g.lineTo(8,-21);g.closePath();g.fill();g.stroke();g.restore();
  g.font='17px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(ic,0,1);g.font='800 13px "Baloo 2",sans-serif';g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.55)';g.strokeText(Math.round(dist)+'m',0,32);g.fillText(Math.round(dist)+'m',0,32);}
 g.restore();};
const fxHook=()=>{if(!playing)return;if(RAC.on)markAt(RAC.x,1.25,RAC.z,'🦝','#b5651d');if(LB.on)markAt(LB.x,2.3,LB.z,'🎁','#9b5de5');const v=A.m.find(m=>m&&m.k==='visit'&&!m.done);if(v){const l=LM[v.lm];markAt(l.x,2.6,l.z,'📍','#e09f00');}};
let fxOn=false;
const fxSync=()=>{const need=RAC.on||LB.on||A.m.some(m=>m&&m.k==='visit'&&!m.done);if(need!==fxOn){fxOn=need;if(need)HOOK.fx.push(fxHook);else{const k=HOOK.fx.indexOf(fxHook);if(k>=0)HOOK.fx.splice(k,1);}}};

/* ---------- hooks ---------- */
HOOK.collect.push((i,owner,val)=>{const d=dOf[i],t=sty[i];dAl[d]--;tAl[t]--;if(i<dCur){dTmp[d]--;tTmp[t]--;}
 if(owner===P){PB[pbI]++;QB[qbI]++;const g=sgold[i];if(!g)avgV=avgV?avgV*.985+val*.015:val;if(g){A.st.gold++;if(EV&&EV.k==='golden'&&!EV.endT&&EV.S.has(i))EV.got++;}
  for(const m of A.m){if(!m||m.done)continue;if((m.k==='ty'||m.k==='flat')&&t===m.ty)m.p++;else if(m.k==='gold'&&g)m.p++;else if(m.k==='frenzy'&&frenzy>0)m.p++;}
  if(EV&&EV.k==='sprint'&&!EV.endT){EV.p++;if(EV.p>=EV.n)evFinish('ok');}}
 if(dAl[d]<=0&&!(A.dd>>d&1))dComplete(d);});
HOOK.sell.push((v,kind)=>{if(A.dd&&v>0){const b=v*dBonus();addCoins(b,kind==='robot');}
 if(kind!=='sell')return;SB[pbI]+=v;tripV+=v;tripT=aT;for(const m of A.m)if(m&&!m.done&&m.k==='earn')m.p+=v;
 if(EV&&EV.k==='party'&&!EV.endT&&EV.v<EV.max){const b=Math.min(v,EV.max-EV.v);pay(b);EV.v+=b;A.st.party++;}});
HOOK.key.push((c,e)=>{if(c!=='KeyJ')return false;if(!e.repeat)toggleLog();return true;});
let secT=0,mT=0,annD=-1,candD=-1,candT=0;const lastAnn=new Float64Array(9).fill(-99);
HOOK.update.push(dt=>{if(!ready)return;aT+=dt;if(S.a!==A)S.a=A;
 pbT+=dt;if(pbT>=5){pbT-=5;pbI=(pbI+1)%24;PB[pbI]=0;SB[pbI]=0;pbN=Math.min(23,pbN+1);}
 qbT+=dt;while(qbT>=.5){qbT-=.5;qbI=(qbI+1)&63;QB[qbI]=0;}
 if(S.ms<lastMs)lastMs=S.ms;while(lastMs<S.ms){exT+=(MS[lastMs]||{g:0}).g;lastMs++;}
 rsT-=dt;if(rsT<=0){rsT=5;rsTick();}
 if(aT-tripT>2.5)tripV=0;
 if(bag.n>=cap())wasFull=true;else if(bag.n===0&&wasFull){wasFull=false;if(stDist()<zoneR()+3){A.st.full++;for(const m of A.m)if(m&&!m.done&&m.k==='bag')m.p=1;}}
 if(combo>A.st.maxc)A.st.maxc=combo;
 clickCheck();dScan(4000);
 // district entry banner
 const d=dAt(P.x,P.z);if(d!==curD){if(d!==candD){candD=d;candT=0;}candT+=dt;if(candT>.5||curD<0){curD=d;candD=-1;A.vis|=1<<d;if(aT-lastAnn[d]>12){lastAnn[d]=aT;showDist(d);}}}else candD=-1;
 // missions
 for(let k=0;k<3;k++){const m=A.m[k];if(!m||m.done)continue;m.age+=dt;if(m.k!=='none'&&mProg(m)>=1)misDone(k);}
 mT-=dt;if(mT<=0){mT=2;for(let k=0;k<3;k++){const m=A.m[k];if(!m||m.done)continue;m.rw=rwd(m.IS);
  if(m.k==='none'){if(m.age>8){const n=newMission();if(n.k!=='none'){A.m[k]=n;mkCard(k,true);}else m.age=0;}}
  else if((m.age>480&&mProg(m)<.6)||(m.k==='gold'&&goldSet.size===0)){const c=cards[k];if(c&&!c.out){c.out=true;c.el.classList.add('a-out');setTimeout(()=>misReplace(k,true),360);}}}}
 // events
 if(EV&&!EV.endT){EV.t-=dt;try{EV.d.upd&&EV.d.upd(EV,dt);}catch(err){console.warn(err);}if(EV&&!EV.endT&&(EV.t<=0||S.won))evFinish(S.won?'stop':'time');}
 else if(!EV&&!S.won&&aliveN>200){A.evT-=dt;if(A.evT<=0)evRandom();}
 // gifts
 for(let q=GF.length-1;q>=0;q--){const g=GF[q];g.t+=dt;if(g.gone!==undefined){g.gone-=dt;if(g.gone<=0){GF.splice(q,1);}continue;}if(g.fly>=0){g.fly+=dt/.35;if(g.fly>=1){pay(g.v);A.st.gift++;if(EV&&EV.k==='litter'){EV.got++;EV.gv+=g.v;}ftext(MK.bag.x,MK.bag.y+.5,MK.bag.z,'+$'+fmt(g.v),'#ffe066',24,1.1);sfx.coin(6);bagBulge=1;GF.splice(q,1);}continue;}
  if(g.t>60)g.gone=.3;}
 fxSync();secT-=dt;if(secT<=0){secT=1;achCheck();}});
HOOK.visuals.push(dt=>{
 if(RAC.m.visible){const m=RAC.m;let y=hAt(RAC.x,RAC.z),rx=0,rz=0;if(RAC.on){if(RAC.spd>0){y+=Math.abs(Math.sin(aT*17))*.07;rz=Math.sin(aT*17)*.06;}else if(RAC.state==='rest'){rx=-.22;y+=Math.abs(Math.sin(aT*9))*.02;}else y+=Math.abs(Math.sin(aT*7))*.2;}
  m.position.set(RAC.x,y,RAC.z);m.rotation.set(rx,RAC.ang,rz);if(!RAC.on){RAC.poof-=dt;m.scale.setScalar(1.7*Math.max(0,RAC.poof/.35));if(RAC.poof<=0)m.visible=false;}}
 if(LB.m.visible){const m=LB.m,bob=Math.abs(Math.sin(LB.walk*3.4))*.06;m.position.set(LB.x,hAt(LB.x,LB.z)+bob,LB.z);m.rotation.set(0,LB.ang,Math.sin(LB.walk*3.4)*.05);if(!LB.on){LB.fade-=dt;m.scale.setScalar(Math.max(0,LB.fade/.5));if(LB.fade<=0)m.visible=false;}}
 if(CH.g.visible){const now=rnow();if(CH.opening)CH.open=Math.min(1,CH.open+dt*2.5);if(CH.endT&&now>CH.endT){CH.sink+=dt*.8;if(CH.sink>1){CH.g.visible=false;CH.on=false;}}
  if(CH.up)CH.rise=Math.min(1,CH.rise+dt*2.2);const ru=CH.rise<1?1-(1-CH.rise)**3:1;CH.g.position.set(CH.x,hAt(CH.x,CH.z)-.5+.38*ru+(CH.opening?.12*Math.min(1,CH.open*2):0)-CH.sink*.8,CH.z);CH.g.rotation.y=CH.ang;CH.lid.rotation.x=-CH.open*1.9;chestMat.emissiveIntensity=CH.opening?.35:CH.hot*(.18+.14*Math.sin(aT*6));}
 if(BAL.m.visible){if(BAL.fly>0){BAL.fly+=dt;BAL.m.position.y+=dt*(2+BAL.fly*3);if(BAL.fly>4.5){BAL.m.visible=false;BAL.on=false;}}else BAL.m.position.y=Math.sin(aT*1.6)*.15;BAL.m.rotation.y=Math.sin(aT*.7)*.04;}
 if(GF.length||giftIM.visible){let n=0;for(const g of GF){let x=g.x,y=g.y,z=g.z,s=1;if(g.fly>=0){const u=Math.min(1,g.fly);x=lerp(g.x0,MK.bag.x,u);y=lerp(g.y0,MK.bag.y,u)+Math.sin(PI*u)*.6;z=lerp(g.z0,MK.bag.z,u);s=1-.6*u;}
   else{y+=.06+Math.sin(aT*3+g.ph)*.06;if(g.gone!==undefined)s=Math.max(0,g.gone/.3);else if(g.blink&&Math.sin(aT*14)<0)s=.75;else if(g.t<.3)s=g.t/.3;}
   gdm.position.set(x,y,z);gdm.rotation.set(0,aT*1.6+g.ph,0);gdm.scale.setScalar(Math.max(.001,s));gdm.updateMatrix();giftIM.setMatrixAt(n++,gdm.matrix);
   if(g.fly<0&&g.gone===undefined&&Math.random()<dt*2)addP(g.x+rnd(-.2,.2),g.y+.4,g.z+rnd(-.2,.2),0,rnd(.4,.8),0,.8,.1,'#ffe0f0',0,1);}
  giftIM.count=n;giftIM.visible=n>0;if(n)giftIM.instanceMatrix.needsUpdate=true;}
 const v=A.m.find(m=>m&&m.k==='visit'&&!m.done);if(v){const l=LM[v.lm];beam.visible=true;beam.position.set(l.x,hAt(l.x,l.z)+11,l.z);beam.material.opacity=.42+.14*Math.sin(aT*3);beam.rotation.y+=dt*.4;}else beam.visible=false;});
HOOK.hud.push(dt=>{if(!ready)return;const now=rnow();
 // mission cards
 for(let k=0;k<3;k++){const m=A.m[k],c=cards[k];if(!m||!c)continue;
  if(m.done){const el=now-m.dT;if(el>1.7*dbgHold&&!c.out){c.out=true;c.el.classList.add('a-out');}if(el>1.7*dbgHold+.35){misReplace(k,true);}continue;}
  if(c.out)continue;const p=clamp(mProg(m),0,1);setC(c,'ic',c.ic,mIcon(m));setC(c,'t',c.t,mText(m));setC(c,'s',c.s,mHint(m));setC(c,'rw',c.rw,m.k==='none'?'':'+$'+fmt(m.rw));setC(c,'lab',c.lab,mLab(m));
  const w=(Math.round(p*200)/2)+'%';if(c.L.w!==w){c.L.w=w;c.bar.style.width=w;}c.el.classList.toggle('a-near',p>=.8);}
 setTxt('a-mdn',A.md+' done'+(nDone()?' · +'+Math.round(dBonus()*100)+'% 🏆':''));
 // event banner
 if(EV){const e=EV;if(e.endT){if(EL.res!==e.res){EL.res=e.res;evS.textContent=e.res;evTm.textContent='';evB.style.width='0%';}if(now-e.endT>3){EV=null;evEl.classList.add('hidden');evShown=false;topSync();}}
  else{const s=e.d.sub(e);if(EL.s!==s){EL.s=s;evS.textContent=s;}const tm=mmss(e.t);if(EL.tm!==tm){EL.tm=tm;evTm.textContent=tm;}const pr=e.d.prog?clamp(e.d.prog(e),0,1):clamp(e.t/e.dur,0,1),w=(pr*100).toFixed(1)+'%';if(EL.w!==w){EL.w=w;evB.style.width=w;}evEl.classList.toggle('a-hurry',e.t<6);}}
 if(distT&&now>distT){distT=0;distEl.className='hidden';topSync();}
 if(achQ.length){achT-=dt;if(achT<=0){achT=1.1;achShow();}}
 if(logOpen){logT-=dt;if(logT<=0){logT=.5;logRender();}}
 // win screen extras
 const wst=document.querySelector('#win .stats');if(wst&&!wst.dataset.a&&!$('win').classList.contains('hidden')){wst.dataset.a=1;wst.insertAdjacentHTML('beforeend',`<div><b>${A.md}</b><span>missions done</span></div><div><b>${nAch()}/${ACH.length}</b><span>achievements</span></div>`);}});
HOOK.mini.push(g=>{if(!ready)return;const t=rnow();
 if(A.dd){g.fillStyle='rgba(70,235,150,.30)';for(let d=0;d<9;d++)if(A.dd>>d&1){const r=dRect(d);g.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);}}
 let gold=EV&&EV.k==='golden'&&!EV.endT;
 for(const m of A.m){if(!m||m.done)continue;if(m.k==='dist'){const r=dRect(m.d);g.save();g.strokeStyle='#ffd23f';g.lineWidth=1.3;g.setLineDash([3,2]);g.lineDashOffset=-t*6;g.strokeRect(r[0]+.8,r[1]+.8,r[2]-r[0]-1.6,r[3]-r[1]-1.6);g.restore();}
  else if(m.k==='gold')gold=true;
  else if(m.k==='visit'){const l=LM[m.lm],pu=1+.25*Math.sin(t*5);g.fillStyle='rgba(255,210,63,.35)';circ(g,l.x,l.z,5*pu);g.fill();g.fillStyle='#ffd23f';g.strokeStyle='#5a3a00';g.lineWidth=.6;circ(g,l.x,l.z,2.4);g.fill();g.stroke();}}
 if(gold&&!lv('detector')){g.fillStyle='#ffd23f';g.strokeStyle='#5a3a00';g.lineWidth=.3;let c=0;for(const i of goldSet){if(Math.abs(sx[i]-P.x)>48||Math.abs(sz[i]-P.z)>48)continue;circ(g,sx[i],sz[i],1.1);g.fill();g.stroke();if(++c>300)break;}}
 if(aliveN>=1500&&curD>=0&&dAl[curD]>0&&dAl[curD]<=REMN){g.fillStyle='#ff4d2d';for(const i of rem[curD])if(salive[i]===1)g.fillRect(sx[i]-.6,sz[i]-.6,1.2,1.2);}
 if(EV&&!EV.endT&&EV.k==='chest'){g.save();g.strokeStyle=`rgba(255,183,3,${(.6+.3*Math.sin(t*4)).toFixed(2)})`;g.fillStyle='rgba(255,183,3,.14)';g.lineWidth=1.2;g.setLineDash([2.5,2]);circ(g,EV.hx,EV.hz,13);g.fill();g.stroke();g.restore();}
 if(RAC.on){g.fillStyle='#b5651d';g.strokeStyle='#fff';g.lineWidth=.7;circ(g,RAC.x,RAC.z,2);g.fill();g.stroke();g.strokeStyle=`rgba(181,101,29,${(.5+.5*Math.sin(t*8)).toFixed(2)})`;circ(g,RAC.x,RAC.z,3.6);g.stroke();}
 if(GF.length){g.fillStyle='#ff4d8d';for(const q of GF)if(q.fly<0)g.fillRect(q.x-.8,q.z-.8,1.6,1.6);}
 if(LB.on){g.fillStyle='#9b5de5';g.strokeStyle='#fff';g.lineWidth=.6;circ(g,LB.x,LB.z,2);g.fill();g.stroke();}});
HOOK.start.push(()=>{dRecount();for(let d=0;d<9;d++)if(dAl[d]<=0)dComplete(d,true);
 const pre=nAch();achCheck(true);const got=nAch()-pre;
 A.m=A.m.filter(mValid).slice(0,3);
 if(freshA&&!A.m.length){A.m=[{k:'flat',ty:0,n:30,p:0,age:0,IS:4},{k:'bag',p:0,age:0,IS:5},{k:'combo',n:15,p:0,age:0,IS:4}];for(const m of A.m)m.rw=rwd(m.IS);}
 while(A.m.length<3)A.m.push(newMission());
 for(let k=0;k<3;k++)mkCard(k,false);
 if(!A.evT||A.evT>300)A.evT=freshA?140:rnd(60,120);
 RS.length=0;ready=true;rsTick();
 const ct=document.querySelector('#start .ctrls');if(ct)ct.insertAdjacentHTML('beforeend','<div><kbd>J</kbd>Missions &amp; achievements</div>');
 if(got>0)setTimeout(()=>toast(`🏆 You've already earned ${got} achievement${got>1?'s':''}! Press J to see them`),2500);});
window.__gA={A,set hold(v){dbgHold=v;},get EV(){return EV;},ev:k=>{if(EV&&!EV.endT)evFinish('stop');EV=null;return evStart(k);},end:why=>evFinish(why||'time'),done:k=>misDone(k),set:(k,kind)=>{const m=gen(kind);if(!m)return null;A.m[k]=m;mkCard(k,true);return m;},
 dAl,dTot,dOf,DN,dPct,rem,LM,dComplete,showDist,RAC,CH,LB,GF,BAL,ACH,get rate(){return rate;},income,rwd,prEff,toggleLog,dRecount,dScan,achCheck,get aT(){return aT;},get curD(){return curD;},
 finishDistrict:d=>{let n=0;for(let i=0;i<NS;i++)if(dOf[i]===d&&salive[i]===1){salive[i]=0;aliveN--;mcAlive[mcOf(i)]--;if(sgold[i]){goldSet.delete(i);sgold[i]=0;}hideSlot(i);pushDead(i);n++;}return n;}};
}

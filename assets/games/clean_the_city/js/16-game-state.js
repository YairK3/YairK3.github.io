/* ===================== game state ===================== */
const bag={n:Math.min(S.bagN||0,cap()),val:S.bagV||0,types:[]};
const flying=[],flyers=[],fparts=[],fcoins=[];
const robots=[],drones=[],trucks=[];
let combo=0,comboT=0,time=0,autoAcc=0,autoItems=0,autoBuckets=[],itemBuckets=[],autoRate=0,itemRate=0,bucketT=0,autoT=0,stepPhase=0,cdT=0,lastCd=1,passT=0,actQ=false,lmb=false,dumping=false,dumpStarted=false,fullDump=false,dumpLinger=0,aliveList=[],nearestT=-1,listT=0;
const streak={v:0,t:0,s:1,n:0};
const keys={};let playing=false,locked=false,shopOpen=false,dragLook=false,looking=false;
function save(){fire('save');S.px=P.x;S.pz=P.z;S.yaw=P.yaw;S.rate=autoRate;S.irate=itemRate;S.t=Date.now();S.bagN=bag.n;S.bagV=bag.val;try{const b=new Uint8Array(Math.ceil(NS/8));for(let i=0;i<NS;i++)if(salive[i]===1)b[i>>3]|=1<<(i&7);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));localStorage.setItem(KEY,JSON.stringify(S));localStorage.setItem(KEY+'_t',btoa(s));}catch(e){}}
let offlineN=0;{const el=(Date.now()-(S.t||Date.now()))/1000;if(el>60&&S.irate>0&&aliveN>0)offlineN=Math.min(aliveN,Math.floor(S.irate*Math.min(el,4*3600)*.5));}
function addCoins(v,auto){S.coins+=v;S.total+=v;if(auto)autoAcc+=v;}
function toast(t){const tc=$('toasts');while(tc.children.length>=2)tc.firstChild.remove();const el=document.createElement('div');el.className='toast';el.textContent=t;tc.appendChild(el);setTimeout(()=>el.remove(),3300);}
function bump(id){const el=$(id);el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump');}
function coinFly(wx,wy,wz,n){const[a,b,pz]=w2s(wx,wy,wz);if(pz>1||a<-60||b<-60||a>W+60||b>H+60)return;for(let k=0;k<n&&fcoins.length<70;k++)fcoins.push({sx:a+rnd(-14,14),sy:b+rnd(-14,14),t:-k*0.05,dur:rnd(0.55,0.8),cx:a+rnd(-140,140),cy:b-rnd(60,200)});}
function startFly(i,owner,seq,o){o=o||{};salive[i]=2;aliveN--;mcAlive[mcOf(i)]--;sclaim[i]=0;if(sgold[i])goldSet.delete(i);const x=sx[i]+sox[i],y=sy[i],z=sz[i]+soz[i];
 flying.push({i,x,y,z,lx:x,ly:y,lz:z,seq,k:0,u:0,ldur:o.ldur||0,sp:o.sp||2.2,spin:0,hop:o.hop===undefined?.3:o.hop,delay:o.delay||0,release:o.release||0,hold:!!o.hold,slide:!!o.slide,stuck:false,owner,off:[rnd(-.04,.04),rnd(-.03,.03),rnd(-.04,.04)]});if(owner.incoming!==undefined)owner.incoming++;}
const itemVal=i=>(sty[i]?T3V[sty[i]-1]:1)*vmult()*(sgold[i]?25:1);
function collect(i,owner){let val=itemVal(i);
 if(owner===P){combo++;comboT=2;val*=(1+Math.min(combo,comboCap())*.01)*(frenzy>0?2:1);bag.n++;bag.val+=val;bag.types.push(sty[i]);if(bag.types.length>40)bag.types.shift();P.incoming=Math.max(0,P.incoming-1);if(frenzy<=0)S.fc=Math.min(FNf(),S.fc+1);S.items=(S.items||0)+1;bagBulge=1;sfx.pop(bag.n/cap());if(time-(collect.bt||0)>.15){collect.bt=time;bump('bagPill');}
  if(sgold[i]){sfx.gold();ftext(MK.bag.x,MK.bag.y+.6,MK.bag.z,'GOLDEN! ×25','#ffd23f',30,1.5);burst(MK.bag.x,MK.bag.y+.2,MK.bag.z,30,['#ffd23f','#fff3a3','#ffb703'],2,.08,.9,3);}}
 else if(owner.kind==='truck'){const v=val*sellMult();addCoins(v,true);owner.acc+=v;autoItems++;S.items=(S.items||0)+1;}
 else{owner.n++;owner.val+=val;owner.incoming=Math.max(0,owner.incoming-1);autoItems++;S.items=(S.items||0)+1;}
 fire('collect',i,owner,val);sgold[i]=0;}
function launchFly(x,y,z,v,kind,ty){const t=ty===undefined?(Math.random()<.75?0:1+Math.floor(Math.random()*9)):ty;const V=VIS[t];const k=V.next;V.next=(V.next+1)%V.n;const bi=Math.floor(Math.random()*3),bin=station.bins[bi];
 flyers.push({t:0,ti:t,k,x0:x,y0:y,z0:z,x1:bin.position.x+rnd(-.4,.4),y1:1.9,z1:bin.position.z,dur:rnd(.38,.6),v,kind,bi,spin:rnd(0,6),sc:t===0?.3:1});}
function shipFly(){const t=Math.random()<.75?0:1+Math.floor(Math.random()*9);const V=VIS[t];const k=V.next;V.next=(V.next+1)%V.n;flyers.push({t:0,ti:t,k,x0:MK.dump.x,y0:MK.dump.y,z0:MK.dump.z,x1:P.x+rnd(-8,8),y1:45,z1:P.z+rnd(-8,8),dur:rnd(.8,1.2),v:0,kind:'ship',spin:rnd(0,6),sc:t===0?.3:1});}
function activateFrenzy(){if(frenzy>0||S.fc<FNf())return;frenzy=frenzyDur();S.fc=0;sfx.frenzy();toast('⚡ FRENZY! Faster, wider, ×2 value');const f=fwd();burst(P.x+f[0]*2,P.y+1,P.z+f[1]*2,120,['#ff5f6d','#ffc371','#3ad59f','#4facfe','#c77dff'],5,.15,1.3,5,5);}
const cleanPct=()=>clamp(1-aliveN/NS,0,1);
const BOT_R=.24;// ground robots' collision radius: under half a grid cell, so they fit every gap the flow field routes them through
function newRobot(){const m=mkRobot();const a=Math.random()*TAU;const r={...m,id:robots.length+1,x:ST.x+Math.cos(a)*9,z:ST.z+Math.sin(a)*9,ang:0,n:0,val:0,incoming:0,mode:'seek',tgt:-1,think:Math.random(),sx:0,sz:0,sT:0,blink:Math.random()*3,kind:'robot',fy:.45,acc:0,tv:new THREE.Vector3()};if(blocked(r.x,r.z,BOT_R)){r.x=ST.x;r.z=ST.z+8;}robots.push(r);}
function newDrone(){const m=mkDrone();drones.push({...m,id:200+drones.length,x:ST.x,z:ST.z+9,ang:0,n:0,val:0,incoming:0,mode:'seek',tgt:-1,think:Math.random(),blink:Math.random()*3,bob:Math.random()*6,kind:'drone',fy:4.2,acc:0,tv:new THREE.Vector3()});}
function newTruck(s){const m=mkTruck();trucks.push({...m,s,x:RX[0],z:RZ[0],ang:0,kind:'truck',fy:1.6,acc:0,accT:0,pacc:0,tv:new THREE.Vector3()});}
function rerollGold(oldC,newC){const p=(newC-oldC)/Math.max(.01,1-oldC);for(let i=0;i<NS;i++)if(sty[i]&&salive[i]===1&&!sgold[i]&&Math.random()<p){sgold[i]=1;goldSet.add(i);colorSlot(i);}}
function applyOffline(){if(offlineN<=0)return 0;let n=0,coins=0;const start=Math.floor(Math.random()*NS);for(let k=0;k<NS&&n<offlineN;k++){const i=(start+k)%NS;if(salive[i]!==1)continue;coins+=itemVal(i)*sellMult();salive[i]=0;aliveN--;mcAlive[mcOf(i)]--;if(sgold[i]){goldSet.delete(i);sgold[i]=0;}hideSlot(i);pushDead(i);n++;}S.items=(S.items||0)+n;offlineN=n;return coins;}

/* ===================== input ===================== */
let everLocked=false;
let rawOK=true,promiseMode=false;
function requestLock(){initAudio();if(dragLook){setPlaying();return;}lockReq(rawOK);}
function lockReq(raw){let r;try{r=raw?cv.requestPointerLock({unadjustedMovement:true}):cv.requestPointerLock();}catch(e){if(raw){rawOK=false;return lockReq(false);}return lockFail();}
 if(r&&r.then){promiseMode=true;r.catch(e=>{if(raw&&e&&e.name==='NotSupportedError'){rawOK=false;lockReq(false);}else lockFail();});}}
function lockFail(){if(everLocked&&!dragLook){$('pause').classList.remove('hidden');return;}if(!dragLook){dragLook=true;toast('Mouse lock is not available here: hold the right mouse button and drag to look, left click to clean');}setPlaying();}
function setPlaying(){playing=true;$('start').classList.add('hidden');$('pause').classList.add('hidden');$('modal').classList.add('hidden');}
function showPause(){if(shopOpen||!$('win').classList.contains('hidden'))return;$('pause').classList.remove('hidden');save();}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;if(!locked)clearKeys();if(locked){everLocked=true;setPlaying();}else if(playing&&!shopOpen&&!dragLook){lmb=false;showPause();}});
document.addEventListener('pointerlockerror',()=>{if(!promiseMode)lockFail();});
$('playBtn').onclick=()=>requestLock();$('resumeBtn').onclick=()=>requestLock();
$('pShopBtn').onclick=()=>{$('pause').classList.add('hidden');openShop();};
cv.addEventListener('mousedown',e=>{initAudio();if(!playing||shopOpen)return;if(!locked&&!dragLook){requestLock();return;}if(fire('mouse',e.button,e))return;if(e.button===0){actQ=true;lmb=true;}else if(e.button===2&&dragLook)looking=true;});
addEventListener('mouseup',e=>{if(e.button===0)lmb=false;if(e.button===2)looking=false;});
cv.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(!playing||shopOpen)return;if(locked||(dragLook&&looking)){const s=.0022*S.sens;P.yaw-=e.movementX*s;P.pitch=clamp(P.pitch-e.movementY*s,-1.45,1.2);}});
// held keys are forgotten whenever a key-up could be missed: macOS drops key-ups for keys released while ⌘ is down, and focus can move away
function clearKeys(){for(const k in keys)keys[k]=0;lmb=false;}
addEventListener('keydown',e=>{const c=e.code;if(e.metaKey){clearKeys();return;}keys[c]=1;if(fire('key',c,e))return;if(c==='Tab'||c==='Space')e.preventDefault();
 if(c==='KeyE'||c==='Tab'){if(shopOpen)closeShop();else if(playing)openShop();}
 else if(c==='Escape'){if(shopOpen)closeShop(true);else if(dragLook&&playing){if($('pause').classList.contains('hidden'))showPause();else setPlaying();}}
 else if(c==='KeyF')activateFrenzy();else if(c==='KeyM')setMute(!S.mute);else if(c==='KeyR')ride();
 else if(c==='Space'&&P.onGround&&playing&&!shopOpen&&S.tool!=='sweeper'){P.vy=5.2;P.onGround=false;}
 initAudio();});
addEventListener('keyup',e=>{keys[e.code]=0;if(e.key==='Meta')clearKeys();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearKeys();});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;lmb=false;});
$('sens').value=S.sens;$('sens').oninput=e=>{S.sens=+e.target.value;};
document.querySelectorAll('#qSeg button').forEach(b=>b.onclick=()=>{S.q=b.dataset.q;applyQuality(S.q);markQ();});
function markQ(){document.querySelectorAll('#qSeg button').forEach(b=>b.classList.toggle('on',b.dataset.q===Q));}
document.querySelectorAll('#sSeg button').forEach(b=>b.onclick=()=>setMute(b.dataset.s==='0'));
let armed=false;$('resetBtn').onclick=()=>{if(!armed){armed=true;$('resetBtn').textContent='Click again to really reset';setTimeout(()=>{armed=false;$('resetBtn').textContent='Reset all progress';},3000);return;}hardReset();};
function hardReset(){try{localStorage.removeItem(KEY);localStorage.removeItem(KEY+'_t');}catch(e){}resetting=true;location.reload();}
function ride(){if(!lv('pass')||!playing||shopOpen)return;if(passT>0){toast('Bus Pass recharging: '+Math.ceil(passT)+'s');return;}passT=20;burst(P.x,P.y+1,P.z,40,['#ffffff','#c7f9ff'],3,.15,.7,2);P.x=ST.x;P.z=ST.z+11;P.yaw=0;P.pitch=-.3;P.y=hAt(P.x,P.z);P.vx=P.vz=0;sfx.ride();toast('🚌 Back at the Recycling Center');}

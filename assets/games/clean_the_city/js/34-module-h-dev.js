/* ===================== MODULE H: developer mode ===================== */
/* Module H: developer mode, unlocked by typing DEV_CODE into the pause menu (Esc). It adds free-roam flying
   (V toggles; WASD moves where you look, Space up, C down, Shift faster; no collisions) and unlimited money.
   Being unlocked is remembered in localStorage (KEY+'_dev'); fly and money start off each session.
   Unlimited money never reaches the save: the real balance is written while saving. Debug: window.__gH */
(()=>{'use strict';
const DEV_CODE='trashdev';// change the code here (case-insensitive)
const DKEY=KEY+'_dev';
let realCoins=0;

/* ---------- pause-menu UI ---------- */
$('resetBtn').insertAdjacentHTML('beforebegin',
 '<div class="row" id="h-code">Developer code <input id="h-in" type="password" maxlength="32" autocomplete="off" spellcheck="false"><button id="h-go">OK</button><span id="h-msg"></span></div>'+
 '<div id="h-panel" class="hidden"><div class="row">Developer <span class="seg"><button id="h-fly">Fly (V)</button><button id="h-money">Unlimited money</button><button id="h-off">Turn off</button></span></div>'+
 '<div class="h-help">Fly: WASD moves where you look · Space up · C down · Shift faster</div></div>');
$('hud').insertAdjacentHTML('beforeend','<div id="h-badge" class="hidden">DEV</div>');
const inp=$('h-in');
inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')tryCode();});// typing here must not reach the game's key handler
inp.addEventListener('keyup',e=>e.stopPropagation());
$('h-go').onclick=tryCode;
$('h-fly').onclick=()=>setFly(!DEV.fly);
$('h-money').onclick=()=>setMoney(!DEV.money);
$('h-off').onclick=()=>setOn(false);
function tryCode(){if(inp.value.trim().toLowerCase()===DEV_CODE){inp.value='';$('h-msg').textContent='';setOn(true);toast('🛠️ Developer mode on. Open this menu (Esc) for the options');sfx.buy(12);}
 else{$('h-msg').textContent='Wrong code';sfx.full();}}
function refreshUI(){$('h-code').classList.toggle('hidden',DEV.on);$('h-panel').classList.toggle('hidden',!DEV.on);$('h-fly').classList.toggle('on',DEV.fly);$('h-money').classList.toggle('on',DEV.money);
 const b=$('h-badge');b.classList.toggle('hidden',!DEV.on);b.textContent='DEV'+(DEV.fly?' · FLY':'')+(DEV.money?' · ∞$':'');}
function setOn(on){if(!on){setFly(false);setMoney(false);}DEV.on=on;try{on?localStorage.setItem(DKEY,'1'):localStorage.removeItem(DKEY);}catch(e){}refreshUI();}
function setFly(on){if(on&&!DEV.on)return;if(DEV.fly===on)return;DEV.fly=on;rig.visible=!on;reachRing.visible=!on;/* no floating arms or aim ring while flying */
 if(on){P.vx=P.vz=P.vy=0;P.onGround=false;P.y+=.5;}
 else{// land somewhere the player fits, then fall to the ground
  if(blockedP(P.x,P.z,P_R,P.y)||P.x<1||P.z<1||P.x>MW-1||P.z>MD-1){const cx=clamp(P.x,1,MW-1),cz=clamp(P.z,1,MD-1);let done=false;
   for(let r=0;r<=40&&!done;r+=.5)for(let a=0;a<(r?24:1)&&!done;a++){const x=cx+Math.cos(a/24*TAU)*r,z=cz+Math.sin(a/24*TAU)*r;if(!blockedP(x,z,P_R,hAt(x,z))){P.x=x;P.z=z;done=true;}}}
  P.vy=0;P.onGround=false;}
 refreshUI();tone(on?880:440,.08,'triangle',.06);}
function setMoney(on){if(on&&!DEV.on)return;if(DEV.money===on)return;if(on){realCoins=S.coins;S.coins=1e12;}else S.coins=realCoins;DEV.money=on;refreshUI();refreshShop();}

/* ---------- flying ---------- */
DEV.flyStep=dt=>{const f=fwd(),cp=Math.cos(P.pitch),sp=Math.sin(P.pitch),rt=[Math.cos(P.yaw),-Math.sin(P.yaw)];let x=0,y=0,z=0;
 if(keys.KeyW){x+=f[0]*cp;y+=sp;z+=f[1]*cp;}if(keys.KeyS){x-=f[0]*cp;y-=sp;z-=f[1]*cp;}if(keys.KeyD){x+=rt[0];z+=rt[1];}if(keys.KeyA){x-=rt[0];z-=rt[1];}
 if(keys.Space)y+=1;if(keys.KeyC||keys.ControlLeft)y-=1;const l=Math.hypot(x,y,z);
 const v=(keys.ShiftLeft||keys.ShiftRight?32:12)*dt;if(l>0){P.x+=x/l*v;P.y+=y/l*v;P.z+=z/l*v;}
 P.x=clamp(P.x,-60,MW+60);P.z=clamp(P.z,-60,MD+60);P.y=clamp(P.y,.1,140);P.vx=P.vz=P.vy=0;P.spd=0;P.onGround=false;};

/* ---------- hooks ---------- */
HOOK.key.push((c,e)=>{if(c==='KeyV'&&DEV.on&&playing&&!shopOpen){if(!e.repeat)setFly(!DEV.fly);return true;}if(DEV.fly&&c==='KeyC')return true;return false;});
HOOK.update.push(()=>{if(DEV.money){const d=S.coins-1e12;if(d>0)realCoins+=d;S.coins=1e12;}});// earnings still count, spending is free
HOOK.save.push(()=>{if(!DEV.money)return;S.coins=realCoins;queueMicrotask(()=>{if(DEV.money)S.coins=1e12;});});// the save keeps the real balance

try{DEV.on=localStorage.getItem(DKEY)==='1';}catch(e){}
refreshUI();
window.__gH={DEV,setOn,setFly,setMoney,get realCoins(){return realCoins;}};
})();

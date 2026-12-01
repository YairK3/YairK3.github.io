/* ===================== loop ===================== */
function resize(){W=innerWidth;H=innerHeight;renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix();fx.width=Math.round(W*DPR);fx.height=Math.round(H*DPR);pMat.uniforms.scale.value=H*PR/(2*Math.tan(camera.fov*PI/360));if(composer){composer.setPixelRatio(PR);composer.setSize(W,H);}if(finalPass)finalPass.uniforms.px.value.set(1/Math.max(1,Math.round(W*PR)),1/Math.max(1,Math.round(H*PR)));coinRect=null;}
addEventListener('resize',resize);
applyQuality(S.q==='auto'?'high':S.q);markQ();setMute(S.mute);
updVisuals(0);
const offlineCoins=applyOffline();
let lastT=performance.now(),saveT=0,fAcc=0,fN=0,goodN=0,resCool=2,refHz=60,autoQ=S.q==='auto',miniT=0;
function loop(now){const raw=(now-lastT)/1000,dt=Math.min(.05,raw);lastT=now;
 const active=playing&&!shopOpen&&$('pause').classList.contains('hidden')&&$('win').classList.contains('hidden')&&$('modal').classList.contains('hidden');
 if(window.__freeze){}else{if(active)update(dt);else time+=dt;
 updVisuals(active?dt:0);}
 if(usePost&&composer)composer.render();else renderer.render(scene,camera);
 updTexts(dt);renderFx(dt);hud(dt);if((miniT+=dt)>.12){miniT=0;drawMini();}
 if(active&&!window.__freeze&&raw<.5){fAcc+=raw;fN++;if(fAcc>=1){const fps=fN/fAcc;fAcc=0;fN=0;resCool--;refHz=Math.max(refHz,Math.min(fps,240));const lo=Math.min(50,refHz*.85),hi=Math.min(57,refHz*.94);
  if(fps<lo){if(resCool<=0){if(resScale>.64){resScale=Math.max(.62,resScale*.86);applyRes();resCool=2;}else if(autoQ&&Q!=='low'){applyQuality(Q==='high'?'med':'low');markQ();resCool=3;toast('Graphics set to '+(Q==='med'?'Medium':'Low')+' for smoother play (change it in the Esc menu)');}}goodN=0;}
  else if(fps>hi){if(++goodN>=4&&resScale<1&&resCool<=0){resScale=Math.min(1,resScale*1.08);applyRes();goodN=0;resCool=2;}}else goodN=0;}}
 saveT+=dt;if(saveT>5&&active){saveT=0;save();}
 requestAnimationFrame(loop);}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!resetting)save();});
addEventListener('pagehide',()=>{if(!resetting)save();});
window.__g={get S(){return S;},scene,P,bag,update,cleanPct,get aliveN(){return aliveN;},NS,renderer,robots,drones,trucks,flying,save,setPlaying,openShop,closeShop,get Q(){return Q;},get res(){return resScale+' PR '+PR;},applyQuality,camera,act,get cdT(){return cdT;},click:()=>{actQ=true;},MK,showWin,updVisuals,nuke:n=>{offlineN=n;return applyOffline();},get dumpAmt(){return dumpAmt;},chk:()=>{let bad=0,live=0;for(let i=0;i<NS;i++){const m=MESH[sch[i]*10+sty[i]],k=smi[i];if(m.slot[k]!==i)bad++;if(salive[i]&&k>=m.live)bad++;if(!salive[i]&&k<m.live)bad++;if(salive[i]===1){const a=m.im.instanceMatrix.array;if(Math.abs(a[k*16+12]-(sx[i]+sox[i]))>1e-3||Math.abs(a[k*16+14]-(sz[i]+soz[i]))>1e-3)bad++;}}for(const m of MLIST)live+=m.live;return bad+' live '+live+' alive '+aliveN;}};
$('loading').remove();
if(offlineCoins>0)showWelcome(offlineCoins);
fire('start');
requestAnimationFrame(loop);

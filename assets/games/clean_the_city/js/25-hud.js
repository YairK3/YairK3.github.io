/* ===================== HUD ===================== */
let dispCoins=S.coins,hudT=0;const last={},lastSt={};
function setSt(id,k,v){const kk=id+k;if(lastSt[kk]!==v){lastSt[kk]=v;if(k[0]==='-')$(id).style.setProperty(k,v);else $(id).style[k]=v;}}
function setTxt(id,v){if(last[id]!==v){last[id]=v;$(id).textContent=v;}}
function hud(dt){dispCoins+=(S.coins-dispCoins)*Math.min(1,dt*9);if(Math.abs(S.coins-dispCoins)<.5)dispCoins=S.coins;setTxt('coinTxt',fmt(dispCoins));setTxt('rateTxt',autoRate>=1?'+'+fmt(autoRate)+'/s':'');
 const c=cap(),full=bag.n>=c;setTxt('bagTxt',fmt(bag.n)+'/'+fmt(c));setSt('bagFill','width',Math.min(100,bag.n/c*100).toFixed(1)+'%');$('bagPill').classList.toggle('full',full);const shipWait=lv('autosell')&&S.shipT>0;setSt('fullMsg','display',full&&(!lv('autosell')||shipWait)?'block':'none');if(full)setTxt('fullMsg',shipWait?'Bag full! Auto-Ship in '+Math.ceil(S.shipT)+'s, or empty it at the ♻ Recycling Center':'Bag full! Empty it at the ♻ Recycling Center');
 const pc=cleanPct();setTxt('cleanTxt',aliveN>0&&pc>.999?'99.9%':(pc*100).toFixed(pc<.1?1:0)+'%');setSt('cleanFill','width',(pc*100).toFixed(2)+'%');setTxt('leftTxt',aliveN>0?fmt(aliveN)+' left':'spotless!');
 setTxt('toolName',curTool().name+(frenzy>0?' · FRENZY':''));
 const cdp=cdT>0?1-cdT/lastCd:1;setSt('cdArc','--cd',(Math.round(cdp*200)/2)+'%');$('cross').classList.toggle('ready',cdp>=1);
 const cEl=$('combo');if(combo>=8){cEl.classList.add('on');setTxt('comboN','x'+combo);setTxt('comboM','value +'+Math.min(combo,comboCap())+'%');}else cEl.classList.remove('on');
 const fb=$('frenzy'),FN=FNf();if(frenzy>0){fb.classList.add('active');fb.classList.remove('ready');setSt('frenzy','--f',(frenzy/frenzyDur()*100).toFixed(1)+'%');setTxt('frenzyIn',Math.ceil(frenzy)+'s');}else{fb.classList.remove('active');fb.classList.toggle('ready',S.fc>=FN);setSt('frenzy','--f',(S.fc/FN*100).toFixed(1)+'%');if(last.frenzyIn!=='F'){last.frenzyIn='F';$('frenzyIn').innerHTML='<b>F</b>Frenzy';}}
 $('rKey').classList.toggle('hidden',!lv('pass'));$('keys').classList.toggle('k-off',(S.play||0)>45);// the controls cheat sheet fades once the player has had time to learn them
 fire('hud',dt);hudT-=dt;if(hudT<=0){hudT=.3;const a=countAff();for(const k of Object.keys(a)){const e=$('tb_'+k);e.textContent=a[k];e.classList.toggle('on',a[k]>0);}refreshShop();}}

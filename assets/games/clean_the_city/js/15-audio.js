/* ===================== audio ===================== */
let AC=null,master=null,noiseBuf=null,motorOsc=null,motorGain=null;
function initAudio(){if(AC){if(AC.state==='suspended')AC.resume();return;}try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=S.mute?0:.45;master.connect(AC.destination);
 noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 motorOsc=AC.createOscillator();motorOsc.type='sawtooth';motorOsc.frequency.value=90;const mf=AC.createBiquadFilter();mf.type='lowpass';mf.frequency.value=420;motorGain=AC.createGain();motorGain.gain.value=0;motorOsc.connect(mf);mf.connect(motorGain);motorGain.connect(master);motorOsc.start();}catch(e){AC=null;}}
function tone(f,dur,type,vol,slide,delay){if(!AC||S.mute)return;try{const t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide&&slide!==1)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),t+dur);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||0.2,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+0.03);}catch(e){}}
function noise(dur,f0,f1,q,vol,type,delay){if(!AC||S.mute||!noiseBuf)return;try{const t=AC.currentTime+(delay||0),src=AC.createBufferSource();src.buffer=noiseBuf;src.loop=true;const fl=AC.createBiquadFilter();fl.type=type||'bandpass';fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(Math.max(40,f1||f0),t+dur);fl.Q.value=q||1;const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.04,dur*.3));g.gain.exponentialRampToValueAtTime(.0001,t+dur);src.connect(fl);fl.connect(g);g.connect(master);src.start(t);src.stop(t+dur+.05);}catch(e){}}
const SC=[0,2,4,7,9,12,14,16,19,21,24,26,28,31,33,36];const thr={};function th(k,s){const n=performance.now();if(thr[k]&&n-thr[k]<s*1000)return false;thr[k]=n;return true;}
const sfx={pop(fill){if(!th('pop',0.04))return;tone(420*2**(SC[Math.min(SC.length-1,Math.floor(fill*SC.length))]/12),0.09,'triangle',0.1,1.35);},
 coin(i){if(!th('coin',0.045))return;const f=1240+Math.min(i,24)*28;tone(f,0.07,'square',0.04);tone(f*1.5,0.14,'triangle',0.08,1,0.05);},
 buy(l){const b=392*2**(Math.min(l,24)/24);[0,4,7,12].forEach((s,k)=>tone(b*2**(s/12),0.18,'triangle',0.18,1,k*0.055));},
 big(){[0,4,7,12,16,19,24].forEach((s,k)=>tone(392*2**(s/12),0.3,'triangle',0.2,1,k*0.085));},
 full(){if(th('full',.6))tone(170,0.32,'sine',0.25,0.55);},
 gold(){[0,7,12,19,24].forEach((s,k)=>tone(880*2**(s/12),0.18,'sine',0.16,1,k*0.05));},
 tick(){if(th('tick',0.05))tone(2200,0.03,'square',0.02);},
 step(){tone(120+Math.random()*40,0.06,'triangle',0.05,.6);},
 whoosh(){tone(700,0.4,'sawtooth',0.04,0.25);},
 frenzy(){[0,3,7,10,12,15,19,24].forEach((s,k)=>tone(330*2**(s/12),0.14,'square',0.07,1,k*0.04));},
 act(id){switch(id){case'hands':noise(.2,1600,3400,1.2,.1);break;case'grabber':noise(.12,2400,2400,2,.07);tone(900,.05,'square',.04,.7,.14);break;case'broom':noise(.34,1300,3800,.9,.16);break;case'rake':noise(.36,650,1500,2.5,.14);break;case'blower':noise(.48,500,1500,.7,.22,'lowpass');break;case'backvac':case'megavac':noise(.55,450,2800,1.1,.17);break;default:noise(.6,280,900,.8,.22,'lowpass');}},
 grab(n){if(!th('grab',.05))return;tone(640+Math.min(n,40)*10,.08,'triangle',.08,1.5);},
 whiff(){noise(.15,900,500,1,.05);},
 ride(){[0,5,9,12].forEach((s,k)=>tone(523*2**(s/12),.14,'triangle',.12,1,k*.07));noise(.6,300,1200,.8,.1);}};
function setMute(m){S.mute=m?1:0;if(master)master.gain.value=S.mute?0:.45;document.querySelectorAll('#sSeg button').forEach(b=>b.classList.toggle('on',b.dataset.s===(S.mute?'0':'1')));}

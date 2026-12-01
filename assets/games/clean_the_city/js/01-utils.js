const cv=$('game'),fx=$('fx'),fctx=fx.getContext('2d');
let W=innerWidth,H=innerHeight;const DPR=Math.min(2,window.devicePixelRatio||1);

/* ===================== utils ===================== */
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2,PI=Math.PI;
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
function hash2(x,y,s){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s|0,982451653);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}
function vnoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return lerp(lerp(hash2(xi,yi,s),hash2(xi+1,yi,s),u),lerp(hash2(xi,yi+1,s),hash2(xi+1,yi+1,s),u),v);}
function rrect(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function circ(g,x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);}
function star(g,x,y,s){g.beginPath();g.moveTo(x,y-s*2);g.quadraticCurveTo(x,y,x+s*2,y);g.quadraticCurveTo(x,y,x,y+s*2);g.quadraticCurveTo(x,y,x-s*2,y);g.quadraticCurveTo(x,y,x,y-s*2);g.fill();}
function fmt(n){if(n<1000)return Math.floor(n).toString();const u=['K','M','B','T','Qa','Qi','Sx','Sp'];let i=-1;while(n>=1000&&i<u.length-1){n/=1000;i++;}return(n<10?n.toFixed(2):n<100?n.toFixed(1):Math.floor(n))+u[i];}
const fmtX=v=>v<10?v.toFixed(2):v<100?v.toFixed(1):fmt(v);
function mk(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;if(fn)fn(c.getContext('2d'),w,h);return c;}
function angLerp(a,b,t){let d=b-a;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;return a+d*Math.min(1,t);}
const shadeHex=(h,f)=>{const c=[1,3,5].map(i=>parseInt(h.substr(i,2),16)),t=f<0?0:255,p=Math.abs(f);return'#'+c.map(v=>Math.round((t-v)*p+v).toString(16).padStart(2,'0')).join('');};
const tmpC=new THREE.Color(),tmpC2=new THREE.Color();
const lin=h=>new THREE.Color(h).convertSRGBToLinear();

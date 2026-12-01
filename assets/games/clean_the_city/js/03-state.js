/* ===================== state ===================== */
const HOOK={update:[],visuals:[],collect:[],pick:[],sell:[],key:[],mouse:[],buy:[],fx:[],hud:[],start:[],save:[]};
const DEV={on:false,fly:false,money:false,flyStep:null};// developer mode (module H): free-roam flying and unlimited money
const MODE={build:false};// shared input mode: true while placing conveyor belts (module G); tools and abilities stay idle
const ENV={wet:0,dark:0,fog:1,storm:0};// shared environment state: weather writes it, the realism module reacts to it
function fire(n,a,b,c,d,e,f){const h=HOOK[n];let r=false;for(let k=0;k<h.length;k++)if(h[k](a,b,c,d,e,f))r=true;return r;}
const KEY='cleanTheCityFPS_v2';
const DEF={coins:0,total:0,tool:'hands',owned:{hands:1},tl:{},L:{},fc:0,px:70,pz:86,yaw:0,rate:0,irate:0,t:0,firstSell:0,mute:0,bagN:0,bagV:0,sens:1,q:'auto',ms:0,items:0,play:0,won:0,shipT:0};
let S=JSON.parse(JSON.stringify(DEF)),savedBits=null,offline=0;
try{const raw=localStorage.getItem(KEY);if(raw){S=Object.assign(JSON.parse(JSON.stringify(DEF)),JSON.parse(raw));savedBits=localStorage.getItem(KEY+'_t');}}catch(e){}
if(!TB[S.tool]||!S.owned[S.tool])S.tool='hands';
const lv=id=>S.L[id]||0;
const tl=id=>S.tl[id]||(S.tl[id]={s:0,p:0});
const capAt=l=>Math.floor(30*1.3**l);
const rcapAt=l=>Math.floor(24*1.3**l);
const fnAt=l=>Math.round(300*.9**l);
let frenzy=0;
const curTool=()=>TB[S.tool];
const C_MUL={r:1,grab:1,cd:1,spd:1,cap:1,capMin:0,v:1};// Module C multipliers (perfect clicks, abilities, gadgets, prestige)
const radius=()=>curTool().r*(1+.1*tl(S.tool).s)*(frenzy>0?1.3:1)*C_MUL.r;
const grabN=()=>Math.round(curTool().grab*(1+.2*tl(S.tool).p)*(frenzy>0?1.5:1)*C_MUL.grab);
const cooldown=()=>curTool().cd*.94**lv('quick')*(frenzy>0?.7:1)*C_MUL.cd;
const reachD=()=>curTool().reach*(1+.15*lv('arms'));
const speedOf=()=>4.6*(1+.07*lv('speed'))*(curTool().spd||1)*(frenzy>0?1.2:1)*C_MUL.spd;
const cap=()=>Math.max(Math.floor(capAt(lv('bag'))*C_MUL.cap),C_MUL.capMin);
const vmult=()=>1.19**lv('value')*C_MUL.v;
const sellMult=()=>1+.12*lv('sorter');
const goldChance=()=>.01+.005*lv('luck');
const comboCap=()=>30+8*lv('combo');
const zoneR=()=>8.5+lv('magnet');
const shipVal=l=>Math.min(.75,.25+.05*l);// Auto-Ship: share of the bag's value it pays (30% at level 1, 75% at 10)
const shipCd=l=>Math.round(120*.8**Math.max(0,l-1));// ...and seconds between shipments (120s at level 1, 16s at 10)
const frenzyDur=()=>8+2*lv('frenzy');
const FNf=()=>fnAt(lv('fcharge'));
const rMul=()=>1+.15*lv('rspd');
const rArm=()=>1+.2*lv('rarm');
const MS=[{p:.1,g:300},{p:.25,g:3000},{p:.5,g:25000},{p:.75,g:120000},{p:.9,g:300000}];

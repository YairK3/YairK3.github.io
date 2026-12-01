/* ===================== MODULE E: world objects & detail ===================== */
/*@@MODULE_E@@*/
/* Module E: world objects & detail. Debug: window.__gE
   Street furniture, district dressing, building details, better parked cars, traffic lights, road decals and an outer city ring
   with lit windows at night. Everything is built once at load into a few merged meshes (no per-frame work beyond two uniforms).
   Solid objects write to grid only after moving any trash out of their footprint (within MAXD of its home, same ground height);
   if that is impossible the object stays walk-through. The robots' flow field is rebuilt afterwards. No save data. */
(()=>{'use strict';
const E={st:{solid:0,soft:0,cells:0,moved:0},t0:performance.now()};
const R=mulberry(5150);
E.tri={};let _tl=0;const ALLA=()=>[KIT[0],KIT[1],KS,KO,PAINT[0],PAINT[1],GLS,GLOW,SG,DC,FAC];
const tally=tag=>{let n=0;for(const A of ALLA())n+=A.p.length/9;E.tri[tag]=Math.round(n-_tl);_tl=n;};
const pick=a=>a[Math.floor(R()*a.length)];
const gridPre=grid.slice();
/* ---------- unit geometries (low poly) ---------- */
const U={box:G.box,c6:ni(new THREE.CylinderGeometry(1,1,1,6)),c8:G.cyl8,c10:ni(new THREE.CylinderGeometry(1,1,1,10)),
 cone4:ni(new THREE.ConeGeometry(1,1,4)),cone8:ni(new THREE.ConeGeometry(1,1,8)),i0:ni(new THREE.IcosahedronGeometry(1,0)),i1:ni(new THREE.IcosahedronGeometry(1,1)),
 tor:ni(new THREE.TorusGeometry(1,.1,4,12)),disc:ni(new THREE.CircleGeometry(1,8)),hemi:ni(new THREE.SphereGeometry(1,8,4,0,TAU,0,PI/2)),dish:ni(new THREE.SphereGeometry(1,10,3,0,TAU,0,PI*.32))};
/* ---------- accumulators: one merged mesh per (material, chunk) ---------- */
const mkA=uv=>uv?{p:[],n:[],c:[],uv:[]}:{p:[],n:[],c:[]};
const KIT=[mkA(),mkA()],KS=mkA(),KO=mkA(),PAINT=[mkA(),mkA()],GLS=mkA(),GLOW=mkA(),SG=mkA(1),DC=mkA(1),FAC=mkA(1),FW=[];
const inMap=(x,z)=>x>=-.5&&z>=-.5&&x<=MW+.5&&z<=MD+.5;
const _M2=new THREE.Matrix4(),_V3=new THREE.Vector3();
let curBase=null,curK=null,curIn=true;
function add(t,g,m,col){_M2.multiplyMatrices(curBase,m);const A=t==='k'?curK:t==='p'?PAINT[curIn?0:1]:t==='g'?GLS:t==='l'?GLOW:curK;addGeo(A,g,_M2,col);}
let SMALL=null;// prefabs that should not cast shadows (filled after the prefabs exist)
function setBase(x,y,z,ry,sm){curBase=Mx(x,y,z,ry||0);curIn=inMap(x,z);curK=curIn?(sm?KS:KIT[x<70?0:1]):KO;}
function place(fn,x,y,z,ry,o){setBase(x,y,z,ry,SMALL&&SMALL.has(fn));fn(add,o||{},x,z);}
const B=(lx,ly,lz,sx,sy,sz,ry,rx,rz)=>Mx(lx,ly,lz,ry||0,sx,sy,sz,rx||0,rz||0);
const shade=(h,f)=>shadeHex(h,f);
const vary=(h,a)=>shadeHex(h,(R()-.5)*2*a);
/* textured quads (signs atlas / decals): local corners through the current base matrix */
function tq(A,a,b,c,d,uv){const P=[a,b,c,d].map(p=>{_V3.set(p[0],p[1],p[2]).applyMatrix4(curBase);return[_V3.x,_V3.y,_V3.z];});quadN(A,P[0],P[1],P[2],P[3],'#ffffff',uv);}
// vertical sign centred at local (lx,ly,lz) facing local direction ang (0 = +z); two=true adds a correctly-reading back face
function sign(lx,ly,lz,ang,w,h,uv,two,uvB){const c=Math.cos(ang),s=Math.sin(ang),rx=c*w/2,rz=-s*w/2,ox=s*.004,oz=c*.004;
 tq(SG,[lx-rx+ox,ly-h/2,lz-rz+oz],[lx+rx+ox,ly-h/2,lz+rz+oz],[lx+rx+ox,ly+h/2,lz+rz+oz],[lx-rx+ox,ly+h/2,lz-rz+oz],uv);
 if(two)tq(SG,[lx+rx-ox,ly-h/2,lz+rz-oz],[lx-rx-ox,ly-h/2,lz-rz-oz],[lx-rx-ox,ly+h/2,lz-rz-oz],[lx+rx-ox,ly+h/2,lz+rz-oz],uvB||uv);}
function decal(x,z,y,ang,w,h,uv){curBase=Mx(x,y,z,ang);const a=[-w/2,0,h/2],b=[w/2,0,h/2],c=[w/2,0,-h/2],d=[-w/2,0,-h/2];tq(DC,a,b,c,d,uv);}
/* ---------- textures: sign atlas + decal atlas ---------- */
const FONT='"Baloo 2","Arial Black",Arial,sans-serif';
const AT=1024,uvR=(x,y,w,h)=>[x/AT+.001,1-(y+h)/AT+.001,(x+w)/AT-.001,1-y/AT-.001];
const signC=mk(AT,AT),glowC=mk(AT,AT);
{const g=signC.getContext('2d'),gg=glowC.getContext('2d');gg.fillStyle='#000';gg.fillRect(0,0,AT,AT);
 const txt=(t,x,y,sz,col,wt)=>{g.fillStyle=col;g.font=`${wt||800} ${sz}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y);};
 const lit=(x,y,w,h)=>gg.drawImage(signC,x,y,w,h,x,y,w,h);
 // street name plates 256x64
 ['High St','Market St','Park Ave','Station Rd','Mill Lane','Elm St','Bridge St','Old Town'].forEach((n,k)=>{const x=(k%4)*256,y=Math.floor(k/4)*64;g.fillStyle='#1f5e3d';rrect(g,x+4,y+4,248,56,8);g.fill();g.strokeStyle='#f4f1e8';g.lineWidth=4;rrect(g,x+10,y+10,236,44,6);g.stroke();txt(n,x+128,y+34,34,'#f4f1e8',700);});
 // blade signs 128x128 (row y=128)
 const blade=(k,col,ic,lab)=>{const x=k*128,y=128;g.fillStyle=col;circ(g,x+64,y+64,60);g.fill();g.strokeStyle='#f6efe0';g.lineWidth=5;circ(g,x+64,y+64,54);g.stroke();g.save();g.translate(x+64,y+50);g.fillStyle=g.strokeStyle='#fff8ea';g.lineWidth=5;g.lineCap='round';ic();g.restore();txt(lab,x+64,y+96,lab.length>6?17:20,'#fff8ea',800);lit(x,y,128,128);};
 const I={bake(){g.beginPath();g.arc(0,8,26,PI*1.08,PI*1.92);g.arc(0,-6,16,PI*1.85,PI*1.15,true);g.closePath();g.fill();},
  cup(){g.fillRect(-18,-8,30,26);g.beginPath();g.arc(14,4,8,-PI/2,PI/2);g.stroke();g.fillRect(-24,18,42,4);for(const s of[-10,0,10]){g.beginPath();g.moveTo(s-3,-14);g.quadraticCurveTo(s+4,-20,s-2,-28);g.stroke();}},
  book(){g.beginPath();g.moveTo(-26,-14);g.lineTo(-2,-10);g.lineTo(-2,20);g.lineTo(-26,16);g.closePath();g.fill();g.beginPath();g.moveTo(26,-14);g.lineTo(2,-10);g.lineTo(2,20);g.lineTo(26,16);g.closePath();g.fill();},
  pizza(){g.beginPath();g.moveTo(-24,-18);g.lineTo(24,-18);g.lineTo(0,24);g.closePath();g.fill();g.fillStyle='#b0302a';for(const[a,b] of[[-8,-8],[8,-6],[0,6]]){circ(g,a,b,4.5);g.fill();}},
  flower(){for(let k=0;k<5;k++){const an=k/5*TAU;circ(g,Math.cos(an)*11,Math.sin(an)*11-4,9);g.fill();}g.fillStyle='#ffd23f';circ(g,0,-4,6);g.fill();g.fillStyle='#fff8ea';g.fillRect(-2,8,4,18);},
  cart(){g.beginPath();g.moveTo(-26,-14);g.lineTo(24,-14);g.lineTo(18,8);g.lineTo(-20,8);g.closePath();g.fill();circ(g,-14,18,5);g.fill();circ(g,12,18,5);g.fill();}};
 blade(0,'#a0612b',I.bake,'BAKERY');blade(1,'#2f6b4f',I.cup,'CAFÉ');blade(2,'#4a3a6b',I.book,'BOOKS');blade(3,'#b0302a',I.pizza,'PIZZA');blade(4,'#c2457a',I.flower,'FLOWERS');blade(5,'#2a6fb0',I.cart,'MARKET');
 {const x=768,y=128;g.fillStyle='#ffffff';rrect(g,x+8,y+8,112,112,14);g.fill();g.fillStyle='#1fa35a';g.fillRect(x+48,y+22,32,84);g.fillRect(x+22,y+48,84,32);lit(x,y,128,128);}
 {const x=896,y=128;g.fillStyle='#22334d';rrect(g,x+6,y+20,116,88,10);g.fill();txt('HOTEL',x+64,y+66,30,'#ffd98a');lit(x,y,128,128);}
 // row y=256: bus, P, NEWS (256 wide), menu board, OPEN board, plaque, poster small
 {const x=0,y=256;g.fillStyle='#1d6fb8';circ(g,x+64,y+64,60);g.fill();g.strokeStyle='#fff';g.lineWidth=6;circ(g,x+64,y+64,52);g.stroke();txt('BUS',x+64,y+58,38,'#fff');txt('STOP',x+64,y+90,18,'#fff');}
 {const x=128,y=256;g.fillStyle='#1d5fb0';rrect(g,x+6,y+6,116,116,14);g.fill();txt('P',x+64,y+68,92,'#fff');}
 {const x=256,y=256;g.fillStyle='#f2c230';g.fillRect(x,y+20,256,88);g.fillStyle='#2b2d30';g.fillRect(x,y+96,256,12);txt('NEWS',x+128,y+60,64,'#2b2d30');lit(x,y,256,128);}
 {const x=512,y=256;g.fillStyle='#2a2d2b';g.fillRect(x,y,128,128);g.strokeStyle='#8a6a48';g.lineWidth=8;g.strokeRect(x+4,y+4,120,120);txt('Today',x+64,y+28,22,'#f4f1e8',700);txt('Coffee 2.50',x+64,y+58,15,'#f4f1e8',600);txt('Cake 3.00',x+64,y+80,15,'#f9d77e',600);txt('Fresh bread',x+64,y+104,14,'#f4f1e8',600);}
 {const x=640,y=256;g.fillStyle='#2a2d2b';g.fillRect(x,y,128,128);g.strokeStyle='#8a6a48';g.lineWidth=8;g.strokeRect(x+4,y+4,120,120);txt('OPEN',x+64,y+40,30,'#9ff0c8');txt('come in!',x+64,y+74,18,'#f4f1e8',600);txt('★ ★ ★',x+64,y+102,16,'#f9d77e');}
 {const x=768,y=256;g.fillStyle='#8a6a3a';g.fillRect(x,y+32,128,64);g.strokeStyle='#d9b870';g.lineWidth=4;g.strokeRect(x+6,y+38,116,52);txt('THE SWEEPER',x+64,y+56,14,'#f3dfa6',800);txt('1898',x+64,y+76,13,'#f3dfa6',700);}
 {const x=896,y=256;const gr=g.createLinearGradient(0,y,0,y+128);gr.addColorStop(0,'#ffb347');gr.addColorStop(1,'#ff5f6d');g.fillStyle=gr;g.fillRect(x,y,128,128);txt('JAZZ',x+64,y+46,34,'#fff');txt('in the park',x+64,y+80,15,'#fff',700);txt('SAT 8PM',x+64,y+104,15,'#2b2d42');lit(x,y,128,128);}
 // chain-link fence 256x256 at (0,384) (alpha)
 {const x=0,y=384;g.clearRect(x,y,256,256);g.strokeStyle='rgba(185,192,198,1)';g.lineWidth=3;for(let k=-256;k<256;k+=21){g.beginPath();g.moveTo(x+k,y);g.lineTo(x+k+256,y+256);g.stroke();g.beginPath();g.moveTo(x+k+256,y);g.lineTo(x+k,y+256);g.stroke();}g.fillStyle='rgba(120,126,130,1)';g.fillRect(x,y,256,6);g.fillRect(x,y+250,256,6);}
 // basketball net 128x128 at (256,384)
 {const x=256,y=384;g.clearRect(x,y,128,128);g.strokeStyle='rgba(250,250,250,1)';g.lineWidth=3;for(let k=-128;k<128;k+=16){g.beginPath();g.moveTo(x+k,y);g.lineTo(x+k+128,y+128);g.stroke();g.beginPath();g.moveTo(x+k+128,y);g.lineTo(x+k,y+128);g.stroke();}}
 // posters 128x256
 {const x=384,y=384;const gr=g.createLinearGradient(0,y,0,y+256);gr.addColorStop(0,'#3ad59f');gr.addColorStop(1,'#1d6fb8');g.fillStyle=gr;g.fillRect(x,y,128,256);txt('♻',x+64,y+70,70,'#fff');txt('KEEP OUR',x+64,y+140,20,'#fff');txt('CITY',x+64,y+168,30,'#fff');txt('CLEAN',x+64,y+200,30,'#ffe066');lit(x,y,128,256);}
 {const x=512,y=384;g.fillStyle='#f4ecd8';g.fillRect(x,y,128,256);g.fillStyle='#e63946';circ(g,x+64,y+80,42);g.fill();g.fillStyle='#ffbe0b';circ(g,x+50,y+66,14);g.fill();txt('SUMMER',x+64,y+156,22,'#1d3557');txt('FAIR',x+64,y+186,32,'#e63946');txt('in the market',x+64,y+222,13,'#1d3557',700);lit(x,y,128,256);}
 {const x=640,y=384;g.fillStyle='#1b1f2a';g.fillRect(x,y,128,256);for(let k=0;k<30;k++){g.fillStyle=['#ffd23f','#ff5f6d','#4facfe','#ffffff'][k%4];circ(g,x+10+((k*37)%108),y+20+((k*53)%110),2+(k%3));g.fill();}txt('MOVIE',x+64,y+160,26,'#ffd23f');txt('NIGHT',x+64,y+192,26,'#fff');txt('FRI',x+64,y+226,16,'#4facfe');lit(x,y,128,256);}
 // shop window sticker / timetable 128x128 at (768,384)
 {const x=768,y=384;g.fillStyle='#ffffff';g.fillRect(x,y,128,128);g.fillStyle='#1d6fb8';g.fillRect(x,y,128,26);txt('TIMES',x+64,y+14,16,'#fff');g.fillStyle='#55606e';for(let r=0;r<7;r++)for(let c=0;c<4;c++)g.fillRect(x+10+c*28,y+36+r*12,20,5);}
}
const SIGNM=new THREE.MeshStandardMaterial({map:ctex(signC),emissiveMap:ctex(glowC),emissive:new THREE.Color(1,1,1),emissiveIntensity:0,alphaTest:.5,roughness:.6,metalness:0});
const UV={plate:k=>uvR((k%4)*256,Math.floor(k/4)*64,256,64),blade:k=>uvR(k*128,128,128,128),bus:uvR(0,256,128,128),park:uvR(128,256,128,128),news:uvR(256,276,256,88),menu:uvR(512,256,128,128),open:uvR(640,256,128,128),plaque:uvR(768,288,128,64),jazz:uvR(896,256,128,128),
 fence:uvR(0,384,256,256),net:uvR(256,384,128,128),poster:k=>uvR(384+k*128,384,128,256),times:uvR(768,384,128,128)};
const DCC=mk(512,512,g=>{g.clearRect(0,0,512,512);
 // manhole 256
 g.fillStyle='rgba(58,58,60,1)';circ(g,128,128,120);g.fill();g.strokeStyle='rgba(90,90,92,1)';g.lineWidth=10;circ(g,128,128,112);g.stroke();g.strokeStyle='rgba(38,38,40,1)';g.lineWidth=5;for(let r=20;r<100;r+=16){circ(g,128,128,r);g.stroke();}
 for(let a=0;a<8;a++){g.save();g.translate(128,128);g.rotate(a*PI/4);g.fillStyle='rgba(38,38,40,1)';g.fillRect(-3,-100,6,200);g.restore();}
 g.fillStyle='rgba(120,118,112,.9)';g.font=`800 22px ${FONT}`;g.textAlign='center';g.fillText('CITY',128,136);
 // drain grate 128x256
 g.fillStyle='rgba(50,50,52,1)';g.fillRect(272,8,96,240);g.fillStyle='rgba(12,12,14,1)';for(let y=22;y<236;y+=18)g.fillRect(284,y,72,9);g.strokeStyle='rgba(95,95,97,1)';g.lineWidth=6;g.strokeRect(272,8,96,240);
 // centre dash 128x32 at (384,0)
 g.fillStyle='rgba(245,240,225,.92)';g.fillRect(388,6,120,20);
 // BUS STOP road text 512x128 at (0,256)
 g.fillStyle='rgba(242,194,48,.92)';g.font=`800 92px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('BUS STOP',256,322);
 // bicycle symbol 128 at (384,64)
 g.strokeStyle='rgba(245,240,225,.9)';g.lineWidth=7;circ(g,412,120,20);g.stroke();circ(g,484,120,20);g.stroke();g.beginPath();g.moveTo(412,120);g.lineTo(436,92);g.lineTo(470,92);g.lineTo(484,120);g.moveTo(436,92);g.lineTo(450,120);g.lineTo(470,92);g.stroke();
});
const DUV={man:[0,.5,.5,1],grate:[272/512,1-248/512,368/512,1-8/512],dash:[388/512,1-26/512,508/512,1-6/512],bus:[0,1-384/512,1,1-256/512],bike:[384/512,1-148/512,1,1-64/512]};
const DCM=new THREE.MeshStandardMaterial({map:ctex(DCC),transparent:true,depthWrite:false,roughness:.75,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
/* ---------- placement helpers and collision ---------- */
const LMP=[[70,86,3.2]];// player start
for(const b of blocks){const cx=(b.ix0+b.ix1)/2,cz=(b.iz0+b.iz1)/2;if(b.t==='court'||b.t==='market'||b.t==='parking')LMP.push([cx,cz+(b.t==='market'?1:0),2.2]);if(b.t==='office')LMP.push([b.x0+1.6,b.z1-1.6,1.6]);}
if(fountainB)LMP.push([fountainB.fountain.x,fountainB.fountain.z+4.2,1.6]);
for(const[x,z] of[[2.5,2.5],[MW-2.5,2.5],[2.5,MD-2.5],[MW-2.5,MD-2.5]])LMP.push([x,z,1.8]);
const okSpot=(x,z,r)=>{if(Math.hypot(x-ST.x,z-ST.z)<12+r)return false;for(const[a,b,rr] of LMP)if(Math.hypot(x-a,z-b)<rr+r)return false;return true;};
function cellsRect(x0,z0,x1,z1){const out=[];const c0=Math.floor(x0/CS+1e-6),c1=Math.ceil(x1/CS-1e-6)-1,r0=Math.floor(z0/CS+1e-6),r1=Math.ceil(z1/CS-1e-6)-1;for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){if(c<1||r<1||c>=GW-1||r>=GH-1)return null;out.push(r*GW+c);}return out;}
function cellsCirc(cx,cz,rad){const out=[];const c0=Math.floor((cx-rad)/CS),c1=Math.floor((cx+rad)/CS),r0=Math.floor((cz-rad)/CS),r1=Math.floor((cz+rad)/CS);for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){if(c<1||r<1||c>=GW-1||r>=GH-1)return null;if(Math.hypot((c+.5)*CS-cx,(r+.5)*CS-cz)<=rad+.12)out.push(r*GW+c);}if(!out.length){const c=Math.floor(cx/CS),r=Math.floor(cz/CS);out.push(r*GW+c);}return out;}
// footprint of an axis-aligned object (half sizes hx,hz in local space) rotated by ry (multiples of 90 degrees)
function fpRect(x,z,ry,hx,hz){const sw=Math.abs(Math.sin(ry))>.5;const ax=sw?hz:hx,az=sw?hx:hz;return cellsRect(x-ax,z-az,x+ax,z+az);}
const isFree=cells=>!!cells&&cells.every(k=>!grid[k]);
const sameH=(cells,h)=>!!cells&&cells.every(k=>Math.abs(hgt[k]-h)<.01);
function findSpot(i,set){const hx=sx[i],hz=sz[i],h0=hAt(hx,hz),px=sx[i]+sox[i],pz=sz[i]+soz[i],pc=Math.floor(px/CS),pr=Math.floor(pz/CS);let best=null,bd=1e9;
 for(let dr=-6;dr<=6;dr++)for(let dc=-6;dc<=6;dc++){const c=pc+dc,r=pr+dr;if(c<1||r<1||c>=GW-1||r>=GH-1)continue;const k=r*GW+c;if(grid[k]||set.has(k)||Math.abs(hgt[k]-h0)>.01)continue;
  const tx=(c+.5)*CS+(hash2(i,c,51)-.5)*.26,tz=(r+.5)*CS+(hash2(i,r,52)-.5)*.26;if(Math.hypot(tx-hx,tz-hz)>MAXD-.06)continue;const d=(tx-px)*(tx-px)+(tz-pz)*(tz-pz);if(d<bd){bd=d;best=[tx,tz];}}
 return best;}
// make a footprint solid: move trash out first (all items, alive or not, so a reload or a new city behaves the same); false = left walk-through
const N4=[[1,0],[-1,0],[0,1],[0,-1]];
// count trash items near a footprint that are not within 1.5 m of a walkable spot connected to the edge of a local window
function localBad(x0,z0,x1,z1){const c0=Math.max(1,Math.floor(x0/CS)-7),c1=Math.min(GW-1,Math.ceil(x1/CS)+7),r0=Math.max(1,Math.floor(z0/CS)-7),r1=Math.min(GH-1,Math.ceil(z1/CS)+7),w=c1-c0+1;
 const fr=(c,r)=>c>=1&&r>=1&&c<GW-1&&r<GH-1&&!grid[r*GW+c],okC=(c,r)=>fr(c-1,r-1)&&fr(c,r-1)&&fr(c-1,r)&&fr(c,r);const rc=new Uint8Array(w*(r1-r0+1)),q=[];
 for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){if(r!==r0&&r!==r1&&c!==c0&&c!==c1)continue;if(okC(c,r)){rc[(r-r0)*w+c-c0]=1;q.push(c,r);}}
 while(q.length){const r=q.pop(),c=q.pop();for(const[dc,dr] of N4){const cc=c+dc,rr=r+dr;if(cc<c0||cc>c1||rr<r0||rr>r1)continue;const j=(rr-r0)*w+cc-c0;if(rc[j]||!okC(cc,rr))continue;rc[j]=1;q.push(cc,rr);}}
 let bad=0;const X0=x0-2,X1=x1+2,Z0=z0-2,Z1=z1+2;query((x0+x1)/2,(z0+z1)/2,Math.hypot(x1-x0,z1-z0)/2+2.2,i=>{const px=sx[i]+sox[i],pz=sz[i]+soz[i];if(px<X0||px>X1||pz<Z0||pz>Z1)return;
  const cc=Math.round(px/CS),rr=Math.round(pz/CS);for(let dr=-3;dr<=3;dr++)for(let dc=-3;dc<=3;dc++){if(dc*dc+dr*dr>9)continue;const a=cc+dc,b=rr+dr;if(a<c0||a>c1||b<r0||b>r1)continue;if(rc[(b-r0)*w+a-c0])return;}bad++;});
 return bad;}
function solid(cells){if(!cells||!cells.length)return false;const nw=cells.filter(k=>!grid[k]);if(!nw.length)return true;const set=new Set(nw);
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const k of nw){const c=k%GW,r=(k/GW)|0;x0=Math.min(x0,c*CS);x1=Math.max(x1,(c+1)*CS);z0=Math.min(z0,r*CS);z1=Math.max(z1,(r+1)*CS);}
 const mv=[];let ok=true;
 query((x0+x1)/2,(z0+z1)/2,Math.hypot(x1-x0,z1-z0)/2+.05,i=>{if(!ok)return;const px=sx[i]+sox[i],pz=sz[i]+soz[i];if(!set.has(Math.floor(pz/CS)*GW+Math.floor(px/CS)))return;const t=findSpot(i,set);if(!t){ok=false;return;}mv.push(i,t[0],t[1]);});
 if(!ok){E.st.soft++;return false;}
 const before=localBad(x0,z0,x1,z1),old=[];
 for(let q=0;q<mv.length;q+=3){const i=mv[q];old.push(sox[i],soz[i]);sox[i]=mv[q+1]-sx[i];soz[i]=mv[q+2]-sz[i];}for(const k of nw)grid[k]=1;
 if(localBad(x0,z0,x1,z1)>before){for(let q=0;q<mv.length;q+=3){const i=mv[q];sox[i]=old[q/3*2];soz[i]=old[q/3*2+1];}for(const k of nw)grid[k]=0;E.st.pocket=(E.st.pocket||0)+1;return false;}
 for(let q=0;q<mv.length;q+=3)restSlot(mv[q]);
 E.st.moved+=mv.length/3;E.st.cells+=nw.length;E.st.solid++;return true;}
/* ---------- prefabs (local space: x along the object, +z = front) ---------- */
const WOOD=['#9a6b3e','#8a5c32','#a87a4a','#7d5a3a'],METAL='#2b2d30',STEEL='#7d848b',CONC='#b9b2a5';
const P_={};
P_.bench=(a,o)=>{const w=o.w||pick(WOOD),f=o.f||pick([METAL,'#2f4a3a','#3b3f45']);for(let k=0;k<4;k++)a('k',U.box,B(0,.45,-.17+k*.115,1.8,.04,.09),shade(w,(k%2)*.06));for(let k=0;k<3;k++)a('k',U.box,B(0,.6+k*.12,-.27,1.8,.09,.035,0,-.12),shade(w,.04));
 for(const s of[-.78,.78]){a('k',U.box,B(s,.22,0,.06,.44,.06),f);a('k',U.box,B(s,.42,0,.06,.05,.52),f);a('k',U.box,B(s,.62,-.27,.06,.44,.05,0,-.12),f);a('k',U.box,B(s,.62,.2,.06,.04,.3),f);}};
P_.bin=(a,o)=>{const c=o.c||pick(['#4d5359','#2f5d47','#24272b','#5a4a3a']);a('k',U.box,B(0,.42,0,.48,.8,.48),c);a('k',U.box,B(0,.86,0,.54,.08,.54),shade(c,-.2));a('k',U.box,B(0,.72,.245,.3,.1,.02),'#111214');a('k',U.box,B(0,.02,0,.4,.04,.4),'#1a1a1a');};
P_.bin2=(a,o)=>{const c=o.c||'#2f6fb0';a('k',U.c8,B(0,.48,0,.27,.96,.27),c);a('k',U.hemi,B(0,.96,0,.28,.12,.28),shade(c,-.25));a('k',U.c8,B(0,.5,0,.275,.12,.275),'#e8e8e8');};
const BIKEC=['#c0392b','#1d3557','#2a9d8f','#e9a32a','#6a4c93','#2b2d42','#f1faee','#457b9d'];
P_.bike=(a,o)=>{const c=o.c||pick(BIKEC);for(const s of[-.52,.52])a('k',U.tor,B(s,.34,0,.33,.33,.33),'#1a1a1a');
 a('k',U.box,B(-.12,.52,0,.62,.035,.035,0,0,.62),c);a('k',U.box,B(.18,.66,0,.62,.035,.035),c);a('k',U.box,B(-.27,.52,0,.035,.4,.035,0,0,.32),c);a('k',U.box,B(-.37,.36,0,.32,.03,.03,0,0,-.35),c);a('k',U.box,B(.46,.58,0,.035,.5,.035,0,0,.3),c);
 a('k',U.box,B(-.32,.79,0,.24,.05,.1),'#151515');a('k',U.box,B(.4,.88,0,.04,.04,.48),'#2a2a2a');if(o.basket)a('k',U.box,B(.62,.74,0,.26,.18,.32),'#8a6a3a');};
P_.rack=(a,o)=>{const n=o.n||3;for(let k=0;k<n;k++){const x=(k-(n-1)/2)*.8;a('k',U.box,B(x,.42,-.3,.04,.84,.04),STEEL);a('k',U.box,B(x,.42,.3,.04,.84,.04),STEEL);a('k',U.box,B(x,.84,0,.04,.04,.64),STEEL);}
 const base=curBase;for(const[k,flip,c] of (o.bikes||[])){curBase=base.clone().multiply(Mx((k-(n-1)/2)*.8+.1,0,0,flip?-PI/2:PI/2));P_.bike(a,{c,basket:R()<.3});}curBase=base;};
P_.news=(a,o)=>{const cs=o.cs||['#1d6fb8','#d62828','#f2c230'];cs.forEach((c,k)=>{const x=(k-(cs.length-1)/2)*.5;a('k',U.box,B(x,.24,0,.06,.48,.06),'#3a3d40');a('k',U.box,B(x,.75,0,.44,.55,.4),c);a('k',U.box,B(x,1.04,0,.46,.04,.42),shade(c,-.25));a('g',U.box,B(x,.82,.2,.32,.24,.02),'#ffffff');});};
P_.post=(a)=>{a('k',U.c10,B(0,.55,0,.22,1.05,.22),'#c8102e');a('k',U.hemi,B(0,1.07,0,.235,.14,.235),'#b00d27');a('k',U.c10,B(0,1.08,0,.24,.04,.24),'#a00b22');a('k',U.box,B(0,.85,.2,.18,.035,.04),'#1a1a1a');a('k',U.c10,B(0,.04,0,.24,.08,.24),'#1a1a1a');a('k',U.box,B(0,.6,.215,.1,.07,.01),'#f4f1e8');};
P_.planter=(a,o)=>{const L=o.L||1.4,c=o.c||pick([CONC,'#9a948a','#6d6a66','#b5a48a']);a('k',U.box,B(0,.3,0,L,.6,.62),c);a('k',U.box,B(0,.6,0,L+.06,.04,.68),shade(c,.08));a('k',U.box,B(0,.58,0,L-.1,.02,.5),'#4a3628');
 const n=Math.max(1,Math.round(L/.7));for(let k=0;k<n;k++)a('k',U.i1,B((k-(n-1)/2)*(L/n),.85,0,.36+R()*.08,.34+R()*.12,.3),vary('#4f8a3a',.12));if(o.fl)for(let k=0;k<6;k++)a('k',U.i0,B((R()-.5)*L*.8,1.02+R()*.12,(R()-.5)*.35,.07),pick(['#ff006e','#ffbe0b','#ffffff','#e63946','#8338ec']));};
P_.planterR=(a,o)=>{const c=o.c||'#b0a796';a('k',U.c10,B(0,.32,0,.62,.64,.62),c);a('k',U.c10,B(0,.65,0,.66,.04,.66),shade(c,.08));a('k',U.i1,B(0,1.05,0,.62,.62,.62),vary('#467f35',.1));
 for(let k=0;k<7;k++){const an=R()*TAU;a('k',U.i0,B(Math.cos(an)*.45,.95+R()*.25,Math.sin(an)*.45,.08),pick(['#ff006e','#ffbe0b','#ffffff','#fb5607']));}};
P_.aframe=(a,o)=>{for(const s of[-1,1]){a('k',U.box,B(0,.42,s*.13,.56,.84,.03,0,s*.16),'#5a4030');}sign(0,.44,.17,0,.46,.62,o.uv);curBase=curBase.clone().multiply(Mx(0,0,0,PI));sign(0,.44,.17,0,.46,.62,o.uv);};
P_.cafe=(a,o)=>{a('k',U.c8,B(0,.735,0,.36,.03,.36),o.top||'#e9e4da');a('k',U.box,B(0,.37,0,.05,.72,.05),METAL);a('k',U.box,B(0,.015,0,.36,.03,.36),METAL);
 const n=o.n||3,cc=o.chair||pick(['#2f6b4f','#7a3b2a','#3b3f45','#c9a227']);for(let k=0;k<n;k++){const an=k/n*TAU+(o.rot||0),cx=Math.sin(an)*.62,cz=Math.cos(an)*.62;
  const m=Mx(cx,0,cz,an+PI);const sub=(g,lx,ly,lz,sx,sy,sz,rx)=>{a('k',g,m.clone().multiply(B(lx,ly,lz,sx,sy,sz,0,rx||0)),cc);};sub(U.box,0,.45,0,.4,.04,.4);sub(U.box,0,.72,-.19,.4,.5,.03,-.08);sub(U.box,-.17,.22,0,.03,.45,.36);sub(U.box,.17,.22,0,.03,.45,.36);}
 if(o.umb){const c=o.umb;a('k',U.c6,B(0,1.25,0,.025,2.5,.025),'#d8d4cc');a('k',U.cone8,B(0,2.42,0,1.15,.42,1.15),c);a('k',U.c8,B(0,2.2,0,1.12,.05,1.12),shade(c,-.1));}};
P_.kiosk=(a)=>{const c='#2f5d47';a('k',U.box,B(0,1.15,0,2.4,2.3,1.7),c);a('k',U.box,B(0,2.4,0,2.9,.16,2.2),shade(c,-.25));a('k',U.box,B(0,2.52,0,2.6,.1,1.9),'#d9d2c0');
 a('g',U.box,B(0,1.45,.86,1.9,.9,.02),'#ffffff');a('k',U.box,B(0,.95,1.0,2.2,.06,.35),'#6b4a2b');for(let k=0;k<9;k++)a('k',U.box,B(-.95+k*.24,1.02,1.0,.2,.02,.28,0,-.2),pick(['#e63946','#ffbe0b','#4facfe','#ffffff','#2a9d8f','#ff8fab']));
 a('k',U.box,B(0,.5,1.0,2.2,.9,.32),shade(c,-.1));for(let k=0;k<4;k++)a('k',U.box,B(-.8+k*.53,.62,1.17,.42,.55,.02),pick(['#ffffff','#f2c230','#e63946','#1d6fb8']));
 a('l',U.box,B(0,1.92,.87,1.8,.05,.03),'#fff1c8');sign(0,2.75,.6,0,1.6,.55,UV.news,true);sign(0,2.75,-.6,PI,1.6,.55,UV.news);};
P_.statue=(a)=>{const st='#bcb3a3',br='#4f6b5c';a('k',U.box,B(0,.12,0,2.6,.24,2.6),shade(st,-.1));a('k',U.box,B(0,.85,0,1.7,1.3,1.7),st);a('k',U.box,B(0,1.56,0,1.95,.14,1.95),shade(st,.08));
 a('k',U.box,B(-.13,2.15,0,.17,1.05,.22),br);a('k',U.box,B(.13,2.15,0,.17,1.05,.22,0,0,-.06),br);a('k',U.box,B(0,3.0,0,.56,.78,.3),br);a('k',U.box,B(0,2.62,0,.62,.22,.34),shade(br,-.1));
 a('k',U.i1,B(0,3.58,0,.16,.19,.17),br);a('k',U.box,B(-.38,3.05,0,.13,.62,.14,0,0,.18),br);a('k',U.box,B(.42,3.55,0,.13,.68,.14,0,0,-.55),br);a('k',U.c6,B(.72,4.0,0,.025,1.5,.025,0,0,-.2),'#6b5a3a');
 a('k',U.box,B(.6,4.62,0,.42,.34,.03,0,0,-.2),'#c9a227');a('k',U.box,B(0,2.95,-.17,.6,.9,.05,0,.08),shade(br,-.15));sign(0,.95,.856,0,.9,.45,UV.plaque);};
P_.crates=(a,o)=>{const n=o.n||2;for(let k=0;k<n;k++){const y=.16+k*.33,ry=(R()-.5)*.3,w=pick(['#b58a57','#c49a64','#a77b4a']);a('k',U.box,B(0,y,0,.56,.3,.4,ry),w);a('k',U.box,B(0,y,0,.58,.06,.42,ry),shade(w,-.2));}
 const top=.16+(n-1)*.33+.17,pc=pick(['#e63946','#ffbe0b','#57cc99','#ff7b00','#9d4edd','#f4a261']);for(let k=0;k<6;k++)a('k',U.i0,B(-.18+(k%3)*.18,top+.04,-.08+Math.floor(k/3)*.16,.08),shade(pc,(R()-.5)*.2));};
P_.parasol=(a,o)=>{const c=o.c||pick(['#f8f4ec','#d62828','#2a9d8f','#e9a32a']);a('k',U.c6,B(0,1.3,0,.03,2.6,.03),'#d8d4cc');a('k',U.cone4,B(0,2.55,0,1.6,.5,1.6,PI/4),c);a('k',U.c10,B(0,.06,0,.25,.12,.25),'#666');};
P_.tlight=(a,o)=>{// pole at origin; heads face local +z and local +x
 a('k',U.c8,B(0,2.07,0,.07,4.15,.07),'#3a3d40');a('k',U.c8,B(0,.05,0,.14,.1,.14),'#2a2c2e');
 for(const[ang,green] of[[0,o.gz],[PI/2,!o.gz]]){const m=Mx(0,0,0,ang);const s=(g,lx,ly,lz,sx,sy,sz,c,t)=>a(t||'k',g,m.clone().multiply(B(lx,ly,lz,sx,sy,sz)),c);
  s(U.box,0,3.0,.2,.3,.92,.24,'#232527');s(U.box,0,3.0,.08,.44,1.06,.03,'#1a1b1c');
  [[3.28,'#ff3b2f','#3a0e0c',!green],[3.0,'#ffb02e','#3a2a0c',false],[2.72,'#3dff7a','#0c3a1c',green]].forEach(([y,on,off,lit])=>{s(U.disc,0,y,.325,.1,.1,1,lit?on:off,'l');s(U.box,0,y+.1,.38,.24,.02,.12,'#1a1b1c');});
  s(U.box,0,2.15,.13,.22,.3,.16,'#232527');s(U.box,0,2.15,.215,.15,.2,.01,green?'#2a2a2a':'#ff5a3a','l');}
 a('k',U.box,B(.09,1.1,.0,.06,.14,.1),'#e9c46a');};
P_.lampPark=(a)=>{a('k',U.c8,B(0,.2,0,.13,.4,.13),'#22302a');a('k',U.c8,B(0,1.9,0,.05,3.4,.05),'#22302a');a('k',U.box,B(0,3.62,0,.32,.06,.32),'#22302a');a('l',U.box,B(0,3.84,0,.24,.38,.24),'#ffe8b0');a('k',U.cone4,B(0,4.15,0,.3,.26,.3,PI/4),'#22302a');a('k',U.box,B(0,3.84,0,.27,.4,.05),'#22302a');a('k',U.box,B(0,3.84,0,.05,.4,.27),'#22302a');};
P_.picnic=(a)=>{const w='#9a6b3e';a('k',U.box,B(0,.74,0,1.8,.05,.78),w);for(const s of[-.62,.62])a('k',U.box,B(0,.44,s,1.8,.04,.26),shade(w,-.06));for(const s of[-.65,.65]){a('k',U.box,B(s,.38,0,.06,.06,1.5),shade(w,-.15));a('k',U.box,B(s,.37,.2,.06,.8,.06,0,.45),shade(w,-.15));a('k',U.box,B(s,.37,-.2,.06,.8,.06,0,-.45),shade(w,-.15));}};
P_.swing=(a)=>{const f='#c0392b';for(const s of[-1.5,1.5])for(const t of[-.55,.55])a('k',U.box,B(s,1.1,t*.92,.07,2.3,.07,0,t>0?-.25:.25),f);a('k',U.c8,B(0,2.18,0,.06,3.1,.06,0,0,PI/2),'#e9a32a');
 for(const s of[-.7,.7]){a('k',U.box,B(s-.18,1.4,0,.015,1.55,.015),'#888');a('k',U.box,B(s+.18,1.4,0,.015,1.55,.015),'#888');a('k',U.box,B(s,.6,0,.46,.04,.18),'#1d3557');}};
P_.slide=(a)=>{const f='#1d6fb8';for(const s of[-.35,.35])for(const t of[-.35,.35])a('k',U.box,B(-.9+t,.75,s,.06,1.5,.06),f);a('k',U.box,B(-.9,1.5,0,.8,.08,.8),'#e9a32a');
 for(const s of[-.3,.3])a('k',U.box,B(-1.55,.75,s,.05,1.7,.05,0,0,.25),'#888');for(let k=0;k<4;k++)a('k',U.box,B(-1.4-k*.1,.35+k*.35,0,.05,.04,.6),'#888');
 a('k',U.box,B(.35,.8,0,2.0,.05,.62,0,0,-.62),'#e63946');for(const s of[-.31,.31])a('k',U.box,B(.35,.9,s,2.0,.18,.04,0,0,-.62),'#c0392b');a('k',U.box,B(-.9,1.85,0,.8,.04,.04),f);};
P_.sandbox=(a)=>{for(const[x,z,w,d] of[[0,-1,2.2,.12],[0,1,2.2,.12],[-1.05,0,.12,2],[1.05,0,.12,2]])a('k',U.box,B(x,.15,z,w,.3,d),'#a87a4a');a('k',U.box,B(0,.1,0,2,.16,1.9),'#e8d4a2');a('k',U.box,B(.4,.24,.3,.2,.14,.2),'#e63946');};
P_.hedge=(a,o)=>{const L=o.L||2;a('k',U.box,B(0,.4,0,L,.8,.62),vary('#3f7a2f',.08));a('k',U.box,B(0,.82,0,L*.96,.08,.54),vary('#4a8a36',.08));};
P_.tuft=(a)=>{for(let k=0;k<2;k++){const an=k*2.1+R(),t=.25+R()*.2;a('k',U.cone4,B(Math.cos(an)*.04,t/2,Math.sin(an)*.04,.035,t,.035,an,Math.cos(an)*.25,Math.sin(an)*.25),vary('#5f9a43',.18));}};
P_.paymeter=(a)=>{a('k',U.box,B(0,.55,0,.08,1.1,.08),'#3a3d40');a('k',U.box,B(0,1.25,0,.36,.6,.26),'#1d5fb0');a('l',U.box,B(0,1.36,.135,.22,.14,.01),'#9ad0ff');a('k',U.box,B(0,1.12,.135,.1,.06,.01),'#222');};
P_.signPole=(a,o)=>{a('k',U.c6,B(0,1.3,0,.035,2.6,.035),'#8a9096');sign(0,2.45,.04,0,.6,.6,o.uv,true,o.uvB||o.uv);};
P_.stop=(a)=>{a('k',U.box,B(0,.08,0,1.6,.12,.18),'#d7d3c8');a('k',U.box,B(0,.08,0,1.0,.124,.185),'#f2c230');};
P_.ac=(a)=>{a('k',U.box,B(0,0,.17,.72,.5,.34),'#d9dcdc');a('k',U.disc,B(.12,0,.345,.17,.17,1),'#55595c');a('k',U.box,B(0,-.27,.17,.6,.04,.3),'#8a8f93');};
P_.dish=(a)=>{a('k',U.box,B(0,0,.08,.06,.06,.16),'#999');a('k',U.dish,B(0,0,.3,.36,.36,.36,0,-PI/2),'#e9e9e6');a('k',U.box,B(0,0,.42,.03,.03,.24),'#777');};
P_.tank=(a)=>{const w=pick(['#8a6a48','#7a5c3e','#9a9a96']);for(const[x,z] of[[-.6,-.6],[.6,-.6],[-.6,.6],[.6,.6]])a('k',U.box,B(x,.5,z,.1,1,.1),'#3a3d40');a('k',U.box,B(0,1.02,0,1.6,.06,1.6),'#3a3d40');a('k',U.c8,B(0,1.85,0,.85,1.6,.85),w);for(const y of[1.3,2.4])a('k',U.c8,B(0,y,0,.87,.04,.87),'#2b2d30');a('k',U.cone8,B(0,2.85,0,.9,.4,.9),shade(w,-.2));};
P_.aerial=(a)=>{a('k',U.c6,B(0,.8,0,.025,1.6,.025),'#9aa0a6');for(let k=0;k<3;k++)a('k',U.box,B(0,1.1+k*.22,0,.9-k*.2,.02,.02),'#9aa0a6');a('k',U.box,B(0,1.55,0,.02,.02,.7),'#9aa0a6');};
P_.mast=(a)=>{a('k',U.c6,B(0,1.6,0,.04,3.2,.04),'#a8adb2');for(let k=0;k<2;k++)a('k',U.box,B(0,2.4+k*.6,0,.7,.03,.03),'#a8adb2');a('l',U.i0,B(0,3.25,0,.06),'#ff4040');};
P_.hvac=(a)=>{a('k',U.box,B(0,.45,0,1.6,.9,1.0),'#c3c7cc');a('k',U.c10,B(-.4,.92,0,.32,.04,.32),'#55595c');a('k',U.c10,B(.4,.92,0,.32,.04,.32),'#55595c');a('k',U.box,B(0,.45,.505,1.4,.6,.01),'#9aa0a6');};
P_.hvacLo=(a)=>{a('k',U.box,B(0,.45,0,1.6,.9,1.0),'#c3c7cc');a('k',U.disc,B(0,.91,0,.34,1,.34,0,-PI/2),'#55595c');};
P_.solar=(a)=>{for(let k=0;k<3;k++){a('k',U.box,B(k*1.1-1.1,.45,0,1.0,.04,1.6,0,-.45),'#1f2a44');a('k',U.box,B(k*1.1-1.1,.25,-.3,.05,.5,.05),'#888');}};
P_.pipe=(a,o)=>{a('k',U.c6,B(0,o.h/2,0,.055,o.h,.055),o.c||'#6b6f73');a('k',U.box,B(0,o.h-.05,-.05,.14,.1,.2),o.c||'#6b6f73');for(let y=1.2;y<o.h;y+=2.4)a('k',U.box,B(0,y,-.04,.13,.04,.1),'#444');};
P_.flowerbox=(a)=>{a('k',U.box,B(0,0,.12,.9,.18,.22),pick(['#7a3b2a','#5a4030','#f4f1e8','#2f5d47']));a('k',U.box,B(0,.12,.12,.84,.1,.16),'#4f8a3a');for(let k=0;k<4;k++)a('k',U.box,B(-.3+k*.2,.2,.12+(R()-.5)*.08,.1,.08,.08),pick(['#e63946','#ff8fab','#ffbe0b','#ffffff','#ff006e','#4f8a3a','#4f8a3a']));};
P_.canopy=(a,o)=>{const w=o.w||3.2;a('k',U.box,B(0,3.05,.7,w,.12,1.4),'#3a3f45');a('k',U.box,B(0,3.0,1.4,w,.22,.04),'#2a2d30');for(const s of[-w/2+.2,w/2-.2])a('k',U.box,B(s,3.55,.7,.03,.03,1.6,0,.6),'#777');a('l',U.box,B(0,2.98,.7,w*.8,.02,.12),'#fff3d6');};
P_.phone=(a)=>{a('k',U.box,B(0,1.2,0,.9,2.4,.9),'#b5121b');a('g',U.box,B(0,1.35,.451,.7,1.6,.01),'#fff');a('g',U.box,B(.451,1.35,0,.01,1.6,.7),'#fff');a('g',U.box,B(-.451,1.35,0,.01,1.6,.7),'#fff');a('k',U.box,B(0,2.45,0,.98,.12,.98),'#9a0f17');a('l',U.box,B(0,2.32,.452,.6,.12,.01),'#fff6d8');};
SMALL=new Set([P_.bin,P_.bin2,P_.news,P_.post,P_.ac,P_.dish,P_.pipe,P_.flowerbox,P_.tuft,P_.crates,P_.aframe,P_.paymeter,P_.stop,P_.aerial,P_.mast,P_.tank,P_.hvac,P_.solar,P_.tlight,P_.lampPark,P_.rack,P_.signPole,P_.sandbox]);
/* trees for the outer ring: cheaper canopies, three shapes */
const CANS=[0,1,2].map(sd=>{const Rr=mulberry(300+sd),A=mkA();for(let k=0;k<3;k++){const an=Rr()*TAU+k*2.1,r=k?.6+Rr()*.3:0,s=k?.95+Rr()*.3:1.3;addGeo(A,U.i1,Mx(Math.cos(an)*r,k?2.5+Rr():3,Math.sin(an)*r,0,s*1.25,s,s*1.25),'#ffffff');}return A;});
function tree(x,z,y,s){const A=CANS[Math.floor(R()*3)],col=pick(['#4f8f3a','#5e9e44','#447f31','#6aab4c','#58923f']);tmpC.set(col).convertSRGBToLinear();const m=Mx(x,y,z,R()*6,s);_n3.getNormalMatrix(m);const K=inMap(x,z)?KIT[x<70?0:1]:KO;
 for(let i=0;i<A.p.length;i+=3){_V3.set(A.p[i],A.p[i+1],A.p[i+2]).applyMatrix4(m);K.p.push(_V3.x,_V3.y,_V3.z);_V3.set(A.n[i],A.n[i+1],A.n[i+2]).applyMatrix3(_n3).normalize();K.n.push(_V3.x,_V3.y,_V3.z);const v=A.c[i];K.c.push(tmpC.r*v,tmpC.g*v,tmpC.b*v);}
 curBase=m;curK=K;add('k',U.c8,B(0,1.1,0,.16,2.2,.16),'#6b4a32');}
/* ---------- cars: three body styles, paint (shared car material) + glass + matte trim ---------- */
const CARP=['#e8e8e6','#e8e8e6','#c8ccd0','#c8ccd0','#9aa1a8','#5d646b','#2a2d31','#1b1d20','#1d3557','#3a5f8f','#8c1c13','#c0392b','#2f4a3a','#c9b38a','#e9a32a','#6a4c93','#2a9d8f','#f1faee'];
function hexa(t,col,bl,bw,tl0,tl1,tw,y0,y1,a,bl0){// frustum box: bottom x from bl0..bl (len), top x from tl0..tl1
 const b0=bl0===undefined?-bl/2:bl0,b1=bl0===undefined?bl/2:bl0+bl;const P=[[b0,y0,-bw/2],[b1,y0,-bw/2],[b1,y0,bw/2],[b0,y0,bw/2],[tl0,y1,-tw/2],[tl1,y1,-tw/2],[tl1,y1,tw/2],[tl0,y1,tw/2]];
 const T=P.map(p=>{_V3.set(p[0],p[1],p[2]).applyMatrix4(curBase);return[_V3.x,_V3.y,_V3.z];});const A=t==='p'?PAINT[curIn?0:1]:t==='g'?GLS:curK;
 const F=[[3,2,6,7],[1,0,4,5],[2,1,5,6],[0,3,7,4],[7,6,5,4]];for(const f of F)quadN(A,T[f[0]],T[f[1]],T[f[2]],T[f[3]],col);}
const CARS=[
 {n:'sedan',L:4.15,W:1.76,y0:.3,y1:.78,cab:[-1.25,.85,-.95,.32],ch:1.3,wb:[1.32,-1.28]},
 {n:'hatch',L:3.75,W:1.7,y0:.3,y1:.8,cab:[-1.6,.6,-1.5,.0],ch:1.38,wb:[1.18,-1.2]},
 {n:'suv',L:4.15,W:1.84,y0:.38,y1:.95,cab:[-1.85,.7,-1.8,.15],ch:1.66,wb:[1.3,-1.3]},
 {n:'van',L:4.15,W:1.8,y0:.34,y1:.92,cab:[-2.02,1.05,-2.02,.72],ch:1.95,wb:[1.35,-1.35]}];
function car(x,y,z,ry,col,type){curBase=Mx(x,y,z,ry);curIn=inMap(x,z);curK=curIn?KS:KO;const C=CARS[type],L=C.L,W=C.W,lo=!curIn;
 hexa('p',col,L,W,-L/2+.06,L/2-.12,W-.08,C.y0,C.y1);// body
 hexa('p',col,L+.02,W+.01,-L/2-.01,L/2+.01,W+.01,C.y0-.06,C.y0+.02);
 const[c0,c1,t0,t1]=C.cab;hexa('p',col,c1-c0,W-.1,t0,t1,W-.3,C.y1,C.ch,null,c0);// cabin (roof + pillars)
 hexa('g','#ffffff',c1-c0+.03,W-.08,t0-.015,t1+.015,W-.27,C.y1+.06,C.ch-.06,null,c0-.015);// glass band
 const k=(g,lx,ly,lz,sx,sy,sz,c,rx,rz)=>add('k',g,B(lx,ly,lz,sx,sy,sz,0,rx,rz),c);
 for(const wx of C.wb)for(const s of[-1,1]){k(lo?U.c6:U.c8,wx,.33,s*(W/2-.12),.33,.22,.33,'#161616',PI/2);if(!lo)k(U.disc,wx,.33,s*(W/2+.012),.19,.19,1,'#b8bcc0',0,0);}
 k(U.box,L/2-.01,C.y0+.06,0,.06,.14,W-.1,'#222');k(U.box,-L/2+.01,C.y0+.06,0,.06,.14,W-.1,'#222');
 k(U.box,L/2-.04,C.y1-.15,0,.04,.12,W*.4,'#2a2a2a');
 if(!lo)for(const s of[-1,1]){k(U.box,L/2-.05,C.y1-.13,s*(W/2-.2),.04,.12,.3,'#f4f1e0');k(U.box,-L/2+.03,C.y1-.12,s*(W/2-.18),.04,.13,.3,'#c81e1e');k(U.box,c1-.05,C.y1+.12,s*(W/2+.05),.12,.08,.1,shade(col,-.1));}
 if(!lo){k(U.box,L/2-.02,C.y0+.09,0,.02,.1,.42,'#f4f4f0');k(U.box,-L/2+.02,C.y0+.12,0,.02,.1,.42,'#f4f4f0');}
 if(type===3)k(U.box,-.3,C.y1+.5,(W/2+.002),1.6,.5,.01,pick(['#e63946','#2a9d8f','#f2c230','#1d6fb8']));}
const carType=()=>{const r=R();return r<.45?0:r<.7?1:r<.9?2:3;};
// replace the original two-box cars: same positions and footprints, new bodies
const carIM=world.children.find(o=>o.isInstancedMesh&&o.geometry===PG.car),glassIM=world.children.find(o=>o.isInstancedMesh&&o.geometry===PG.carGlass);
const paintMat=carIM?carIM.material:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.35}),glassMat=glassIM?glassIM.material:new THREE.MeshStandardMaterial({color:lin('#1d2a38'),roughness:.05,metalness:.5});
for(const c of PROPS.car){const along=Math.abs(Math.cos(c.ry))>.5;void along;car(c.x,c.y,c.z,c.ry,CARP[Math.floor(c.c*CARP.length)],carType());}
tally('carsInner');if(carIM)carIM.visible=false;if(glassIM)glassIM.visible=false;
/* ---------- inner city: sidewalk furniture along every block edge ---------- */
const SOLID=[];// [cells] collected, made solid at the end in order
const want=(cells,x,z,r)=>{if(!cells||!isFree(cells)||!okSpot(x,z,r||.6))return false;if(!sameH(cells,hgt[cells[0]]))return false;SOLID.push(cells);for(const k of cells)grid[k]=2;return true;};// reserve (2 = mine, pending)
const CHO={shops:[['bench',3],['bin',2],['rack',2.5],['news',1],['post',.6],['planter',1.4],['none',1.2]],old:[['bench',3],['bin',2],['rack',2],['news',.8],['post',.6],['planter',1.6],['none',1.2]],
 office:[['planterL',3],['bench',2.5],['rack',2],['bin',1],['none',1]],plaza:[['bin',2.5],['rack',2.5],['bench',1],['news',1.2],['none',1]],market:[['bin',2],['rack',2],['crates',1.5],['none',1.5]],
 park:[['bench',4],['bin',3],['none',1.5]],parking:[['bin',2],['paymeter',1.2],['none',3]],court:[['bench',2],['bin',2],['rack',1.5],['none',1.5]]};
CHO.old2=CHO.old;
const wpick=L=>{let t=0;for(const[,w] of L)t+=w;let r=R()*t;for(const[n,w] of L){r-=w;if(r<=0)return n;}return L[L.length-1][0];};
function edgeSpots(b){const out=[],ins=b.t==='old'||b.t==='old2'||b.t==='shops'||b.t==='office'?1.3:1.0;// not on the map's outer edge (keeps the edge strip reachable)
 for(let x=b.x0+10;x<b.x1-5;x+=12){if(b.z0>1)out.push([x,b.z0+ins,0]);if(b.z1<MD-1)out.push([x,b.z1-ins,PI]);}
 for(let z=b.z0+16;z<b.z1-6;z+=12){if(b.x0>1)out.push([b.x0+ins,z,PI/2]);if(b.x1<MW-1)out.push([b.x1-ins,z,-PI/2]);}return out;}
function furn(kind,x,z,ry,y){// ry: the inward direction the object faces
 const s=Math.abs(Math.sin(ry))>.5;
 switch(kind){
  case'bench':{const c=fpRect(x,z,ry,.95,.32);if(want(c,x,z)){place(P_.bench,x,y,z,ry);for(const k of c)TOP[k]=Math.max(TOP[k],y+.48);}else return false;break;}
  case'bin':{const c=fpRect(x,z,ry,.26,.26);if(!want(c,x,z,.3))return false;R()<.25?place(P_.bin2,x,y,z,ry,{c:pick(['#2f6fb0','#2f8a4f','#c9a227'])}):place(P_.bin,x,y,z,ry);break;}
  case'rack':{const c=fpRect(x,z,ry,1.25,.62);if(!want(c,x,z))return false;const bikes=[];for(let k=0;k<3;k++)if(R()<.62)bikes.push([k,R()<.5,pick(BIKEC)]);place(P_.rack,x,y,z,ry+PI/2,{n:3,bikes});break;}
  case'news':{const c=fpRect(x,z,ry,.75,.25);if(!want(c,x,z))return false;place(P_.news,x,y,z,ry,{cs:[pick(['#1d6fb8','#2a9d8f']),pick(['#d62828','#e9a32a']),pick(['#f2c230','#f1faee','#6a4c93'])]});break;}
  case'post':{const c=cellsCirc(x,z,.22);if(!want(c,x,z))return false;place(P_.post,x,y,z,ry);break;}
  case'planter':{const c=fpRect(x,z,ry,.72,.34);if(!want(c,x,z))return false;place(P_.planter,x,y,z,ry,{L:1.4,fl:R()<.5});break;}
  case'planterL':{const c=fpRect(x,z,ry,1.25,.36);if(!want(c,x,z))return false;place(P_.planter,x,y,z,ry,{L:2.4,fl:R()<.4});break;}
  case'crates':{const c=fpRect(x,z,ry,.3,.22);if(!want(c,x,z))return false;place(P_.crates,x,y,z,ry,{n:1+Math.floor(R()*3)});break;}
  case'paymeter':{const c=fpRect(x,z,ry,.2,.15);if(!want(c,x,z))return false;place(P_.paymeter,x,y,z,ry);break;}
  default:return false;}
 void s;return true;}
tally('pre');for(const b of blocks){const L=CHO[b.t]||CHO.old;for(const[x,z,ry] of edgeSpots(b)){const k=wpick(L);if(k!=='none')furn(k,x,z,ry,CURB);}}
tally('edgeFurn');
/* corners: traffic lights + street names at the four crossings, newspaper boxes and post boxes */
let tli=0;
for(let ix=0;ix<2;ix++)for(let iz=0;iz<2;iz++){const X=RX[ix],Z=RZ[iz];for(const sxn of[-1,1])for(const szn of[-1,1]){const x=X+sxn*(RHW+.85),z=Z+szn*(RHW+.85);
 const c=cellsCirc(x,z,.12);if(!c||!isFree(c))continue;SOLID.push(c);for(const k of c)grid[k]=2;
 // heads: local +z faces the road along z, local +x faces the road along x; rotate so heads point toward the crossing
 const ry=Math.atan2(sxn,szn)-PI/4;place(P_.tlight,x,CURB,z,ry,{gz:(ix+iz)%2===0});
 // street name plates on alternate corners
 if((tli++)%2===0){curBase=Mx(x,CURB,z,0);sign(0,4.0,0,0,1.0,.25,UV.plate(iz?3:0),true);sign(0,3.72,0,PI/2,1.0,.25,UV.plate(ix?2:1),true);}}}
// corner clusters on building blocks
for(const b of blocks){if(!(b.t==='shops'||b.t==='old'||b.t==='old2'||b.t==='office'||b.t==='plaza'))continue;
 const cs=[[b.x0+2.6,b.z0+1.0,0],[b.x1-2.6,b.z0+1.0,0],[b.x0+2.6,b.z1-1.0,PI],[b.x1-2.6,b.z1-1.0,PI]];
 for(const[x,z,ry] of cs){if(x<3||z<3||x>MW-3||z>MD-3)continue;const r=R();if(r<.4)furn('news',x,z,ry,CURB);else if(r<.62)furn('post',x,z,ry,CURB);else if(r<.82)furn('bin',x,z,ry,CURB);}}
tally('corners');
/* ---------- shop fronts: café tables, A-frames, blade signs, office canopies, wall details ---------- */
const bladeOf={8:0,9:1,10:2,11:3,12:4,13:5};
for(const b of blds){const Rb=mulberry(Math.floor(b.x0*131+b.z0*17));
 const faces=[{a:[b.x0,b.z1],d:[1,0],L:b.x1-b.x0,n:[0,0,1],street:Math.abs(b.z1-b.blk.iz1)<.05},{a:[b.x1,b.z0],d:[-1,0],L:b.x1-b.x0,n:[0,0,-1],street:Math.abs(b.z0-b.blk.iz0)<.05},
  {a:[b.x1,b.z1],d:[0,-1],L:b.z1-b.z0,n:[1,0,0],street:Math.abs(b.x1-b.blk.ix1)<.05},{a:[b.x0,b.z0],d:[0,1],L:b.z1-b.z0,n:[-1,0,0],street:Math.abs(b.x0-b.blk.ix0)<.05}];
 let bladeDone=false,canDone=false;
 for(const f of faces){const nb=Math.max(1,Math.round(f.L/3)),bw=f.L/nb;const doorBay=Math.floor(Rb()*nb);for(let i=0;i<nb;i++)Rb();
  const aw=[];for(let i=0;i<nb;i++){let has=false;if(f.street&&b.style!=='office'){const k=i===doorBay&&nb>1?14:b.shop;if(k>=8&&k<=13)has=Rb()<.85;}aw.push(has);}
  const fang=Math.atan2(f.n[0],f.n[2]);// facing outward
  const at=(t,off)=>[f.a[0]+f.d[0]*t+f.n[0]*off,f.a[1]+f.d[1]*t+f.n[2]*off];
  // wall details on every face: drainpipe near one end, AC units, satellite dishes, flower boxes
  if(R()<.75){const t=R()<.5?.22:f.L-.22;const[x,z]=at(t,.08);place(P_.pipe,x,CURB,z,fang,{h:b.h-CURB+.1,c:b.style==='office'?'#8a9096':pick(['#6b6f73','#5a4a3a','#7a3b2a'])});}
  for(let i=0;i<nb;i++)for(let fl=1;fl<b.floors;fl++){const y0=3.6+(fl-1)*3.2,r=R();const tb=bw*(i+.5);
   if(r<(b.style==='office'?.03:.075)){const[x,z]=at(tb-bw*.36,0);place(P_.ac,x,y0+1.25,z,fang);}
   else if(r<(b.style==='office'?.035:.095)){const[x,z]=at(tb+bw*.36,0);place(P_.dish,x,y0+2.2,z,fang);}
   else if(b.style==='plaster'&&f.street&&r<.25){const[x,z]=at(tb,0);place(P_.flowerbox,x,y0+.78,z,fang);}}
  if(!f.street)continue;
  // office entrance canopy + planters
  if(b.style==='office'&&!canDone&&f.L>7){canDone=true;const t=f.L/2;const[x,z]=at(t,0);place(P_.canopy,x,CURB,z,fang,{w:Math.min(4.2,f.L*.4)});
   for(const s of[-1,1]){const[px,pz]=at(t+s*2.6,.75);const c=fpRect(px,pz,fang,.6,.33);if(want(c,px,pz))place(P_.planter,px,CURB,pz,fang,{L:1.2,fl:true});}}
  if(b.style==='office')continue;
  // blade sign near the door
  if(!bladeDone&&bladeOf[b.shop]!==undefined){bladeDone=true;const t=Math.min(f.L-.3,Math.max(.3,bw*(doorBay+(doorBay<nb-1?1:0))));const[x,z]=at(t,0);setBase(x,CURB,z,fang,true);
   const u=b.floors>=4&&R()<.25?UV.blade(7):UV.blade(bladeOf[b.shop]);add('k',U.box,B(0,4.22,.4,.04,.04,.8),'#2b2b2b');add('k',U.box,B(0,4.22,.02,.12,.24,.04),'#2b2b2b');sign(0,3.8,.44,PI/2,.72,.72,u,true);}
  // café / bakery terrace tables; A-frame boards for the others
  if(b.shop===9||(b.shop===8&&R()<.6)){for(let i=0;i<nb;i++){if(i===doorBay&&nb>1)continue;if(R()<.25)continue;const[x,z]=at(bw*(i+.5),1.25);const c=cellsCirc(x,z,.3);
    if(want(c,x,z,.5))place(P_.cafe,x,CURB,z,R()*TAU,{n:2+Math.floor(R()*2),umb:aw[i]?null:pick(['#f8f4ec','#2f6b4f','#b0302a','#e9a32a']),top:'#e9e4da'});}
   const[x,z]=at(bw*(doorBay+.5)+(doorBay<nb-1?bw*.5:-bw*.5),.8);const c=fpRect(x,z,fang,.3,.2);if(want(c,x,z,.3))place(P_.aframe,x,CURB,z,fang,{uv:UV.menu});}
  else if(R()<.55){const[x,z]=at(bw*(doorBay+.5)+(doorBay<nb-1?bw*.55:-bw*.55),.75);const c=fpRect(x,z,fang,.3,.2);if(want(c,x,z,.3))place(P_.aframe,x,CURB,z,fang,{uv:R()<.5?UV.open:UV.menu});}}
 // roof clutter
 const h=b.h,rx0=b.x0+1.3,rx1=b.x1-1.3,rz0=b.z0+1.3,rz1=b.z1-1.3;if(rx1<=rx0||rz1<=rz0)continue;
 if(b.roof==='gable'){const along=(b.x1-b.x0)>=(b.z1-b.z0),rh=Math.min(3.4,Math.min(b.x1-b.x0,b.z1-b.z0)*.42);if(R()<.6){const t=1-b.ex[0];const x=along?lerp(b.x0+1,b.x1-1,t):(b.x0+b.x1)/2,z=along?(b.z0+b.z1)/2:lerp(b.z0+1,b.z1-1,t);place(P_.aerial,x,h+.2+rh-.05,z,R()*3);}}
 else{const fx=lerp(rx0,rx1,1-b.ex[0]),fz=lerp(rz0,rz1,b.ex[2]);
  if(b.style!=='office'&&R()<.45&&b.floors<=5)place(P_.tank,clamp(fx,rx0+.8,rx1-.8),h+.1,clamp(fz,rz0+.8,rz1-.8),R()*3);
  else if(R()<.6)place(P_.hvac,clamp(fx,rx0+.9,rx1-.9),h+.1,clamp(fz,rz0+.6,rz1-.6),R()<.5?0:PI/2);
  if(R()<.4)place(P_.mast,lerp(rx0,rx1,R()),h+.1,lerp(rz0,rz1,R()),0);
  if(R()<.35)place(P_.dish,lerp(rx0,rx1,R()),h+.75,lerp(rz0,rz1,R()),R()*TAU);
  if(b.style==='office'&&R()<.5&&rx1-rx0>4&&rz1-rz0>3)place(P_.solar,(rx0+rx1)/2,h+.1,lerp(rz0,rz1,.75),0);}}
tally('shopsWallsRoofs');
/* ---------- districts ---------- */
const blk=t=>blocks.find(b=>b.t===t);
{// plaza: statue, newsstand, phone box, round planters
 const b=blk('plaza');if(b){const sx0=(b.ix0+b.ix1)/2,sz0=b.iz0+5.2;{const c=fpRect(sx0,sz0,0,1.3,1.3);if(want(c,sx0,sz0,0))place(P_.statue,sx0,CURB,sz0,0);}
  {const x=b.ix0+8.5,z=b.iz0+22;const c=fpRect(x,z,PI/2,1.5,1.15);if(want(c,x,z,0))place(P_.kiosk,x,CURB,z,PI/2);}
  {const x=b.ix1-8,z=b.iz0+18;const c=fpRect(x,z,0,.48,.48);if(want(c,x,z,0))place(P_.phone,x,CURB,z,-PI/2);}
  for(const[x,z] of[[b.ix0+9,b.iz0+12],[b.ix1-9,b.iz0+12],[b.ix0+15,b.iz1-6],[b.ix1-15,b.iz1-6]]){const c=cellsCirc(x,z,.66);if(want(c,x,z,0))place(P_.planterR,x,CURB,z,R()*6);}
  // café terrace in the plaza with parasols
  for(let k=0;k<3;k++){const x=b.ix1-4.5-k*3.3,z=b.iz0+11+(k%2)*1.6;const c=cellsCirc(x,z,.3);if(want(c,x,z,0))place(P_.cafe,x,CURB,z,R()*TAU,{n:3,umb:pick(['#f8f4ec','#b0302a','#2f6b4f'])});}}}
tally('plaza');
{// market: crate stacks by every stall, parasol tables, bunting with lights over the lanes
 const b=blk('market');if(b){for(const s of PROPS.stall){if(s.z>b.iz1-1)continue;for(const sd of[-1,1]){if(R()<.35)continue;const x=s.x+sd*2.15,z=s.z+(R()-.5)*1.2;const c=fpRect(x,z,0,.3,.22);if(want(c,x,z,0))place(P_.crates,x,CURB,z,R()*.4,{n:1+Math.floor(R()*3)});}}
  for(let c=0;c<3;c++){const x=b.ix0+7+5.75+c*11.5,z=b.iz0+15;const cc=cellsCirc(x,z,.3);if(want(cc,x,z,0)){place(P_.parasol,x,CURB,z,0,{});place(P_.cafe,x,CURB,z,R()*TAU,{n:2,top:'#c9b38a'});}}
  for(const z of[b.iz0+1.2,b.iz0+15,b.iz0+28]){if(z>b.iz1-.5)continue;const x0=b.ix0+.6,x1=b.ix1-.6;for(const x of[x0,x1]){const c=cellsCirc(x,z,.1);if(c&&isFree(c)){SOLID.push(c);for(const k of c)grid[k]=2;}place((a)=>{a('k',U.c6,B(0,2.4,0,.05,4.8,.05),'#3a3d40');},x,CURB,z,0);}
   const N=46,y0=4.6,sag=.9;curBase=new THREE.Matrix4();curIn=true;curK=KIT[1];for(let k=0;k<N;k++){const t0=k/N,t1=(k+1)/N,xa=lerp(x0,x1,t0),xb=lerp(x0,x1,t1),ya=CURB+y0-sag*4*t0*(1-t0),yb=CURB+y0-sag*4*t1*(1-t1);
    add('k',U.box,Mx((xa+xb)/2,(ya+yb)/2,z,0,xb-xa,.02,.02,0,Math.atan2(yb-ya,xb-xa)),'#333');
    if(k%2===0){const col=['#e63946','#ffbe0b','#2a9d8f','#3a86ff','#ff8fab','#57cc99'][(k/2)%6];const xm=(xa+xb)/2,ym=(ya+yb)/2;const A=KIT[1];quadN(A,[xa,ya,z],[xb,yb,z],[xm,ym-.42,z+.001],[xm,ym-.42,z+.001],col);quadN(A,[xb,yb,z],[xa,ya,z],[xm,ym-.42,z-.001],[xm,ym-.42,z-.001],col);}
    else{curBase=new THREE.Matrix4();add('l',U.box,Mx(xa,ya-.06,z,0,.08,.1,.08),'#ffe2a0');}}}}}
tally('market');
{// park: hedges with gaps at the paths, playground, picnic tables, lamps, flower beds, grass tufts
 const b=blk('park');if(b){const cx=(b.ix0+b.ix1)/2,cz=(b.iz0+b.iz1)/2;
  const run=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/2)),hor=Math.abs(z1-z0)<.01;for(let k=0;k<n;k++){const t=(k+.5)/n,x=lerp(x0,x1,t),z=lerp(z0,z1,t),seg=L/n;
   const c=hor?cellsRect(x-seg/2,z-.25,x+seg/2,z+.25):cellsRect(x-.25,z-seg/2,x+.25,z+seg/2);if(!c||!isFree(c))continue;SOLID.push(c);for(const kk of c)grid[kk]=2;place(P_.hedge,x,CURB,z,hor?0:PI/2,{L:seg+.02});}};
  const g=2.8,e=.45;run(b.ix0+.6,b.iz0+e,cx-g,b.iz0+e);run(cx+g,b.iz0+e,b.ix1-.6,b.iz0+e);run(b.ix0+.6,b.iz1-e,cx-g,b.iz1-e);run(cx+g,b.iz1-e,b.ix1-.6,b.iz1-e);
  run(b.ix0+e,b.iz0+1.2,b.ix0+e,cz-g);run(b.ix0+e,cz+g,b.ix0+e,b.iz1-1.2);run(b.ix1-e,b.iz0+1.2,b.ix1-e,cz-g);run(b.ix1-e,cz+g,b.ix1-e,b.iz1-1.2);
  // playground in the north-east quadrant: try a few spots each
  const tryP=(fn,hx,hz,ry,cands,o)=>{for(const[x,z] of cands){const c=fpRect(x,z,ry,hx,hz);if(want(c,x,z,0)){place(fn,x,CURB,z,ry,o);return true;}}return false;};
  tryP(P_.swing,1.75,.7,0,[[cx+8,cz-10],[cx+10,cz-9],[cx+7,cz-12],[cx+11,cz-12],[cx+6,cz-8]]);
  tryP(P_.slide,1.9,.5,0,[[cx+8,cz-6],[cx+10,cz-5.5],[cx+12,cz-7],[cx+6.5,cz-5.5]]);
  tryP(P_.sandbox,1.15,1.05,0,[[cx+12.5,cz-11],[cx+12.5,cz-4.5],[cx+4.5,cz-11.5]]);
  for(const cand of[[[cx-9,cz+9],[cx-11,cz+7],[cx-8,cz+11]],[[cx+9,cz+9],[cx+11,cz+11],[cx+8,cz+7]],[[cx-9,cz-9],[cx-11,cz-11],[cx-7,cz-11]]])tryP(P_.picnic,.95,.8,R()<.5?0:PI/2,cand);
  for(const[x,z] of[[cx-8,cz-1.9],[cx+8,cz+1.9],[cx-1.9,cz+8],[cx+1.9,cz-8],[cx-13,cz+1.9],[cx+13,cz-1.9]]){const c=cellsCirc(x,z,.14);if(want(c,x,z,0))place(P_.lampPark,x,CURB,z,0);}
  // flower beds around the fountain circle (walk-through) and grass tufts
  for(let q=0;q<4;q++)for(let k=0;k<7;k++){const an=q*PI/2+PI/4+(k-3)*.17,r=5.6;const x=cx+Math.cos(an)*r,z=cz+Math.sin(an)*r;place((a)=>{a('k',U.box,B(0,.06,0,.5,.12,.5),'#5a4030');for(let j=0;j<4;j++)a('k',U.i0,B((R()-.5)*.35,.2+R()*.08,(R()-.5)*.35,.09),pick(['#ff006e','#ffbe0b','#ffffff','#fb5607','#8338ec','#ff8fab']));a('k',U.i0,B(0,.13,0,.24,.1,.24),'#3f7f34');},x,CURB,z,an);}
  for(let k=0;k<240;k++){const x=lerp(b.ix0+1,b.ix1-1,R()),z=lerp(b.iz0+1,b.iz1-1,R());const i=Math.floor(z/CS)*GW+Math.floor(x/CS);if(surf[i]!==SU.grass||grid[i])continue;place(P_.tuft,x,CURB,z,0);}}}
tally('park');
{// court: chain-link fence with gates, nets on the hoops, a bench bag
 const b=blk('court');if(b){const x0=b.ix0,x1=b.ix1,z0=b.iz0,z1=b.iz1,cx=(x0+x1)/2,cz=(z0+z1)/2;const H=2.9;
  const seg=(xa,za,xb,zb)=>{const L=Math.hypot(xb-xa,zb-za),n=Math.max(1,Math.round(L/2.6));curBase=new THREE.Matrix4();curIn=true;curK=KIT[0];
   for(let k=0;k<=n;k++){const x=lerp(xa,xb,k/n),z=lerp(za,zb,k/n);add('k',U.c6,Mx(x,CURB+H/2,z,0,.045,H,.045),'#5c646b');const c=cellsCirc(x,z,.1);if(c&&isFree(c)){SOLID.push(c);for(const kk of c)grid[kk]=2;}}
   const ang=Math.atan2(xb-xa,zb-za);add('k',U.c6,Mx((xa+xb)/2,CURB+H,(za+zb)/2,ang,.03,L,.03,PI/2),'#5c646b');
   for(let k=0;k<n;k++){const xa2=lerp(xa,xb,k/n),za2=lerp(za,zb,k/n),xb2=lerp(xa,xb,(k+1)/n),zb2=lerp(za,zb,(k+1)/n);curBase=new THREE.Matrix4();
    tq(SG,[xa2,CURB+.05,za2],[xb2,CURB+.05,zb2],[xb2,CURB+H,zb2],[xa2,CURB+H,za2],UV.fence);tq(SG,[xb2,CURB+.05,zb2],[xa2,CURB+.05,za2],[xa2,CURB+H,za2],[xb2,CURB+H,zb2],UV.fence);
    const c=xa2===xb2?cellsRect(xa2-.1,Math.min(za2,zb2),xa2+.1,Math.max(za2,zb2)):cellsRect(Math.min(xa2,xb2),za2-.1,Math.max(xa2,xb2),za2+.1);const fc=c&&c.filter(k=>!grid[k]);if(fc&&fc.length){SOLID.push(fc);for(const kk of fc)grid[kk]=2;}/* panels share end cells with their posts: reserve the rest */}};
  const gw=1.6;seg(x0,z0,cx-gw,z0);seg(cx+gw,z0,x1,z0);seg(x0,z1,cx-gw,z1);seg(cx+gw,z1,x1,z1);seg(x0,z0,x0,z1);seg(x1,z0,x1,cz-gw);seg(x1,cz+gw,x1,z1);
  for(const h of PROPS.hoop){curBase=Mx(h.x,h.y,h.z,h.ry);const g=ni(new THREE.CylinderGeometry(.23,.15,.42,10,1,true));const p=g.attributes.position,uv=g.attributes.uv,u=UV.net;const m=curBase.clone().multiply(Mx(0,2.84,1.28,0));
   for(let i=0;i<p.count;i+=3){const P=[0,1,2].map(j=>{_V3.fromBufferAttribute(p,i+j).applyMatrix4(m);return[_V3.x,_V3.y,_V3.z];});const T=[0,1,2].map(j=>[lerp(u[0],u[2],uv.getX(i+j)),lerp(u[1],u[3],uv.getY(i+j))]);
    for(const tri of[[0,1,2],[0,2,1]]){const a0=P[tri[0]],a1=P[tri[1]],a2=P[tri[2]];const ux=a1[0]-a0[0],uy=a1[1]-a0[1],uz=a1[2]-a0[2],vx=a2[0]-a0[0],vy=a2[1]-a0[1],vz=a2[2]-a0[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;
     for(const j of tri){SG.p.push(P[j][0],P[j][1],P[j][2]);SG.n.push(nx/l,ny/l,nz/l);SG.c.push(1,1,1);SG.uv.push(T[j][0],T[j][1]);}}}}}}
tally('court');
{// car park: P sign, pay machine, wheel stops
 const b=blk('parking');if(b){for(const bay of b.bays){const z=bay.ry?b.iz1-.45:b.iz0+.45;place(P_.stop,bay.x,CURB,z,0);}
  {const x=b.x1-.9,z=(b.z0+b.z1)/2-4;const c=cellsCirc(x,z,.1);if(want(c,x,z,0))place(P_.signPole,x,CURB,z,PI/2,{uv:UV.park});}
  {const x=b.ix1-1.2,z=(b.iz0+b.iz1)/2+5;const c=fpRect(x,z,-PI/2,.2,.15);if(want(c,x,z,0))place(P_.paymeter,x,CURB,z,-PI/2);}}}
{// bus stop: sign pole, poster in the shelter, road marking
 const sh=PROPS.shelter[0];if(sh){const x=sh.x-3.2,z=sh.z+.2;const c=cellsCirc(x,z,.1);if(want(c,x,z,0))place(P_.signPole,x,sh.y,z,0,{uv:UV.bus,uvB:UV.times});
  setBase(sh.x-2.31,sh.y,sh.z,-PI/2);sign(0,1.3,0,0,1.0,1.7,UV.poster(0));setBase(sh.x-2.09,sh.y,sh.z,PI/2);sign(0,1.3,0,0,1.0,1.7,UV.poster(2));decal(sh.x,sh.z+2.2,.013,0,4.2,1.05,DUV.bus);}}
tally('parkingBus');
/* ---------- road decals: manholes, drain grates, bike symbols ---------- */
{const nearX=v=>RX.some(X=>Math.abs(v-X)<RHW+3.5),nearZ=v=>RZ.some(Z=>Math.abs(v-Z)<RHW+3.5);
 for(const Z of RZ)for(let x=-40;x<MW+40;x+=17){if(nearX(x))continue;decal(x+(R()-.5)*3,Z+(R()<.5?-1.9:1.9),.011,R()*6,.95,.95,DUV.man);}
 for(const X of RX)for(let z=-40;z<MD+40;z+=17){if(nearZ(z))continue;decal(X+(R()<.5?-1.9:1.9),z+(R()-.5)*3,.011,R()*6,.95,.95,DUV.man);}
 for(const Z of RZ)for(const s of[-1,1])for(let x=6;x<MW-4;x+=11){if(nearX(x))continue;decal(x,Z+s*(RHW-.3),.012,0,.42,.82,DUV.grate);}
 for(const X of RX)for(const s of[-1,1])for(let z=6;z<MD-4;z+=11){if(nearZ(z))continue;decal(X+s*(RHW-.3),z,.012,PI/2,.42,.82,DUV.grate);}
 for(const[x,z,a] of[[20,RZ[0]+2.4,PI/2],[120,RZ[1]-2.4,-PI/2],[RX[0]-2.4,120,PI],[RX[1]+2.4,20,0]])decal(x,z,.012,a,1.1,1.1,DUV.bike);}
tally('decals');
/* ---------- outer city ring: blocks, sidewalks, buildings with lit windows, trees, lamps, parked cars ---------- */
const OX=[[-89,-53.5],[-44.5,-9],[0,35.5],[44.5,95.5],[104.5,140],[149,184.5],[193.5,229]];
// footprints of the existing distant skyline (same random sequence as the base), so nothing overlaps
const SKY=[];{const Rs=mulberry(9);for(let k=0;k<90;k++){const a=k/90*TAU+Rs()*.05,d=175+Rs()*120,cx=MW/2+Math.cos(a)*d,cz=MD/2+Math.sin(a)*d,w=14+Rs()*22,dd=14+Rs()*22;Rs();if(Rs()>=.5)Rs();Rs();SKY.push([cx-w/2-2,cz-dd/2-2,cx+w/2+2,cz+dd/2+2]);}}
const hitSky=(x0,z0,x1,z1)=>SKY.some(s=>x0<s[2]&&x1>s[0]&&z0<s[3]&&z1>s[1]);
const shapes=[];const cellUV=k=>{const cx=k%4,cy=Math.floor(k/4),e=.002;return[cx/4+e,1-(cy+1)/4+e,(cx+1)/4-e,1-cy/4-e];};
const TINT={plaster:['#f6e7cf','#f4d7c1','#e8d6bd','#f3efe4','#dfe7ec','#f2dda4','#e7c9b8','#d9e4d0'],brick:['#ffffff','#f4ece6','#fff4ea'],office:['#ffffff','#eef3f8','#f2f2f2']};
function oBld(x0,z0,x1,z1,fl,style,streetF,far){const h=3.6+(fl-1)*3.2,tint=pick(TINT[style]),shop=8+Math.floor(R()*6);const up=style==='plaster'?[0,1]:style==='brick'?[2,3]:[4,5],gnd=style==='plaster'?6:style==='brick'?7:4;
 const faces=[{a:[x0,z1],d:[1,0],L:x1-x0,n:[0,0,1]},{a:[x1,z0],d:[-1,0],L:x1-x0,n:[0,0,-1]},{a:[x1,z1],d:[0,-1],L:z1-z0,n:[1,0,0]},{a:[x0,z0],d:[0,1],L:z1-z0,n:[-1,0,0]}];
 faces.forEach((f,fi)=>{const st=streetF[fi];const nb=Math.max(1,Math.round(f.L/3)),bw=f.L/nb,door=Math.floor(R()*nb);const colV=[];for(let i=0;i<nb;i++)colV.push(up[R()<.3?1:0]);
  for(let i=0;i<nb;i++){const xa=f.a[0]+f.d[0]*bw*i,za=f.a[1]+f.d[1]*bw*i,xb=xa+f.d[0]*bw,zb=za+f.d[1]*bw;
   for(let q=0;q<fl;q++){const y0=q===0?CURB:3.6+(q-1)*3.2,y1=q===0?3.6:3.6+q*3.2;let k;if(q===0){if(style==='office')k=st?15:4;else if(st)k=i===door&&nb>1?14:shop;else k=i===door?14:gnd;}else k=colV[i];
    quad(FAC,[xa,y0,za],[xb,y0,zb],[xb,y1,zb],[xa,y1,za],f.n,cellUV(k),tint);const hv=R();for(let j=0;j<6;j++)FW.push(hv);}}});
 // roof, parapet, trim (outer kit)
 curBase=new THREE.Matrix4();curIn=false;curK=KO;const tc=style==='brick'?'#d8cfc0':style==='office'?'#9aa4ae':'#efe7d8';
 add('k',U.box,Mx((x0+x1)/2,3.6,(z0+z1)/2,0,x1-x0+.24,.22,z1-z0+.24),tc);add('k',U.box,Mx((x0+x1)/2,h+.05,(z0+z1)/2,0,x1-x0,.1,z1-z0),'#77736c');
 for(const[cx,cz,w,d] of[[(x0+x1)/2,z0+.15,x1-x0+.2,.3],[(x0+x1)/2,z1-.15,x1-x0+.2,.3],[x0+.15,(z0+z1)/2,.3,z1-z0],[x1-.15,(z0+z1)/2,.3,z1-z0]])add('k',U.box,Mx(cx,h+.4,cz,0,w+.16,.8,d+.16),tc);
 if(far)return h;const r=R();const px=lerp(x0+2,x1-2,R()),pz=lerp(z0+2,z1-2,R());if(r<.15)place(P_.tank,px,h+.1,pz,R()*3);else if(r<.45)place(P_.hvacLo,px,h+.1,pz,R()<.5?0:PI/2);if(R()<.15)place(P_.mast,lerp(x0+1.5,x1-1.5,R()),h+.1,lerp(z0+1.5,z1-1.5,R()),0);
 return h;}
const outerCars=[];
for(let j=0;j<7;j++)for(let i=0;i<7;i++){if(i>=2&&i<=4&&j>=2&&j<=4)continue;if(j>=5)continue;/* south of the map is the river (module I) */const ring2=i===0||i===6||j===0||j===6;const[x0,x1]=OX[i],[z0,z1]=OX[j];
 shapes.push(rshape(x0,z0,x1,z1,1.4));const m=3.2,ix0=x0+m,iz0=z0+m,ix1=x1-m,iz1=z1-m;
 if(ring2){// one or two tall blocks, mostly hidden: cheap
  const split=(ix1-ix0)>(iz1-iz0);const parts=R()<.5?[[ix0,iz0,ix1,iz1]]:split?[[ix0,iz0,(ix0+ix1)/2-.1,iz1],[(ix0+ix1)/2+.1,iz0,ix1,iz1]]:[[ix0,iz0,ix1,(iz0+iz1)/2-.1],[ix0,(iz0+iz1)/2+.1,ix1,iz1]];
  for(const[a,c,d,e] of parts){if(hitSky(a,c,d,e))continue;oBld(a,c,d,e,5+Math.floor(R()*6),R()<.6?'office':'brick',[1,1,1,1],true);}continue;}
 // ring 1: perimeter lots only (the middle is hidden)
 const L=[];lots(ix0,iz0,ix1,iz1,R,L,7.5);
 for(const[a,c,d,e] of L){const sf=[Math.abs(e-iz1)<.05,Math.abs(c-iz0)<.05,Math.abs(d-ix1)<.05,Math.abs(a-ix0)<.05];if(!sf.some(v=>v))continue;if(hitSky(a,c,d,e))continue;
  const ofc=R()<.25;oBld(a,c,d,e,ofc?5+Math.floor(R()*5):2+Math.floor(R()*4),ofc?'office':R()<.62?'plaster':'brick',sf);}
 // street trees and lamps along the edges that face a road
 const pts=[];for(let x=x0+4;x<x1-3;x+=12){pts.push([x,z0+.7,0]);pts.push([x,z1-.7,PI]);}for(let z=z0+10;z<z1-6;z+=12){pts.push([x0+.7,z,PI/2]);pts.push([x1-.7,z,-PI/2]);}
 pts.forEach(([x,z,ry],k)=>{if(k%2===0)place((a)=>{a('k',U.c6,B(0,2.4,0,.08,4.8,.08),'#2f3b33');a('k',U.box,B(0,4.75,.4,.06,.06,.8),'#2f3b33');a('k',U.cone4,B(0,4.62,.8,.3,.3,.3,PI/4),'#2f3b33');a('l',U.box,B(0,4.44,.8,.24,.06,.24),'#fff4cf');},x,CURB,z,ry+PI);
  else if(R()<.85)tree(x,z,CURB,.72+R()*.25);});
 // parked cars along the curbs of this block
 const cs=(xa,za,xb,zb,ry)=>{const L=Math.hypot(xb-xa,zb-za);for(let t=5;t<L-5;t+=5.4){if(R()>.4)continue;const x=lerp(xa,xb,t/L),z=lerp(za,zb,t/L);if(x<-40||z<-40||x>MW+40||z>MD+40)continue;outerCars.push([x,z,ry]);}};
 const o=1.15;cs(x0,z0-o,x1,z0-o,0);cs(x0,z1+o,x1,z1+o,PI);cs(x0-o,z0,x0-o,z1,PI/2);cs(x1+o,z0,x1+o,z1,-PI/2);}
tally('outerBlocks');for(const b of blocks){const E2=[];if(b.z0<1)E2.push([b.x0,-1.15,b.x1,-1.15,0]);if(b.z1>MD-1)E2.push([b.x0,MD+1.15,b.x1,MD+1.15,0]);if(b.x0<1)E2.push([-1.15,b.z0,-1.15,b.z1,PI/2]);if(b.x1>MW-1)E2.push([MW+1.15,b.z0,MW+1.15,b.z1,PI/2]);
 for(const[xa,za,xb,zb,ry] of E2){const L=Math.hypot(xb-xa,zb-za);for(let t=4.5;t<L-4;t+=5.4)if(R()<.45)outerCars.push([lerp(xa,xb,t/L),lerp(za,zb,t/L),ry]);}}
for(const[x,z,ry] of outerCars){if(x>-.6&&x<MW+.6&&z>-.6&&z<MD+.6)continue;car(x,0,z,ry+(R()<.5?0:PI),pick(CARP),carType());}
tally('outerCars');
// perimeter road centre dashes
const skipT=(t,L)=>Math.abs(t+4.5)<6.5||Math.abs(t-140-4.5)<6.5||L.some(v=>Math.abs(t-v)<6.5);
for(const v of[-4.5,MW+4.5])for(let t=-58;t<MD+8;t+=4.5){if(skipT(t,RZ))continue;decal(v,t,.011,PI/2,2.2,.16,DUV.dash);}
for(const v of[-4.5,MD+4.5])for(let t=-58;t<MW+60;t+=4.5){if(skipT(t,RX))continue;decal(t,v,.011,0,2.2,.16,DUV.dash);}
/* ---------- commit: solids (moving trash first), flow field, meshes ---------- */
for(const c of SOLID){for(const k of c)if(grid[k]===2)grid[k]=0;solid(c);}// commit in order; trash never moves into a pending footprint
FF.fill(65535);{const q=new Int32Array(GW*GH);let h=0,t=0;for(let r=0;r<GH;r++)for(let c=0;c<GW;c++){const i=r*GW+c;if(grid[i])continue;if(Math.hypot((c+.5)*CS-ST.x,(r+.5)*CS-ST.z)<7.5){FF[i]=0;q[t++]=i;}}
 while(h<t){const i=q[h++],c=i%GW,r=(i/GW)|0,nd=FF[i]+1;if(c>0&&!grid[i-1]&&FF[i-1]>nd){FF[i-1]=nd;q[t++]=i-1;}if(c<GW-1&&!grid[i+1]&&FF[i+1]>nd){FF[i+1]=nd;q[t++]=i+1;}if(r>0&&!grid[i-GW]&&FF[i-GW]>nd){FF[i-GW]=nd;q[t++]=i-GW;}if(r<GH-1&&!grid[i+GW]&&FF[i+GW]>nd){FF[i+GW]=nd;q[t++]=i+GW;}}}
if(blocked(P.x,P.z,.35)){outer:for(let r=.5;r<8;r+=.5)for(let a=0;a<16;a++){const x=P.x+Math.cos(a/16*TAU)*r,z=P.z+Math.sin(a/16*TAU)*r;if(!blocked(x,z,.36)){P.x=x;P.z=z;break outer;}}}
for(const r of robots)if(blocked(r.x,r.z,BOT_R)){r.x=ST.x;r.z=ST.z+9;}
const meshes=[];
function mesh(A,mat,cast,name){if(!A.p.length)return null;const g=toGeo(A);const o=new THREE.Mesh(g,mat);o.castShadow=!!cast;o.receiveShadow=true;o.name='e-'+name;o.matrixAutoUpdate=false;o.updateMatrix();world.add(o);meshes.push(o);return o;}
const KITM=VCM;// the scene's shared vertex-colour material (not modified)
mesh(KIT[0],KITM,true,'kitW');mesh(KIT[1],KITM,true,'kitE');mesh(KS,KITM,false,'kitSmall');mesh(KO,KITM,false,'kitOuter');
mesh(PAINT[0],paintMat,true,'cars');mesh(PAINT[1],paintMat,false,'carsOuter');mesh(GLS,glassMat,false,'glass');
const GLOWM=new THREE.MeshBasicMaterial({vertexColors:true});mesh(GLOW,GLOWM,false,'glow');
mesh(SG,SIGNM,false,'signs');const dm_=mesh(DC,DCM,false,'decals');if(dm_)dm_.renderOrder=1;
// reuse whatever material the city's own facades / sidewalks use right now (so another module's material swap carries over)
const facRef=world.children.find(o=>o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.bWin&&o.castShadow),slabRef=world.children.find(o=>o.isMesh&&Array.isArray(o.material)&&o.material.length===2&&o.geometry.type==='ExtrudeGeometry');
let facM=null;if(FAC.p.length){const g=toGeo(FAC);g.setAttribute('bWin',new THREE.Float32BufferAttribute(FW,1));facM=new THREE.Mesh(g,facRef?facRef.material:facade);facM.castShadow=false;facM.receiveShadow=true;facM.name='e-outerFacades';facM.matrixAutoUpdate=false;world.add(facM);meshes.push(facM);}
{const g0=new THREE.ExtrudeGeometry(shapes,{depth:CURB,bevelEnabled:false,curveSegments:4});g0.rotateX(-PI/2);
 // one shape array gives two groups per shape (= two draw calls each); regroup into just two
 const at=['position','normal','uv'],out={position:[],normal:[],uv:[]},ng=[];
 for(const mi of[0,1]){const st=out.position.length/3;for(const gr of g0.groups){if(gr.materialIndex!==mi)continue;for(const a of at){const A=g0.attributes[a],is=A.itemSize;for(let i=gr.start;i<gr.start+gr.count;i++)for(let k=0;k<is;k++)out[a].push(A.array[i*is+k]);}}ng.push([st,out.position.length/3-st,mi]);}
 const g=new THREE.BufferGeometry();for(const a of at)g.setAttribute(a,new THREE.Float32BufferAttribute(out[a],a==='uv'?2:3));for(const[a,c,mi] of ng)g.addGroup(a,c,mi);g.computeBoundingSphere();g0.dispose();
 const o=new THREE.Mesh(g,slabRef?slabRef.material:[M_PAV,M_CURB]);o.receiveShadow=true;o.name='e-outerWalks';o.matrixAutoUpdate=false;world.add(o);meshes.push(o);}
/* ---------- night: glowing bulbs, signals and lit signs ---------- */
const nightK=()=>{const b=window.__gB;return b&&b.DN?clamp(b.DN.lamp||0,0,1):0;};
let lastN=-1;
HOOK.visuals.push(()=>{const n=nightK();if(Math.abs(n-lastN)<.004)return;lastN=n;GLOWM.color.setScalar(.85+1.9*n);SIGNM.emissiveIntensity=.9*n;});
E.ms=Math.round(performance.now()-E.t0);
/* ---------- debug ---------- */
function reach(gr,cur){// walkable corners from the player start, then every alive item must sit in a free cell within 1.5 m of one
 const fr=(c,r)=>c>=1&&r>=1&&c<GW-1&&r<GH-1&&!gr[r*GW+c];const CW=GW+1,wk=new Uint8Array(CW*(GH+1)),q=new Int32Array(CW*(GH+1));let h=0,t=0;
 const okC=(c,r)=>fr(c-1,r-1)&&fr(c,r-1)&&fr(c-1,r)&&fr(c,r);
 let sc=Math.round(70/CS),sr=Math.round(86/CS);wk[sr*CW+sc]=1;q[t++]=sr*CW+sc;
 while(h<t){const i=q[h++],c=i%CW,r=(i/CW)|0;for(const[dc,dr] of[[1,0],[-1,0],[0,1],[0,-1]]){const cc=c+dc,rr=r+dr;if(cc<1||rr<1||cc>=GW||rr>=GH)continue;const j=rr*CW+cc;if(wk[j]||!okC(cc,rr))continue;wk[j]=1;q[t++]=j;}}
 let notFree=0,far=0,alive=0;const bad=[],badSet=[];
 for(let i=0;i<NS;i++){if(salive[i]!==1)continue;alive++;const x=sx[i]+(cur?sox[i]:0),z=sz[i]+(cur?soz[i]:0);const c=Math.floor(x/CS),r=Math.floor(z/CS);if(gr[r*GW+c]){notFree++;badSet.push(i);if(bad.length<20)bad.push(i);continue;}
  let ok=false;const cc=Math.round(x/CS),rr=Math.round(z/CS);for(let dr=-3;dr<=3&&!ok;dr++)for(let dc=-3;dc<=3;dc++){const a=cc+dc,b2=rr+dr;if(a<0||b2<0||a>GW||b2>GH)continue;if(wk[b2*CW+a]&&dc*dc+dr*dr<=9){ok=true;break;}}
  if(!ok){far++;badSet.push(i);if(bad.length<20)bad.push(i);}}
 return{alive,notFree,unreachable:far,walkCorners:t,bad,badSet};}
window.__gE={E,meshes,pos:i=>[sx[i],sz[i],sox[i],soz[i],salive[i]],get stats(){return E.st;},
 check:()=>{const pre=reach(gridPre,false),now=reach(grid,true);const nb=now.badSet.filter(i=>!pre.badSet.includes(i));pre.badSet=now.badSet=undefined;now.newBad=nb.length;now.newPos=nb.slice(0,40).map(i=>[+(sx[i]+sox[i]).toFixed(2),+(sz[i]+soz[i]).toFixed(2)]);let maxOff=0,offBad=0;for(let i=0;i<NS;i++){const o=Math.hypot(sox[i],soz[i]);if(o>maxOff)maxOff=o;if(o>MAXD+1e-4)offBad++;}
  let ffBad=0;for(let i=0;i<NS;i++){if(salive[i]!==1)continue;const x=sx[i]+sox[i],z=sz[i]+soz[i];const k=Math.floor(z/CS)*GW+Math.floor(x/CS);if(FF[k]===65535&&!grid[k])ffBad++;}
  return{pre,now,maxOff:+maxOff.toFixed(3),offBad,ffUnreached:ffBad};},
 tris:()=>meshes.map(m=>[m.name,(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3]),
 hide:v=>{for(const m of meshes)m.visible=!v;}};
})();

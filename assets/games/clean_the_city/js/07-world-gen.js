/* ===================== world gen ===================== */
const grid=new Uint8Array(GW*GH),surf=new Uint8Array(GW*GH),hgt=new Float32Array(GW*GH);
function paint(x0,z0,x1,z1,fn){const c0=clamp(Math.floor(x0/CS+1e-6),0,GW-1),c1=clamp(Math.ceil(x1/CS-1e-6)-1,0,GW-1),r0=clamp(Math.floor(z0/CS+1e-6),0,GH-1),r1=clamp(Math.ceil(z1/CS-1e-6)-1,0,GH-1);for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)fn(r*GW+c);}
const blockR=(x0,z0,x1,z1)=>paint(x0,z0,x1,z1,i=>grid[i]=1);
const blockC=(cx,cz,r)=>paint(cx-r,cz-r,cx+r,cz+r,i=>{const c=i%GW,rr=(i/GW)|0;if(Math.hypot((c+.5)*CS-cx,(rr+.5)*CS-cz)<=r+.18)grid[i]=1;});
const cellFree=(x,z)=>x>=0&&z>=0&&x<MW&&z<MD&&!grid[Math.floor(z/CS)*GW+Math.floor(x/CS)];
const blocks=[],blds=[];
const PROPS={tree:[],lamp:[],bench:[],bin:[],hydrant:[],car:[],stall:[],planter:[],dumpster:[],bollard:[],cone:[],barrier:[],flowers:[],bush:[],hoop:[],shelter:[]};
const R0=mulberry(2024);
paint(0,0,MW,MD,i=>{surf[i]=SU.road;hgt[i]=0;});
for(let j=0;j<3;j++)for(let i=0;i<3;i++){const b={i,j,x0:BLK[i][0],x1:BLK[i][1],z0:BLK[j][0],z1:BLK[j][1],t:BT[j][i]};blocks.push(b);paint(b.x0,b.z0,b.x1,b.z1,k=>{surf[k]=SU.side;hgt[k]=CURB;});}
function addBld(x0,z0,x1,z1,floors,style,blk,R){const tints={plaster:['#f6e7cf','#f4d7c1','#e8d6bd','#f3efe4','#dfe7ec','#f2dda4','#e7c9b8','#d9e4d0'],brick:['#ffffff','#f4ece6','#fff4ea'],office:['#ffffff','#eef3f8','#f2f2f2']};const b={x0,z0,x1,z1,floors,style,tint:tints[style][Math.floor(R()*tints[style].length)],roof:style==='plaster'&&floors<=4&&R()<.75?'gable':'flat',shop:8+Math.floor(R()*6),blk,h:3.6+(floors-1)*3.2,ex:[R(),R(),R()]};blds.push(b);blockR(x0,z0,x1,z1);return b;}
function lots(x0,z0,x1,z1,R,out,minS){const w=x1-x0,d=z1-z0;if(w>minS*2&&(w>=d||d<minS*2)){const c=x0+w*(.35+R()*.3);lots(x0,z0,c,z1,R,out,minS);lots(c,z0,x1,z1,R,out,minS);}else if(d>minS*2){const c=z0+d*(.35+R()*.3);lots(x0,z0,x1,c,R,out,minS);lots(x0,c,x1,z1,R,out,minS);}else out.push([x0,z0,x1,z1]);}
function streetTrees(b,R,trees){const ins=.7;const pts=[];for(let x=b.x0+4;x<b.x1-3;x+=12){pts.push([x,b.z0+ins,0]);pts.push([x,b.z1-ins,PI]);}for(let z=b.z0+10;z<b.z1-6;z+=12){pts.push([b.x0+ins,z,PI/2]);pts.push([b.x1-ins,z,-PI/2]);}
 pts.forEach(([x,z,ry],k)=>{if(x<1||z<1||x>MW-1||z>MD-1)return;if(k%2===0){PROPS.lamp.push({x,z,ry});blockC(x,z,.2);}else if(trees){PROPS.tree.push({x,z,s:.75+R()*.2,c:R(),y:CURB});blockC(x,z,.25);}else if(R()<.5){PROPS.bin.push({x,z,ry});blockC(x,z,.3);}});}
for(const b of blocks){const R=mulberry(100+b.i*7+b.j*13);const m=b.t==='plaza'||b.t==='market'||b.t==='court'||b.t==='parking'||b.t==='park'?2.4:3.2;const ix0=b.x0+m,iz0=b.z0+m,ix1=b.x1-m,iz1=b.z1-m;b.ix0=ix0;b.iz0=iz0;b.ix1=ix1;b.iz1=iz1;
 if(b.t==='old'||b.t==='old2'||b.t==='shops'||b.t==='office'){const L=[];lots(ix0,iz0,ix1,iz1,R,L,b.t==='office'?9:6.5);for(const[a,c,d,e] of L){const fl=b.t==='office'?4+Math.floor(R()*4):2+Math.floor(R()*3)+(b.t==='shops'?1:0);const st=b.t==='office'?(R()<.7?'office':'brick'):(R()<.68?'plaster':'brick');addBld(a,c,d,e,fl,st,b,R);}streetTrees(b,R,b.t!=='office');}
 else if(b.t==='plaza'){paint(ix0,iz0,ix1,iz1,k=>surf[k]=SU.plaza);blockR(ST.x-6.5,ST.z-4.2,ST.x+6.5,ST.z+4.2);blockR(ST.x-5,ST.z+4.2,ST.x+5,ST.z+6.4);
  for(const[px,pz] of[[ix0+5,iz0+5],[ix1-5,iz0+5],[ix0+5,iz1-5],[ix1-5,iz1-5]]){PROPS.planter.push({x:px,z:pz});blockR(px-1.6,pz-1.6,px+1.6,pz+1.6);PROPS.tree.push({x:px,z:pz,s:1.05,c:R(),y:CURB+.75});}
  for(const[px,pz,ry] of[[ix0+15,iz0+2,PI],[ix1-15,iz0+2,PI],[ix0+15,iz1-2,0],[ix1-15,iz1-2,0],[ix0+2,70,PI/2],[ix1-2,70,-PI/2]]){PROPS.bench.push({x:px,z:pz,ry});blockR(px-1.1,pz-.45,px+1.1,pz+.45);}
  for(let a=0;a<8;a++){const an=a/8*TAU+PI/8;const x=ST.x+Math.cos(an)*13,z=ST.z+Math.sin(an)*13;PROPS.bollard.push({x,z});blockC(x,z,.15);}
  streetTrees(b,R,false);}
 else if(b.t==='market'){paint(ix0,iz0,ix1,iz1,k=>surf[k]=SU.market);const cs=['#d62828','#2a9d8f','#3a6fb0','#e9a32a'];for(let a=0;a<3;a++)for(let c=0;c<4;c++){const x=ix0+7+c*11.5,z=iz0+8+a*14;const ry=a===1?PI:0;PROPS.stall.push({x,z,ry,v:(a+c)%4});blockR(x-1.7,z-1.2,x+1.7,z+1.2);}streetTrees(b,R,false);}
 else if(b.t==='park'){paint(ix0,iz0,ix1,iz1,k=>surf[k]=SU.grass);const cx=(ix0+ix1)/2,cz=(iz0+iz1)/2;paint(ix0,cz-1.3,ix1,cz+1.3,k=>surf[k]=SU.path);paint(cx-1.3,iz0,cx+1.3,iz1,k=>surf[k]=SU.path);paint(cx-5,cz-5,cx+5,cz+5,k=>{const c=k%GW,r=(k/GW)|0;if(Math.hypot((c+.5)*CS-cx,(r+.5)*CS-cz)<5)surf[k]=SU.path;});
  b.fountain={x:cx,z:cz};blockC(cx,cz,2.9);const rr=(a,b)=>a+R()*(b-a);// seeded: the world must be identical on every load, or saved trash no longer matches
  for(let k=0;k<26;k++){const x=rr(ix0+2,ix1-2),z=rr(iz0+2,iz1-2);if(Math.abs(x-cx)<3.5||Math.abs(z-cz)<3.5||Math.hypot(x-cx,z-cz)<7)continue;if(!cellFree(x,z))continue;PROPS.tree.push({x,z,s:.9+R()*.5,c:R(),y:CURB,park:1});blockC(x,z,.3);}
  for(let k=0;k<14;k++){const x=rr(ix0+1.5,ix1-1.5),z=rr(iz0+1.5,iz1-1.5);if(Math.abs(x-cx)<3||Math.abs(z-cz)<3||Math.hypot(x-cx,z-cz)<7)continue;PROPS.bush.push({x,z,s:.7+R()*.6,c:R()});}
  for(let k=0;k<6;k++){const x=rr(ix0+2,ix1-2),z=rr(iz0+2,iz1-2);if(Math.abs(x-cx)<3||Math.abs(z-cz)<3||Math.hypot(x-cx,z-cz)<7)continue;PROPS.flowers.push({x,z,ry:R()*6});blockC(x,z,.7);}
  for(const[x,z,ry] of[[cx+6.5,cz-2.2,PI],[cx-6.5,cz+2.2,0],[cx+2.2,cz+6.5,-PI/2],[cx-2.2,cz-6.5,PI/2]]){PROPS.bench.push({x,z,ry});blockR(x-1.1,z-.5,x+1.1,z+.5);}streetTrees(b,R,false);}
 else if(b.t==='parking'){paint(ix0,iz0,ix1,iz1,k=>surf[k]=SU.parking);b.bays=[];for(const row of[0,1])for(let c=0;c<11;c++){const x=ix0+1.6+c*2.8,z=row?iz1-2.8:iz0+2.8;b.bays.push({x,z,ry:row?PI:0});if(R()<.72){PROPS.car.push({x,z,ry:(row?PI:0)+PI/2,c:R()});blockR(x-1,z-2.1,x+1,z+2.1);}}
  for(const[x,z] of[[ix0+3,(iz0+iz1)/2],[ix0+3,(iz0+iz1)/2+3]]){PROPS.dumpster.push({x,z,ry:PI/2});blockR(x-1,z-1.1,x+1,z+1.1);}streetTrees(b,R,false);}
 else if(b.t==='court'){paint(ix0,iz0,ix1,iz1,k=>surf[k]=SU.court);b.court=1;const cz=(iz0+iz1)/2;for(const[x,ry] of[[ix0+1.6,PI/2],[ix1-1.6,-PI/2]]){PROPS.hoop.push({x,z:cz,ry});blockC(x,cz,.35);}for(let k=0;k<4;k++){PROPS.bench.push({x:ix0+7+k*6,z:iz0+1.2,ry:PI});blockR(ix0+5.9+k*6,iz0+.7,ix0+8.1+k*6,iz0+1.7);}streetTrees(b,R,false);}}
// sidewalk furniture extras: hydrants, bus shelter
PROPS.shelter.push({x:66,z:96.9,ry:PI});blockR(63.6,96.2,68.4,97.6);
for(const[x,z] of[[44.9,52],[95.1,88],[52,95.1],[88,44.9],[35.1,60],[104.9,80]]){PROPS.hydrant.push({x,z});blockC(x,z,.2);}
// barriers at road exits
for(const X of RX){for(const z of[.5,MD-.5]){PROPS.barrier.push({x:X,z,ry:0});for(let k=-1;k<=1;k++)PROPS.cone.push({x:X+k*3.2,z:z<5?2:MD-2});}}
for(const Z of RZ){for(const x of[.5,MW-.5]){PROPS.barrier.push({x,z:Z,ry:PI/2});for(let k=-1;k<=1;k++)PROPS.cone.push({x:x<5?2:MW-2,z:Z+k*3.2});}}
// parked cars along curbs
for(const Z of RZ)for(const side of[-1,1])for(let x=6;x<MW-6;x+=5.2){if(Math.abs(x-RX[0])<9||Math.abs(x-RX[1])<9||R0()>.33)continue;const z=Z+side*(RHW-1.1);PROPS.car.push({x,z,ry:0,c:R0()});blockR(x-2.1,z-.95,x+2.1,z+.95);}
for(const X of RX)for(const side of[-1,1])for(let z=6;z<MD-6;z+=5.2){if(Math.abs(z-RZ[0])<9||Math.abs(z-RZ[1])<9||R0()>.33)continue;const x=X+side*(RHW-1.1);PROPS.car.push({x,z,ry:PI/2,c:R0()});blockR(x-.95,z-2.1,x+.95,z+2.1);}
for(const p of PROPS.cone)blockC(p.x,p.z,.25);for(const p of PROPS.barrier){if(p.ry)blockR(p.x-.4,p.z-3.6,p.x+.4,p.z+3.6);else blockR(p.x-3.6,p.z-.4,p.x+3.6,p.z+.4);}
for(const p of PROPS.hydrant)p.y=CURB;for(const p of PROPS.lamp)p.y=CURB;for(const p of PROPS.bin)p.y=CURB;for(const p of PROPS.bench)p.y=CURB;for(const p of PROPS.bollard)p.y=CURB;for(const p of PROPS.stall)p.y=CURB;for(const p of PROPS.dumpster)p.y=CURB;for(const p of PROPS.flowers)p.y=CURB;for(const p of PROPS.bush)p.y=CURB;for(const p of PROPS.shelter)p.y=CURB;for(const p of PROPS.hoop)p.y=CURB;
for(const c of PROPS.car)c.y=hAtRaw(c.x,c.z);
function hAtRaw(x,z){const c=clamp(Math.floor(x/CS),0,GW-1),r=clamp(Math.floor(z/CS),0,GH-1);return hgt[r*GW+c];}
const hAt=hAtRaw;
// walkable tops of solid props (absolute y) so the player can jump onto them; 0 = not standable
const TOP=new Float32Array(GW*GH);
{const top=(x0,z0,x1,z1,y)=>paint(x0,z0,x1,z1,i=>{if(grid[i]&&y>TOP[i])TOP[i]=y;});
 for(const c of PROPS.car){const b=c.y!==undefined?c.y:hAtRaw(c.x,c.z),lz=Math.abs(Math.sin(c.ry))>.5;
  top(c.x-(lz?.95:2.1),c.z-(lz?2.1:.95),c.x+(lz?.95:2.1),c.z+(lz?2.1:.95),b+.92);// hood and boot
  top(c.x-(lz?.8:1.25),c.z-(lz?1.25:.8),c.x+(lz?.8:1.25),c.z+(lz?1.25:.8),b+1.4);}// roof
 for(const d of PROPS.dumpster)top(d.x-1,d.z-1.1,d.x+1,d.z+1.1,(d.y||0)+1.25);
 for(const p of PROPS.bench)top(p.x-1.1,p.z-.5,p.x+1.1,p.z+.5,(p.y||0)+.48);}
// the market's third stall row falls outside the map (on the perimeter road); it never touched grid or trash, so dropping it is safe
for(let k=PROPS.stall.length-1;k>=0;k--)if(PROPS.stall[k].z>MD-.5)PROPS.stall.splice(k,1);

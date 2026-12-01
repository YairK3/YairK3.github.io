/* ===================== MODULE I: city image ===================== */
/* Module I: makes the city easier to read, using Kevin Lynch's five elements of a city image.
   - Edge: a river along the south side beyond the perimeter road (quay walls, railings, a tree-lined far bank, two bridges).
   - Landmarks: a beacon chimney on the Recycling Center, a clock tower (Old Town), a TV tower (Office Row) and a pink
     spire (Cobble Corner), all standing on existing rooftops.
   - Nodes: the four main crossings get a painted roundel, four lantern posts in their colour, and a name shown on entry.
   - Districts: lamp posts carry banners in their district's colour; the minimap is tinted per district.
   - Path: the Plaza Ring, an orange trail on the sidewalks around Central Plaza linking the four nodes.
   The minimap draws all five in the same colour language (orange paths/nodes, pink landmarks, blue edge).
   Only the lantern posts are solid: they move trash out of their footprint (within MAXD, same ground height) and the flow
   field is rebuilt. Nothing here changes the trash layout, so saves stay valid. No save data. Debug: window.__gI */
(()=>{'use strict';
HOOK.mini=HOOK.mini||[];
const R=mulberry(4711);
const RIV0=MD+9.3,RIV1=MD+72,WY=-1.1;// river banks (z) and water level
const DCOL={old:'#c0392b',shops:'#e67e22',park:'#27ae60',parking:'#7f8c8d',plaza:'#16a085',office:'#2980b9',court:'#8e44ad',market:'#d4a017',old2:'#d6457a'};
const dType=(x,z)=>BT[z<RZ[0]?0:z<RZ[1]?1:2][x<RX[0]?0:x<RX[1]?1:2];
const PYR=ni(new THREE.CylinderGeometry(0,1,1,4,1));PYR.rotateY(PI/4);// square pyramid, unit size
const glowMat=new THREE.MeshBasicMaterial({vertexColors:true});
const parts=[],glow=[];// merged into one lit mesh and one glowing mesh

/* ---------- edge: the river ---------- */
{const bd=world.children.find(o=>o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters&&o.geometry.parameters.width===1400);
 if(bd){bd.visible=false;const x0=MW/2-700,x1=MW/2+700,z0=MD/2-700,z1=MD/2+700;// cut the riverbed out of the backdrop
  for(const[a,b] of[[z0,RIV0],[RIV1,z1]]){const g=new THREE.PlaneGeometry(x1-x0,b-a);g.rotateX(-PI/2);const m=new THREE.Mesh(g,bd.material);m.position.set((x0+x1)/2,bd.position.y,(a+b)/2);m.receiveShadow=bd.receiveShadow;world.add(m);}}
 // the 400 m asphalt layer (uv = world x, -z) gets the same cut, keeping its texture aligned
 const as=world.children.find(o=>o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters&&o.geometry.parameters.width===400&&Math.abs(o.position.y)<.01);
 if(as){as.visible=false;const ox=as.position.x,oz=as.position.z,x0=ox-200,x1=ox+200,z0=oz-200,z1=oz+200;
  for(const[a,b] of[[z0,RIV0],[RIV1,z1]]){if(b<=a)continue;const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute([x0,0,a,x1,0,a,x0,0,b,x1,0,b],3));g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));
   g.setAttribute('uv',new THREE.Float32BufferAttribute([x0,-a,x1,-a,x0,-b,x1,-b],2));g.setIndex([0,2,1,1,2,3]);const m=new THREE.Mesh(g,as.material);m.receiveShadow=as.receiveShadow;m.castShadow=false;world.add(m);}}
 const wc=mk(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let k=0;k<500;k++){const x=R()*w,y=R()*h,r=4+R()*14,v=R()<.5?255:0;for(const[ox,oy] of[[0,0],[w,0],[-w,0],[0,h],[0,-h]]){const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);gr.addColorStop(0,`rgba(${v},${v},${v},.3)`);gr.addColorStop(1,'rgba(128,128,128,0)');g.fillStyle=gr;g.fillRect(x+ox-r,y+oy-r,2*r,2*r);}}});
 const wn=ctex(toNormal(wc,3,256),110,6,false);
 const water=new THREE.Mesh(new THREE.PlaneGeometry(1400,RIV1-RIV0+1),new THREE.MeshStandardMaterial({color:lin('#2d6a86'),roughness:.1,metalness:.15,normalMap:wn}));
 water.material.normalScale.set(.4,.4);water.rotation.x=-PI/2;water.position.set(MW/2,WY,(RIV0+RIV1)/2);water.receiveShadow=true;world.add(water);
 HOOK.visuals.push(dt=>{wn.offset.x+=dt*.004;wn.offset.y+=dt*.011;});
 const STONE='#a39b8b',CAP='#cfc7b6',RAIL='#2f3b33';
 for(const[z,s] of[[RIV0,1],[RIV1,-1]]){parts.push([G.box,Mx(MW/2,(WY-.3)/2,z+s*.25,0,1400,-WY+.3,.5),STONE],[G.box,Mx(MW/2,.04,z+s*.2,0,1400,.12,.75),CAP]);}
 for(let x=-150;x<=290;x+=2.5)parts.push([G.box,Mx(x,.55,RIV0+.12,0,.07,1,.07),RAIL]);
 for(const y of[.62,1.03])parts.push([G.box,Mx(70,y,RIV0+.12,0,440,.05,.05),RAIL]);
 parts.push([G.box,Mx(MW/2,-.01,RIV1+8,0,1400,.1,16),'#5f8f45']);// far bank lawn
 for(let x=-150;x<=290;x+=7){const z=RIV1+4+R()*2,s=.85+R()*.4;parts.push([G.cyl8,Mx(x,1,z,0,.16,2,.16),'#6b4a2f'],[G.cone,Mx(x,3.3*s,z,R()*3,1.5*s,3.4*s,1.5*s),['#3f7a2f','#4a8a36','#2f6b2a'][Math.floor(R()*3)]]);}
 for(const bx of RX){const L=RIV1-RIV0+1.2,zc=(RIV0+RIV1)/2;// bridges carry the two avenues across
  parts.push([G.box,Mx(bx,-.12,zc,0,9,.34,L),'#3b3f45']);
  for(const s of[-1,1]){parts.push([G.box,Mx(bx+s*3.9,.1,zc,0,1.2,.2,L),'#b9b2a5'],[G.box,Mx(bx+s*4.45,.55,zc,0,.25,.9,L),STONE]);
   for(let z=RIV0+4;z<RIV1-2;z+=12){parts.push([G.cyl8,Mx(bx+s*4.45,2.3,z,0,.06,2.6,.06),RAIL]);glow.push([G.sph,Mx(bx+s*4.45,3.7,z,0,.2,.2,.2),'#fff4cf']);}}
  for(const t of[.25,.5,.75])parts.push([G.box,Mx(bx,(WY-.6-.29)/2,lerp(RIV0,RIV1,t),0,6,-WY+.3,1.8),'#8a8274']);}}

/* ---------- landmarks (on existing rooftops: those cells are already solid) ---------- */
const LMK=[];
function pickBld(t,flat){let best=null,bs=-1;for(const b of blds){if(!b.blk||b.blk.t!==t||(flat&&b.roof!=='flat'))continue;const s=(b.x1-b.x0)*(b.z1-b.z0)+b.h*20;if(s>bs){bs=s;best=b;}}return best||(flat?pickBld(t,false):null);}
const roofOf=b=>({x:(b.x0+b.x1)/2,z:(b.z0+b.z1)/2,y:CURB+b.h+(b.roof==='flat'?0:Math.min(b.x1-b.x0,b.z1-b.z0)*.3)});
let tvLight=null;
{// Recycling Center beacon: the goal is visible from everywhere
 const x=ST.x+4.4,z=ST.z-1.5;parts.push([G.cyl,Mx(x,12,z,0,.62,14,.62),'#2fb06c']);for(let y=7;y<19;y+=3)parts.push([G.cyl,Mx(x,y,z,0,.66,.5,.66),'#e9f5ee']);
 parts.push([G.cyl,Mx(x,19.4,z,0,.85,.5,.85),'#1e7a4b']);glow.push([G.cyl,Mx(x,19.9,z,0,.7,.5,.7),'#7dffb2']);LMK.push({n:'Recycling Beacon',x,z});}
{const b=pickBld('old',true);if(b){const{x,z,y}=roofOf(b);// clock tower
 parts.push([G.box,Mx(x,y+6,z,0,3,12,3),'#d8cbb3'],[G.box,Mx(x,y+.4,z,0,3.6,.8,3.6),'#b8a988'],[G.box,Mx(x,y+12.9,z,0,3.5,1.8,3.5),'#c9b99a'],[PYR,Mx(x,y+15.6,z,0,2.7,3.6,2.7),'#4f8f7a']);
 for(const[ox,oz] of[[-1.45,-1.45],[1.45,-1.45],[-1.45,1.45],[1.45,1.45]])parts.push([G.box,Mx(x+ox,y+6,z+oz,0,.3,12,.3),'#c4b393']);
 const ct=ctex(mk(128,128,g=>{g.fillStyle='#fbf6ea';circ(g,64,64,60);g.fill();g.strokeStyle='#2b2d42';g.lineWidth=5;circ(g,64,64,58);g.stroke();g.lineWidth=4;for(let k=0;k<12;k++){const a=k/12*TAU;g.beginPath();g.moveTo(64+Math.cos(a)*44,64+Math.sin(a)*44);g.lineTo(64+Math.cos(a)*52,64+Math.sin(a)*52);g.stroke();}g.lineWidth=6;g.beginPath();g.moveTo(64,64);g.lineTo(64+Math.cos(-2.1)*30,64+Math.sin(-2.1)*30);g.stroke();g.lineWidth=4;g.beginPath();g.moveTo(64,64);g.lineTo(64+Math.cos(-1.05)*42,64+Math.sin(-1.05)*42);g.stroke();}));
 const cm=new THREE.MeshStandardMaterial({map:ct,emissive:lin('#fff3d0'),emissiveMap:ct,emissiveIntensity:.35,transparent:true,alphaTest:.5});
 for(let k=0;k<4;k++){const f=new THREE.Mesh(new THREE.PlaneGeometry(2.3,2.3),cm);const a=k*PI/2;f.position.set(x+Math.sin(a)*1.77,y+12.9,z+Math.cos(a)*1.77);f.rotation.y=a;world.add(f);}
 LMK.push({n:'Old Town Clock',x,z});}}
{const b=pickBld('office',true);if(b){const{x,z,y}=roofOf(b);// TV tower
 parts.push([G.cyl,Mx(x,y+11,z,0,.75,22,.75),'#d9dde2'],[G.cyl,Mx(x,y+22.6,z,0,2.6,1.4,2.6),'#e9eef2'],[G.cyl,Mx(x,y+23.6,z,0,2.75,.6,2.75),'#2b3f55'],[G.cyl,Mx(x,y+24.3,z,0,2.2,.8,2.2),'#e9eef2']);
 for(let k=0;k<4;k++)parts.push([G.cyl8,Mx(x,y+25.5+k*2,z,0,.14,2,.14),k%2?'#ffffff':'#d62828']);
 const lm=new THREE.Mesh(new THREE.SphereGeometry(.3,10,8),new THREE.MeshBasicMaterial({color:lin('#ff3030')}));lm.position.set(x,y+33.7,z);world.add(lm);tvLight=lm;
 LMK.push({n:'TV Tower',x,z});}}
{const b=pickBld('old2',true);if(b){const{x,z,y}=roofOf(b);// pink spire, the landmark colour of the plan
 parts.push([G.box,Mx(x,y+2.2,z,0,4.2,4.4,4.2),'#c94f8a'],[PYR,Mx(x,y+10.4,z,0,2.9,12,2.9),'#7b2d5b']);
 for(const[ox,oz] of[[-2,-2],[2,-2],[-2,2],[2,2]])parts.push([PYR,Mx(x+ox,y+5.6,z+oz,0,.45,2.4,.45),'#7b2d5b']);
 for(let k=0;k<4;k++){const a=k*PI/2;glow.push([G.cyl,Mx(x+Math.sin(a)*2.12,y+2.8,z+Math.cos(a)*2.12,a,.9,.08,.9,PI/2),'#f6c85f']);}
 LMK.push({n:'St. Cobble Spire',x,z});}}

/* ---------- nodes: the four main crossings ---------- */
const NODES=[{x:RX[0],z:RZ[0],n:'Old Town Cross',c:'#e9573f'},{x:RX[1],z:RZ[0],n:'Park Gate',c:'#3bb273'},{x:RX[0],z:RZ[1],n:'Court Cross',c:'#8e5bd0'},{x:RX[1],z:RZ[1],n:'Market Cross',c:'#f0b429'}];
const roundTex=ctex(mk(256,256,g=>{g.clearRect(0,0,256,256);g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=12;circ(g,128,128,116);g.stroke();g.lineWidth=5;circ(g,128,128,92);g.stroke();
 g.fillStyle='rgba(255,255,255,.85)';for(let k=0;k<4;k++){g.save();g.translate(128,128);g.rotate(k*PI/2);g.beginPath();g.moveTo(0,-80);g.lineTo(14,-30);g.lineTo(-14,-30);g.closePath();g.fill();g.restore();}circ(g,128,128,16);g.fill();}),1,1);
const paint=c=>new THREE.MeshStandardMaterial({map:roundTex,color:lin(c),transparent:true,depthWrite:false,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
// painted lines sit just above the ground but below the lowest litter (h+.003), so they never hide trash
const solidCells=[];
for(const nd of NODES){const m=new THREE.Mesh(new THREE.PlaneGeometry(8.4,8.4),paint(nd.c));m.rotation.x=-PI/2;m.position.set(nd.x,hAtRaw(nd.x,nd.z)+.0015,nd.z);m.renderOrder=1;world.add(m);
 const o=RHW+1.15;nd.posts=[];
 for(const[sx_,sz_] of[[-1,-1],[1,-1],[-1,1],[1,1]]){const x=nd.x+sx_*o,z=nd.z+sz_*o;if(!cellFree(x,z))continue;const y=hAtRaw(x,z);
  parts.push([G.cyl8,Mx(x,y+.2,z,0,.16,.4,.16),'#2b2d42'],[G.cyl8,Mx(x,y+2.4,z,0,.06,4.2,.06),'#2b2d42'],[PYR,Mx(x,y+4.85,z,0,.3,.3,.3),'#2b2d42']);
  glow.push([G.box,Mx(x,y+4.5,z,0,.34,.42,.34),nd.c]);nd.posts.push([x,z]);solidCells.push([x,z]);}
 // name plate on the post nearest Central Plaza
 const pp=nd.posts.find(([x,z])=>Math.sign(x-nd.x)===Math.sign(ST.x-nd.x)&&Math.sign(z-nd.z)===Math.sign(ST.z-nd.z))||nd.posts[0];
 if(pp){const tex=ctex(mk(256,64,g=>{g.fillStyle='#2b2d42';g.fillRect(0,0,256,64);g.fillStyle=nd.c;g.fillRect(0,0,12,64);g.fillStyle='#ffffff';g.font="800 28px 'Baloo 2',sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillText(nd.n,134,34);}),1,1);
  const pm=new THREE.MeshStandardMaterial({map:tex,side:THREE.DoubleSide,roughness:.6});const s=new THREE.Mesh(new THREE.PlaneGeometry(1.6,.4),pm);s.position.set(pp[0],hAtRaw(pp[0],pp[1])+2.7,pp[1]);s.rotation.y=Math.atan2(nd.x-pp[0],nd.z-pp[1])+PI/2;world.add(s);}}

/* ---------- districts: coloured banners on lamp posts ---------- */
{const bt=ctex(mk(32,64,g=>{g.fillStyle='#ffffff';g.fillRect(0,0,32,64);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,50,32,4);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(0,6,32,3);g.fillStyle='rgba(0,0,0,.12)';for(let x=2;x<32;x+=6)g.fillRect(x,58,3,6);}),1,1);
 const bg=new THREE.PlaneGeometry(.42,1.05);bg.rotateY(PI/2);
 const L=PROPS.lamp,im=new THREE.InstancedMesh(bg,new THREE.MeshStandardMaterial({map:bt,side:THREE.DoubleSide,roughness:.9}),Math.max(1,L.length));
 const m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(1,1,1),up=new THREE.Vector3(0,1,0),off=new THREE.Vector3();
 L.forEach((l,k)=>{const ry=l.ry+PI;q.setFromAxisAngle(up,ry);off.set(0,2.95,.34).applyQuaternion(q);p.set(l.x+off.x,(l.y||CURB)+off.y,l.z+off.z);m.compose(p,q,s);im.setMatrixAt(k,m);im.setColorAt(k,tmpC2.set(DCOL[dType(l.x,l.z)]||'#ffffff').convertSRGBToLinear());});
 im.count=L.length;im.castShadow=true;im.receiveShadow=true;world.add(im);}

/* ---------- path: the Plaza Ring ---------- */
const RING=(()=>{const b=blocks.find(b=>b.t==='plaza');if(!b)return null;const o=1.4;return{x0:b.x0+o,z0:b.z0+o,x1:b.x1-o,z1:b.z1-o};})();
if(RING){const tt=ctex(mk(16,64,g=>{g.fillStyle='#f39c32';g.fillRect(0,0,16,64);g.fillStyle='#d9771e';g.fillRect(0,0,2,64);g.fillRect(14,0,2,64);g.fillStyle='rgba(255,255,255,.25)';for(let y=0;y<64;y+=16)g.fillRect(2,y,12,2);}),1,1);
 const w=.5,y=CURB+.0015,{x0,z0,x1,z1}=RING;
 for(const[a,b,c,d] of[[x0,z0,x1,z0],[x1,z0,x1,z1],[x1,z1,x0,z1],[x0,z1,x0,z0]]){const L=Math.hypot(c-a,d-b)+w;const t=tt.clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,L/1.6);
  const g=new THREE.PlaneGeometry(w,L);g.rotateX(-PI/2);const mm=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  mm.position.set((a+c)/2,y,(b+d)/2);mm.rotation.y=Math.atan2(c-a,d-b);mm.receiveShadow=true;mm.renderOrder=1;world.add(mm);}}

/* ---------- build the merged meshes ---------- */
{const lit=new THREE.Mesh(mergeGeos(parts),VCM);lit.castShadow=true;lit.receiveShadow=true;lit.name='i-cityImage';world.add(lit);
 const gl=new THREE.Mesh(mergeGeos(glow),glowMat);gl.name='i-glow';world.add(gl);}

/* ---------- solid lantern posts: move trash aside, then block the cells ---------- */
function freeSpot(i,x,z,set){const hc=Math.floor(x/CS),hr=Math.floor(z/CS),h0=hgt[hr*GW+hc];let best=null,bd=1e9;
 for(let dr=-5;dr<=5;dr++)for(let dc=-5;dc<=5;dc++){const c=hc+dc,r=hr+dr;if(c<1||r<1||c>=GW-1||r>=GH-1)continue;const k=r*GW+c;if(grid[k]||set.has(k)||Math.abs(hgt[k]-h0)>.01)continue;
  const tx=(c+.5)*CS+(hash2(i,c,71)-.5)*.26,tz=(r+.5)*CS+(hash2(i,r,72)-.5)*.26;if(Math.hypot(tx-sx[i],tz-sz[i])>MAXD-.06)continue;const d=(tx-x)**2+(tz-z)**2;if(d<bd){bd=d;best=[tx,tz];}}return best;}
let solidN=0;
for(const[x,z] of solidCells){const set=new Set();const r=.16,c0=Math.floor((x-r)/CS),c1=Math.floor((x+r)/CS),r0=Math.floor((z-r)/CS),r1=Math.floor((z+r)/CS);for(let a=r0;a<=r1;a++)for(let b=c0;b<=c1;b++){const k=a*GW+b;if(!grid[k])set.add(k);}
 if(!set.size)continue;const mv=[];let ok=true;
 query(x,z,1,i=>{if(!ok||salive[i]!==1)return;const px=sx[i]+sox[i],pz=sz[i]+soz[i];if(!set.has(Math.floor(pz/CS)*GW+Math.floor(px/CS)))return;const s=freeSpot(i,px,pz,set);if(!s){ok=false;return;}mv.push(i,s[0],s[1]);});
 if(!ok)continue;for(let q=0;q<mv.length;q+=3){const i=mv[q];sox[i]=mv[q+1]-sx[i];soz[i]=mv[q+2]-sz[i];restSlot(i);}for(const k of set)grid[k]=1;solidN++;}
if(solidN){FF.fill(65535);const q=new Int32Array(GW*GH);let h=0,t=0;for(let r=0;r<GH;r++)for(let c=0;c<GW;c++){const i=r*GW+c;if(grid[i])continue;if(Math.hypot((c+.5)*CS-ST.x,(r+.5)*CS-ST.z)<7.5){FF[i]=0;q[t++]=i;}}
 while(h<t){const i=q[h++],c=i%GW,r=(i/GW)|0,nd=FF[i]+1;if(c>0&&!grid[i-1]&&FF[i-1]>nd){FF[i-1]=nd;q[t++]=i-1;}if(c<GW-1&&!grid[i+1]&&FF[i+1]>nd){FF[i+1]=nd;q[t++]=i+1;}if(r>0&&!grid[i-GW]&&FF[i-GW]>nd){FF[i-GW]=nd;q[t++]=i-GW;}if(r<GH-1&&!grid[i+GW]&&FF[i+GW]>nd){FF[i+GW]=nd;q[t++]=i+GW;}}}

/* ---------- per frame: node names, TV light ---------- */
let curNode=-1,nodeT=0;const lastShown=NODES.map(()=>-99);
HOOK.update.push(dt=>{if((nodeT-=dt)>0)return;nodeT=.3;let k=-1;for(let n=0;n<NODES.length;n++)if(Math.hypot(P.x-NODES[n].x,P.z-NODES[n].z)<7){k=n;break;}
 if(k!==curNode){curNode=k;if(k>=0&&time-lastShown[k]>30){lastShown[k]=time;toast('📍 '+NODES[k].n);}}});
HOOK.visuals.push(()=>{if(tvLight)tvLight.visible=(performance.now()%1600)<800;});

/* ---------- minimap: the city image in Lynch's colours ---------- */
HOOK.mini.push(g=>{
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){g.fillStyle=DCOL[BT[j][i]]+'22';g.fillRect(BLK[i][0],BLK[j][0],BLK[i][1]-BLK[i][0],BLK[j][1]-BLK[j][0]);}
 g.fillStyle='#4f9fd0';g.fillRect(-200,RIV0,MW+400,RIV1-RIV0);g.fillStyle='#8a8274';for(const bx of RX)g.fillRect(bx-4.5,RIV0,9,RIV1-RIV0);
 if(RING){g.strokeStyle='#f39c32';g.lineWidth=1.2;g.strokeRect(RING.x0,RING.z0,RING.x1-RING.x0,RING.z1-RING.z0);}
 for(const n of NODES){g.fillStyle='#f39c32';g.strokeStyle='#ffffff';g.lineWidth=.6;circ(g,n.x,n.z,2.4);g.fill();g.stroke();}
 g.fillStyle='#d6457a';g.strokeStyle='#ffffff';for(const l of LMK){g.beginPath();g.moveTo(l.x,l.z-3);g.lineTo(l.x+2.4,l.z);g.lineTo(l.x,l.z+3);g.lineTo(l.x-2.4,l.z);g.closePath();g.fill();g.stroke();}});

window.__gI={NODES,LMK,RING,solidN,RIV0,RIV1};
})();

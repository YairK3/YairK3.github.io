/* ===================== map meshes ===================== */
const world=new THREE.Group();scene.add(world);
function meshOf(g,m,cast){const o=new THREE.Mesh(g,m);o.castShadow=!!cast;o.receiveShadow=true;world.add(o);return o;}
// road base (extended outside the map)
{const g=new THREE.PlaneGeometry(MW+260,MD+260);g.rotateX(-PI/2);const uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)+MW/2,-(p.getZ(i)+MD/2));const o=meshOf(g,M_ASPH,false);o.position.set(MW/2,0,MD/2);}
// blocks: raised sidewalks with curbs
function rshape(x0,z0,x1,z1,r){const s=new THREE.Shape();s.moveTo(x0+r,-z0);s.lineTo(x1-r,-z0);s.quadraticCurveTo(x1,-z0,x1,-z0-r);s.lineTo(x1,-z1+r);s.quadraticCurveTo(x1,-z1,x1-r,-z1);s.lineTo(x0+r,-z1);s.quadraticCurveTo(x0,-z1,x0,-z1+r);s.lineTo(x0,-z0-r);s.quadraticCurveTo(x0,-z0,x0+r,-z0);return s;}
for(const b of blocks){const g=new THREE.ExtrudeGeometry(rshape(b.x0,b.z0,b.x1,b.z1,1.4),{depth:CURB,bevelEnabled:false,curveSegments:5});g.rotateX(-PI/2);meshOf(g,[M_PAV,M_CURB],false);
 const inner={plaza:M_COB,market:M_TILE,park:M_GRASS,parking:M_ASPH};if(inner[b.t]){const sg=new THREE.ShapeGeometry(rshape(b.ix0,b.iz0,b.ix1,b.iz1,.8),4);sg.rotateX(-PI/2);const o=meshOf(sg,inner[b.t],false);o.position.y=CURB+.004;}
 if(b.t==='court'){const g2=new THREE.PlaneGeometry(b.ix1-b.ix0,b.iz1-b.iz0);g2.rotateX(-PI/2);const o=meshOf(g2,M_COURT,false);o.position.set((b.ix0+b.ix1)/2,CURB+.004,(b.iz0+b.iz1)/2);}
 if(b.t==='park'){const cx=(b.ix0+b.ix1)/2,cz=(b.iz0+b.iz1)/2;const pg=[[b.ix0,cz-1.3,b.ix1,cz+1.3],[cx-1.3,b.iz0,cx+1.3,b.iz1]];for(const[a,c,d,e] of pg){const sg=new THREE.ShapeGeometry(rshape(a,c,d,e,.6),2);sg.rotateX(-PI/2);const o=meshOf(sg,M_GRAV,false);o.position.y=CURB+.008;}const cg=new THREE.CircleGeometry(5,40);cg.rotateX(-PI/2);const uv=cg.attributes.uv,p=cg.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i),-p.getZ(i));const o=meshOf(cg,M_GRAV,false);o.position.set(cx,CURB+.009,cz);}
 if(b.t==='parking'){for(const bay of b.bays){const g2=new THREE.PlaneGeometry(.12,5);g2.rotateX(-PI/2);const o=new THREE.Mesh(g2,M_BAY);o.position.set(bay.x-1.4,CURB+.012,bay.z);o.receiveShadow=true;world.add(o);}}}
// road markings
{const dashG=[];for(const Z of RZ){for(const[a,c] of[[0,RX[0]-RHW-3],[RX[0]+RHW+3,RX[1]-RHW-3],[RX[1]+RHW+3,MW+60]]){const len=c-a;if(len<=0)continue;const g=new THREE.PlaneGeometry(len,.16);g.rotateX(-PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*len/4,uv.getY(i));const o=new THREE.Mesh(g,M_DASH);o.position.set(a+len/2,.01,Z);o.receiveShadow=true;world.add(o);}}
 for(const X of RX){for(const[a,c] of[[-60,RZ[0]-RHW-3],[RZ[0]+RHW+3,RZ[1]-RHW-3],[RZ[1]+RHW+3,MD+60]]){const len=c-a;if(len<=0)continue;const g=new THREE.PlaneGeometry(.16,len);g.rotateX(-PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),uv.getY(i)*len/4);const o=new THREE.Mesh(g,M_DASH.clone());o.material.map=M_DASH.map.clone();o.material.map.rotation=PI/2;o.material.map.needsUpdate=true;o.position.set(X,.01,a+len/2);o.receiveShadow=true;world.add(o);}}
 for(const X of RX)for(const Z of RZ){for(const[dx,dz,rot] of[[-RHW-1.3,0,0],[RHW+1.3,0,0],[0,-RHW-1.3,1],[0,RHW+1.3,1]]){const g=new THREE.PlaneGeometry(rot?8.4:2.2,rot?2.2:8.4);g.rotateX(-PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,rot?uv.getX(i)*4.2:uv.getY(i)*4.2,rot?uv.getY(i):uv.getX(i));const o=new THREE.Mesh(g,M_ZEBRA);o.position.set(X+dx,.012,Z+dz);o.receiveShadow=true;world.add(o);}}}
// buildings
{const FA={p:[],n:[],c:[],uv:[]},PA={p:[],n:[],c:[]},RA={p:[],n:[],c:[],uv:[]},AW={p:[],n:[],c:[],uv:[]};
 const cellUV=(k)=>{const cx=k%4,cy=Math.floor(k/4),e=.002;return[cx/4+e,1-(cy+1)/4+e,(cx+1)/4-e,1-cy/4-e];};
 for(const b of blds){const R=mulberry(Math.floor(b.x0*131+b.z0*17));const faces=[
   {a:[b.x0,b.z1],d:[1,0],L:b.x1-b.x0,n:[0,0,1],street:Math.abs(b.z1-b.blk.iz1)<.05},
   {a:[b.x1,b.z0],d:[-1,0],L:b.x1-b.x0,n:[0,0,-1],street:Math.abs(b.z0-b.blk.iz0)<.05},
   {a:[b.x1,b.z1],d:[0,-1],L:b.z1-b.z0,n:[1,0,0],street:Math.abs(b.x1-b.blk.ix1)<.05},
   {a:[b.x0,b.z0],d:[0,1],L:b.z1-b.z0,n:[-1,0,0],street:Math.abs(b.x0-b.blk.ix0)<.05}];
  const up=b.style==='plaster'?[0,1]:b.style==='brick'?[2,3]:[4,5],gnd=b.style==='plaster'?6:b.style==='brick'?7:4;
  for(const f of faces){const nb=Math.max(1,Math.round(f.L/3)),bw=f.L/nb;const doorBay=Math.floor(R()*nb);const colV=[];for(let i=0;i<nb;i++)colV.push(up[R()<.3?1:0]);
   for(let i=0;i<nb;i++){const xa=f.a[0]+f.d[0]*bw*i,za=f.a[1]+f.d[1]*bw*i,xb=xa+f.d[0]*bw,zb=za+f.d[1]*bw;
    for(let fl=0;fl<b.floors;fl++){const y0=fl===0?CURB:3.6+(fl-1)*3.2,y1=fl===0?3.6:3.6+fl*3.2;let k;if(fl===0){if(b.style==='office')k=f.street?15:4;else if(f.street)k=i===doorBay&&nb>1?14:b.shop;else k=i===doorBay?14:gnd;}else k=colV[i];
     quad(FA,[xa,y0,za],[xb,y0,zb],[xb,y1,zb],[xa,y1,za],f.n,cellUV(k),b.tint);
     if(fl===0&&f.street&&b.style!=='office'&&k>=8&&k<=13&&R()<.85){const o=1.25,ox=f.n[0]*o,oz=f.n[2]*o,ya=3.35,yb=2.75,v=(b.shop%4);const vr=[0,1-(v+1)/4,1,1-v/4];quadN(AW,[xa,ya,za],[xb,ya,zb],[xb+ox,yb,zb+oz],[xa+ox,yb,za+oz],'#ffffff',[0,vr[1],bw/1.2,vr[3]]);quadN(AW,[xa+ox,yb,za+oz],[xb+ox,yb,zb+oz],[xb+ox,yb-.35,zb+oz],[xa+ox,yb-.35,za+oz],'#ffffff',[0,vr[1],bw/1.2,vr[1]+.05]);}}}}
  // trim & roof
  const h=b.h,tc=shadeHex(b.style==='brick'?'#d8cfc0':b.style==='office'?'#9aa4ae':'#efe7d8',0);
  addGeo(PA,G.box,Mx((b.x0+b.x1)/2,3.6,(b.z0+b.z1)/2,0,b.x1-b.x0+.24,.22,b.z1-b.z0+.24),tc);
  if(b.roof==='gable'){const ov=.35,x0=b.x0-ov,x1=b.x1+ov,z0=b.z0-ov,z1=b.z1+ov,rh=Math.min(3.4,Math.min(b.x1-b.x0,b.z1-b.z0)*.42);const along=(b.x1-b.x0)>=(b.z1-b.z0);
   addGeo(PA,G.box,Mx((b.x0+b.x1)/2,h+.12,(b.z0+b.z1)/2,0,b.x1-b.x0+.3,.25,b.z1-b.z0+.3),tc);
   if(along){const zm=(b.z0+b.z1)/2,sl=Math.hypot(rh,zm-z0);quadN(RA,[x1,h+.2,z0],[x0,h+.2,z0],[x0,h+.2+rh,zm],[x1,h+.2+rh,zm],'#ffffff',[0,0,(x1-x0),sl]);quadN(RA,[x0,h+.2,z1],[x1,h+.2,z1],[x1,h+.2+rh,zm],[x0,h+.2+rh,zm],'#ffffff',[0,0,(x1-x0),sl]);
    quadN(PA,[b.x0,h+.2,b.z1],[b.x0,h+.2,b.z0],[b.x0,h+.2+rh*.98,zm],[b.x0,h+.2+rh*.98,zm],b.tint);quadN(PA,[b.x1,h+.2,b.z0],[b.x1,h+.2,b.z1],[b.x1,h+.2+rh*.98,zm],[b.x1,h+.2+rh*.98,zm],b.tint);}
   else{const xm=(b.x0+b.x1)/2,sl=Math.hypot(rh,xm-x0);quadN(RA,[x0,h+.2,z0],[x0,h+.2,z1],[xm,h+.2+rh,z1],[xm,h+.2+rh,z0],'#ffffff',[0,0,(z1-z0),sl]);quadN(RA,[x1,h+.2,z1],[x1,h+.2,z0],[xm,h+.2+rh,z0],[xm,h+.2+rh,z1],'#ffffff',[0,0,(z1-z0),sl]);
    quadN(PA,[b.x0,h+.2,b.z0],[b.x1,h+.2,b.z0],[xm,h+.2+rh*.98,b.z0],[xm,h+.2+rh*.98,b.z0],b.tint);quadN(PA,[b.x1,h+.2,b.z1],[b.x0,h+.2,b.z1],[xm,h+.2+rh*.98,b.z1],[xm,h+.2+rh*.98,b.z1],b.tint);}
   const cx=lerp(b.x0+1,b.x1-1,b.ex[0]),cz=lerp(b.z0+1,b.z1-1,b.ex[1]);addGeo(PA,G.box,Mx(cx,h+rh*.7+.6,cz,0,.7,1.6,.7),'#8a6a58');}
  else{addGeo(PA,G.box,Mx((b.x0+b.x1)/2,h+.05,(b.z0+b.z1)/2,0,b.x1-b.x0,.1,b.z1-b.z0),'#77736c');const pt=.3,ph=.8;for(const[cx,cz,w,d] of[[(b.x0+b.x1)/2,b.z0+pt/2,b.x1-b.x0+.2,pt],[(b.x0+b.x1)/2,b.z1-pt/2,b.x1-b.x0+.2,pt],[b.x0+pt/2,(b.z0+b.z1)/2,pt,b.z1-b.z0],[b.x1-pt/2,(b.z0+b.z1)/2,pt,b.z1-b.z0]])addGeo(PA,G.box,Mx(cx,h+ph/2,cz,0,w+.16,ph,d+.16),tc);
   addGeo(PA,G.box,Mx(lerp(b.x0+2,b.x1-2,b.ex[0]),h+.6,lerp(b.z0+2,b.z1-2,b.ex[1]),0,1.6,1.1,1.2),'#c9ced6');if(b.floors>3){addGeo(PA,G.cyl,Mx(lerp(b.x0+2,b.x1-2,b.ex[2]),h+1.6,lerp(b.z0+2,b.z1-2,1-b.ex[1]),0,1,1.8,1),'#9c7a5a');addGeo(PA,G.cone,Mx(lerp(b.x0+2,b.x1-2,b.ex[2]),h+2.8,lerp(b.z0+2,b.z1-2,1-b.ex[1]),0,1.05,.6,1.05),'#7d5f45');}}}
 const AWM=new THREE.MeshStandardMaterial({map:ctex(awnT),roughness:.85,side:THREE.DoubleSide});
 meshOf(toGeo(FA),facade,true);meshOf(toGeo(PA),VCM,true);const rm=new THREE.MeshStandardMaterial({map:M_ROOF.map,normalMap:M_ROOF.normalMap,roughness:.75,vertexColors:true});rm.map.repeat.set(1/2.4,1/2.4);meshOf(toGeo(RA),rm,true);meshOf(toGeo(AW),AWM,true);}
// distant skyline
{const A={p:[],n:[],c:[],uv:[]};const R=mulberry(9);const cellUV=(k)=>{const cx=k%4,cy=Math.floor(k/4),e=.002;return[cx/4+e,1-(cy+1)/4+e,(cx+1)/4-e,1-cy/4-e];};
 for(let k=0;k<90;k++){const a=k/90*TAU+R()*.05,d=175+R()*120,cx=MW/2+Math.cos(a)*d,cz=MD/2+Math.sin(a)*d,w=14+R()*22,dd=14+R()*22,h=12+R()*50;const x0=cx-w/2,x1=cx+w/2,z0=cz-dd/2,z1=cz+dd/2;const st=R()<.5?[4,5]:R()<.5?[0,1]:[2,3];const tint=['#ffffff','#f1e6d6','#e2ecf4','#f6dcc8'][Math.floor(R()*4)];
  if(z1>MD+7&&z0<MD+76)continue;// leave the river (module I) clear; skipped after all random draws so the sequence is unchanged
  for(const f of[{a:[x0,z1],d:[1,0],L:w,n:[0,0,1]},{a:[x1,z0],d:[-1,0],L:w,n:[0,0,-1]},{a:[x1,z1],d:[0,-1],L:dd,n:[1,0,0]},{a:[x0,z0],d:[0,1],L:dd,n:[-1,0,0]}]){const nb=Math.max(1,Math.round(f.L/3)),bw=f.L/nb,nf=Math.max(1,Math.round(h/3.2));for(let i=0;i<nb;i++){const xa=f.a[0]+f.d[0]*bw*i,za=f.a[1]+f.d[1]*bw*i,xb=xa+f.d[0]*bw,zb=za+f.d[1]*bw;for(let fl=0;fl<nf;fl++)quad(A,[xa,fl*3.2,za],[xb,fl*3.2,zb],[xb,(fl+1)*3.2,zb],[xa,(fl+1)*3.2,za],f.n,cellUV(st[(i+fl)%2]),tint);}}
  quad(A,[x0,nfH(h),z1],[x1,nfH(h),z1],[x1,nfH(h),z0],[x0,nfH(h),z0],[0,1,0],cellUV(7),'#777777');}
 function nfH(h){return Math.max(1,Math.round(h/3.2))*3.2;}
 const o=new THREE.Mesh(toGeo(A),facade);o.receiveShadow=false;world.add(o);
 const gg=new THREE.PlaneGeometry(1400,1400);gg.rotateX(-PI/2);const g2=new THREE.Mesh(gg,new THREE.MeshStandardMaterial({color:lin('#6f7b62'),roughness:1}));g2.position.set(MW/2,-.25,MD/2);/* backdrop sits well below the streets so it never z-fights through them from high up */world.add(g2);}

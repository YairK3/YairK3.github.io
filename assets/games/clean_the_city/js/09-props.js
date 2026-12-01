/* ===================== props ===================== */
function inst(geo,list,fn,cast,mat){if(!list.length)return null;const hasC=!!fn(list[0],0)[1];const im=new THREE.InstancedMesh(geo,mat||(hasC?VCIC:VCI0),list.length);list.forEach((it,k)=>{const r=fn(it,k);im.setMatrixAt(k,r[0]);if(r[1])im.setColorAt(k,tmpC2.set(r[1]).convertSRGBToLinear());});im.castShadow=!!cast;im.receiveShadow=true;im.frustumCulled=false;world.add(im);return im;}
function blobCanopy(seed){const R=mulberry(seed);const parts=[];for(let k=0;k<6;k++){const a=R()*TAU,r=k?.6+R()*.5:0,s=k?.9+R()*.4:1.35;parts.push([a,r,s,k?2.4+R()*1.1:3]);}const A={p:[],n:[],c:[]};for(const[a,r,s,y] of parts){const g=new THREE.IcosahedronGeometry(1,1);const p=g.attributes.position;for(let i=0;i<p.count;i++){_v.fromBufferAttribute(p,i);const n=1+(hash2(Math.round(_v.x*50),Math.round(_v.y*50),Math.round(_v.z*50)+seed)-.5)*.32;p.setXYZ(i,_v.x*n,_v.y*n,_v.z*n);}g.computeVertexNormals();const v=.85+R()*.3;addGeo(A,g,Mx(Math.cos(a)*r,y,Math.sin(a)*r,0,s*1.25,s,s*1.25),'#'+[Math.round(220*v),Math.round(235*v),Math.round(210*v)].map(q=>clamp(q,0,255).toString(16).padStart(2,'0')).join(''));}return toGeo(A);}
const PG={
 trunk:mergeGeos([[G.cyl8,Mx(0,1.1,0,0,.16,2.2,.16),'#6b4a32'],[G.cyl8,Mx(.25,2.3,0,0,.07,1,.07,0,-.6),'#6b4a32']]),
 canopy:blobCanopy(5),
 lamp:mergeGeos([[G.cyl8,Mx(0,.25,0,0,.16,.5,.16),'#2f3b33'],[G.cyl8,Mx(0,2.4,0,0,.07,4.8,.07),'#2f3b33'],[G.cyl8,Mx(0,4.75,.35,0,.04,.8,.04,PI/2),'#2f3b33'],[G.cone,Mx(0,4.62,.8,0,.28,.32,.28),'#2f3b33'],[G.sph,Mx(0,4.42,.8,0,.17,.12,.17),'#fff4cf']]),
 bench:mergeGeos([[G.box,Mx(0,.46,0,0,1.9,.06,.5),'#a0703f'],[G.box,Mx(0,.46,.12,0,1.9,.06,.12),'#8e6236'],[G.box,Mx(0,.82,-.24,0,1.9,.4,.06),'#a0703f'],[G.box,Mx(-.82,.24,0,0,.08,.48,.5),'#2b2d30'],[G.box,Mx(.82,.24,0,0,.08,.48,.5),'#2b2d30'],[G.box,Mx(-.82,.62,-.22,0,.08,.4,.06),'#2b2d30'],[G.box,Mx(.82,.62,-.22,0,.08,.4,.06),'#2b2d30']]),
 bin:mergeGeos([[G.cyl,Mx(0,.45,0,0,.28,.9,.28),'#2f5d47'],[G.cyl,Mx(0,.93,0,0,.31,.06,.31),'#23493a'],[G.cyl,Mx(0,.85,0,0,.285,.02,.285),'#1a1a1a']]),
 hydrant:mergeGeos([[G.cyl,Mx(0,.3,0,0,.12,.6,.12),'#d62828'],[G.sph,Mx(0,.62,0,0,.13,.1,.13),'#d62828'],[G.cyl8,Mx(0,.4,0,0,.06,.1,.22,PI/2),'#b51f1f']]),
 bollard:mergeGeos([[G.cyl,Mx(0,.45,0,0,.1,.9,.1),'#3a3d40'],[G.sph,Mx(0,.9,0,0,.1,.06,.1),'#3a3d40'],[G.cyl,Mx(0,.75,0,0,.105,.06,.105),'#e9c46a']]),
 planter:mergeGeos([[G.box,Mx(0,.4,0,0,3,.8,3),'#b3a690'],[G.box,Mx(0,.82,0,0,2.6,.06,2.6),'#5a4030'],[G.box,Mx(0,.84,0,0,3.1,.06,3.1),'#c9bda6']]),
 car:mergeGeos([[G.box,Mx(0,.55,0,0,4.1,.7,1.8),'#ffffff'],[G.box,Mx(-.2,1.12,0,0,2.2,.56,1.6),'#ffffff'],[G.box,Mx(2.06,.6,.6,0,.04,.16,.3),'#fff7d0'],[G.box,Mx(2.06,.6,-.6,0,.04,.16,.3),'#fff7d0'],[G.box,Mx(-2.06,.62,.6,0,.04,.14,.32),'#e03030'],[G.box,Mx(-2.06,.62,-.6,0,.04,.14,.32),'#e03030'],[G.box,Mx(0,.27,0,0,4.12,.14,1.82),'#262626'],...[[1.35,.86],[1.35,-.86],[-1.3,.86],[-1.3,-.86]].map(([x,z])=>[G.cyl,Mx(x,.34,z,0,.34,.24,.34,PI/2),'#1d1d1d']),...[[1.35,.99],[1.35,-.99],[-1.3,.99],[-1.3,-.99]].map(([x,z])=>[G.cyl8,Mx(x,.34,z,0,.2,.02,.2,PI/2),'#c0c4c8'])]),
 carGlass:mergeGeos([[G.box,Mx(-.2,1.13,0,0,2.24,.42,1.64),'#ffffff']]),
 dumpster:mergeGeos([[G.box,Mx(0,.65,0,0,1.9,1.1,1.3),'#2d6a4f'],[G.box,Mx(0,1.24,-.05,0,1.95,.08,1.4,-.1),'#1b4332'],...[[-.8,.55],[.8,.55],[-.8,-.55],[.8,-.55]].map(([x,z])=>[G.cyl8,Mx(x,.08,z,0,.08,.16,.08),'#222'])]),
 cone:mergeGeos([[G.box,Mx(0,.02,0,0,.42,.04,.42),'#e85d04'],[G.cone,Mx(0,.37,0,0,.17,.68,.17),'#ff7b00'],[G.cyl,Mx(0,.42,0,0,.118,.1,.118),'#ffffff']]),
 barrier:mergeGeos([[G.box,Mx(0,.75,0,0,7,.32,.08),'#ffffff'],...[-3,-1.8,-.6,.6,1.8,3].map(x=>[G.box,Mx(x,.75,.01,0,.6,.33,.085),'#d62828']),[G.box,Mx(-3.2,.45,0,0,.1,.9,.6),'#e9c46a'],[G.box,Mx(3.2,.45,0,0,.1,.9,.6),'#e9c46a']]),
 flowers:mergeGeos([[G.cyl,Mx(0,.22,0,0,.75,.44,.75),'#8d6e57'],[G.ico,Mx(0,.5,0,0,.65,.3,.65),'#3f7f34'],...[0,1,2,3,4,5,6,7,8,9,10].map(k=>{const a=k*2.4,r=.18+k*.045;return[G.sph,Mx(Math.cos(a)*r,.72,Math.sin(a)*r,0,.1),['#ff006e','#ffbe0b','#fb5607','#ffffff','#8338ec','#ff8fab'][k%6]];})]),
 bush:blobCanopy(11),
 hoop:mergeGeos([[G.cyl8,Mx(0,1.7,0,0,.08,3.4,.08),'#3a3d40'],[G.box,Mx(0,3.3,.5,0,.06,.06,1),'#3a3d40'],[G.box,Mx(0,3.4,1,0,1.8,1.05,.06),'#f4f4f4'],[G.box,Mx(0,3.3,1.03,0,.6,.45,.02),'#d62828'],[G.tor,Mx(0,3.05,1.28,0,.23,.23,.23,PI/2),'#ff7b00']]),
 shelter:mergeGeos([[G.box,Mx(0,2.5,0,0,4.6,.08,1.6),'#3a3d40'],[G.box,Mx(-2.25,1.25,-.7,0,.08,2.5,.08),'#3a3d40'],[G.box,Mx(2.25,1.25,-.7,0,.08,2.5,.08),'#3a3d40'],[G.box,Mx(-2.25,1.25,.7,0,.08,2.5,.08),'#3a3d40'],[G.box,Mx(2.25,1.25,.7,0,.08,2.5,.08),'#3a3d40'],[G.box,Mx(0,.5,-.5,0,3.6,.06,.4),'#a0703f'],[G.box,Mx(2.2,1.35,0,0,.06,1.8,1.2),'#4ea8de']]),
 stall:(c)=>mergeGeos([[G.box,Mx(0,.85,0,0,3,.08,1.6),'#a0703f'],[G.box,Mx(0,.45,.75,0,3,.8,.06),'#8a5c32'],...[[-1.45,-.75],[1.45,-.75],[-1.45,.75],[1.45,.75]].map(([x,z])=>[G.cyl8,Mx(x,1.15,z,0,.05,2.3,.05),'#5c4630']),...[0,1,2,3,4,5,6,7].map(k=>[G.box,Mx(-1.5+.1875+k*.375,2.3,0,0,.375,.05,2.1,.18),k%2?'#f8f4ec':c]),...[0,1,2,3,4,5].map(k=>[G.box,Mx(-1.1+k*.44,1.0,0,0,.4,.2,.5),'#c89c68']),...Array.from({length:18},(_,k)=>[G.sph,Mx(-1.2+(k%6)*.44+rnd(-.06,.06),1.16,-.12+Math.floor(k/6)*.14,0,.075),['#e63946','#ffbe0b','#57cc99','#ff7b00','#9d4edd','#f4a261'][(k+Math.floor(k/6))%6]])])};
// park trees stand taller (longer trunk, canopy 1 m higher) so the camera walks under the leaves, not through them
inst(PG.trunk,PROPS.tree,t=>[Mx(t.x,t.y||0,t.z,t.c*6,t.s,t.park?t.s+1/2.2:t.s,t.s)],true,VCI0);
inst(PG.canopy,PROPS.tree,t=>[Mx(t.x,(t.y||0)+(t.park?1:0),t.z,t.c*6,t.s),['#4f8f3a','#5e9e44','#447f31','#6aab4c','#58923f'][Math.floor(t.c*5)]],true);
inst(PG.bush,PROPS.bush,t=>[Mx(t.x,(t.y||0)-1.6*t.s,t.z,t.c*6,t.s*.55),['#4a8a36','#5a9a40','#3f7a2f'][Math.floor(t.c*3)]],true);
inst(PG.lamp,PROPS.lamp,l=>[Mx(l.x,l.y,l.z,l.ry+PI)],true,VCI0);
inst(PG.bench,PROPS.bench,b=>[Mx(b.x,b.y,b.z,b.ry)],true,VCI0);
inst(PG.bin,PROPS.bin,b=>[Mx(b.x,b.y,b.z,0)],true,VCI0);
inst(PG.hydrant,PROPS.hydrant,b=>[Mx(b.x,b.y,b.z,0)],true,VCI0);
inst(PG.bollard,PROPS.bollard,b=>[Mx(b.x,b.y,b.z,0)],true,VCI0);
inst(PG.planter,PROPS.planter,b=>[Mx(b.x,CURB,b.z,0)],true,VCI0);
const CARC=['#c0392b','#f1faee','#1d3557','#457b9d','#e9a32a','#2a9d8f','#8d99ae','#ff7b00','#6a4c93','#2b2d42','#e5e5e5'];
const carMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.35,envMapIntensity:1.2});
inst(PG.car,PROPS.car,c=>[Mx(c.x,c.y,c.z,c.ry),CARC[Math.floor(c.c*CARC.length)]],true,carMat);
inst(PG.carGlass,PROPS.car,c=>[Mx(c.x,c.y,c.z,c.ry)],false,new THREE.MeshStandardMaterial({color:lin('#1d2a38'),roughness:.05,metalness:.5,envMapIntensity:1.5}));
inst(PG.dumpster,PROPS.dumpster,b=>[Mx(b.x,b.y,b.z,b.ry)],true,VCI0);
inst(PG.cone,PROPS.cone,b=>[Mx(b.x,0,b.z,R0()*6)],true,VCI0);
inst(PG.barrier,PROPS.barrier,b=>[Mx(b.x,0,b.z,b.ry)],true,VCI0);
inst(PG.flowers,PROPS.flowers,b=>[Mx(b.x,b.y,b.z,b.ry)],true,VCI0);
inst(PG.hoop,PROPS.hoop,b=>[Mx(b.x,b.y,b.z,b.ry)],true,VCI0);
inst(PG.shelter,PROPS.shelter,b=>[Mx(b.x,b.y,b.z,b.ry)],true,VCI0);
['#d62828','#2a9d8f','#3a6fb0','#e9a32a'].forEach((c,v)=>{const L=PROPS.stall.filter(s=>s.v===v);inst(PG.stall(c),L,s=>[Mx(s.x,s.y,s.z,s.ry)],true,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}));});
// fountain
const fountainB=blocks.find(b=>b.fountain);let fountainSpray=null;
if(fountainB){const f=fountainB.fountain;const A={p:[],n:[],c:[]};addGeo(A,ni(new THREE.CylinderGeometry(2.9,3.0,.7,40,1,true)),Mx(f.x,CURB+.35,f.z,0),'#bdb5a6');addGeo(A,ni(new THREE.CylinderGeometry(3.25,3.25,.12,40)),Mx(f.x,CURB+.72,f.z,0),'#cfc7b8');addGeo(A,G.cyl,Mx(f.x,CURB+1.2,f.z,0,.35,2,.35),'#bdb5a6');addGeo(A,ni(new THREE.CylinderGeometry(1.2,.4,.4,28)),Mx(f.x,CURB+2.3,f.z,0),'#cfc7b8');meshOf(toGeo(A),VCM,true);
 const wg=new THREE.CircleGeometry(2.85,40);wg.rotateX(-PI/2);const w=meshOf(wg,M_WATER,false);w.position.set(f.x,CURB+.55,f.z);fountainSpray=f;}

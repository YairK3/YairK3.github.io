/* ===================== geometry helpers ===================== */
const dm=new THREE.Object3D();dm.rotation.order='YXZ';
function Mx(x,y,z,ry,sx,sy,sz,rx,rz){dm.position.set(x,y,z);dm.rotation.set(rx||0,ry||0,rz||0);const s=sx===undefined?1:sx;dm.scale.set(s,sy===undefined?s:sy,sz===undefined?s:sz);dm.updateMatrix();return dm.matrix.clone();}
const ni=g=>g.index?g.toNonIndexed():g;
const G={box:ni(new THREE.BoxGeometry(1,1,1)),cyl:ni(new THREE.CylinderGeometry(1,1,1,16)),cyl8:ni(new THREE.CylinderGeometry(1,1,1,8)),cone:ni(new THREE.ConeGeometry(1,1,12)),sph:ni(new THREE.SphereGeometry(1,14,10)),ico:ni(new THREE.IcosahedronGeometry(1,2)),tor:ni(new THREE.TorusGeometry(1,.12,8,24))};
const _v=new THREE.Vector3(),_n3=new THREE.Matrix3();
function addGeo(A,geo,m,col){const p=geo.attributes.position,n=geo.attributes.normal;_n3.getNormalMatrix(m);tmpC.set(col).convertSRGBToLinear();for(let i=0;i<p.count;i++){_v.fromBufferAttribute(p,i).applyMatrix4(m);A.p.push(_v.x,_v.y,_v.z);_v.fromBufferAttribute(n,i).applyMatrix3(_n3).normalize();A.n.push(_v.x,_v.y,_v.z);A.c.push(tmpC.r,tmpC.g,tmpC.b);if(A.uv)A.uv.push(.995,.995);}}
function toGeo(A){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(A.c,3));if(A.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(A.uv,2));g.computeBoundingSphere();return g;}
function mergeGeos(parts){const A={p:[],n:[],c:[]};for(const[g,m,c] of parts)addGeo(A,g,m,c);return toGeo(A);}
function quad(A,a,b,c,d,n,uv,col){tmpC.set(col).convertSRGBToLinear();const P=[a,b,c,a,c,d],U=[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]];for(let k=0;k<6;k++){A.p.push(P[k][0],P[k][1],P[k][2]);A.n.push(n[0],n[1],n[2]);A.c.push(tmpC.r,tmpC.g,tmpC.b);if(A.uv)A.uv.push(U[k][0],U[k][1]);}}
function quadN(A,a,b,c,d,col,uv){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;quad(A,a,b,c,d,[nx/l,ny/l,nz/l],uv||[0,0,1,1],col);}
const VCM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}),VCI0=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}),VCIC=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.05});
const MATC={};const sm=(c,r,me)=>{const k=c+'|'+(r||.8)+'|'+(me||0);return MATC[k]||(MATC[k]=new THREE.MeshStandardMaterial({color:lin(c),roughness:r===undefined?.8:r,metalness:me||0}));};

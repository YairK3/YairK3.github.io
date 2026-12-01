/* ===================== particles & floating text ===================== */
const PMAX=4000,pPos=new Float32Array(PMAX*3),pCol=new Float32Array(PMAX*3),pSize=new Float32Array(PMAX),pAlpha=new Float32Array(PMAX);
const pGeo=new THREE.BufferGeometry();for(const[k,a,n] of[['position',pPos,3],['pcol',pCol,3],['psize',pSize,1],['palpha',pAlpha,1]])pGeo.setAttribute(k,new THREE.BufferAttribute(a,n).setUsage(THREE.DynamicDrawUsage));
const dotTex=new THREE.CanvasTexture(mk(64,64,g=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.45,'rgba(255,255,255,.8)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);}));
const pMat=new THREE.ShaderMaterial({uniforms:{tex:{value:dotTex},scale:{value:1}},transparent:true,depthWrite:false,
 vertexShader:'attribute vec3 pcol;attribute float psize;attribute float palpha;varying vec3 vC;varying float vA;uniform float scale;void main(){vC=pcol;vA=palpha;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=psize*scale/max(0.2,-mv.z);gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform sampler2D tex;varying vec3 vC;varying float vA;void main(){vec4 t=texture2D(tex,gl_PointCoord);float a=t.a*vA;if(a<0.01)discard;gl_FragColor=vec4(vC,a);}'});
const pts=new THREE.Points(pGeo,pMat);pts.frustumCulled=false;pts.renderOrder=8;world.add(pts);
const parts=[];
function addP(x,y,z,vx,vy,vz,life,size,col,gr,tw){if(parts.length>=PMAX)return;if(typeof col==='string')tmpC2.set(col).convertSRGBToLinear();else tmpC2.setRGB(col[0],col[1],col[2]);parts.push({x,y,z,vx,vy,vz,life,max:life,size,r:tmpC2.r,g:tmpC2.g,b:tmpC2.b,gr:gr||0,tw:tw||0});}
function burst(x,y,z,n,cols,spd,size,life,gr,up){for(let k=0;k<n;k++){const a=Math.random()*TAU,s=spd*rnd(.3,1);addP(x,y,z,Math.cos(a)*s,(up===undefined?spd*.6:up)*rnd(.4,1.2),Math.sin(a)*s,life*rnd(.6,1),size*rnd(.6,1.2),cols[k%cols.length],gr,1);}}
const ftl=$('ftl'),FT=[],FTpool=[];
function ftext(x,y,z,txt,col,size,life){let e=FTpool.pop();if(!e){e=document.createElement('div');e.className='ft';ftl.appendChild(e);}e.style.display='';e.textContent=txt;e.style.color=col||'#fff';e.style.fontSize=(size||20)+'px';FT.push({e,x,y,z,life:life||1.2,max:life||1.2});}
const projV=new THREE.Vector3();
function w2s(x,y,z){projV.set(x,y,z).project(camera);return[(projV.x+1)/2*W,(1-projV.y)/2*H,projV.z];}

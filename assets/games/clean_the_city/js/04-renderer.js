/* ===================== renderer / scene ===================== */
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const FOGC=lin('#cddfe8');scene.fog=new THREE.Fog(FOGC,55,240);scene.background=FOGC.clone();
const camera=new THREE.PerspectiveCamera(72,W/H,0.06,2600);camera.rotation.order='YXZ';
const sunDir=new THREE.Vector3().setFromSphericalCoords(1,THREE.MathUtils.degToRad(90-34),THREE.MathUtils.degToRad(212));
const hemi=new THREE.HemisphereLight(lin('#cfe6ff'),lin('#8a7a62'),0.3);scene.add(hemi);
const sun=new THREE.DirectionalLight(lin('#ffeed6'),2.6);sun.castShadow=true;
{const c=sun.shadow.camera;c.left=-46;c.right=46;c.top=46;c.bottom=-46;c.near=1;c.far=220;}
sun.shadow.bias=-0.00025;sun.shadow.normalBias=0.025;scene.add(sun);scene.add(sun.target);
const maxAniso=renderer.capabilities.getMaxAnisotropy();
let sky=null;
const skyU=(u)=>{u.turbidity.value=4.2;u.rayleigh.value=1.25;u.mieCoefficient.value=0.004;u.mieDirectionalG.value=0.83;u.sunPosition.value.copy(sunDir);};
if(THREE.Sky){sky=new THREE.Sky();sky.scale.setScalar(2000);skyU(sky.material.uniforms);scene.add(sky);scene.background=null;}
{const pm=new THREE.PMREMGenerator(renderer);const es=new THREE.Scene();if(THREE.Sky){const s2=new THREE.Sky();s2.scale.setScalar(80);skyU(s2.material.uniforms);es.add(s2);}else es.background=lin('#9fd0ee');
 const gd=new THREE.Mesh(new THREE.CircleGeometry(70,32),new THREE.MeshBasicMaterial({color:lin('#7d776c')}));gd.rotation.x=-PI/2;gd.position.y=-3;es.add(gd);
 scene.environment=pm.fromScene(es,0.035).texture;pm.dispose();}
// drifting clouds
let cloudMat=null;
{const N=256,o0=4;const per=(x,y,o)=>hash2(((x%o)+o)%o,((y%o)+o)%o,o*7+3);
 const vn=(x,y,o)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),a=per(xi,yi,o),b=per(xi+1,yi,o),c=per(xi,yi+1,o),d=per(xi+1,yi+1,o);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;};
 const cc=mk(N,N,g=>{const im=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){let f=0,amp=.5,o=o0;for(let k=0;k<5;k++){f+=vn(x/N*o,y/N*o,o)*amp;amp*=.5;o*=2;}const i=(y*N+x)*4,v=Math.max(0,Math.min(1,(f-.3)*1.9));im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=Math.round(v*255);}g.putImageData(im,0,0);});
 const tx=new THREE.CanvasTexture(cc);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;
 cloudMat=new THREE.ShaderMaterial({uniforms:{map:{value:tx},off:{value:new THREE.Vector2()},col:{value:new THREE.Vector3(1.7,1.66,1.6)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
  vertexShader:'varying vec2 vUv,vP;void main(){vUv=uv*4.0;vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform sampler2D map;uniform vec2 off;uniform vec3 col;varying vec2 vUv,vP;void main(){float vD=length(vP);float a=texture2D(map,vUv+off).a;float b=texture2D(map,vUv*0.47+off*0.6+0.37).a;float m=smoothstep(0.18,0.72,a*0.8+b*0.5-0.05);m*=1.0-smoothstep(450.0,1500.0,vD);if(m<0.003)discard;gl_FragColor=vec4(col*(0.78+0.22*(1.0-b)),m*0.92);}'});
 const cp=new THREE.Mesh(new THREE.PlaneGeometry(4200,4200),cloudMat);cp.rotation.x=PI/2;cp.position.set(MW/2,170,MD/2);cp.renderOrder=-1;cp.frustumCulled=false;scene.add(cp);}
// post-processing
const FinalShader={uniforms:{tDiffuse:{value:null},exposure:{value:0.6},vig:{value:0.42},sat:{value:1.16},px:{value:new THREE.Vector2(1/1280,1/720)},sharp:{value:.22}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform sampler2D tDiffuse;uniform float exposure,vig,sat,sharp;uniform vec2 px;varying vec2 vUv;vec3 RRT(vec3 v){vec3 a=v*(v+0.0245786)-0.000090537;vec3 b=v*(0.983729*v+0.4329510)+0.238081;return a/b;}vec3 aces(vec3 c){const mat3 I=mat3(0.59719,0.07600,0.02840,0.35458,0.90834,0.13383,0.04823,0.01566,0.83777);const mat3 O=mat3(1.60475,-0.10208,-0.00327,-0.53108,1.10813,-0.07276,-0.07367,-0.00605,1.07602);c=I*c;c=RRT(c);c=O*c;return clamp(c,0.0,1.0);}vec3 toSRGB(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1.0/2.4))-0.055,step(vec3(0.0031308),c));}vec3 tm(vec2 u){return aces(texture2D(tDiffuse,u).rgb*exposure/0.6);}void main(){vec3 c=tm(vUv);vec3 nb=tm(vUv+vec2(px.x,0.0))+tm(vUv-vec2(px.x,0.0))+tm(vUv+vec2(0.0,px.y))+tm(vUv-vec2(0.0,px.y));c=clamp(c+(c*4.0-nb)*sharp*0.25,0.0,1.0);float l=dot(c,vec3(0.2126,0.7152,0.0722));c=mix(vec3(l),c,sat);c=toSRGB(c);c=mix(c,c*c*(3.0-2.0*c),0.2);vec2 d=vUv-0.5;c*=1.0-dot(d,d)*vig;gl_FragColor=vec4(c,1.0);}'};
let composer=null,bloomPass=null,finalPass=null,usePost=false,msaaOK=false;
function setupPost(){if(composer)return true;if(!(THREE.EffectComposer&&THREE.RenderPass&&THREE.ShaderPass))return false;try{
 const gl2=renderer.capabilities.isWebGL2,fl=renderer.extensions.get('EXT_color_buffer_float')||renderer.extensions.get('EXT_color_buffer_half_float');
 const pars={format:THREE.RGBAFormat,type:fl?THREE.HalfFloatType:THREE.UnsignedByteType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
 let rt;if(gl2&&THREE.WebGLMultisampleRenderTarget){rt=new THREE.WebGLMultisampleRenderTarget(16,16,pars);rt.samples=4;msaaOK=true;}else rt=new THREE.WebGLRenderTarget(16,16,pars);
 composer=new THREE.EffectComposer(renderer,rt);composer.addPass(new THREE.RenderPass(scene,camera));
  finalPass=new THREE.ShaderPass(FinalShader);composer.addPass(finalPass);return true;}catch(e){composer=null;return false;}}
let Q='high',PR=1,resScale=1,LODD=16;
const basePR=()=>Q==='ultra'?Math.min(DPR,2):Q==='high'?Math.min(DPR,1.5):Q==='med'?Math.min(DPR,1):.85;
function applyRes(){PR=Math.max(.5,basePR()*resScale);renderer.setPixelRatio(PR);if(finalPass)finalPass.uniforms.sharp.value=.2+(1-resScale)*.55;resize();}
function applyQuality(q){Q=q;resScale=1;
 usePost=q!=='low'&&setupPost();
 renderer.toneMapping=usePost?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.6;renderer.outputEncoding=usePost?THREE.LinearEncoding:THREE.sRGBEncoding;
 const smp=q==='high'||q==='ultra'?4:2;if(composer&&msaaOK)for(const r of[composer.renderTarget1,composer.renderTarget2])if(r.samples!==smp){r.samples=smp;r.dispose();}
 A2CU.value=usePost&&msaaOK?1:0;LODD=q==='ultra'?22:q==='high'?16:q==='med'?11:7;
 const st=q==='high'||q==='ultra'?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;if(renderer.shadowMap.type!==st)renderer.shadowMap.type=st;
 const sm=q==='low'?1024:q==='ultra'?4096:2048;if(sun.shadow.mapSize.x!==sm){sun.shadow.mapSize.set(sm,sm);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
 scene.traverse(o=>{if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.needsUpdate=true);}});
 applyRes();}

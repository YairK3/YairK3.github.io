/* ===================== Liberty Soldier 3D: feasibility prototype =====================
   Runs the real game simulation (js/01–10 + the unmodified 11-main loop) and swaps only the renderer:
   - draw(dt) is replaced by a Three.js scene (third-person camera behind the soldier)
   - screenToWorld() returns the point under the screen-centre crosshair (raycast to the ground)
   - updatePlayer / startDive get a 1-line seam so WASD moves relative to the camera
   Game coords (x, y) map to Three (X = x, Y = up, Z = y). 1 game unit = 1 Three unit. */
import * as THREE from './three.min.js';

const W3 = window;
const PERF = { sim: 0, ren: 0, calls: 0, tris: 0, fps: 0, frames: 0, acc: 0 };

/* ---------- seams into the 2D game (patched at runtime; the live files are untouched) ---------- */
const CAM = { yaw: -Math.PI / 2, pitch: 0.22, dist: 120, height: 34, shoulder: 22 };
W3.MOVE_XFORM = (mx, my) => { // input axes (my = -1 is W) → world, relative to the camera yaw
  const f = -my, r = mx, cy = Math.cos(CAM.yaw), sy = Math.sin(CAM.yaw);
  return [cy * f - sy * r, sy * f + cy * r];
};
function patch(fnName, find, repl) {
  const src = W3[fnName].toString();
  if (!src.includes(find)) { console.warn('[3d] seam not found in', fnName); return; }
  W3[fnName] = (0, eval)('(' + src.replace(find, repl) + ')');
}
patch('updatePlayer', 'const len = Math.hypot(mx, my);', '{ const _m = MOVE_XFORM(mx, my); mx = _m[0]; my = _m[1]; } const len = Math.hypot(mx, my);');
patch('startDive', 'if (!mx && !my)', 'if (mx || my) { const _m = MOVE_XFORM(mx, my); mx = _m[0]; my = _m[1]; } if (!mx && !my)');
const AIM = { x: 0, y: 0 };
W3.screenToWorld = () => ({ x: AIM.x, y: AIM.y });
// time the simulation: wrap the update functions the loop calls
for (const n of ['updatePlayer', 'updateAliens', 'updateBullets', 'updateCallins', 'updateEffects', 'updateMission', 'buildAlienGrid']) {
  const f = W3[n]; W3[n] = function () { const t0 = performance.now(); const r = f.apply(this, arguments); PERF.simAcc = (PERF.simAcc || 0) + performance.now() - t0; return r; };
}

/* ---------- renderer ---------- */
const canvas = document.getElementById('cv3');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 2, 6000);
function resize3() {
  const q = typeof QUALITY === 'number' ? QUALITY : 1; // the game's auto-quality drops this when frames are slow
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * q);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize3); resize3();
let lastQ = -1;

const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe2c0, 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -520, right: 520, top: 520, bottom: -520, near: 10, far: 2000 });
sun.shadow.bias = -0.0015; sun.shadow.normalBias = 3;
scene.add(sun, sun.target);
const flash = new THREE.SpotLight(0xfff0d0, 0, 520, 0.45, 0.6, 1.2); flash.castShadow = false; scene.add(flash, flash.target);
// event lights (explosions, muzzle flashes) from the game's addLight(): fixed pool so shaders never recompile
const LPOOL = []; for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffaa66, 0, 300, 1.6); scene.add(l); LPOOL.push({ l, t: 0, max: 1, i0: 0 }); }
let lpi = 0;
const _addLight = W3.addLight;
W3.addLight = function (x, y, r, col, life) {
  if (_addLight) _addLight.apply(this, arguments);
  if (r < 150 && Math.random() < 0.5) return;
  const s = LPOOL[lpi = (lpi + 1) % LPOOL.length], c = col.split(',');
  s.l.color.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
  s.l.position.set(x, 30, y); s.l.distance = r * 2.2; s.t = s.max = Math.max(0.08, life || 0.1); s.i0 = r > 150 ? 2600 : 700;
};

/* ---------- colour helpers ---------- */
const COLS = new Map();
function parseCol(s) { // '#rgb' | '#rrggbb' | 'rgb(a)(r,g,b[,a])' → [r,g,b,a] 0..1 (linear-ish, good enough for particles)
  let c = COLS.get(s); if (c) return c;
  c = [1, 1, 1, 1];
  if (s[0] === '#') { const h = s.length === 4 ? s.slice(1).split('').map(v => v + v).join('') : s.slice(1, 7); const n = parseInt(h, 16); c = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1]; }
  else { const m = s.match(/[\d.]+/g); if (m) c = [m[0] / 255, m[1] / 255, m[2] / 255, m[3] != null ? +m[3] : 1]; }
  COLS.set(s, c); return c;
}
const tc = new THREE.Color();

/* ---------- static world (rebuilt when G.world changes) ---------- */
let worldGroup = null, builtFor = null;
const STD = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.9, metalness: 0.05 }, o || {}));
function noiseTex(pal) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = pal.ground; g.fillRect(0, 0, S, S);
  const rnd = mulberry32(7);
  for (let i = 0; i < 9000; i++) { g.fillStyle = pal.speck[i % pal.speck.length]; g.globalAlpha = 0.25 + rnd() * 0.5; const r = 1 + rnd() * 3.5; g.fillRect(rnd() * S, rnd() * S, r, r); }
  for (let i = 0; i < 60; i++) { g.globalAlpha = 0.08; g.fillStyle = rnd() < 0.5 ? '#000' : '#fff'; g.beginPath(); g.arc(rnd() * S, rnd() * S, 20 + rnd() * 60, 0, TAU); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function rockGeometry(rocks) { // tapered faceted rocks from the game's own `out` (base) and `top` polygons
  const pos = [];
  const push = (a, b, c) => pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  rocks.forEach((rk, i) => {
    const n = rk.out.length / 2, h = rk.r * (0.75 + ((i * 37) % 10) / 22);
    const B = [], T = [];
    for (let k = 0; k < n; k++) { B.push([rk.x + rk.out[k * 2], -2, rk.y + rk.out[k * 2 + 1]]); T.push([rk.x + rk.top[k * 2], h, rk.y + rk.top[k * 2 + 1]]); }
    let cx = 0, cz = 0; T.forEach(p => { cx += p[0]; cz += p[2]; }); const C = [cx / n, h * 1.08, cz / n];
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; push(B[k], T[k], B[k2]); push(B[k2], T[k], T[k2]); push(T[k], C, T[k2]); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}
function buildWorld(w) {
  if (worldGroup) { scene.remove(worldGroup); worldGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  const pal = w.pal, grp = new THREE.Group(); worldGroup = grp; builtFor = w;
  const hz = pal.haze.split(',').map(v => v / 255), amb = parseCol(pal.ambient);
  const fogC = new THREE.Color().setRGB(hz[0] * 0.55 + amb[0] * 0.25, hz[1] * 0.55 + amb[1] * 0.25, hz[2] * 0.55 + amb[2] * 0.25, THREE.SRGBColorSpace);
  scene.background = fogC; scene.fog = new THREE.Fog(fogC, 650, 2600);
  hemi.color.setRGB(amb[0], amb[1], amb[2], THREE.SRGBColorSpace); hemi.groundColor.set(pal.ground).multiplyScalar(0.5);
  // ground: a big plane; the playable square is lit, past the edge it's darker
  const tex = noiseTex(pal); tex.repeat.set((w.W + 2400) / 220, (w.H + 2400) / 220);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(w.W + 2400, w.H + 2400), STD(0xffffff, { map: tex }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(w.W / 2, 0, w.H / 2); ground.receiveShadow = true; grp.add(ground);
  const edge = new THREE.Mesh(new THREE.RingGeometry(w.W * 0.71, w.W * 1.6, 4, 1), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
  edge.rotation.x = -Math.PI / 2; edge.rotation.z = Math.PI / 4; edge.position.set(w.W / 2, 0.5, w.H / 2); grp.add(edge);
  // rocks: one merged mesh
  const rd = pal.rockDark, rl = pal.rockLight;
  const rocks = new THREE.Mesh(rockGeometry(w.rocks), STD(new THREE.Color().setRGB((rd[0] + rl[0]) / 510, (rd[1] + rl[1]) / 510, (rd[2] + rl[2]) / 510, THREE.SRGBColorSpace), { flatShading: true }));
  rocks.castShadow = rocks.receiveShadow = true; grp.add(rocks);
  // acid pools / lava cracks are skipped in the prototype
  // uplink terminals
  const termMat = STD(0x5a6470, { metalness: 0.6, roughness: 0.5 }), padMat = STD(0x3a4048, { roughness: 0.8 });
  w.terminals.forEach(t => {
    const g = new THREE.Group(); g.position.set(t.x, 0, t.y);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(34, 38, 4, 8), padMat); pad.position.y = 2; pad.receiveShadow = true; g.add(pad);
    const con = new THREE.Mesh(new THREE.BoxGeometry(16, 26, 10), termMat); con.position.set(0, 17, 0); con.castShadow = true; g.add(con);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2, 46, 6), termMat); mast.position.set(14, 27, 10); mast.castShadow = true; g.add(mast);
    const dish = new THREE.Mesh(new THREE.ConeGeometry(14, 6, 16, 1, true), STD(0x9aa4ae, { side: THREE.DoubleSide, metalness: 0.5 })); dish.position.set(14, 52, 10); dish.rotation.z = 0.6; dish.castShadow = true; g.add(dish);
    const ring = new THREE.Mesh(new THREE.RingGeometry(t.r - 2, t.r + 2, 48), new THREE.MeshBasicMaterial({ color: 0x4fc3ff, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.7; g.add(ring);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), new THREE.MeshBasicMaterial({ color: 0x4fc3ff, toneMapped: false })); scr.position.set(0, 24, 5.1); g.add(scr);
    g.userData = { t, ring, scr }; grp.add(g); TERMS.push(g);
  });
  // extraction pad
  { const e = w.extract, g = new THREE.Group(); g.position.set(e.x, 0, e.y);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(70, 76, 5, 6), padMat); pad.position.y = 2.5; pad.receiveShadow = true; g.add(pad);
    const h = new THREE.Mesh(new THREE.RingGeometry(40, 46, 6), new THREE.MeshBasicMaterial({ color: 0xffd23c, toneMapped: false })); h.rotation.x = -Math.PI / 2; h.position.y = 5.2; g.add(h);
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4, post = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 22, 6), termMat); post.position.set(Math.cos(a) * 80, 11, Math.sin(a) * 80); post.castShadow = true; g.add(post);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd23c, toneMapped: false })); lamp.position.set(Math.cos(a) * 80, 23, Math.sin(a) * 80); g.add(lamp); }
    grp.add(g); }
  // nests: holes on mounds plus spore stalks
  const moundMat = STD(new THREE.Color(pal.dirt)), throatMat = new THREE.MeshBasicMaterial({ color: 0xff8a1e, toneMapped: false }), deadMat = new THREE.MeshBasicMaterial({ color: 0x1a120a });
  const stalkMat = STD(0x6a3a7c, { roughness: 0.6 }), bulbMat = new THREE.MeshStandardMaterial({ color: 0xc070ff, emissive: 0xa040ff, emissiveIntensity: 1.6 });
  w.nests.forEach(n => {
    const creep = new THREE.Mesh(new THREE.CircleGeometry(n.r * 4, 32), new THREE.MeshStandardMaterial({ color: pal.creep ? 0x4a2a5a : new THREE.Color(pal.dirt).multiplyScalar(0.7), roughness: 1, transparent: true, opacity: 0.8, depthWrite: false }));
    creep.rotation.x = -Math.PI / 2; creep.position.set(n.x, 0.4, n.y); grp.add(creep);
    n.holes.forEach(h => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(h.r * 0.9, h.r * 1.9, 14, 10), moundMat); m.position.set(h.x, 7, h.y); m.castShadow = m.receiveShadow = true; grp.add(m);
      const th = new THREE.Mesh(new THREE.CircleGeometry(h.r * 0.75, 12), throatMat); th.rotation.x = -Math.PI / 2; th.position.set(h.x, 14.2, h.y); grp.add(th);
      HOLES.push({ h, th });
    });
    n.stalks.forEach(s => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(3, 6, 70, 7), stalkMat); st.position.set(s.x, 35, s.y); st.castShadow = true; grp.add(st);
      const b = new THREE.Mesh(new THREE.SphereGeometry(11, 12, 10), bulbMat); b.position.set(s.x, 74, s.y); grp.add(b);
      STALKS.push({ n, b, s });
    });
  });
  void deadMat;
  // supply caches, battle props
  const crateMat = STD(0x4c5a3a, { roughness: 0.7 });
  w.caches.forEach(c => { const m = new THREE.Mesh(new THREE.BoxGeometry(22, 14, 16), crateMat); m.position.set(c.x, 7, c.y); m.rotation.y = -c.rot; m.castShadow = true; grp.add(m); CACHES.push({ c, m }); });
  const propMat = STD(0x55585c, { metalness: 0.4, roughness: 0.6 });
  w.props.forEach(pr => {
    let m;
    if (pr.kind === 'bunker') { m = new THREE.Mesh(new THREE.BoxGeometry(70, 24, 46), STD(0x6a665e)); m.position.y = 12; }
    else if (pr.kind === 'wreckpod') { m = new THREE.Mesh(new THREE.CylinderGeometry(9, 14, 40, 8), propMat); m.rotation.z = 1.1; m.position.y = 12; }
    else if (pr.kind === 'flag') { m = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 50, 5), propMat); pole.position.y = 25; m.add(pole); const fl = new THREE.Mesh(new THREE.PlaneGeometry(22, 13), STD(0xffd23c, { side: THREE.DoubleSide })); fl.position.set(11, 43, 0); m.add(fl); }
    else { m = new THREE.Mesh(new THREE.BoxGeometry(18, 18, 18), propMat); m.position.y = 9; }
    const g = new THREE.Group(); g.add(m); g.position.set(pr.x, 0, pr.y); g.rotation.y = -pr.rot; g.traverse(o => { o.castShadow = true; }); grp.add(g);
  });
  scene.add(grp);
}
const TERMS = [], HOLES = [], STALKS = [], CACHES = [];

/* ---------- the soldier ---------- */
const SOL = new THREE.Group(); scene.add(SOL);
const armour = STD(0xd9cfb4, { roughness: 0.6 }), dark = STD(0x2a2e34, { roughness: 0.7 }), gunMat = STD(0x22262c, { metalness: 0.6, roughness: 0.45 });
const body = new THREE.Group(); SOL.add(body);
function part3(geo, mat, x, y, z, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; (parent || body).add(m); return m; }
const hipL = new THREE.Group(), hipR = new THREE.Group(); hipL.position.set(0, 13, -4); hipR.position.set(0, 13, 4); body.add(hipL, hipR);
part3(new THREE.BoxGeometry(5, 13, 5), dark, 0, -6.5, 0, hipL); part3(new THREE.BoxGeometry(5, 13, 5), dark, 0, -6.5, 0, hipR);
const torso = part3(new THREE.BoxGeometry(9, 14, 14), armour, 0, 20, 0);
part3(new THREE.BoxGeometry(6, 12, 11), dark, -6.5, 21, 0); // backpack
const head = part3(new THREE.SphereGeometry(5.2, 14, 10), armour, 0.5, 31, 0);
part3(new THREE.BoxGeometry(2, 2.2, 7), new THREE.MeshBasicMaterial({ color: 0x8fe0ff, toneMapped: false }), 5, 31, 0); // visor
const gun = new THREE.Group(); gun.position.set(6, 21, 4); body.add(gun);
const gunBox = part3(new THREE.BoxGeometry(24, 3.5, 3), gunMat, 9, 0, 0, gun);
const cape = part3(new THREE.PlaneGeometry(10, 15), STD(0x3a5078, { side: THREE.DoubleSide }), -10, 19, 0); cape.rotation.y = Math.PI / 2;
const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
const solRing = new THREE.Mesh(new THREE.RingGeometry(15, 17, 32), ringMat); solRing.rotation.x = -Math.PI / 2; solRing.position.y = 0.6; SOL.add(solRing);
const podMesh = new THREE.Mesh(new THREE.CylinderGeometry(8, 14, 46, 8), STD(0x6a7078, { metalness: 0.6, roughness: 0.4 })); podMesh.castShadow = true; scene.add(podMesh);

/* ---------- bugs: three instanced meshes for every bug on the map ---------- */
const MAXB = 256;
const bugBody = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), STD(0xffffff, { roughness: 0.45, metalness: 0.1 }), MAXB);
const bugHead = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), STD(0xffffff, { roughness: 0.5 }), MAXB);
const bugLeg = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), STD(0x3a2414, { roughness: 0.8 }), MAXB * 6);
const bugEye = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffe04a, toneMapped: false }), MAXB);
for (const m of [bugBody, bugHead, bugLeg]) { m.castShadow = true; m.frustumCulled = false; scene.add(m); }
bugEye.frustumCulled = false; scene.add(bugEye);
bugBody.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 3), 3);
bugHead.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 3), 3);
const BUGSHAPE = { // body size multipliers relative to the hit radius
  skitter: [1.1, 0.55, 0.75, 0.5], hunter: [1.2, 0.5, 0.65, 0.45], spitter: [1.0, 0.7, 0.85, 0.45], spewer: [1.15, 0.8, 0.95, 0.4],
  brute: [1.0, 0.8, 0.95, 0.5], charger: [1.25, 0.7, 0.9, 0.45], titan: [1.1, 0.9, 0.8, 0.35],
};
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
function setI(mesh, i, x, y, z, yaw, sx, sy, sz, pitch, roll) {
  E.set(roll || 0, yaw, pitch || 0, 'YXZ'); Q.setFromEuler(E); V.set(x, y, z); S3.set(sx, sy, sz); M4.compose(V, Q, S3); mesh.setMatrixAt(i, M4);
}
function updateBugs() {
  const A = G.aliens; let n = 0, li = 0;
  for (let i = 0; i < A.length && n < MAXB; i++) {
    const a = A[i], sh = BUGSHAPE[a.type] || BUGSHAPE.skitter, r = a.r * 1.25, yaw = -a.ang;
    const sink = a.emerge > 0 ? a.emerge * 2 * r : 0;
    const hop = a.type === 'hunter' && a.state === 2 ? 14 : 0;
    const y = r * sh[1] + 2 - sink + hop, bob = Math.sin((a.gait || a.leg || 0) * 2) * r * 0.04;
    setI(bugBody, n, a.x - Math.cos(a.ang) * r * 0.25, y + bob, a.y - Math.sin(a.ang) * r * 0.25, yaw, r * sh[0], r * sh[1], r * sh[2], -0.12);
    const hx = a.x + Math.cos(a.ang) * r * 0.85, hz = a.y + Math.sin(a.ang) * r * 0.85;
    setI(bugHead, n, hx, y * 0.9 + bob, hz, yaw, r * sh[3], r * sh[3] * 0.8, r * sh[3]);
    setI(bugEye, n, hx + Math.cos(a.ang) * r * sh[3] * 0.8, y * 0.95 + r * sh[3] * 0.2, hz + Math.sin(a.ang) * r * sh[3] * 0.8, yaw, r * 0.08, r * 0.08, r * 0.08);
    const c = parseCol(a.d.color), f = a.flash > 0 ? 1 : 0, burn = a.burn > 0 ? 0.35 : 0;
    tc.setRGB(c[0] + (1 - c[0]) * f + burn, c[1] + (1 - c[1]) * f, c[2] + (1 - c[2]) * f, THREE.SRGBColorSpace); bugBody.setColorAt(n, tc);
    const dk = parseCol(a.d.dark); tc.setRGB(dk[0] + f, dk[1] + f, dk[2] + f, THREE.SRGBColorSpace); bugHead.setColorAt(n, tc);
    // 3 leg pairs, swinging with the gait
    const ph = (a.gait != null ? a.gait : a.leg || 0) * 1.6;
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
      const along = (k - 1) * r * 0.55, sw = Math.sin(ph + k * 2.1 + (s > 0 ? Math.PI : 0)) * 0.35;
      const la = a.ang + s * (Math.PI / 2 + sw * 0.6) + (k - 1) * -0.35 * s;
      const lx = a.x + Math.cos(a.ang) * along + Math.cos(la) * r * 0.7, lz = a.y + Math.sin(a.ang) * along + Math.sin(la) * r * 0.7;
      setI(bugLeg, li++, lx, Math.max(1, y * 0.55 - sink), lz, -la, r * 1.1, r * 0.12, r * 0.12, 0, -s * 0.0);
    }
    n++;
  }
  bugBody.count = bugHead.count = bugEye.count = n; bugLeg.count = li;
  for (const m of [bugBody, bugHead, bugLeg, bugEye]) m.instanceMatrix.needsUpdate = true;
  bugBody.instanceColor.needsUpdate = bugHead.instanceColor.needsUpdate = true;
}

/* ---------- bullets, particles, booms, beacons, pods, turrets, area effects ---------- */
const MAXBUL = 500;
const bul = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), MAXBUL);
bul.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXBUL * 3), 3); bul.frustumCulled = false; scene.add(bul);
function updateBullets3() {
  let n = 0;
  for (const b of BULLETS) {
    if (!b.on) continue;
    const sp = Math.hypot(b.vx, b.vy) || 1, a = Math.atan2(b.vy, b.vx), big = b.blast ? 2.6 : b.flame ? 3 : 1;
    setI(bul, n, b.x - b.vx / sp * 8, 18, b.y - b.vy / sp * 8, -a, b.flame ? 6 : Math.min(26, sp * 0.03), 1.2 * big, 1.2 * big);
    const c = parseCol(b.color); tc.setRGB(c[0] * 2, c[1] * 2, c[2] * 2); bul.setColorAt(n, tc);
    if (++n >= MAXBUL) break;
  }
  bul.count = n; bul.instanceMatrix.needsUpdate = true; if (bul.instanceColor) bul.instanceColor.needsUpdate = true;
}
// particles: two point clouds (normal + additive) fed from the PARTS pool
function softDot() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
const DOT = softDot();
function makeCloud(additive) {
  const N = 1000, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: DOT }, scale: { value: 600 } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: 'attribute float size; attribute vec4 color; varying vec4 vC; uniform float scale; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D map; varying vec4 vC; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC.rgb, vC.a * t.a); }',
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts); return pts;
}
const cloudN = makeCloud(false), cloudA = makeCloud(true);
function updateParticles() {
  const pa = [cloudN.geometry.attributes, cloudA.geometry.attributes], cnt = [0, 0];
  for (const q of PARTS) {
    if (q.life <= 0) continue;
    const add = q.kind === 2 || q.kind === 4 || q.kind === 5 || q.kind === 7 || (q.add === 1) ? 1 : 0, at = pa[add], i = cnt[add]++;
    const age = 1 - q.life / q.max, c = parseCol(q.color);
    const h = 6 + (q.h || 0) + (q.kind === 2 ? age * 50 : q.kind === 3 ? 10 + age * 70 : 0);
    at.position.array[i * 3] = q.x; at.position.array[i * 3 + 1] = h; at.position.array[i * 3 + 2] = q.y;
    const a = c[3] * (q.kind === 3 ? Math.min(1, age * 4) * (1 - age) * 1.4 : (1 - age * 0.8));
    at.color.array.set(add ? [c[0] * 1.6, c[1] * 1.6, c[2] * 1.6, a] : [c[0], c[1], c[2], a], i * 4);
    at.size.array[i] = (q.size + (q.grow || 0) * age) * (q.kind === 3 ? 2.6 : 2.2);
  }
  [cloudN, cloudA].forEach((pc, k) => { const at = pc.geometry.attributes; pc.geometry.setDrawRange(0, cnt[k]); at.position.needsUpdate = at.color.needsUpdate = at.size.needsUpdate = true; pc.material.uniforms.scale.value = innerHeight * renderer.getPixelRatio() * 0.9; });
}
// pooled simple meshes for the rest
function pool(make) { const list = []; return { list, i: 0, get() { let m = list[this.i]; if (!m) { m = make(); list.push(m); scene.add(m); } this.i++; m.visible = true; return m; }, begin() { this.i = 0; }, end() { for (let k = this.i; k < list.length; k++) list[k].visible = false; } }; }
const boomP = pool(() => new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffaa55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
const beamP = pool(() => new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 1400, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xff5040, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
const beaconP = pool(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 9, 8), new THREE.MeshBasicMaterial({ color: 0xff5040, toneMapped: false })); return m; });
const podP = pool(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(7, 11, 34, 8), STD(0x7a8088, { metalness: 0.6, roughness: 0.4 })); m.castShadow = true; return m; });
const crateP = pool(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(24, 16, 20), STD(0x4c6a4e)); m.castShadow = true; return m; });
const turP = pool(() => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(9, 12, 14, 8), STD(0x5a6a50, { metalness: 0.4 })); b.position.y = 7; const t = new THREE.Mesh(new THREE.BoxGeometry(28, 5, 5), gunMat); t.position.set(10, 17, 0); g.add(b, t); g.traverse(o => { o.castShadow = true; }); return g; });
const fireP = pool(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0xff7a20, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.rotation.x = -Math.PI / 2; return m; });
const gasP = pool(() => new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: 0x9aff5a, transparent: true, opacity: 0.18, depthWrite: false })));
const shieldP = pool(() => new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6ac8ff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })));
const nadeP = pool(() => new THREE.Mesh(new THREE.SphereGeometry(2.5, 8, 6), gunMat));
function updateMisc(dt) {
  for (const P of [boomP, beamP, beaconP, podP, crateP, turP, fireP, gasP, shieldP, nadeP]) P.begin();
  for (const b of G.booms) { const m = boomP.get(), k = b.t / b.max, c = (b.color || '255,170,90').split(','); m.position.set(b.x, b.r * 0.15, b.y); m.scale.setScalar(Math.max(1, b.r * (0.2 + k * 0.6))); m.material.color.setRGB(c[0] / 255 * 1.4, c[1] / 255 * 1.2, c[2] / 255, THREE.SRGBColorSpace); m.material.opacity = Math.pow(Math.max(0, 1 - k), 2) * 0.6; }
  for (const b of G.beacons) {
    const c = (typeof catRgb === 'function' ? catRgb(b.c) : '255,80,60').split(','), col = [c[0] / 255, c[1] / 255, c[2] / 255];
    const m = beaconP.get(); m.position.set(b.x, 4 + (b.h || 0), b.y); m.material.color.setRGB(col[0] * 1.5, col[1] * 1.5, col[2] * 1.5);
    if (b.landed) { const bm = beamP.get(); bm.position.set(b.x, 700, b.y); bm.material.color.setRGB(col[0], col[1], col[2]); bm.material.opacity = 0.35 + 0.25 * Math.sin(G.t * 10); }
  }
  for (const pod of G.pods) {
    if (pod.kind === 'supply' && pod.landed) { const m = crateP.get(); m.position.set(pod.x, 8, pod.y); continue; }
    if (pod.landed && (pod.kind === 'weapon' || pod.kind === 'pack')) { const m = crateP.get(); m.position.set(pod.x, 4, pod.y); m.scale.set(1, 0.5, 0.6); continue; }
    if (!pod.landed) { const m = podP.get(); m.position.set(pod.x, 17 + pod.fall * 900, pod.y); }
  }
  for (const t of G.turrets) { const g = turP.get(); g.position.set(t.x, 0, t.y); g.children[1].rotation.y = 0; g.rotation.y = -t.ang; }
  for (const f of G.fires) { const m = fireP.get(); m.position.set(f.x, 0.8, f.y); m.scale.setScalar(f.r * (0.9 + 0.1 * Math.sin(G.t * 9 + f.x))); m.material.opacity = 0.5 * Math.min(1, f.life / 2); }
  for (const g of G.gas) { const m = gasP.get(); m.position.set(g.x, 10, g.y); m.scale.set(g.r, g.r * 0.35, g.r); m.material.opacity = 0.2 * Math.min(1, g.life / 2); }
  for (const s of G.shields) { const m = shieldP.get(); m.position.set(s.x, 0, s.y); m.scale.setScalar(s.r); }
  for (const n of G.nades) { if (n.hole) continue; const m = nadeP.get(); m.position.set(n.x, 4 + (n.h || 0), n.y); }
  for (const P of [boomP, beamP, beaconP, podP, crateP, turP, fireP, gasP, shieldP, nadeP]) P.end();
  for (const s of LPOOL) { s.t = Math.max(0, s.t - dt); s.l.intensity = s.t > 0 ? s.i0 * (s.t / s.max) : 0; }
}

/* ---------- camera, pointer lock, aim ---------- */
const cv2 = document.getElementById('cv');
cv2.addEventListener('mousedown', () => { if (G.state === 'play' && document.pointerLockElement !== cv2) cv2.requestPointerLock(); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && G.state === 'play') pauseGame(); });
addEventListener('mousemove', e => {
  if (document.pointerLockElement !== cv2) return;
  const s = 0.0024;
  CAM.yaw += e.movementX * s; CAM.pitch = clamp(CAM.pitch + e.movementY * s, -0.12, 0.95);
});
const ray = new THREE.Raycaster(), GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3(), C0 = new THREE.Vector2(0, 0);
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function updateCamera(dt) {
  const p = G.player; if (!p) return;
  const lift = p.dropT > 0 ? p.dropT * 380 : 0;
  const cy = Math.cos(CAM.yaw), sy = Math.sin(CAM.yaw), rx = -sy, rz = cy; // right vector
  const sprint = p.sprint ? 1.12 : 1, aiming = G.menu && G.menu.ready ? 1.25 : 1;
  const dist = CAM.dist * sprint * aiming, cp = Math.cos(CAM.pitch), spch = Math.sin(CAM.pitch);
  const tx = p.x + rx * CAM.shoulder, tz = p.y + rz * CAM.shoulder, ty = CAM.height + lift;
  const shake = G.shake * 0.5;
  camPos.set(tx - cy * cp * dist + (Math.random() - 0.5) * shake, ty + spch * dist + (Math.random() - 0.5) * shake, tz - sy * cp * dist + (Math.random() - 0.5) * shake);
  camera.position.lerp(camPos, 1 - Math.exp(-dt * 20));
  camLook.set(tx + cy * 60, ty + 4 - spch * 30, tz + sy * 60);
  camera.lookAt(camLook);
  camera.fov = lerp(camera.fov, p.sprint ? 68 : 62, 1 - Math.exp(-dt * 6)); camera.updateProjectionMatrix();
  // aim: the ground point under the crosshair, capped at 760 along the view direction when looking at the horizon
  camera.updateMatrixWorld(); ray.setFromCamera(C0, camera);
  let ax, az;
  if (ray.ray.intersectPlane(GROUND, hitP) && Math.hypot(hitP.x - p.x, hitP.z - p.y) < 760) { ax = hitP.x; az = hitP.z; }
  else { ax = p.x + cy * 760; az = p.y + sy * 760; }
  if (Math.hypot(ax - p.x, az - p.y) < 40) { ax = p.x + cy * 40; az = p.y + sy * 40; } // never aim at your own feet
  AIM.x = ax; AIM.y = az;
  // keep the game's own camera centred on the soldier (sound panning and distance use it)
  G.cam.x = p.x; G.cam.y = p.y;
  // the sun and its shadow box follow the soldier
  sun.position.set(p.x - 420, 700, p.y - 260); sun.target.position.set(p.x, 0, p.y);
}
function updateSoldier(dt) {
  const p = G.player; if (!p) return;
  SOL.visible = true;
  const jump = p.jumpT > 0 ? Math.sin((1 - p.jumpT / 0.55) * Math.PI) * 60 : 0;
  const drop = p.dropT > 0 ? p.dropT * 900 : 0;
  podMesh.visible = p.dropT > 0; if (podMesh.visible) podMesh.position.set(p.x, 23 + drop, p.y);
  body.visible = p.dropT <= 0;
  SOL.position.set(p.x, jump, p.y);
  SOL.rotation.set(0, -p.ang, 0);
  const sp = Math.hypot(p.vx, p.vy), sw = Math.sin(p.walk * 1.1) * Math.min(1, sp / 120) * 0.7;
  hipL.rotation.z = sw; hipR.rotation.z = -sw;
  body.rotation.set(0, 0, 0); body.position.set(0, 0, 0);
  if (p.dead) { body.rotation.z = Math.PI / 2; body.position.y = 3; }
  else if (p.diveT > 0 || p.proneT > 0) { body.rotation.z = -1.3; body.position.y = 4; SOL.rotation.y = -p.diveA; }
  else if (p.ragT > 0) { body.rotation.z = p.ragAng; body.rotation.x = p.ragAng * 0.5; body.position.y = 10; }
  else { body.position.y = Math.abs(Math.sin(p.walk * 1.1)) * Math.min(1, sp / 120) * 1.6; body.rotation.z = p.sprint ? -0.25 : 0; }
  gun.rotation.z = p.sprint ? -0.6 : p.reloadT > 0 ? -0.3 : 0; gun.rotation.x = p.reloadT > 0 ? 0.6 : 0; gun.position.x = 6 - Math.max(0, p.fireT) * 8;
  const wd = curWeapon().def; gunBox.scale.set(wd.heavy ? 1.4 : 1, wd.heavy ? 1.8 : 1, wd.heavy ? 1.6 : 1);
  cape.rotation.z = 0.1 + Math.min(0.6, sp / 300) + Math.sin(G.t * 7) * 0.05;
  solRing.visible = !p.dead && p.dropT <= 0;
  // flashlight along the aim
  flash.intensity = p.dead ? 0 : 380; flash.position.set(p.x + Math.cos(p.ang) * 34, 30 + jump, p.y + Math.sin(p.ang) * 34); flash.target.position.set(AIM.x, 0, AIM.y);
}
function updateWorldBits() {
  for (const g of TERMS) { const t = g.userData.t, col = t.done ? 0x50dc8c : 0x4fc3ff; g.userData.ring.material.color.setHex(col); g.userData.ring.material.opacity = t.inside ? 0.8 : 0.4; g.userData.scr.material.color.setHex(col); }
  for (const o of HOLES) o.th.material = o.h.dead ? DEADM : THROATM;
  for (const o of STALKS) o.b.visible = !o.n.dead && !o.s.dead;
  for (const o of CACHES) o.m.material.color.setHex(o.c.open ? 0x2e3424 : 0x4c5a3a);
}
const THROATM = new THREE.MeshBasicMaterial({ color: 0xff8a1e, toneMapped: false }), DEADM = new THREE.MeshBasicMaterial({ color: 0x140e08 });

/* ---------- the replacement draw() called by 11-main's loop ---------- */
const xh = document.getElementById('xhair'), perfEl = document.getElementById('perf');
let lastHitT = 0;
W3.draw = function draw3d(dt) {
  const w = G.world; if (!w) return;
  const t0 = performance.now();
  if (builtFor !== w) { TERMS.length = HOLES.length = STALKS.length = CACHES.length = 0; buildWorld(w); }
  if (lastQ !== QUALITY) { lastQ = QUALITY; resize3(); }
  { const kd = Math.exp(-dt * 14); G.kick.x *= kd; G.kick.y *= kd; G.bloom = Math.max(0, G.bloom - dt * 25); } // jobs the 2D draw() did
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.2);
  G.hitMark.t = Math.max(0, G.hitMark.t - dt);
  if (G.intro) { G.intro.t += dt; if (G.intro.t > 3) G.intro = null; }
  if (G.state === 'menu') { CAM.yaw += dt * 0.08; }
  updateCamera(dt); updateSoldier(dt); updateBugs(); updateBullets3(); updateParticles(); updateMisc(dt); updateWorldBits();
  renderer.render(scene, camera);
  // crosshair hit feedback
  xh.classList.toggle('on', G.state === 'play');
  xh.classList.toggle('hit', G.hitMark.t > 0 && !G.hitMark.kill); xh.classList.toggle('kill', G.hitMark.t > 0 && !!G.hitMark.kill);
  void lastHitT;
  // perf readout (averaged over 0.5 s)
  const ri = renderer.info.render; PERF.ren += performance.now() - t0; PERF.frames++; PERF.acc += dt;
  PERF.sim += PERF.simAcc || 0; PERF.simAcc = 0;
  if (PERF.acc >= 0.5) {
    const f = PERF.frames;
    W3.__perf3d = { fps: Math.round(f / PERF.acc), simMs: +(PERF.sim / f).toFixed(2), renderCpuMs: +(PERF.ren / f).toFixed(2), calls: ri.calls, tris: ri.triangles, bugs: G.aliens.length, px: renderer.getPixelRatio().toFixed(2) };
    const P = W3.__perf3d; perfEl.textContent = P.fps + ' fps · sim ' + P.simMs + ' ms · render ' + P.renderCpuMs + ' ms · ' + P.calls + ' draws · ' + (P.tris / 1000).toFixed(0) + 'k tris · ' + P.bugs + ' bugs';
    PERF.ren = PERF.sim = 0; PERF.frames = 0; PERF.acc = 0;
  }
};
W3.__three = { THREE, scene, camera, renderer, CAM, AIM };

/* now hand over to the unmodified game loop */
const s = document.createElement('script'); s.src = 'js/11-main.js'; document.body.appendChild(s);

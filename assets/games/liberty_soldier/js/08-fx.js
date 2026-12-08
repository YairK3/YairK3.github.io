/* ===================== fx: dynamic lighting, bloom, soft particles, atmosphere, post-processing ===================== */
/*
  Each frame (graphics "high"):
  1. the world is drawn normally (09-render.js),
  2. renderLighting() paints a half-resolution light map (dusk ambient + additive light sprites) and a
     quarter-resolution glow map (only emissive things: fire, muzzle flashes, lava, eyes ...),
  3. the light map is multiplied over the scene and the glow map added on top (cheap bloom),
  4. fog, drifting dust, colour grading, film grain and impact flashes finish the frame.
*/
const FX = { light: null, lctx: null, glow: null, gctx: null, lk: 0.5, gk: 0.25, lightSprites: {}, softSprites: {}, colorInfo: {},
  soft: null, fire: null, cone: null, cloud: null, grainPat: null, grade: null, clouds: null, motes: null, autoLow: false, ready: false };
const AMBIENT = 'rgb(146,138,166)'; // dusk: everything outside a light is darkened and cooled
function fxOn() { return SAVE.gfx !== 'low' && !FX.autoLow; }

/* short-lived lights from events (muzzle flashes, explosions) */
const LIGHTS = [];
for (let i = 0; i < 64; i++) LIGHTS.push({ life: 0, max: 1, x: 0, y: 0, r: 0, col: '255,255,255', a: 1 });
let lightIdx = 0;
function addLight(x, y, r, col, life, a) {
  const L = LIGHTS[lightIdx]; lightIdx = (lightIdx + 1) % LIGHTS.length;
  L.x = x; L.y = y; L.r = r; L.col = col; L.life = L.max = life; L.a = a == null ? 1 : a;
}

function fxCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function buildFxSprites() {
  if (FX.ready) return;
  FX.ready = true;
  // soft white disc used for particles and smoke
  FX.soft = fxCanvas(64, 64);
  { const g = FX.soft.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  // fireball: white-hot core fading to orange and red
  FX.fire = fxCanvas(128, 128);
  { const g = FX.fire.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.2, 'rgba(255,230,150,.95)'); gr.addColorStop(0.45, 'rgba(255,140,40,.7)');
    gr.addColorStop(0.75, 'rgba(200,50,10,.25)'); gr.addColorStop(1, 'rgba(120,20,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  // flashlight cone pointing right from (0,128), soft edges built from stacked wedges
  FX.cone = fxCanvas(512, 256);
  { const g = FX.cone.getContext('2d');
    for (let i = 0; i < 8; i++) {
      const half = 0.2 + i * 0.045, gr = g.createRadialGradient(0, 128, 0, 0, 128, 512);
      gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(0.55, 'rgba(255,255,255,.09)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 128); g.lineTo(512 * Math.cos(half), 128 - 512 * Math.sin(half)); g.lineTo(512 * Math.cos(half), 128 + 512 * Math.sin(half)); g.closePath(); g.fill();
    } }
  // fog cloud: lumpy soft blob
  FX.cloud = fxCanvas(256, 256);
  { const g = FX.cloud.getContext('2d'), r = mulberry32(5);
    for (let i = 0; i < 14; i++) {
      const x = 128 + (r() - 0.5) * 120, y = 128 + (r() - 0.5) * 90, s = 50 + r() * 60, gr = g.createRadialGradient(x, y, 0, x, y, s);
      gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    } }
  // film grain
  { const n = fxCanvas(128, 128), g = n.getContext('2d'), id = g.createImageData(128, 128);
    for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    g.putImageData(id, 0, 0); FX.grainPat = ctx.createPattern(n, 'repeat'); }
  buildCraterStamps();
  // drifting fog banks and dust motes (purely visual)
  const r = mulberry32(17);
  FX.clouds = []; for (let i = 0; i < 30; i++) FX.clouds.push({ x: r() * 3600, y: r() * 3600, s: 320 + r() * 380, a: 0.07 + r() * 0.08, v: 6 + r() * 10 });
  FX.motes = []; for (let i = 0; i < 110; i++) FX.motes.push({ x: r(), y: r(), s: 0.8 + r() * 1.8, a: 0.2 + r() * 0.35, d: 0.6 + r() * 0.9, ph: r() * TAU });
}
function fxResize() {
  buildFxSprites();
  FX.light = fxCanvas(VW * FX.lk, VH * FX.lk); FX.lctx = FX.light.getContext('2d');
  FX.glow = fxCanvas(VW * FX.gk, VH * FX.gk); FX.gctx = FX.glow.getContext('2d');
  FX.gradePal = null; // rebuilt with the biome's colours on the next lighting pass
  FX.grade = ctx.createLinearGradient(0, 0, VW, VH);
  FX.grade.addColorStop(0, 'rgba(40,110,160,1)'); FX.grade.addColorStop(1, 'rgba(235,120,45,1)');
}

/* colour helpers (cached per colour string) */
function colorInfo(col) {
  let ci = FX.colorInfo[col];
  if (ci) return ci;
  const c = fxCanvas(1, 1), g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = col; g.fillRect(0, 0, 1, 1);
  const d = g.getImageData(0, 0, 1, 1).data, mx = Math.max(d[0], d[1], d[2]), mn = Math.min(d[0], d[1], d[2]);
  ci = { add: mx >= 225 && (mx - mn > 40 || mx >= 250) }; // bright, saturated or white -> additive glow
  return (FX.colorInfo[col] = ci);
}
function softSprite(col) { // soft disc tinted with a colour (keeps the colour's own alpha)
  let s = FX.softSprites[col];
  if (s) return s;
  s = fxCanvas(64, 64); const g = s.getContext('2d');
  g.drawImage(FX.soft, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 64, 64);
  return (FX.softSprites[col] = s);
}
function lightSprite(rgb) {
  let s = FX.lightSprites[rgb];
  if (s) return s;
  s = fxCanvas(128, 128); const g = s.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.25, 'rgba(' + rgb + ',.62)'); gr.addColorStop(0.6, 'rgba(' + rgb + ',.18)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return (FX.lightSprites[rgb] = s);
}

/* ambient colour: the biome's, darkened slowly as the mission clock runs (dusk), blue in an ion storm, warmer on hot planets. Cached per 2% step. */
const AMB_CACHE = {};
function ambientNow(pal) {
  const base = (pal.ambient || AMBIENT).match(/\d+/g).map(Number);
  const dusk = G.clock != null && typeof MISSION_LIMIT !== 'undefined' ? Math.round(clamp(G.clock / MISSION_LIMIT, 0, 1) * 50) : 0; // 0..50 → up to −28%
  const hz = G.hz ? (G.hz.k === 'ion' && G.hz.on > 0 ? 'i' : G.hz.k === 'heat' ? 'h' : '') : '';
  const key = pal.name + dusk + hz;
  if (AMB_CACHE[key]) return AMB_CACHE[key];
  let [r, g, b] = base; const k = 1 - dusk / 50 * 0.28; r *= k; g *= k; b *= k;
  if (hz === 'i') { r = r * 0.6 + 110 * 0.4 * 0.6; g = g * 0.6 + 125 * 0.4 * 0.6; b = b * 0.6 + 190 * 0.4 * 0.6; }
  if (hz === 'h') { r = Math.min(255, r + 14); b *= 0.9; }
  return (AMB_CACHE[key] = 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')');
}
/* ---------- light + glow maps ---------- */
function renderLighting(w, sx, sy, vis, dt) {
  if (!FX.light) fxResize();
  const lg = FX.lctx, gg = FX.gctx, p = G.player, cx = G.cam.x, cy = G.cam.y;
  const setT = (g, k) => g.setTransform(SCALE * k, 0, 0, SCALE * k, (VW / 2 + sx - cx * SCALE) * k, (VH / 2 + sy - cy * SCALE) * k);
  lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1;
  if (FX.gradePal !== w.pal) { FX.gradePal = w.pal; FX.grade = ctx.createLinearGradient(0, 0, VW, VH); FX.grade.addColorStop(0, w.pal.grade[0]); FX.grade.addColorStop(0.55, w.pal.grade[1]); FX.grade.addColorStop(1, w.pal.grade[2]); }
  lg.fillStyle = ambientNow(w.pal); lg.fillRect(0, 0, FX.light.width, FX.light.height);
  if (G.hz && G.hz.k === 'ion' && G.hz.on > 0 && G.flash > 0.05) { lg.fillStyle = 'rgba(180,200,255,' + Math.min(0.6, G.flash * 3) + ')'; lg.globalCompositeOperation = 'lighter'; lg.fillRect(0, 0, FX.light.width, FX.light.height); lg.globalCompositeOperation = 'source-over'; } // lightning lights the ground
  gg.setTransform(1, 0, 0, 1, 0, 0); gg.globalCompositeOperation = 'source-over'; gg.globalAlpha = 1;
  gg.clearRect(0, 0, FX.glow.width, FX.glow.height);
  setT(lg, FX.lk); setT(gg, FX.gk);
  lg.globalCompositeOperation = 'lighter'; gg.globalCompositeOperation = 'lighter';
  const L = (x, y, r, rgb, a) => { if (!vis(x, y, r)) return; lg.globalAlpha = Math.min(1, a); lg.drawImage(lightSprite(rgb), x - r, y - r, r * 2, r * 2); };
  const E = (x, y, r, rgb, a) => { if (!vis(x, y, r)) return; gg.globalAlpha = Math.min(1, a); gg.drawImage(lightSprite(rgb), x - r, y - r, r * 2, r * 2); };
  const t = G.t;

  // the soldier: flashlight cone + a warm fill around them
  if (p.dropT > 0 && p.dropT < 1.1) { const f = p.dropT / 1.1, h = f * POD_H, px = p.x - Math.sin(POD_TILT) * h; L(px, p.y - h, 80 + (1 - f) * 180, '255,170,80', 0.9); E(px, p.y - h, 40, '255,190,110', 0.9); }
  if (p.dropT > 0 && p.reinforce) { L(p.x, p.y, 160, '90,170,255', 0.8); gg.globalAlpha = 1; gg.strokeStyle = 'rgba(90,170,255,.5)'; gg.lineWidth = 18 / SCALE; gg.beginPath(); gg.moveTo(p.x, p.y); gg.lineTo(p.x, cy - VH / 2 / SCALE - 60); gg.stroke(); }
  if (!p.dead && p.dropT <= 0 && !(G.shuttle && G.shuttle.state === 'leave')) {
    L(p.x, p.y, 430, '150,140,130', 0.35);
    L(p.x, p.y, 210, '255,225,190', 0.6);
    lg.save(); lg.translate(p.x, p.y); lg.rotate(p.ang); lg.globalAlpha = 0.95;
    lg.drawImage(FX.cone, 0, -260, 560, 520); lg.restore();
    E(p.x + Math.cos(p.ang) * 6, p.y + Math.sin(p.ang) * 6, 14, '120,240,255', 0.8); // helmet visor
    if (G.menu.ready) E(p.x + Math.cos(p.ang - 1) * 12, p.y + Math.sin(p.ang - 1) * 12, 26, catRgb(G.menu.ready), 1); // beacon in hand
    const ld = aimPoint(700); L(ld.x, ld.y, 26, '255,60,40', 0.5); E(ld.x, ld.y, 8, '255,70,50', 0.9); // laser dot
  }
  // event lights (muzzle flashes, explosions)
  for (const l of LIGHTS) {
    if (l.life <= 0) continue;
    l.life -= dt;
    const f = Math.max(0, l.life / l.max);
    L(l.x, l.y, l.r, l.col, l.a * f); E(l.x, l.y, l.r * 0.5, l.col, l.a * f * 0.8);
  }
  // lava cracks glow on the ground around them
  lg.lineCap = gg.lineCap = 'round'; lg.lineJoin = gg.lineJoin = 'round';
  for (const cr of w.cracks) {
    if (!vis(cr.x, cr.y, cr.r + 60)) continue;
    const pulse = 0.8 + 0.2 * Math.sin(t * 2 + cr.ph);
    const path = (g) => { g.beginPath(); for (const l of cr.lines) { g.moveTo(l[0], l[1]); for (let k = 2; k < l.length; k += 2) g.lineTo(l[k], l[k + 1]); } };
    const cc = w.pal.crack;
    lg.globalAlpha = 1; lg.strokeStyle = 'rgba(' + cc + ',' + 0.16 * pulse + ')'; lg.lineWidth = 90; path(lg); lg.stroke();
    lg.strokeStyle = 'rgba(' + cc + ',' + 0.3 * pulse + ')'; lg.lineWidth = 30; lg.stroke();
    gg.globalAlpha = 1; gg.strokeStyle = 'rgba(' + cc + ',' + 0.5 * pulse + ')'; gg.lineWidth = 10; path(gg); gg.stroke();
  }
  // hives: glowing bug-hole throats and pulsing spore stalks (cyan creep light only on creep worlds)
  for (const n of w.nests) {
    if (!vis(n.x, n.y, 260)) continue;
    if (w.pal.creep) L(n.x, n.y, n.creepR * 1.25, '90,200,220', n.dead ? 0.12 : 0.32);
    if (n.dead) continue;
    for (const h of n.holes) if (!h.dead) { const gl = 0.6 + 0.4 * Math.sin(t * 2 + h.rot); L(h.x, h.y, 80, '255,140,50', 0.45 * gl); E(h.x, h.y, 16, '255,150,60', 0.8 * gl); }
    for (const s of n.stalks) { const pu = 0.6 + 0.4 * Math.sin(t * 3 + s.ph); L(s.x, s.y - 14, 90, '170,255,80', 0.5 * pu); E(s.x, s.y - 14, 14, '190,255,100', pu); }
    if (w.pal.creep) for (const s of n.spores) E(n.x + s.x + Math.sin(t * 0.6 + s.ph) * 8, n.y + s.y + Math.cos(t * 0.5 + s.ph) * 6, 16, '120,255,235', 0.7);
  }
  if (w.deco && w.deco.kind === 'ash') {
    for (const e of w.deco.embers) E(e.x, e.y, 7, '255,120,40', 0.45 + 0.3 * Math.sin(t * 3 + e.ph));
    for (const rk of w.rocks) if (rk.det && vis(rk.x, rk.y, rk.r)) { L(rk.x - rk.r * 0.1, rk.y - rk.r * 0.15, rk.r * 1.3, '255,110,40', 0.18); E(rk.x - rk.r * 0.1, rk.y - rk.r * 0.15, rk.r * 0.45, '255,110,40', 0.3); }
  }
  if (w.scars) for (let i = w.scars.length - 1; i >= 0; i--) { // fresh craters glow as they cool
    const s = w.scars[i]; if (s.t0 == null) continue; const age = t - s.t0; if (age > 2.5 || age < 0) break;
    if (s.k === 4) { const f = 1 - age / 2.5; L(s.x, s.y, s.r * 1.8, '255,110,30', 0.4 * f); E(s.x, s.y, s.r * 0.7, '255,120,40', 0.55 * f * f); }
  }
  for (const pl of w.pools) { L(pl.x, pl.y, pl.r * 3.2, w.pal.pool[3], 0.45); E(pl.x, pl.y, pl.r * 1.3, w.pal.pool[3], 0.5); }
  for (const m of w.maws) { L(m.x, m.y, m.r * 3, '255,50,80', 0.3); E(m.x, m.y, m.r * 0.9, '255,60,90', 0.4); }
  // objectives
  for (const tm of w.terminals) {
    const col = tm.done ? '80,230,150' : tm.unlocked ? '80,190,255' : '255,210,80';
    L(tm.x, tm.y, 170, col, tm.inside ? 0.7 : 0.45); E(tm.x - 11, tm.y + 15, 14, col, 0.8);
    E(tm.x + 33, tm.y - 28, 7, tm.done ? '90,255,150' : '255,60,40', tm.done || Math.sin(t * 5) > 0 ? 0.9 : 0.1);
    if (tm.done) { gg.globalAlpha = 1; gg.strokeStyle = 'rgba(120,255,170,.35)'; gg.lineWidth = 8 / SCALE; gg.beginPath(); gg.moveTo(tm.x + 12, tm.y - 10); gg.lineTo(tm.x + 12, cy - VH / 2 / SCALE - 60); gg.stroke(); }
  }
  { const e = w.extract; if (G.phase === 'exfil') for (let k = 0; k < 6; k += 1.5) { const a = (k | 0) / 6 * TAU; L(e.x + Math.cos(a) * 88, e.y + Math.sin(a) * 88, 110, '255,240,200', 0.5); E(e.x + Math.cos(a) * 88, e.y + Math.sin(a) * 88, 8, '255,250,220', 1); }
    if (e.term) E(e.term.x, e.term.y - 2, 12, '255,210,80', G.phase === 'exfil' ? 0.9 : 0.2); }
  if (G.phase === 'exfil') L(w.extract.x, w.extract.y, 260, '255,210,80', 0.45 + 0.1 * Math.sin(t * 3));
  if (G.shuttle) { const sh = G.shuttle, lift = sh.h * 0.35, sc = 1 + sh.h / 1500;
    for (let sd = -1; sd <= 1; sd += 2) E(sh.x + 25 * sc, sh.y - lift + sd * 48 * sc, 34, '255,170,80', 1);
    if (sh.state !== 'leave') for (let k = 0; k < 2; k++) { const a = t * 1.4 + k * Math.PI; L(w.extract.x + Math.cos(a) * 70, w.extract.y + Math.sin(a) * 50, 120, '220,240,255', 0.7); } // landing lights sweep the pad
  }
  // aliens: glowing eyes and acid sacs
  for (const a of G.aliens) {
    if (a.emerge > 0 || !vis(a.x, a.y, 40)) continue;
    const hx = a.x + Math.cos(a.ang) * a.r * 1.1, hy = a.y + Math.sin(a.ang) * a.r * 1.1;
    E(hx, hy, a.type === 'brute' ? 16 : 10, '255,220,80', 0.75);
    if (a.type === 'spitter') { L(a.x, a.y, 70, '255,170,40', 0.35); E(a.x - Math.cos(a.ang) * a.r * 0.8, a.y - Math.sin(a.ang) * a.r * 0.8, 26, '255,178,30', 0.55); }
    if (a.stun > 0) L(a.x, a.y, 50, '120,200,255', 0.5);
    if (a.d.rear) E(a.x - Math.cos(a.ang) * a.r * 0.9, a.y - Math.sin(a.ang) * a.r * 0.9, 14, '255,150,50', 0.5 + 0.3 * Math.sin(G.t * 6 + a.leg)); // the weak spot glows
    if (a.burn > 0) L(a.x, a.y, 60, '255,130,40', 0.4);
  }
  // projectiles
  for (const b of BULLETS) {
    if (!b.on || !vis(b.x, b.y, 60)) continue;
    if (b.from === 1) { L(b.x, b.y, 55, '190,255,60', 0.5); E(b.x, b.y, 16, '200,255,80', 0.9); }
    else if (b.flame) { L(b.x, b.y, 70, '255,130,40', 0.22); E(b.x, b.y, 22, '255,150,60', 0.3); }
    else if (b.blast) { L(b.x, b.y, 90, '255,160,70', 0.6); E(b.x, b.y, 24, '255,180,90', 1); }
    else if (b.pierce) { L(b.x, b.y, 110, '140,220,255', 0.7); E(b.x, b.y, 30, '180,240,255', 1); }
    else E(b.x, b.y, 9, '255,220,140', 0.7);
  }
  // stratagem effects
  for (const g of G.gas) E(g.x, g.y, g.r * 0.9, '140,230,90', 0.18 * Math.min(1, g.life / 1.5));
  for (const f of G.fires) { const fl = 0.8 + 0.2 * Math.sin(t * 13 + f.x); L(f.x, f.y, f.r * 3.5, '255,120,40', 0.55 * fl * Math.min(1, f.life / 1.5)); E(f.x, f.y, f.r * 0.9, '255,150,60', 0.3 * fl); }
  for (const bm of G.booms) { const f = 1 - bm.t / bm.max; L(bm.x, bm.y, bm.r * 4, bm.color || '255,170,90', f * f * 1.2); E(bm.x, bm.y, bm.r * 1.5, bm.color || '255,190,110', f * f); }
  for (const s of G.strikes) if (s.warn) { const f = clamp(1 - s.t / 1.2, 0, 1); L(s.x, s.y, s.r * 1.6, '255,60,40', 0.25 + 0.35 * f); }
  for (const s of G.strikes) { // falling meteors and ordnance glow, and light the ground as they come in
    if (s.meteor && s.t < 0.9) { const k = s.t / 0.9; E(s.x - 260 * k, s.y - 420 * k, 30, '255,190,90', 1); L(s.x, s.y, 60 + 140 * (1 - k), '255,150,60', 0.5 * (1 - k)); }
    else if (!s.meteor && s.t > 0 && s.t < 0.3) { const k = s.t / 0.3; E(s.x + k * 95, s.y - k * 380, 14, '255,200,120', 0.8); }
  }
  for (const b of G.beacons) {
    const rgb = b.c.cat === 'strike' ? '255,80,60' : b.c.cat === 'supply' ? '255,210,80' : b.c.cat === 'defense' ? '120,255,110' : '90,190,255';
    const pu = b.landed ? 0.6 + 0.3 * Math.sin(t * 12) : 0.5;
    L(b.x, b.y, 150, rgb, pu); E(b.x, b.y, 20, rgb, 1);
    if (b.landed) { const top = cy - VH / 2 / SCALE - 60; gg.globalAlpha = 1; gg.strokeStyle = 'rgba(' + catRgb(b.c) + ',.5)'; gg.lineWidth = 18 / SCALE; gg.beginPath(); gg.moveTo(b.x, b.y); gg.lineTo(b.x, top); gg.stroke(); }
  }
  for (const L2 of G.lasers) { L(L2.x, L2.y, 300, '255,80,60', 1); L(L2.x, L2.y, 90, '255,240,230', 1); E(L2.x, L2.y, 70, '255,120,100', 1); }
  for (const b of G.beams) { const f = 1 - b.t / b.max; L(b.x, b.y, 220, '200,240,255', f); E(b.x, b.y, 60, '220,250,255', f); }
  for (const s of G.shields) L(s.x, s.y, s.r * 1.4, '120,200,255', 0.35);
  for (const b of G.breachEv) { const f = Math.min(1, b.t / 1.5); L(b.x, b.y, 220 * f, '255,120,30', 0.8); E(b.x, b.y, 40 * f, '255,150,50', 0.9); }
  for (const sm of w.samples) if (!sm.taken) E(sm.x, sm.y, 12, sm.rare ? '255,150,50' : '120,255,140', 0.8);
  for (const c of w.caches) if (!c.open) E(c.x + 6, c.y - 4, 10, '224,200,74', 0.7);
  if (w.tower && !w.tower.dead) { L(w.tower.x + 12, w.tower.y - 44, 160, '255,130,40', 0.6); E(w.tower.x + 12, w.tower.y - 44, 22, '255,150,60', 1); }
  for (const a of G.aliens) if (a.calling > 0) L(a.x, a.y, 120, '255,130,40', 0.6);
  for (const a of G.aliens) if (a.burn > 0) L(a.x, a.y, 90, '255,140,50', 0.45);
  for (const pu of G.puddles) L(pu.x, pu.y, pu.r * 2.2, '255,160,30', 0.4 * Math.min(1, pu.life));
  for (const l of G.lobs) { const f = l.t / l.flight; E(lerp(l.sx, l.tx, f), lerp(l.sy, l.ty, f) - Math.sin(f * Math.PI) * 140, 16, '255,180,40', 1); }
  for (const a of G.aliens) if (a.type === 'titan' && a.state >= 1) { const ca = Math.cos(a.beamA), sa = Math.sin(a.beamA);
    for (let k = 0; k <= (a.state === 2 ? 3 : 0); k++) { const x = a.x + ca * (a.r + k * 120), y = a.y + sa * (a.r + k * 120); L(x, y, 150, '255,170,40', 0.8); E(x, y, 40, '255,200,80', 0.9); } }
  for (const m of G.mines) if (m.arm <= 0 && Math.sin(m.blink * 4) > 0.3) E(m.x, m.y, 8, '255,60,40', 0.9);
  for (const tu of G.turrets) { L(tu.x, tu.y, 80, tu.type === 'mortar' ? '120,255,90' : '255,70,60', 0.35); E(tu.x, tu.y, 10, tu.type === 'mortar' ? '120,255,90' : '255,70,60', 0.9); }
  for (const pod of G.pods) if (!pod.landed) { const h = pod.fall * POD_H, px = pod.x - Math.sin(POD_TILT) * h; L(px, pod.y - h, 80 + (1 - pod.fall) * 160, '255,170,80', 0.9); E(px, pod.y - h, 40, '255,190,110', 0.9); }
  else if (pod.kind === 'weapon' || pod.kind === 'pack') L(pod.x, pod.y, 70, '90,190,255', 0.35);
  for (const n of G.nades) if (n.fuse < 0.5 && Math.sin(t * 40) > 0) E(n.x, n.y, 10, '255,255,90', 1);
  for (const j of G.jets) {
    const f = j.t / j.max, dist = -1400 + f * 2800, x = j.x + Math.cos(j.ang) * dist, y = j.y + Math.sin(j.ang) * dist;
    E(x - Math.cos(j.ang) * 42, y - Math.sin(j.ang) * 42, 34, '255,170,90', 1); L(x, y, 160, '255,200,150', 0.3);
  }
  lg.globalAlpha = 1; gg.globalAlpha = 1;
}
function bloomGlow() {
  const gw = FX.glow.width, gh = FX.glow.height;
  if (!FX.g2 || FX.g2.width !== Math.max(1, gw >> 1)) { FX.g2 = fxCanvas(gw >> 1, gh >> 1); FX.g4 = fxCanvas(gw >> 2, gh >> 2); }
  const c2 = FX.g2.getContext('2d'), c4 = FX.g4.getContext('2d');
  c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalCompositeOperation = 'copy'; c2.drawImage(FX.glow, 0, 0, FX.g2.width, FX.g2.height);
  c4.setTransform(1, 0, 0, 1, 0, 0); c4.globalCompositeOperation = 'copy'; c4.drawImage(FX.g2, 0, 0, FX.g4.width, FX.g4.height);
  c2.globalCompositeOperation = 'lighter'; c2.globalAlpha = 0.5; c2.drawImage(FX.g4, 0, 0, FX.g2.width, FX.g2.height); c2.globalAlpha = 1;
  const gg = FX.gctx; gg.setTransform(1, 0, 0, 1, 0, 0); gg.globalCompositeOperation = 'lighter'; gg.globalAlpha = 0.3; gg.imageSmoothingQuality = 'high';
  gg.drawImage(FX.g2, 0, 0, gw, gh); gg.globalAlpha = 1;
}
function compositeLighting() {
  if (SAVE.gfx !== 'low' && !FX.autoLow) bloomGlow(); // wide soft halo around bright things
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(FX.light, 0, 0, VW, VH);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.85; ctx.drawImage(FX.glow, 0, 0, VW, VH);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}

/* fog banks drift over the world, dust motes float in front of the camera */
function drawAtmosphere(sx, sy, dt) {
  const cx = G.cam.x, cy = G.cam.y;
  ctx.save(); ctx.translate(VW / 2 + sx, VH / 2 + sy); ctx.scale(SCALE, SCALE); ctx.translate(-cx, -cy);
  const hw = VW / 2 / SCALE + 700, hh = VH / 2 / SCALE + 700;
  for (const c of FX.clouds) {
    const x = ((c.x + G.t * c.v) % 4300) - 350;
    if (Math.abs(x - cx) > hw || Math.abs(c.y - cy) > hh) continue;
    ctx.globalAlpha = c.a; ctx.drawImage(FX.cloud, x - c.s, c.y - c.s * 0.7, c.s * 2, c.s * 1.4);
  }
  ctx.restore();
  // weather: spores drift up (hive), ash falls with the wind (ash), snow falls fast in gusts (frost)
  const pal = G.world.pal, wx = pal.weather === 'snow' ? 70 + Math.sin(G.t * 0.7) * 60 : pal.weather === 'ash' ? 30 : 8, wy = pal.weather === 'spores' ? -14 : pal.weather === 'snow' ? 90 : 34;
  ctx.fillStyle = 'rgb(' + pal.mote + ')'; ctx.strokeStyle = 'rgb(' + pal.mote + ')'; ctx.lineCap = 'round';
  const lo = SAVE.gfx === 'low', n = pal.weather === 'snow' ? FX.motes.length : pal.weather === 'ash' ? (lo ? 55 : 90) : (lo ? 40 : 60);
  const go = ctx.globalCompositeOperation;
  for (let i = 0; i < n; i++) {
    const m = FX.motes[i % FX.motes.length], near = !lo && i % 2 === 0, dd = m.d * (near ? 1.8 : 1); // half the motes are a closer, bigger, faster layer
    const x = ((m.x * VW + (near ? 0.37 * VW : 0) - cx * SCALE * dd * 1.2 + G.t * wx * dd + Math.sin(G.t * 0.9 + m.ph) * 8) % VW + VW) % VW;
    const y = ((m.y * VH + (near ? 0.21 * VH : 0) - cy * SCALE * dd * 1.2 + G.t * wy * dd) % VH + VH) % VH;
    const a0 = m.a * (pal.weather === 'snow' ? 1.4 : 1) * (0.7 + 0.3 * Math.sin(G.t * 2 + m.ph)) * (near ? 0.55 : 1);
    const sz = m.s * (pal.weather === 'snow' ? 1.5 : pal.weather === 'spores' ? 1.8 : 1.1) * (near ? 2.4 : 1);
    ctx.globalAlpha = a0;
    if (pal.weather === 'snow') { const l = Math.hypot(wx, wy) || 1; ctx.lineWidth = sz * 0.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - wx / l * sz * 2.5, y - wy / l * sz * 2.5); ctx.stroke(); } // streaks along the wind
    else if (pal.weather === 'spores') { ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.arc(x + Math.sin(G.t * 1.3 + m.ph) * (near ? 6 : 2), y, sz, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = go; }
    else if (i % 8 === 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,140,50,' + (0.5 + 0.5 * Math.sin(G.t * 9 + m.ph)) + ')'; ctx.fillRect(x, y, sz * 1.2, sz * 1.2); ctx.fillStyle = 'rgb(' + pal.mote + ')'; ctx.globalCompositeOperation = go; } // embers in the ash
    else ctx.fillRect(x, y, sz, sz);
  }
  ctx.globalAlpha = 1; ctx.lineCap = 'butt';
}
/* colour grade (teal shadows, warm highlights), grain, impact flash */
function postProcess(dt) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.32; ctx.fillStyle = FX.grade; ctx.fillRect(0, 0, VW, VH);
  const p = G.player;
  if (p && !p.dead && p.hp < 35) { const go = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = 0.15 + 0.35 * (1 - p.hp / 35); ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = go; } // low HP: colour drains away
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.045; ctx.save(); ctx.translate((Math.random() * 128) | 0, (Math.random() * 128) | 0);
  ctx.fillStyle = FX.grainPat; ctx.fillRect(-128, -128, VW + 128, VH + 128); ctx.restore();
  ctx.globalAlpha = 1;
}

/* ===================== call-in drama: beacon beams, drop pods, crater stamps, mission intro ===================== */
const POD_TILT = 0.31, POD_H = 650; // pods come in from the upper left (~18°) from 650 units up
function catRgb(c) {
  return c.cat === 'strike' ? '255,80,60' : c.cat === 'defense' ? '120,255,110' : c.cat === 'weapon' || c.cat === 'pack' ? '90,190,255'
    : c.cat === 'bonus' ? '255,150,40' : '255,210,80';
}
function buildCraterStamps() { // dark centre + radial scorch streaks, 3 sizes
  FX.craters = [64, 128, 256].map((S, bi) => {
    const c = fxCanvas(S, S), g = c.getContext('2d'), r = mulberry32(31 + bi), m = S / 2;
    const gr = g.createRadialGradient(m, m, 0, m, m, m);
    gr.addColorStop(0, 'rgba(12,8,6,.85)'); gr.addColorStop(0.35, 'rgba(25,18,12,.6)'); gr.addColorStop(0.7, 'rgba(30,22,16,.22)'); gr.addColorStop(1, 'rgba(30,22,16,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    const n = 10 + ((r() * 7) | 0);
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, len = m * (0.55 + r() * 0.45), w = 0.05 + r() * 0.08;
      g.fillStyle = 'rgba(15,10,8,' + (0.25 + r() * 0.35) + ')';
      g.beginPath(); g.moveTo(m + Math.cos(a - w) * m * 0.2, m + Math.sin(a - w) * m * 0.2); g.lineTo(m + Math.cos(a) * len, m + Math.sin(a) * len); g.lineTo(m + Math.cos(a + w) * m * 0.2, m + Math.sin(a + w) * m * 0.2); g.fill();
    }
    for (let i = 0; i < S; i++) { const a = r() * TAU, d = m * (0.3 + r() * 0.35); g.fillStyle = r() < 0.5 ? 'rgba(90,80,70,.5)' : 'rgba(10,8,6,.5)'; g.fillRect(m + Math.cos(a) * d, m + Math.sin(a) * d, 1.5, 1.5); }
    return c;
  });
}
function drawCrater(d) {
  const img = FX.craters[d.r < 40 ? 0 : d.r < 90 ? 1 : 2];
  ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot); ctx.globalAlpha = 0.9;
  ctx.drawImage(img, -d.r, -d.r, d.r * 2, d.r * 2); ctx.restore(); ctx.globalAlpha = 1;
}

/* the stratagem light column, from the beacon to the top of the screen */
function drawBeam(x, y, rgb, a) {
  const top = G.cam.y - VH / 2 / SCALE - 60;
  if (y < top) return;
  const H = y - top, pulse = 1 + 0.15 * Math.sin(G.t * 6 * TAU), k = 1 / SCALE;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const w = i === 0 ? 40 * k * pulse : i === 1 ? 10 * k * pulse : 2.5 * k, col = i === 2 ? '255,255,255' : rgb, al = (i === 0 ? 0.15 : i === 1 ? 0.8 : 0.95) * a;
    const gr = ctx.createLinearGradient(x, y, x, top);
    gr.addColorStop(0, 'rgba(' + col + ',' + al + ')'); gr.addColorStop(0.6, 'rgba(' + col + ',' + al * 0.55 + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = gr; ctx.fillRect(x - w / 2, top, w, H);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/* drop pods: a dark capsule falling at an angle with a fiery trail; shadow grows and sharpens */
function podBody(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(1, Math.sin(POD_TILT))); ctx.scale(s, s);
  ctx.fillStyle = '#1b1e23';
  for (let sd = -1; sd <= 1; sd += 2) { ctx.beginPath(); ctx.moveTo(-12, sd * 5); ctx.lineTo(-22, sd * 12); ctx.lineTo(-7, sd * 6); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#2a2f36'; ctx.beginPath(); ctx.ellipse(0, 0, 19, 7.5, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#454c56'; ctx.beginPath(); ctx.ellipse(2, -2.5, 13, 2.6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f2c230'; ctx.fillRect(-5, -7.2, 3.5, 14.4);
  ctx.fillStyle = '#ffcf8a'; ctx.beginPath(); ctx.arc(18, 0, 3, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawPod(x, y, fall, tint) {
  fall = clamp(fall, 0, 1);
  const k = 1 - fall, h = fall * POD_H, px = x - Math.sin(POD_TILT) * h, py = y - h;
  const sw = 10 + k * 22, shh = 8 + k * 16;
  ctx.globalAlpha = 0.15 + k * 0.45; ctx.drawImage(ART.hazeDark, x - sw, y - shh, sw * 2, shh * 2);
  if (k > 0.7) { ctx.globalAlpha = (k - 0.7) / 0.3 * 0.45; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x + 3, y + 4, 15, 11, 0, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
  if (fall <= 0) return;
  ctx.strokeStyle = 'rgba(' + tint + ',' + (0.4 + 0.4 * Math.sin(G.t * 20)) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 24, 0, TAU); ctx.stroke();
  const tx = -Math.sin(POD_TILT), ty = -1, L = 140 + fall * 180;
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const gr = ctx.createLinearGradient(px, py, px + tx * L, py + ty * L);
  gr.addColorStop(0, 'rgba(255,240,200,.9)'); gr.addColorStop(0.3, 'rgba(255,150,50,.55)'); gr.addColorStop(1, 'rgba(255,80,20,0)');
  ctx.strokeStyle = gr; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + tx * L, py + ty * L); ctx.stroke();
  ctx.lineWidth = 4; ctx.stroke();
  ctx.drawImage(lightSprite('255,170,80'), px - 45, py - 45, 90, 90);
  ctx.globalCompositeOperation = 'source-over';
  const ghosts = fall < 0.14 ? 3 : 0; // motion blur on the last moment
  for (let gi = ghosts; gi >= 0; gi--) { ctx.globalAlpha = gi ? 0.22 : 1; podBody(px + tx * gi * 22, py + ty * gi * 22, 1 + fall * 0.5); }
  ctx.globalAlpha = 1;
}
function podSparks(x, y, fall) {
  if (Math.random() > 0.7) return;
  const h = fall * POD_H, px = x - Math.sin(POD_TILT) * h, py = y - h;
  part(px, py, rand(-60, 60) - 80, rand(-60, 60) - 220, rand(0.2, 0.4), rand(1.5, 3), Math.random() < 0.5 ? '#ffd27a' : '#ff9a3a', 0.9);
}
/* landed pods stay as props (open hatch for the soldier's pod, open petals for supply/weapon pods) */
const POD_PROPS = [];
for (let i = 0; i < 24; i++) POD_PROPS.push({ on: false, x: 0, y: 0, rot: 0, kind: 'hatch' });
let podPropIdx = 0;
function addPodProp(x, y, kind) { const pr = POD_PROPS[podPropIdx]; podPropIdx = (podPropIdx + 1) % POD_PROPS.length; pr.on = true; pr.x = x; pr.y = y; pr.kind = kind; pr.rot = Math.random() * TAU; }
function drawPodProp(pr) {
  ctx.save(); ctx.translate(pr.x, pr.y);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(3, 4, 18, 15, 0, 0, TAU); ctx.fill();
  if (pr.kind === 'petal') {
    for (let k = 0; k < 4; k++) {
      const a = pr.rot + k * Math.PI / 2;
      ctx.save(); ctx.rotate(a); ctx.fillStyle = '#3a4048'; ctx.beginPath(); ctx.moveTo(8, -7); ctx.lineTo(24, 0); ctx.lineTo(8, 7); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#f2c230'; ctx.fillRect(12, -1, 6, 2); ctx.restore();
    }
    ctx.fillStyle = '#2a2f36'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill(); ctx.fillStyle = '#121417'; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, TAU); ctx.fill();
  } else {
    ctx.fillStyle = '#2a2f36'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#121417'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill();
    ctx.save(); ctx.rotate(pr.rot); ctx.translate(13, -4); ctx.rotate(0.6); ctx.fillStyle = '#3a4048'; ctx.fillRect(-7, -5, 14, 10); ctx.fillStyle = '#f2c230'; ctx.fillRect(-7, -1, 14, 2); ctx.restore();
  }
  ctx.restore();
}

/* mission intro: fade from black, ship and planet name, then the drop */
function drawIntro(dt) {
  const I = G.intro; if (!I) return;
  I.t += dt; const t = I.t;
  const black = clamp(1 - t / 1.2, 0, 1);
  if (black > 0) { ctx.fillStyle = 'rgba(0,0,0,' + black + ')'; ctx.fillRect(0, 0, VW, VH); }
  const a = t < 0.4 ? t / 0.4 : t < 2.4 ? 1 : clamp(1 - (t - 2.4) / 0.6, 0, 1);
  if (a > 0) {
    ctx.globalAlpha = a; ctx.textAlign = 'center';
    ctx.font = '600 ' + Math.round(clamp(VW / 45, 12, 20)) + 'px "Barlow Condensed", sans-serif'; ctx.fillStyle = '#ffd23c';
    ctx.fillText(SHIP_NAME.toUpperCase() + '  →  ' + G.world.name.toUpperCase(), VW / 2, VH * 0.28);
    ctx.font = '700 ' + Math.round(clamp(VW / 15, 30, 72)) + 'px "Barlow Condensed", sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText(G.world.name.toUpperCase(), VW / 2, VH * 0.28 + clamp(VW / 15, 30, 72));
    ctx.font = '600 ' + Math.round(clamp(VW / 60, 11, 15)) + 'px "Barlow Condensed", sans-serif'; ctx.fillStyle = '#aab4c0';
    ctx.fillText('MISSION ' + G.level + ' · LIBERTY COMMAND' + (G.world.hazard ? ' · HAZARD: ' + HAZARDS[G.world.hazard].name.toUpperCase() : ''), VW / 2, VH * 0.28 + clamp(VW / 15, 30, 72) + 26);
    ctx.globalAlpha = 1;
  }
  if (t > 3.2) G.intro = null;
}

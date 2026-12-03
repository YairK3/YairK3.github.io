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
  // drifting fog banks and dust motes (purely visual)
  const r = mulberry32(17);
  FX.clouds = []; for (let i = 0; i < 30; i++) FX.clouds.push({ x: r() * 3600, y: r() * 3600, s: 320 + r() * 380, a: 0.07 + r() * 0.08, v: 6 + r() * 10 });
  FX.motes = []; for (let i = 0; i < 70; i++) FX.motes.push({ x: r(), y: r(), s: 0.8 + r() * 1.8, a: 0.2 + r() * 0.35, d: 0.6 + r() * 0.9, ph: r() * TAU });
}
function fxResize() {
  buildFxSprites();
  FX.light = fxCanvas(VW * FX.lk, VH * FX.lk); FX.lctx = FX.light.getContext('2d');
  FX.glow = fxCanvas(VW * FX.gk, VH * FX.gk); FX.gctx = FX.glow.getContext('2d');
  FX.grade = ctx.createLinearGradient(0, 0, VW, VH);
  FX.grade.addColorStop(0, 'rgba(40,110,160,1)'); FX.grade.addColorStop(0.55, 'rgba(120,110,120,1)'); FX.grade.addColorStop(1, 'rgba(235,120,45,1)');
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

/* ---------- light + glow maps ---------- */
function renderLighting(w, sx, sy, vis, dt) {
  if (!FX.light) fxResize();
  const lg = FX.lctx, gg = FX.gctx, p = G.player, cx = G.cam.x, cy = G.cam.y;
  const setT = (g, k) => g.setTransform(SCALE * k, 0, 0, SCALE * k, (VW / 2 + sx - cx * SCALE) * k, (VH / 2 + sy - cy * SCALE) * k);
  lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1;
  lg.fillStyle = AMBIENT; lg.fillRect(0, 0, FX.light.width, FX.light.height);
  gg.setTransform(1, 0, 0, 1, 0, 0); gg.globalCompositeOperation = 'source-over'; gg.globalAlpha = 1;
  gg.clearRect(0, 0, FX.glow.width, FX.glow.height);
  setT(lg, FX.lk); setT(gg, FX.gk);
  lg.globalCompositeOperation = 'lighter'; gg.globalCompositeOperation = 'lighter';
  const L = (x, y, r, rgb, a) => { if (!vis(x, y, r)) return; lg.globalAlpha = Math.min(1, a); lg.drawImage(lightSprite(rgb), x - r, y - r, r * 2, r * 2); };
  const E = (x, y, r, rgb, a) => { if (!vis(x, y, r)) return; gg.globalAlpha = Math.min(1, a); gg.drawImage(lightSprite(rgb), x - r, y - r, r * 2, r * 2); };
  const t = G.t;

  // the soldier: flashlight cone + a warm fill around them
  if (!p.dead && p.dropT <= 0 && !(G.shuttle && G.shuttle.state === 'leave')) {
    L(p.x, p.y, 430, '150,140,130', 0.35);
    L(p.x, p.y, 210, '255,225,190', 0.6);
    lg.save(); lg.translate(p.x, p.y); lg.rotate(p.ang); lg.globalAlpha = 0.95;
    lg.drawImage(FX.cone, 0, -260, 560, 520); lg.restore();
    E(p.x + Math.cos(p.ang) * 6, p.y + Math.sin(p.ang) * 6, 14, '120,240,255', 0.8); // helmet visor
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
    lg.globalAlpha = 1; lg.strokeStyle = 'rgba(255,110,40,' + 0.16 * pulse + ')'; lg.lineWidth = 90; path(lg); lg.stroke();
    lg.strokeStyle = 'rgba(255,130,50,' + 0.3 * pulse + ')'; lg.lineWidth = 30; lg.stroke();
    gg.globalAlpha = 1; gg.strokeStyle = 'rgba(255,120,40,' + 0.5 * pulse + ')'; gg.lineWidth = 10; path(gg); gg.stroke();
  }
  // hives: cyan creep light, glowing holes and spores
  for (const n of w.nests) {
    if (!vis(n.x, n.y, n.creepR + 80)) continue;
    L(n.x, n.y, n.creepR * 1.25, '90,200,220', n.dead ? 0.12 : 0.32);
    if (n.dead) continue;
    const R = n.r * 1.45, glow = 0.6 + 0.4 * Math.sin(n.pulse * 1.5);
    for (let k = 0; k < 3; k++) {
      const a = n.rot + 0.6 + k * 2.1, d = R * (0.45 + (k % 2) * 0.15);
      L(n.x + Math.cos(a) * d, n.y + Math.sin(a) * d, 90, '255,140,50', 0.5 * glow);
      E(n.x + Math.cos(a) * d, n.y + Math.sin(a) * d, 26, '255,150,60', 0.9 * glow);
    }
    for (const s of n.spores) E(n.x + s.x + Math.sin(t * 0.6 + s.ph) * 8, n.y + s.y + Math.cos(t * 0.5 + s.ph) * 6, 16, '120,255,235', 0.7);
  }
  for (const pl of w.pools) { L(pl.x, pl.y, pl.r * 3.2, '130,255,70', 0.45); E(pl.x, pl.y, pl.r * 1.3, '150,255,90', 0.5); }
  for (const m of w.maws) { L(m.x, m.y, m.r * 3, '255,50,80', 0.3); E(m.x, m.y, m.r * 0.9, '255,60,90', 0.4); }
  // objectives
  for (const tm of w.terminals) { const col = tm.done ? '80,230,150' : '80,190,255'; L(tm.x, tm.y, 170, col, tm.inside ? 0.75 : 0.45); E(tm.x, tm.y - 3, 22, col, 0.8); }
  if (G.phase === 'exfil') L(w.extract.x, w.extract.y, 260, '255,210,80', 0.45 + 0.1 * Math.sin(t * 3));
  if (G.shuttle) { const e = w.extract; L(e.x, e.y, 320, '200,230,255', 0.6); E(e.x - 64, e.y + 18, 30, '140,210,255', 0.9); E(e.x + 64, e.y + 18, 30, '140,210,255', 0.9); }
  // aliens: glowing eyes and acid sacs
  for (const a of G.aliens) {
    if (a.emerge > 0 || !vis(a.x, a.y, 40)) continue;
    const hx = a.x + Math.cos(a.ang) * a.r * 1.1, hy = a.y + Math.sin(a.ang) * a.r * 1.1;
    E(hx, hy, a.type === 'brute' ? 16 : 10, '255,220,80', 0.75);
    if (a.type === 'spitter') { L(a.x, a.y, 70, '140,255,70', 0.35); E(a.x - Math.cos(a.ang) * a.r * 0.8, a.y - Math.sin(a.ang) * a.r * 0.8, 26, '150,255,80', 0.55); }
    if (a.stun > 0) L(a.x, a.y, 50, '120,200,255', 0.5);
  }
  // projectiles
  for (const b of BULLETS) {
    if (!b.on || !vis(b.x, b.y, 60)) continue;
    if (b.from === 1) { L(b.x, b.y, 55, '140,255,60', 0.5); E(b.x, b.y, 16, '160,255,80', 0.9); }
    else if (b.flame) { L(b.x, b.y, 70, '255,130,40', 0.22); E(b.x, b.y, 22, '255,150,60', 0.3); }
    else if (b.blast) { L(b.x, b.y, 90, '255,160,70', 0.6); E(b.x, b.y, 24, '255,180,90', 1); }
    else if (b.pierce) { L(b.x, b.y, 110, '140,220,255', 0.7); E(b.x, b.y, 30, '180,240,255', 1); }
    else E(b.x, b.y, 9, '255,220,140', 0.7);
  }
  // stratagem effects
  for (const f of G.fires) { const fl = 0.8 + 0.2 * Math.sin(t * 13 + f.x); L(f.x, f.y, f.r * 4, '255,120,40', 0.75 * fl * Math.min(1, f.life / 1.5)); E(f.x, f.y, f.r * 1.2, '255,150,60', 0.6 * fl); }
  for (const bm of G.booms) { const f = 1 - bm.t / bm.max; L(bm.x, bm.y, bm.r * 4, bm.color || '255,170,90', f * f * 1.2); E(bm.x, bm.y, bm.r * 1.5, bm.color || '255,190,110', f * f); }
  for (const s of G.strikes) if (s.warn) { const f = clamp(1 - s.t / 1.2, 0, 1); L(s.x, s.y, s.r * 1.6, '255,60,40', 0.25 + 0.35 * f); }
  for (const b of G.beacons) {
    const rgb = b.c.cat === 'strike' ? '255,80,60' : b.c.cat === 'supply' ? '255,210,80' : b.c.cat === 'defense' ? '120,255,110' : '90,190,255';
    const pu = b.landed ? 0.6 + 0.3 * Math.sin(t * 12) : 0.5;
    L(b.x, b.y, 150, rgb, pu); E(b.x, b.y, 20, rgb, 1);
  }
  for (const L2 of G.lasers) { L(L2.x, L2.y, 300, '255,80,60', 1); L(L2.x, L2.y, 90, '255,240,230', 1); E(L2.x, L2.y, 70, '255,120,100', 1); }
  for (const b of G.beams) { const f = 1 - b.t / b.max; L(b.x, b.y, 220, '200,240,255', f); E(b.x, b.y, 60, '220,250,255', f); }
  for (const s of G.shields) L(s.x, s.y, s.r * 1.4, '120,200,255', 0.35);
  for (const m of G.mines) if (m.arm <= 0 && Math.sin(m.blink * 4) > 0.3) E(m.x, m.y, 8, '255,60,40', 0.9);
  for (const tu of G.turrets) { L(tu.x, tu.y, 80, tu.type === 'mortar' ? '120,255,90' : '255,70,60', 0.35); E(tu.x, tu.y, 10, tu.type === 'mortar' ? '120,255,90' : '255,70,60', 0.9); }
  for (const pod of G.pods) if (!pod.landed) { L(pod.x, pod.y, 120, '255,170,80', 0.5 * (1 - pod.fall)); }
  else if (pod.kind === 'weapon') L(pod.x, pod.y, 70, '90,190,255', 0.35);
  for (const n of G.nades) if (n.fuse < 0.5 && Math.sin(t * 40) > 0) E(n.x, n.y, 10, '255,255,90', 1);
  for (const j of G.jets) {
    const f = j.t / j.max, dist = -1400 + f * 2800, x = j.x + Math.cos(j.ang) * dist, y = j.y + Math.sin(j.ang) * dist;
    E(x - Math.cos(j.ang) * 42, y - Math.sin(j.ang) * 42, 34, '255,170,90', 1); L(x, y, 160, '255,200,150', 0.3);
  }
  lg.globalAlpha = 1; gg.globalAlpha = 1;
}
function compositeLighting() {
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
  ctx.fillStyle = 'rgb(240,230,215)';
  for (const m of FX.motes) {
    const x = ((m.x * VW - cx * SCALE * m.d * 1.2 + G.t * 12 * m.d) % VW + VW) % VW;
    const y = ((m.y * VH - cy * SCALE * m.d * 1.2 + Math.sin(G.t * 0.7 + m.ph) * 10) % VH + VH) % VH;
    ctx.globalAlpha = m.a * (0.7 + 0.3 * Math.sin(G.t * 2 + m.ph));
    ctx.fillRect(x, y, m.s, m.s);
  }
  ctx.globalAlpha = 1;
}
/* colour grade (teal shadows, warm highlights), grain, impact flash */
function postProcess(dt) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.32; ctx.fillStyle = FX.grade; ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.045; ctx.save(); ctx.translate((Math.random() * 128) | 0, (Math.random() * 128) | 0);
  ctx.fillStyle = FX.grainPat; ctx.fillRect(-128, -128, VW + 128, VH + 128); ctx.restore();
  ctx.globalAlpha = 1;
}

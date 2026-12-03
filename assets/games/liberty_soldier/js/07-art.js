/* ===================== art: ground, craters, cracks, creep, nests, rocks, aliens, sentries, area effects ===================== */
/* Everything static is drawn once into offscreen canvases per planet (buildWorldArt); per-frame code only draws what is on screen. */
const ART = { world: null, groundPat: null, crater: null, hazeWarm: null, hazeDark: null };
const LIGHT_X = -0.6, LIGHT_Y = -0.8; // light comes from the top-left

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
function smoothBlob(g, cx, cy, R, radii) { // closed smooth shape through points at R*radii[i]
  const n = radii.length, px = [], py = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; px.push(cx + Math.cos(a) * R * radii[i]); py.push(cy + Math.sin(a) * R * radii[i]); }
  g.beginPath();
  g.moveTo((px[n - 1] + px[0]) / 2, (py[n - 1] + py[0]) / 2);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.quadraticCurveTo(px[i], py[i], (px[i] + px[j]) / 2, (py[i] + py[j]) / 2); }
  g.closePath();
}
function smoothLine(g, pts, ox, oy, k) { // open smooth curve through flat [x,y,...] points
  k = k || 1;
  g.moveTo(ox + pts[0] * k, oy + pts[1] * k);
  for (let i = 2; i < pts.length - 2; i += 2) g.quadraticCurveTo(ox + pts[i] * k, oy + pts[i + 1] * k, ox + (pts[i] + pts[i + 2]) / 2 * k, oy + (pts[i + 1] + pts[i + 3]) / 2 * k);
  g.lineTo(ox + pts[pts.length - 2] * k, oy + pts[pts.length - 1] * k);
}
function shade(dot) { // facet colour for a rock face, dot in [-1,1]
  const t = clamp(0.5 + dot * 0.5, 0, 1);
  const r = Math.round(lerp(62, 150, t)), g = Math.round(lerp(60, 146, t)), b = Math.round(lerp(58, 138, t));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function buildSprites() {
  if (ART.groundPat) return;
  // grey rock ground: mottled blobs, speckles, faint scratches
  const T = 512, gc = makeCanvas(T, T), g = gc.getContext('2d'), r = mulberry32(7);
  g.fillStyle = '#6b6966'; g.fillRect(0, 0, T, T);
  for (let i = 0; i < 1400; i++) {
    const x = r() * T, y = r() * T, s = 3 + r() * r() * 34;
    g.fillStyle = r() < 0.5 ? 'rgba(40,38,36,' + (0.03 + r() * 0.07) + ')' : 'rgba(160,156,148,' + (0.03 + r() * 0.06) + ')';
    for (let ox = -T; ox <= T; ox += T) for (let oy = -T; oy <= T; oy += T) { if (x + ox + s < 0 || x + ox - s > T || y + oy + s < 0 || y + oy - s > T) continue; g.beginPath(); g.arc(x + ox, y + oy, s, 0, TAU); g.fill(); }
  }
  for (let i = 0; i < 4000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(30,28,26,.35)' : 'rgba(190,186,178,.25)'; g.fillRect(r() * T, r() * T, 1 + r() * 1.5, 1 + r() * 1.5); }
  g.strokeStyle = 'rgba(40,38,36,.12)'; g.lineWidth = 1;
  for (let i = 0; i < 60; i++) { const x = r() * T, y = r() * T, a = r() * TAU, l = 10 + r() * 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  ART.groundPat = ctx.createPattern(gc, 'repeat');

  // crater: light jagged rim, dark bowl lit on the far (bottom-right) wall
  const C = 256, cc = makeCanvas(C, C), c = cc.getContext('2d'), cr = mulberry32(11);
  const rim = []; for (let i = 0; i < 30; i++) rim.push(0.93 + cr() * 0.12);
  smoothBlob(c, 128, 128, 118, rim); c.fillStyle = 'rgba(30,28,26,.25)'; c.fill();
  smoothBlob(c, 124, 124, 114, rim); c.fillStyle = '#958f86'; c.fill();
  c.strokeStyle = 'rgba(60,58,54,.45)'; c.lineWidth = 2; c.stroke();
  const bowl = c.createRadialGradient(112, 112, 6, 128, 128, 98);
  bowl.addColorStop(0, '#2c2a28'); bowl.addColorStop(0.65, '#3f3c39'); bowl.addColorStop(1, '#7f7b73');
  smoothBlob(c, 128, 128, 94, rim.map(v => v * 0.98)); c.fillStyle = bowl; c.fill();
  c.globalAlpha = 0.4; c.fillStyle = '#1e1c1b'; c.beginPath(); c.arc(116, 116, 80, Math.PI * 0.9, Math.PI * 1.75); c.arc(128, 128, 94, Math.PI * 1.75, Math.PI * 0.9, true); c.fill(); c.globalAlpha = 1;
  for (let i = 0; i < 40; i++) { const a = cr() * TAU, d = 100 + cr() * 18; c.fillStyle = cr() < 0.5 ? 'rgba(60,58,54,.5)' : 'rgba(200,196,188,.5)'; c.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2, 2); }
  ART.crater = cc;

  const blob = (rgb) => { const b = makeCanvas(128, 128), bg = b.getContext('2d'), gr = bg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); bg.fillStyle = gr; bg.fillRect(0, 0, 128, 128); return b; };
  ART.hazeWarm = blob('160,80,34'); ART.hazeDark = blob('22,20,18');
}

/* per-planet: creep canvases around nests, rock facet colours */
function buildWorldArt(w) {
  buildSprites();
  ART.world = w;
  const pal = w.pal;
  for (const n of w.nests) {
    const K = 1.25, R = n.creepR, S = (R * 1.1 + 20) * 2, cv2 = makeCanvas(S * K, S * K), g = cv2.getContext('2d'), rr = mulberry32((n.x * 7 + n.y) | 0);
    g.scale(K, K);
    const c = S / 2;
    smoothBlob(g, c, c, R + 8, n.creepEdge); g.fillStyle = 'rgba(108,58,140,.25)'; g.fill();
    smoothBlob(g, c, c, R, n.creepEdge);
    const gr = g.createRadialGradient(c, c, 20, c, c, R);
    gr.addColorStop(0, '#45205a'); gr.addColorStop(0.7, '#2f1440'); gr.addColorStop(1, '#22102e');
    g.fillStyle = gr; g.fill();
    g.save(); g.clip();
    for (let i = 0; i < 260; i++) { const a = rr() * TAU, d = rr() * R, s = 4 + rr() * 22; g.fillStyle = rr() < 0.5 ? 'rgba(90,40,120,.12)' : 'rgba(10,0,18,.15)'; g.beginPath(); g.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, s, 0, TAU); g.fill(); }
    for (let i = 0; i < 260; i++) { const a = rr() * TAU, d = rr() * R; g.fillStyle = 'rgba(150,110,190,.18)'; g.fillRect(c + Math.cos(a) * d, c + Math.sin(a) * d, 1.5, 1.5); }
    g.restore();
    smoothBlob(g, c, c, R, n.creepEdge); g.strokeStyle = pal.creepRim; g.lineWidth = 4; g.stroke();
    g.strokeStyle = 'rgba(160,100,200,.35)'; g.lineWidth = 1.5; g.stroke();
    // glowing veins
    g.lineCap = 'round';
    for (const v of n.veins) {
      g.beginPath(); smoothLine(g, v, c, c); g.strokeStyle = 'rgba(' + pal.vein + ',.12)'; g.lineWidth = 9; g.stroke();
      g.beginPath(); smoothLine(g, v, c, c); g.strokeStyle = 'rgba(' + pal.vein + ',.7)'; g.lineWidth = 2; g.stroke();
    }
    // egg clusters
    for (const e of n.eggs) {
      for (let k = 0; k < 3; k++) {
        const a = e.rot + k * 2.1, ex = c + e.x + Math.cos(a) * 7, ey = c + e.y + Math.sin(a) * 7;
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(ex + 2, ey + 3, 7, 9, a, 0, TAU); g.fill();
        const eg = g.createRadialGradient(ex - 2, ey - 3, 1, ex, ey, 9); eg.addColorStop(0, '#f0b888'); eg.addColorStop(1, '#9a5226');
        g.fillStyle = eg; g.beginPath(); g.ellipse(ex, ey, 6.5, 8.5, a, 0, TAU); g.fill();
      }
    }
    n.creepCv = cv2; n.creepS = S;
  }
  for (const rk of w.rocks) { // facet colours from the light direction
    const n = rk.out.length / 2; rk.faces = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, mx = (rk.out[i * 2] + rk.out[j * 2]) / 2, my = (rk.out[i * 2 + 1] + rk.out[j * 2 + 1]) / 2, ml = Math.hypot(mx, my) || 1;
      rk.faces.push(shade((mx / ml) * LIGHT_X + (my / ml) * LIGHT_Y));
    }
  }
}

/* ---------- ground layer: texture, haze, craters, cracks, pools, bones, maws, creep ---------- */
function drawGround(w, vis, L, T, R, B) {
  if (ART.world !== w) buildWorldArt(w);
  ctx.fillStyle = ART.groundPat;
  ctx.fillRect(Math.max(0, L), Math.max(0, T), Math.min(w.W, R) - Math.max(0, L), Math.min(w.H, B) - Math.max(0, T));
  for (const h of w.haze) {
    if (!vis(h.x, h.y, h.r)) continue;
    ctx.globalAlpha = h.a * (h.warm ? 1 : 0.8);
    ctx.drawImage(h.warm ? ART.hazeWarm : ART.hazeDark, h.x - h.r, h.y - h.r, h.r * 2, h.r * 2);
  }
  ctx.globalAlpha = 1;
  // pebbles
  ctx.fillStyle = '#4e4c49';
  for (const p of w.pebbles) { if (!vis(p.x, p.y, p.r)) continue; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.7, p.rot, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(170,166,158,.6)';
  for (const p of w.pebbles) { if (!vis(p.x, p.y, p.r)) continue; ctx.beginPath(); ctx.ellipse(p.x - p.r * 0.2, p.y - p.r * 0.25, p.r * 0.55, p.r * 0.35, p.rot, 0, TAU); ctx.fill(); }
  for (const c of w.craters) { if (!vis(c.x, c.y, c.r * 1.3)) continue; const s = c.r / 94 * 128; ctx.drawImage(ART.crater, c.x - s, c.y - s, s * 2, s * 2); }
  // glowing lava cracks
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const cr of w.cracks) {
    if (!vis(cr.x, cr.y, cr.r)) continue;
    const pulse = 0.75 + 0.25 * Math.sin(G.t * 2 + cr.ph);
    const pass = (width, style) => { ctx.strokeStyle = style; ctx.lineWidth = width; ctx.beginPath(); for (const l of cr.lines) { ctx.moveTo(l[0], l[1]); for (let k = 2; k < l.length; k += 2) ctx.lineTo(l[k], l[k + 1]); } ctx.stroke(); };
    pass(26, 'rgba(255,110,30,' + 0.08 * pulse + ')');
    pass(12, 'rgba(255,120,30,' + 0.22 * pulse + ')');
    pass(6, '#2e1608');
    pass(3.6, 'rgba(240,112,32,' + pulse + ')');
    pass(1.4, 'rgba(255,224,160,' + pulse + ')');
  }
  // bones
  for (const b of w.bones) if (vis(b.x, b.y, b.len)) drawBones(b);
  // acid pools
  for (const p of w.pools) {
    if (!vis(p.x, p.y, p.r * 1.5)) continue;
    smoothBlob(ctx, p.x, p.y, p.r * 1.35, p.edge); ctx.fillStyle = 'rgba(130,255,60,.16)'; ctx.fill();
    smoothBlob(ctx, p.x, p.y, p.r, p.edge); ctx.fillStyle = '#4fae1e'; ctx.fill();
    smoothBlob(ctx, p.x - p.r * 0.1, p.y - p.r * 0.1, p.r * 0.72, p.edge); ctx.fillStyle = '#86f03a'; ctx.fill();
    smoothBlob(ctx, p.x - p.r * 0.2, p.y - p.r * 0.25, p.r * 0.35, p.edge); ctx.fillStyle = 'rgba(220,255,160,.55)'; ctx.fill();
    for (let k = 0; k < 3; k++) {
      const t = (G.t * 0.7 + k * 0.33 + p.x * 0.001) % 1, a = k * 2.1 + p.y;
      ctx.strokeStyle = 'rgba(230,255,190,' + (1 - t) * 0.8 + ')'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * p.r * 0.4, p.y + Math.sin(a) * p.r * 0.35, 1.5 + t * 4, 0, TAU); ctx.stroke();
    }
  }
  for (const m of w.maws) if (vis(m.x, m.y, m.r * 3)) drawMaw(m);
  // hive creep (baked), with drifting spores on top
  for (const n of w.nests) {
    if (!vis(n.x, n.y, n.creepR + 20)) continue;
    ctx.globalAlpha = n.dead ? 0.55 : 1;
    ctx.drawImage(n.creepCv, n.x - n.creepS / 2, n.y - n.creepS / 2, n.creepS, n.creepS);
    ctx.globalAlpha = 1;
    if (n.dead) continue;
    for (const s of n.spores) {
      const x = n.x + s.x + Math.sin(G.t * 0.6 + s.ph) * 8, y = n.y + s.y + Math.cos(G.t * 0.5 + s.ph) * 6, a = G.t * 0.8 + s.ph;
      ctx.strokeStyle = 'rgba(120,255,235,.55)'; ctx.lineWidth = 1.2; ctx.beginPath();
      for (let k = 0; k < 4; k++) { const b = a + k * Math.PI / 2; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(b) * 6, y + Math.sin(b) * 6); }
      ctx.stroke();
      ctx.fillStyle = 'rgba(150,255,240,.9)';
      for (let k = 0; k < 4; k++) { const b = a + k * Math.PI / 2; ctx.beginPath(); ctx.arc(x + Math.cos(b) * 6, y + Math.sin(b) * 6, 1.8, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(120,255,235,.25)'; ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill();
    }
  }
}

function drawBones(b) {
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
  const n = Math.floor(b.len / 8), half = b.len / 2;
  const at = i => { const t = i / n, x = -half + t * b.len; return [x, Math.sin(t * Math.PI) * b.bend * b.len * 0.4]; };
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 3;
  ctx.fillStyle = '#d4cec0'; ctx.strokeStyle = '#d4cec0'; ctx.lineCap = 'round';
  for (let i = 2; i < n - 3; i += 2) { // ribs curving back
    const [x, y] = at(i), sz = 18 * Math.sin((i / n) * Math.PI) + 6;
    ctx.lineWidth = 1.6; ctx.beginPath();
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 4, y - sz * 0.7, x - 10, y - sz);
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 4, y + sz * 0.7, x - 10, y + sz); ctx.stroke();
  }
  for (let i = 0; i <= n; i++) { const [x, y] = at(i); ctx.beginPath(); ctx.arc(x, y, i > n - 3 ? 2 : 3, 0, TAU); ctx.fill(); }
  const [hx, hy] = at(n);
  ctx.beginPath(); ctx.ellipse(hx + 9, hy, 11, 8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a4642'; ctx.beginPath(); ctx.arc(hx + 12, hy - 3, 2.2, 0, TAU); ctx.arc(hx + 12, hy + 3, 2.2, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawMaw(m) {
  const R = m.r, s = R / 94 * 128 * 1.35;
  ctx.drawImage(ART.crater, m.x - s, m.y - s, s * 2, s * 2);
  // tentacles
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const a = m.ph + k * 2.2, wv = Math.sin(G.t * 1.6 + k + m.ph) * 0.5;
    const x0 = m.x + Math.cos(a) * R * 0.8, y0 = m.y + Math.sin(a) * R * 0.8;
    const x1 = m.x + Math.cos(a + wv) * R * 2.2, y1 = m.y + Math.sin(a + wv) * R * 2.2;
    const x2 = m.x + Math.cos(a - wv * 0.6 + 0.4) * R * 3, y2 = m.y + Math.sin(a - wv * 0.6 + 0.4) * R * 3;
    ctx.strokeStyle = '#8a1a36'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.stroke();
    ctx.strokeStyle = '#e04a72'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,160,190,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  ctx.fillStyle = '#5a0a1e'; ctx.beginPath(); ctx.arc(m.x, m.y, R, 0, TAU); ctx.fill();
  ctx.fillStyle = '#9c1834'; ctx.beginPath(); ctx.arc(m.x, m.y, R * 0.82, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c82a48'; ctx.beginPath(); ctx.arc(m.x - R * 0.08, m.y - R * 0.08, R * 0.6, 0, TAU); ctx.fill();
  const open = 0.9 + Math.sin(G.t * 2 + m.ph) * 0.1;
  ctx.fillStyle = '#f4ece0';
  for (let k = 0; k < 14; k++) { // teeth pointing inwards
    const a = (k / 14) * TAU + m.ph, a1 = a - 0.16, a2 = a + 0.16, ro = R * 0.84, ri = R * 0.5 * open;
    ctx.beginPath(); ctx.moveTo(m.x + Math.cos(a1) * ro, m.y + Math.sin(a1) * ro); ctx.lineTo(m.x + Math.cos(a2) * ro, m.y + Math.sin(a2) * ro); ctx.lineTo(m.x + Math.cos(a) * ri, m.y + Math.sin(a) * ri); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#120004'; ctx.beginPath(); ctx.arc(m.x, m.y, R * 0.3 * open, 0, TAU); ctx.fill();
}

/* ---------- hive nest dome ---------- */
function drawNest(n) {
  const R = n.r * 1.45 * (1 + Math.sin(n.pulse) * 0.02);
  if (n.dead) {
    ctx.fillStyle = 'rgba(20,6,26,.8)'; smoothBlob(ctx, n.x, n.y, R * 0.9, n.creepEdge.slice(0, 12)); ctx.fill();
    ctx.fillStyle = 'rgba(70,30,80,.7)'; ctx.beginPath(); ctx.arc(n.x - 8, n.y - 6, R * 0.4, 0, TAU); ctx.fill();
    return;
  }
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(n.x + R * 0.18, n.y + R * 0.22, R * 1.05, R, 0, 0, TAU); ctx.fill();
  // spikes
  ctx.fillStyle = '#c4a07a';
  for (let k = 0; k < 9; k++) {
    const a = n.rot + (k / 9) * TAU, a1 = a - 0.12, a2 = a + 0.12, L = R * (1.28 + (k % 3) * 0.08);
    ctx.beginPath(); ctx.moveTo(n.x + Math.cos(a1) * R * 0.92, n.y + Math.sin(a1) * R * 0.92); ctx.lineTo(n.x + Math.cos(a) * L, n.y + Math.sin(a) * L); ctx.lineTo(n.x + Math.cos(a2) * R * 0.92, n.y + Math.sin(a2) * R * 0.92); ctx.fill();
  }
  const g = ctx.createRadialGradient(n.x - R * 0.35, n.y - R * 0.4, R * 0.1, n.x, n.y, R);
  g.addColorStop(0, '#8e4ea2'); g.addColorStop(0.55, '#5c2a6c'); g.addColorStop(1, '#2c1236');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, R, 0, TAU); ctx.fill();
  // ridges
  ctx.strokeStyle = 'rgba(28,8,36,.55)'; ctx.lineWidth = 3;
  for (let k = 1; k <= 4; k++) { ctx.beginPath(); ctx.ellipse(n.x, n.y, R * (0.25 + k * 0.17), R * (0.18 + k * 0.17), n.rot, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(190,130,210,.18)'; ctx.lineWidth = 2;
  for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(n.x - 3, n.y - 3, R * (0.3 + k * 0.17), R * (0.22 + k * 0.17), n.rot, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke(); }
  // glowing holes
  const glow = 0.6 + 0.4 * Math.sin(n.pulse * 1.5);
  for (let k = 0; k < 3; k++) {
    const a = n.rot + 0.6 + k * 2.1, d = R * (0.45 + (k % 2) * 0.15), hx = n.x + Math.cos(a) * d, hy = n.y + Math.sin(a) * d, hr = R * (0.17 - k * 0.025);
    ctx.fillStyle = 'rgba(255,140,40,' + 0.25 * glow + ')'; ctx.beginPath(); ctx.arc(hx, hy, hr * 1.8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a0c22'; ctx.beginPath(); ctx.ellipse(hx, hy, hr * 1.25, hr, a, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,' + (130 + 60 * glow | 0) + ',50,1)'; ctx.beginPath(); ctx.ellipse(hx, hy, hr * 0.75, hr * 0.55, a, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#5ae0e0'; ctx.beginPath(); ctx.arc(n.x + Math.cos(n.rot + 3.6) * R * 0.55, n.y + Math.sin(n.rot + 3.6) * R * 0.55, R * 0.07, 0, TAU); ctx.fill();
  if (n.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(n.x, n.y, R, 0, TAU); ctx.fill(); }
  if (n.hp < n.max) bar(n.x, n.y - R - 22, 70, n.hp / n.max, '#c47aff');
}

/* ---------- angular boulders ---------- */
function drawRock(rk) {
  const o = rk.out, t = rk.top, n = o.length / 2;
  ctx.globalAlpha = 0.45; ctx.drawImage(ART.hazeDark, rk.x - rk.r * 1.6, rk.y - rk.r * 1.35, rk.r * 3.5, rk.r * 3.3); ctx.globalAlpha = 1; // ambient occlusion
  ctx.save(); ctx.translate(rk.x, rk.y);
  ctx.fillStyle = 'rgba(15,14,13,.38)'; ctx.beginPath();
  for (let i = 0; i < n; i++) { const x = o[i * 2] + rk.r * 0.22, y = o[i * 2 + 1] + rk.r * 0.28; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(35,33,31,.55)'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    ctx.fillStyle = rk.faces[i];
    ctx.beginPath(); ctx.moveTo(o[i * 2], o[i * 2 + 1]); ctx.lineTo(o[j * 2], o[j * 2 + 1]); ctx.lineTo(t[j * 2], t[j * 2 + 1]); ctx.lineTo(t[i * 2], t[i * 2 + 1]); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#a19d94'; ctx.beginPath();
  for (let i = 0; i < n; i++) { if (i) ctx.lineTo(t[i * 2], t[i * 2 + 1]); else ctx.moveTo(t[i * 2], t[i * 2 + 1]); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/* ---------- aliens: orange segmented beetles ---------- */
function alienLegs(a, R, width, spread) {
  const lg = a.leg * (a.type === 'skitter' ? 20 : a.type === 'brute' ? 9 : 13);
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass ? '#c87a42' : '#4a2210'; ctx.lineWidth = pass ? width * 0.4 : width;
    ctx.beginPath();
    for (let k = -1; k <= 1; k++) for (let side = -1; side <= 1; side += 2) {
      const ph = Math.sin(lg + k * 2 + (side > 0 ? Math.PI : 0)) * 0.35;
      const hx = k * R * 0.32, hy = side * R * 0.3;
      const ka = side * (Math.PI / 2) - k * 0.55 + ph, kx = hx + Math.cos(ka) * R * spread * 0.55, ky = hy + Math.sin(ka) * R * spread * 0.55;
      const fa = ka - side * 0.5 - k * 0.25, fx = kx + Math.cos(fa) * R * spread * 0.6, fy = ky + Math.sin(fa) * R * spread * 0.6;
      ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy);
    }
    ctx.stroke();
  }
}
function drawAlien(a) {
  const s = a.emerge > 0 ? clamp(1 - a.emerge / 0.5, 0.05, 1) : 1; /* emerge can exceed 0.5 for later aliens in a group */
  const R = a.r, fl = a.flash > 0;
  ctx.save(); ctx.translate(a.x, a.y);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(R * 0.2, R * 0.3, R * 1.3 * s, R * 1.05 * s, 0, 0, TAU); ctx.fill();
  const vs = a.type === 'brute' ? 1.1 : 1.35; /* drawn bigger than the hitbox, like the reference art */
  ctx.rotate(a.ang); ctx.scale(s * vs, s * vs);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (a.type === 'skitter') {
    alienLegs(a, R, 2.6, 1.7);
    ctx.fillStyle = fl ? '#fff' : '#9e4e22'; ctx.beginPath(); ctx.ellipse(-R * 0.55, 0, R * 0.85, R * 0.62, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5a2810'; ctx.lineWidth = 1.6;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(-R * (0.25 + k * 0.32), 0, R * 0.14, R * (0.58 - k * 0.08), 0, -Math.PI / 2, Math.PI / 2); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,200,140,.3)'; ctx.beginPath(); ctx.ellipse(-R * 0.6, -R * 0.22, R * 0.45, R * 0.18, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = fl ? '#fff' : '#c26a34'; ctx.beginPath(); ctx.ellipse(R * 0.18, 0, R * 0.42, R * 0.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = fl ? '#fff' : '#7e3c1a'; ctx.beginPath(); ctx.ellipse(R * 0.68, 0, R * 0.32, R * 0.3, 0, 0, TAU); ctx.fill();
    alienFace(R * 0.68, R * 0.32, R, 1);
  } else if (a.type === 'spitter') {
    alienLegs(a, R, 2.8, 1.5);
    ctx.fillStyle = 'rgba(130,255,60,.18)'; ctx.beginPath(); ctx.ellipse(-R * 0.6, 0, R * 1.25, R * 1.05, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = fl ? '#fff' : '#3c8a14'; ctx.beginPath(); ctx.ellipse(-R * 0.6, 0, R * 1.0, R * 0.82, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = fl ? '#fff' : 'rgba(150,240,70,' + (0.85 + 0.15 * Math.sin(G.t * 5 + a.leg)) + ')'; ctx.beginPath(); ctx.ellipse(-R * 0.65, -R * 0.05, R * 0.82, R * 0.66, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(40,110,20,.7)'; ctx.lineWidth = 1.2;
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(-R * 0.1, k * R * 0.15); ctx.quadraticCurveTo(-R * 0.7, k * R * 0.6, -R * 1.4, k * R * 0.3); ctx.stroke(); }
    ctx.fillStyle = 'rgba(230,255,190,.55)'; ctx.beginPath(); ctx.ellipse(-R * 0.8, -R * 0.35, R * 0.35, R * 0.15, -0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = fl ? '#fff' : '#c26a34'; ctx.beginPath(); ctx.ellipse(R * 0.3, 0, R * 0.4, R * 0.36, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = fl ? '#fff' : '#7e3c1a'; ctx.beginPath(); ctx.ellipse(R * 0.72, 0, R * 0.28, R * 0.26, 0, 0, TAU); ctx.fill();
    alienFace(R * 0.72, R * 0.28, R, 0.8);
  } else {
    alienLegs(a, R, 4.5, 1.25);
    const wind = a.state === 1 && Math.sin(G.t * 40) > 0;
    ctx.fillStyle = fl ? '#fff' : '#5a2a10'; ctx.beginPath(); ctx.ellipse(-R * 0.2, 0, R * 1.02, R * 0.84, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = fl ? '#fff' : wind ? '#ff8a4a' : '#b8622c'; ctx.beginPath(); ctx.ellipse(-R * 0.22, -R * 0.03, R * 0.94, R * 0.76, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5a2810'; ctx.lineWidth = 2.6;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(-R * (k * 0.32 - 0.25), 0, R * 0.16, R * (0.74 - Math.abs(k - 1.5) * 0.08), 0, -Math.PI / 2, Math.PI / 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-R * 1.1, 0); ctx.lineTo(R * 0.6, 0); ctx.stroke();
    ctx.fillStyle = '#ecd0a4';
    for (let k = 0; k < 3; k++) for (let side = -1; side <= 1; side += 2) { ctx.beginPath(); ctx.moveTo(-R * (k * 0.32 - 0.08), side * R * 0.18); ctx.lineTo(-R * (k * 0.32 - 0.22), side * R * 0.45); ctx.lineTo(-R * (k * 0.32 + 0.06), side * R * 0.4); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,210,160,.25)'; ctx.beginPath(); ctx.ellipse(-R * 0.35, -R * 0.4, R * 0.55, R * 0.18, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = fl ? '#fff' : '#7a3818'; ctx.beginPath(); ctx.ellipse(R * 0.82, 0, R * 0.36, R * 0.4, 0, 0, TAU); ctx.fill();
    // tusks
    ctx.fillStyle = '#efe2c4';
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath(); ctx.moveTo(R * 0.9, side * R * 0.18); ctx.quadraticCurveTo(R * 1.5, side * R * 0.55, R * 1.75, side * R * 0.15);
      ctx.quadraticCurveTo(R * 1.4, side * R * 0.35, R * 1.0, side * R * 0.32); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(R * 1.0, -R * 0.14, 2.4, 0, TAU); ctx.arc(R * 1.0, R * 0.14, 2.4, 0, TAU); ctx.fill();
  }
  ctx.restore();
  if (a.stun > 0) { ctx.strokeStyle = 'rgba(140,220,255,' + (0.5 + 0.4 * Math.sin(G.t * 12)) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(a.x, a.y, a.r + 5, 0, TAU); ctx.stroke(); }
  if (a.type === 'brute' && a.hp < a.max) bar(a.x, a.y - a.r - 14, 44, a.hp / a.max, '#ff6b4a');
}
function alienFace(hx, hr, R, k) { // pale mandibles and glowing yellow eyes
  ctx.strokeStyle = '#efe2c4'; ctx.lineWidth = Math.max(1.5, R * 0.14);
  for (let side = -1; side <= 1; side += 2) { ctx.beginPath(); ctx.moveTo(hx + hr * 0.6, side * hr * 0.55); ctx.quadraticCurveTo(hx + hr * 1.9, side * hr * 1.2, hx + hr * 2.0, side * hr * 0.15); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,216,74,.35)'; ctx.beginPath(); ctx.arc(hx + hr * 0.45, -hr * 0.45, R * 0.24 * k, 0, TAU); ctx.arc(hx + hr * 0.45, hr * 0.45, R * 0.24 * k, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffe25a'; ctx.beginPath(); ctx.arc(hx + hr * 0.45, -hr * 0.45, R * 0.12 * k, 0, TAU); ctx.arc(hx + hr * 0.45, hr * 0.45, R * 0.12 * k, 0, TAU); ctx.fill();
}

/* ---------- sentries ---------- */
function drawTurret(t) {
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(t.x + 5, t.y + 7, 20, 16, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2e3034'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5; ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + Math.cos(a) * 22, t.y + Math.sin(a) * 22); }
  ctx.stroke();
  ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.ang);
  if (t.type === 'mortar') {
    ctx.fillStyle = '#55595f'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a2c30'; ctx.fillRect(2, -6, 20, 12);
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(22, 0, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = (Math.sin(G.t * 4) > 0) ? '#7dff5a' : '#2a6a1a'; ctx.beginPath(); ctx.arc(-7, 0, 3, 0, TAU); ctx.fill();
  } else {
    ctx.fillStyle = '#5c6066'; ctx.fillRect(-11, -11, 22, 22);
    ctx.fillStyle = '#7c8086'; ctx.fillRect(-11, -11, 22, 7);
    ctx.fillStyle = '#1e2024'; ctx.fillRect(10, -5, 18, 3); ctx.fillRect(10, 2, 18, 3);
    ctx.fillStyle = 'rgba(255,60,50,.35)'; ctx.beginPath(); ctx.arc(4, -4, 6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff3a32'; ctx.beginPath(); ctx.arc(4, -4, 2.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
  bar(t.x, t.y - 28, 34, Math.min(t.life / t.maxLife, t.ammo / t.maxAmmo), t.type === 'mortar' ? '#7dff5a' : '#4fc3ff');
}

/* ---------- stratagem area effects ---------- */
function drawAreaUnder(vis) { // drawn under the aliens
  for (const f of G.fires) {
    if (!vis(f.x, f.y, f.r)) continue;
    const fade = Math.min(1, f.life / 1.5);
    ctx.fillStyle = 'rgba(255,100,20,' + 0.22 * fade + ')'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill();
    for (let k = 0; k < 4; k++) {
      const a = k * 1.7 + f.x, fl = Math.sin(G.t * 9 + k * 2 + f.y) * 0.25 + 0.75;
      ctx.fillStyle = 'rgba(255,' + (150 + k * 20) + ',60,' + 0.35 * fade * fl + ')';
      ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * f.r * 0.4, f.y + Math.sin(a) * f.r * 0.4, f.r * 0.45 * fl, 0, TAU); ctx.fill();
    }
  }
  for (const m of G.mines) {
    if (!vis(m.x, m.y, 10)) continue;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(m.x + 1.5, m.y + 2, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3e4246'; ctx.beginPath(); ctx.arc(m.x, m.y, 6.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6e7276'; ctx.beginPath(); ctx.arc(m.x - 1, m.y - 1, 3.5, 0, TAU); ctx.fill();
    const on = m.arm > 0 ? Math.sin(m.blink * 20) > 0 : Math.sin(m.blink * 4) > 0.3;
    ctx.fillStyle = m.arm > 0 ? '#ffd23c' : on ? '#ff3a32' : '#5a1410'; ctx.beginPath(); ctx.arc(m.x, m.y, 1.8, 0, TAU); ctx.fill();
  }
}
function drawAreaOver(vis) { // drawn over the aliens
  for (const s of G.shields) {
    if (!vis(s.x, s.y, s.r)) continue;
    const blink = s.life < 3 && Math.sin(G.t * 20) > 0 ? 0.4 : 1;
    ctx.fillStyle = 'rgba(120,210,255,' + 0.1 * blink + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(160,230,255,' + 0.7 * blink + ')'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(160,230,255,' + 0.25 * blink + ')'; ctx.lineWidth = 1; ctx.setLineDash([12, 10]); ctx.lineDashOffset = G.t * 20;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.8, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,' + 0.12 * blink + ')'; ctx.beginPath(); ctx.ellipse(s.x - s.r * 0.35, s.y - s.r * 0.4, s.r * 0.35, s.r * 0.15, -0.6, 0, TAU); ctx.fill();
  }
  for (const L of G.lasers) {
    ctx.strokeStyle = 'rgba(255,70,50,.3)'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(L.x + 260, L.y - 900); ctx.lineTo(L.x, L.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,210,.9)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,60,40,.35)'; ctx.beginPath(); ctx.arc(L.x, L.y, 40 + Math.sin(G.t * 30) * 4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(L.x, L.y, 14, 0, TAU); ctx.fill();
  }
  for (const b of G.beams) {
    const f = b.t / b.max;
    ctx.fillStyle = 'rgba(200,240,255,' + (1 - f) * 0.8 + ')'; ctx.fillRect(b.x - b.w * (1 - f) / 2, b.y - 900, b.w * (1 - f), 900);
  }
}

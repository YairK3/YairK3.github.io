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
function shade(dot, pal) { // facet colour for a rock face, dot in [-1,1]
  const t = clamp(0.5 + dot * 0.5, 0, 1), d = pal.rockDark, l = pal.rockLight;
  return 'rgb(' + Math.round(lerp(d[0], l[0], t)) + ',' + Math.round(lerp(d[1], l[1], t)) + ',' + Math.round(lerp(d[2], l[2], t)) + ')';
}
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

/* ground texture, crater sprite and haze blobs, rebuilt for each biome */
function buildSprites(pal) {
  if (ART.pal === pal) return;
  ART.pal = pal;
  const T = 512, gc = makeCanvas(T, T), g = gc.getContext('2d'), r = mulberry32(7);
  const gb = hexRgb(pal.ground), dk = 'rgba(' + Math.round(gb[0] * 0.45) + ',' + Math.round(gb[1] * 0.45) + ',' + Math.round(gb[2] * 0.45) + ',', lt = 'rgba(' + Math.min(255, Math.round(gb[0] * 1.35 + 20)) + ',' + Math.min(255, Math.round(gb[1] * 1.35 + 20)) + ',' + Math.min(255, Math.round(gb[2] * 1.35 + 20)) + ',';
  g.fillStyle = pal.ground; g.fillRect(0, 0, T, T);
  for (let i = 0; i < 1400; i++) {
    const x = r() * T, y = r() * T, s = 3 + r() * r() * 34;
    g.fillStyle = r() < 0.5 ? dk + (0.04 + r() * 0.08) + ')' : lt + (0.03 + r() * 0.06) + ')';
    for (let ox = -T; ox <= T; ox += T) for (let oy = -T; oy <= T; oy += T) { if (x + ox + s < 0 || x + ox - s > T || y + oy + s < 0 || y + oy - s > T) continue; g.beginPath(); g.arc(x + ox, y + oy, s, 0, TAU); g.fill(); }
  }
  for (let i = 0; i < 4000; i++) { g.fillStyle = r() < 0.5 ? dk + '.35)' : lt + '.25)'; g.fillRect(r() * T, r() * T, 1 + r() * 1.5, 1 + r() * 1.5); }
  g.strokeStyle = dk + '.14)'; g.lineWidth = 1;
  for (let i = 0; i < 60; i++) { const x = r() * T, y = r() * T, a = r() * TAU, l = 10 + r() * 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  ART.groundPat = ctx.createPattern(gc, 'repeat');
  // crater: light jagged rim, dark bowl lit on the far (bottom-right) wall
  ART.craters = [11, 23, 37, 51].map((seed, vi) => { // 4 variants: different rims, bowl depth and wall shading
    const C = 256, cc = makeCanvas(C, C), c = cc.getContext('2d'), cr = mulberry32(seed);
    const rim = [], nr = 22 + vi * 4, jag = 0.08 + vi * 0.025; for (let i = 0; i < nr; i++) rim.push(0.95 - jag / 2 + cr() * jag);
    smoothBlob(c, 128, 128, 118, rim); c.fillStyle = 'rgba(20,16,12,.25)'; c.fill();
    smoothBlob(c, 124, 124, 114, rim); c.fillStyle = pal.rim; c.fill();
    c.strokeStyle = 'rgba(40,34,28,.45)'; c.lineWidth = 2; c.stroke();
    const br = 88 + cr() * 10, ox = (cr() - 0.5) * 10, oy = (cr() - 0.5) * 10;
    const bowl = c.createRadialGradient(112 + ox, 112 + oy, 6, 128, 128, br + 4);
    bowl.addColorStop(0, pal.bowl[0]); bowl.addColorStop(0.5 + vi * 0.06, pal.bowl[1]); bowl.addColorStop(1, pal.bowl[2]);
    smoothBlob(c, 128, 128, br, rim.map(v => v * 0.98)); c.fillStyle = bowl; c.fill();
    c.globalAlpha = 0.3 + vi * 0.05; c.fillStyle = 'rgba(10,8,6,1)'; c.beginPath(); c.arc(116, 116, br - 14, Math.PI * 0.9, Math.PI * 1.75); c.arc(128, 128, br, Math.PI * 1.75, Math.PI * 0.9, true); c.fill(); c.globalAlpha = 1;
    if (vi & 1) { c.strokeStyle = 'rgba(10,8,6,.3)'; c.lineWidth = 1.5; for (let i = 0; i < 6; i++) { const a = cr() * TAU, d0 = br * 0.35; c.beginPath(); c.moveTo(128 + Math.cos(a) * d0, 128 + Math.sin(a) * d0); c.lineTo(128 + Math.cos(a + 0.15) * br * 0.85, 128 + Math.sin(a + 0.15) * br * 0.85); c.stroke(); } } // fracture lines in the bowl
    for (let i = 0; i < 40; i++) { const a = cr() * TAU, d = 100 + cr() * 18; c.fillStyle = cr() < 0.5 ? dk + '.5)' : lt + '.5)'; c.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2, 2); }
    return cc;
  });
  ART.crater = ART.craters[0];
  const blob = (rgb) => { const b = makeCanvas(128, 128), bg = b.getContext('2d'), gr = bg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); bg.fillStyle = gr; bg.fillRect(0, 0, 128, 128); return b; };
  ART.hazeWarm = blob(pal.haze); ART.hazeDark = blob('22,20,18'); ART.hazeTint = blob(pal.hazeDark); ART.snow = blob('246,250,255');
  ART.rubble = ['rgb(' + pal.rockDark.join(',') + ')', 'rgb(' + pal.rockLight.join(',') + ')'];
  // bug-hole mound: raised dirt ring lit from the top-left
  const M = 96, mc = makeCanvas(M, M), m = mc.getContext('2d'), mr = mulberry32(13), dirt = hexRgb(pal.dirt);
  const mg = m.createRadialGradient(M / 2 - 10, M / 2 - 12, 4, M / 2, M / 2, M / 2);
  mg.addColorStop(0, 'rgba(' + Math.min(255, dirt[0] + 60) + ',' + Math.min(255, dirt[1] + 50) + ',' + Math.min(255, dirt[2] + 40) + ',1)');
  mg.addColorStop(0.6, 'rgba(' + dirt.join(',') + ',1)'); mg.addColorStop(1, 'rgba(' + dirt.join(',') + ',0)');
  m.fillStyle = mg; m.beginPath(); m.arc(M / 2, M / 2, M / 2, 0, TAU); m.fill();
  m.fillStyle = 'rgba(0,0,0,.35)'; m.beginPath(); m.arc(M / 2 + 5, M / 2 + 6, M * 0.3, 0, TAU); m.fill();
  for (let i = 0; i < 70; i++) { const a = mr() * TAU, d = M * (0.25 + mr() * 0.2); m.fillStyle = mr() < 0.5 ? 'rgba(20,12,4,.35)' : 'rgba(255,240,210,.25)'; m.fillRect(M / 2 + Math.cos(a) * d, M / 2 + Math.sin(a) * d, 2, 2); }
  ART.mound = mc;
}

/* per-planet: creep canvases around nests, rock facet colours */
function buildWorldArt(w) {
  const pal = w.pal;
  buildSprites(pal);
  ART.world = w; GT.w = null; // baked ground tiles are stale
  for (const n of w.nests) {
    if (!pal.creep) { bakeNestDirt(n, pal); continue; }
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
      rk.faces.push(shade((mx / ml) * LIGHT_X + (my / ml) * LIGHT_Y, pal));
    }
    const rr = mulberry32(rk.seed || 1); rk.det = null;
    if (pal.deco === 'hive') { rk.det = []; for (let j = 0, nj = 2 + ((rr() * 2) | 0); j < nj; j++) rk.det.push(-rk.r * 0.05 + j * rk.r * (0.22 + rr() * 0.1), (rr() - 0.5) * 0.35); } // strata: y offset, slope
    else if (pal.deco === 'ash' && rk.crack) { const t = rk.top, m = t.length / 2, i0 = (rr() * m) | 0, i1 = (i0 + ((m / 2) | 0)) % m, pts = []; for (let k = 0; k <= 5; k++) { const f = k / 5, j = (rr() - 0.5) * rk.r * 0.12; pts.push(lerp(t[i0 * 2], t[i1 * 2], f) * 0.85 + j, lerp(t[i0 * 2 + 1], t[i1 * 2 + 1], f) * 0.85 + j); } rk.det = pts; } // glowing fissure across the top
    else if (pal.deco === 'frost') rk.det = [-rk.r * (0.2 + rr() * 0.1), -rk.r * (0.24 + rr() * 0.08), rk.r * (0.42 + rr() * 0.12)]; // snow cap centre + radius
  }
}

/* hive and frost worlds: the nest sits in trampled dirt with radial cracks and pale egg clusters */
function bakeNestDirt(n, pal) {
  const K = 1.25, R = 160, S = (R + 30) * 2, cv2 = makeCanvas(S * K, S * K), g = cv2.getContext('2d'), rr = mulberry32((n.x * 7 + n.y) | 0), c = S / 2, dirt = hexRgb(pal.dirt);
  g.scale(K, K);
  smoothBlob(g, c, c, R, n.creepEdge);
  const gr = g.createRadialGradient(c, c, 10, c, c, R);
  gr.addColorStop(0, 'rgba(' + Math.round(dirt[0] * 0.8) + ',' + Math.round(dirt[1] * 0.8) + ',' + Math.round(dirt[2] * 0.8) + ',.95)'); gr.addColorStop(0.75, 'rgba(' + dirt.join(',') + ',.75)'); gr.addColorStop(1, 'rgba(' + dirt.join(',') + ',0)');
  g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(20,12,6,.35)'; g.lineWidth = 1.5; g.lineCap = 'round';
  for (let i = 0; i < 18; i++) { let a = rr() * TAU, d = 30; g.beginPath(); g.moveTo(c + Math.cos(a) * d, c + Math.sin(a) * d); while (d < R * 0.85) { d += 12 + rr() * 16; a += (rr() - 0.5) * 0.5; g.lineTo(c + Math.cos(a) * d, c + Math.sin(a) * d); } g.stroke(); }
  for (let i = 0; i < 300; i++) { const a = rr() * TAU, d = rr() * R * 0.9; g.fillStyle = rr() < 0.5 ? 'rgba(20,12,6,.25)' : 'rgba(255,240,210,.12)'; g.fillRect(c + Math.cos(a) * d, c + Math.sin(a) * d, 2, 2); }
  for (const e of n.eggs) {
    for (let k = 0; k < 4; k++) {
      const a = e.rot + k * 1.6, ex = c + e.x * 0.6 + Math.cos(a) * 7, ey = c + e.y * 0.6 + Math.sin(a) * 7;
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(ex + 2, ey + 3, 6, 8, a, 0, TAU); g.fill();
      const eg = g.createRadialGradient(ex - 2, ey - 3, 1, ex, ey, 8); eg.addColorStop(0, 'rgba(255,248,200,.95)'); eg.addColorStop(1, 'rgba(220,196,110,.75)');
      g.fillStyle = eg; g.beginPath(); g.ellipse(ex, ey, 5.5, 7.5, a, 0, TAU); g.fill();
    }
  }
  n.creepCv = cv2; n.creepS = S;
}

/* ---------- ground layer: texture, haze, craters, cracks, pools, bones, maws, creep ---------- */
/* ---------- baked ground tiles ----------
   The static ground (pattern, haze blobs, pebbles, craters) is drawn once into 256-unit world tiles and reused; only
   animated or changing layers (lava cracks, pools, bones, maws, creep) are drawn live on top. Tiles are baked at
   GT.k pixels per world unit (screen density without the zoom, 1–2.5), kept in an LRU map and rebuilt when the world
   or the density changes. A few tiles bake per frame; a tile not baked yet shows the bare ground pattern. */
const GT = { S: 256, P: 2, k: 0, w: null, map: new Map(), free: [], frame: 0 };
function groundReset(w, k) { for (const t of GT.map.values()) GT.free.push(t.cv); GT.map.clear(); GT.w = w; GT.k = k; if (GT.free.length > 8) GT.free.length = 8; }
function bakeGroundTile(w, tx, ty) {
  const S = GT.S, P = GT.P, k = GT.k, px = Math.ceil((S + P * 2) * k);
  let cv = GT.free.pop();
  if (!cv) cv = document.createElement('canvas');
  if (cv.width !== px) { cv.width = px; cv.height = px; }
  const g = cv.getContext('2d'), x0 = tx * S - P, y0 = ty * S - P, x1 = x0 + S + P * 2, y1 = y0 + S + P * 2;
  const near = (x, y, r) => x + r > x0 && x - r < x1 && y + r > y0 && y - r < y1;
  g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = ART.groundPat; g.fillRect(x0, y0, S + P * 2, S + P * 2); // the pattern is anchored to world space, so tiles line up
  for (const h of w.haze) { if (!near(h.x, h.y, h.r)) continue; g.globalAlpha = h.a * (h.warm ? 1 : 0.8); g.drawImage(h.warm ? ART.hazeWarm : ART.hazeTint, h.x - h.r, h.y - h.r, h.r * 2, h.r * 2); }
  g.globalAlpha = 1;
  const dc = w.deco, pal = w.pal;
  if (dc) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const ln of dc.lanes) { // ash: dark basalt flows
      if (!near(ln.x, ln.y, ln.r)) continue;
      const b = ln.blobs;
      g.fillStyle = 'rgba(26,23,23,.1)'; for (let k = 0; k < b.length; k += 3) if (near(b[k], b[k + 1], b[k + 2] * 1.3)) { g.beginPath(); g.arc(b[k], b[k + 1], b[k + 2] * 1.3, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(28,25,25,.26)'; for (let k = 0; k < b.length; k += 3) if (near(b[k], b[k + 1], b[k + 2])) { g.beginPath(); g.arc(b[k], b[k + 1], b[k + 2], 0, TAU); g.fill(); }
      g.beginPath(); smoothLine(g, ln.pts, 0, 0); g.strokeStyle = 'rgba(16,14,14,.3)'; g.lineWidth = ln.wd * 0.3; g.stroke();
      g.strokeStyle = 'rgba(12,10,10,.45)'; g.lineWidth = 1.4; g.beginPath(); for (let k = 0; k < ln.seams.length; k += 4) { g.moveTo(ln.seams[k], ln.seams[k + 1]); g.lineTo(ln.seams[k + 2], ln.seams[k + 3]); } g.stroke();
    }
    for (const e of dc.embers) { if (!near(e.x, e.y, 3)) continue; g.fillStyle = 'rgba(255,130,40,.85)'; g.fillRect(e.x - 1, e.y - 1, 2.2, 2.2); g.fillStyle = 'rgba(255,90,20,.25)'; g.beginPath(); g.arc(e.x, e.y, 3.5, 0, TAU); g.fill(); }
    for (const ic of dc.ice) { // frost: glossy ice sheets with cracks
      if (!near(ic.x, ic.y, ic.R * 1.2)) continue;
      smoothBlob(g, ic.x, ic.y, ic.R, ic.edge); g.fillStyle = 'rgba(120,165,205,.42)'; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.stroke();
      g.save(); smoothBlob(g, ic.x, ic.y, ic.R, ic.edge); g.clip();
      smoothBlob(g, ic.x - ic.R * 0.12, ic.y - ic.R * 0.15, ic.R * 0.75, ic.edge); g.fillStyle = 'rgba(215,236,255,.3)'; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; for (let k = -1; k <= 1; k++) { const o = k * ic.R * 0.3; g.beginPath(); g.moveTo(ic.x - ic.R + o, ic.y + ic.R * 0.2 + o); g.lineTo(ic.x + ic.R * 0.2 + o, ic.y - ic.R + o); g.stroke(); } // gloss streaks
      g.strokeStyle = 'rgba(60,95,130,.55)'; g.lineWidth = 1; for (const c of ic.cracks) { g.beginPath(); for (let k = 0; k < c.length; k += 2) { if (k) g.lineTo(c[k], c[k + 1]); else g.moveTo(c[k], c[k + 1]); } g.stroke(); }
      g.restore();
    }
  }
  g.fillStyle = pal.pebble;
  for (const p of w.pebbles) { if (!near(p.x, p.y, p.r)) continue; g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * 0.7, p.rot, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(' + pal.rockLight.join(',') + ',.6)';
  for (const p of w.pebbles) { if (!near(p.x, p.y, p.r)) continue; g.beginPath(); g.ellipse(p.x - p.r * 0.2, p.y - p.r * 0.25, p.r * 0.55, p.r * 0.35, p.rot, 0, TAU); g.fill(); }
  for (const c of w.craters) {
    if (!near(c.x, c.y, c.r * 1.35)) continue;
    const s = c.r / 94 * 128, sq = c.sq || 1; g.drawImage(ART.craters[c.v | 0], c.x - s, c.y - s * sq, s * 2, s * 2 * sq);
    if (c.rub) for (const q of c.rub) bakeChunk(g, q);
  }
  if (dc) {
    for (const d of dc.drifts) { // frost: wind-blown snow drifts with a blue shadow on the lee side
      if (!near(d.x, d.y, d.rx * 1.2)) continue;
      g.save(); g.translate(d.x, d.y); g.rotate(d.a);
      g.globalAlpha = 0.5; g.drawImage(ART.hazeTint, -d.rx + 4, -d.ry + 7, d.rx * 2, d.ry * 2);
      g.globalAlpha = 0.85; g.drawImage(ART.snow, -d.rx, -d.ry, d.rx * 2, d.ry * 2);
      g.globalAlpha = 0.5; g.drawImage(ART.snow, -d.rx * 0.6, -d.ry * 0.75, d.rx * 1.2, d.ry);
      g.restore(); g.globalAlpha = 1;
    }
    for (const t of dc.tufts) { // hive: dry alien grass
      if (!near(t.x, t.y, t.s + 2)) continue;
      const rr = mulberry32((t.x * 13 + t.y * 7) | 0);
      g.fillStyle = 'rgba(40,28,10,.3)'; g.beginPath(); g.ellipse(t.x + 1, t.y + 1.5, t.s * 0.4, t.s * 0.22, 0, 0, TAU); g.fill();
      g.lineWidth = 1.3;
      for (let k = 0; k < t.n; k++) {
        const a = t.a + (k / (t.n - 1) - 0.5) * 1.5 + (rr() - 0.5) * 0.3, l = t.s * (0.6 + rr() * 0.45), bx = t.x + (rr() - 0.5) * 3;
        g.strokeStyle = (t.c + rr() * 0.4) > 0.7 ? 'rgba(196,172,84,.85)' : t.c > 0.35 ? 'rgba(142,128,58,.85)' : 'rgba(110,104,50,.85)';
        g.beginPath(); g.moveTo(bx, t.y); g.quadraticCurveTo(bx + Math.cos(a) * l * 0.5, t.y + Math.sin(a) * l * 0.5 - 1, bx + Math.cos(a + 0.25) * l, t.y + Math.sin(a + 0.25) * l); g.stroke();
      }
    }
    for (const rs of dc.resin) { // hive: glossy amber resin blobs
      if (!near(rs.x, rs.y, rs.R * 1.3)) continue;
      smoothBlob(g, rs.x + 2, rs.y + 3, rs.R, rs.edge); g.fillStyle = 'rgba(30,16,4,.35)'; g.fill();
      smoothBlob(g, rs.x, rs.y, rs.R, rs.edge); g.fillStyle = '#9a5a12'; g.fill(); g.strokeStyle = 'rgba(60,30,6,.6)'; g.lineWidth = 1.2; g.stroke();
      smoothBlob(g, rs.x - rs.R * 0.12, rs.y - rs.R * 0.12, rs.R * 0.7, rs.edge); g.fillStyle = '#d68e22'; g.fill();
      g.fillStyle = 'rgba(255,240,200,.7)'; g.beginPath(); g.ellipse(rs.x - rs.R * 0.32, rs.y - rs.R * 0.35, rs.R * 0.25, rs.R * 0.13, -0.6, 0, TAU); g.fill();
    }
  }
  for (const rk of w.rocks) { // rock ground shadows and rubble (the rock itself is drawn live, above the bugs' feet)
    if (!near(rk.x, rk.y, rk.r * 2.2)) continue;
    g.globalAlpha = 0.5; g.drawImage(ART.hazeTint, rk.x - rk.r * 1.6, rk.y - rk.r * 1.35, rk.r * 3.5, rk.r * 3.3); g.globalAlpha = 1;
    const o = rk.out, n = o.length / 2;
    g.fillStyle = 'rgba(15,14,13,.38)'; g.beginPath();
    for (let i = 0; i < n; i++) { const x = rk.x + o[i * 2] + rk.r * 0.22, y = rk.y + o[i * 2 + 1] + rk.r * 0.28; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.fill();
    if (rk.rub) for (const q of rk.rub) bakeChunk(g, q);
  }
  if (w.scars) for (const s of w.scars) if (near(s.x, s.y, s.r * 1.5)) stampScar(g, s);
  g.globalAlpha = 1;
  return cv;
}
function bakeChunk(g, q) { // a small lit stone: shadow, dark body, light top-left face
  const p = q.pts, n = p.length / 2, poly = (ox, oy, k) => { g.beginPath(); for (let i = 0; i < n; i++) { const x = q.x + ox + p[i * 2] * k, y = q.y + oy + p[i * 2 + 1] * k; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); };
  poly(1.2, 1.6, 1); g.fillStyle = 'rgba(10,8,6,.35)'; g.fill();
  poly(0, 0, 1); g.fillStyle = ART.rubble[0]; g.fill();
  poly(-q.s * 0.18, -q.s * 0.22, 0.6); g.fillStyle = ART.rubble[1]; g.fill();
}
function stampScar(g, s) {
  if (s.k === 2) { g.globalAlpha = 0.85; g.drawImage(ART.hazeDark, s.x - s.r * 1.5, s.y - s.r * 1.5, s.r * 3, s.r * 3); } // soft scorch
  else if (s.k === 4) { if (!FX.craters) return; const img = FX.craters[s.r < 40 ? 0 : s.r < 90 ? 1 : 2]; g.save(); g.translate(s.x, s.y); g.rotate(s.rot); g.globalAlpha = 0.9; g.drawImage(img, -s.r, -s.r, s.r * 2, s.r * 2); g.restore(); }
  else { g.save(); g.translate(s.x, s.y); g.rotate(s.rot); g.globalAlpha = 1; g.fillStyle = s.c; g.beginPath(); g.ellipse(1.3, 0, 3.6, 1.9, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-3.8, 0, 1.7, 1.6, 0, 0, TAU); g.fill(); g.restore(); } // boot print: sole + heel
  g.globalAlpha = 1;
}
function addScar(s) { // remember it (so re-baked tiles get it) and stamp it into every loaded tile it touches
  const w = G.world;
  w.scars.push(s); if (w.scars.length > 4000) w.scars.splice(0, 1000);
  if (GT.w !== w) return;
  const S = GT.S, P = GT.P, k = GT.k, e = s.r * 1.5 + P;
  for (let ty = Math.floor((s.y - e) / S); ty <= Math.floor((s.y + e) / S); ty++) for (let tx = Math.floor((s.x - e) / S); tx <= Math.floor((s.x + e) / S); tx++) {
    const t = GT.map.get(tx * 100003 + ty); if (!t) continue;
    const g = t.cv.getContext('2d'), x0 = tx * S - P, y0 = ty * S - P;
    g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); stampScar(g, s);
  }
}
function drawGround(w, vis, L, T, R, B) {
  if (ART.world !== w) buildWorldArt(w);
  const k = clamp(Math.round(BASE_SCALE * DPR * 4) / 4, 1, 2.5);
  if (GT.w !== w || GT.k !== k) groundReset(w, k);
  const S = GT.S, P = GT.P, tx0 = Math.floor(L / S), tx1 = Math.floor(R / S), ty0 = Math.floor(T / S), ty1 = Math.floor(B / S);
  let budget = GT.map.size === 0 ? 999 : 3; // first frame bakes everything in view, then a few per frame
  GT.frame++;
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const key = tx * 100003 + ty; let t = GT.map.get(key);
    if (!t && budget > 0) { budget--; t = { cv: bakeGroundTile(w, tx, ty), used: 0 }; GT.map.set(key, t); }
    if (t) { t.used = GT.frame; ctx.drawImage(t.cv, (P - 0.5) * k, (P - 0.5) * k, (S + 1) * k, (S + 1) * k, tx * S - 0.5, ty * S - 0.5, S + 1, S + 1); } // 0.5-unit overlap hides seams
    else { ctx.fillStyle = ART.groundPat; ctx.fillRect(tx * S, ty * S, S, S); }
  }
  const nv = (tx1 - tx0 + 1) * (ty1 - ty0 + 1), cap = nv + Math.max(8, nv >> 1); // what's in view plus a margin (memory ≈ 1.5 screens)
  if (GT.map.size > cap) { // evict the least recently used tiles
    const arr = [...GT.map.entries()].sort((a, b) => a[1].used - b[1].used);
    for (let i = 0; i < GT.map.size - cap; i++) { GT.free.push(arr[i][1].cv); GT.map.delete(arr[i][0]); }
    if (GT.free.length > 8) GT.free.length = 8;
  }
  // glowing lava cracks
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const cr of w.cracks) {
    if (!vis(cr.x, cr.y, cr.r)) continue;
    const pulse = 0.75 + 0.25 * Math.sin(G.t * 2 + cr.ph);
    const pass = (width, style) => { ctx.strokeStyle = style; ctx.lineWidth = width; ctx.beginPath(); for (const l of cr.lines) { ctx.moveTo(l[0], l[1]); for (let k = 2; k < l.length; k += 2) ctx.lineTo(l[k], l[k + 1]); } ctx.stroke(); };
    const cc = w.pal.crack;
    pass(26, 'rgba(' + cc + ',' + 0.08 * pulse + ')');
    pass(12, 'rgba(' + cc + ',' + 0.22 * pulse + ')');
    pass(6, w.pal.crackDark);
    pass(3.6, 'rgba(' + cc + ',' + pulse + ')');
    pass(1.4, 'rgba(' + w.pal.crackCore + ',' + pulse + ')');
  }
  // bones
  for (const b of w.bones) if (vis(b.x, b.y, b.len)) drawBones(b);
  // acid pools
  for (const p of w.pools) {
    if (!vis(p.x, p.y, p.r * 1.5)) continue;
    const pc = w.pal.pool;
    smoothBlob(ctx, p.x, p.y, p.r * 1.35, p.edge); ctx.fillStyle = 'rgba(' + pc[3] + ',.16)'; ctx.fill();
    smoothBlob(ctx, p.x, p.y, p.r, p.edge); ctx.fillStyle = pc[0]; ctx.fill();
    smoothBlob(ctx, p.x - p.r * 0.1, p.y - p.r * 0.1, p.r * 0.72, p.edge); ctx.fillStyle = pc[1]; ctx.fill();
    smoothBlob(ctx, p.x - p.r * 0.2, p.y - p.r * 0.25, p.r * 0.35, p.edge); ctx.fillStyle = pc[2]; ctx.fill();
    for (let k = 0; k < 3; k++) {
      const t = (G.t * 0.7 + k * 0.33 + p.x * 0.001) % 1, a = k * 2.1 + p.y;
      ctx.strokeStyle = 'rgba(230,255,190,' + (1 - t) * 0.8 + ')'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * p.r * 0.4, p.y + Math.sin(a) * p.r * 0.35, 1.5 + t * 4, 0, TAU); ctx.stroke();
    }
  }
  for (const m of w.maws) if (vis(m.x, m.y, m.r * 3)) drawMaw(m);
  // hive creep (baked), with drifting spores on top
  for (const n of w.nests) {
    if (!vis(n.x, n.y, n.creepS / 2)) continue;
    ctx.globalAlpha = n.dead ? 0.55 : 1;
    ctx.drawImage(n.creepCv, n.x - n.creepS / 2, n.y - n.creepS / 2, n.creepS, n.creepS);
    ctx.globalAlpha = 1;
    if (n.dead || !w.pal.creep) continue;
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

/* ---------- bug nest: holes on raised dirt mounds + spore stalks ---------- */
function drawNest(n) {
  for (const s of n.stalks) { // tall bulb on a stalk, pulsing green
    const pu = 0.6 + 0.4 * Math.sin(G.t * 3 + s.ph), sway = Math.sin(G.t * 1.2 + s.ph) * 2;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(s.x + 8, s.y + 6, 12, 6, 0.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5a4a24'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.quadraticCurveTo(s.x + sway, s.y - 8, s.x + sway * 1.5, s.y - 14); ctx.stroke();
    ctx.fillStyle = n.dead ? '#4a4a2a' : '#7a9a28'; ctx.beginPath(); ctx.arc(s.x + sway * 1.5, s.y - 16, 8 + pu * 1.5, 0, TAU); ctx.fill();
    ctx.fillStyle = n.dead ? '#5a5a3a' : 'rgba(200,255,110,' + (0.5 + 0.4 * pu) + ')'; ctx.beginPath(); ctx.arc(s.x + sway * 1.5 - 2, s.y - 18, 4 + pu, 0, TAU); ctx.fill();
  }
  for (const h of n.holes) {
    if (h.dead) continue; // a sealed hole is just its scorch crater (decal)
    const M = h.r * 3.2;
    ctx.drawImage(ART.mound, h.x - M / 2, h.y - M / 2, M, M);
    ctx.fillStyle = '#120804'; ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r * 0.62, h.r * 0.5, h.rot, 0, TAU); ctx.fill();
    const gl = 0.6 + 0.4 * Math.sin(G.t * 2 + h.rot);
    ctx.fillStyle = 'rgba(255,130,40,' + 0.35 * gl + ')'; ctx.beginPath(); ctx.ellipse(h.x + 1, h.y + 1, h.r * 0.38, h.r * 0.28, h.rot, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a1206'; ctx.beginPath(); ctx.ellipse(h.x - 1, h.y - 1, h.r * 0.25, h.r * 0.18, h.rot, 0, TAU); ctx.fill();
    if (h.flash > 0) { h.flash -= 1 / 60; ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fill(); }
    if (h.hp < h.max) bar(h.x, h.y - h.r - 10, 34, h.hp / h.max, '#d59cff');
  }
}

/* ---------- angular boulders ---------- */
function drawRock(rk) {
  const o = rk.out, t = rk.top, n = o.length / 2, pal = G.world.pal, det = rk.det; // ground shadow and rubble are baked into the ground tiles
  ctx.save(); ctx.translate(rk.x, rk.y);
  ctx.strokeStyle = 'rgba(35,33,31,.55)'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    ctx.fillStyle = rk.faces[i];
    ctx.beginPath(); ctx.moveTo(o[i * 2], o[i * 2 + 1]); ctx.lineTo(o[j * 2], o[j * 2 + 1]); ctx.lineTo(t[j * 2], t[j * 2 + 1]); ctx.lineTo(t[i * 2], t[i * 2 + 1]); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (det && pal.deco === 'hive') { // sandstone strata across the faces
    ctx.save(); ctx.beginPath(); for (let i = 0; i < n; i++) { if (i) ctx.lineTo(o[i * 2], o[i * 2 + 1]); else ctx.moveTo(o[i * 2], o[i * 2 + 1]); } ctx.closePath(); ctx.clip();
    for (let j = 0; j < det.length; j += 2) { const y = det[j], sl = det[j + 1] * rk.r; ctx.beginPath(); ctx.moveTo(-rk.r * 1.2, y - sl); ctx.lineTo(rk.r * 1.2, y + sl); ctx.strokeStyle = 'rgba(60,38,16,.4)'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-rk.r * 1.2, y - sl + 2); ctx.lineTo(rk.r * 1.2, y + sl + 2); ctx.strokeStyle = 'rgba(240,210,160,.18)'; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.restore(); ctx.strokeStyle = 'rgba(35,33,31,.55)'; ctx.lineWidth = 1.2;
  }
  ctx.fillStyle = pal.rockTop || '#a19d94'; ctx.beginPath();
  for (let i = 0; i < n; i++) { if (i) ctx.lineTo(t[i * 2], t[i * 2 + 1]); else ctx.moveTo(t[i * 2], t[i * 2 + 1]); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (det && pal.deco === 'frost') { // snow cap on the lit (top-left) part of the top
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#f4f8fc'; ctx.beginPath(); ctx.arc(det[0], det[1], det[2], 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(140,180,220,.8)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(det[0], det[1], det[2], -0.2, Math.PI * 0.95); ctx.stroke();
    ctx.restore();
  } else if (det && pal.deco === 'ash') { // a thin glowing fissure
    ctx.beginPath(); for (let k = 0; k < det.length; k += 2) { if (k) ctx.lineTo(det[k], det[k + 1]); else ctx.moveTo(det[k], det[k + 1]); }
    ctx.strokeStyle = 'rgba(20,10,6,.8)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,' + (110 + 30 * Math.sin(G.t * 2 + rk.seed)) + ',40,.95)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  ctx.restore();
}

/* ---------- the Swarm: lit chitin bugs ----------
   Carapace parts (abdomen, thorax+head) are baked per type into sprites for BUG_NB light angles (BUG_SPR, lazily, rebuilt when the
   pixel scale changes); each frame picks the sprite whose baked light matches the world light (top-left) and rotates it.
   Legs (2-bone IK, tripod gait), mandibles, antennae, glows, hurt flash (baked white silhouettes) and the contact shadow are live. */
const BUG = { body: '#c9822e', edge: '#6e3c12', hi: '#f2c45a', head: '#8e4a1a', bile: '#ffb21e', mand: '#efe2c4' };
const BUG_NB = 24, BUG_LA = Math.atan2(LIGHT_Y, LIGHT_X);
const BUG_ORDER = ['skitter', 'hunter', 'spitter', 'brute', 'charger', 'spewer', 'titan'];
const BUG_SPR = { px: 0, q: 0, bt: -1, c: {}, sil: {}, corpse: {}, legs: {}, shadow: null }, BUG_LF = 16, LEG_STUB = { gait: 0, leg: 0 };
const BUG_LEG = new Float32Array(36);
const BUG_COL = { // c chitin, p plates, h head, leg colours
  skitter: { c: [176, 104, 38], p: [212, 142, 56], h: [130, 66, 24], lg: ['#2c1608', '#a8682a', '#e0a860'] },
  hunter: { c: [120, 52, 24], p: [168, 80, 36], h: [96, 38, 16], lg: ['#200c04', '#7e3a18', '#c0703c'] },
  spitter: { c: [130, 76, 30], p: [196, 124, 48], h: [128, 64, 24], lg: ['#2a1608', '#9a6028', '#d8a058'] },
  spewer: { c: [116, 66, 28], p: [184, 118, 52], h: [110, 56, 22], lg: ['#24130a', '#8a5426', '#cc9450'] },
  brute: { c: [150, 74, 32], p: [196, 108, 48], h: [112, 52, 22], s: [238, 196, 112], lg: ['#1e0e06', '#8a4a20', '#d08a48'] },
  charger: { c: [136, 68, 28], p: [182, 98, 42], h: [100, 46, 18], s: [226, 196, 150], lg: ['#1c0c04', '#7e421c', '#c88444'] },
  titan: { c: [124, 70, 34], p: [170, 100, 50], h: [90, 46, 22], s: [224, 186, 120], lg: ['#1a0c06', '#6e3e1c', '#b47a44'] },
};
const BUG_VS = { skitter: 1.35, hunter: 1.35, spitter: 1.35, spewer: 1.2, brute: 1.1, charger: 1.05, titan: 1 }; // drawn bigger than the hitbox
function bmix(c, k) { // k > 0 toward warm white, k < 0 toward black
  if (k >= 0) return 'rgb(' + (c[0] + (255 - c[0]) * k | 0) + ',' + (c[1] + (238 - c[1]) * k | 0) + ',' + (c[2] + (196 - c[2]) * k | 0) + ')';
  k = 1 + k; return 'rgb(' + (c[0] * k | 0) + ',' + (c[1] * k | 0) + ',' + (c[2] * k | 0) + ')';
}
function bE(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
/* shade the current path as a rounded chitin plate: light (lx, ly) in the part's frame, (cx, cy, rx, ry) its bounds, u = one world unit */
function litPath(g, cx, cy, rx, ry, c, lx, ly, u, gloss) {
  const r = Math.max(rx, ry), gr = g.createRadialGradient(cx + lx * rx * 0.5, cy + ly * ry * 0.5, r * 0.04, cx + lx * rx * 0.15, cy + ly * ry * 0.15, r * 1.2);
  gr.addColorStop(0, bmix(c, 0.42)); gr.addColorStop(0.42, bmix(c, 0)); gr.addColorStop(1, bmix(c, -0.62));
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  const lg = g.createLinearGradient(cx - lx * rx, cy - ly * ry, cx + lx * rx, cy + ly * ry); // cool bounce rim on the shadow side, warm lip on the lit side
  lg.addColorStop(0, 'rgba(150,185,235,.6)'); lg.addColorStop(0.28, 'rgba(150,185,235,0)'); lg.addColorStop(0.7, 'rgba(255,236,190,0)'); lg.addColorStop(1, 'rgba(255,240,200,.9)');
  g.strokeStyle = lg; g.lineWidth = 2.4 * u; g.stroke();
  if (BUG_SPR.dk) gloss *= 0.35;
  if (gloss) { // glossy specular streak across the light
    const sx = cx + lx * rx * 0.48, sy = cy + ly * ry * 0.48, sr = Math.min(rx, ry) * 0.62 * gloss;
    g.save(); g.translate(sx, sy); g.rotate(Math.atan2(ly, lx) + Math.PI / 2); g.scale(1, 0.4);
    const sg = g.createRadialGradient(0, 0, 0, 0, 0, sr); sg.addColorStop(0, 'rgba(255,252,236,.8)'); sg.addColorStop(0.5, 'rgba(255,248,220,.25)'); sg.addColorStop(1, 'rgba(255,248,220,0)');
    g.fillStyle = sg; g.fillRect(-sr, -sr, sr * 2, sr * 2); g.restore();
  }
  g.restore();
  g.strokeStyle = 'rgba(28,10,2,.92)'; g.lineWidth = 1.3 * u; g.stroke();
}
function bPlate(g, x, y, rx, ry, c, L, u, gloss) { // ambient-occluded plate: a soft dark copy behind it first
  g.fillStyle = 'rgba(10,4,0,.32)'; bE(g, x - rx * 0.18 - L[0] * 1.6 * u, y - L[1] * 1.6 * u, rx * 1.05, ry * 1.04); g.fill();
  bE(g, x, y, rx, ry); litPath(g, x, y, rx, ry, c, L[0], L[1], u, gloss);
}
function bSpike(g, x, y, ang, len, w, c, L, u) { // small lit horn
  const ca = Math.cos(ang), sa = Math.sin(ang);
  g.beginPath(); g.moveTo(x - sa * w, y + ca * w); g.lineTo(x + ca * len, y + sa * len); g.lineTo(x + sa * w, y - ca * w); g.closePath();
  litPath(g, x + ca * len * 0.4, y + sa * len * 0.4, len * 0.6, len * 0.6, c, L[0], L[1], u * 0.6, 0);
}
function bSac(g, x, y, rx, ry, L, u, k) { // translucent glowing bile sac, k = brightness (a burst, dull one on corpses)
  const dk = BUG_SPR.dk; if (dk) { rx *= 0.85; ry *= 0.8; }
  bE(g, x, y, rx, ry);
  const gr = g.createRadialGradient(x - L[0] * rx * 0.1, y - L[1] * ry * 0.1, 0, x, y, Math.max(rx, ry));
  if (dk) { gr.addColorStop(0, '#6a4a14'); gr.addColorStop(1, '#2a1806'); }
  else { gr.addColorStop(0, 'rgba(255,' + (226 * k | 0) + ',' + (110 * k | 0) + ',1)'); gr.addColorStop(0.55, 'rgba(240,150,24,1)'); gr.addColorStop(1, 'rgba(120,58,6,1)'); }
  g.fillStyle = gr; g.fill();
  g.save(); g.clip(); g.strokeStyle = 'rgba(130,60,8,.55)'; g.lineWidth = 1.1 * u; // veins
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + rx, y + i * ry * 0.18); g.bezierCurveTo(x + rx * 0.2, y + i * ry * 0.5, x - rx * 0.4, y + i * ry * 0.2, x - rx * 1.05, y + i * ry * 0.45); g.stroke(); }
  const sx = x + L[0] * rx * 0.45, sy = y + L[1] * ry * 0.45, sr = Math.min(rx, ry) * 0.55; // wet gloss
  g.translate(sx, sy); g.rotate(Math.atan2(L[1], L[0]) + Math.PI / 2); g.scale(1, 0.38);
  const sg = g.createRadialGradient(0, 0, 0, 0, 0, sr); sg.addColorStop(0, 'rgba(255,255,240,.9)'); sg.addColorStop(1, 'rgba(255,250,220,0)');
  g.fillStyle = sg; g.fillRect(-sr, -sr, sr * 2, sr * 2);
  g.restore(); bE(g, x, y, rx, ry); g.strokeStyle = 'rgba(70,30,4,.85)'; g.lineWidth = 1.2 * u; g.stroke();
}
function bEyes(g, x, y, dy, r, u) {
  for (let s = -1; s <= 1; s += 2) {
    g.fillStyle = '#140804'; bE(g, x, y + s * dy, r * 1.25, r); g.fill();
    if (BUG_SPR.dk) continue;
    g.fillStyle = '#ffd84a'; bE(g, x + r * 0.15, y + s * dy, r * 0.75, r * 0.6); g.fill();
    g.fillStyle = '#fffbe0'; bE(g, x + r * 0.05, y + s * dy - r * 0.25, r * 0.3, r * 0.22); g.fill();
  }
}
/* per type: bounds of the abdomen (a) and the front part (f) in R units, the waist pivot, and the painters (C colours, L light, u world unit) */
const BUG_ART = {
  skitter: { a: [-1.55, -0.78, 0.05, 0.78], f: [-0.32, -0.52, 1.08, 0.52], piv: -0.1,
    abd(g, C, L, u) { bE(g, -0.6, 0, 0.86, 0.6); litPath(g, -0.6, 0, 0.86, 0.6, C.c, L[0], L[1], u, 0);
      for (let k = 0; k < 3; k++) bPlate(g, -1.08 + k * 0.3, 0, 0.32, 0.42 + k * 0.07, C.p, L, u, 0.9);
      for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 3; k++) bSpike(g, -1.05 + k * 0.3, s * (0.4 + k * 0.06), s * 1.9, 0.16, 0.06, C.p, L, u); },
    front(g, C, L, u) { bPlate(g, 0.18, 0, 0.42, 0.4, C.p, L, u, 1); bPlate(g, 0.68, 0, 0.32, 0.3, C.h, L, u, 0.8); bEyes(g, 0.84, 0, 0.15, 0.07, u); } },
  hunter: { a: [-1.7, -0.62, 0.05, 0.62], f: [-0.3, -0.45, 1.12, 0.45], piv: -0.1,
    abd(g, C, L, u) { bE(g, -0.65, 0, 0.92, 0.45); litPath(g, -0.65, 0, 0.92, 0.45, C.c, L[0], L[1], u, 0);
      for (let k = 0; k < 4; k++) bPlate(g, -1.25 + k * 0.25, 0, 0.26, 0.3 + k * 0.04, C.p, L, u, 0.9);
      for (let k = 0; k < 4; k++) bSpike(g, -1.15 + k * 0.25, 0, Math.PI, 0.3, 0.07, [230, 170, 110], L, u); },
    front(g, C, L, u) { bPlate(g, 0.15, 0, 0.4, 0.3, C.p, L, u, 1);
      g.fillStyle = 'rgba(10,4,0,.3)'; bE(g, 0.6, 0, 0.36, 0.3); g.fill();
      g.beginPath(); g.moveTo(0.38, -0.26); g.quadraticCurveTo(0.86, -0.32, 1.05, 0); g.quadraticCurveTo(0.86, 0.32, 0.38, 0.26); g.closePath(); litPath(g, 0.68, 0, 0.36, 0.28, C.h, L[0], L[1], u, 0.8);
      bEyes(g, 0.78, 0, 0.13, 0.065, u); } },
  spitter: { a: [-1.75, -0.98, 0.45, 0.98], f: [-0.16, -0.46, 1.12, 0.46], piv: 0.05,
    abd(g, C, L, u) { bE(g, -0.62, 0, 1.0, 0.84); litPath(g, -0.62, 0, 1.0, 0.84, C.c, L[0], L[1], u, 0.4); bSac(g, -0.66, 0, 0.82, 0.66, L, u, 1);
      for (let s = -1; s <= 1; s += 2) bSpike(g, -0.2, s * 0.62, s * 2.3, 0.32, 0.1, C.p, L, u); },
    front(g, C, L, u) { bPlate(g, 0.3, 0, 0.4, 0.36, C.p, L, u, 1); bPlate(g, 0.72, 0, 0.28, 0.26, C.h, L, u, 0.8);
      g.fillStyle = '#1a0a02'; bE(g, 0.97, 0, 0.09, 0.11); g.fill(); g.fillStyle = '#ffc040'; bE(g, 0.98, 0, 0.045, 0.06); g.fill(); bEyes(g, 0.78, 0, 0.16, 0.06, u); } },
  spewer: { a: [-1.8, -1.02, 0.5, 1.02], f: [-0.16, -0.52, 1.18, 0.52], piv: 0.05,
    abd(g, C, L, u) { bE(g, -0.62, 0, 1.06, 0.9); litPath(g, -0.62, 0, 1.06, 0.9, C.c, L[0], L[1], u, 0.4); bSac(g, -0.66, 0, 0.86, 0.72, L, u, 0.9);
      for (let k = 0; k < 3; k++) bPlate(g, -1.15 + k * 0.45, 0, 0.12, 0.7 - Math.abs(k - 1) * 0.12, C.p, L, u, 0.7); },
    front(g, C, L, u) { bPlate(g, 0.3, 0, 0.42, 0.42, C.p, L, u, 1); bPlate(g, 0.75, 0, 0.3, 0.3, C.h, L, u, 0.8);
      g.fillStyle = '#1a0a02'; bE(g, 1.02, 0, 0.12, 0.15); g.fill(); g.fillStyle = '#ffb21e'; bE(g, 1.03, 0, 0.07, 0.09); g.fill(); bEyes(g, 0.8, 0, 0.18, 0.06, u); } },
  brute: { a: [-1.4, -0.98, 0.78, 0.98], f: [0.3, -0.6, 1.3, 0.6], piv: 0.45,
    abd(g, C, L, u) { bE(g, -0.22, 0, 1.02, 0.84); litPath(g, -0.22, 0, 1.02, 0.84, C.c, L[0], L[1], u, 0);
      g.fillStyle = 'rgba(10,4,0,.35)'; bE(g, -1.0, 0, 0.34, 0.4); g.fill(); bE(g, -1.0, 0, 0.3, 0.36); litPath(g, -1.0, 0, 0.3, 0.36, [214, 104, 40], L[0], L[1], u, 1.2); // soft weak spot
      for (let k = 0; k < 4; k++) { const x = -0.74 + k * 0.33, ry = 0.66 + (k === 1 || k === 2 ? 0.1 : 0); bPlate(g, x, 0, 0.27, ry, C.p, L, u, 0.9);
        for (let s = -1; s <= 1; s += 2) bSpike(g, x - 0.04, s * (ry - 0.12), s * 2.2, 0.26, 0.07, C.s, L, u);
        bSpike(g, x + 0.05, 0, Math.PI, 0.2, 0.06, C.s, L, u); } },
    front(g, C, L, u) { bPlate(g, 0.82, 0, 0.36, 0.42, C.h, L, u, 1);
      for (let s = -1; s <= 1; s += 2) bSpike(g, 0.85, s * 0.22, s * 2.6, 0.38, 0.09, C.s, L, u);
      bEyes(g, 1.02, 0, 0.15, 0.065, u); } },
  charger: { a: [-1.42, -0.95, 0.78, 0.95], f: [0.3, -0.96, 1.52, 0.96], piv: 0.45,
    abd(g, C, L, u) { bE(g, -0.25, 0, 1.06, 0.82); litPath(g, -0.25, 0, 1.06, 0.82, C.c, L[0], L[1], u, 0);
      g.fillStyle = 'rgba(10,4,0,.35)'; bE(g, -1.02, 0, 0.32, 0.38); g.fill(); bE(g, -1.02, 0, 0.28, 0.34); litPath(g, -1.02, 0, 0.28, 0.34, [214, 104, 40], L[0], L[1], u, 1.2);
      for (let k = 0; k < 5; k++) { const x = -0.82 + k * 0.28, ry = 0.5 + k * 0.06; bPlate(g, x, 0, 0.24, ry, C.p, L, u, 0.9); bSpike(g, x + 0.04, 0, Math.PI, 0.16, 0.05, C.s, L, u); } },
    front(g, C, L, u) { bPlate(g, 0.8, 0, 0.36, 0.4, C.h, L, u, 0.8);
      g.fillStyle = 'rgba(10,4,0,.4)'; g.beginPath(); g.moveTo(0.48, -0.9); g.quadraticCurveTo(1.4, 0, 0.48, 0.9); g.quadraticCurveTo(0.98, 0, 0.48, -0.9); g.fill();
      g.beginPath(); g.moveTo(0.55, -0.88); g.quadraticCurveTo(1.48, 0, 0.55, 0.88); g.quadraticCurveTo(1.05, 0, 0.55, -0.88); g.closePath(); litPath(g, 0.95, 0, 0.45, 0.85, C.s, L[0], L[1], u, 1.1); // pale front plate
      g.strokeStyle = 'rgba(80,50,30,.5)'; g.lineWidth = 1.2 * u; for (let k = 1; k <= 2; k++) { g.beginPath(); g.moveTo(0.62 + k * 0.08, -0.82 + k * 0.12); g.quadraticCurveTo(1.0 + k * 0.12, 0, 0.62 + k * 0.08, 0.82 - k * 0.12); g.stroke(); }
      bEyes(g, 1.18, 0, 0.12, 0.05, u); } },
  titan: { a: [-1.45, -0.98, 0.8, 0.98], f: [0.35, -0.62, 1.32, 0.62], piv: 0.45,
    abd(g, C, L, u) { bE(g, -0.3, 0, 1.06, 0.86); litPath(g, -0.3, 0, 1.06, 0.86, C.c, L[0], L[1], u, 0);
      for (let k = 0; k < 6; k++) { const x = -1.08 + k * 0.3, ry = 0.5 + Math.sin(k / 5 * Math.PI) * 0.2; bPlate(g, x, 0, 0.24, ry, C.p, L, u, 0.9); bSpike(g, x + 0.04, 0, Math.PI, 0.18, 0.05, C.s, L, u); }
      for (let s = -1; s <= 1; s += 2) bSac(g, -0.4, s * 0.64, 0.34, 0.21, L, u, 0.95); },
    front(g, C, L, u) { bPlate(g, 0.86, 0, 0.4, 0.45, C.h, L, u, 1);
      for (let s = -1; s <= 1; s += 2) { bSpike(g, 0.8, s * 0.3, s * 2.5, 0.4, 0.08, C.s, L, u); bSpike(g, 1.05, s * 0.3, s * 0.9, 0.22, 0.05, C.s, L, u); }
      g.fillStyle = '#1a0702'; bE(g, 1.16, 0, 0.1, 0.2); g.fill(); bEyes(g, 1.0, 0, 0.28, 0.06, u); } },
};
function bugPx() { return clamp(Math.round(BASE_SCALE * DPR * 4) / 4, 1, 3); }
function bugCheck() { // also bakes a few missing sprites per frame in the background so new bugs never stall a frame
  const px = bugPx();
  if (BUG_SPR.px === px) { if (BUG_SPR.bt !== G.t && BUG_SPR.q < 455) { BUG_SPR.bt = G.t; for (let n = 0; n < 4 && BUG_SPR.q < 455; n++, BUG_SPR.q++) { const q = BUG_SPR.q, t = BUG_ORDER[q / 65 | 0], i = q % 65, R = ALIENS[t].r;
    if (i < 48) bugSprite(t, R, i & 1 ? 'f' : 'a', i >> 1); else if (i < 64) bugLegFrame(t, R, i - 48); else bugCorpse(t, R); } } return; }
  BUG_SPR.q = 0;
  BUG_SPR.px = px; BUG_SPR.c = {}; BUG_SPR.sil = {}; BUG_SPR.corpse = {}; BUG_SPR.legs = {};
  if (!BUG_SPR.shadow) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(0.55, 'rgba(0,0,0,.36)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); BUG_SPR.shadow = c; }
}
function bakeBugPart(type, R, part, la, dark) { // part 'a' or 'f'; la = light angle in the bug's frame
  const A = BUG_ART[type], b = A[part], k = BUG_SPR.px * BUG_VS[type] * R, pad = 2;
  const c = document.createElement('canvas'); c.width = Math.ceil((b[2] - b[0]) * k) + pad * 2; c.height = Math.ceil((b[3] - b[1]) * k) + pad * 2;
  const g = c.getContext('2d'); g.translate(pad - b[0] * k, pad - b[1] * k); g.scale(k, k); g.lineJoin = 'round'; g.lineCap = 'round';
  const C = dark ? BUG_DARK[type] : BUG_COL[type];
  (part === 'a' ? A.abd : A.front)(g, C, [Math.cos(la), Math.sin(la)], 1 / (BUG_VS[type] * R));
  c.ox = b[0] - pad / k; c.oy = b[1] - pad / k; c.w = c.width / k; c.h = c.height / k; // placement in R units
  return c;
}
const BUG_DARK = {}; // corpse palette: charred, desaturated
for (const t in BUG_COL) { const C = BUG_COL[t], d = c => [c[0] * 0.34 + 12 | 0, c[1] * 0.3 + 10 | 0, c[2] * 0.28 + 8 | 0]; BUG_DARK[t] = { c: d(C.c), p: d(C.p), h: d(C.h), s: d(C.s || C.p), lg: ['#140a04', '#3e2612', '#5e4022'] }; }
function bugSprite(type, R, part, bucket) {
  const key = type + part + bucket; let c = BUG_SPR.c[key];
  if (!c) { c = BUG_SPR.c[key] = bakeBugPart(type, R, part, bucket / BUG_NB * TAU, false);
    if (!BUG_SPR.sil[type + part]) { const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const g = s.getContext('2d'); // white silhouette for hurt flashes
      g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, s.width, s.height); BUG_SPR.sil[type + part] = s; } }
  return c;
}
/* legs: 2-bone IK toward feet that step in a tripod gait (stance pushes back, swing lifts and reaches forward); mode 1 = curled (corpses) */
function bugLegs(g, a, R, w, spread, mode, C) {
  const ph0 = a.gait != null ? a.gait * 1.4 : a.leg * 13, L1 = R * spread * 0.45, L2 = R * spread * 0.56, P = BUG_LEG;
  for (let i = 0; i < 6; i++) {
    const k = (i >> 1) - 1, side = i & 1 ? 1 : -1, ph = ph0 + ((k === 0) !== (side > 0) ? 0 : Math.PI);
    const sw = Math.sin(ph), lift = Math.max(0, Math.cos(ph)), hx = k * R * 0.3, hy = side * R * 0.26;
    let fx, fy;
    if (mode) { // dead: femur sticks out, tibia folds back over the belly
      const o = i * 6, kx = hx + R * (0.08 + k * 0.2), ky = hy + side * R * (0.18 + spread * 0.22);
      P[o] = hx; P[o + 1] = hy; P[o + 2] = kx; P[o + 3] = ky; P[o + 4] = kx + R * (0.12 - k * 0.06); P[o + 5] = ky - side * R * (0.12 + spread * 0.12); continue;
    } else { fx = hx + k * R * spread * 0.4 + sw * R * spread * 0.2; fy = hy + side * R * spread * (0.6 - Math.abs(k) * 0.06 + lift * 0.1); }
    let dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy) || 1; const dm = (L1 + L2) * 0.97;
    if (d > dm) { fx = hx + dx / d * dm; fy = hy + dy / d * dm; dx = fx - hx; dy = fy - hy; d = dm; }
    const bend = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)) * (k < 0 ? side : -side) * (mode ? -1.4 : 1), ka = Math.atan2(dy, dx) + bend;
    const o = i * 6; P[o] = hx; P[o + 1] = hy; P[o + 2] = hx + Math.cos(ka) * L1; P[o + 3] = hy + Math.sin(ka) * L1; P[o + 4] = fx; P[o + 5] = fy;
  }
  const passes = 3;
  for (let pass = 0; pass < passes; pass++) {
    g.strokeStyle = C.lg[pass]; const ww = pass === 0 ? w + 1.6 : pass === 1 ? w : w * 0.32;
    for (let seg = 0; seg < 2; seg++) {
      g.lineWidth = seg ? ww * 0.62 : ww; g.beginPath();
      for (let i = 0; i < 6; i++) { const o = i * 6 + seg * 2; g.moveTo(P[o] + (pass === 2 ? -0.3 : 0), P[o + 1] - (pass === 2 ? 0.3 : 0)); g.lineTo(P[o + 2] + (pass === 2 ? -0.3 : 0), P[o + 3] - (pass === 2 ? 0.3 : 0)); }
      g.stroke();
    }
  }
}
function bugLegFrame(type, R, f) { // legs baked per gait frame (BUG_LF per stride), drawn in the bug's frame
  const arr = BUG_SPR.legs[type] || (BUG_SPR.legs[type] = []); let c = arr[f]; if (c) return c;
  const LW = BUG_LEGW[type], e = R * (0.32 + LW[1] * 1.05) + LW[0] + 2, k = BUG_SPR.px * BUG_VS[type], sz = Math.ceil(e * 2 * k);
  c = arr[f] = document.createElement('canvas'); c.width = c.height = sz; c.e = e / R; // size in R units
  const g = c.getContext('2d'); g.translate(sz / 2, sz / 2); g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round';
  LEG_STUB.gait = f / BUG_LF * TAU / 1.4; bugLegs(g, LEG_STUB, R, LW[0], LW[1], 0, BUG_COL[type]);
  return c;
}
const BUG_LEGW = { skitter: [2.2, 1.75], hunter: [1.9, 2.15], spitter: [2.6, 1.55], spewer: [3.2, 1.5], brute: [4.4, 1.3], charger: [4.6, 1.28], titan: [7, 1.25] };
function bugJaws(a, R, open, dark) { // animated mandibles (and antennae on the small ones)
  const t = a.type, big = t === 'brute' || t === 'charger' || t === 'titan';
  const hx = R * (t === 'skitter' ? 0.92 : t === 'hunter' ? 0.98 : t === 'spitter' ? 0.92 : t === 'spewer' ? 0.98 : t === 'charger' ? 1.12 : t === 'titan' ? 1.18 : 1.1);
  ctx.fillStyle = dark ? '#5a4a36' : BUG.mand; ctx.strokeStyle = dark ? '#1a0e06' : '#3c1e0a'; ctx.lineWidth = big ? 1.6 : 1.1;
  const m = R * (big ? 0.75 : t === 'hunter' ? 0.62 : 0.5), wd = R * (big ? 0.16 : 0.1); ctx.beginPath();
  for (let s = -1; s <= 1; s += 2) { // both mandibles in one path, each rotated about its base
    const bx = hx, by = s * R * (big ? 0.16 : 0.12), c = Math.cos(s * open), n = Math.sin(s * open), P = (x, y) => [bx + x * c - y * n, by + x * n + y * c];
    let q = P(0, -s * wd * 0.6); ctx.moveTo(q[0], q[1]);
    q = P(m * 0.7, s * wd * 1.6); const q2 = P(m, -s * wd * 0.2); ctx.quadraticCurveTo(q[0], q[1], q2[0], q2[1]);
    q = P(m * 0.55, s * wd * 0.6); const q3 = P(0, s * wd * 0.6); ctx.quadraticCurveTo(q[0], q[1], q3[0], q3[1]); ctx.closePath();
  }
  ctx.fill(); ctx.stroke();
  if (!dark && (t === 'skitter' || t === 'hunter')) { // twitching antennae
    const tw = Math.sin(G.t * 7 + a.leg * 3) * 0.25, hx2 = R * 0.82;
    ctx.strokeStyle = '#3c1e0a'; ctx.lineWidth = 1; ctx.beginPath();
    for (let s = -1; s <= 1; s += 2) { ctx.moveTo(hx2, s * R * 0.16); ctx.quadraticCurveTo(hx2 + R * 0.5, s * R * (0.45 + tw * s), hx2 + R * 0.75, s * R * (0.75 + tw)); }
    ctx.stroke();
  }
}
function drawAlien(a) {
  bugCheck();
  const s = a.emerge > 0 ? clamp(1 - a.emerge / 0.5, 0.05, 1) : 1; /* emerge can exceed 0.5 for later aliens in a group */
  const R = a.r, t = a.type, A = BUG_ART[t] || BUG_ART.skitter, vs = BUG_VS[t] || 1.35, C = BUG_COL[t] || BUG_COL.skitter, LW = BUG_LEGW[t] || BUG_LEGW.skitter;
  const crouch = t === 'hunter' && a.state === 1, ang = a.ang;
  ctx.save(); ctx.translate(a.x + R * 0.22, a.y + R * 0.32); ctx.rotate(ang); // soft contact shadow, offset away from the light
  ctx.drawImage(BUG_SPR.shadow, -R * 1.55 * s * vs, -R * 1.05 * s * vs, R * 3.1 * s * vs, R * 2.1 * s * vs);
  ctx.restore();
  ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(ang);
  ctx.scale(s * vs * (crouch ? 0.85 : 1), s * vs * (crouch ? 1.12 : 1)); // hunters crouch before a leap
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  { const ph = (a.gait != null ? a.gait * 1.4 : a.leg * 13) / TAU * BUG_LF, lf = bugLegFrame(t, R, ((Math.round(ph) % BUG_LF) + BUG_LF) % BUG_LF); ctx.drawImage(lf, -lf.e * R, -lf.e * R, lf.e * 2 * R, lf.e * 2 * R); }
  let la = (BUG_LA - ang) / TAU * BUG_NB; la = ((Math.round(la) % BUG_NB) + BUG_NB) % BUG_NB;
  const sa = bugSprite(t, R, 'a', la), sf = bugSprite(t, R, 'f', la), fl = a.flash > 0 ? Math.min(1, a.flash / 0.06) * 0.9 : 0;
  const ph = a.gait != null ? a.gait * 1.4 : a.leg * 13, sway = Math.sin(ph) * (t === 'titan' || t === 'brute' || t === 'charger' ? 0.035 : 0.07), pv = A.piv * R;
  const go = ctx.globalCompositeOperation;
  ctx.save(); ctx.translate(pv, 0); ctx.rotate(sway); ctx.translate(-pv, 0);
  if (t === 'spitter' || t === 'spewer') { const br = 1 + Math.sin(G.t * 3 + a.leg) * 0.025; ctx.translate(-R * 0.6, 0); ctx.scale(br, br); ctx.translate(R * 0.6, 0); } // breathing sac
  ctx.drawImage(sa, sa.ox * R, sa.oy * R, sa.w * R, sa.h * R);
  if (t === 'spitter' || t === 'spewer' || t === 'titan') { // the bile glows and throbs
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,170,40,' + (0.14 + 0.12 * Math.sin(G.t * 5 + a.leg)) + ')';
    if (t === 'titan') { for (let sd = -1; sd <= 1; sd += 2) { bE(ctx, -R * 0.4, sd * R * 0.64, R * 0.3, R * 0.18); ctx.fill(); } }
    else { bE(ctx, -R * 0.66, 0, R * 0.7, R * 0.56); ctx.fill(); }
    ctx.globalCompositeOperation = go;
  }
  if (a.d && a.d.rear) { const pu = 0.6 + 0.4 * Math.sin(G.t * 4 + a.leg); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,140,40,' + (0.18 + 0.32 * pu) + ')'; bE(ctx, -R * 1.0, 0, R * 0.26, R * 0.32); ctx.fill(); ctx.globalCompositeOperation = go; } // soft weak spot pulses
  if (fl) { const si = BUG_SPR.sil[t + 'a']; ctx.globalAlpha = fl; ctx.drawImage(si, sa.ox * R, sa.oy * R, sa.w * R, sa.h * R); ctx.globalAlpha = 1; }
  ctx.restore();
  const open = 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(G.t * (a.aggro ? 11 : 4) + a.leg * 5)) + (a.state === 1 ? 0.25 : 0);
  bugJaws(a, R, open, false);
  ctx.drawImage(sf, sf.ox * R, sf.oy * R, sf.w * R, sf.h * R);
  if (fl) { const si = BUG_SPR.sil[t + 'f']; ctx.globalAlpha = fl; ctx.drawImage(si, sf.ox * R, sf.oy * R, sf.w * R, sf.h * R); ctx.globalAlpha = 1; }
  if (t === 'titan' && a.state >= 1) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,220,120,.9)'; bE(ctx, R * 1.16, 0, R * (a.state === 1 ? 0.1 + 0.05 * Math.sin(G.t * 30) : 0.16), R * (a.state === 1 ? 0.16 + 0.06 * Math.sin(G.t * 30) : 0.24)); ctx.fill(); ctx.globalCompositeOperation = go; }
  if ((t === 'brute' || t === 'charger') && a.state === 1 && Math.sin(G.t * 40) > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,110,50,.35)'; bE(ctx, 0, 0, R * 1.1, R * 0.85); ctx.fill(); ctx.globalCompositeOperation = go; } // winding up
  if (a.burn > 0 || a.slow > 0) { // on fire: charred with a flicker; gassed: sickly green
    if (a.burn > 0) { ctx.fillStyle = 'rgba(40,15,5,.35)'; bE(ctx, -R * 0.2, 0, R * 0.95, R * 0.7); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,120,30,' + (0.25 + 0.15 * Math.sin(G.t * 25 + a.leg * 7)) + ')'; bE(ctx, -R * 0.2, 0, R * 1.05, R * 0.8); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(140,220,80,.25)'; bE(ctx, -R * 0.2, 0, R * 1.0, R * 0.75); ctx.fill(); }
    ctx.globalCompositeOperation = go;
  }
  ctx.restore();
  if (a.calling > 0) { bar(a.x, a.y - a.r - 22, 44, 1 - a.calling / a.callMax, '#ff9a3a'); ctx.fillStyle = Math.sin(G.t * 16) > 0 ? '#ff9a3a' : '#fff'; ctx.font = '700 16px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', a.x, a.y - a.r - 26); }
  if (a.stun > 0) { ctx.strokeStyle = 'rgba(140,220,255,' + (0.5 + 0.4 * Math.sin(G.t * 12)) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(a.x, a.y, a.r + 5, 0, TAU); ctx.stroke(); }
  if ((t === 'brute' || t === 'charger' || t === 'spewer') && a.hp < a.max) bar(a.x, a.y - a.r - 14, 44, a.hp / a.max, '#ff6b4a');
  if (t === 'titan') {
    bar(a.x, a.y - a.r - 24, 140, a.hp / a.max, '#ffb21e');
    ctx.fillStyle = '#ffb21e'; ctx.font = '700 13px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('BILE TITAN', a.x, a.y - a.r - 30);
    if (a.state === 2) { // bile beam
      const ca = Math.cos(a.beamA), sa2 = Math.sin(a.beamA), x0 = a.x + ca * a.r, y0 = a.y + sa2 * a.r, bl = a.beamL == null ? 380 : a.beamL, x1 = x0 + ca * bl, y1 = y0 + sa2 * bl;
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,160,30,.3)'; ctx.lineWidth = 30 + Math.sin(G.t * 40) * 4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,210,90,.8)'; ctx.lineWidth = 11; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,220,.9)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}
/* corpse decal: the bug flipped on its back with its legs curled, charred; baked once per type; fades after 20 s */
const CORPSE_STUB = { type: 'skitter', leg: 0, state: 0 };
function bugCorpse(type, R) {
  let c = BUG_SPR.corpse[type]; if (c) return c;
  const A = BUG_ART[type], vs = BUG_VS[type], k = BUG_SPR.px * vs, e = R * 2.2, sz = Math.ceil(e * 2 * k);
  c = BUG_SPR.corpse[type] = document.createElement('canvas'); c.width = c.height = sz; c.e = e / R;
  const g = c.getContext('2d'); g.translate(sz / 2, sz / 2); g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round';
  const L = [LIGHT_X, -LIGHT_Y], u = 1 / (vs * R), C = BUG_DARK[type], LW = BUG_LEGW[type];
  g.fillStyle = 'rgba(0,0,0,.35)'; bE(g, R * 0.1, 0, R * 1.3, R * 0.9); g.fill();
  BUG_SPR.dk = true; g.save(); g.scale(R, R); A.abd(g, C, L, u); A.front(g, C, L, u); g.restore(); BUG_SPR.dk = false;
  g.fillStyle = 'rgba(90,60,10,.45)'; bE(g, -R * 0.4, R * 0.1, R * 0.45, R * 0.3); g.fill(); // burst belly
  CORPSE_STUB.type = type; bugLegs(g, CORPSE_STUB, R, LW[0] * 0.9, LW[1], 1, C);
  return c;
}
function drawCorpse(d) {
  const age = G.t - d.t0;
  if (age > 20) { d.on = false; return; }
  if (!BUG_ART[d.type]) return;
  bugCheck();
  const c = bugCorpse(d.type, d.r), vs = BUG_VS[d.type], sink = 1 - Math.min(1, age / 20) * 0.12; // slowly settles
  ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot + 0.4); ctx.scale(vs * sink, -vs * sink);
  ctx.globalAlpha = Math.min(1, (20 - age) / 3) * 0.92;
  ctx.drawImage(c, -c.e * d.r, -c.e * d.r, c.e * 2 * d.r, c.e * 2 * d.r);
  ctx.restore(); ctx.globalAlpha = 1;
}

/* ---------- sentries ---------- */
const TURRET_PER = { sentry: 0.085, mortar: 2.2, rsentry: 1.6 }; // fire periods, only used for the recoil look
function metalFill(x0, y0, x1, y1, c0, c1, c2) { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, c0); g.addColorStop(0.5, c1); g.addColorStop(1, c2); return g; }
function drawTurret(t) {
  const p = G.player, D = TURRET_DEF[t.type], showRing = t.ringT > 0 || (!p.dead && d2(p.x, p.y, t.x, t.y) < 60 * 60);
  if (showRing) { // range: shown for a few seconds after landing, and while you stand next to it
    const a = t.ringT > 0 ? Math.min(1, t.ringT) : 0.7;
    ctx.setLineDash([8, 10]); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(120,255,110,' + 0.35 * a + ')';
    ctx.beginPath(); ctx.arc(t.x, t.y, D.range, 0, TAU); ctx.stroke();
    if (D.minR) { ctx.strokeStyle = 'rgba(255,120,80,' + 0.3 * a + ')'; ctx.beginPath(); ctx.arc(t.x, t.y, D.minR, 0, TAU); ctx.stroke(); }
    ctx.setLineDash([]);
  }
  bugCheck(); ctx.drawImage(BUG_SPR.shadow, t.x - 22, t.y - 18, 52, 44); // soft contact shadow
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) { // tripod legs with a lit edge and foot pads
    ctx.strokeStyle = pass ? '#6a7078' : '#1e2024'; ctx.lineWidth = pass ? 1.4 : 4; ctx.beginPath();
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5; ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + Math.cos(a) * 22, t.y + Math.sin(a) * 22); }
    ctx.stroke();
  }
  ctx.fillStyle = '#2a2d31'; for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5; ctx.beginPath(); ctx.arc(t.x + Math.cos(a) * 22, t.y + Math.sin(a) * 22, 3, 0, TAU); ctx.fill(); }
  { const g = ctx.createRadialGradient(t.x + LIGHT_X * 6, t.y + LIGHT_Y * 6, 1, t.x, t.y, 14); g.addColorStop(0, '#9aa0a8'); g.addColorStop(0.6, '#4a4f56'); g.addColorStop(1, '#202226'); // turntable
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(t.x, t.y, 13, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 1.2; ctx.stroke(); }
  const per = TURRET_PER[t.type] * (hasModule('robotics', 3) ? 0.77 : 1), dur = Math.min(0.07, per * 0.6), kick = clamp((t.fireT - per + dur) / dur, 0, 1);
  const la = Math.atan2(LIGHT_Y, LIGHT_X) - t.ang, lx = Math.cos(la), ly = Math.sin(la); // light in the turret's frame
  const M = (x0, y0, w, h) => metalFill(x0 + w / 2 - lx * w / 2, y0 + h / 2 - ly * h / 2, x0 + w / 2 + lx * w / 2, y0 + h / 2 + ly * h / 2, '#2a2d32', '#5c6168', '#a8aeb6');
  ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.ang);
  ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.lineWidth = 1;
  if (t.type === 'mortar') {
    const rc = kick * 5;
    ctx.fillStyle = M(-14, -14, 28, 28); ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = M(2 - rc, -6, 20, 12); ctx.fillRect(2 - rc, -6, 20, 12); ctx.strokeRect(2 - rc, -6, 20, 12);
    ctx.fillStyle = '#3a3e44'; ctx.fillRect(5 - rc, -6.5, 2, 13); ctx.fillRect(14 - rc, -6.5, 2, 13); // bands
    ctx.fillStyle = '#0c0d0f'; ctx.beginPath(); ctx.arc(22 - rc, 0, 5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#6a7078'; ctx.lineWidth = 1.2; ctx.stroke();
    if (kick > 0.4) { ctx.fillStyle = 'rgba(200,200,190,' + kick * 0.5 + ')'; ctx.beginPath(); ctx.arc(26, 0, 6 + (1 - kick) * 8, 0, TAU); ctx.fill(); }
    ctx.fillStyle = (Math.sin(G.t * 4) > 0) ? '#7dff5a' : '#2a6a1a'; ctx.beginPath(); ctx.arc(-7, 0, 3, 0, TAU); ctx.fill();
  } else if (t.type === 'rsentry') {
    const rc = kick * 4;
    ctx.fillStyle = M(-12, -12, 22, 24); ctx.fillRect(-12, -12, 22, 24); ctx.strokeRect(-12, -12, 22, 24);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-12, -12, 22, 3);
    for (const yy of [-10, 2]) { ctx.fillStyle = M(4 - rc, yy, 20, 8); ctx.fillRect(4 - rc, yy, 20, 8); ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeRect(4 - rc, yy, 20, 8); ctx.fillStyle = '#1a1c20'; ctx.fillRect(8 - rc, yy + 0.5, 1.5, 7); } // twin launch tubes
    ctx.fillStyle = '#ff8a3a'; ctx.fillRect(22 - rc, -9, 3, 6); ctx.fillRect(22 - rc, 3, 3, 6);
    if (kick > 0.3) { const go = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,170,80,' + kick * 0.6 + ')'; ctx.beginPath(); ctx.arc(-14, -6, 5 * kick, 0, TAU); ctx.arc(-14, 6, 5 * kick, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = go; } // backblast
    ctx.fillStyle = (Math.sin(G.t * 4) > 0) ? '#ffb070' : '#7a3a10'; ctx.beginPath(); ctx.arc(-6, 0, 3, 0, TAU); ctx.fill();
  } else {
    const bar2 = t.ammo & 1, rc = kick * 3.5; // barrels fire in turn
    for (const [yy, b] of [[-5, 0], [2, 1]]) { const r = b === bar2 ? rc : 0; ctx.fillStyle = '#1a1c20'; ctx.fillRect(10 - r, yy, 18, 3); ctx.fillStyle = 'rgba(170,180,190,.45)'; ctx.fillRect(11 - r, yy, 16, 0.8); ctx.fillStyle = '#0a0b0d'; ctx.fillRect(25 - r, yy - 0.5, 3, 4); }
    ctx.fillStyle = M(-11, -11, 22, 22); ctx.fillRect(-11, -11, 22, 22); ctx.strokeRect(-11, -11, 22, 22);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-11, -11, 22, 3);
    ctx.fillStyle = '#2c2f34'; ctx.fillRect(-9, 4, 9, 5); // ammo box
    ctx.fillStyle = 'rgba(255,60,50,.35)'; ctx.beginPath(); ctx.arc(4, -4, 6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff3a32'; ctx.beginPath(); ctx.arc(4, -4, 2.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd0c8'; ctx.beginPath(); ctx.arc(3.4, -4.6, 0.9, 0, TAU); ctx.fill();
    if (kick > 0.35) { const yy = bar2 ? 3.5 : -3.5, fl = 6 + Math.random() * 6, go = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; // muzzle flash
      ctx.fillStyle = 'rgba(255,190,90,' + kick * 0.85 + ')'; ctx.beginPath(); ctx.moveTo(28, yy - 2.5); ctx.lineTo(28 + fl, yy); ctx.lineTo(28, yy + 2.5); ctx.lineTo(30, yy + 4); ctx.lineTo(29, yy); ctx.lineTo(30, yy - 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,220,' + kick + ')'; ctx.beginPath(); ctx.arc(29.5, yy, 1.8, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = go; }
  }
  ctx.restore();
  const low = (t.life < 5 || t.ammo <= Math.ceil(t.maxAmmo * 0.1)) && Math.sin(G.t * 14) > 0; // ammo bar (colour) over time bar (grey); blinks near the end
  bar(t.x, t.y - 31, 34, t.ammo / t.maxAmmo, low ? '#ff5a3c' : t.type === 'mortar' ? '#7dff5a' : t.type === 'rsentry' ? '#ff9a3a' : '#4fc3ff');
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(t.x - 18, t.y - 25, 36, 3); ctx.fillStyle = low ? '#ff9a7a' : '#aab4c0'; ctx.fillRect(t.x - 17, t.y - 24.5, 34 * clamp(t.life / t.maxLife, 0, 1), 2);
}

/* ---------- stratagem area effects ---------- */
function drawAreaUnder(vis) { // drawn under the aliens
  ctx.globalCompositeOperation = 'lighter';
  for (const f of G.fires) {
    if (!vis(f.x, f.y, f.r * 1.5)) continue;
    const fade = Math.min(1, f.life / 1.5);
    ctx.globalAlpha = 0.2 * fade; ctx.drawImage(lightSprite('255,110,30'), f.x - f.r * 1.3, f.y - f.r * 1.3, f.r * 2.6, f.r * 2.6);
    for (let k = 0; k < 7; k++) { // flame tongues stretched upwards
      const a = k * 0.9 + f.x * 0.01, rr = f.r * 0.62 * (((k * 37) % 10) / 10), tx = f.x + Math.cos(a) * rr, ty = f.y + Math.sin(a) * rr * 0.8;
      const fl = 0.6 + 0.4 * Math.sin(G.t * 14 + k * 1.7 + f.y), h = f.r * 0.6 * fl;
      ctx.globalAlpha = 0.32 * fade * fl; ctx.drawImage(softSprite('#ff8a2a'), tx - h * 0.35, ty - h, h * 0.7, h * 1.3);
      ctx.globalAlpha = 0.25 * fade * fl; ctx.drawImage(softSprite('#ffe08a'), tx - h * 0.15, ty - h * 0.6, h * 0.3, h * 0.7);
    }
    for (let k = 0; k < 2; k++) { const wob = Math.sin(G.t * 7 + k * 2 + f.x) * 4; ctx.globalAlpha = 0.07 * fade; ctx.drawImage(softSprite('#ffb060'), f.x - f.r * 0.6 + wob, f.y - f.r * (1 + k * 0.4), f.r * 1.2, f.r * 0.9); } // heat shimmer
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const g of G.gas) { // toxic cloud: drifting green puffs
    if (!vis(g.x, g.y, g.r * 1.5)) continue;
    const fade = Math.min(1, g.life / 1.5, (g.max - g.life) / 0.4);
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7 + G.t * 0.25 * (k % 2 ? 1 : -1), rr = g.r * (0.25 + 0.55 * ((k * 41) % 10) / 10), x = g.x + Math.cos(a) * rr, y = g.y + Math.sin(a) * rr * 0.85, s = g.r * (0.7 + 0.2 * Math.sin(G.t * 1.3 + k));
      ctx.globalAlpha = 0.28 * fade; ctx.drawImage(softSprite('#8fdc5a'), x - s, y - s, s * 2, s * 2);
    }
  }
  ctx.globalAlpha = 1;
  for (const m of G.mines) {
    if (!vis(m.x, m.y, 10)) continue;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(m.x + 1.5, m.y + 2, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3e4246'; ctx.beginPath(); ctx.arc(m.x, m.y, 6.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6e7276'; ctx.beginPath(); ctx.arc(m.x - 1, m.y - 1, 3.5, 0, TAU); ctx.fill();
    const on = m.arm > 0 ? Math.sin(m.blink * 20) > 0 : Math.sin(m.blink * 4) > 0.3;
    ctx.fillStyle = m.arm > 0 ? '#ffd23c' : on ? '#ff3a32' : '#5a1410'; ctx.beginPath(); ctx.arc(m.x, m.y, 1.8, 0, TAU); ctx.fill();
  }
}
function drawBile(vis) {
  for (const pu of G.puddles) {
    if (!vis(pu.x, pu.y, pu.r)) continue;
    const f = Math.min(1, pu.life / 1), r = pu.r, sd = (pu.x * 7 + pu.y * 3) % 6.28;
    ctx.fillStyle = 'rgba(90,50,4,' + 0.5 * f + ')'; ctx.beginPath(); ctx.ellipse(pu.x + 2, pu.y + 2, r * 1.04, r * 0.84, sd, 0, TAU); ctx.fill(); // wet dark edge
    ctx.fillStyle = 'rgba(214,128,12,' + 0.55 * f + ')'; ctx.beginPath(); ctx.ellipse(pu.x, pu.y, r, r * 0.8, sd, 0, TAU);
    for (let k = 0; k < 3; k++) { const a = sd + k * 2.1; ctx.moveTo(pu.x + Math.cos(a) * r * 1.15, pu.y + Math.sin(a) * r * 0.95); ctx.arc(pu.x + Math.cos(a) * r * 0.95, pu.y + Math.sin(a) * r * 0.78, r * 0.2, 0, TAU); } // splash lobes
    ctx.fill();
    ctx.fillStyle = 'rgba(255,196,60,' + 0.55 * f + ')'; ctx.beginPath(); ctx.ellipse(pu.x - r * 0.12, pu.y - r * 0.12, r * 0.62, r * 0.46, sd, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,248,210,' + 0.55 * f + ')'; ctx.beginPath(); ctx.ellipse(pu.x + LIGHT_X * r * 0.35, pu.y + LIGHT_Y * r * 0.3, r * 0.22, r * 0.08, -0.6, 0, TAU); ctx.fill(); // gloss
    const bt = (G.t * 1.3 + sd) % 1; // a bubble swells and pops
    ctx.strokeStyle = 'rgba(255,230,140,' + 0.6 * f * (1 - bt) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(pu.x + Math.cos(sd * 3) * r * 0.4, pu.y + Math.sin(sd * 3) * r * 0.3, 1.5 + bt * 3, 0, TAU); ctx.stroke();
  }
  for (const l of G.lobs) { // ground marker where the glob will land
    const f = l.t / l.flight;
    ctx.fillStyle = 'rgba(255,140,20,' + 0.12 * f + ')'; ctx.beginPath(); ctx.arc(l.tx, l.ty, 60 * (1.3 - 0.3 * f), 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,160,30,' + (0.4 + 0.5 * f) + ')'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(l.tx, l.ty, 60 * (1.3 - 0.3 * f), 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  }
}
function drawLobs() {
  for (const l of G.lobs) {
    const f = l.t / l.flight, x = lerp(l.sx, l.tx, f), y = lerp(l.sy, l.ty, f), h = Math.sin(f * Math.PI) * 140;
    const f0 = Math.max(0, f - 0.05), x0 = lerp(l.sx, l.tx, f0), y0 = lerp(l.sy, l.ty, f0) - Math.sin(f0 * Math.PI) * 140; // where it was a moment ago: the trail
    const sh = 1 - h / 260;
    ctx.fillStyle = 'rgba(0,0,0,' + 0.35 * sh + ')'; ctx.beginPath(); ctx.ellipse(x, y, 8 * sh, 4.5 * sh, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,160,30,.45)'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y - h); ctx.stroke();
    const g = ctx.createRadialGradient(x - 2.5, y - h - 2.5, 0.5, x, y - h, 8); g.addColorStop(0, '#fff3c0'); g.addColorStop(0.35, '#ffb21e'); g.addColorStop(1, '#a85a08');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - h, 7.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffb21e'; ctx.beginPath(); ctx.arc(x + Math.sin(G.t * 20) * 3, y - h + 7, 2, 0, TAU); ctx.fill(); // drip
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
    ctx.strokeStyle = 'rgba(200,245,255,' + 0.8 * blink + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(s.life / s.max, 0, 1)); ctx.stroke(); // time left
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

/* ---------- objectives as places ---------- */
function hazardStrip(x, y, w, h, vertical) { // yellow/black diagonal stripes
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = '#16171a'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#f2c230';
  const L = vertical ? h : w;
  for (let i = -2; i < L / 6 + 2; i++) { ctx.beginPath(); if (vertical) { ctx.moveTo(x, y + i * 12); ctx.lineTo(x + w, y + i * 12 - w); ctx.lineTo(x + w, y + i * 12 - w + 6); ctx.lineTo(x, y + i * 12 + 6); } else { ctx.moveTo(x + i * 12, y + h); ctx.lineTo(x + i * 12 + h, y); ctx.lineTo(x + i * 12 + h + 6, y); ctx.lineTo(x + i * 12 + 6, y + h); } ctx.fill(); }
  ctx.restore();
}
/* uplink: concrete pad with hazard edges, a dish that turns while uploading, console, blinking lights, cables to a generator */
function drawTerminal(t) {
  const x = t.x, y = t.y, P = 38;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - P + 6, y - P + 8, P * 2, P * 2);
  ctx.fillStyle = '#5a5d60'; ctx.fillRect(x - P, y - P, P * 2, P * 2);
  ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2; ctx.strokeRect(x - P, y - P, P * 2, P * 2);
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - P); ctx.lineTo(x, y + P); ctx.moveTo(x - P, y); ctx.lineTo(x + P, y); ctx.stroke();
  hazardStrip(x - P, y - P, P * 2, 6, false); hazardStrip(x - P, y - P, 6, P * 2, true);
  // cables to the generator
  ctx.strokeStyle = '#1a1b1e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 10, y + 16); ctx.quadraticCurveTo(x + 10, y + 34, x + 26, y + 22); ctx.moveTo(x + 12, y - 8); ctx.quadraticCurveTo(x + 30, y + 4, x + 27, y + 18); ctx.stroke();
  ctx.fillStyle = '#3e4a3c'; ctx.fillRect(x + 20, y + 16, 14, 12); ctx.fillStyle = '#2a3228'; ctx.fillRect(x + 22, y + 18, 10, 3);
  // console with a glowing screen
  ctx.fillStyle = '#2b2f35'; ctx.fillRect(x - 22, y + 8, 22, 16);
  ctx.fillStyle = t.done ? '#50dc8c' : t.unlocked ? '#4fc3ff' : (Math.sin(G.t * 4) > 0 ? '#ffd23c' : '#7a6a20'); ctx.fillRect(x - 19, y + 11, 16, 8);
  // dish: turns to face the sky while the upload runs, locks when done
  const da = t.done ? 0.6 : t.unlocked ? G.t * 0.8 : 0.2;
  ctx.save(); ctx.translate(x + 12, y - 10); ctx.rotate(da);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(4, 5, 15, 12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c9ccd0'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 12, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#9da1a6'; ctx.beginPath(); ctx.ellipse(1, 1, 10, 8, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3a3d42'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, -6); ctx.stroke(); ctx.fillStyle = '#3a3d42'; ctx.beginPath(); ctx.arc(9, -6, 2, 0, TAU); ctx.fill();
  ctx.restore();
  // blinking lights
  const on = t.done || Math.sin(G.t * 5) > 0;
  ctx.fillStyle = t.done ? '#5aff9a' : on ? '#ff3a2a' : '#5a1410';
  ctx.beginPath(); ctx.arc(x + P - 5, y - P + 10, 2.5, 0, TAU); ctx.arc(x - P + 10, y + P - 5, 2.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e8ecf1'; ctx.font = 'bold 13px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(t.label, x - 11, y + 36);
  if (t.done) drawBeam(x + 12, y - 10, '120,255,170', 0.35); // data beam
  else if (t.inside && !t.unlocked && !G.termPanel) { ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 14px "Barlow Condensed", sans-serif'; ctx.fillText('[E] ACTIVATE UPLINK', x, y - P - 12); }
}
/* extraction: hexagonal landing pad with hazard edges, 4 floodlights and a terminal at the edge */
function drawExtractPad(e, on) {
  const R = 96;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; ctx.lineTo(e.x + 8 + Math.cos(a) * R, e.y + 10 + Math.sin(a) * R); } ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#55585c'; ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; ctx.lineTo(e.x + Math.cos(a) * R, e.y + Math.sin(a) * R); } ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#16171a'; ctx.lineWidth = 8; ctx.stroke();
  ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 8; ctx.setLineDash([10, 10]); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(242,194,48,' + (on ? 0.9 : 0.4) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, 40, 0, TAU); ctx.stroke();
  ctx.fillStyle = 'rgba(242,194,48,' + (on ? 0.9 : 0.4) + ')'; ctx.font = 'bold 40px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('H', e.x, e.y + 14);
  for (let k = 0; k < 6; k += 1.5) { const a = (k | 0) / 6 * TAU, fx = e.x + Math.cos(a) * (R - 8), fy = e.y + Math.sin(a) * (R - 8); ctx.fillStyle = '#2b2f35'; ctx.fillRect(fx - 4, fy - 4, 8, 8); ctx.fillStyle = on ? '#fff6d0' : '#6a6a5a'; ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, TAU); ctx.fill(); }
  const tm = e.term; // terminal
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(tm.x - 9, tm.y - 7, 22, 18);
  ctx.fillStyle = '#2b2f35'; ctx.fillRect(tm.x - 11, tm.y - 9, 22, 18);
  ctx.fillStyle = on ? (Math.sin(G.t * 4) > 0 ? '#ffd23c' : '#9a7a20') : '#3a3a30'; ctx.fillRect(tm.x - 8, tm.y - 6, 16, 8);
  if (on && G.extractT < 0 && !G.shuttle) { ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 13px "Barlow Condensed", sans-serif'; ctx.fillText('CALL EXTRACTION HERE', tm.x, tm.y - 16); }
}
/* the Heron dropship: shadow sweeps in, then the ship with engine glows; the ramp drops when it has landed */
function drawHeron(s) {
  const x = s.x, y = s.y, h = s.h, lift = h * 0.35, sc = 1 + h / 1500;
  ctx.globalAlpha = clamp(0.5 - h / 1600, 0.12, 0.5); ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(x + h * 0.3, y + h * 0.4 + 6, 85 * sc, 40 * sc, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(x, y - lift); ctx.scale(sc, sc);
  if (s.ramp > 0) { ctx.fillStyle = '#6a7078'; ctx.fillRect(-62 - 34 * s.ramp, -13, 34 * s.ramp, 26); ctx.fillStyle = '#f2c230'; for (let k = 0; k < 3; k++) ctx.fillRect(-62 - 34 * s.ramp + 4 + k * 10, -2, 5, 4); }
  ctx.fillStyle = '#2e3339'; ctx.beginPath(); ctx.moveTo(-30, -26); ctx.lineTo(10, -60); ctx.lineTo(24, -60); ctx.lineTo(18, -24); ctx.closePath(); ctx.moveTo(-30, 26); ctx.lineTo(10, 60); ctx.lineTo(24, 60); ctx.lineTo(18, 24); ctx.closePath(); ctx.fill(); // wings
  ctx.fillStyle = '#3e444c'; ctx.beginPath(); ctx.moveTo(78, 0); ctx.lineTo(50, -24); ctx.lineTo(-64, -22); ctx.lineTo(-70, 0); ctx.lineTo(-64, 22); ctx.lineTo(50, 24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#4c535c'; ctx.fillRect(-50, -10, 90, 7); ctx.fillStyle = '#f2c230'; ctx.fillRect(-20, -22, 5, 44);
  ctx.fillStyle = '#1c2a36'; ctx.beginPath(); ctx.moveTo(72, 0); ctx.lineTo(52, -14); ctx.lineTo(40, -12); ctx.lineTo(40, 12); ctx.lineTo(52, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(160,230,255,.5)'; ctx.fillRect(48, -9, 10, 3);
  for (let sd = -1; sd <= 1; sd += 2) { ctx.fillStyle = '#23272c'; ctx.fillRect(12, sd * 48 - 7, 26, 14); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(lightSprite('255,160,70'), -4, sd * 48 - 16, 32, 32); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
}
/* props from earlier battles */
function drawProp(pr) {
  ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(pr.rot);
  if (pr.kind === 'wreckpod') {
    ctx.globalAlpha = 0.6; ctx.drawImage(ART.hazeDark, -40, -36, 80, 72); ctx.globalAlpha = 1;
    ctx.fillStyle = '#1e2227'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 8, 0.3, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#7a6420'; ctx.fillRect(-5, -6, 3, 12); ctx.fillStyle = '#2e3339'; ctx.beginPath(); ctx.moveTo(14, -3); ctx.lineTo(26, -10); ctx.lineTo(22, 2); ctx.closePath(); ctx.fill();
  } else if (pr.kind === 'brokensentry') {
    ctx.strokeStyle = '#26282c'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(18, 6); ctx.moveTo(0, 0); ctx.lineTo(-8, 16); ctx.moveTo(-4, 2); ctx.lineTo(-18, -8); ctx.stroke();
    ctx.fillStyle = '#4a4e54'; ctx.save(); ctx.rotate(0.9); ctx.fillRect(-10, -9, 20, 18); ctx.fillStyle = '#1e2024'; ctx.fillRect(8, -4, 14, 3); ctx.restore();
    ctx.fillStyle = 'rgba(20,14,10,.5)'; ctx.beginPath(); ctx.arc(6, 4, 8, 0, TAU); ctx.fill();
  } else if (pr.kind === 'bunker') {
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-16, -12, 36, 30);
    ctx.fillStyle = '#6a6d70'; ctx.fillRect(-18, -14, 36, 28); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.5; ctx.strokeRect(-18, -14, 36, 28);
    ctx.fillStyle = '#1a1b1e'; ctx.fillRect(-12, -4, 24, 4);
    for (let k = 0; k < 11; k++) { const a = -2.3 + k * 0.46, bx = Math.cos(a) * 38, by = Math.sin(a) * 34; ctx.fillStyle = k % 2 ? '#8a7a58' : '#9a8a64'; ctx.beginPath(); ctx.ellipse(bx, by, 9, 5.5, a + Math.PI / 2, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(40,30,16,.6)'; ctx.lineWidth = 1; ctx.stroke(); }
  } else { // a fallen soldier and a planted flag
    ctx.fillStyle = '#1a1f2b'; ctx.beginPath(); ctx.ellipse(-12, 2, 14, 9, 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b8b098'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 11, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8c0a6'; ctx.beginPath(); ctx.arc(10, -2, 6, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(110,20,10,.45)'; ctx.beginPath(); ctx.ellipse(-2, 6, 12, 6, 0, 0, TAU); ctx.fill();
    ctx.rotate(-pr.rot);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(22, -2, 26, 3);
    ctx.strokeStyle = '#2a2c30'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(20, -40); ctx.stroke();
    const wv = Math.sin(G.t * 4 + pr.x) * 3;
    ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.moveTo(20, -40); ctx.quadraticCurveTo(30, -42 + wv, 40, -38 + wv); ctx.lineTo(40, -26 + wv); ctx.quadraticCurveTo(30, -30 + wv, 20, -28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1a1f2b'; ctx.beginPath(); ctx.moveTo(26, -36); ctx.lineTo(32, -33 + wv * 0.5); ctx.lineTo(26, -30); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
/* outside the mission area: darkened ground fading into fog */
function drawOutside(w, L, T, R, B) {
  const F = 160;
  ctx.fillStyle = 'rgba(8,8,10,.6)';
  if (L < 0) ctx.fillRect(L, T, -L, B - T);
  if (R > w.W) ctx.fillRect(w.W, T, R - w.W, B - T);
  if (T < 0) ctx.fillRect(Math.max(0, L), T, Math.min(w.W, R) - Math.max(0, L), -T);
  if (B > w.H) ctx.fillRect(Math.max(0, L), w.H, Math.min(w.W, R) - Math.max(0, L), B - w.H);
  const band = (x0, y0, x1, y1, rx, ry, rw, rh) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(1, 'rgba(8,8,10,.35)'); ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh); };
  if (L < F) band(F, 0, 0, 0, 0, T, F, B - T);
  if (R > w.W - F) band(w.W - F, 0, w.W, 0, w.W - F, T, F, B - T);
  if (T < F) band(0, F, 0, 0, L, 0, R - L, F);
  if (B > w.H - F) band(0, w.H - F, 0, w.H, L, w.H - F, R - L, F);
  ctx.globalAlpha = 0.5;
  for (let k = 0; k < 14; k++) { // fog banks hugging the edge
    const s = 260, t = (k / 14) * (w.W + w.H) * 2 + G.t * 12;
    let x, y; const per = (w.W + w.H) * 2, u = ((t % per) + per) % per;
    if (u < w.W) { x = u; y = -90; } else if (u < w.W + w.H) { x = w.W + 90; y = u - w.W; } else if (u < w.W * 2 + w.H) { x = w.W * 2 + w.H - u; y = w.H + 90; } else { x = -90; y = per - u; }
    if (x + s < L || x - s > R || y + s < T || y - s > B) continue;
    ctx.drawImage(FX.cloud, x - s, y - s, s * 2, s * 2);
  }
  ctx.globalAlpha = 1;
}

/* ---------- Phase 4 props: spore tower, samples, black box, breaches ---------- */
function drawTower(t) {
  const pu = 0.6 + 0.4 * Math.sin(G.t * 3 + t.ph);
  const p = G.player;
  if (!t.dead && d2(p.x, p.y, t.x, t.y) < 800 * 800) { ctx.strokeStyle = 'rgba(255,90,40,.25)'; ctx.lineWidth = 2; ctx.setLineDash([14, 12]); ctx.beginPath(); ctx.arc(t.x, t.y, 500, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } // jamming range
  ctx.drawImage(ART.mound, t.x - 50, t.y - 50, 100, 100);
  if (t.dead) { ctx.fillStyle = 'rgba(20,10,4,.7)'; ctx.beginPath(); ctx.arc(t.x, t.y, 22, 0, TAU); ctx.fill(); return; }
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(t.x + 18, t.y + 16, 30, 16, 0.5, 0, TAU); ctx.fill();
  for (let k = 0; k < 6; k++) { // stalk segments rising towards the viewer
    const r = 24 - k * 3, x = t.x + k * 2, y = t.y - k * 7;
    ctx.fillStyle = k % 2 ? '#7a4a24' : '#9a5e2c'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(30,14,4,.6)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = t.flash > 0 ? '#fff' : 'rgba(255,140,40,' + (0.7 + 0.3 * pu) + ')'; ctx.beginPath(); ctx.arc(t.x + 12, t.y - 44, 9 + pu * 2, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,230,160,.8)'; ctx.beginPath(); ctx.arc(t.x + 10, t.y - 46, 3.5, 0, TAU); ctx.fill();
  if (t.flash > 0) t.flash -= 1 / 60;
  if (t.hp < t.max) bar(t.x, t.y - 66, 70, t.hp / t.max, '#ff9a3a');
  ctx.fillStyle = '#ff9a3a'; ctx.font = '700 12px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SPORE TOWER', t.x, t.y - 74);
}
function drawSamples(w, vis) {
  for (const sm of w.samples) {
    if (sm.taken || !vis(sm.x, sm.y, 20)) continue;
    const pu = 0.7 + 0.3 * Math.sin(G.t * 4 + sm.x), col = sm.rare ? '#ff9a3a' : '#7dff8a';
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(sm.x + 2, sm.y + 3, 6, 3.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a2d33'; ctx.fillRect(sm.x - 4, sm.y - 6, 8, 10);
    ctx.fillStyle = col; ctx.globalAlpha = pu; ctx.fillRect(sm.x - 2.5, sm.y - 4.5, 5, 7); ctx.globalAlpha = 1;
  }
  for (const sd of G.sampleDrops) {
    const pu = 0.5 + 0.5 * Math.sin(G.t * 6);
    ctx.strokeStyle = 'rgba(125,255,138,' + (0.4 + 0.5 * pu) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sd.x, sd.y, 18 + pu * 4, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#7dff8a'; ctx.font = '700 11px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SAMPLES', sd.x, sd.y - 26);
  }
  const p = G.player;
  for (const c of w.caches) { // supply caches: olive crate with a yellow stripe; E opens it
    if (!vis(c.x, c.y, 30)) continue;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-12, -6, 28, 18);
    ctx.fillStyle = c.open ? '#3a3f2e' : '#5c6440'; ctx.fillRect(-14, -9, 28, 18);
    ctx.fillStyle = c.open ? '#1a1c16' : '#e0c84a'; ctx.fillRect(-14, -2, 28, 3);
    if (c.open) { ctx.fillStyle = '#4a5034'; ctx.fillRect(-14, -16, 28, 6); }
    else { ctx.fillStyle = Math.sin(G.t * 4 + c.x) > 0 ? '#9dff6a' : '#2e4a1e'; ctx.fillRect(7, -7, 4, 3); }
    ctx.strokeStyle = 'rgba(20,22,16,.8)'; ctx.lineWidth = 1.5; ctx.strokeRect(-14, -9, 28, 18);
    ctx.restore();
    if (!c.open && d2(p.x, p.y, c.x, c.y) < 90 * 90) { ctx.fillStyle = '#e0c84a'; ctx.font = '700 11px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(d2(p.x, p.y, c.x, c.y) < 40 * 40 ? '[E] OPEN CACHE' : 'SUPPLY CACHE', c.x, c.y - 18); }
  }
  const bb = w.blackbox;
  if (bb && !bb.delivered && !bb.carried && vis(bb.x, bb.y, 20)) {
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(bb.x - 8, bb.y - 4, 20, 14);
    ctx.fillStyle = '#16181b'; ctx.fillRect(bb.x - 10, bb.y - 7, 20, 14); ctx.fillStyle = '#f2c230'; ctx.fillRect(bb.x - 10, bb.y - 1, 20, 2);
    ctx.fillStyle = Math.sin(G.t * 5) > 0 ? '#ff3a2a' : '#5a1410'; ctx.beginPath(); ctx.arc(bb.x + 6, bb.y - 4, 1.8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd23c'; ctx.font = '700 11px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('BLACK BOX', bb.x, bb.y - 14);
  }
}
function drawBreaches() {
  for (const b of G.breachEv) {
    const f = Math.min(1, b.t / 1.5), R = 70 * f, rr = mulberry32((b.x * 13 + b.y) | 0);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6 * f; ctx.drawImage(lightSprite('255,120,30'), b.x - R * 1.8, b.y - R * 1.8, R * 3.6, R * 3.6); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffb04a'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
    for (let k = 0; k < 9; k++) { let a = rr() * TAU, x = b.x, y = b.y; ctx.moveTo(x, y); for (let j = 0; j < 4; j++) { a += (rr() - 0.5) * 0.8; const l = R * (0.2 + rr() * 0.25); x += Math.cos(a) * l; y += Math.sin(a) * l; ctx.lineTo(x, y); } }
    ctx.stroke();
    if (b.t > 1.5) { ctx.fillStyle = '#140804'; ctx.beginPath(); ctx.ellipse(b.x, b.y, 24, 18, 0, 0, TAU); ctx.fill(); }
  }
}

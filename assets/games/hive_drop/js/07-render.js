/* ===================== render: canvas, world drawing, minimap ===================== */
const cv = $('cv'), ctx = cv.getContext('2d');
let VW = 1, VH = 1, DPR = 1, SCALE = 1, QUALITY = 1, vignette = null;
function resize() {
  VW = Math.max(1, innerWidth); VH = Math.max(1, innerHeight);
  DPR = Math.min(window.devicePixelRatio || 1, 2) * QUALITY;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  SCALE = clamp(Math.min(VW, VH) / 720, 0.42, 2.2);
  vignette = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.hypot(VW, VH) * 0.6);
  vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(0,0,0,.55)');
}
addEventListener('resize', resize);

/* ground pattern, rebuilt per planet */
let groundPat = null, groundPal = null;
function buildGround(pal) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = pal.ground; g.fillRect(0, 0, 256, 256);
  const r = mulberry32(99);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = pal.speck[(r() * pal.speck.length) | 0];
    g.globalAlpha = 0.5 + r() * 0.5;
    const s = 1 + r() * 3;
    g.fillRect(r() * 256, r() * 256, s, s);
  }
  g.globalAlpha = 1;
  groundPat = ctx.createPattern(c, 'repeat'); groundPal = pal;
}

/* minimap */
const mini = $('mini'), mctx = mini.getContext('2d');
let miniBase = null, miniT = 0;
function buildMinimapBase() {
  const w = G.world, S = mini.width;
  miniBase = document.createElement('canvas'); miniBase.width = miniBase.height = S;
  const g = miniBase.getContext('2d'), k = S / w.W;
  g.fillStyle = w.pal.ground; g.fillRect(0, 0, S, S);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, S, S);
  g.fillStyle = w.pal.rockHi;
  for (const r of w.rocks) { g.beginPath(); g.arc(r.x * k, r.y * k, Math.max(1, r.r * k), 0, TAU); g.fill(); }
}
function drawMinimap() {
  const w = G.world, S = mini.width, k = S / w.W, p = G.player;
  mctx.drawImage(miniBase, 0, 0);
  mctx.fillStyle = 'rgba(255,70,50,.85)';
  for (const a of G.aliens) if (a.aggro || d2(a.x, a.y, p.x, p.y) < 700 * 700) mctx.fillRect(a.x * k - 1, a.y * k - 1, 2, 2);
  for (const n of w.nests) {
    if (n.dead) continue;
    mctx.fillStyle = '#c47aff'; mctx.beginPath(); mctx.arc(n.x * k, n.y * k, 4, 0, TAU); mctx.fill();
  }
  for (const t of w.terminals) {
    mctx.fillStyle = t.done ? '#3a8a5a' : '#4fc3ff';
    mctx.fillRect(t.x * k - 4, t.y * k - 4, 8, 8);
  }
  const e = w.extract;
  mctx.strokeStyle = G.phase === 'exfil' ? '#ffd23c' : 'rgba(255,210,60,.4)'; mctx.lineWidth = 2;
  mctx.beginPath(); mctx.arc(e.x * k, e.y * k, 7, 0, TAU); mctx.stroke();
  // view rect
  mctx.strokeStyle = 'rgba(255,255,255,.35)'; mctx.lineWidth = 1;
  mctx.strokeRect((G.cam.x - VW / 2 / SCALE) * k, (G.cam.y - VH / 2 / SCALE) * k, VW / SCALE * k, VH / SCALE * k);
  mctx.save(); mctx.translate(p.x * k, p.y * k); mctx.rotate(p.ang);
  mctx.fillStyle = '#fff'; mctx.beginPath(); mctx.moveTo(6, 0); mctx.lineTo(-4, -4); mctx.lineTo(-4, 4); mctx.closePath(); mctx.fill();
  mctx.restore();
}

/* ---------- world ---------- */
function draw(dt) {
  const w = G.world, p = G.player;
  if (!w) return;
  if (groundPal !== w.pal) buildGround(w.pal);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#111'; ctx.fillRect(0, 0, VW, VH);
  const sh = G.shake;
  const sx = (Math.random() - 0.5) * sh, sy = (Math.random() - 0.5) * sh;
  const cx = G.cam.x, cy = G.cam.y;
  const hw = VW / 2 / SCALE, hh = VH / 2 / SCALE;
  const L = cx - hw - 100, R = cx + hw + 100, T = cy - hh - 100, B = cy + hh + 100;
  const vis = (x, y, r) => x + r > L && x - r < R && y + r > T && y - r < B;
  ctx.save();
  ctx.translate(VW / 2 + sx, VH / 2 + sy); ctx.scale(SCALE, SCALE); ctx.translate(-cx, -cy);

  // ground
  ctx.fillStyle = groundPat;
  ctx.fillRect(Math.max(0, L), Math.max(0, T), Math.min(w.W, R) - Math.max(0, L), Math.min(w.H, B) - Math.max(0, T));
  // map edge
  ctx.strokeStyle = 'rgba(255,60,40,.5)'; ctx.lineWidth = 6; ctx.setLineDash([30, 20]);
  ctx.strokeRect(0, 0, w.W, w.H); ctx.setLineDash([]);

  // decor
  for (const d of w.decor) {
    if (!vis(d.x, d.y, d.r)) continue;
    if (d.kind === 0) {
      ctx.fillStyle = w.pal.crater; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * 0.8, d.rot, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 3; ctx.stroke();
    } else if (d.kind === 1) {
      ctx.strokeStyle = w.pal.tuft; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.7;
      ctx.beginPath();
      for (let k = -1; k <= 1; k++) { ctx.moveTo(d.x + k * 3, d.y); ctx.lineTo(d.x + k * 5 + Math.sin(G.t * 1.5 + d.x) * 1.5, d.y - d.r); }
      ctx.stroke(); ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = w.pal.rock; ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.5, 0, TAU); ctx.fill();
    }
  }
  // decals
  for (const d of DECALS) {
    if (!d.on || !vis(d.x, d.y, d.r)) continue;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    if (d.kind === 1) { // splat
      for (let k = 0; k < 5; k++) { const a = d.rot + k * 1.3; ctx.moveTo(d.x + Math.cos(a) * d.r * 0.5, d.y + Math.sin(a) * d.r * 0.5); ctx.arc(d.x + Math.cos(a) * d.r * 0.5, d.y + Math.sin(a) * d.r * 0.5, d.r * (0.25 + (k % 3) * 0.12), 0, TAU); }
      ctx.arc(d.x, d.y, d.r * 0.55, 0, TAU);
    } else ctx.arc(d.x, d.y, d.r, 0, TAU);
    ctx.fill();
  }

  // terminals
  for (const t of w.terminals) {
    if (!vis(t.x, t.y, t.r + 20)) continue;
    const col = t.done ? '80,220,140' : '79,195,255';
    ctx.fillStyle = 'rgba(' + col + ',' + (t.inside ? 0.16 : 0.08) + ')';
    ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(' + col + ',.7)'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -G.t * 20;
    ctx.stroke(); ctx.setLineDash([]);
    if (t.progress > 0 && !t.done) {
      ctx.strokeStyle = 'rgb(' + col + ')'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r + 8, -Math.PI / 2, -Math.PI / 2 + t.progress * TAU); ctx.stroke();
    }
    // console
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(t.x - 16, t.y - 10, 36, 28);
    ctx.fillStyle = '#39414d'; ctx.fillRect(t.x - 18, t.y - 14, 36, 28);
    ctx.fillStyle = t.done ? '#50dc8c' : (Math.sin(G.t * 6) > 0 || t.inside ? '#4fc3ff' : '#1d5a78');
    ctx.fillRect(t.x - 12, t.y - 9, 24, 12);
    ctx.fillStyle = '#d6e2ee'; ctx.font = 'bold 12px Rajdhani, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(t.label, t.x, t.y + 12);
    if (t.inside && !t.done) {
      ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(G.t * 10);
      ctx.strokeStyle = '#4fc3ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(t.x, t.y - 14); ctx.lineTo(t.x, t.y - 200); ctx.stroke(); ctx.restore();
    }
  }
  // extraction zone
  {
    const e = w.extract;
    if (vis(e.x, e.y, e.r + 40)) {
      const on = G.phase === 'exfil';
      ctx.fillStyle = on ? 'rgba(255,210,60,.12)' : 'rgba(255,210,60,.04)';
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = on ? 'rgba(255,210,60,.85)' : 'rgba(255,210,60,.3)'; ctx.lineWidth = 3;
      ctx.setLineDash([16, 10]); ctx.lineDashOffset = G.t * 15; ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = on ? 'rgba(255,210,60,.6)' : 'rgba(255,210,60,.2)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(e.x - 30, e.y); ctx.lineTo(e.x + 30, e.y); ctx.moveTo(e.x, e.y - 30); ctx.lineTo(e.x, e.y + 30); ctx.stroke();
      ctx.fillStyle = on ? '#ffd23c' : 'rgba(255,210,60,.4)'; ctx.font = 'bold 16px Rajdhani, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('EXTRACTION', e.x, e.y - e.r - 10);
      if (G.extractT >= 0) {
        ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 10, -Math.PI / 2, -Math.PI / 2 + (1 - G.extractT / 60) * TAU); ctx.stroke();
      }
    }
  }
  // nests
  for (const n of w.nests) {
    if (!vis(n.x, n.y, n.r + 30)) continue;
    if (n.dead) {
      ctx.fillStyle = 'rgba(30,10,40,.7)'; ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 0.8, 0, TAU); ctx.fill();
      continue;
    }
    const pr = n.r + Math.sin(n.pulse) * 3;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(n.x + 5, n.y + 7, pr + 6, 0, TAU); ctx.fill();
    ctx.fillStyle = n.flash > 0 ? '#fff' : '#5a2a6a';
    ctx.beginPath();
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, rr = pr + (k % 2 ? 8 : -2); if (k) ctx.lineTo(n.x + Math.cos(a) * rr, n.y + Math.sin(a) * rr); else ctx.moveTo(n.x + Math.cos(a) * rr, n.y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = n.flash > 0 ? '#fff' : '#8e4aa8'; ctx.beginPath(); ctx.arc(n.x, n.y, pr * 0.65, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a0a20'; ctx.beginPath(); ctx.arc(n.x, n.y, pr * 0.35, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(220,140,255,' + (0.4 + 0.3 * Math.sin(n.pulse * 1.5)) + ')'; ctx.beginPath(); ctx.arc(n.x, n.y, pr * 0.18, 0, TAU); ctx.fill();
    if (n.hp < n.max) bar(n.x, n.y - n.r - 18, 60, n.hp / n.max, '#c47aff');
  }

  // pods
  for (const pod of G.pods) {
    if (!vis(pod.x, pod.y, 40)) continue;
    if (!pod.landed) {
      const f = clamp(pod.fall / 1.0, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.5 - f * 0.35) + ')';
      ctx.beginPath(); ctx.arc(pod.x, pod.y, 18 + f * 20, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(79,195,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pod.x, pod.y, 22, 0, TAU); ctx.stroke();
      const h = f * 500;
      ctx.fillStyle = '#9aa6b4'; ctx.beginPath(); ctx.arc(pod.x, pod.y - h, 14 + f * 6, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,180,80,.8)'; ctx.beginPath(); ctx.arc(pod.x, pod.y - h - 18, 8, 0, TAU); ctx.fill();
      continue;
    }
    if (pod.kind === 'weapon') {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(pod.x - 14, pod.y - 4, 32, 14);
      ctx.save(); ctx.translate(pod.x, pod.y); ctx.rotate(-0.3);
      ctx.fillStyle = '#2e3640'; ctx.fillRect(-16, -5, 32, 10);
      ctx.fillStyle = pod.weap.id === 'rocket' ? '#7a8a5a' : '#5a6878'; ctx.fillRect(-12, -3, 26, 6);
      ctx.restore();
      ctx.strokeStyle = 'rgba(79,195,255,' + (0.5 + 0.4 * Math.sin(G.t * 5)) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pod.x, pod.y, 24, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#bfe8ff'; ctx.font = 'bold 11px Rajdhani, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(pod.weap.def.short + (pod.near && p.weapons[1] ? ' [E]' : ''), pod.x, pod.y - 30);
    } else if (pod.kind === 'supply') {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(pod.x - 14, pod.y - 10, 32, 28);
      ctx.fillStyle = pod.used ? '#3a4a3c' : '#4c6a4e'; ctx.fillRect(pod.x - 16, pod.y - 14, 32, 28);
      ctx.fillStyle = pod.used ? '#4a5a4c' : '#7dff8a'; ctx.fillRect(pod.x - 3, pod.y - 10, 6, 20); ctx.fillRect(pod.x - 10, pod.y - 3, 20, 6);
    }
  }
  // turrets
  for (const t of G.turrets) {
    if (!vis(t.x, t.y, 30)) continue;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(t.x + 4, t.y + 5, 18, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3c4652'; ctx.beginPath(); ctx.arc(t.x, t.y, 17, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.ang);
    ctx.fillStyle = '#7a8796'; ctx.fillRect(-8, -9, 18, 18);
    ctx.fillStyle = '#222'; ctx.fillRect(8, -5, 18, 3); ctx.fillRect(8, 2, 18, 3);
    ctx.fillStyle = '#4fc3ff'; ctx.fillRect(-4, -3, 5, 6);
    ctx.restore();
    bar(t.x, t.y - 26, 34, Math.min(t.life / 45, t.ammo / 280), '#4fc3ff');
  }
  // beacons
  for (const b of G.beacons) {
    const col = b.c.tint;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(b.x, b.y - b.h, 5, 0, TAU); ctx.fill();
    if (b.landed) {
      const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y - 300);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(G.t * 12);
      ctx.fillStyle = g; ctx.fillRect(b.x - 3, b.y - 300, 6, 300);
      ctx.globalAlpha = 1;
      if (b.c.kind !== 'pod') {
        const rad = b.c.kind === 'barrage' ? 190 : b.c.kind === 'cluster' ? 140 : 0;
        ctx.strokeStyle = 'rgba(255,90,60,.5)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
        ctx.beginPath();
        if (rad) ctx.arc(b.x, b.y, rad, 0, TAU);
        else { const pa = b.ang + Math.PI / 2; ctx.moveTo(b.x - Math.cos(pa) * 240, b.y - Math.sin(pa) * 240); ctx.lineTo(b.x + Math.cos(pa) * 240, b.y + Math.sin(pa) * 240); }
        ctx.stroke(); ctx.setLineDash([]);
      }
    }
  }
  // grenades
  for (const n of G.nades) {
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(n.x, n.y, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = n.fuse < 0.5 && Math.sin(G.t * 40) > 0 ? '#ff4' : '#3a4a2a'; ctx.beginPath(); ctx.arc(n.x, n.y - (n.h || 0), 5, 0, TAU); ctx.fill();
  }

  // aliens
  for (const a of G.aliens) if (vis(a.x, a.y, a.r + 10)) drawAlien(a);
  // player
  if (!p.dead && !(G.shuttle && G.shuttle.state === 'leave')) drawPlayer(p);
  else if (p.dead && G.result == null && p.respawnT < 1.2) { // incoming reinforcement pod
    ctx.strokeStyle = 'rgba(255,210,60,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, TAU); ctx.stroke();
  }

  // bullets
  ctx.lineCap = 'round';
  for (const b of BULLETS) {
    if (!b.on || !vis(b.x, b.y, 20)) continue;
    if (b.from === 1) { ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, TAU); ctx.fill(); continue; }
    if (b.blast) { ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, TAU); ctx.fill(); continue; }
    ctx.strokeStyle = b.color; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.018, b.y - b.vy * 0.018); ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // strike warnings
  for (const s of G.strikes) {
    if (!s.warn) continue;
    const f = clamp(1 - s.t / 1.2, 0, 1);
    ctx.strokeStyle = 'rgba(255,60,40,' + (0.3 + f * 0.6) + ')'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (1.4 - f * 0.4), 0, TAU); ctx.stroke();
  }
  // particles
  for (const q of PARTS) {
    if (q.life <= 0 || !vis(q.x, q.y, q.size)) continue;
    ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
    ctx.fillStyle = q.color;
    ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // explosions
  for (const b of G.booms) {
    const f = b.t / b.max;
    ctx.fillStyle = 'rgba(255,240,180,' + (1 - f) * 0.9 + ')';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (0.4 + f * 0.6), 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,160,60,' + (1 - f) + ')'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (0.6 + f * 0.7), 0, TAU); ctx.stroke();
  }
  // rocks (drawn over ground, entities can't overlap them)
  for (const r of w.rocks) {
    if (!vis(r.x, r.y, r.r + 20)) continue;
    ctx.save(); ctx.translate(r.x + r.r * 0.15, r.y + r.r * 0.2);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill(r.path);
    ctx.translate(-r.r * 0.15, -r.r * 0.2);
    ctx.fillStyle = w.pal.rock; ctx.fill(r.path);
    ctx.scale(0.72, 0.72); ctx.translate(-r.r * 0.12, -r.r * 0.16);
    ctx.fillStyle = w.pal.rockHi; ctx.fill(r.path);
    ctx.restore();
  }
  // jets
  for (const j of G.jets) {
    const f = j.t / j.max, dist = -1400 + f * 2800;
    const x = j.x + Math.cos(j.ang) * dist, y = j.y + Math.sin(j.ang) * dist;
    ctx.save(); ctx.translate(x + 60, y + 90); ctx.rotate(j.ang);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; jetShape(); ctx.restore();
    ctx.save(); ctx.translate(x, y); ctx.rotate(j.ang);
    ctx.fillStyle = '#c8d0d8'; jetShape(); ctx.restore();
  }
  // shuttle
  if (G.shuttle) drawShuttle();
  ctx.restore();

  // screen space overlays
  if (p.hurtT > 0 || (p.hp < 35 && !p.dead)) {
    ctx.fillStyle = 'rgba(200,0,0,' + Math.max(p.hurtT, p.hp < 35 ? 0.12 + 0.08 * Math.sin(G.t * 6) : 0) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, VW, VH);
  if (G.state === 'play') { drawMarkers(); drawCrosshair(); }
}

function jetShape() {
  ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(-10, -36); ctx.lineTo(-20, -36); ctx.lineTo(-8, -6); ctx.lineTo(-30, -6); ctx.lineTo(-38, -16); ctx.lineTo(-44, -16);
  ctx.lineTo(-40, 0); ctx.lineTo(-44, 16); ctx.lineTo(-38, 16); ctx.lineTo(-30, 6); ctx.lineTo(-8, 6); ctx.lineTo(-20, 36); ctx.lineTo(-10, 36); ctx.closePath(); ctx.fill();
}
function drawShuttle() {
  const s = G.shuttle, e = G.world.extract;
  let h = 0;
  if (s.state === 'land') h = (1 - Math.min(1, s.t / 3)) * 600;
  if (s.state === 'leave') h = s.t * s.t * 200;
  const x = e.x, y = e.y - h;
  ctx.fillStyle = 'rgba(0,0,0,' + clamp(0.4 - h / 1500, 0.05, 0.4) + ')';
  ctx.beginPath(); ctx.ellipse(e.x + h * 0.15, e.y + 10 + h * 0.2, 70, 44, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#5e6a76'; ctx.beginPath(); ctx.ellipse(0, 0, 62, 34, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8894a0'; ctx.beginPath(); ctx.ellipse(0, -6, 48, 22, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2a3440'; ctx.fillRect(28, -12, 18, 14);
  ctx.fillStyle = '#ffd23c'; ctx.fillRect(-60, -3, 10, 6); ctx.fillRect(50, -3, 10, 6);
  if (s.state !== 'wait' || Math.sin(G.t * 8) > 0) { ctx.fillStyle = 'rgba(120,200,255,.8)'; ctx.beginPath(); ctx.arc(-64, 18, 6, 0, TAU); ctx.arc(64, 18, 6, 0, TAU); ctx.fill(); }
  ctx.restore();
  if (s.state === 'wait' && s.board > 0) bar(e.x, e.y - 60, 80, s.board / 2, '#7dff8a');
}

function bar(x, y, w, f, col) {
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
  ctx.fillStyle = col; ctx.fillRect(x - w / 2, y, w * clamp(f, 0, 1), 4);
}

function drawAlien(a) {
  const d = a.d, s = a.emerge > 0 ? clamp(1 - a.emerge / 0.5, 0.05, 1) : 1; /* emerge can exceed 0.5 for later aliens in a group */
  ctx.save(); ctx.translate(a.x, a.y);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(3, 5, a.r * 1.1 * s, a.r * 0.9 * s, 0, 0, TAU); ctx.fill();
  ctx.rotate(a.ang); ctx.scale(s, s);
  const fl = a.flash > 0;
  const body = fl ? '#fff' : d.color, dark = fl ? '#ddd' : d.dark;
  const lg = Math.sin(a.leg * (a.type === 'skitter' ? 22 : 12));
  ctx.strokeStyle = dark; ctx.lineWidth = a.type === 'brute' ? 4 : 2;
  ctx.beginPath();
  for (let k = -1; k <= 1; k++) for (let side = -1; side <= 1; side += 2) {
    const ph = lg * (k === 0 ? -1 : 1) * side * 0.35;
    const bx = k * a.r * 0.45, by = side * a.r * 0.4;
    ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(side * 1.4 + ph + k * 0.4) * a.r * 1.1, by + Math.sin(side * 1.4 + ph + k * 0.4) * a.r * 1.1);
  }
  ctx.stroke();
  if (a.type === 'skitter') {
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(-a.r * 0.5, 0, a.r * 0.8, a.r * 0.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(a.r * 0.3, 0, a.r * 0.7, a.r * 0.55, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = body; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.r * 0.8, -3); ctx.lineTo(a.r * 1.4, -6 + lg * 2); ctx.moveTo(a.r * 0.8, 3); ctx.lineTo(a.r * 1.4, 6 - lg * 2); ctx.stroke();
  } else if (a.type === 'spitter') {
    ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(-a.r * 0.4, 0, a.r * 0.9, 0, TAU); ctx.fill();
    ctx.fillStyle = fl ? '#fff' : 'rgba(170,255,60,' + (0.6 + 0.4 * Math.sin(G.t * 5 + a.leg)) + ')'; ctx.beginPath(); ctx.arc(-a.r * 0.5, 0, a.r * 0.55, 0, TAU); ctx.fill();
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(a.r * 0.5, 0, a.r * 0.55, a.r * 0.45, 0, 0, TAU); ctx.fill();
  } else {
    const wind = a.state === 1;
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(-a.r * 0.3, 0, a.r, a.r * 0.85, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = wind && Math.sin(G.t * 40) > 0 ? '#ff8a5a' : body;
    ctx.beginPath(); ctx.moveTo(a.r * 1.1, 0); ctx.lineTo(a.r * 0.3, -a.r * 0.9); ctx.lineTo(-a.r * 0.6, -a.r * 0.7); ctx.lineTo(-a.r * 0.6, a.r * 0.7); ctx.lineTo(a.r * 0.3, a.r * 0.9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.r * 0.1, -a.r * 0.8); ctx.lineTo(a.r * 0.1, a.r * 0.8); ctx.stroke();
    ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.moveTo(a.r * 1.0, -6); ctx.lineTo(a.r * 1.5, -10); ctx.lineTo(a.r * 1.05, -2); ctx.moveTo(a.r * 1.0, 6); ctx.lineTo(a.r * 1.5, 10); ctx.lineTo(a.r * 1.05, 2); ctx.fill();
  }
  ctx.restore();
  if (a.type === 'brute' && a.hp < a.max) bar(a.x, a.y - a.r - 12, 44, a.hp / a.max, '#ff6b4a');
}

function drawPlayer(p) {
  if (p.dropT > 0) { // falling pod
    const f = clamp(p.dropT / 1.1, 0, 1), h = f * 600;
    ctx.fillStyle = 'rgba(0,0,0,' + (0.5 - f * 0.35) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, 16 + f * 24, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d8dee6'; ctx.beginPath(); ctx.arc(p.x, p.y - h, 18, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd23c'; ctx.fillRect(p.x - 4, p.y - h - 12, 8, 24);
    ctx.fillStyle = 'rgba(255,170,60,.8)'; ctx.beginPath(); ctx.arc(p.x, p.y - h - 24, 9, 0, TAU); ctx.fill();
    return;
  }
  const w = curWeapon();
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(3, 5, 15, 12, 0, 0, TAU); ctx.fill();
  if (p.inv > 0 && Math.sin(G.t * 30) > 0) ctx.globalAlpha = 0.5;
  ctx.rotate(p.ang);
  // legs
  const st = Math.sin(p.walk * 6) * 5;
  ctx.fillStyle = '#2b2f36'; ctx.fillRect(-4 + st, -9, 8, 6); ctx.fillRect(-4 - st, 3, 8, 6);
  // cape
  ctx.fillStyle = '#7a1f1f'; ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(-20 - Math.abs(st), -8); ctx.lineTo(-20 - Math.abs(st), 8); ctx.lineTo(-6, 10); ctx.closePath(); ctx.fill();
  // gun
  const long = w.id === 'rocket' ? 30 : w.id === 'mg' ? 28 : 24;
  ctx.fillStyle = '#1e2228'; ctx.fillRect(2, 3, long, w.id === 'rocket' ? 7 : 5);
  if (w.id === 'rocket') { ctx.fillStyle = '#6a7a4a'; ctx.fillRect(-6, 2, 22, 9); }
  // body
  ctx.fillStyle = '#d8c98a'; ctx.beginPath(); ctx.ellipse(0, 0, 10, 12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2b2f36'; ctx.fillRect(-3, -12, 4, 24);
  // helmet
  ctx.fillStyle = '#e8e2c8'; ctx.beginPath(); ctx.arc(1, 0, 7, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1a1e24'; ctx.fillRect(4, -4, 4, 8);
  ctx.restore(); ctx.globalAlpha = 1;
  if (p.reloadT > 0) {
    const f = 1 - p.reloadT / w.def.reload;
    ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 22, -Math.PI / 2, -Math.PI / 2 + f * TAU); ctx.stroke();
  }
  if (p.stam < 1) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(p.x - 16, p.y + 20, 32, 3); ctx.fillStyle = '#9fe8ff'; ctx.fillRect(p.x - 16, p.y + 20, 32 * p.stam, 3); }
  // beacon throw preview
  if (CM.ready) {
    const t = aimPoint(380);
    ctx.strokeStyle = CM.ready.tint; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo((p.x + t.x) / 2, (p.y + t.y) / 2 - 60, t.x, t.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(t.x, t.y, 10, 0, TAU); ctx.stroke();
  }
}

/* arrows at the screen edge pointing to objectives */
function drawMarkers() {
  const w = G.world;
  const pts = [];
  if (G.phase === 'obj') {
    for (const t of w.terminals) if (!t.done) pts.push([t.x, t.y, '#4fc3ff', 'UPLINK ' + t.label]);
    for (const n of w.nests) if (!n.dead) pts.push([n.x, n.y, '#c47aff', 'NEST']);
  } else pts.push([w.extract.x, w.extract.y, '#ffd23c', 'EXTRACT']);
  const p = G.player;
  ctx.font = 'bold 12px Rajdhani, sans-serif'; ctx.textAlign = 'center';
  for (const [x, y, col, label] of pts) {
    const sx = (x - G.cam.x) * SCALE + VW / 2, sy = (y - G.cam.y) * SCALE + VH / 2;
    if (sx > 30 && sx < VW - 30 && sy > 30 && sy < VH - 30) continue;
    const a = Math.atan2(sy - VH / 2, sx - VW / 2);
    const m = 34, ex = clamp(VW / 2 + Math.cos(a) * VW, m, VW - m), ey = clamp(VH / 2 + Math.sin(a) * VH, m, VH - m);
    const dist = Math.round(Math.hypot(x - p.x, y - p.y) / 10);
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
    ctx.fillStyle = col; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = col; ctx.fillText(label + ' ' + dist + 'm', ex - Math.cos(a) * 22, ey - Math.sin(a) * 22 + 4);
    ctx.globalAlpha = 1;
  }
}
function drawCrosshair() {
  const x = mouse.sx, y = mouse.sy;
  ctx.strokeStyle = CM.ready ? CM.ready.tint : '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU);
  ctx.moveTo(x - 15, y); ctx.lineTo(x - 5, y); ctx.moveTo(x + 5, y); ctx.lineTo(x + 15, y);
  ctx.moveTo(x, y - 15); ctx.lineTo(x, y - 5); ctx.moveTo(x, y + 5); ctx.lineTo(x, y + 15);
  ctx.stroke();
}

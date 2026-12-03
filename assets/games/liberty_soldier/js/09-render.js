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
  fxResize();
}
addEventListener('resize', resize);

/* minimap */
const mini = $('mini'), mctx = mini.getContext('2d');
let miniBase = null, miniT = 0;
function buildMinimapBase() {
  const w = G.world, S = mini.width;
  miniBase = document.createElement('canvas'); miniBase.width = miniBase.height = S;
  const g = miniBase.getContext('2d'), k = S / w.W;
  g.fillStyle = '#4a4845'; g.fillRect(0, 0, S, S);
  g.fillStyle = 'rgba(160,80,34,.25)';
  for (const h of w.haze) if (h.warm) { g.beginPath(); g.arc(h.x * k, h.y * k, h.r * k * 0.6, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(232,104,30,.7)'; g.lineWidth = 1;
  for (const c of w.cracks) for (const l of c.lines) { g.beginPath(); g.moveTo(l[0] * k, l[1] * k); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i] * k, l[i + 1] * k); g.stroke(); }
  g.fillStyle = 'rgba(80,30,100,.85)';
  for (const n of w.nests) { g.beginPath(); g.arc(n.x * k, n.y * k, n.creepR * k, 0, TAU); g.fill(); }
  g.fillStyle = '#8a8780';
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

  // ground layer: texture, haze, craters, lava cracks, bones, acid, maws, hive creep
  drawGround(w, vis, L, T, R, B);
  // map edge
  ctx.strokeStyle = 'rgba(255,60,40,.5)'; ctx.lineWidth = 6; ctx.setLineDash([30, 20]);
  ctx.strokeRect(0, 0, w.W, w.H); ctx.setLineDash([]);
  // decals
  for (const d of DECALS) {
    if (!d.on || !vis(d.x, d.y, d.r)) continue;
    if (d.kind === 2) { ctx.globalAlpha = 0.85; ctx.drawImage(ART.hazeDark, d.x - d.r * 1.5, d.y - d.r * 1.5, d.r * 3, d.r * 3); ctx.globalAlpha = 1; continue; } // soft scorch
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
  for (const n of w.nests) if (vis(n.x, n.y, n.r * 2.2)) drawNest(n);
  drawAreaUnder(vis);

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
  // sentries
  for (const t of G.turrets) if (vis(t.x, t.y, 30)) drawTurret(t);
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
      if (b.c.kind !== 'pod' || BEACON_RADIUS[b.c.pod]) {
        const rad = BEACON_RADIUS[b.c.kind] || 0;
        ctx.strokeStyle = b.c.cat === 'defense' ? 'rgba(125,214,90,.5)' : 'rgba(255,90,60,.5)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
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
  for (const a of G.aliens) if (vis(a.x, a.y, a.r * 2.2)) drawAlien(a);
  drawAreaOver(vis);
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
    if (b.flame) {
      const age = 1 - b.life / b.max;
      ctx.globalAlpha = clamp(1 - age, 0, 1) * 0.8;
      ctx.fillStyle = age < 0.3 ? '#ffe08a' : age < 0.6 ? '#ff9a3a' : '#e0481a';
      ctx.beginPath(); ctx.arc(b.x, b.y, 4 + age * 14, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; continue;
    }
    if (b.pierce) {
      ctx.strokeStyle = 'rgba(120,220,255,.35)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03); ctx.stroke();
      ctx.strokeStyle = '#eaffff'; ctx.lineWidth = 3; ctx.stroke(); continue;
    }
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
  for (let pass = 0; pass < 2; pass++) { // pass 0: smoke, dust, casings; pass 1: additive sparks and fire
    ctx.globalCompositeOperation = pass ? 'lighter' : 'source-over';
    for (const q of PARTS) {
      if (q.life <= 0 || !vis(q.x, q.y, q.size * 2)) continue;
      if ((colorInfo(q.color).add ? 1 : 0) !== pass) continue;
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
      if (q.size < 2.2 && !pass) { ctx.fillStyle = q.color; ctx.fillRect(q.x - q.size, q.y - q.size * 0.5, q.size * 2, q.size); continue; } // casings and grit
      const s = q.size * 2.4;
      ctx.drawImage(softSprite(q.color), q.x - s, q.y - s, s * 2, s * 2);
    }
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  // explosions
  ctx.globalCompositeOperation = 'lighter';
  for (const b of G.booms) {
    const f = b.t / b.max, k = 1 - f;
    const s = b.r * (0.7 + f * 0.7);
    ctx.globalAlpha = k * k;
    ctx.drawImage(b.color ? lightSprite(b.color) : FX.fire, b.x - s, b.y - s, s * 2, s * 2);
    ctx.globalAlpha = k * 0.55; ctx.strokeStyle = 'rgba(' + (b.color || '255,235,200') + ',1)'; ctx.lineWidth = 1 + 4 * k;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (0.4 + f * 1.3), 0, TAU); ctx.stroke(); // shock ring
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  // rocks (entities can't overlap them)
  for (const r of w.rocks) if (vis(r.x, r.y, r.r + 30)) drawRock(r);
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

  // lighting, bloom and atmosphere (graphics: high)
  const hi = fxOn();
  if (hi) { renderLighting(w, sx, sy, vis, dt); compositeLighting(); drawAtmosphere(sx, sy, dt); }
  else for (const l of LIGHTS) if (l.life > 0) l.life -= dt;
  if (G.flash > 0) { ctx.fillStyle = 'rgba(255,238,215,' + Math.min(0.9, G.flash) + ')'; ctx.fillRect(0, 0, VW, VH); G.flash = Math.max(0, G.flash - dt * 2.2); }

  // screen space overlays
  if (p.hurtT > 0 || (p.hp < 35 && !p.dead)) {
    ctx.fillStyle = 'rgba(200,0,0,' + Math.max(p.hurtT, p.hp < 35 ? 0.12 + 0.08 * Math.sin(G.t * 6) : 0) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, VW, VH);
  if (hi) postProcess(dt);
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

const BEACON_RADIUS = { nuke: 330, napalm2: 170, barrage: 190, cluster: 140, precision: 75, heavy: 150, laser: 60, stun: 180, mines: 140, shield: 115 };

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
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(4, 6, 17, 13, 0, 0, TAU); ctx.fill();
  if (p.inv > 0 && Math.sin(G.t * 30) > 0) ctx.globalAlpha = 0.5;
  ctx.rotate(p.ang);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const st = Math.sin(p.walk * 6) * 5, sp = Math.hypot(p.vx, p.vy) / 165;
  // boots
  ctx.fillStyle = '#1c1f24'; ctx.beginPath(); ctx.ellipse(-1 + st, -7, 5.5, 3.5, 0, 0, TAU); ctx.ellipse(-1 - st, 7, 5.5, 3.5, 0, 0, TAU); ctx.fill();
  // cape: flutters behind, longer when running
  const fl = Math.sin(G.t * 9 + p.walk) * (2 + sp * 3), len = 20 + sp * 6;
  ctx.fillStyle = '#5e1414';
  ctx.beginPath(); ctx.moveTo(-5, -11); ctx.quadraticCurveTo(-len * 0.6, -13 + fl, -len, -9 + fl * 1.5); ctx.lineTo(-len - 2, 9 - fl); ctx.quadraticCurveTo(-len * 0.6, 13 - fl, -5, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8c1f1f';
  ctx.beginPath(); ctx.moveTo(-5, -9); ctx.quadraticCurveTo(-len * 0.55, -10 + fl, -len + 3, -6 + fl * 1.3); ctx.lineTo(-len + 2, 6 - fl); ctx.quadraticCurveTo(-len * 0.55, 10 - fl, -5, 9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,0,0,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-len + 2, -2 + fl); ctx.moveTo(-8, 3); ctx.lineTo(-len + 2, 3 - fl * 0.5); ctx.stroke();
  // backpack
  ctx.fillStyle = '#3a3f46'; ctx.fillRect(-11, -6, 6, 12); ctx.fillStyle = '#ffd23c'; ctx.fillRect(-10, -1, 2, 2);
  // weapon
  const long = { rocket: 30, mg: 28, rail: 34, flame: 24, gl: 22 }[w.id] || 24;
  ctx.fillStyle = '#16191e'; ctx.fillRect(4, 2.5, long, w.id === 'rocket' || w.id === 'gl' ? 7 : 5);
  ctx.fillStyle = '#3c424a'; ctx.fillRect(6, 3.3, long * 0.45, 2);
  if (w.id === 'rocket') { ctx.fillStyle = '#5e6c44'; ctx.fillRect(-6, 1.5, 24, 10); ctx.fillStyle = '#1a1d22'; ctx.fillRect(16, 2.5, 4, 8); }
  if (w.id === 'rail') { ctx.fillStyle = '#9fe8ff'; ctx.fillRect(12, 4, 22, 1.6); }
  if (w.id === 'flame') { ctx.fillStyle = '#b4502a'; ctx.beginPath(); ctx.arc(-12, 0, 6, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(28, 5, 2 + Math.random(), 0, TAU); ctx.fill(); }
  // arms holding the weapon
  ctx.fillStyle = '#b9a36a'; ctx.beginPath(); ctx.ellipse(10, 5.5, 4, 3, 0, 0, TAU); ctx.ellipse(4, -6, 4, 3.2, 0.6, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#b9a36a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(16, 4); ctx.stroke();
  // armoured torso with shoulder plates
  ctx.fillStyle = '#c9b46e'; ctx.beginPath(); ctx.ellipse(0, 0, 10, 12.5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#a8924f'; ctx.beginPath(); ctx.ellipse(-2, 0, 7, 10, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1e2126'; ctx.fillRect(-2.5, -12, 3.5, 24);
  ctx.fillStyle = '#ddc882'; ctx.beginPath(); ctx.ellipse(1, -10.5, 5, 3.4, 0.2, 0, TAU); ctx.ellipse(1, 10.5, 5, 3.4, -0.2, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,10,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(1, -10.5, 5, 3.4, 0.2, 0, TAU); ctx.ellipse(1, 10.5, 5, 3.4, -0.2, 0, TAU); ctx.stroke();
  // helmet with a glowing visor
  ctx.fillStyle = '#e4dcc0'; ctx.beginPath(); ctx.arc(1, 0, 7.2, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(-0.5, -2, 3.6, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8e8668'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(5, 0); ctx.stroke();
  ctx.fillStyle = '#0d1418'; ctx.beginPath(); ctx.ellipse(5.5, 0, 2.4, 5.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6ff0ff'; ctx.beginPath(); ctx.ellipse(6, 0, 1, 4.2, 0, 0, TAU); ctx.fill();
  if (p.swing > 0) { // melee animation
    const k = 1 - p.swing / 0.2, side = p.swingSide;
    if (SAVE.melee === 'fists') {
      const ext = Math.sin(k * Math.PI) * 16, fy = side * 6;
      ctx.strokeStyle = '#b9a36a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(2, fy); ctx.lineTo(10 + ext, fy * 0.6); ctx.stroke();
      ctx.fillStyle = '#d8c48a'; ctx.beginPath(); ctx.arc(12 + ext, fy * 0.6, 4.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k) * 0.6 + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(14 + ext, fy * 0.6, 8 + k * 6, -0.8, 0.8); ctx.stroke();
    } else {
      const a0 = -0.9 * side, a = a0 + (1.8 * side) * k, R = 30;
      ctx.strokeStyle = 'rgba(230,245,255,' + (1 - k) * 0.7 + ')'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, R, Math.min(a0, a), Math.max(a0, a)); ctx.stroke(); // slash trail
      ctx.save(); ctx.rotate(a); ctx.fillStyle = '#d8dde2'; ctx.beginPath(); ctx.moveTo(14, -1.8); ctx.lineTo(R + 4, 0); ctx.lineTo(14, 1.8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2a2c30'; ctx.fillRect(8, -2, 7, 4); ctx.restore();
    }
  }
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

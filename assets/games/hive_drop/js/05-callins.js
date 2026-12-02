/* ===================== call-ins: arrow-code menu, beacons, strikes, pods, turrets ===================== */
const CM = G.menu;

function inExtractZone() {
  const p = G.player, e = G.world.extract;
  return !p.dead && d2(p.x, p.y, e.x, e.y) < e.r * e.r;
}
function callinVisible(c) { return c.kind !== 'extract' || G.phase === 'exfil'; }
function callinReady(c) {
  if (c.kind === 'extract') return G.phase === 'exfil' && G.extractT < 0 && !G.shuttle && inExtractZone();
  return (G.cd[c.id] || 0) <= 0;
}
function openMenu() {
  const p = G.player;
  if (p.dead || p.dropT > 0 || CM.ready) return;
  CM.open = true; CM.input = '';
}
function closeMenu() { CM.open = false; CM.input = ''; }
function cancelReady() { if (CM.ready) { CM.ready = null; msg('Stratagem cancelled'); } }

function menuArrow(dir) {
  if (!CM.open || CM.ready) return;
  const inp = CM.input + dir;
  let match = null, any = false;
  for (const c of CALLINS) {
    if (!callinVisible(c) || !callinReady(c)) continue;
    if (c.code.startsWith(inp)) { any = true; if (c.code === inp) match = c; }
  }
  if (!any) {
    CM.input = ''; CM.err = 0.35; AU.play('err');
    if (G.phase === 'exfil' && 'ULDRU'.startsWith(inp) && !inExtractZone()) msg('Extraction must be called from inside the extraction zone', '#ffd23c');
    return;
  }
  CM.input = inp; AU.play('beep', inp.length);
  if (match) {
    CM.input = '';
    AU.play('ready');
    if (match.kind === 'extract') { startExtraction(); closeMenu(); }
    else { CM.ready = match; CM.open = false; mouse.consumed = true; }
  }
}

function throwBeacon() {
  const c = CM.ready, p = G.player;
  if (!c || p.dead) return;
  const t = aimPoint(380);
  const dist = Math.hypot(t.x - p.x, t.y - p.y);
  G.beacons.push({ c, x: p.x, y: p.y, sx: p.x, sy: p.y, tx: t.x, ty: t.y, h: 0, t: 0, flight: 0.3 + dist / 800, landed: false, timer: c.delay, ang: Math.atan2(t.y - p.y, t.x - p.x) });
  G.cd[c.id] = c.cd;
  CM.ready = null;
  p.fireT = 0.3;
  AU.play('throw');
}

function updateCallins(dt) {
  for (const id in G.cd) if (G.cd[id] > 0) G.cd[id] = Math.max(0, G.cd[id] - dt);
  CM.err = Math.max(0, CM.err - dt);

  // beacons
  for (let i = G.beacons.length - 1; i >= 0; i--) {
    const b = G.beacons[i];
    b.t += dt;
    if (!b.landed) {
      const f = Math.min(1, b.t / b.flight);
      b.x = lerp(b.sx, b.tx, f); b.y = lerp(b.sy, b.ty, f); b.h = Math.sin(f * Math.PI) * 50;
      if (f >= 1) {
        b.landed = true; b.h = 0;
        // a beacon that lands on a rock slides to the nearest free spot
        for (let k = 0; k < 30 && !freeSpot(b.x, b.y, 18); k++) { b.x += (b.sx - b.x) * 0.15; b.y += (b.sy - b.y) * 0.15; }
      }
      continue;
    }
    b.timer -= dt;
    if (b.timer <= 0) { triggerCallin(b); G.beacons.splice(i, 1); }
  }
  // scheduled strikes
  for (let i = G.strikes.length - 1; i >= 0; i--) {
    const s = G.strikes[i];
    s.t -= dt;
    if (s.t <= 0) { explode(s.x, s.y, s.r, s.dmg, true); G.strikes.splice(i, 1); }
  }
  // jets (visual only)
  for (let i = G.jets.length - 1; i >= 0; i--) { const j = G.jets[i]; j.t += dt; if (j.t > j.max) G.jets.splice(i, 1); }
  updatePods(dt);
  updateTurrets(dt);
}

function triggerCallin(b) {
  const c = b.c, x = b.x, y = b.y;
  if (c.kind === 'strafe') {
    const sa0 = b.ang + Math.PI / 2; // the run crosses the throw line, so it doesn't sweep back over the thrower
    const ca = Math.cos(sa0), sa = Math.sin(sa0);
    for (let i = 0; i < 10; i++) {
      const o = -220 + i * 48;
      G.strikes.push({ x: x + ca * o + rand(-12, 12), y: y + sa * o + rand(-12, 12), r: 52, dmg: 150, t: 0.35 + i * 0.06, warn: false });
    }
    G.jets.push({ x, y, ang: sa0, t: 0, max: 1.6 });
    AU.play('jet');
  } else if (c.kind === 'cluster') {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 140;
      G.strikes.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, r: 46, dmg: 120, t: 0.5 + Math.random() * 0.7, warn: false });
    }
    G.jets.push({ x, y, ang: b.ang + Math.PI / 2, t: 0, max: 1.6 });
    AU.play('jet');
  } else if (c.kind === 'barrage') {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 190;
      G.strikes.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, r: 85, dmg: 320, t: 0.8 + i * 0.38 + Math.random() * 0.2, warn: true });
    }
    msg('Orbital barrage incoming. Stay clear!', '#ff8a6a');
    AU.play('alarm');
  } else if (c.kind === 'pod') {
    G.pods.push({ kind: c.pod, x, y, fall: 1.0, landed: false, used: false, life: 0 });
    AU.play('pod');
  }
}

function updatePods(dt) {
  const p = G.player;
  for (let i = G.pods.length - 1; i >= 0; i--) {
    const pod = G.pods[i];
    if (!pod.landed) {
      pod.fall -= dt;
      if (pod.fall <= 0) {
        pod.landed = true;
        landImpact(pod.x, pod.y, true);
        if (pod.kind === 'sentry') {
          G.turrets.push({ x: pod.x, y: pod.y, ang: 0, ammo: 280, life: 45, fireT: 0, target: null, retarget: 0 });
          G.pods.splice(i, 1);
        } else if (pod.kind === 'mg' || pod.kind === 'rocket') {
          pod.weap = makeWeapon(pod.kind); pod.kind = 'weapon';
        }
      }
      continue;
    }
    pod.life += dt;
    if (pod.used) { if (pod.life > 20) G.pods.splice(i, 1); continue; }
    if (p.dead || p.dropT > 0) continue;
    const near = d2(p.x, p.y, pod.x, pod.y) < 42 * 42;
    pod.near = near;
    if (!near) continue;
    if (pod.kind === 'supply') {
      pod.used = true; pod.life = 0;
      p.weapons[0].mags = WEAPONS.rifle.maxMags;
      if (p.weapons[1]) p.weapons[1].mags = p.weapons[1].def.maxMags;
      p.nades = 4; p.stims = 4;
      msg('Resupplied: ammo, grenades, stims', '#7dff8a');
      AU.play('pickup');
    } else if (pod.kind === 'weapon' && !p.weapons[1]) {
      pickUpWeapon(pod, i);
    }
  }
}
function pickUpWeapon(pod, i) {
  const p = G.player;
  const old = p.weapons[1];
  p.weapons[1] = pod.weap; p.cur = 1; p.reloadT = 0;
  G.pods.splice(i, 1);
  if (old) G.pods.push({ kind: 'weapon', weap: old, x: p.x + rand(-10, 10), y: p.y + rand(-10, 10), fall: 0, landed: true, used: false, life: 0 });
  msg('Picked up ' + pod.weap.def.name, '#4fc3ff');
  AU.play('pickup');
}
/* E: swap support weapon with one on the ground */
function interact() {
  const p = G.player;
  if (p.dead) return;
  for (let i = 0; i < G.pods.length; i++) {
    const pod = G.pods[i];
    if (pod.landed && pod.kind === 'weapon' && d2(p.x, p.y, pod.x, pod.y) < 42 * 42) { pickUpWeapon(pod, i); return; }
  }
}

function updateTurrets(dt) {
  const A = G.aliens;
  for (let i = G.turrets.length - 1; i >= 0; i--) {
    const t = G.turrets[i];
    t.life -= dt; t.fireT -= dt; t.retarget -= dt;
    if (t.life <= 0 || t.ammo <= 0) {
      explode(t.x, t.y, 40, 60, false, true);
      G.turrets.splice(i, 1); continue;
    }
    if (t.target && (t.target.hp <= 0 || d2(t.x, t.y, t.target.x, t.target.y) > 470 * 470)) t.target = null;
    if (!t.target && t.retarget <= 0) {
      t.retarget = 0.2;
      queryAliens(t.x, t.y, 450);
      let best = null, bd = 450 * 450;
      for (let n = 0; n < nearN; n++) {
        const a = A[NEAR[n]];
        if (a.hp <= 0 || a.emerge > 0) continue;
        const dd = d2(t.x, t.y, a.x, a.y);
        if (dd < bd) { bd = dd; best = a; }
      }
      t.target = best;
    }
    if (t.target) {
      const want = Math.atan2(t.target.y - t.y, t.target.x - t.x);
      const diff = angDiff(t.ang, want);
      t.ang += clamp(diff, -dt * 7, dt * 7);
      if (Math.abs(diff) < 0.15 && t.fireT <= 0) {
        t.fireT = 0.085; t.ammo--;
        const a = t.ang + rand(-0.04, 0.04);
        fireBullet(t.x + Math.cos(t.ang) * 22, t.y + Math.sin(t.ang) * 22, a, 1000, 20, 2, 0.5, null, '#9fe8ff');
        part(t.x + Math.cos(t.ang) * 24, t.y + Math.sin(t.ang) * 24, 0, 0, 0.05, 6, '#cff4ff', 0.8);
        AU.play('turret');
      }
    } else t.ang += dt * 0.6;
  }
}

/* ---------- extraction ---------- */
function startExtraction() {
  G.extractT = 60; G.extractSpawnT = 3;
  msg('Extraction inbound in 60 seconds. Hold the zone!', '#ffd23c');
  AU.play('alarm');
}

/* ===================== entities: state, player, aliens, bullets, effects ===================== */
const G = {
  state: 'menu', // menu | play | pause | over
  t: 0, time: 0, level: 1, world: null, player: null,
  aliens: [], beacons: [], pods: [], turrets: [], strikes: [], booms: [], nades: [], jets: [], breaches: [],
  fires: [], beams: [], lasers: [], mines: [], shields: [], active: [],
  shake: 0, cam: { x: 0, y: 0 }, kills: 0, deaths: 0, lives: 5, maxLives: 5,
  phase: 'obj', waveT: 45, extractT: -1, extractSpawnT: 0, shuttle: null, overT: -1, result: null,
  cd: {}, menu: { open: false, input: '', ready: null, err: 0 }, maxAliens: 80, diff: DIFFS[1], tut: null,
};

/* ---------- pools (no per-frame allocation) ---------- */
const BULLETS = [];
for (let i = 0; i < 500; i++) BULLETS.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, dmg: 0, from: 0, blast: null, color: '#fff', flame: false, pierce: false, hits: null });
let bulletIdx = 0;
function fireBullet(x, y, ang, speed, dmg, from, life, blast, color) {
  for (let n = 0; n < BULLETS.length; n++) {
    const b = BULLETS[bulletIdx];
    bulletIdx = (bulletIdx + 1) % BULLETS.length;
    if (b.on) continue;
    b.on = true; b.x = x; b.y = y; b.vx = Math.cos(ang) * speed; b.vy = Math.sin(ang) * speed;
    b.life = b.max = life; b.dmg = dmg; b.from = from; b.blast = blast || null; b.color = color || '#fff'; b.flame = false; b.pierce = false; b.hits = null;
    return b;
  }
  return null;
}
const PARTS = [];
for (let i = 0; i < 700; i++) PARTS.push({ life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, size: 1, color: '#fff', drag: 0.9, grow: 0 });
let partIdx = 0;
function part(x, y, vx, vy, life, size, color, drag, grow) {
  const p = PARTS[partIdx]; partIdx = (partIdx + 1) % PARTS.length;
  p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = p.max = life; p.size = size; p.color = color; p.drag = drag == null ? 0.9 : drag; p.grow = grow || 0;
}
const DECALS = [];
for (let i = 0; i < 260; i++) DECALS.push({ on: false, x: 0, y: 0, r: 0, color: '', rot: 0, kind: 0 });
let decalIdx = 0;
function decal(x, y, r, color, kind) {
  const d = DECALS[decalIdx]; decalIdx = (decalIdx + 1) % DECALS.length;
  d.on = true; d.x = x; d.y = y; d.r = r; d.color = color; d.kind = kind || 0; d.rot = Math.random() * TAU;
}
function burst(x, y, n, color, speed, life, size) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, s = speed * (0.3 + Math.random());
    part(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.6 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.8), color, 0.88);
  }
}

/* ---------- messages ---------- */
function msg(text, color) {
  G.msgs = G.msgs || [];
  G.msgs.push({ text, color: color || '#fff', t: 4.5 });
  if (G.msgs.length > 4) G.msgs.shift();
  G.msgDirty = true;
}

/* ---------- player ---------- */
function makeWeapon(id) { const d = WEAPONS[id]; return { id, def: d, ammo: d.mag, mags: d.mags }; }
function newPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, r: 13, hp: 100, ang: -Math.PI / 2, weapons: [makeWeapon('rifle'), null], cur: 0,
    fireT: 0, reloadT: 0, stims: 4, nades: 3, stam: 1, dead: false, respawnT: 0, inv: 0, walk: 0, hurtT: 0,
    dropT: 1.1, healT: 0, sprint: false, meleeT: 0, swing: 0, swingSide: 1,
  };
}
function curWeapon() { const p = G.player; return p.weapons[p.cur] || p.weapons[0]; }
function screenToWorld(sx, sy) { return { x: (sx - VW / 2) / SCALE + G.cam.x, y: (sy - VH / 2) / SCALE + G.cam.y }; }

function startReload() {
  const p = G.player, w = curWeapon();
  if (p.reloadT > 0 || p.dead || w.ammo >= w.def.mag || w.mags <= 0) return;
  p.reloadT = w.def.reload; AU.play('reload');
  if (G.tut) G.tut.reloaded = true;
}
function swapWeapon(i) {
  const p = G.player;
  if (i == null) i = p.cur ? 0 : 1;
  if (!p.weapons[i] || i === p.cur) return;
  p.cur = i; p.reloadT = 0; p.fireT = 0.25; AU.play('reload');
}
function throwGrenade() {
  const p = G.player;
  if (p.dead || p.dropT > 0 || p.nades <= 0) return;
  p.nades--;
  const m = aimPoint(320);
  const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy) || 1;
  G.nades.push({ x: p.x, y: p.y, sx: p.x, sy: p.y, tx: m.x, ty: m.y, t: 0, flight: 0.25 + d / 700, fuse: 1.6 });
  AU.play('throw');
}
function useStim() {
  const p = G.player;
  if (p.dead || p.stims <= 0 || p.hp >= 100) return;
  p.stims--; p.healT = 1; AU.play('stim');
  burst(p.x, p.y, 12, '#7dff8a', 80, 0.6, 3);
}
/* melee: V or middle mouse. Hits every alien in an arc in front of the soldier. */
const MELEE_HITS = [];
function meleeAttack() {
  const p = G.player;
  if (p.dead || p.dropT > 0 || p.meleeT > 0 || G.menu.open) return;
  const m = MELEE[SAVE.melee] || MELEE.knife;
  p.meleeT = m.cd; p.swing = 0.2; p.swingSide = -p.swingSide;
  if (G.tut) G.tut.melee = (G.tut.melee || 0) + 1;
  MELEE_HITS.length = 0;
  queryAliens(p.x, p.y, m.range + 40);
  for (let n = 0; n < nearN; n++) {
    const a = G.aliens[NEAR[n]];
    if (a.hp <= 0 || a.emerge > 0) continue;
    const dx = a.x - p.x, dy = a.y - p.y, d = Math.hypot(dx, dy);
    if (d > m.range + a.r + p.r) continue;
    if (d > a.r + 6 && Math.abs(angDiff(p.ang, Math.atan2(dy, dx))) > m.arc / 2) continue;
    MELEE_HITS.push(a);
  }
  for (const a of MELEE_HITS) { // act after the NEAR loop (damageAlien never queries, but keep the rule)
    const dx = a.x - p.x, dy = a.y - p.y, d = Math.hypot(dx, dy) || 1;
    damageAlien(a, m.dmg, dx / d * m.knock, dy / d * m.knock);
    if (a.hp > 0 && m.stun) { a.stun = Math.max(a.stun || 0, m.stun); a.vx = dx / d * m.knock * 0.4; a.vy = dy / d * m.knock * 0.4; }
    burst(a.x - dx / d * a.r, a.y - dy / d * a.r, 6, SAVE.melee === 'fists' ? '#fff1c0' : a.d.color, 120, 0.25, 2.5);
  }
  for (const nst of G.world.nests) if (!nst.dead && d2(p.x, p.y, nst.x, nst.y) < (m.range + nst.r + p.r) ** 2) { damageNest(nst, m.dmg * 0.5); MELEE_HITS.push(nst); }
  AU.play(MELEE_HITS.length ? (SAVE.melee === 'fists' ? 'punch' : 'slash') : 'swing');
  if (MELEE_HITS.length) G.shake = Math.max(G.shake, SAVE.melee === 'fists' ? 3 : 2);
}

/* the point the player is aiming at, clamped to maxD from the player */
function aimPoint(maxD) {
  const p = G.player;
  const m = screenToWorld(mouse.sx, mouse.sy);
  let tx = m.x, ty = m.y;
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d > maxD) { tx = p.x + (dx / d) * maxD; ty = p.y + (dy / d) * maxD; }
  return { x: clamp(tx, 20, G.world.W - 20), y: clamp(ty, 20, G.world.H - 20) };
}

function hurtPlayer(dmg, quiet) {
  const p = G.player;
  if (p.dead || p.inv > 0 || p.dropT > 0 || G.state !== 'play' || G.result) return;
  if (G.tut) dmg *= 0.25; // the tutorial is forgiving
  p.hp -= dmg * G.diff.dmg; p.hurtT = Math.max(p.hurtT, quiet ? 0.12 : 0.3);
  if (!quiet) { G.shake = Math.max(G.shake, 6); AU.play('hurt'); burst(p.x, p.y, 6, '#d33', 90, 0.4, 3); }
  if (p.hp <= 0) killPlayer();
}
function killPlayer() {
  const p = G.player;
  p.dead = true; p.hp = 0; G.deaths++;
  burst(p.x, p.y, 30, '#b22', 160, 0.8, 4);
  decal(p.x, p.y, 26, 'rgba(120,10,10,.55)', 1);
  G.menu.open = false; G.menu.ready = null; G.menu.input = '';
  if (p.weapons[1]) { // drop the support weapon where you fell; you can pick it back up
    G.pods.push({ kind: 'weapon', weap: p.weapons[1], x: p.x, y: p.y, fall: 0, landed: true, used: false, life: 0 });
    p.weapons[1] = null; p.cur = 0;
  }
  if (G.lives > 0) { G.lives--; p.respawnT = 4; msg('You died. Reinforcing… (' + G.lives + ' left)', '#ff6b5a'); }
  else { p.respawnT = 999; msg('No reinforcements left.', '#ff6b5a'); G.overT = 2.5; G.result = 'lose'; }
}
function respawn() {
  const p = G.player;
  let x = p.x, y = p.y;
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * TAU, r = 80 + Math.random() * 120;
    const nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
    if (freeSpot(nx, ny, 20)) { x = nx; y = ny; break; }
  }
  p.x = x; p.y = y; p.vx = p.vy = 0; p.hp = 100; p.dead = false; p.dropT = 1.1; p.inv = 0;
  p.weapons[0] = makeWeapon('rifle'); p.cur = 0; p.reloadT = 0;
  p.stims = Math.max(p.stims, 2); p.nades = Math.max(p.nades, 2);
  AU.play('pod');
}

function updatePlayer(dt) {
  const p = G.player;
  if (p.dead) {
    p.respawnT -= dt;
    if (p.respawnT <= 0 && G.result == null) respawn();
    return;
  }
  if (p.dropT > 0) { // arriving in a drop pod
    p.dropT -= dt;
    if (p.dropT <= 0) { landImpact(p.x, p.y, false); p.inv = 1.5; }
    return;
  }
  p.inv = Math.max(0, p.inv - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.meleeT = Math.max(0, p.meleeT - dt); p.swing = Math.max(0, p.swing - dt);
  if (p.healT > 0) { p.healT -= dt; p.hp = Math.min(100, p.hp + 100 * dt); }

  // aim
  { const m = screenToWorld(mouse.sx, mouse.sy); p.ang = Math.atan2(m.y - p.y, m.x - p.x); }

  // move
  let mx = 0, my = 0;
  if (!G.menu.open) {
    if (keys.KeyW || keys.ArrowUp) my -= 1;
    if (keys.KeyS || keys.ArrowDown) my += 1;
    if (keys.KeyA || keys.ArrowLeft) mx -= 1;
    if (keys.KeyD || keys.ArrowRight) mx += 1;
  }
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  const wantSprint = (keys.ShiftLeft || keys.ShiftRight) && len > 0.1;
  p.sprint = wantSprint && p.stam > 0.02;
  if (p.sprint) p.stam = Math.max(0, p.stam - dt * 0.28); else p.stam = Math.min(1, p.stam + dt * (len > 0.1 ? 0.12 : 0.22));
  const sp = 165 * (p.sprint ? 1.55 : 1) * (p.reloadT > 0 ? 0.85 : 1);
  const k = 1 - Math.exp(-dt * 14);
  p.vx = lerp(p.vx, mx * sp, k); p.vy = lerp(p.vy, my * sp, k);
  p.x += p.vx * dt; p.y += p.vy * dt;
  pushOut(p, p.r);
  p.walk += Math.hypot(p.vx, p.vy) * dt * 0.06;

  // weapon
  const w = curWeapon(), d = w.def;
  p.fireT -= dt;
  if (p.reloadT > 0) {
    p.reloadT -= dt;
    if (p.reloadT <= 0) { w.ammo = d.mag; w.mags--; p.reloadT = 0; }
  } else {
    const firing = mouse.down && !mouse.consumed;
    if (firing && !G.menu.ready && !G.menu.open && !p.sprint && p.fireT <= 0) {
      if (w.ammo > 0) {
        w.ammo--; p.fireT = d.rate;
        const a = p.ang + (Math.random() - 0.5) * d.spread;
        const mx2 = p.x + Math.cos(p.ang) * 20, my2 = p.y + Math.sin(p.ang) * 20;
        const nb = fireBullet(mx2, my2, a, d.speed * (d.flame ? rand(0.8, 1.1) : 1), d.dmg, 0, d.range / d.speed, d.blast, d.color);
        if (nb) { nb.flame = !!d.flame; nb.pierce = !!d.pierce; if (d.pierce) nb.hits = []; }
        part(mx2, my2, Math.cos(a) * 60, Math.sin(a) * 60, 0.06, d.blast ? 9 : 6, '#ffd27a', 0.8);
        addLight(mx2, my2, d.flame ? 110 : d.pierce ? 220 : 170, d.flame ? '255,140,60' : d.pierce ? '150,225,255' : '255,205,130', d.flame ? 0.08 : 0.07, 1);
        if (!d.flame && !d.blast) { // ejected shell casing
          const ea = p.ang + Math.PI / 2 + rand(-0.3, 0.3);
          part(p.x + Math.cos(p.ang) * 8, p.y + Math.sin(p.ang) * 8, Math.cos(ea) * rand(90, 150), Math.sin(ea) * rand(90, 150), 0.7, 1.6, '#c9a14a', 0.86);
        }
        if (d.backblast) { for (let i = 0; i < 6; i++) part(p.x - Math.cos(p.ang) * 14, p.y - Math.sin(p.ang) * 14, -Math.cos(p.ang + rand(-0.5, 0.5)) * 120, -Math.sin(p.ang + rand(-0.5, 0.5)) * 120, 0.5, 6, 'rgba(200,200,200,.6)', 0.9, 14); }
        G.shake = Math.max(G.shake, d.backblast || d.pierce ? 5 : d.flame ? 0.5 : 1.5);
        const kick = d.backblast || d.pierce ? 120 : d.flame ? 1 : 8; p.vx -= Math.cos(p.ang) * kick; p.vy -= Math.sin(p.ang) * kick;
        AU.play(d.sound);
        if (w.ammo === 0 && w.mags > 0) startReload();
      } else if (w.mags > 0) startReload();
      else { AU.play('empty'); p.fireT = 0.3; if (p.cur === 1 && p.weapons[0]) { msg('Out of ammo: switching to rifle'); swapWeapon(0); } }
    }
  }
}

/* drop-pod / respawn landing */
function landImpact(x, y, friendly) {
  explode(x, y, 55, 400, friendly, true);
  for (let i = 0; i < 14; i++) part(x, y, rand(-200, 200), rand(-200, 200), 0.8, 10, 'rgba(150,130,110,.5)', 0.9, 20);
}

/* ---------- aliens ---------- */
const AG = { cs: 80, gw: 0, gh: 0, head: null, next: new Int32Array(1024) };
const NEAR = new Int32Array(1024);
let nearN = 0;
function buildAlienGrid() {
  const w = G.world;
  if (!AG.head || AG.w !== w) { AG.gw = Math.ceil(w.W / AG.cs); AG.gh = Math.ceil(w.H / AG.cs); AG.head = new Int32Array(AG.gw * AG.gh); AG.w = w; }
  AG.head.fill(-1);
  const A = G.aliens;
  for (let i = 0; i < A.length; i++) {
    const a = A[i];
    const c = clamp((a.x / AG.cs) | 0, 0, AG.gw - 1) + clamp((a.y / AG.cs) | 0, 0, AG.gh - 1) * AG.gw;
    AG.next[i] = AG.head[c]; AG.head[c] = i;
  }
}
/* fills NEAR[0..nearN) with indices of aliens whose cell is within rad of (x,y) */
function queryAliens(x, y, rad) {
  nearN = 0;
  const x0 = clamp(((x - rad) / AG.cs) | 0, 0, AG.gw - 1), x1 = clamp(((x + rad) / AG.cs) | 0, 0, AG.gw - 1);
  const y0 = clamp(((y - rad) / AG.cs) | 0, 0, AG.gh - 1), y1 = clamp(((y + rad) / AG.cs) | 0, 0, AG.gh - 1);
  for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
    for (let i = AG.head[gx + gy * AG.gw]; i !== -1; i = AG.next[i]) if (nearN < NEAR.length) NEAR[nearN++] = i;
  }
}

function spawnAlien(type, x, y, aggro) {
  if (G.aliens.length >= G.maxAliens) return null;
  const d = ALIENS[type];
  const hp = d.hp * (1 + (G.level - 1) * 0.08) * G.diff.hp;
  const a = {
    type, d, x, y, vx: 0, vy: 0, r: d.r, hp, max: hp, atkT: Math.random() * d.atk, aggro: !!aggro,
    ang: Math.random() * TAU, wanderT: 0, wx: x, wy: y, state: 0, stT: 0, chx: 0, chy: 0, flash: 0, emerge: 0.5, leg: Math.random() * 10, side: Math.random() < 0.5 ? 1 : -1,
  };
  G.aliens.push(a);
  return a;
}
function alienType() {
  const r = Math.random(), L = G.level;
  if (r < 0.04 + L * 0.02) return 'brute';
  if (r < 0.26 + L * 0.04) return 'spitter';
  return 'skitter';
}
function damageAlien(a, dmg, kx, ky, quiet) {
  if (a.hp <= 0) return;
  a.hp -= dmg; a.flash = 0.08; a.aggro = true;
  const kb = a.type === 'brute' ? 0.02 : 0.12;
  a.vx += kx * kb; a.vy += ky * kb;
  if (!quiet) burst(a.x, a.y, 3, a.d.color, 70, 0.3, 2.5);
  if (a.hp <= 0) {
    G.kills++;
    burst(a.x, a.y, a.type === 'brute' ? 26 : 12, a.d.color, 140, 0.6, 3.5);
    burst(a.x, a.y, 6, a.d.dark, 80, 0.8, 4);
    decal(a.x, a.y, a.r * 1.4, a.type === 'spitter' ? 'rgba(110,190,40,.45)' : 'rgba(170,120,30,.45)', 1);
    AU.play('die');
  } else if (!quiet) AU.play('hit');
}
function updateAliens(dt) {
  const p = G.player, A = G.aliens;
  const pAlive = !p.dead && p.dropT <= 0;
  for (let i = 0; i < A.length; i++) {
    const a = A[i];
    if (a.hp <= 0) continue;
    a.flash = Math.max(0, a.flash - dt);
    if (a.emerge > 0) { a.emerge -= dt; continue; }
    if (a.stun > 0) { // stunned: drift to a stop, no attacks
      a.stun -= dt; a.vx *= 0.85; a.vy *= 0.85; a.x += a.vx * dt; a.y += a.vy * dt; pushOut(a, a.r);
      if (Math.random() < dt * 6) part(a.x + rand(-a.r, a.r), a.y + rand(-a.r, a.r), 0, -20, 0.3, 2, '#9fe8ff', 0.9);
      continue;
    }
    a.atkT -= dt; a.leg += dt;
    let tx = p.x, ty = p.y;
    const dx = tx - a.x, dy = ty - a.y, dist = Math.hypot(dx, dy) || 1;
    let wantX = 0, wantY = 0, spd = a.d.speed;
    if (!a.aggro && pAlive && dist < 430 && !G.tut) a.aggro = true;
    if (a.aggro && (!pAlive || dist > 1600)) a.aggro = false;
    if (!a.aggro) { // wander
      a.wanderT -= dt;
      if (a.wanderT <= 0) { a.wanderT = rand(2, 5); a.wx = a.x + rand(-120, 120); a.wy = a.y + rand(-120, 120); }
      const wx = a.wx - a.x, wy = a.wy - a.y, wd = Math.hypot(wx, wy);
      if (wd > 10) { wantX = wx / wd; wantY = wy / wd; spd *= 0.3; }
    } else if (a.type === 'skitter') {
      wantX = dx / dist; wantY = dy / dist;
      // slight weave so swarms don't move in single file
      const s = Math.sin(a.leg * 3) * 0.35 * a.side;
      wantX += -dy / dist * s; wantY += dx / dist * s;
      if (dist < a.r + p.r + 6 && a.atkT <= 0) { a.atkT = a.d.atk; hurtPlayer(a.d.dmg); }
    } else if (a.type === 'spitter') {
      const keep = a.d.keep;
      if (dist > keep + 40) { wantX = dx / dist; wantY = dy / dist; }
      else if (dist < keep - 70) { wantX = -dx / dist; wantY = -dy / dist; }
      else { wantX = -dy / dist * a.side * 0.6; wantY = dx / dist * a.side * 0.6; spd *= 0.6; }
      if (a.atkT <= 0 && dist < 520 && pAlive) {
        a.atkT = a.d.atk * rand(0.8, 1.2);
        const lead = dist / 380;
        const ang = Math.atan2(p.y + p.vy * lead * 0.6 - a.y, p.x + p.vx * lead * 0.6 - a.x);
        fireBullet(a.x + Math.cos(ang) * a.r, a.y + Math.sin(ang) * a.r, ang, 380, a.d.dmg, 1, 1.6, null, '#a6ff3a');
        AU.play('acid');
      }
      if (dist < a.r + p.r + 4 && a.atkT <= 0) { a.atkT = a.d.atk; hurtPlayer(a.d.dmg * 0.6); }
    } else { // brute: walk, wind up, charge
      a.stT -= dt;
      if (a.state === 0) {
        wantX = dx / dist; wantY = dy / dist;
        if (dist < 280 && a.stT <= 0 && pAlive) { a.state = 1; a.stT = 0.55; a.chx = dx / dist; a.chy = dy / dist; }
        if (dist < a.r + p.r + 6 && a.atkT <= 0) { a.atkT = a.d.atk; hurtPlayer(a.d.dmg); }
      } else if (a.state === 1) { // wind-up: aim tracks slowly
        a.chx = lerp(a.chx, dx / dist, dt * 3); a.chy = lerp(a.chy, dy / dist, dt * 3);
        const l = Math.hypot(a.chx, a.chy) || 1; a.chx /= l; a.chy /= l;
        spd = 0;
        if (a.stT <= 0) { a.state = 2; a.stT = 0.9; a.hitDone = false; }
      } else {
        wantX = a.chx; wantY = a.chy; spd = 340;
        if (!a.hitDone && dist < a.r + p.r + 8) { a.hitDone = true; hurtPlayer(a.d.dmg * 1.2); p.vx += a.chx * 500; p.vy += a.chy * 500; }
        if (Math.random() < 0.5) part(a.x, a.y, rand(-30, 30), rand(-30, 30), 0.5, 7, 'rgba(140,120,100,.4)', 0.9, 10);
        if (a.stT <= 0) { a.state = 0; a.stT = 2.2; }
      }
    }
    const k = 1 - Math.exp(-dt * (a.state === 2 ? 3 : 8));
    a.vx = lerp(a.vx, wantX * spd, k); a.vy = lerp(a.vy, wantY * spd, k);
    // separation
    queryAliens(a.x, a.y, a.r + 30);
    for (let n = 0; n < nearN; n++) {
      const j = NEAR[n]; if (j === i) continue;
      const b = A[j]; if (b.hp <= 0) continue;
      const sx = a.x - b.x, sy = a.y - b.y, rr = a.r + b.r;
      const dd = sx * sx + sy * sy;
      if (dd < rr * rr && dd > 0.01) {
        const dl = Math.sqrt(dd), push = (rr - dl) * 0.5 * (b.r / rr) * 2;
        a.x += (sx / dl) * push * 0.5; a.y += (sy / dl) * push * 0.5;
      }
    }
    a.x += a.vx * dt; a.y += a.vy * dt;
    pushOut(a, a.r);
    for (let k = 0; k < G.shields.length; k++) { // shield domes keep aliens out
      const sh = G.shields[k], sx = a.x - sh.x, sy = a.y - sh.y, rr = sh.r + a.r, dd = sx * sx + sy * sy;
      if (dd < rr * rr) { const dl = Math.sqrt(dd) || 1; a.x = sh.x + sx / dl * rr; a.y = sh.y + sy / dl * rr; }
    }
    const sp = a.vx * a.vx + a.vy * a.vy;
    if (sp > 25) { const ta = Math.atan2(a.vy, a.vx); a.ang += angDiff(a.ang, a.aggro && a.state !== 2 && a.type === 'spitter' ? Math.atan2(dy, dx) : ta) * Math.min(1, dt * 10); }
    else if (a.aggro) a.ang += angDiff(a.ang, Math.atan2(dy, dx)) * Math.min(1, dt * 6);
  }
  // compact dead
  let j = 0;
  for (let i = 0; i < A.length; i++) if (A[i].hp > 0) A[j++] = A[i];
  A.length = j;
}

/* ---------- bullets ---------- */
function updateBullets(dt) {
  const p = G.player, w = G.world, A = G.aliens;
  for (let i = 0; i < BULLETS.length; i++) {
    const b = BULLETS[i];
    if (!b.on) continue;
    const steps = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 10));
    const sdt = dt / steps;
    let hitA = null, hitN = null, dead = false;
    for (let s = 0; s < steps && !dead; s++) {
      b.x += b.vx * sdt; b.y += b.vy * sdt;
      if (b.blast && Math.random() < 0.6) part(b.x, b.y, rand(-20, 20), rand(-20, 20), 0.5, 4, 'rgba(200,200,200,.5)', 0.9, 10);
      if (b.x < 0 || b.y < 0 || b.x > w.W || b.y > w.H || rockHit(b.x, b.y, 0)) { dead = true; if (!b.blast && !b.flame) burst(b.x, b.y, 3, '#cbb', 60, 0.25, 2); break; }
      if (b.from !== 1) {
        queryAliens(b.x, b.y, 30);
        for (let n = 0; n < nearN; n++) {
          const a = A[NEAR[n]];
          if (a.hp > 0 && a.emerge <= 0 && d2(b.x, b.y, a.x, a.y) < (a.r + 3) * (a.r + 3)) {
            if (b.pierce) { if (!b.hits.includes(a)) { b.hits.push(a); damageAlien(a, b.dmg, b.vx * 0.3, b.vy * 0.3); } continue; }
            hitA = a; break;
          }
        }
        if (hitA) { dead = true; break; }
        for (const nst of w.nests) if (!nst.dead && d2(b.x, b.y, nst.x, nst.y) < nst.r * nst.r) {
          if (b.pierce) { if (!b.hits.includes(nst)) { b.hits.push(nst); damageNest(nst, b.dmg); } continue; }
          hitN = nst; break;
        }
        if (hitN) { dead = true; break; }
      } else if (shieldBlocks(b.x, b.y)) {
        dead = true; burst(b.x, b.y, 6, '#9fe8ff', 80, 0.3, 2.5); break;
      } else if (!p.dead && p.dropT <= 0 && d2(b.x, b.y, p.x, p.y) < (p.r + 5) * (p.r + 5)) {
        hurtPlayer(b.dmg); dead = true;
        decal(b.x, b.y, 10, 'rgba(140,230,40,.35)', 1);
        break;
      }
    }
    b.life -= dt;
    if (b.life <= 0) dead = true;
    if (dead) {
      b.on = false;
      if (b.blast) explode(b.x, b.y, b.blast.r, b.blast.dmg, true);
      else if (hitA) damageAlien(hitA, b.dmg, b.vx, b.vy);
      else if (hitN) damageNest(hitN, b.dmg);
      else if (b.from === 1) burst(b.x, b.y, 5, '#a6ff3a', 50, 0.3, 2.5);
    }
  }
}

/* ---------- nests ---------- */
function shieldBlocks(x, y) {
  for (let k = 0; k < G.shields.length; k++) { const sh = G.shields[k]; if (d2(x, y, sh.x, sh.y) < sh.r * sh.r) return true; }
  return false;
}
function damageNest(n, dmg, quiet) {
  if (n.dead) return;
  n.hp -= dmg; n.flash = 0.08;
  if (!quiet) burst(n.x + rand(-20, 20), n.y + rand(-20, 20), 3, '#b06ad6', 80, 0.4, 3);
  if (n.hp <= 0) {
    n.dead = true;
    G.booms.push({ x: n.x, y: n.y, r: 110, t: 0, max: 0.7 });
    burst(n.x, n.y, 40, '#b06ad6', 220, 1, 5);
    decal(n.x, n.y, 70, 'rgba(60,20,70,.6)', 2);
    G.shake = Math.max(G.shake, 10);
    AU.play('bigboom');
    const left = G.world.nests.filter(x => !x.dead).length;
    msg(left ? 'Hive nest destroyed. ' + left + ' left.' : 'All hive nests destroyed!', '#d59cff');
    checkObjectives();
  }
}

/* ---------- explosions ---------- */
function explode(x, y, r, dmg, friendly, quiet) {
  G.booms.push({ x, y, r, t: 0, max: 0.45 });
  for (let i = 0; i < 14 + r / 6; i++) {
    const a = Math.random() * TAU, s = rand(40, 260) * r / 80;
    part(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(0.25, 0.6), rand(4, 9), i % 3 ? '#ffb347' : '#fff1a8', 0.86);
  }
  for (let i = 0; i < 6; i++) part(x + rand(-r, r) * 0.4, y + rand(-r, r) * 0.4, rand(-30, 30), rand(-30, 30), rand(0.8, 1.6), r * 0.25, 'rgba(60,55,50,.45)', 0.95, r * 0.4);
  for (let i = 0; i < 8; i++) part(x + rand(-r, r) * 0.3, y + rand(-r, r) * 0.3, rand(-40, 40), rand(-40, 40), rand(1.4, 2.6), r * 0.3, 'rgba(48,44,42,.5)', 0.96, r * 0.35); // lingering smoke
  for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, sp = rand(150, 380) * r / 80; part(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.4, 0.8), 1.8, '#3a3430', 0.88); } // debris
  for (let i = 0; i < 8; i++) { const a = Math.random() * TAU, sp = rand(80, 220) * r / 80; part(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.6, 1.2), 2.4, '#ffcf6a', 0.93); } // embers
  addLight(x, y, r * 4.5, '255,170,90', 0.45, 1.2);
  G.flash = Math.max(G.flash || 0, r > 100 ? 0.4 : r > 70 ? 0.18 : 0);
  decal(x, y, r * 0.75, 'rgba(20,14,10,.45)', 2);
  G.shake = Math.max(G.shake, r / 9);
  if (!quiet) AU.play(r > 75 ? 'bigboom' : 'boom'); else AU.play('boom');
  queryAliens(x, y, r + 30);
  const A = G.aliens;
  for (let n = 0; n < nearN; n++) {
    const a = A[NEAR[n]];
    const d = Math.sqrt(d2(x, y, a.x, a.y));
    if (d < r + a.r) { const f = 1 - 0.5 * d / (r + a.r); damageAlien(a, dmg * f, (a.x - x) / (d || 1) * 900, (a.y - y) / (d || 1) * 900); }
  }
  for (const nst of G.world.nests) {
    if (nst.dead) continue;
    const d = Math.sqrt(d2(x, y, nst.x, nst.y));
    if (d < r + nst.r) damageNest(nst, dmg * (1 - 0.5 * d / (r + nst.r)) * 0.9);
  }
  const p = G.player;
  if (friendly !== false && !p.dead) {
    const d = Math.sqrt(d2(x, y, p.x, p.y));
    if (d < r + p.r) {
      hurtPlayer(dmg * (1 - 0.5 * d / (r + p.r)) * 0.45);
      p.vx += (p.x - x) / (d || 1) * 300; p.vy += (p.y - y) / (d || 1) * 300;
    }
  }
}

/* ---------- small effects ---------- */
function updateEffects(dt) {
  for (let i = 0; i < PARTS.length; i++) {
    const p = PARTS[i];
    if (p.life <= 0) continue;
    p.life -= dt;
    const f = Math.pow(p.drag, dt * 60);
    p.vx *= f; p.vy *= f;
    p.x += p.vx * dt; p.y += p.vy * dt; p.size += p.grow * dt;
  }
  for (let i = G.booms.length - 1; i >= 0; i--) { const b = G.booms[i]; b.t += dt; if (b.t >= b.max) G.booms.splice(i, 1); }
  // grenades
  for (let i = G.nades.length - 1; i >= 0; i--) {
    const n = G.nades[i];
    n.t += dt;
    if (n.t < n.flight) { const f = n.t / n.flight; n.x = lerp(n.sx, n.tx, f); n.y = lerp(n.sy, n.ty, f); n.h = Math.sin(f * Math.PI) * 40; }
    else n.h = 0;
    n.fuse -= dt;
    if (n.fuse <= 0) { explode(n.x, n.y, 95, 240, true); G.nades.splice(i, 1); }
  }
  // breaches (dirt bursts where aliens dig out)
  for (let i = G.breaches.length - 1; i >= 0; i--) {
    const b = G.breaches[i]; b.t -= dt;
    if (Math.random() < 0.5) part(b.x + rand(-20, 20), b.y + rand(-20, 20), rand(-60, 60), rand(-60, 60), 0.6, 6, 'rgba(120,90,60,.6)', 0.88, 6);
    if (b.t <= 0) G.breaches.splice(i, 1);
  }
}

/* ===================== mission: setup, objectives, waves, exfil ===================== */
function startMission(level) {
  G.level = level;
  G.world = genWorld(level);
  const w = G.world;
  G.aliens.length = 0; G.beacons.length = 0; G.pods.length = 0; G.turrets.length = 0; G.strikes.length = 0;
  G.booms.length = 0; G.nades.length = 0; G.jets.length = 0; G.breaches.length = 0;
  G.fires.length = 0; G.beams.length = 0; G.lasers.length = 0; G.mines.length = 0; G.shields.length = 0;
  if (!SAVE.loadout) SAVE.loadout = DEFAULT_LOADOUT.slice();
  buildActive();
  for (const b of BULLETS) b.on = false;
  for (const p of PARTS) p.life = 0;
  for (const d of DECALS) d.on = false;
  G.player = newPlayer(w.start.x, w.start.y);
  G.cam.x = w.start.x; G.cam.y = w.start.y;
  G.kills = 0; G.deaths = 0; G.lives = G.maxLives = 5; G.time = 0;
  G.phase = 'obj'; G.waveT = Math.max(28, 55 - level * 3); G.extractT = -1; G.shuttle = null; G.overT = -1; G.result = null;
  G.cd = {}; CM.open = false; CM.ready = null; CM.input = '';
  G.maxAliens = 70 + level * 10;
  G.msgs = []; G.msgDirty = true;
  // idle patrols scattered around the planet (not near the landing zone)
  const groups = 10 + level * 2;
  for (let g = 0; g < groups; g++) {
    for (let tries = 0; tries < 30; tries++) {
      const x = rand(200, w.W - 200), y = rand(200, w.H - 200);
      if (d2(x, y, w.start.x, w.start.y) < 900 * 900 || !freeSpot(x, y, 30)) continue;
      const n = 2 + ((Math.random() * (2 + level * 0.5)) | 0);
      for (let i = 0; i < n; i++) {
        const a = spawnAlien(alienType(), x + rand(-50, 50), y + rand(-50, 50), false);
        if (a) { a.emerge = 0; pushOut(a, a.r); }
      }
      break;
    }
  }
  // nest guards
  for (const n of w.nests) for (let i = 0; i < 2 + level; i++) {
    const a = spawnAlien(i === 0 && level > 1 ? 'spitter' : 'skitter', n.x + rand(-90, 90), n.y + rand(-90, 90), false);
    if (a) { a.emerge = 0; pushOut(a, a.r); }
  }
  AU.play('pod');
  msg('Mission ' + level + ' on ' + w.name + '. Upload data at 3 terminals and destroy ' + w.nests.length + ' hive nests.', '#ffd23c');
  buildMinimapBase();
}

/* spawn a group of aliens digging out around (cx,cy), between minR and maxR away from it, and out of the player's sight when possible */
function spawnGroup(cx, cy, n, minR, maxR, aggro) {
  const p = G.player, w = G.world;
  let spawned = 0;
  for (let tries = 0; tries < 40 && spawned < n; tries++) {
    const a = Math.random() * TAU, r = rand(minR, maxR);
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (!freeSpot(x, y, 30)) continue;
    if (d2(x, y, p.x, p.y) < 380 * 380) continue;
    G.breaches.push({ x, y, t: 1.2 });
    decal(x, y, 34, 'rgba(50,35,20,.5)', 2);
    const k = Math.min(n - spawned, 2 + ((Math.random() * 3) | 0));
    for (let i = 0; i < k; i++) {
      const al = spawnAlien(alienType(), x + rand(-25, 25), y + rand(-25, 25), aggro);
      if (al) { al.emerge = 0.4 + i * 0.25; pushOut(al, al.r); spawned++; }
    }
  }
  return spawned;
}
function doneCount() { return G.world.terminals.filter(t => t.done).length; }
function nestsLeft() { return G.world.nests.filter(n => !n.dead).length; }

function checkObjectives() {
  if (G.phase !== 'obj') return;
  if (doneCount() === G.world.terminals.length && nestsLeft() === 0) {
    G.phase = 'exfil';
    msg('Objectives complete! Get to the extraction zone and call extraction (hold Space: ' + codeStr('ULDRU') + ')', '#ffd23c');
    AU.play('done');
  }
}
function codeStr(c) { return c.split('').map(k => ARW[k]).join(''); }

function updateMission(dt) {
  const w = G.world, p = G.player;
  const alive = !p.dead && p.dropT <= 0;
  G.time += dt;
  // terminals
  for (const t of w.terminals) {
    if (t.done) continue;
    const inside = alive && d2(p.x, p.y, t.x, t.y) < t.r * t.r;
    t.inside = inside;
    if (!inside) continue;
    if (!t.active) {
      t.active = true;
      msg('Uplink ' + t.label + ': uploading. Stay in the circle!', '#4fc3ff');
      spawnGroup(t.x, t.y, 4 + G.level * 2, 500, 700, true);
      AU.play('alarm');
    }
    const before = t.progress;
    t.progress = Math.min(1, t.progress + dt / 16);
    if (((before * 20) | 0) !== ((t.progress * 20) | 0)) AU.play('upload');
    t.spawnT -= dt;
    if (t.spawnT <= 0) { t.spawnT = Math.max(4, 8 - G.level * 0.5); spawnGroup(t.x, t.y, 2 + G.level, 480, 680, true); }
    if (t.progress >= 1) {
      t.done = true;
      const left = w.terminals.length - doneCount();
      msg(left ? 'Uplink ' + t.label + ' complete. ' + left + ' left.' : 'All uplinks complete!', '#4fc3ff');
      AU.play('done');
      checkObjectives();
    }
  }
  // nests spawn defenders while you are close
  for (const n of w.nests) {
    if (n.dead) continue;
    n.flash = Math.max(0, n.flash - dt); n.pulse += dt * 2;
    const dd = alive ? d2(p.x, p.y, n.x, n.y) : 1e9;
    if (dd > 900 * 900) continue;
    n.spawnT -= dt;
    if (n.spawnT <= 0) {
      n.spawnT = Math.max(2.5, 6 - G.level * 0.4) * rand(0.8, 1.2);
      const a = Math.random() * TAU;
      const al = spawnAlien(Math.random() < 0.15 + G.level * 0.03 ? 'spitter' : 'skitter', n.x + Math.cos(a) * (n.r + 14), n.y + Math.sin(a) * (n.r + 14), dd < 650 * 650);
      if (al) { al.emerge = 0.3; burst(al.x, al.y, 6, '#7a4a8a', 60, 0.4, 3); }
    }
  }
  // roaming breaches
  if (alive) {
    G.waveT -= dt;
    if (G.waveT <= 0) {
      G.waveT = Math.max(22, 50 - G.level * 3) * rand(0.8, 1.2);
      const size = 5 + G.level * 2 + doneCount() * 2 + (G.world.nests.length - nestsLeft());
      if (spawnGroup(p.x, p.y, size, 560, 760, true)) { msg('Hive breach detected!', '#ff8a6a'); AU.play('alarm'); }
    }
  }
  // extraction
  if (G.extractT >= 0) {
    G.extractT -= dt;
    G.extractSpawnT -= dt;
    if (G.extractSpawnT <= 0) { G.extractSpawnT = Math.max(3.5, 7 - G.level * 0.4); spawnGroup(w.extract.x, w.extract.y, 3 + G.level, 520, 720, true); }
    if (G.extractT <= 0) {
      G.extractT = -1;
      G.shuttle = { t: 0, state: 'land', board: 0 };
      msg('Shuttle is landing. Get in the zone to board!', '#ffd23c');
      AU.play('jet');
    }
  }
  if (G.shuttle) {
    const s = G.shuttle;
    s.t += dt;
    if (s.state === 'land' && s.t > 3) { s.state = 'wait'; s.t = 0; }
    if (s.state === 'wait') {
      if (inExtractZone()) { s.board += dt; if (s.board >= 2) { s.state = 'leave'; s.t = 0; G.result = 'win'; G.overT = 3; msg('Extracted! Mission complete.', '#7dff8a'); AU.play('done'); } }
      else s.board = Math.max(0, s.board - dt);
    }
  }
  if (G.overT > 0) { G.overT -= dt; if (G.overT <= 0) endMission(); }
  // messages expire
  if (G.msgs) for (let i = G.msgs.length - 1; i >= 0; i--) { G.msgs[i].t -= dt; if (G.msgs[i].t <= 0) { G.msgs.splice(i, 1); G.msgDirty = true; } }
}

function endMission() {
  const win = G.result === 'win';
  SAVE.kills += G.kills; SAVE.deaths += G.deaths;
  if (win) { SAVE.wins++; SAVE.level = G.level + 1; SAVE.best = Math.max(SAVE.best, SAVE.level); }
  saveGame();
  if (!win) AU.play('lose');
  showResult(win);
}

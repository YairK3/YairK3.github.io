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
  G.diff = DIFFS[clamp(SAVE.difficulty | 0, 0, DIFFS.length - 1)];
  G.kills = 0; G.deaths = 0; G.lives = G.maxLives = G.diff.lives; G.time = 0;
  G.phase = 'obj'; G.waveT = Math.max(28, 55 - level * 3) * G.diff.wave; G.extractT = -1; G.shuttle = null; G.overT = -1; G.result = null;
  G.cd = {}; CM.open = false; CM.ready = null; CM.input = ''; G.tut = null;
  G.maxAliens = Math.round((70 + level * 10) * G.diff.cap);
  G.msgs = []; G.msgDirty = true;
  // idle patrols scattered around the planet (not near the landing zone)
  const groups = Math.round((10 + level * 2) * G.diff.group);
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
  for (const n of w.nests) for (let i = 0; i < Math.max(1, Math.round((2 + level) * G.diff.group)); i++) {
    const a = spawnAlien(i === 0 && level > 1 ? 'spitter' : 'skitter', n.x + rand(-90, 90), n.y + rand(-90, 90), false);
    if (a) { a.emerge = 0; pushOut(a, a.r); }
  }
  AU.play('pod');
  msg('Mission ' + level + ' on ' + w.name + '. Upload data at 3 terminals and destroy ' + w.nests.length + ' hive nests.', '#ffd23c');
  buildMinimapBase();
}

/* spawn a group of aliens digging out around (cx,cy), between minR and maxR away from it, and out of the player's sight when possible */
function spawnGroup(cx, cy, n, minR, maxR, aggro) {
  n = Math.max(1, Math.round(n * G.diff.group));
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
  if (G.tut) updateTutorial(dt);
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
    if (t.spawnT <= 0) { t.spawnT = Math.max(4, 8 - G.level * 0.5) * G.diff.wave; spawnGroup(t.x, t.y, 2 + G.level, 480, 680, true); }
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
    const dd = alive && !G.tut ? d2(p.x, p.y, n.x, n.y) : 1e9;
    if (dd > 900 * 900) continue;
    n.spawnT -= dt;
    if (n.spawnT <= 0) {
      n.spawnT = Math.max(2.5, 6 - G.level * 0.4) * rand(0.8, 1.2) * G.diff.nest;
      const a = Math.random() * TAU;
      const al = spawnAlien(Math.random() < 0.15 + G.level * 0.03 ? 'spitter' : 'skitter', n.x + Math.cos(a) * (n.r + 14), n.y + Math.sin(a) * (n.r + 14), dd < 650 * 650);
      if (al) { al.emerge = 0.3; burst(al.x, al.y, 6, '#7a4a8a', 60, 0.4, 3); }
    }
  }
  // roaming breaches
  if (alive && !G.tut) {
    G.waveT -= dt;
    if (G.waveT <= 0) {
      G.waveT = Math.max(22, 50 - G.level * 3) * rand(0.8, 1.2) * G.diff.wave;
      const size = 5 + G.level * 2 + doneCount() * 2 + (G.world.nests.length - nestsLeft());
      if (spawnGroup(p.x, p.y, size, 560, 760, true)) { msg('Hive breach detected!', '#ff8a6a'); AU.play('alarm'); }
    }
  }
  // extraction
  if (G.extractT >= 0) {
    G.extractT -= dt;
    G.extractSpawnT -= dt;
    if (G.extractSpawnT <= 0) { G.extractSpawnT = Math.max(3.5, 7 - G.level * 0.4) * G.diff.wave; spawnGroup(w.extract.x, w.extract.y, 3 + G.level, 520, 720, true); }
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

/* ---------- tutorial ----------
   Runs at the start of a mission (first play, or when ticked on the briefing screen). While it runs no waves
   come, nests don't spawn and aliens don't notice you; training targets are frozen aliens. */
function tutTarget(dist, side) {
  const p = G.player;
  for (let k = 0; k < 20; k++) {
    const a0 = p.ang + side * 0.35 + (k ? rand(-0.6, 0.6) : 0);
    const x = p.x + Math.cos(a0) * dist, y = p.y + Math.sin(a0) * dist;
    if (!freeSpot(x, y, 16)) continue;
    const a = spawnAlien('skitter', x, y, false);
    if (a) { a.emerge = 0; a.stun = 1e9; a.tut = true; a.ang = Math.atan2(p.y - y, p.x - x); }
    return a;
  }
  return null;
}
function tutCallin() { // the stratagem the tutorial teaches: Resupply if picked, otherwise the first one
  return G.active.find(c => c.id === 'resupply') || G.active.find(c => c.kind !== 'extract');
}
const TUT_STEPS = [
  { text: () => 'Move with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>.', done: t => t.moved > 220 },
  { text: () => 'Hold <kbd>Shift</kbd> while moving to sprint. The blue bar under you is your stamina.', done: t => t.sprint > 0.8 },
  { text: () => 'Aim with the mouse and <b>click</b> to shoot. Take out the three frozen training aliens.', start: t => { t.targets = [tutTarget(210, -1), tutTarget(240, 0), tutTarget(210, 1)].filter(Boolean); },
    done: t => t.targets.every(a => a.hp <= 0) },
  { text: () => 'Press <kbd>V</kbd> (or the middle mouse button) to attack with your <b>' + (MELEE[SAVE.melee] || MELEE.knife).name.toLowerCase() + '</b>. Hit the alien next to you.', start: t => { t.targets = [tutTarget(48, 0)].filter(Boolean); },
    done: t => t.targets.every(a => a.hp <= 0) },
  { text: () => 'Press <kbd>R</kbd> to reload.', done: t => G.player.reloadT > 0 || t.reloaded },
  { text: () => 'Press <kbd>G</kbd> to throw a grenade where you aim.', done: t => G.player.nades < t.nades0 },
  { text: () => { const c = tutCallin(); return 'Stratagems: hold <kbd>Space</kbd> and type <span class="code">' + arrowsHtml(c.code) + '</span> (or WASD) to call <b>' + c.name + '</b>.'; },
    done: () => !!G.menu.ready || G.beacons.length > 0 },
  { text: () => '<b>Click</b> to throw the beacon. Strikes and drop pods hurt you too, so throw them away from yourself.', done: () => G.beacons.length > 0 || G.pods.length > 0 },
  { text: () => 'Hurt? Press <kbd>F</kbd> to heal with a stim. <kbd>1</kbd> <kbd>2</kbd> or <kbd>Q</kbd> switch weapons once you have a support weapon. <kbd>Esc</kbd> pauses.', info: true },
  { text: () => 'Your mission: upload data at the 3 <b class="b">uplinks</b> (stand in the blue circle) and destroy the <b class="p">hive nests</b> (purple). Follow the arrows at the screen edge. Then reach <b class="y">extraction</b> and call the shuttle.', info: true },
];
function startTutorial() {
  const p = G.player;
  G.tut = { i: 0, moved: 0, lx: p.x, ly: p.y, sprint: 0, nades0: p.nades, targets: [], next: false };
  if (TUT_STEPS[0].start) TUT_STEPS[0].start(G.tut);
}
function endTutorial(skipped) {
  const t = G.tut; if (!t) return;
  for (const a of G.aliens) if (a.tut) a.hp = 0;
  G.player.nades = Math.max(G.player.nades, t.nades0);
  G.cd = {}; // practice stratagem is ready again
  G.tut = null;
  SAVE.tutDone = true; saveGame();
  msg(skipped ? 'Tutorial skipped.' : 'Tutorial complete. Good luck, soldier!', '#7dff8a');
  if (!skipped) AU.play('done');
}
function updateTutorial(dt) {
  const t = G.tut, p = G.player;
  if (!t || p.dropT > 0) return;
  t.moved += Math.hypot(p.x - t.lx, p.y - t.ly); t.lx = p.x; t.ly = p.y;
  if (p.sprint) t.sprint += dt;
  const step = TUT_STEPS[t.i];
  if (step.info ? t.next : step.done(t)) {
    t.next = false; t.i++;
    AU.play('ready');
    if (t.i >= TUT_STEPS.length) { endTutorial(false); return; }
    if (TUT_STEPS[t.i].start) TUT_STEPS[t.i].start(t);
  }
}

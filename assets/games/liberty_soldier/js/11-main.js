/* ===================== main: input wiring, loop ===================== */
const ARROW_OF = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', KeyW: 'U', KeyS: 'D', KeyA: 'L', KeyD: 'R' };

input.onDown = (code, e) => {
  if (code === 'Escape') {
    if (G.coopPause) resumeGame(); // co-op: the pause screen is an overlay, the fight goes on
    else if (G.state === 'play') { if (NET.mode === 'client' && (G.termPanel || CM.ready || CM.open)) netSendKey('Escape'); else if (G.termPanel) G.termPanel = null; else if (CM.ready) cancelReady(); else if (CM.open) closeMenu(); else pauseGame(); }
    else if (G.state === 'pause') resumeGame();
    return;
  }
  if (G.state !== 'play' || G.coopPause) return;
  if (code === 'KeyM') { SAVE.sound = !SAVE.sound; saveGame(); msg('Sound ' + (SAVE.sound ? 'on' : 'off')); return; }
  if (NET.mode === 'client') { netSendKey(code); return; } // co-op client: the host runs the action
  handleKey(code);
};
/* a game key for the current player (co-op: the host also runs this for each remote player's keys) */
function handleKey(code) {
  const p = G.player;
  if (code === 'Enter' && G.tut) { G.tut.next = true; return; }
  if (G.termPanel && ARROW_OF[code]) { termArrow(ARROW_OF[code]); return; }
  if (code === 'Space') { openMenu(); return; }
  if (CM.open && ARROW_OF[code]) { menuArrow(ARROW_OF[code], code); if (!(CM.via === 'arrows' && !code.startsWith('Arrow'))) return; }
  if (code === 'KeyR') startReload();
  else if (code === 'KeyG') throwGrenade();
  else if (code === 'KeyF') useStim();
  else if (code === 'KeyE') interact();
  else if (code === 'KeyV') meleeAttack();
  else if (code === 'KeyC' || code === 'ControlLeft' || code === 'ControlRight') startDive();
  else if (code === 'Digit1') swapWeapon(0);
  else if (code === 'Digit2') swapWeapon(1);
  else if (code === 'KeyQ') swapWeapon();
  else if (code === 'KeyX') usePack();
  else if (code === 'Tab') { /* held: tactical map (drawn while keys.Tab) */ }
}
input.onUp = code => { if (NET.mode === 'client') { if (code === 'Space') netSendKey('Space', true); return; } if (code === 'Space' && CM.open) closeMenu(); };
input.onClear = () => { if (NET.mode === 'client') { netSendKey('Space', true); return; } if (CM.open) closeMenu(); };
// Ctrl+W (Ctrl is the dive key, W walks) or a stray close would end a mission silently: ask first while one is running
addEventListener('beforeunload', e => { if (G.state === 'play' || G.state === 'pause') { e.preventDefault(); e.returnValue = ''; } });
input.onHide = () => { if (G.state === 'play' && !G.coopPause) pauseGame(); };

addEventListener('mousemove', e => { mouse.sx = e.clientX; mouse.sy = e.clientY; mouse.moved = true; });
cv.addEventListener('mousedown', e => {
  mouse.sx = e.clientX; mouse.sy = e.clientY;
  if (G.state !== 'play' || G.coopPause) return;
  if (NET.mode === 'client') { if (e.button === 1) e.preventDefault(); netMouse(e.button, true); return; } // co-op client: the host acts on it
  if (e.button === 2) { cancelReady(); return; }
  if (e.button === 1) { e.preventDefault(); meleeAttack(); return; }
  if (e.button !== 0) return;
  if (CM.ready) { throwBeacon(); mouse.down = true; mouse.consumed = true; return; }
  mouse.down = true; mouse.consumed = false;
});
addEventListener('mouseup', e => { if (e.button === 0) { mouse.down = false; mouse.consumed = false; if (NET.mode === 'client') netMouse(0, false); } });
cv.addEventListener('contextmenu', e => e.preventDefault());
$('tut').addEventListener('click', e => { if (e.target.id === 'tutSkip') { endTutorial(true); e.stopPropagation(); } });
/* wheel: one swap per scroll gesture. A trackpad swipe (and its momentum) sends dozens of small events, so add them up
   to a notch's worth, swap once, then ignore the wheel until it has been still for 200 ms. */
const WHEEL = { acc: 0, last: 0, locked: false };
cv.addEventListener('wheel', e => {
  if (G.state !== 'play' || G.coopPause) return;
  e.preventDefault();
  const now = performance.now();
  if (now - WHEEL.last > 200) { WHEEL.acc = 0; WHEEL.locked = false; }
  WHEEL.last = now;
  if (WHEEL.locked) return;
  WHEEL.acc += Math.abs(e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 600 : 1);
  if (WHEEL.acc >= 40) { if (NET.mode === 'client') netSendKey('KeyQ'); else swapWeapon(); WHEEL.locked = true; }
}, { passive: false });

/* ---------- auto quality ----------
   Judges the median of the last 120 frame times, never single frames. Ignores 4 s after a mission
   starts, after resuming and after the tab comes back, and skips clamped (hitch) frames.
   Steps: median > 26 ms for 4 s lowers resolution (min 0.5); then median > 30 ms for 6 s turns
   lighting off (FX.autoLow). If it then runs < 14 ms for 10 s, lighting comes back once per mission.
   A resolution that proved too slow is never climbed back to (AQ.ceil) until the window is resized. */
const AQ = { buf: new Float32Array(120), tmp: new Float32Array(120), n: 0, i: 0, grace: 4, med: 0, tick: 0, slow: 0, vslow: 0, fast: 0, retried: false, warned: false, ceil: 1 };
function aqReset(newMission) { AQ.n = 0; AQ.i = 0; AQ.grace = 4; AQ.slow = AQ.vslow = AQ.fast = 0; if (newMission) AQ.retried = false; }
document.addEventListener('visibilitychange', () => aqReset(false));
addEventListener('resize', () => { AQ.ceil = 1; }); // a different window size: let every resolution be tried again
function autoQuality(rawDt, dt, work) {
  if (work != null) AQ.work = (AQ.work == null ? work : AQ.work * 0.95 + work * 0.05) ; // ms of CPU work per frame (smoothed)
  if (G.state !== 'play' || document.hidden) return;
  if (AQ.grace > 0) { AQ.grace -= dt; return; }
  if (rawDt >= 0.05) return; // hitch, not a speed problem
  AQ.buf[AQ.i] = rawDt; AQ.i = (AQ.i + 1) % AQ.buf.length; AQ.n = Math.min(AQ.buf.length, AQ.n + 1);
  if (AQ.n < 60) return;
  if (++AQ.tick % 10 === 0) { AQ.tmp.set(AQ.buf); const v = AQ.tmp.subarray(0, AQ.n).sort(); AQ.med = v[AQ.n >> 1]; }
  const med = AQ.med;
  AQ.slow = med > 0.026 ? AQ.slow + dt : 0;
  AQ.vslow = med > 0.030 && QUALITY <= 0.5 ? AQ.vslow + dt : 0;
  AQ.fast = med < 0.014 || (AQ.work != null && AQ.work < 7 && med < 0.0185) ? AQ.fast + dt : 0; // a 60 Hz screen never reports < 14 ms, so cheap frames count as fast
  if (AQ.slow > 4 && QUALITY > 0.5) { AQ.ceil = QUALITY - 0.25; QUALITY = Math.max(0.5, QUALITY - 0.25); resize(); aqReset(false); AQ.grace = 1; } // remember: this resolution was too slow
  else if (AQ.vslow > 6 && fxOn()) {
    FX.autoLow = true; AQ.vslow = 0;
    if (!AQ.warned) { AQ.warned = true; msg('Lighting reduced for speed. Esc to change.', '#ffd23c'); }
  } else if (AQ.fast > 10 && FX.autoLow && !AQ.retried && SAVE.gfx !== 'low') { FX.autoLow = false; AQ.retried = true; AQ.fast = 0; }
  // never climb back to a resolution that was already too slow (a GPU-bound laptop looked fast at the lower one and flipped back and forth)
  else if (AQ.fast > 8 && QUALITY < AQ.ceil && !FX.autoLow) { QUALITY = Math.min(AQ.ceil, QUALITY + 0.25); resize(); aqReset(false); AQ.grace = 1; }
}

/* ---------- loop ---------- */
let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const fT0 = performance.now();
  const rawDt = (now - lastT) / 1000; lastT = now;
  let dt = rawDt > 0.05 ? 0.05 : rawDt;
  if (dt <= 0) return;
  if (G.stop > 0) { G.stop -= dt; dt *= 0.15; } // hitstop
  G.t += dt;
  updateZoom(dt);
  if (G.state === 'play' && NET.mode === 'client') { netClientFrame(dt); updateHUD(dt); } // co-op client: the host simulates, this screen only shows it
  else if (G.state === 'play') {
    buildAlienGrid();
    updatePlayer(dt);
    if (NET.mode === 'host') netHostPlayers(dt); // co-op: the other soldiers, each with their own input
    updateAliens(dt);
    buildAlienGrid();
    updateBullets(dt);
    updateCallins(dt);
    updateEffects(dt);
    updateMission(dt);
    updateHUD(dt);
  } else if (G.state === 'menu' && G.world) {
    // slow pan over the landing zone behind the menu
    G.cam.x = G.world.start.x + Math.cos(G.t * 0.1) * 200; G.cam.y = G.world.start.y + Math.sin(G.t * 0.1) * 120;
  }
  if (G.state === 'play' || G.state === 'over') {
    const p = G.player;
    const m = screenToWorld(mouse.sx, mouse.sy);
    const tx = p.x + (m.x - p.x) * 0.18, ty = p.y + (m.y - p.y) * 0.18;
    const k = 1 - Math.exp(-dt * 6);
    G.cam.x = lerp(G.cam.x, tx, k); G.cam.y = lerp(G.cam.y, ty, k);
  }
  G.shake = Math.max(0, G.shake - dt * 30);
  G.barkCD = Math.max(0, (G.barkCD || 0) - dt); if (G.bark) G.bark.t -= dt;
  { const play = G.state === 'play', p = G.player; AU.update(dt, play && (G.aggroN || 0) > 6, play && (G.extractT >= 0 || (G.shuttle && G.shuttle.state !== 'leave')), G.extractT >= 0 ? 1 - G.extractT / 60 : 1, play && p && !p.dead && p.hp < 35); }
  if (G.state === 'play' || (G.menuDrawT = (G.menuDrawT || 0) - rawDt) <= 0) { draw(dt); if (G.state !== 'play') G.menuDrawT = 0.1; } // behind the near-opaque menus ~10 fps is plenty
  if (NET.mode) netTick(dt);
  autoQuality(rawDt, dt, performance.now() - fT0);
}

/* ---------- boot ---------- */
resize();
mouse.sx = VW / 2; mouse.sy = VH / 2;
startMission(SAVE.level);
showStart();
$('loading').remove();
requestAnimationFrame(frame);

window.__g = {
  G, SAVE, CM, startMission, spawnAlien, spawnGroup, explode, menuArrow,
  win() { const w0 = G.world; if (w0.gen) { w0.gen.cells = 3; w0.gen.done = true; w0.cells.forEach(c => { c.carried = false; c.delivered = true; }); } if (w0.main === 'alpha') { w0.alphaDead = true; if (G.alpha) G.alpha.hp = 0; } G.world.terminals.forEach(t => { t.done = true; t.progress = 1; t.unlocked = true; }); G.world.nests.forEach(n => { n.dead = true; n.hp = 0; n.holes.forEach(h => { h.dead = true; }); }); checkObjectives(); },
  tp(x, y) { G.player.x = x; G.player.y = y; },
  god() { G.player.hp = 1e9; },
  AQ, FX,
};

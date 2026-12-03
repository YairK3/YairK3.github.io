/* ===================== main: input wiring, loop ===================== */
const ARROW_OF = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', KeyW: 'U', KeyS: 'D', KeyA: 'L', KeyD: 'R' };

input.onDown = (code, e) => {
  if (code === 'Escape') {
    if (G.state === 'play') { if (CM.ready) cancelReady(); else if (CM.open) closeMenu(); else pauseGame(); }
    else if (G.state === 'pause') resumeGame();
    return;
  }
  if (G.state !== 'play') return;
  const p = G.player;
  if (code === 'Enter' && G.tut) { G.tut.next = true; return; }
  if (code === 'Space') { openMenu(); return; }
  if (CM.open && ARROW_OF[code]) { menuArrow(ARROW_OF[code]); return; }
  if (code === 'KeyR') startReload();
  else if (code === 'KeyG') throwGrenade();
  else if (code === 'KeyF') useStim();
  else if (code === 'KeyE') interact();
  else if (code === 'KeyV') meleeAttack();
  else if (code === 'Digit1') swapWeapon(0);
  else if (code === 'Digit2') swapWeapon(1);
  else if (code === 'KeyQ') swapWeapon();
  else if (code === 'KeyM') { SAVE.sound = !SAVE.sound; saveGame(); msg('Sound ' + (SAVE.sound ? 'on' : 'off')); }
  if (p.dead) return;
};
input.onUp = code => { if (code === 'Space' && CM.open) closeMenu(); };
input.onClear = () => { if (CM.open) closeMenu(); };
input.onHide = () => { if (G.state === 'play') pauseGame(); };

addEventListener('mousemove', e => { mouse.sx = e.clientX; mouse.sy = e.clientY; mouse.moved = true; });
cv.addEventListener('mousedown', e => {
  mouse.sx = e.clientX; mouse.sy = e.clientY;
  if (G.state !== 'play') return;
  if (e.button === 2) { cancelReady(); return; }
  if (e.button === 1) { e.preventDefault(); meleeAttack(); return; }
  if (e.button !== 0) return;
  if (CM.ready) { throwBeacon(); mouse.down = true; mouse.consumed = true; return; }
  mouse.down = true; mouse.consumed = false;
});
addEventListener('mouseup', e => { if (e.button === 0) { mouse.down = false; mouse.consumed = false; } });
cv.addEventListener('contextmenu', e => e.preventDefault());
$('tut').addEventListener('click', e => { if (e.target.id === 'tutSkip') { endTutorial(true); e.stopPropagation(); } });
cv.addEventListener('wheel', e => { if (G.state === 'play') { swapWeapon(); e.preventDefault(); } }, { passive: false });

/* ---------- loop ---------- */
let lastT = performance.now(), slowT = 0, fastT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastT) / 1000; lastT = now;
  if (dt > 0.05) dt = 0.05;
  if (dt <= 0) return;
  G.t += dt;
  if (G.state === 'play') {
    buildAlienGrid();
    updatePlayer(dt);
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
  draw(dt);
  // auto quality: drop resolution if frames are slow, raise it back when fast
  if (G.state !== 'play' || document.hidden) { /* only judge speed during real play */ }
  else if (dt > 0.024) { slowT += dt; fastT = 0; } else { fastT += dt; slowT = Math.max(0, slowT - dt * 0.5); }
  if (slowT > 2 && QUALITY > 0.5) { QUALITY = Math.max(0.5, QUALITY - 0.25); slowT = 0; resize(); }
  else if (slowT > 3 && QUALITY <= 0.5 && fxOn()) { FX.autoLow = true; slowT = 0; } // last resort: drop lighting and post effects
  if (fastT > 8 && QUALITY < 1) { QUALITY = Math.min(1, QUALITY + 0.25); fastT = 0; resize(); }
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
  win() { G.world.terminals.forEach(t => { t.done = true; t.progress = 1; }); G.world.nests.forEach(n => { n.dead = true; n.hp = 0; }); checkObjectives(); },
  tp(x, y) { G.player.x = x; G.player.y = y; },
  god() { G.player.hp = 1e9; },
};

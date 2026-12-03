/* ===================== hud and screens (DOM) ===================== */
const HUD = (() => {
  const cache = Object.create(null);
  function set(id, prop, val) {
    const key = id + prop;
    if (cache[key] === val) return;
    cache[key] = val;
    const el = $(id);
    if (prop === 'text') el.textContent = val;
    else if (prop === 'html') el.innerHTML = val;
    else if (prop === 'width') el.style.width = val;
    else if (prop === 'cls') el.className = val;
  }
  function reset() { for (const k in cache) delete cache[k]; }
  return { set, reset };
})();

/* ---------- icons (inline SVG, drawn for this game) ---------- */
const ARROW_SVG = '<path d="M6 .5 11.5 6.5H8.2V11.5H3.8V6.5H.5Z"/>';
function arrowsHtml(code, typed, dim) {
  let s = '';
  for (let i = 0; i < code.length; i++) {
    const on = typed && i < typed.length;
    s += '<svg class="ar ar' + code[i] + (on ? ' hit' : '') + (dim ? ' dim' : '') + '" viewBox="0 0 12 12">' + ARROW_SVG + '</svg>';
  }
  return s;
}
const ICON = {
  strafe: '<path d="M12 1.5 14 8.5 22.5 12.5V15L14 13 13.5 18.5 16.5 20.8V22.5L12 21.3 7.5 22.5V20.8L10.5 18.5 10 13 1.5 15V12.5L10 8.5Z"/>',
  cluster: '<circle cx="7" cy="7" r="3"/><circle cx="16.5" cy="5.5" r="2.6"/><circle cx="12" cy="13.5" r="3.2"/><circle cx="19" cy="15" r="2.4"/><circle cx="5.5" cy="17.5" r="2.4"/><circle cx="13" cy="21" r="1.8"/>',
  barrage: '<path d="M5 1h3v9.5L6.5 13 5 10.5zM10.5 1h3v12.5L12 16l-1.5-2.5zM16 1h3v9.5L17.5 13 16 10.5zM2 18.5h20V22H2z"/>',
  sentry: '<path d="M5 20h14v2.5H5zM8 15h8v5H8zM8.5 8h7v7h-7zM15.5 9h7v2h-7zM15.5 12h7v1.6h-7zM10.5 5h3v3h-3z"/>',
  mg: '<path d="M1.5 8.5h15V12h-15zM16.5 9.2h6v2h-6zM4.5 12h4l-1 6.5h-3.5zM10.5 12h3.5v3.5h-3.5zM6 6.5h6v2H6z"/>',
  rocket: '<path d="M20.5 2 22 3.5 21 8l-9.5 9.5-5-5L16 3zM6 13.5l4.5 4.5-2 2-1.5-.5-3 3-1-1 3-3-.5-1.5zM3 13l4-1-2 3zM11 21l1-4-3 2z"/>',
  supply: '<path fill-rule="evenodd" d="M2.5 5.5h19v16h-19zM4.8 7.8v11.4h14.4V7.8z"/><path d="M10.4 9h3.2v3.2h3.2v3.2h-3.2v3.2h-3.2v-3.2H7.2v-3.2h3.2z"/>',
  extract: '<path d="M12 1.5 20.5 10H15v4.5H9V10H3.5zM3.5 17h17v2.2h-17zM3.5 20.6h17v1.9h-17z"/>',
  precision: '<path d="M10.5 1h3v13h-3z"/><circle cx="12" cy="18.5" r="4.5" fill="none" stroke="#f1f3f5" stroke-width="2"/><circle cx="12" cy="18.5" r="1.6"/>',
  napalm: '<path d="M12 1.5c3 4.5 7.5 7.5 7.5 13a7.5 7.5 0 0 1-15 0c0-3 1.5-5 3-6.5 0 2.5 1 4 2.5 4.5C9.5 9 10.5 5 12 1.5z"/>',
  heavy: '<path d="M9 1h6v3.5l2 2V18a5 5 0 0 1-10 0V6.5l2-2zM6 3h12v1.6H6z"/><path d="M8.5 22.5h7v1h-7z"/>',
  laser: '<path d="M14 1h3l-5 13h-2zM12 14.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z"/><path d="M3 17.5l4-1v2zM21 17.5l-4-1v2z"/>',
  stun: '<path d="M13.5 1 5 13.5h6L9.5 23 19 9.5h-6z"/>',
  mortar: '<path d="M4 20h16v2.5H4zM7 15h10v5H7zM10 4l4.5 1.5-2.5 10h-3.5z"/><circle cx="16" cy="3" r="2"/>',
  mines: '<circle cx="12" cy="13" r="6.5"/><path d="M11 2.5h2V6h-2zM3.5 8.5l1.4-1.4 2.5 2.5L6 11zM20.5 8.5l-1.4-1.4-2.5 2.5L18 11zM5 21h14v1.8H5z"/>',
  shield: '<path fill-rule="evenodd" d="M2 20a10 10 0 0 1 20 0zM5 18.2a7 7 0 0 1 14 0z"/><path d="M2 20.5h20V23H2z"/>',
  flame: '<path d="M1.5 9.5h11V13h-11zM12.5 10h3v2.5h-3zM4 13h3.5l-1 5H4z"/><path d="M16 11.2c3-4 6-2 6.5-.5-1.5-.5-2.5.3-2.5 1.5 1.5 0 2.5 1.5 2 3-1-1.5-3-1.5-6-4z"/><circle cx="5" cy="7" r="2.5"/>',
  rail: '<path d="M1 10h17v3H1zM18 10.8h5v1.4h-5zM4 13h3.5l-1 5H4zM6 8h8v2H6z"/>',
  gl: '<path d="M2 9h11v5H2zM13 10h6v3h-6zM4 14h3.5l-1 5H4z"/><circle cx="21" cy="11.5" r="2.4"/>',
  reinforce: '<path d="M3 16.5a8.5 8.5 0 0 1 17 0v2H3zM7 19.5h9v2.5H7z"/><path d="M18.2 1h2.2v3.2h3.1v2.2h-3.1v3.2h-2.2V6.4h-3.1V4.2h3.1z"/>',
};
const CAT = { strike: ['#c33a2c', 'rgba(120,24,18,.85)'], weapon: ['#3c8fd6', 'rgba(16,52,86,.85)'], defense: ['#5b9c3a', 'rgba(30,62,20,.85)'], supply: ['#b9a43c', 'rgba(70,62,18,.85)'], extract: ['#ffd23c', 'rgba(90,72,10,.85)'] };
function iconBox(id, cat, badge) {
  const c = CAT[cat];
  return '<div class="ib" style="--c:' + c[0] + ';--cb:' + c[1] + '"><svg viewBox="0 0 24 24">' + ICON[id] + '</svg>' + (badge != null ? '<b class="badge">' + badge + '</b>' : '') + '</div>';
}
const WSIL = {
  flame: '<path d="M1 6h40v6H1zM41 7.5h10v3H41zM8 12h6l-2 7H6zM18 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/><path d="M51 9c6-6 10-4 12-1-2-1-4 0-4 1.5 2 0 3.5 2 3 4-2-2-5-2-11-4.5z"/>',
  rail: '<path d="M1 7h50v4H1zM51 8h12v2H51zM8 11h6l-2 7H6zM16 4h20v3H16z"/>',
  gl: '<path d="M1 5h34v9H1zM35 7h16v5H35zM8 14h6l-2 6H6z"/><circle cx="57" cy="9.5" r="5"/>',
  rifle: '<path d="M1 7h40V5h6v2h15v3H48v2H31l-2.5 6h-5l1.5-6H15l-3.5 5H5l3.5-5H1z"/>',
  mg: '<path d="M1 6h44V4.5h17v3H46V11H33l-1.5 7.5h-6L27 11H19l-2 3h-4.5v-3H1zM20 11.5h8v4h-8z"/>',
  rocket: '<path d="M1 5.5h55l6 3.5-6 3.5H1zM17 12.5h5.5v6H17zM29 12.5h4.5v4H29z"/>',
};
const SMALL = {
  nade: '<svg class="sm" viewBox="0 0 16 16"><path d="M8 4.2a5.4 5.4 0 1 1 0 10.8A5.4 5.4 0 0 1 8 4.2zM6.2 1h3.6v2.6H6.2zM10.5 1.6l3 1.4-.8 1.4-2.6-1z"/></svg>',
  mag: '<svg class="sm" viewBox="0 0 16 16"><path d="M5 1h6.5v4.5L12.5 15H6L5 5.5z"/></svg>',
  stim: '<svg class="sm" viewBox="0 0 16 16"><path d="M1 6.8h9v2.4H1zM10 5.6h3v4.8h-3zM13 7.4h2.5v1.2H13zM2.6 4.6h1.4v6.8H2.6z"/></svg>',
};

let callT = 0;
function updateHUD(dt) {
  const p = G.player, w = G.world;
  // weapon panel (bottom-left)
  const wpn = curWeapon();
  HUD.set('slot', 'text', 'W' + (p.cur + 1));
  HUD.set('hpFill', 'width', clamp(p.hp, 0, 100) + '%');
  HUD.set('hpFill', 'cls', p.hp < 35 ? 'low' : '');
  HUD.set('nadeTxt', 'html', SMALL.nade + '<span>x' + p.nades + '</span><small>/4</small>');
  HUD.set('magTxt', 'html', SMALL.mag + '<span>x' + wpn.mags + '</span><small>/' + wpn.def.maxMags + '</small>');
  HUD.set('roundTxt', 'html', p.reloadT > 0 ? '<span class="rl">RELOADING</span>' : '<span class="' + (wpn.ammo <= wpn.def.mag * 0.25 ? 'lowa' : '') + '">' + wpn.ammo + '</span><small>/' + wpn.def.mag + '</small>');
  HUD.set('wSil', 'html', '<svg viewBox="0 0 64 20">' + WSIL[wpn.id] + '</svg>');
  HUD.set('stimTxt', 'html', SMALL.stim + '<span>x' + p.stims + '</span><small>/4</small>');
  const other = p.weapons[p.cur ? 0 : 1];
  HUD.set('wName', 'html', wpn.def.name.toUpperCase() + (other ? ' <small><kbd>Q</kbd> ' + other.def.short + '</small>' : '') + ' <small><kbd>V</kbd> ' + (MELEE[SAVE.melee] || MELEE.knife).short + '</small>');

  // tutorial box
  if (G.tut) {
    const st = TUT_STEPS[G.tut.i];
    HUD.set('tut', 'html', '<div class="tut-h">TUTORIAL ' + (G.tut.i + 1) + '/' + TUT_STEPS.length + '</div><div class="tut-t">' + st.text() + '</div><div class="tut-f">' + (st.info ? 'Press <kbd>Enter</kbd> to continue' : '<span class="tut-wait">Do it to continue</span>') + '<button id="tutSkip">Skip tutorial</button></div>');
  }
  HUD.set('tut', 'cls', G.tut ? '' : 'hidden');

  // objectives
  const done = doneCount(), nl = nestsLeft();
  let obj = '';
  if (G.phase === 'obj') {
    obj += '<div class="' + (done === 3 ? 'ok' : '') + '">' + (done === 3 ? '✔' : '◇') + ' Upload data at uplinks <b>' + done + '/3</b></div>';
    obj += '<div class="' + (nl === 0 ? 'ok' : '') + '">' + (nl === 0 ? '✔' : '◇') + ' Destroy hive nests <b>' + (w.nests.length - nl) + '/' + w.nests.length + '</b></div>';
    for (const t of w.terminals) if (t.inside && !t.done) obj += '<div class="up">Uploading ' + t.label + ': ' + Math.floor(t.progress * 100) + '%</div>';
  } else {
    if (G.result === 'win') obj += '<div class="ok">✔ Extracted</div>';
    else if (G.shuttle) obj += '<div class="ex">◆ Board the shuttle!</div>';
    else if (G.extractT >= 0) obj += '<div class="ex">◆ Hold out: extraction in <b>' + Math.ceil(G.extractT) + 's</b></div>';
    else obj += '<div class="ex">◆ Go to extraction and call it in<br><span class="code">' + arrowsHtml('ULDRU') + '</span></div>';
  }
  HUD.set('objectives', 'html', '<div class="h">' + w.name.toUpperCase() + ' · M' + G.level + ' · ' + fmtTime(G.time) + '</div>' + obj);

  // messages
  if (G.msgDirty) {
    G.msgDirty = false;
    $('msg').innerHTML = (G.msgs || []).map(m => '<div style="color:' + m.color + '">' + m.text + '</div>').join('');
  }

  // stratagem panel (top-left, throttled)
  callT -= dt;
  if (callT <= 0 || CM.open !== HUD.lastOpen || CM.input !== HUD.lastInput || CM.ready !== HUD.lastReady) {
    callT = 0.12; HUD.lastOpen = CM.open; HUD.lastInput = CM.input; HUD.lastReady = CM.ready;
    const typing = CM.open && CM.input;
    let reinf = G.lives > 0 ? 'Ready' : 'None left';
    if (p.dead && G.result == null) reinf = 'Inbound ' + Math.max(0, Math.ceil(p.respawnT)) + 's';
    let h = '<div class="ci info' + (CM.open ? ' off' : '') + '">' + iconBox('reinforce', 'supply', G.lives) + '<div class="tx"><div class="nm">Reinforce</div><div class="sq">' + reinf + '</div></div></div>';
    for (const c of G.active) {
      if (!callinVisible(c)) continue;
      const cd = G.cd[c.id] || 0, rdy = callinReady(c);
      const match = typing && rdy && c.code.startsWith(CM.input);
      const isReady = CM.ready === c;
      let sq;
      if (isReady) sq = '<span class="go">Click to throw · RMB cancels</span>';
      else if (cd > 0) sq = '<span class="cdt">Cooldown ' + fmtTime(cd + 0.99) + '</span>';
      else if (!rdy && c.kind === 'extract') sq = '<span class="cdt">Enter the extraction zone</span>';
      else sq = arrowsHtml(c.code, match ? CM.input : '', false);
      const cls = (rdy ? '' : ' cd') + ((typing && !match) || (CM.ready && !isReady) ? ' off' : '') + (match ? ' on' : '') + (isReady ? ' rdy' : '');
      h += '<div class="ci' + cls + '">' + iconBox(c.icon, c.cat) + '<div class="tx"><div class="nm">' + c.name + '</div><div class="sq">' + sq + '</div></div></div>';
    }
    HUD.set('callins', 'html', h);
    HUD.set('strat', 'cls', (CM.open ? 'open' : '') + (CM.err > 0 ? ' err' : ''));
  }
  HUD.set('callHint', 'html', CM.open ? 'Enter code: <kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> or <kbd>WASD</kbd>' : 'Hold <kbd>Space</kbd> to call a stratagem');
  // center banner
  let c = '';
  if (p.dead && G.result == null) c = 'REINFORCING IN ' + Math.max(0, Math.ceil(p.respawnT));
  else if (G.extractT >= 0) c = 'EXTRACTION ' + Math.ceil(G.extractT);
  HUD.set('center', 'text', c);

  miniT -= dt;
  if (miniT <= 0) { miniT = 0.2; drawMinimap(); }
}
function fmtTime(t) { const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + (s < 10 ? '0' : '') + s; }

/* ---------- screens ---------- */
function showScreen(html, cls) { const s = $('screen'); s.innerHTML = '<div class="panel ' + (cls || '') + '">' + html + '</div>'; s.classList.remove('hidden'); s.scrollTop = 0; }
function hideScreen() { $('screen').classList.add('hidden'); }
function codesTable(list) {
  return '<div class="codes">' + list.map(c => '<div>' + iconBox(c.icon, c.cat) + '<span>' + c.name + '</span><span class="code">' + arrowsHtml(c.code) + '</span></div>').join('') + '</div>';
}
/* loadout picker on the briefing screen: pick up to MAX_LOADOUT stratagems */
const CAT_NAME = { strike: 'Strikes', defense: 'Defenses', weapon: 'Support weapons', supply: 'Supply' };
function loadoutHtml() {
  const sel = SAVE.loadout;
  let h = '<div class="lo-head"><h3>Choose your stratagems</h3><span class="lo-count' + (sel.length === MAX_LOADOUT ? ' full' : '') + '">' + sel.length + '/' + MAX_LOADOUT + '</span></div>';
  h += '<div class="lo-slots">';
  for (let i = 0; i < MAX_LOADOUT; i++) { const c = CALLIN_BY_ID[sel[i]]; h += c ? '<button class="lo-slot" data-id="' + c.id + '" title="Remove">' + iconBox(c.icon, c.cat) + '</button>' : '<div class="lo-slot empty"></div>'; }
  h += '</div>';
  for (const cat of Object.keys(CAT_NAME)) {
    h += '<div class="lo-cat">' + CAT_NAME[cat] + '</div><div class="lo-grid">';
    for (const c of CALLINS) {
      if (c.cat !== cat) continue;
      const on = sel.includes(c.id), blocked = !on && sel.length >= MAX_LOADOUT;
      h += '<button class="lo-card' + (on ? ' on' : '') + (blocked ? ' blocked' : '') + '" data-id="' + c.id + '">' + iconBox(c.icon, c.cat) +
        '<span class="lo-tx"><b>' + c.name + '</b><span class="code">' + arrowsHtml(c.code) + '</span><small>' + c.desc + ' · ' + c.cd + ' s cooldown</small></span>' +
        (on ? '<i class="lo-n">' + (sel.indexOf(c.id) + 1) + '</i>' : '') + '</button>';
    }
    h += '</div>';
  }
  return h + '<p class="note">Call Extraction is always added once the objectives are done.</p>';
}
function bindLoadout() {
  const box = $('loadout');
  box.innerHTML = loadoutHtml();
  $('playBtn').disabled = SAVE.loadout.length === 0;
  box.onclick = e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const id = b.dataset.id, sel = SAVE.loadout, i = sel.indexOf(id);
    if (i >= 0) sel.splice(i, 1);
    else if (sel.length < MAX_LOADOUT) sel.push(id);
    else { box.querySelector('.lo-count').classList.remove('shake'); void box.offsetWidth; box.querySelector('.lo-count').classList.add('shake'); AU.init(); AU.play('err'); return; }
    AU.init(); AU.play('beep', sel.length);
    saveGame(); buildActive(); bindLoadout();
  };
}
function controlsHtml() {
  return '<div class="ctrls"><div><kbd>WASD</kbd> move</div><div><kbd>Mouse</kbd> aim · <kbd>Click</kbd> shoot</div><div><kbd>Shift</kbd> sprint</div><div><kbd>R</kbd> reload</div>' +
    '<div><kbd>G</kbd> grenade</div><div><kbd>F</kbd> stim (heal)</div><div><kbd>1</kbd><kbd>2</kbd> / <kbd>Q</kbd> switch weapon</div><div><kbd>E</kbd> swap weapon on ground</div>' +
    '<div><kbd>V</kbd> / middle mouse: melee</div><div><kbd>Space</kbd> hold + arrows: stratagem</div><div><kbd>Esc</kbd> pause</div></div>';
}
function showStart() {
  G.state = 'menu';
  const w = G.world;
  showScreen(
    '<h1>LIBERTY <span>SOLDIER</span></h1>' +
    '<p class="sub">Mission ' + SAVE.level + ' · Planet <b>' + w.name + '</b>' + (SAVE.wins ? ' · ' + SAVE.wins + ' missions won' : '') + '</p>' +
    '<p>Drop onto an alien-infested planet. <b class="b">Upload data at 3 uplinks</b>, <b class="p">destroy ' + w.nests.length + ' hive nests</b>, then reach <b class="y">extraction</b>, call in the shuttle and survive until it lands.</p>' +
    setupHtml() +
    '<div id="loadout"></div>' +
    '<button class="big" id="playBtn">Deploy</button>' +
    '<p class="note">In the mission: hold <kbd>Space</kbd>, type the arrows, then click to throw the beacon. Your own strikes and drop pods hurt you too.</p>' +
    controlsHtml()
  , 'wide');
  bindLoadout();
  bindSetup();
  $('playBtn').onclick = deploy;
}
/* briefing: difficulty slider, melee choice, tutorial toggle */
function setupHtml() {
  if (G.wantTut == null) G.wantTut = !SAVE.tutDone;
  return '<div class="setup">' +
    '<div class="set"><div class="set-h">Difficulty <b id="diffName"></b></div>' +
    '<input type="range" id="diff" min="0" max="' + (DIFFS.length - 1) + '" step="1" value="' + clamp(SAVE.difficulty | 0, 0, DIFFS.length - 1) + '">' +
    '<div class="ticks">' + DIFFS.map(d => '<span>' + d.name + '</span>').join('') + '</div><small id="diffDesc"></small></div>' +
    '<div class="set"><div class="set-h">Melee <kbd>V</kbd></div><span class="seg" id="meleeSeg">' +
    Object.keys(MELEE).map(k => '<button data-melee="' + k + '">' + MELEE[k].name + '</button>').join('') + '</span><small id="meleeDesc"></small></div>' +
    '<div class="set"><label class="chk"><input type="checkbox" id="tutChk"' + (G.wantTut ? ' checked' : '') + '> Play the tutorial</label><small>Learn the controls step by step at the start of the mission. No aliens attack until it is done.</small></div>' +
    '</div>';
}
function bindSetup() {
  const show = () => {
    const d = DIFFS[clamp(SAVE.difficulty | 0, 0, DIFFS.length - 1)];
    $('diffName').textContent = d.name; $('diffDesc').textContent = d.desc;
    for (const b of $('meleeSeg').children) b.classList.toggle('on', b.dataset.melee === SAVE.melee);
    $('meleeDesc').textContent = (MELEE[SAVE.melee] || MELEE.knife).desc;
  };
  $('diff').oninput = e => { SAVE.difficulty = +e.target.value; saveGame(); show(); };
  $('meleeSeg').onclick = e => { const b = e.target.closest('[data-melee]'); if (!b) return; SAVE.melee = b.dataset.melee; saveGame(); AU.init(); AU.play('swing'); show(); };
  $('tutChk').onchange = e => { G.wantTut = e.target.checked; };
  show();
}
function deploy() {
  AU.init();
  try { window.focus(); } catch (e) { /* ignore */ }
  hideScreen();
  $('hud').classList.remove('hidden');
  HUD.reset();
  startMission(SAVE.level); // fresh mission with the chosen difficulty
  G.started = true;
  buildActive();
  if (G.wantTut) startTutorial();
  G.state = 'play'; input.active = true;
}
function pauseGame() {
  if (G.state !== 'play') return;
  G.state = 'pause'; input.active = false; clearKeys(); closeMenu();
  showScreen(
    '<h2>Paused</h2>' +
    '<button class="big" id="resumeBtn">Resume</button>' +
    '<div class="row">Sound <span class="seg"><button id="sOn" class="' + (SAVE.sound ? 'on' : '') + '">On</button><button id="sOff" class="' + (SAVE.sound ? '' : 'on') + '">Off</button></span></div>' +
    '<div class="row">Graphics <span class="seg"><button id="gHi" class="' + (SAVE.gfx !== 'low' ? 'on' : '') + '">High</button><button id="gLo" class="' + (SAVE.gfx === 'low' ? 'on' : '') + '">Low</button></span></div>' +
    (FX.autoLow && SAVE.gfx !== 'low' ? '<p class="note">Lighting was switched off automatically because the game ran slowly. Choose High to turn it back on.</p>' : '') +
    '<button class="big alt" id="quitBtn">Abandon mission</button>' +
    '<h3>Your stratagems</h3>' + codesTable(G.active) + controlsHtml()
  );
  $('resumeBtn').onclick = resumeGame;
  $('sOn').onclick = () => { SAVE.sound = true; saveGame(); pauseGame.refresh(); };
  $('sOff').onclick = () => { SAVE.sound = false; saveGame(); pauseGame.refresh(); };
  $('gHi').onclick = () => { SAVE.gfx = 'high'; FX.autoLow = false; saveGame(); pauseGame.refresh(); };
  $('gLo').onclick = () => { SAVE.gfx = 'low'; saveGame(); pauseGame.refresh(); };
  $('quitBtn').onclick = () => { G.state = 'menu'; startMission(SAVE.level); G.started = false; $('hud').classList.add('hidden'); showStart(); };
}
pauseGame.refresh = () => { G.state = 'play'; pauseGame(); };
function resumeGame() { hideScreen(); G.state = 'play'; input.active = true; AU.init(); }
function showResult(win) {
  G.state = 'over'; input.active = false; clearKeys();
  showScreen(
    '<h2 class="' + (win ? 'win' : 'lose') + '">' + (win ? 'MISSION COMPLETE' : 'MISSION FAILED') + '</h2>' +
    '<p>' + (win ? 'You extracted from ' + G.world.name + '. The next planet will fight harder.' : 'Your squad was overrun on ' + G.world.name + '.') + '</p>' +
    '<div class="stats"><div><b>' + G.kills + '</b>kills</div><div><b>' + fmtTime(G.time) + '</b>time</div><div><b>' + G.deaths + '</b>deaths</div><div><b>' + doneCount() + '/3</b>uplinks</div><div><b>' + (G.world.nests.length - nestsLeft()) + '/' + G.world.nests.length + '</b>nests</div></div>' +
    '<button class="big" id="againBtn">' + (win ? 'Next mission (' + SAVE.level + ')' : 'Retry mission') + '</button>' +
    '<p class="note">You can change your stratagems on the briefing screen.</p>' +
    '<p class="note">Total: ' + SAVE.wins + ' missions won · ' + SAVE.kills + ' aliens killed</p>'
  );
  $('againBtn').onclick = () => { startMission(SAVE.level); G.started = false; $('hud').classList.add('hidden'); showStart(); };
}

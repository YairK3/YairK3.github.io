/* ===================== online co-op: 2-4 players over WebRTC (prototype) =====================
   One player hosts and runs the whole game; the others join with a 4-letter code and send their input.
   - Transport: PeerJS (vendor/peerjs.min.js, MIT, loaded only when you open or join a lobby). Its free public
     server (0.peerjs.com) only introduces the players; game traffic goes straight between browsers (PeerJS's
     free TURN relay helps when a direct link is blocked). ?peer=host:port uses another PeerJS server (tests).
   - Host: G.players holds every soldier. netHostPlayers() runs each remote soldier through updatePlayer() inside
     asPlayer(), which swaps in that player's keys, aim, stratagem menu, cooldowns and screen effects (netEnter/netLeave).
     15 times a second each joined player gets a snapshot: players, nearby bugs, effects lists, world state, their
     own HUD state and the events since the last one (blasts, bullets, sounds, messages).
   - Joined player: doesn't simulate. Moves their own soldier locally (smooth, no lag) and sends the position;
     the host takes over while they're diving, ragdolling, jumping, dropping or dead (p.fseq). Bugs and teammates
     are smoothed between snapshots. Bullets are re-fired locally as visuals only.
   Single player never touches any of this: NET.mode stays null and G.players null. */
const NET_PROTO = 1, NET_MAX = 4, NET_HZ = 15, NET_IN_HZ = 30;
const MATE_COLS = ['255,210,60', '90,200,255', '120,230,110', '255,120,200'];
function mateCol(q) { return MATE_COLS[(q.nid | 0) % MATE_COLS.length]; }
function mateName(nid) { return 'LIBERTY-' + ((nid | 0) + 1); }
Object.assign(NET, {
  peer: null, conns: [], hostConn: null, code: '', me: 0, owner: -1, lobby: [], err: '', status: '', busy: false,
  ev: [], loops: {}, sendT: 0, inT: 0, lobbyT: 0, cur: null, stack: [], depth: 0, aid: 0,
  pmap: new Map(), amap: new Map(), fseq: -1, snapT: 0, hostInfo: null,
});
const NET_PERSONAL = new Set(['heart', 'beep', 'lock', 'err', 'ready', 'equip', 'tick', 'empty']); // UI sounds: only the soldier they belong to hears them

/* ---------- per-player context (host) ---------- */
function netCtxNew(p, info) {
  const hd = []; for (let i = 0; i < 4; i++) hd.push({ ang: 0, t: 0 });
  return {
    player: p, keys: Object.create(null), mouse: { sx: 0, sy: 0, down: false, consumed: false, moved: false }, aim: { x: p.x || 0, y: p.y || 0 },
    menu: { open: false, input: '', ready: null, err: 0 }, cd: {}, active: [], falcon: { uses: {}, rearm: 0, re: {} }, termPanel: null,
    shake: 0, kick: { x: 0, y: 0 }, bloom: 0, hitMark: { t: 0, kill: false }, hitdir: hd, bark: null, barkCD: 0, oob: false, oobT: 10,
    primary: info.primary, melee: info.melee, booster: info.booster, loadout: info.loadout, q: [],
  };
}
function netCtxSave(c) {
  c.player = G.player; c.keys = keys; c.mouse = mouse; c.aim = AIM; c.menu = CM; c.cd = G.cd; c.active = G.active; c.falcon = G.falcon; c.termPanel = G.termPanel;
  c.shake = G.shake; c.kick = G.kick; c.bloom = G.bloom; c.hitMark = G.hitMark; c.hitdir = HITDIR; c.bark = G.bark; c.barkCD = G.barkCD; c.oob = G.oob; c.oobT = G.oobT;
  c.primary = SAVE.primary; c.melee = SAVE.melee; c.booster = SAVE.booster; c.loadout = SAVE.loadout;
}
function netCtxLoad(c) {
  G.player = c.player; keys = c.keys; mouse = c.mouse; AIM = c.aim; G.menu = CM = c.menu; G.cd = c.cd; G.active = c.active; G.falcon = c.falcon; G.termPanel = c.termPanel;
  G.shake = c.shake; G.kick = c.kick; G.bloom = c.bloom; G.hitMark = c.hitMark; HITDIR = c.hitdir; G.bark = c.bark; G.barkCD = c.barkCD; G.oob = c.oob; G.oobT = c.oobT;
  SAVE.primary = c.primary; SAVE.melee = c.melee; SAVE.booster = c.booster; SAVE.loadout = c.loadout;
}
function netEnter(p) { const cur = NET.cur; netCtxSave(cur.ctx); NET.stack.push([cur, NET.owner]); netCtxLoad(p.ctx); NET.cur = p; NET.owner = p.nid; }
function netLeave() { netCtxSave(NET.cur.ctx); const [prev, own] = NET.stack.pop(); netCtxLoad(prev.ctx); NET.cur = prev; NET.owner = own; }
function netFree(p) { return !p.dead && p.dropT <= 0 && !(p.ragT > 0) && !(p.diveT > 0) && !(p.proneT > 0) && !(p.jumpT > 0); } // free to walk: the joined player moves it

/* ---------- hooks: record what happens on the host so joined players can see and hear it ---------- */
function netHook(name, ser) {
  const f0 = window[name];
  window[name] = function () {
    if (NET.mode !== 'host' || G.state !== 'play') return f0.apply(this, arguments);
    const top = !NET.depth; NET.depth++;
    try { const r = f0.apply(this, arguments); if (top && G.players) NET.ev.push(ser ? ser(arguments, r) : ['f', name].concat(Array.prototype.slice.call(arguments))); return r; }
    finally { NET.depth--; }
  };
}
['blastFx', 'muzzleFx', 'sparkHit', 'ichor', 'burst', 'addLight'].forEach(n => netHook(n));
netHook('decal', (a, r) => ['d', r, a[0], a[1], a[2], a[3], a[4]]);
netHook('addScar', a => ['s', a[0]]);
netHook('fireBullet', (a, b) => ['b', b, a[0], a[1], b ? b.vx : 0, b ? b.vy : 0, a[5], a[6], a[8], a[7] ? 1 : 0]); // x, y, vx, vy, from, life, colour, blast
{ const sa = spawnAlien; window.spawnAlien = function () { const a = sa.apply(this, arguments); if (a) a.nid = ++NET.aid; return a; }; }
{ const gb = grantBonus; window.grantBonus = function () { gb.apply(this, arguments); if (G.players) for (const q of G.players) if (q !== G.player) asPlayer(q, buildActive); }; } // shared uplink rewards reach every loadout
{ // messages: a remote player's own lines go to them only
  const m0 = msg;
  window.msg = function (text, color) {
    if (NET.mode === 'host' && G.players && G.state === 'play') { NET.ev.push(['m', text, color || '#fff', NET.owner]); if (NET.owner > 0) return; }
    m0(text, color);
  };
}
{ // sounds: the host hears a remote player's sounds where that soldier stands; joined players get every sound as an event
  const play0 = AU.play, loop0 = AU.loop, muf0 = AU.muffle;
  AU.play = function (n, a, x, y) {
    if (NET.mode === 'host' && G.players && G.state === 'play') {
      const own = NET.owner, pos = x != null;
      if (own >= 0 && !pos) { const q = playerById(own); x = q.x; y = q.y; }
      NET.ev.push(['a', n, a, x, y, own, pos ? 1 : 0]);
      if (own > 0) { if (NET_PERSONAL.has(n)) return; if (!pos) return play0(n, a, x, y); }
    }
    return play0(n, a, x, y);
  };
  AU.loop = function (n, v, x, y) {
    if (NET.mode === 'host' && G.players && G.state === 'play') {
      const own = NET.owner, pos = x != null;
      if (own >= 0 && !pos) { const q = playerById(own); x = q.x; y = q.y; }
      const k = n + '|' + own, o = NET.loops[k]; if (!o || (v || 1) > (o[1] || 1)) NET.loops[k] = [n, v, x, y, own, pos ? 1 : 0];
      if (own > 0 && !pos) return loop0(n, v, x, y);
    }
    return loop0(n, v, x, y);
  };
  AU.muffle = function (s) {
    if (NET.mode === 'host' && G.players && G.state === 'play') { NET.ev.push(['u', s, NET.owner]); if (NET.owner > 0) return; }
    return muf0(s);
  };
}
{ // the host's own input counts as the host player's actions (sound and message ownership)
  const od = input.onDown, ou = input.onUp;
  input.onDown = (c, e) => { const o = NET.owner; if (G.players) NET.owner = 0; try { od(c, e); } finally { NET.owner = o; } };
  input.onUp = (c, e) => { const o = NET.owner; if (G.players) NET.owner = 0; try { ou(c, e); } finally { NET.owner = o; } };
}

/* ---------- packing ---------- */
const NREF = new Map(), NREV = {};
{
  const add = (pre, o, k) => { if (o && typeof o === 'object') { NREF.set(o, pre + k); NREV[pre + k] = o; } };
  for (const k in ALIENS) add('A:', ALIENS[k], k);
  CALLINS.forEach(c => add('C:', c, c.id));
  for (const k in WEAPONS) add('W:', WEAPONS[k], k);
  for (const k in PACKS) add('P:', PACKS[k], k);
  for (const k in MELEE) add('M:', MELEE[k], k);
  for (const k in TURRET_DEF) add('T:', TURRET_DEF[k], k);
  for (const k in HAZARDS) add('H:', HAZARDS[k], k);
}
const NSKIP = new Set(['ctx', 'netPos', 'netUse', 'sight', 'target', 'stick', 'patrol', 'hits', 'members', 'rx', 'ry', 'n_sx', 'n_sy', 'n_vx', 'n_vy', 'n_t', 'mate', 'fpX', 'fpY', 'fpS', 'got', 'spr', 'det']);
const rnd = v => Math.round(v * 100) / 100;
function pk(v, d) {
  if (typeof v === 'number') return Number.isFinite(v) ? rnd(v) : null;
  if (v == null || typeof v !== 'object') return typeof v === 'function' ? undefined : v;
  const r = NREF.get(v); if (r) return { $: r };
  if (d > 5) return undefined;
  if (Array.isArray(v)) return v.map(x => { const y = pk(x, d + 1); return y === undefined ? null : y; });
  const pr = Object.getPrototypeOf(v); if (pr !== Object.prototype && pr !== null) return undefined; // canvases, typed arrays
  const o = {};
  for (const k in v) { if (NSKIP.has(k)) continue; const y = pk(v[k], d + 1); if (y !== undefined) o[k] = y; }
  return o;
}
function upk(v) {
  if (v == null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(upk);
  if (v.$) return NREV[v.$] || null;
  const o = {}; for (const k in v) o[k] = upk(v[k]); return o;
}
function prims(o) { const r = {}; if (o) for (const k in o) { const v = o[k]; if (typeof v === 'number') r[k] = Number.isFinite(v) ? rnd(v) : 0; else if (typeof v === 'string' || typeof v === 'boolean') r[k] = v; } return r; }
const AKEYS = ['x', 'y', 'vx', 'vy', 'ang', 'hp', 'max', 'r', 'state', 'stT', 'flash', 'emerge', 'stun', 'burn', 'slow', 'calling', 'callMax', 'chx', 'chy', 'beamA', 'beamL', 'sus', 'alertT', 'leg', 'gait'];
const ENTS = ['beacons', 'pods', 'turrets', 'strikes', 'zones', 'booms', 'nades', 'jets', 'breaches', 'fires', 'gas', 'arcs', 'beams', 'lasers', 'mines', 'shields', 'lobs', 'puddles', 'breachEv', 'sampleDrops'];
const GKEYS = ['phase', 'extractT', 'clock', 'departed', 'warned', 'lives', 'maxLives', 'kills', 'deaths', 'reinfT', 'aggroN', 'alphaSeen', 'intel', 'optDone', 'breachName', 'breachBanner', 'stratUsed', 'time', 'ord', 'result', 'hz', 'alphaPing', 'carried', 'bonus', 'shuttle'];
function netWorld() {
  const w = G.world;
  return {
    wp: prims(w), te: w.terminals.map(prims), ne: w.nests.map(n => ({ n: prims(n), h: n.holes.map(prims) })), ca: w.caches.map(c => c.open ? 1 : 0),
    sm: w.samples.map(prims), tw: w.tower && prims(w.tower), bb: w.blackbox && prims(w.blackbox), gen: w.gen && prims(w.gen), ce: w.cells && w.cells.map(prims),
    cl: w.clutch && { c: prims(w.clutch), e: w.clutch.eggs.map(prims) }, po: w.post && prims(w.post),
  };
}
function netSnap(rec) {
  const me = rec.p, c = me.ctx, w = G.world, R2 = 1500 * 1500, al = [];
  for (const a of G.aliens) {
    if (a.hp <= 0 || (d2(a.x, a.y, me.x, me.y) > R2 && a.type !== 'titan' && !a.alpha)) continue;
    const row = [a.nid, a.type, (a.aggro ? 1 : 0) | (a.spotted ? 2 : 0) | (a.alpha ? 4 : 0) | (a.tut ? 8 : 0)];
    for (const k of AKEYS) { const v = a[k]; row.push(typeof v === 'number' && Number.isFinite(v) ? rnd(v) : 0); }
    al.push(row);
  }
  const g = {}; for (const k of GKEYS) g[k] = pk(G[k], 0);
  const e = {}; for (const k of ENTS) e[k] = pk(G[k], 0);
  const ev = [];
  for (const x of NET.ev) {
    if (x[0] === 'm') { if (x[3] === -1 || x[3] === me.nid) ev.push(['m', x[1], x[2]]); continue; }
    if (x[0] === 'u') { if (x[2] === -1 || x[2] === me.nid) ev.push(['u', x[1]]); continue; }
    if (x[0] === 'a') { if (NET_PERSONAL.has(x[1]) && x[5] !== me.nid && x[5] !== -1) continue; ev.push(x); continue; }
    if (x[0] === 'd') { const o = x[1]; ev.push(['d', x[2], x[3], x[4], x[5], x[6], o && o !== SCAR_DUMMY ? rnd(o.rot || 0) : 0, o && o.type]); continue; }
    if (x[0] === 's') { const s = x[1]; ev.push(['s', { x: rnd(s.x), y: rnd(s.y), r: s.r, k: s.k, rot: rnd(s.rot || 0), c: s.c }]); continue; }
    if (x[0] === 'b') { const b = x[1]; ev.push(['b', rnd(x[2]), rnd(x[3]), rnd(x[4]), rnd(x[5]), x[6], rnd(x[7]), x[8], (x[9] ? 1 : 0) | (b && b.flame ? 2 : 0) | (b && b.pierce ? 4 : 0)]); continue; }
    ev.push(x.map(v => typeof v === 'number' ? rnd(v) : v));
  }
  const lp = []; for (const k in NET.loops) lp.push(NET.loops[k]);
  const tp = c.termPanel ? { i: w.terminals.indexOf(c.termPanel.t), input: c.termPanel.input, err: rnd(c.termPanel.err || 0) } : null;
  const m = c.menu, cx = {
    cd: pk(c.cd, 0), act: c.active.map(x => x.id), fa: pk(c.falcon, 0), m: { open: m.open, input: m.input, ready: m.ready ? m.ready.id : null, err: rnd(m.err || 0), via: m.via, flashId: m.flashId, flashT: rnd(m.flashT || 0) },
    tp, oob: c.oob, oobT: rnd(c.oobT || 0), sh: rnd(c.shake), kx: rnd(c.kick.x), ky: rnd(c.kick.y), bl: rnd(c.bloom), hm: c.hitMark.t > 0 ? pk(c.hitMark, 0) : null,
    hd: c.hitdir.filter(h => h.t > 0).map(h => [rnd(h.ang), rnd(h.t)]), bk: c.bark,
  };
  // these are "since the last snapshot": the joined player's screen plays them out and decays them itself
  c.shake = 0; c.kick.x = c.kick.y = 0; c.bloom = 0; c.hitMark.t = 0; for (const h of c.hitdir) h.t = 0; c.bark = null;
  return { t: 's', me: me.nid, T: rnd(G.t), pl: G.players.map(q => pk(q, 0)), al, g, fl: rnd(G.flash || 0), e, w: netWorld(), c: cx, ev, lp };
}

/* ---------- host ---------- */
function netHostPlayers(dt) {
  for (const q of G.players) {
    if (q === G.player || !q.ctx) continue;
    asPlayer(q, () => {
      const c = q.ctx;
      for (const e of c.q) netRemoteAct(e);
      c.q.length = 0;
      q.netUse = netFree(q) && !!q.netPos && q.netPos.f === q.fseq;
      updatePlayer(dt);
      if (!netFree(q)) q.fseq++; // the host moves this soldier now: positions sent before this are stale
      tickCooldowns(dt);
      G.barkCD = Math.max(0, (G.barkCD || 0) - dt); if (G.bark) G.bark.t -= dt;
      if (G.termPanel && d2(q.x, q.y, G.termPanel.t.x, G.termPanel.t.y) > G.termPanel.t.r * G.termPanel.t.r) G.termPanel = null;
    });
  }
}
function netRemoteAct(e) { // runs inside the remote player's context
  if (e[0] === 'k') {
    const code = e[1];
    if (e[2]) { keys[code] = false; if (code === 'Space' && CM.open) closeMenu(); return; }
    if (code === 'Escape') { if (G.termPanel) G.termPanel = null; else if (CM.ready) cancelReady(); else if (CM.open) closeMenu(); return; }
    keys[code] = true; handleKey(code);
  } else if (e[0] === 'mb') {
    const b = e[1], down = e[2];
    if (b === 0) { if (!down) { mouse.down = false; mouse.consumed = false; } else if (CM.ready) { throwBeacon(); mouse.down = true; mouse.consumed = true; } else { mouse.down = true; mouse.consumed = false; } }
    else if (b === 2 && down) cancelReady();
    else if (b === 1 && down) meleeAttack();
  }
}
function netAddRemote(rec) {
  const w = G.world, n = G.players.length, mate = G.started && G.players.find(isUp);
  const bx = mate ? mate.x : w.start.x, by = mate ? mate.y : w.start.y, a = n * 2.1;
  const p = { nid: rec.nid, x: bx, y: by };
  p.ctx = netCtxNew(p, rec.info);
  netEnter(p);
  try {
    Object.assign(p, newPlayer(bx + Math.cos(a) * 46, by + Math.sin(a) * 46));
    p.nid = rec.nid; p.fseq = 0; p.dropT = 2.4; pushOut(p, p.r + 8);
    AIM.x = p.x; AIM.y = p.y - 100;
    buildActive(); falconReset();
  } finally { netLeave(); }
  G.players.push(p); rec.p = p;
  return p;
}
function netHostStart() { // after deploy(): every connected player gets a soldier
  const hp = G.player;
  hp.nid = 0; G.players = [hp]; NET.stack.length = 0; NET.owner = -1; NET.ev.length = 0; NET.loops = {};
  hp.ctx = {}; netCtxSave(hp.ctx); NET.cur = hp;
  for (const rec of NET.conns) if (rec.info) netAddRemote(rec);
  for (const rec of NET.conns) if (rec.p) netSend(rec.c, { t: 'start', level: G.level, diff: clamp(SAVE.difficulty | 0, 0, DIFFS.length - 1) });
  $('callsign').textContent = mateName(0);
}
function netSend(c, d) { try { if (c && c.open) c.send(d); } catch (e) { /* closed */ } }
function netBroadcast(d) { for (const rec of NET.conns) if (rec.info) netSend(rec.c, d); }
function netLobbyInfo() {
  const w = G.world, di = clamp(SAVE.difficulty | 0, 0, DIFFS.length - 1);
  return { t: 'lobby', code: NET.code, players: [{ nid: 0 }].concat(NET.conns.filter(r => r.info).map(r => ({ nid: r.nid }))), level: SAVE.level, planet: w ? w.name : '', diff: DIFFS[di].name, started: !!G.started && G.state !== 'menu' };
}
function netOnConn(c) {
  const rec = { c, nid: 0, info: null, p: null };
  c.on('open', () => {
    const used = new Set(NET.conns.map(r => r.nid));
    let nid = 1; while (used.has(nid)) nid++;
    if (nid >= NET_MAX) { netSend(c, { t: 'full' }); setTimeout(() => c.close(), 400); return; }
    rec.nid = nid; NET.conns.push(rec);
  });
  c.on('data', d => netHostMsg(rec, d));
  c.on('close', () => netDrop(rec));
  c.on('error', () => netDrop(rec));
}
function netHostMsg(rec, d) {
  if (!d || typeof d !== 'object' || !rec.nid) return;
  if (d.t === 'hi') {
    if (d.v !== NET_PROTO) { netSend(rec.c, { t: 'bad', why: 'Different game version: both players should reload the page' }); return; }
    const i = d.info || {};
    rec.info = { primary: PRIMARIES.includes(i.primary) ? i.primary : 'rifle', melee: MELEE[i.melee] ? i.melee : 'knife', booster: BOOSTERS[i.booster] ? i.booster : 'vitals', loadout: cleanLoadout(Array.isArray(i.loadout) ? i.loadout : DEFAULT_LOADOUT) };
    netSend(rec.c, { t: 'welcome', nid: rec.nid, code: NET.code });
    if (G.players && G.state === 'play') { netAddRemote(rec); netSend(rec.c, { t: 'start', level: G.level, diff: clamp(SAVE.difficulty | 0, 0, DIFFS.length - 1) }); msg(mateName(rec.nid) + ' joined the squad', '#4fc3ff'); }
    netLobbyChanged();
  } else if (d.t === 'in' && rec.p) {
    const c = rec.p.ctx;
    for (const k in c.keys) c.keys[k] = false;
    if (Array.isArray(d.k)) for (const k of d.k) if (typeof k === 'string') c.keys[k] = true;
    if (Number.isFinite(d.ax) && Number.isFinite(d.ay)) { c.aim.x = d.ax; c.aim.y = d.ay; }
    if (Number.isFinite(d.x) && Number.isFinite(d.y)) rec.p.netPos = { x: d.x, y: d.y, vx: +d.vx || 0, vy: +d.vy || 0, f: d.f };
  } else if ((d.t === 'k' || d.t === 'mb') && rec.p) {
    if (rec.p.ctx.q.length < 64) rec.p.ctx.q.push(d.t === 'k' ? ['k', String(d.c), !!d.up] : ['mb', d.b | 0, !!d.d]);
  }
}
function netDrop(rec) {
  const i = NET.conns.indexOf(rec); if (i < 0) return;
  NET.conns.splice(i, 1);
  if (rec.p && G.players) {
    const q = rec.p;
    asPlayer(q, () => dropCarried(q));
    const k = G.players.indexOf(q); if (k >= 0) G.players.splice(k, 1);
    if (G.state === 'play') msg(mateName(rec.nid) + ' left the squad', '#ff9a6a');
  }
  netLobbyChanged();
}
function netLobbyChanged() { NET.lobby = netLobbyInfo().players; if (NET.mode === 'host') netBroadcast(netLobbyInfo()); if (G.state === 'menu') netLobbyRender(); }

/* ---------- joined player ---------- */
function netClientStart(d) {
  AU.init();
  try { window.focus(); } catch (e) { /* ignore */ }
  hideScreen(); $('hud').classList.remove('hidden'); HUD.reset();
  startMission(d.level);
  G.aliens.length = 0; G.patrols.length = 0; G.alpha = null;
  G.diff = DIFFS[clamp(d.diff | 0, 0, DIFFS.length - 1)];
  G.started = true; G.coopPause = false; G.tut = null; G.wantTut = false;
  const p = G.player; p.nid = NET.me; p.fseq = -1; p.dropT = 2.4;
  G.players = [p]; NET.pmap = new Map([[NET.me, p]]); NET.amap = new Map(); NET.fseq = -1; NET.loops = []; p.n_local = false; p.rx = p.x; p.ry = p.y;
  G.intro = { t: 0 }; G.zoom = 0.7; G.level = d.level;
  $('callsign').textContent = mateName(NET.me);
  G.state = 'play'; input.active = true;
}
function netSmooth(o, x, y, T) { // remember a server position and estimate its speed, for drawing between snapshots
  if (o.n_t != null && T > o.n_t) { const k = 1 / (T - o.n_t); o.n_vx = clamp((x - o.n_sx) * k, -900, 900); o.n_vy = clamp((y - o.n_sy) * k, -900, 900); }
  else { o.n_vx = o.n_vy = 0; }
  if (o.rx == null || d2(o.rx, o.ry, x, y) > 160 * 160) { o.rx = x; o.ry = y; }
  o.n_sx = x; o.n_sy = y; o.n_t = T; o.n_age = 0;
}
function netSmoothStep(o, dt) {
  if (o.n_sx == null) return;
  o.n_age = Math.min(0.15, (o.n_age || 0) + dt);
  const tx = o.n_sx + (o.n_vx || 0) * o.n_age, ty = o.n_sy + (o.n_vy || 0) * o.n_age, k = 1 - Math.exp(-dt * 14);
  o.rx = lerp(o.rx, tx, k); o.ry = lerp(o.ry, ty, k);
}
const NLOCAL = new Set(['x', 'y', 'vx', 'vy', 'ang', 'walk']);
function netApply(s) {
  const w = G.world, T = s.T;
  // players
  const list = [];
  for (const d of s.pl) {
    const u = upk(d);
    let q = NET.pmap.get(u.nid);
    if (!q) { q = {}; NET.pmap.set(u.nid, q); }
    if (u.nid === s.me) {
      q = G.player;
      const local = netFree(u) && u.fseq === NET.fseq;
      if (local) { for (const k in u) if (!NLOCAL.has(k)) q[k] = u[k]; }
      else { const ox = q.x, oy = q.y; Object.assign(q, u); netSmooth(q, u.x, u.y, T); NET.fseq = u.fseq; if (ox != null && d2(ox, oy, u.x, u.y) < 160 * 160) { q.x = ox; q.y = oy; } }
      q.n_local = local;
    } else { Object.assign(q, u); netSmooth(q, u.x, u.y, T); }
    list.push(q);
  }
  G.players = list;
  // bugs
  const A = [], seen = NET.amap, next = new Map();
  for (const r of s.al) {
    let a = seen.get(r[0]);
    const fresh = !a;
    if (fresh) a = { nid: r[0] };
    a.type = r[1]; a.d = ALIENS[r[1]]; a.aggro = !!(r[2] & 1); a.spotted = !!(r[2] & 2); a.alpha = !!(r[2] & 4); a.tut = !!(r[2] & 8);
    for (let i = 0; i < AKEYS.length; i++) { const k = AKEYS[i]; if ((k === 'leg' || k === 'gait' || k === 'x' || k === 'y') && !fresh) continue; a[k] = r[3 + i]; }
    a.n_sx = r[3]; a.n_sy = r[4];
    if (fresh || d2(a.x, a.y, a.n_sx, a.n_sy) > 200 * 200) { a.x = a.n_sx; a.y = a.n_sy; }
    a.n_age = 0;
    next.set(a.nid, a); A.push(a);
  }
  NET.amap = next; G.aliens = A;
  G.alpha = A.find(a => a.alpha) || G.alpha;
  if (G.alpha && G.alpha.hp <= 0) G.alpha = null;
  // scalars, effects, world
  for (const k in s.g) G[k] = upk(s.g[k]);
  if (s.fl > (NET.lastFl || 0) + 0.02) G.flash = Math.max(G.flash || 0, s.fl);
  NET.lastFl = s.fl;
  for (const k in s.e) G[k] = upk(s.e[k]) || [];
  netApplyWorld(s.w);
  // my HUD state
  const c = s.c;
  G.cd = c.cd || {}; G.active = c.act.map(id => CALLIN_BY_ID[id]).filter(Boolean); G.falcon = c.fa || G.falcon;
  Object.assign(CM, c.m); CM.ready = c.m.ready ? CALLIN_BY_ID[c.m.ready] : null;
  G.termPanel = c.tp && c.tp.i >= 0 ? { t: w.terminals[c.tp.i], input: c.tp.input, err: c.tp.err } : null;
  G.oob = c.oob; G.oobT = c.oobT;
  G.shake = Math.max(G.shake, c.sh || 0); G.kick.x += c.kx || 0; G.kick.y += c.ky || 0; G.bloom = Math.min(14, G.bloom + (c.bl || 0));
  if (c.hm) Object.assign(G.hitMark, c.hm);
  for (const h of c.hd || []) { const o = HITDIR[hitIdx]; hitIdx = (hitIdx + 1) % HITDIR.length; o.ang = h[0]; o.t = h[1]; }
  if (c.bk) G.bark = c.bk;
  // events
  const p = G.player;
  for (const e of s.ev) {
    const k = e[0];
    if (k === 'f') { const f = window[e[1]]; if (typeof f === 'function') f.apply(null, e.slice(2)); if (e[1] === 'blastFx') { const pd = Math.hypot(p.x - e[2], p.y - e[3]); G.shake = Math.max(G.shake, e[4] / 9 * clamp(1.2 - pd / 800, 0.15, 1.2)); } }
    else if (k === 'd') { const o = decal(e[1], e[2], e[3], e[4], e[5]); if (o !== SCAR_DUMMY) { o.rot = e[6]; if (e[7]) o.type = e[7]; } }
    else if (k === 's') addScar(Object.assign(e[1], { t0: G.t }));
    else if (k === 'b') {
      const sp = Math.hypot(e[3], e[4]), b = fireBullet(e[1], e[2], Math.atan2(e[4], e[3]), sp, 0, e[5], e[6], e[8] & 1 ? { r: 0, dmg: 0 } : null, e[7]);
      if (b) { b.flame = !!(e[8] & 2); b.pierce = !!(e[8] & 4); b.pb = 0; }
    }
    else if (k === 'a') { const own = e[5]; if (own === NET.me && !e[6]) AU.play(e[1], e[2]); else AU.play(e[1], e[2], e[3], e[4]); }
    else if (k === 'u') AU.muffle(e[1]);
    else if (k === 'm') msg(e[1], e[2]);
  }
  NET.loops = s.lp || [];
}
function netApplyWorld(d) {
  const w = G.world, mergeList = (L, R) => { if (L && R) for (let i = 0; i < R.length; i++) { if (!L[i]) L[i] = {}; Object.assign(L[i], R[i]); } };
  for (const k in d.wp) if (typeof w[k] !== 'object') w[k] = d.wp[k];
  mergeList(w.terminals, d.te);
  if (d.ne) d.ne.forEach((n, i) => { const L = w.nests[i]; if (!L) return; Object.assign(L, n.n); mergeList(L.holes, n.h); });
  if (d.ca) d.ca.forEach((o, i) => { if (w.caches[i]) w.caches[i].open = !!o; });
  if (d.sm) mergeList(w.samples, d.sm);
  if (d.tw && w.tower) Object.assign(w.tower, d.tw);
  if (d.bb && w.blackbox) Object.assign(w.blackbox, d.bb);
  if (d.gen && w.gen) Object.assign(w.gen, d.gen);
  if (d.ce && w.cells) mergeList(w.cells, d.ce);
  if (d.cl && w.clutch) { Object.assign(w.clutch, d.cl.c); mergeList(w.clutch.eggs, d.cl.e); }
  if (d.po && w.post) Object.assign(w.post, d.po);
}
/* the joined player's own soldier walks on this screen (same speed rules as updatePlayer); the host takes over in dives, ragdolls, jumps and drops */
function netClientMove(p, dt) {
  if (!p.n_local) { netSmoothStep(p, dt); p.x = p.rx; p.y = p.ry; return; }
  let mx = 0, my = 0;
  const typing = CM.open && CM.via === 'arrows';
  if ((!CM.open || typing) && !G.termPanel && !G.coopPause) {
    const ar = !typing;
    if (keys.KeyW || (ar && keys.ArrowUp)) my -= 1; if (keys.KeyS || (ar && keys.ArrowDown)) my += 1;
    if (keys.KeyA || (ar && keys.ArrowLeft)) mx -= 1; if (keys.KeyD || (ar && keys.ArrowRight)) mx += 1;
    if (typing) { mx *= 0.6; my *= 0.6; }
  }
  const len = Math.hypot(mx, my); if (len > 1) { mx /= len; my /= len; }
  const sprint = (keys.ShiftLeft || keys.ShiftRight) && len > 0.1 && p.stam > 0.02, wc = curWeapon();
  const sp = 165 * (sprint ? 1.55 : 1) * (p.reloadT > 0 ? 0.85 : 1) * (wc && wc.def.heavy ? 0.85 : 1) * (carrying() ? 0.65 : 1) * (G.hz && G.hz.quake > 0 ? 0.55 : 1);
  const k = 1 - Math.exp(-dt * 14);
  p.vx = lerp(p.vx || 0, mx * sp, k); p.vy = lerp(p.vy || 0, my * sp, k);
  p.x += p.vx * dt; p.y += p.vy * dt;
  pushOut(p, p.r, 380);
  p.sprint = sprint;
  p.walk = (p.walk || 0) + Math.hypot(p.vx, p.vy) * dt * 0.06;
  p.rx = p.x; p.ry = p.y;
}
function netClientFrame(dt) {
  const p = G.player;
  if (!p.dead && p.dropT <= 0 && !(p.ragT > 0)) { const m = screenToWorld(mouse.sx, mouse.sy); p.ang = Math.atan2(m.y - p.y, m.x - p.x); } // aim shows at once
  netClientMove(p, dt);
  if (p.dropT > 0 && p.dropT < 1.1) podSparks(p.x, p.y, p.dropT / 1.1);
  for (const q of G.players) if (q !== p) { netSmoothStep(q, dt); if (q.dropT > 0 && q.dropT < 1.1) podSparks(q.rx, q.ry, q.dropT / 1.1); if (!q.dead) q.walk = (q.walk || 0) + Math.hypot(q.vx || 0, q.vy || 0) * dt * 0.06; }
  for (const a of G.aliens) { // bugs: follow the server position plus their velocity, legs keep walking
    a.n_age = Math.min(0.15, (a.n_age || 0) + dt);
    const tx = a.n_sx + a.vx * a.n_age, ty = a.n_sy + a.vy * a.n_age, k = 1 - Math.exp(-dt * 14);
    a.x = lerp(a.x, tx, k); a.y = lerp(a.y, ty, k);
    a.leg += dt; a.gait = (a.gait || 0) + dt * (0.4 + Math.hypot(a.vx, a.vy) / (a.r * 0.9)); a.flash = Math.max(0, a.flash - dt);
  }
  // effects that only move with time: advance them between snapshots
  for (const n of G.nades) { n.t += dt; if (n.t < n.flight) { const f = n.t / n.flight; n.x = lerp(n.sx, n.tx, f); n.y = lerp(n.sy, n.ty, f); n.h = Math.sin(f * Math.PI) * 40; } n.fuse -= dt; }
  for (const b of G.beacons) { b.t += dt; if (!b.landed) { const f = Math.min(1, b.t / b.flight); b.x = lerp(b.sx, b.tx, f); b.y = lerp(b.sy, b.ty, f); b.h = Math.sin(f * Math.PI) * 50; } else b.timer -= dt; }
  for (const s of G.strikes) s.t -= dt;
  for (const l of G.lobs) l.t += dt;
  for (const j of G.jets) j.t += dt;
  for (const b of G.beams) b.t += dt;
  for (const a of G.arcs) a.t -= dt;
  for (const L of [G.fires, G.gas, G.puddles, G.shields]) for (const f of L) f.life -= dt;
  for (const pod of G.pods) if (!pod.landed) { pod.fall -= dt; podSparks(pod.x, pod.y, Math.max(0, pod.fall)); }
  if (G.extractT > 0) G.extractT -= dt;
  if (G.clock != null && G.result == null && !G.intro) G.clock += dt;
  netClientBullets(dt);
  updateParticles(dt);
  if (Array.isArray(NET.loops)) for (const l of NET.loops) { if (l[4] === NET.me && !l[5]) AU.loop(l[0], l[1]); else AU.loop(l[0], l[1], l[2], l[3]); }
  if (G.msgs) for (let i = G.msgs.length - 1; i >= 0; i--) { G.msgs[i].t -= dt; if (G.msgs[i].t <= 0) { G.msgs.splice(i, 1); G.msgDirty = true; } }
  G.time += dt;
}
function netClientBullets(dt) { // visual only: they stop on rocks, bugs and soldiers; the host decides the damage
  const w = G.world;
  for (const b of BULLETS) {
    if (!b.on) continue;
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.blast && Math.random() < 0.6) part(b.x, b.y, rand(-20, 20), rand(-20, 20), 0.5, 4, 'rgba(200,200,200,.5)', 0.9, 10);
    let dead = b.life <= 0 || b.x < 0 || b.y < 0 || b.x > w.W || b.y > w.H || rockHit(b.x, b.y, 0);
    if (!dead && !b.flame) {
      if (b.from === 1) { for (const q of G.players) if (!q.dead && d2(b.x, b.y, q.rx != null ? q.rx : q.x, q.ry != null ? q.ry : q.y) < 18 * 18) { dead = true; break; } }
      else if (!b.pierce) for (const a of G.aliens) if (a.emerge <= 0 && d2(b.x, b.y, a.x, a.y) < (a.r + 3) * (a.r + 3)) { dead = true; break; }
    }
    if (dead) b.on = false;
  }
}
function netClientEnd(d) {
  Object.assign(G, { kills: d.kills, deaths: d.deaths, ffDeaths: d.ffDeaths, stratUsed: d.stratUsed, clock: d.clock, shots: d.shots, hits: d.hits, earn: d.earn, samples: d.samples, salvage: 0, failWhy: d.failWhy, lastCause: d.lastCause, medal: '', medalNew: false, libGain: 0, libDone: false, orderDone: null, ord: 0 });
  const win = !!d.win;
  if (win && d.earn) { SAVE.samples.c += d.earn.c | 0; SAVE.samples.r += d.earn.r | 0; saveGame(); } // everyone who extracts gets the samples
  if (!win) AU.play('lose');
  showResult(win);
  const b = $('againBtn'); if (b) b.innerHTML = 'Back to the briefing <kbd>Enter</kbd>';
}
function netDisconnected(why) {
  const wasPlaying = G.state === 'play' || G.state === 'over';
  netReset(); NET.err = why;
  if (wasPlaying) { G.coopPause = false; G.state = 'menu'; startMission(SAVE.level); G.started = false; $('hud').classList.add('hidden'); G.briefTab = 'coop'; showStart(); }
  else netLobbyRender();
}
function netClientMsg(d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'welcome') { clearTimeout(NET.joinTimer); NET.mode = 'client'; NET.me = d.nid; NET.code = d.code; NET.busy = false; NET.status = ''; netLobbyRender(); }
  else if (d.t === 'lobby') { NET.lobby = d.players; NET.hostInfo = d; if (G.state === 'menu') netLobbyRender(); }
  else if (d.t === 'start') netClientStart(d);
  else if (d.t === 's') { if (G.state === 'play') { netApply(d); NET.snapT = performance.now(); } }
  else if (d.t === 'end') { if (G.state === 'play') netClientEnd(d); }
  else if (d.t === 'abort') { if (G.state === 'play' || G.state === 'over') { G.coopPause = false; G.state = 'menu'; startMission(SAVE.level); G.started = false; $('hud').classList.add('hidden'); NET.err = 'The host ended the mission'; G.briefTab = 'coop'; showStart(); } }
  else if (d.t === 'full') netFail('That squad is full (4 players)');
  else if (d.t === 'bad') netFail(d.why || 'Could not join');
}
function netSendKey(code, up) { const c = NET.hostConn; if (NET.mode === 'client') netSend(c, up ? { t: 'k', c: code, up: 1 } : { t: 'k', c: code }); }
function netMouse(b, down) { if (NET.mode === 'client') netSend(NET.hostConn, { t: 'mb', b, d: down ? 1 : 0 }); }
const NET_HELD = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space'];

/* ---------- every frame ---------- */
function netTick(dt) {
  if (NET.mode === 'host') {
    if (G.state === 'play' && G.players) {
      NET.sendT += dt;
      if (NET.sendT >= 1 / NET_HZ) {
        NET.sendT = 0;
        for (const rec of NET.conns) {
          if (!rec.p || !rec.c.open) continue;
          const dc = rec.c.dataChannel;
          if (dc && dc.bufferedAmount > 512 * 1024) { rec.p.ctx.shake = 0; continue; } // a slow link: skip a snapshot rather than queue them up
          netSend(rec.c, netSnap(rec));
        }
        NET.ev.length = 0; NET.loops = {};
      }
    } else { NET.ev.length = 0; NET.lobbyT -= dt; if (NET.lobbyT <= 0) { NET.lobbyT = 1; netBroadcast(netLobbyInfo()); } }
  } else if (NET.mode === 'client' && G.state === 'play') {
    NET.inT += dt;
    if (NET.inT >= 1 / NET_IN_HZ) {
      NET.inT = 0;
      const p = G.player, m = screenToWorld(mouse.sx, mouse.sy), held = [];
      if (!G.coopPause) for (const k of NET_HELD) if (keys[k]) held.push(k);
      const d = { t: 'in', k: held, ax: rnd(m.x), ay: rnd(m.y) };
      if (p.n_local) { d.x = rnd(p.x); d.y = rnd(p.y); d.vx = rnd(p.vx || 0); d.vy = rnd(p.vy || 0); d.f = NET.fseq; }
      netSend(NET.hostConn, d);
    }
  }
}
/* draw the other soldiers (09-render calls this right after your own soldier) */
const MATE_CM = { open: false, input: '', ready: null, err: 0 };
function drawMates(dt) {
  const me = G.player, cm = CM;
  for (const q of G.players) {
    if (q === me) continue;
    if (NET.mode === 'host') { if (q.rx == null || d2(q.rx, q.ry, q.x, q.y) > 160 * 160) { q.rx = q.x; q.ry = q.y; } const k = 1 - Math.exp(-dt * 20); q.rx = lerp(q.rx, q.x, k); q.ry = lerp(q.ry, q.y, k); }
    const ox = q.x, oy = q.y; q.x = q.rx != null ? q.rx : q.x; q.y = q.ry != null ? q.ry : q.y;
    G.player = q; CM = MATE_CM; q.mate = mateCol(q);
    try {
      if (!q.dead && !(G.shuttle && G.shuttle.state === 'leave')) drawPlayer(q);
      else if (q.dead && q.deadX != null) drawDeadSoldier(q);
    } finally { G.player = me; CM = cm; }
    if (!q.dead && q.dropT <= 0) {
      ctx.font = '700 ' + (12 / SCALE * BASE_SCALE) + 'px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 3 / SCALE; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(mateName(q.nid), q.x, q.y - 30); ctx.fillStyle = 'rgb(' + q.mate + ')'; ctx.fillText(mateName(q.nid), q.x, q.y - 30);
      if (q.hp < 100) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(q.x - 15, q.y - 26, 30, 3.5); ctx.fillStyle = q.hp < 35 ? '#ff5a4a' : '#7dff8a'; ctx.fillRect(q.x - 15, q.y - 26, 30 * clamp(q.hp / 100, 0, 1), 3.5); }
    }
    q.x = ox; q.y = oy;
  }
}

/* ---------- lobby ---------- */
function netReset() {
  clearTimeout(NET.joinTimer);
  if (NET.peer) { try { NET.peer.destroy(); } catch (e) { /* ignore */ } }
  Object.assign(NET, { mode: null, peer: null, conns: [], hostConn: null, code: '', me: 0, owner: -1, lobby: [], err: '', status: '', busy: false, hostInfo: null, cur: null });
  NET.stack.length = 0; NET.ev.length = 0; NET.loops = {};
  G.players = null; G.coopPause = false;
  const cs = $('callsign'); if (cs) cs.textContent = 'LIBERTY-1';
}
function netFail(why) { const was = NET.mode; netReset(); NET.err = typeof why === 'string' ? why : 'Connection failed'; if (was === 'client' && G.state !== 'menu') netDisconnected(NET.err); else netLobbyRender(); }
function netLoadLib() {
  if (window.Peer) return Promise.resolve();
  return new Promise((ok, bad) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js?v=1.5.5'; s.onload = ok; s.onerror = () => bad(new Error('Could not load the network library')); document.head.appendChild(s); });
}
// Relay for networks that block direct connections (Metered free plan). The key is credential-scoped and made for page code.
const NET_RELAY = { app: '', key: '' };
let netIce = null;
async function netLoadIce() {
  if (netIce || !NET_RELAY.app || !NET_RELAY.key || new URLSearchParams(location.search).get('peer')) return;
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
    const r = await fetch('https://' + NET_RELAY.app + '.metered.live/api/v1/turn/credentials?apiKey=' + encodeURIComponent(NET_RELAY.key), { signal: ctl.signal });
    clearTimeout(t);
    const list = await r.json();
    if (Array.isArray(list) && list.length) netIce = [{ urls: 'stun:stun.l.google.com:19302' }].concat(list);
  } catch (e) { console.warn('[co-op] relay unavailable, trying direct only', e); }
}
function netPeerOpts() {
  const o = { debug: 1 }, q = new URLSearchParams(location.search).get('peer'); // ?peer=host:port/path: your own PeerJS server
  if (q) { const m = q.match(/^([\w.-]+)(?::(\d+))?(\/.*)?$/); if (m) { o.host = m[1]; o.port = +(m[2] || 443); o.path = m[3] || '/'; o.secure = o.port === 443; } }
  if (netIce) o.config = { iceServers: netIce, sdpSemantics: 'unified-plan' };
  return o;
}
const NET_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O: codes are read aloud
function netCode() { let s = ''; for (let i = 0; i < 4; i++) s += NET_ABC[(Math.random() * NET_ABC.length) | 0]; return s; }
async function netHost() {
  if (NET.busy) return;
  netReset(); NET.busy = true; NET.status = 'Opening a lobby…'; netLobbyRender();
  try { await netLoadLib(); await netLoadIce(); } catch (e) { netFail(e.message); return; }
  const open = tries => {
    const code = netCode(), peer = new Peer('libsol-' + code.toLowerCase(), netPeerOpts());
    NET.peer = peer;
    peer.on('open', () => { NET.mode = 'host'; NET.code = code; NET.busy = false; NET.status = ''; NET.me = 0; netLobbyChanged(); });
    peer.on('connection', netOnConn);
    peer.on('disconnected', () => { if (NET.peer === peer && !peer.destroyed) try { peer.reconnect(); } catch (e) { /* ignore */ } }); // lost the matchmaking server: players already in keep playing
    peer.on('error', e => {
      if (NET.peer !== peer) return;
      if (e.type === 'unavailable-id' && tries < 5) { peer.destroy(); open(tries + 1); return; }
      if (NET.mode === 'host' && (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' || e.type === 'socket-closed')) return; // the lobby code may stop working, the squad doesn't
      netFail(e.type === 'browser-incompatible' ? 'This browser can\'t do online play' : 'Could not open a lobby (' + e.type + ')');
    });
  };
  open(0);
}
async function netJoin(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (code.length !== 4) { NET.err = 'Codes are 4 letters'; netLobbyRender(); return; }
  if (NET.busy) return;
  netReset(); NET.busy = true; NET.status = 'Joining ' + code + '…'; netLobbyRender();
  try { await netLoadLib(); await netLoadIce(); } catch (e) { netFail(e.message); return; }
  const peer = new Peer(netPeerOpts());
  NET.peer = peer;
  NET.stage = 'server'; // server: reaching the matchmaking server, link: connecting to the host, hello: connected, waiting for the host's game
  const why = () => NET.stage === 'server' ? 'Could not reach the matchmaking server. Check your internet connection and try again.'
    : NET.stage === 'hello' ? 'Connected to ' + code + ' but the host\'s game did not answer. Both players should reload the page and try again.'
    : 'Found ' + code + ' but could not connect directly' + (NET.ice ? ' (' + NET.ice + ')' : '') + '. One of the networks may block it: try another network, such as a phone hotspot.';
  NET.joinTimer = setTimeout(() => { if (NET.peer === peer && NET.mode !== 'client') { console.warn('[co-op] join stalled at', NET.stage, NET.ice); netFail(why()); } }, 25000);
  peer.on('open', () => {
    NET.stage = 'link'; NET.ice = '';
    const c = peer.connect('libsol-' + code.toLowerCase(), { serialization: 'json', reliable: true });
    NET.hostConn = c;
    const watchIce = () => { const pc = c.peerConnection; if (!pc) return setTimeout(watchIce, 200); pc.addEventListener('iceconnectionstatechange', () => { NET.ice = pc.iceConnectionState; console.log('[co-op] connection', NET.ice); if (NET.ice === 'failed' && NET.peer === peer && NET.mode !== 'client') netFail(why()); }); };
    watchIce();
    c.on('open', () => NET.stage = 'hello');
    c.on('open', () => netSend(c, { t: 'hi', v: NET_PROTO, info: { primary: primaryId(), melee: SAVE.melee, booster: SAVE.booster, loadout: cleanLoadout(SAVE.loadout || DEFAULT_LOADOUT) } }));
    c.on('data', netClientMsg);
    c.on('close', () => { if (NET.hostConn === c) netDisconnected('Lost the connection to the host'); });
    c.on('error', () => { if (NET.hostConn === c) netDisconnected('Lost the connection to the host'); });
  });
  peer.on('error', e => { if (NET.peer !== peer) return; if (NET.mode === 'client' && e.type !== 'peer-unavailable') return; netFail(e.type === 'peer-unavailable' ? 'No lobby with code ' + code : 'Could not join (' + e.type + ')'); });
}
function netAbandon() { if (NET.mode === 'host') netBroadcast({ t: 'abort' }); else if (NET.mode === 'client') { netReset(); NET.err = 'You left the squad'; } }
function netInvite() { const u = new URL(location.href); u.searchParams.set('join', NET.code); return u.toString(); }
function netLobbyRender() {
  const box = $('coop');
  const btn = $('playBtn');
  if (btn) { btn.disabled = NET.mode === 'client'; const b = btn.querySelector('b'); if (b) b.textContent = NET.mode === 'client' ? 'WAITING FOR HOST' : NET.mode === 'host' && NET.conns.some(r => r.info) ? 'HOLD TO DEPLOY SQUAD' : 'HOLD TO DEPLOY'; }
  const tab = document.querySelector('.br-tabs [data-tab="coop"]');
  if (tab) { let e = tab.querySelector('b'); if (!e) { e = document.createElement('b'); tab.appendChild(e); } e.textContent = NET.mode ? (NET.lobby.length || 1) + '/' + NET_MAX : ''; e.className = NET.mode ? 'up' : ''; }
  if (!box) return;
  const row = (q, i) => '<li style="--mc:rgb(' + MATE_COLS[q.nid % 4] + ')"><i></i><b>' + mateName(q.nid) + '</b>' + (q.nid === 0 ? '<em>HOST</em>' : '') + (q.nid === NET.me && NET.mode ? '<em class="you">YOU</em>' : '') + '</li>';
  const players = (NET.lobby.length ? NET.lobby : [{ nid: 0 }]);
  let h = '<h3 class="br-h">Online co-op</h3><p class="br-time">Fight with up to 3 friends. One player hosts, the others join with the code.</p>';
  if (NET.mode === 'host') {
    h += '<div class="coop-code"><small>LOBBY CODE</small><b id="coCode">' + NET.code + '</b><button class="coop-btn alt" id="coCopy">Copy invite link</button></div>' +
      '<ul class="coop-list">' + players.map(row).join('') + '</ul>' +
      '<p class="coop-note">Hold Deploy when your squad is in. Everyone plays your mission, difficulty and ship upgrades; each player brings their own primary, booster and stratagems.</p>' +
      '<button class="coop-btn alt" id="coLeave">Close the lobby</button>';
  } else if (NET.mode === 'client') {
    const hi = NET.hostInfo;
    h += '<div class="coop-code"><small>JOINED</small><b>' + NET.code + '</b></div><ul class="coop-list">' + players.map(row).join('') + '</ul>' +
      '<p class="coop-note">' + (hi ? (hi.started ? 'The squad is on a mission: you drop in when it starts.' : 'Waiting for the host to deploy: mission ' + hi.level + (hi.planet ? ' · ' + hi.planet : '') + ' · ' + hi.diff + '.') : 'Waiting for the host…') + ' Your Loadout tab picks what you bring.</p>' +
      '<button class="coop-btn alt" id="coLeave">Leave the squad</button>';
  } else {
    h += '<div class="coop-row"><button class="coop-btn" id="coHost"' + (NET.busy ? ' disabled' : '') + '>Host a game</button></div>' +
      '<div class="coop-row"><input id="coJoinCode" maxlength="4" placeholder="CODE" autocomplete="off" spellcheck="false"><button class="coop-btn" id="coJoin"' + (NET.busy ? ' disabled' : '') + '>Join</button></div>';
  }
  if (NET.status) h += '<p class="coop-note">' + NET.status + '</p>';
  if (NET.err) h += '<p class="coop-err">' + NET.err + '</p>';
  h += '<p class="coop-fine">Prototype. Works best on a fast connection with the host on a good computer. Players connect directly; a free public server only introduces you.</p>';
  box.innerHTML = h;
  const on = (id, f) => { const e = $(id); if (e) e.onclick = () => { AU.init(); AU.play('beep', 1); f(); }; };
  on('coHost', () => { NET.err = ''; netHost(); });
  on('coJoin', () => { NET.err = ''; netJoin($('coJoinCode').value); });
  on('coLeave', () => { if (NET.mode === 'host') netBroadcast({ t: 'abort' }); netReset(); netLobbyRender(); });
  on('coCopy', () => { const u = netInvite(); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { $('coCopy').textContent = 'Link copied'; }, () => { $('coCopy').textContent = u; }); });
  const inp = $('coJoinCode'); if (inp) inp.onkeydown = e => { e.stopPropagation(); if (e.code === 'Enter') { NET.err = ''; netJoin(inp.value); } };
}

/* deploy, a new mission and the end of a mission tell the squad */
{
  const deploy0 = deploy;
  window.deploy = function () {
    if (NET.mode === 'client') return;
    if (NET.mode === 'host' && NET.conns.some(r => r.info)) G.wantTut = false; // no tutorial with friends waiting
    deploy0();
    if (NET.mode === 'host') netHostStart();
  };
  const start0 = startMission;
  window.startMission = function (level) { if (NET.mode !== 'client' || G.state !== 'play') G.players = null; return start0(level); };
  const end0 = endMission;
  window.endMission = function () {
    end0();
    if (NET.mode === 'host') netBroadcast({ t: 'end', win: G.result === 'win', kills: G.kills, deaths: G.deaths, ffDeaths: G.ffDeaths || 0, stratUsed: G.stratUsed, clock: G.clock, shots: G.shots, hits: G.hits, earn: G.earn, samples: G.samples, failWhy: G.failWhy, lastCause: G.lastCause });
  };
  const show0 = showStart;
  window.showStart = function () { show0(); if (NET.mode === 'host') netBroadcast(netLobbyInfo()); };
}
window.__net = { NET, netHost, netJoin, netReset };
/* the first briefing was built before this file loaded: fill in the Co-op tab now. An invite link (?join=CODE) opens it and joins. */
netLobbyRender();
{
  const j = new URLSearchParams(location.search).get('join');
  if (j) { G.briefTab = 'coop'; setBriefTab('coop'); netJoin(j); }
}

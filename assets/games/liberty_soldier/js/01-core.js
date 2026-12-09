/* ===================== core: utils, save, input, audio ===================== */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const d2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- save ---------- */
const SAVE_KEY = 'hive_drop_v1'; // kept from the game's first name (Hive Drop) so existing saves still load
const SAVE = (() => {
  const def = { level: 1, best: 1, wins: 0, kills: 0, deaths: 0, sound: true, vol: 1, sfxVol: 1, musVol: 0.8, loadout: null, gfx: 'high', difficulty: 1, melee: 'knife', tutDone: false, samples: { c: 0, r: 0 }, unlocked: null, primary: 'rifle', booster: 'vitals', lib: 0, sector: 1, ship: {}, order: null, medals: {} };
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && typeof s === 'object') Object.assign(def, s);
  } catch (e) { /* ignore */ }
  def.level = Math.max(1, def.level | 0);
  def.best = Math.max(def.level, def.best | 0); // the mission picker allows 1..best
  // a damaged or hand-edited save must not stop the game from booting: fix the shapes the code relies on
  if (!def.samples || typeof def.samples !== 'object') def.samples = { c: 0, r: 0 };
  def.samples.c = Math.max(0, +def.samples.c || 0); def.samples.r = Math.max(0, +def.samples.r || 0);
  if (!def.medals || typeof def.medals !== 'object') def.medals = {};
  if (def.loadout != null && !Array.isArray(def.loadout)) def.loadout = null;
  if (Array.isArray(def.ship)) { const o = {}; for (const id of def.ship) o[id] = id === 'bridge' ? 2 : 1; def.ship = o; } // old saves: one-off modules become tier 1 (the old bridge already gave 90 s, tier 2)
  if (!def.ship || typeof def.ship !== 'object') def.ship = {};
  return def;
})();
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* ignore */ } }

/* ---------- input ---------- */
/* keys and mouse are let: in online co-op the host swaps in each remote player's input while it simulates that player (12-net.js) */
let keys = Object.create(null);
let mouse = { sx: 0, sy: 0, down: false, consumed: false, moved: false };
let AIM = null; // co-op host: the world point a remote player aims at (screenToWorld returns it while that player is simulated)
const NET = { mode: null }; // online co-op: null (single player), 'host' or 'client' (12-net.js)
const input = { onDown: null, onUp: null, onClear: null, onHide: null, active: false };
function clearKeys() {
  for (const k in keys) keys[k] = false;
  mouse.down = false;
  if (input.onClear) input.onClear();
}
const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
addEventListener('keydown', e => {
  if (e.metaKey) { clearKeys(); return; }
  if (input.active && (GAME_KEYS.has(e.code) || (e.ctrlKey && /^Key[A-Z]$/.test(e.code)))) e.preventDefault(); // Ctrl is the dive key: Ctrl+S/D/A/F mid-fight must not open browser dialogs
  const was = keys[e.code];
  keys[e.code] = true;
  if (!was && input.onDown) input.onDown(e.code, e);
});
addEventListener('keyup', e => { keys[e.code] = false; if (input.onUp) input.onUp(e.code, e); });
addEventListener('blur', () => { clearKeys(); if (input.onHide) input.onHide(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearKeys(); if (input.onHide) input.onHide(); } });

/* audio: AU lives in 01a-audio.js */

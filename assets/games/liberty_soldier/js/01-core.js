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
  const def = { level: 1, best: 1, wins: 0, kills: 0, deaths: 0, sound: true, loadout: null, gfx: 'high', difficulty: 1, melee: 'knife', tutDone: false };
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && typeof s === 'object') Object.assign(def, s);
  } catch (e) { /* ignore */ }
  def.level = Math.max(1, def.level | 0);
  return def;
})();
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* ignore */ } }

/* ---------- input ---------- */
const keys = Object.create(null);
const mouse = { sx: 0, sy: 0, down: false, consumed: false, moved: false };
const input = { onDown: null, onUp: null, onClear: null, onHide: null, active: false };
function clearKeys() {
  for (const k in keys) keys[k] = false;
  mouse.down = false;
  if (input.onClear) input.onClear();
}
const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
addEventListener('keydown', e => {
  if (e.metaKey) { clearKeys(); return; }
  if (input.active && GAME_KEYS.has(e.code)) e.preventDefault();
  const was = keys[e.code];
  keys[e.code] = true;
  if (!was && input.onDown) input.onDown(e.code, e);
});
addEventListener('keyup', e => { keys[e.code] = false; if (input.onUp) input.onUp(e.code, e); });
addEventListener('blur', () => { clearKeys(); if (input.onHide) input.onHide(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearKeys(); if (input.onHide) input.onHide(); } });

/* ---------- audio (synthesised, no files) ---------- */
const AU = (() => {
  let ctx = null, master = null, noise = null;
  const last = Object.create(null);
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.3; master.connect(ctx.destination);
      const len = ctx.sampleRate;
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
  }
  function tone(f, dur, type, vol, slide, delay) {
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function hiss(dur, vol, freq, q, slide, delay) {
    const t0 = ctx.currentTime + (delay || 0);
    const s = ctx.createBufferSource(); s.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t0); f.Q.value = q || 1;
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
  }
  const S = {
    shot() { hiss(0.08, 0.35, 3000, 1, 0.3); tone(180, 0.06, 'square', 0.08, 0.5); },
    mg() { hiss(0.07, 0.4, 2200, 1, 0.3); tone(120, 0.06, 'sawtooth', 0.1, 0.5); },
    rocket() { hiss(0.5, 0.35, 900, 2, 3); tone(90, 0.3, 'sawtooth', 0.1, 2); },
    turret() { hiss(0.05, 0.18, 4000, 1, 0.3); },
    boom() { hiss(0.6, 0.7, 700, 1, 0.15); tone(70, 0.4, 'sine', 0.4, 0.4); },
    bigboom() { hiss(1.2, 0.9, 500, 1, 0.1); tone(50, 0.8, 'sine', 0.6, 0.4); },
    hit() { tone(rand(500, 700), 0.04, 'square', 0.05, 0.5); },
    die() { hiss(0.25, 0.25, 1200, 4, 0.2); tone(rand(200, 300), 0.2, 'sawtooth', 0.08, 0.3); },
    hurt() { tone(160, 0.2, 'sawtooth', 0.25, 0.5); hiss(0.15, 0.2, 800); },
    beep(n) { tone(520 + (n || 0) * 80, 0.06, 'square', 0.12); },
    err() { tone(140, 0.18, 'square', 0.18, 0.8); },
    ready() { tone(660, 0.08, 'square', 0.12); tone(990, 0.12, 'square', 0.12, 1, 0.08); },
    throw() { hiss(0.2, 0.2, 2500, 1, 0.3); },
    pod() { hiss(0.9, 0.4, 3000, 1, 0.1); },
    reload() { tone(300, 0.05, 'square', 0.08); tone(420, 0.05, 'square', 0.08, 1, 0.12); },
    pickup() { tone(440, 0.08, 'triangle', 0.2); tone(660, 0.08, 'triangle', 0.2, 1, 0.08); tone(880, 0.12, 'triangle', 0.2, 1, 0.16); },
    done() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.22, 1, i * 0.1)); },
    alarm() { tone(440, 0.3, 'sawtooth', 0.15, 0.7); tone(440, 0.3, 'sawtooth', 0.15, 0.7, 0.35); },
    empty() { tone(900, 0.03, 'square', 0.08); },
    jet() { hiss(1.6, 0.45, 2500, 2, 0.15); },
    stim() { hiss(0.3, 0.2, 6000, 1, 0.3); tone(700, 0.3, 'sine', 0.15, 1.5); },
    acid() { hiss(0.15, 0.15, 1800, 6, 0.5); },
    upload() { tone(880, 0.05, 'sine', 0.06); },
    flame() { hiss(0.14, 0.18, 1400, 1, 0.6); },
    rail() { tone(1800, 0.25, 'sawtooth', 0.15, 0.1); hiss(0.3, 0.35, 5000, 1, 0.2); },
    gl() { tone(220, 0.1, 'square', 0.15, 0.5); hiss(0.12, 0.3, 1500, 1, 0.3); },
    mortar() { tone(110, 0.25, 'sine', 0.35, 0.5); hiss(0.25, 0.3, 900, 1, 0.3); },
    laser() { tone(rand(80, 95), 0.12, 'sawtooth', 0.06); },
    mine() { tone(1200, 0.05, 'square', 0.08); },
    swing() { hiss(0.12, 0.18, 2600, 2, 0.4); },
    slash() { hiss(0.14, 0.3, 4200, 2, 0.3); tone(rand(300, 380), 0.08, 'sawtooth', 0.1, 0.4); },
    punch() { tone(110, 0.12, 'sine', 0.45, 0.5); hiss(0.08, 0.3, 900, 1, 0.5); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.22, 1, i * 0.18)); },
  };
  function play(name, arg) {
    if (!ctx || !SAVE.sound || !S[name]) return;
    const now = ctx.currentTime;
    if (last[name] && now - last[name] < 0.035) return;
    last[name] = now;
    try { S[name](arg); } catch (e) { /* ignore */ }
  }
  return { init, play };
})();

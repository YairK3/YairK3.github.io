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
  const def = { level: 1, best: 1, wins: 0, kills: 0, deaths: 0, sound: true, loadout: null, gfx: 'high', difficulty: 1, melee: 'knife', tutDone: false, samples: { c: 0, r: 0 }, unlocked: null, primary: 'rifle', booster: 'vitals', lib: 0, sector: 1, ship: {}, order: null, medals: {} };
  if (!def.samples || typeof def.samples !== 'object') def.samples = { c: 0, r: 0 };
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && typeof s === 'object') Object.assign(def, s);
  } catch (e) { /* ignore */ }
  def.level = Math.max(1, def.level | 0);
  if (Array.isArray(def.ship)) { const o = {}; for (const id of def.ship) o[id] = id === 'bridge' ? 2 : 1; def.ship = o; } // old saves: one-off modules become tier 1 (the old bridge already gave 90 s, tier 2)
  if (!def.ship || typeof def.ship !== 'object') def.ship = {};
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
  /* mix bus: everything -> bus -> lowpass (muffle) -> compressor -> master */
  let ctx = null, master = null, noise = null, bus = null, lp = null, muffleUntil = 0, mus = null;
  const last = Object.create(null);
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.3; master.connect(ctx.destination);
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.25; comp.connect(master);
      lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.connect(comp);
      bus = ctx.createGain(); bus.connect(lp);
      const len = ctx.sampleRate;
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
  }
  function tone(f, dur, type, vol, slide, delay, out) {
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(out || bus);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function hiss(dur, vol, freq, q, slide, delay, type, out) {
    const t0 = ctx.currentTime + (delay || 0);
    const s = ctx.createBufferSource(); s.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq, t0); f.Q.value = q || 1;
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(out || bus);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
  }
  const S = {
    shot() { const k = Math.random() < 1 / 6 ? rand(0.85, 1.15) : 1; hiss(0.04, 0.5, 4000 * k, 1.2, 1, 0, 'bandpass'); hiss(0.07, 0.15, 2500, 1, 0.3); tone(90 * k, 0.06, 'sine', 0.35, 0.5); },
    mg() { const k = Math.random() < 1 / 6 ? rand(0.85, 1.15) : 1; hiss(0.045, 0.55, 3200 * k, 1.2, 1, 0, 'bandpass'); hiss(0.08, 0.2, 2000, 1, 0.3); tone(70 * k, 0.09, 'sine', 0.45, 0.5); },
    rocket() { hiss(0.5, 0.35, 900, 2, 3); tone(90, 0.3, 'sawtooth', 0.1, 2); },
    turret() { hiss(0.05, 0.18, 4000, 1, 0.3); },
    boom() { hiss(0.6, 0.7, 700, 1, 0.15); tone(70, 0.4, 'sine', 0.4, 0.4); },
    bigboom() { hiss(1.2, 0.9, 500, 1, 0.1); tone(50, 0.8, 'sine', 0.6, 0.4); tone(45, 0.6, 'sine', 0.7, 0.6, 0.05); }, // with a sub-bass drop
    hit() { hiss(0.08, 0.3, rand(550, 650), 4, 0.7, 0, 'bandpass'); }, // wet thud on a bug
    die() { hiss(0.25, 0.25, 1200, 4, 0.2); tone(rand(200, 300), 0.2, 'sawtooth', 0.08, 0.3); },
    hurt() { tone(160, 0.2, 'sawtooth', 0.25, 0.5); hiss(0.15, 0.2, 800); },
    beep(n) { tone(520 + (n || 0) * 80, 0.06, 'square', 0.12); },
    err() { tone(90, 0.22, 'sawtooth', 0.22, 0.9); hiss(0.18, 0.18, 1200, 2); },
    lock() { tone(880, 0.07, 'square', 0.14); tone(1320, 0.14, 'square', 0.14, 1, 0.07); },
    beacon() { tone(1500, 0.05, 'sine', 0.12); },
    ready() { tone(660, 0.08, 'square', 0.12); tone(990, 0.12, 'square', 0.12, 1, 0.08); },
    throw() { hiss(0.2, 0.2, 2500, 1, 0.3); },
    pod() { hiss(0.9, 0.4, 3000, 1, 0.1); },
    podfall() { tone(300, 1.05, 'sine', 0.1, 4.6); hiss(1.05, 0.25, 600, 2, 5); }, // rising whine as the pod falls
    podland() { hiss(0.6, 0.7, 700, 1, 0.15); tone(70, 0.4, 'sine', 0.45, 0.4); tone(900, 0.15, 'square', 0.1, 0.6, 0.04); tone(1350, 0.12, 'triangle', 0.1, 0.7, 0.07); }, // boom + metal clank
    whistle() { tone(1800, 0.8, 'sine', 0.07, 400 / 1800); }, // falling shell
    chitter(n) { const k = Math.min(4, 1 + (n / 4) | 0); for (let i = 0; i < k; i++) hiss(0.03, Math.min(0.15, 0.05 + 0.01 * n), rand(2500, 4500), 6, 1, i * 0.045, 'bandpass'); },
    roar() { tone(70, 0.6, 'sawtooth', 0.18, 0.6); hiss(0.5, 0.2, 400, 2); },
    reload() { tone(300, 0.05, 'square', 0.08); tone(420, 0.05, 'square', 0.08, 1, 0.12); },
    pickup() { tone(440, 0.08, 'triangle', 0.2); tone(660, 0.08, 'triangle', 0.2, 1, 0.08); tone(880, 0.12, 'triangle', 0.2, 1, 0.16); },
    done() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.22, 1, i * 0.1)); },
    alarm() { tone(440, 0.3, 'sawtooth', 0.15, 0.7); tone(440, 0.3, 'sawtooth', 0.15, 0.7, 0.35); },
    empty() { tone(900, 0.03, 'square', 0.08); },
    jet(dir) { // doppler scream panned across its path
      const t0 = ctx.currentTime, d = dir || 1, pn = ctx.createStereoPanner(); pn.connect(bus);
      pn.pan.setValueAtTime(-0.9 * d, t0); pn.pan.linearRampToValueAtTime(0.9 * d, t0 + 1.4);
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(180, t0); o.frequency.linearRampToValueAtTime(420, t0 + 0.6); o.frequency.linearRampToValueAtTime(140, t0 + 1.4);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.1, t0 + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.5);
      o.connect(g); g.connect(pn); o.start(t0); o.stop(t0 + 1.6);
      const s = ctx.createBufferSource(); s.buffer = noise; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.5;
      f.frequency.setValueAtTime(800, t0); f.frequency.exponentialRampToValueAtTime(3000, t0 + 0.6); f.frequency.exponentialRampToValueAtTime(600, t0 + 1.4);
      const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.0001, t0); g2.gain.exponentialRampToValueAtTime(0.5, t0 + 0.6); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.5);
      s.connect(f); f.connect(g2); g2.connect(pn); s.start(t0); s.stop(t0 + 1.6);
    },
    stim() { hiss(0.3, 0.2, 6000, 1, 0.3); tone(700, 0.3, 'sine', 0.15, 1.5); },
    acid() { hiss(0.15, 0.15, 1800, 6, 0.5); },
    upload() { tone(880, 0.05, 'sine', 0.06); },
    flame() { hiss(0.14, 0.18, 1400, 1, 0.6); },
    arc() { hiss(0.18, 0.45, 5000, 0.7, 0.4); tone(rand(300, 420), 0.16, 'sawtooth', 0.12, 2.5); },
    zap() { hiss(0.25, 0.35, 6000, 0.8, 0.3); tone(rand(900, 1400), 0.18, 'sawtooth', 0.08, 0.2); },
    shotgun() { hiss(0.12, 0.7, 1800, 1, 1, 0, 'bandpass'); hiss(0.22, 0.3, 900, 1, 0.3); tone(60, 0.14, 'sine', 0.6, 0.5); },
    dmr() { hiss(0.06, 0.6, 3000, 1.2, 1, 0, 'bandpass'); hiss(0.2, 0.22, 1400, 1, 0.3); tone(110, 0.1, 'sine', 0.5, 0.4); },
    rail() { tone(1800, 0.25, 'sawtooth', 0.15, 0.1); hiss(0.3, 0.35, 5000, 1, 0.2); },
    gl() { tone(220, 0.1, 'square', 0.15, 0.5); hiss(0.12, 0.3, 1500, 1, 0.3); },
    mortar() { tone(110, 0.25, 'sine', 0.35, 0.5); hiss(0.25, 0.3, 900, 1, 0.3); },
    laser() { tone(rand(80, 95), 0.12, 'sawtooth', 0.06); },
    mine() { tone(1200, 0.05, 'square', 0.08); },
    swing() { hiss(0.12, 0.18, 2600, 2, 0.4); },
    slash() { hiss(0.14, 0.3, 4200, 2, 0.3); tone(rand(300, 380), 0.08, 'sawtooth', 0.1, 0.4); },
    punch() { tone(110, 0.12, 'sine', 0.45, 0.5); hiss(0.08, 0.3, 900, 1, 0.5); },
    heart() { tone(55, 0.14, 'sine', 0.5, 0.7); tone(55, 0.12, 'sine', 0.38, 0.7, 0.2); },
    sting() { [196, 247, 294].forEach((f, i) => tone(f, 0.5, 'sawtooth', 0.12, 1, i * 0.12)); tone(98, 0.9, 'sine', 0.3, 1, 0.1); },
    tick() { tone(1400, 0.03, 'square', 0.08); },
    ping() { tone(rand(2400, 3200), 0.08, 'triangle', 0.08, 0.7); }, // ricochet
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.22, 1, i * 0.18)); },
    pdeath() { tone(140, 0.7, 'sawtooth', 0.3, 0.3); tone(55, 1, 'sine', 0.5, 0.5, 0.1); },
  };
  /* muffle: sweep the bus lowpass down to 600 Hz and back (big explosions); low health keeps it at 2200 Hz */
  function muffle(sec) {
    if (!ctx) return; const t = ctx.currentTime, f = lp.frequency;
    f.cancelScheduledValues(t); f.setValueAtTime(Math.max(600, f.value), t); f.exponentialRampToValueAtTime(600, t + 0.05); f.exponentialRampToValueAtTime(20000, t + sec);
    muffleUntil = t + sec;
  }
  /* music: a low drone always; a pulsing 110 Hz rhythm with a tom each bar when the fight is on; a rising line during extraction */
  const ARP = [220, 261.6, 329.6, 392, 440, 392, 329.6, 261.6];
  function update(dt, fight, extract, extractProg, lowHP) {
    if (!ctx) return;
    const now = ctx.currentTime;
    master.gain.setTargetAtTime(SAVE.sound ? 0.3 : 0, now, 0.05);
    if (now > muffleUntil) lp.frequency.setTargetAtTime(lowHP ? 2200 : 20000, now, 0.3);
    if (!mus) {
      const g = ctx.createGain(); g.gain.value = 0; g.connect(bus);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240; f.connect(g);
      for (const fr of [55, 55.6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(); }
      mus = { g, next: now + 0.1, step: 0, rhythm: 0, ext: 0 };
    }
    mus.g.gain.setTargetAtTime(0.06, now, 0.5);
    mus.rhythm += ((fight ? 1 : 0) - mus.rhythm) * Math.min(1, dt * 0.8);
    mus.ext += ((extract ? 1 : 0) - mus.ext) * Math.min(1, dt * 0.5);
    if (mus.next < now) mus.next = now + 0.05;
    while (mus.next < now + 0.12) {
      const d = mus.next - now, st = mus.step;
      if (mus.rhythm > 0.03) {
        tone(110, 0.12, 'sawtooth', 0.045 * mus.rhythm, 0.7, d);
        if (st % 8 === 0) tone(130, 0.3, 'sine', 0.25 * mus.rhythm, 0.45, d);
      }
      if (mus.ext > 0.03 && st % 2 === 0) tone(ARP[(st / 2) % 8] * Math.pow(2, (extractProg || 0) * 0.5), 0.22, 'triangle', 0.05 * mus.ext, 1, d);
      mus.next += 0.25; mus.step++;
    }
  }
  function play(name, arg) {
    if (!ctx || !SAVE.sound || !S[name]) return;
    const now = ctx.currentTime;
    if (last[name] && now - last[name] < 0.035) return;
    last[name] = now;
    try { S[name](arg); } catch (e) { if (window.__auDebug) console.warn('sound ' + name + ':', e.message); }
  }
  return { init, play, muffle, update };
})();

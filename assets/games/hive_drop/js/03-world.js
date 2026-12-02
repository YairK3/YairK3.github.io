/* ===================== world: seeded planet generation and collision ===================== */
const ROCK_CELL = 256;
const ROCK_PAD = 30; // rocks are registered in every cell their box + pad touches, so a single-cell lookup is enough for radii <= pad

function genWorld(level) {
  const rnd = mulberry32((level * 2654435761) ^ 0x5eed1234);
  const W = 3600, H = 3600;
  const pal = PALETTES[(level - 1) % PALETTES.length];
  const name = NAME_A[(rnd() * NAME_A.length) | 0] + NAME_B[(rnd() * NAME_B.length) | 0] + ' ' + NAME_C[(rnd() * NAME_C.length) | 0];
  const w = { level, W, H, pal, name, rocks: [], terminals: [], nests: [], decor: [], extract: null, start: null };

  const corners = [[500, 500], [W - 500, 500], [W - 500, H - 500], [500, H - 500]];
  const q = (rnd() * 4) | 0;
  const jitter = () => (rnd() - 0.5) * 300;
  w.start = { x: corners[q][0] + jitter(), y: corners[q][1] + jitter() };
  const e = corners[(q + 2) % 4];
  w.extract = { x: e[0] + jitter(), y: e[1] + jitter(), r: 120 };

  const keyPts = [w.start, w.extract];
  function place(minFromKeys, minFromStart, margin) {
    for (let relax = 0; relax < 6; relax++) {
      const f = 1 - relax * 0.15;
      for (let i = 0; i < 300; i++) {
        const x = margin + rnd() * (W - 2 * margin), y = margin + rnd() * (H - 2 * margin);
        if (d2(x, y, w.start.x, w.start.y) < (minFromStart * f) ** 2) continue;
        let ok = true;
        for (const k of keyPts) if (d2(x, y, k.x, k.y) < (minFromKeys * f) ** 2) { ok = false; break; }
        if (ok) { const p = { x, y }; keyPts.push(p); return p; }
      }
    }
    const p = { x: W / 2 + (rnd() - 0.5) * 400, y: H / 2 + (rnd() - 0.5) * 400 };
    keyPts.push(p); return p;
  }
  for (let i = 0; i < 3; i++) {
    const p = place(750, 700, 300);
    w.terminals.push({ x: p.x, y: p.y, r: 85, progress: 0, active: false, done: false, spawnT: 4, label: 'ABC'[i] });
  }
  const nNests = Math.min(2 + level, 8);
  for (let i = 0; i < nNests; i++) {
    const p = place(520, 800, 250);
    const hp = 650 + level * 60;
    w.nests.push({ x: p.x, y: p.y, r: 42, hp, max: hp, dead: false, spawnT: 2 + rnd() * 3, flash: 0, pulse: rnd() * TAU });
  }

  // rocks: always keep a gap of 70 between rocks so every place stays reachable
  const nRocks = 150 + level * 6;
  for (let i = 0, tries = 0; i < nRocks && tries < 5000; tries++) {
    const r = 22 + rnd() * rnd() * 80;
    const x = 60 + rnd() * (W - 120), y = 60 + rnd() * (H - 120);
    let ok = true;
    for (const k of keyPts) if (d2(x, y, k.x, k.y) < (r + 170) ** 2) { ok = false; break; }
    if (!ok) continue;
    for (const o of w.rocks) if (d2(x, y, o.x, o.y) < (r + o.r + 70) ** 2) { ok = false; break; }
    if (!ok) continue;
    const pts = 9, path = new Path2D();
    for (let k = 0; k < pts; k++) {
      const a = (k / pts) * TAU, rr = r * (0.88 + rnd() * 0.24);
      if (k === 0) path.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else path.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    path.closePath();
    w.rocks.push({ x, y, r, path, rot: rnd() * TAU });
    i++;
  }

  // decorative bits (no collision)
  for (let i = 0; i < 700; i++) {
    const t = rnd();
    w.decor.push({ x: rnd() * W, y: rnd() * H, r: t < 0.15 ? 30 + rnd() * 60 : 3 + rnd() * 8, kind: t < 0.15 ? 0 : t < 0.6 ? 1 : 2, rot: rnd() * TAU });
  }

  // rock grid
  w.gw = Math.ceil(W / ROCK_CELL); w.gh = Math.ceil(H / ROCK_CELL);
  w.grid = [];
  for (let i = 0; i < w.gw * w.gh; i++) w.grid.push([]);
  w.rocks.forEach(rk => {
    const x0 = clamp(Math.floor((rk.x - rk.r - ROCK_PAD) / ROCK_CELL), 0, w.gw - 1), x1 = clamp(Math.floor((rk.x + rk.r + ROCK_PAD) / ROCK_CELL), 0, w.gw - 1);
    const y0 = clamp(Math.floor((rk.y - rk.r - ROCK_PAD) / ROCK_CELL), 0, w.gh - 1), y1 = clamp(Math.floor((rk.y + rk.r + ROCK_PAD) / ROCK_CELL), 0, w.gh - 1);
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) w.grid[gx + gy * w.gw].push(rk);
  });
  return w;
}

function rocksAt(x, y) {
  const w = G.world;
  const gx = clamp((x / ROCK_CELL) | 0, 0, w.gw - 1), gy = clamp((y / ROCK_CELL) | 0, 0, w.gh - 1);
  return w.grid[gx + gy * w.gw];
}
/* push a circle entity out of rocks and keep it inside the world */
function pushOut(e, r) {
  const w = G.world;
  const list = rocksAt(e.x, e.y);
  for (let i = 0; i < list.length; i++) {
    const rk = list[i];
    const dx = e.x - rk.x, dy = e.y - rk.y, rr = rk.r * 0.95 + r;
    const dd = dx * dx + dy * dy;
    if (dd < rr * rr) {
      const d = Math.sqrt(dd) || 0.01;
      e.x = rk.x + (dx / d) * rr; e.y = rk.y + (dy / d) * rr;
    }
  }
  e.x = clamp(e.x, r, w.W - r); e.y = clamp(e.y, r, w.H - r);
}
function rockHit(x, y, pad) {
  const list = rocksAt(x, y);
  for (let i = 0; i < list.length; i++) {
    const rk = list[i], rr = rk.r * 0.9 + (pad || 0);
    if (d2(x, y, rk.x, rk.y) < rr * rr) return true;
  }
  return false;
}
function freeSpot(x, y, r) {
  const w = G.world;
  return x > r && y > r && x < w.W - r && y < w.H - r && !rockHit(x, y, r + 4);
}

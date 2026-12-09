// Liberty Soldier logic tests: loads the game in headless Chromium and checks pure rules and invariants
// (save repair, stratagem codes, world generation, armour, state carry-over between missions, NaN sweep).
//
//   npm i --no-save playwright && npx playwright install chromium   (once)
//   node tests/liberty_soldier/logic.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ogg': 'audio/ogg', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  if (p.includes('..')) { res.writeHead(403).end(); return; }
  if (p === '' || p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }).end(await readFile(join(ROOT, p))); } catch { res.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const URL_GAME = `http://127.0.0.1:${server.address().port}/assets/games/liberty_soldier/`;
const failures = [], errors = [];
const check = (ok, what) => { console.log((ok ? '  ok   ' : '  FAIL ') + what); if (!ok) failures.push(what); };
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', e => errors.push('page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g/.test(m.text())) errors.push('console error: ' + m.text()); });
await page.addInitScript(() => localStorage.clear());
await page.goto(URL_GAME);
await page.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 20000 });

try {
  console.log('Stratagem codes');
  check(await page.evaluate(() => { for (const a of CALLINS) for (const b of CALLINS) if (a !== b && a.code && b.code && b.code.startsWith(a.code)) return false; return true; }), 'no stratagem code is a prefix of another');

  console.log('Save repair');
  {
    const r = await page.evaluate(() => {
      const out = {};
      out.empty = sanitizeSave(null).level === 1 && sanitizeSave('x').level === 1 && sanitizeSave([]).level === 1;
      const s = sanitizeSave({ level: 1e12, best: 'a', samples: { c: -5, r: 'z' }, medals: { 3: 'gold', x: 'gold', 4: 'blue' }, ship: ['bridge', 'cannons'], order: { k: 'kills', goal: 'x', reward: 5 }, difficulty: -2, vol: 9 });
      out.level = s.level; out.best = s.best; out.samples = s.samples; out.medals = s.medals; out.ship = s.ship; out.order = s.order; out.diff = s.difficulty; out.vol = s.vol;
      const t = sanitizeSave(JSON.parse(JSON.stringify(sanitizeSave({ level: 7, best: 9, wins: 3, ship: { cannons: 2 }, medals: { 2: 'silver' } }))));
      out.roundtrip = t.level === 7 && t.best === 9 && t.wins === 3 && t.ship.cannons === 2 && t.medals[2] === 'silver';
      return out;
    });
    check(r.empty, 'null, strings and arrays give a default save');
    check(r.level === 9999 && r.best >= r.level && r.samples.c === 0 && r.samples.r === 0, 'huge levels are clamped and bad samples become 0');
    check(JSON.stringify(r.medals) === '{"3":"gold"}', 'only valid medals survive');
    check(r.ship.bridge === 2 && r.ship.cannons === 1, 'an old array ship list becomes tiers (bridge 2, others 1)');
    check(r.order === null, 'a Major Order with the wrong shape is dropped');
    check(r.diff === 0 && r.vol === 1, 'out-of-range numbers are clamped');
    check(r.roundtrip, 'a good save survives a sanitise round trip');
  }

  console.log('World generation, levels 1-40');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      for (let L = 1; L <= 40; L++) {
        G.level = L; G.diff = Object.assign({ speed: 1 }, DIFFS[2]);
        const w1 = genWorld(L), w2 = genWorld(L); G.world = w1;
        const sig = w => JSON.stringify([w.name, w.start, w.extract, w.nests.map(n => [n.x, n.y]), w.hazard, w.main]);
        if (sig(w1) !== sig(w2)) bad.push(L + ': not deterministic');
        if (!freeSpot(w1.start.x, w1.start.y, 20)) bad.push(L + ': start inside a rock');
        if (!freeSpot(w1.extract.x, w1.extract.y, 20)) bad.push(L + ': extraction inside a rock');
        if (!w1.nests.length) bad.push(L + ': no nests');
        if (w1.nests.some(n => !(n.x > 0 && n.y > 0 && n.x < w1.W && n.y < w1.H))) bad.push(L + ': nest outside the map');
        if (Math.hypot(w1.start.x - w1.extract.x, w1.start.y - w1.extract.y) < 1500) bad.push(L + ': start and extraction too close');
      }
      return bad;
    });
    check(r.length === 0, 'every map is deterministic, has free start and extraction, nests inside the map' + (r.length ? ' ' + JSON.stringify(r.slice(0, 5)) : ''));
  }

  console.log('Bug mix and armour');
  {
    const r = await page.evaluate(() => {
      const out = { mix: true, kinds: {} };
      for (const L of [1, 2, 3, 6, 12, 25, 40]) {
        G.level = L; const n = {}; for (let i = 0; i < 4000; i++) { const t = alienType(); n[t] = (n[t] || 0) + 1; }
        if (!Object.keys(n).every(t => ALIENS[t])) out.mix = false;
        if (L === 1 && (n.charger || n.spewer)) out.mix = false;
      }
      startMission(5); G.diff = Object.assign({ speed: 1 }, DIFFS[2]); G.state = 'play'; G.maxAliens = 600; G.aliens.length = 0;
      const p = G.player;
      const test = (type, pen, kx, ky, ang) => { const a = spawnAlien(type, p.x + 300, p.y, true, true); a.ang = ang; a.hp = a.maxHp = 1e6; return damageAlien(a, 10, kx, ky, true, pen); };
      out.kinds.skitterHit = test('skitter', 1, 1, 0, 0);
      out.kinds.bruteRifleFront = test('brute', 1, 1, 0, Math.PI); // hit travelling +x onto a bug facing -x: from the front
      out.kinds.bruteRocketFront = test('brute', 4, 1, 0, Math.PI);
      out.kinds.bruteRear = test('brute', 1, 1, 0, 0); // facing +x, hit travelling +x: from behind
      out.kinds.fireIgnores = test('brute', null, 1, 0, Math.PI);
      return out;
    });
    check(r.mix, 'every level only picks real bugs, and level 1 has no chargers or spewers');
    check(r.kinds.skitterHit === 'hit', 'a rifle hit on a skitter is a plain hit (' + r.kinds.skitterHit + ')');
    check(r.kinds.bruteRifleFront === 'bounce', 'a rifle bounces off a brute’s front (' + r.kinds.bruteRifleFront + ')');
    check(r.kinds.bruteRocketFront !== 'bounce', 'a rocket does not bounce off a brute (' + r.kinds.bruteRocketFront + ')');
    check(r.kinds.bruteRear === 'crit', 'a hit on a brute’s back is a weak-spot hit (' + r.kinds.bruteRear + ')');
    check(r.kinds.fireIgnores !== 'bounce', 'fire ignores armour (' + r.kinds.fireIgnores + ')');
  }

  console.log('Veteran rank');
  {
    const r = await page.evaluate(() => {
      const o = {};
      o.r1 = rankOf(0).rank; o.r2 = rankOf(xpForRank(1)).rank; o.justUnder = rankOf(xpForRank(1) - 1).rank; o.max = rankOf(1e9).rank;
      SAVE.xp = 0; SAVE.prestige = 0; o.noPerk = !hasPerk('nade') && vetPay() === 0;
      SAVE.xp = [1, 2, 3].reduce((n, r) => n + xpForRank(r), 0); o.perk = hasPerk('nade') && !hasPerk('pay1') && maxNades() === 4 + Math.min(2, moduleLvl('armory')) + 1;
      SAVE.xp = 0; startMission(2); G.kills = 20; G.result = 'win'; G.carried = { c: 1, r: 0 }; endMission();
      o.gain = G.xpGain; o.after = SAVE.xp;
      SAVE.xp = 1e9; SAVE.prestige = 2; o.pay = Math.abs(vetPay() - (0.05 + 0.1 + 0.1)) < 1e-9;
      SAVE.xp = 0; SAVE.prestige = 0;
      return o;
    });
    check(r.r1 === 1 && r.r2 === 2 && r.justUnder === 1 && r.max === 20, 'ranks climb at the XP thresholds and stop at 20');
    check(r.noPerk && r.perk, 'perks unlock at their rank (grenade at rank 3, not before)');
    check(r.gain > 0 && r.after === r.gain, 'a mission pays XP, a win with 20 kills pays ' + r.gain);
    check(r.pay, 'prestige and high-rank perks add up in the sample bonus');
  }

  console.log('Bug variants and music');
  {
    const r = await page.evaluate(() => {
      const o = {};
      startMission(2); G.maxAliens = 2000; G.aliens.length = 0;
      for (let i = 0; i < 300; i++) { spawnAlien('hunter', 100, 100, false, true); spawnAlien('skitter', 100, 100, false, true); }
      o.earlyVariants = G.aliens.filter(a => a.stalk || a.shield).length;
      startMission(10); G.maxAliens = 2000; G.aliens.length = 0;
      for (let i = 0; i < 300; i++) { spawnAlien('hunter', 100, 100, false, true); spawnAlien('skitter', 100, 100, false, true); }
      o.stalkers = G.aliens.filter(a => a.stalk).length; o.shields = G.aliens.filter(a => a.shield).length; o.badType = G.aliens.some(a => (a.stalk && a.type !== 'hunter') || (a.shield && a.type !== 'skitter'));
      const sh = G.aliens.find(a => a.shield); sh.hp = sh.max = 1e6; sh.ang = Math.PI;
      o.front = damageAlien(sh, 10, 1, 0, true, 1); o.back = damageAlien(sh, 10, -1, 0, true, 1); o.blast = damageAlien(sh, 10, 1, 0, true, 5);
      const st = G.aliens.find(a => a.stalk), p = G.player; st.x = p.x + 500; st.y = p.y; st.reveal = 0; st.burn = 0; st.slow = 0; st.stun = 0;
      o.hidden = !stalkerSeen(st); st.burn = 2; o.burning = stalkerSeen(st); st.burn = 0; st.x = p.x + 50; o.close = stalkerSeen(st); st.x = p.x + 500;
      damageAlien(st, 1, 1, 0, false, 5); o.hurt = stalkerSeen(st);
      return o;
    });
    check(r.earlyVariants === 0, 'no variants before mission 4');
    check(r.stalkers > 0 && r.shields > 0 && !r.badType, 'later missions mix in Stalkers (hunters) and Shield Skitters (' + r.stalkers + ' and ' + r.shields + ' of 300 each)');
    check(r.front === 'bounce' && r.back === 'hit' && r.blast !== 'bounce', 'a Shield Skitter bounces rifle fire from the front, not from behind, and not a blast');
    check(r.hidden && r.burning && r.close && r.hurt, 'a Stalker is hidden until it burns, comes close or is hurt');
    await page.mouse.click(300, 300);
    const au = await page.evaluate(async () => {
      AU.init(); await new Promise(r => setTimeout(r, 300)); let ok = !!AU.ctx;
      try { for (const m of [{}, { tension: 0.8 }, { boss: true }, { final: true, left: 4 }, null]) for (let i = 0; i < 20; i++) AU.update(0.05, false, false, 1, false, m); AU.play('victory'); AU.play('killtick', 5); AU.play('crit'); } catch (e) { return 'threw ' + e.message; }
      return ok ? 'ok' : 'no audio context';
    });
    check(au === 'ok', 'every music mood runs without errors (' + au + ')');
  }

  console.log('Feedback, caps and menu options');
  {
    const r = await page.evaluate(async () => {
      const o = {};
      deploy(); __g.god();
      await new Promise(res => { const t0 = performance.now(), iv = setInterval(() => { if ((G.state === 'play' && G.player.dropT <= 0 && !G.intro) || performance.now() - t0 > 15000) { clearInterval(iv); res(); } }, 100); });
      G.aliens.length = 0; G.maxAliens = 500; const p = G.player;
      G.fires.length = 0; for (let i = 0; i < 200; i++) G.fires.push({ x: 0, y: 0, r: 10, life: 9, max: 9 });
      updateCallins(0.016); o.fires = G.fires.length;
      G.fires.length = 0;
      G.stat.fire = 0.5; G.stat.gas = 0.5; G.stat.bile = 0.5; G.stat.stim = 0.5;
      const h = spawnAlien('hunter', p.x + 150, p.y, true, true); h.emerge = 0; h.stT = 0; h.atkT = 5;
      let lane = false; for (let i = 0; i < 90 && !lane; i++) { await new Promise(r => setTimeout(r, 16)); if (h.state === 1) lane = true; }
      o.lane = lane; await new Promise(r => setTimeout(r, 120)); o.statDecayed = G.stat.fire < 0.5;
      SAVE.acc.sticky = true; CM.open = false; input.onDown('Space', {}); o.open1 = CM.open; input.onUp('Space'); o.stillOpen = CM.open; input.onDown('Space', {}); o.closed = !CM.open;
      SAVE.acc.sticky = false; input.onDown('Space', {}); o.holdOpen = CM.open; input.onUp('Space'); o.holdClosed = !CM.open;
      o.sticky = sanitizeSave({ acc: { sticky: true } }).acc.sticky === true && sanitizeSave({}).acc.sticky === false;
      return o;
    });
    check(r.fires <= 80, 'the fire patch list is capped (' + r.fires + ' of 200)');
    check(r.lane, 'a hunter crouches before its leap (the warning lane is drawn from that state)');
    check(r.statDecayed, 'status washes fade out');
    check(r.open1 && r.stillOpen && r.closed, 'Toggle mode: Space opens the stratagem menu, releasing keeps it open, Space again closes it');
    check(r.holdOpen && r.holdClosed, 'Hold mode: releasing Space closes the menu');
    check(r.sticky, 'the menu option is saved and defaults to Hold');
  }

  console.log('Descants, Belfry and Undertones');
  {
    const r = await page.evaluate(() => {
      const o = {};
      const mix = L => { G.level = L; const n = {}; for (let i = 0; i < 4000; i++) { const t = alienType(); n[t] = (n[t] || 0) + 1; } return n; };
      const m2 = mix(2), m4 = mix(4), m12 = mix(12);
      o.early = !m2.flyer && !m2.burrower; o.later = m4.flyer > 0 && m4.burrower > 0 && m12.flyer / 4000 < 0.09 && m12.burrower / 4000 < 0.07;
      o.roostEarly = [1, 2].every(L => !genWorld(L).roost);
      const lv = []; for (let L = 3; L <= 30; L++) { G.level = L; const a = genWorld(L), b = genWorld(L); G.world = a; if (a.roost) lv.push(L); if (JSON.stringify(a.roost) !== JSON.stringify(b.roost)) o.notDet = true; if (a.roost && !freeSpot(a.roost.x, a.roost.y, 20)) o.inRock = true; }
      o.roostSome = lv.length > 3 && lv.length < 26;
      startMission(lv[0]); G.state = 'play'; G.diff = Object.assign({ speed: 1 }, DIFFS[2]);
      const ro = G.world.roost; o.flock = G.aliens.filter(a => a.home === ro).length;
      const hp0 = ro.hp; bulletRoost({ x: ro.x, y: ro.y - 5, vx: 1, vy: 0, dmg: 50, pen: 1, from: 0 }); o.rifle = ro.hp === hp0;
      bulletRoost({ x: ro.x, y: ro.y - 70, vx: 1, vy: 0, dmg: 50, pen: 4, from: 0 }); o.heavy = ro.hp < hp0;
      const c0 = G.carried.c; explode(ro.x, ro.y, 120, 5000, false); o.down = ro.dead && G.carried.c === c0 + 3 && G.carried.r === 1;
      const p = G.player; p.dead = false; p.dropT = 0; G.aliens.length = 0; G.maxAliens = 500;
      const f = spawnAlien('flyer', p.x + 250, p.y, true, true); f.emerge = 0; f.stT = 0; G.flyDive = 0;
      let st = 0; for (let i = 0; i < 120; i++) { buildAlienGrid(); updateAliens(1 / 60); st |= 1 << f.state; }
      o.dive = (st & 2) && (st & 4) && Number.isFinite(f.tx);
      const b = spawnAlien('burrower', p.x + 400, p.y, true, true); b.emerge = 0; buildAlienGrid();
      o.underSafe = b.under && bulletAlienAt({ pierce: false }, b.x, b.y) !== b;
      b.hp = b.max = 1000; damageAlien(b, 100, 1, 0, true, 5); o.half = Math.abs(b.hp - 950) < 1e-6;
      return o;
    });
    check(r.early && r.later, 'Descants join the mix from mission 3, Undertones from 4, both at modest weights');
    check(r.roostEarly && r.roostSome && !r.notDet && !r.inRock, 'a Belfry stands on some maps from mission 3, never before, always in the same free spot');
    check(r.flock >= 3, 'a Belfry starts with Descants circling it (' + r.flock + ')');
    check(r.rifle && r.heavy && r.down, 'only pen 3+ rounds and blasts hurt a Belfry; destroying it pays samples');
    check(r.dive, 'a Descant screeches, hovers, then dives at a marked spot');
    check(r.underSafe && r.half, 'a tunnelling Undertone ignores bullets and takes half from blasts');
  }

  console.log('Carry-over between missions');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      startMission(3); G.state = 'play';
      // dirty everything a mission can leave behind
      for (let i = 0; i < 20; i++) spawnAlien('skitter', G.player.x + 200, G.player.y, true, true);
      G.fires.push({ x: 0, y: 0, r: 40, t: 5 }); G.gas.push({ x: 0, y: 0, r: 40, t: 5 }); G.strikes.push({ x: 0, y: 0, t: 1 }); G.mines.push({ x: 0, y: 0 });
      G.carried = { c: 9, r: 3 }; G.kills = 44; G.clock = 900; G.deaths = 3; G.noise = 500; G.blastSrc = 'x'; G.hitMark = { t: 1 };
      G.player.hp = 3; G.player.pack = makePack('jump');
      startMission(4);
      const empty = ['fires', 'gas', 'strikes', 'mines', 'beacons', 'pods', 'turrets', 'booms', 'nades'];
      for (const k of empty) if (G[k].length) bad.push(k + ' not cleared (' + G[k].length + ')');
      if (G.aliens.some(a => a.aggro)) bad.push('aggro bugs kept');
      if (G.carried.c || G.carried.r) bad.push('carried samples kept');
      if (G.kills || G.clock || G.deaths) bad.push('counters kept');
      if (G.player.hp < 50) bad.push('player hp kept');
      if (G.player.pack) bad.push('pack kept');
      if (G.noise) bad.push('noise kept');
      if (G.blastSrc) bad.push('blastSrc kept');
      return bad;
    });
    check(r.length === 0, 'a new mission starts clean' + (r.length ? ' ' + JSON.stringify(r) : ''));
  }

  console.log('NaN sweep');
  {
    const r = await page.evaluate(async () => {
      deploy(); __g.god();
      await new Promise(res => { const t0 = performance.now(), iv = setInterval(() => { if (G.state === 'play' && G.player.dropT <= 0 && !G.intro) { clearInterval(iv); res(); } else if (performance.now() - t0 > 15000) { clearInterval(iv); res(); } }, 100); });
      const p = G.player; for (let i = 0; i < 40; i++) { const t = Math.random() * 6.28; spawnAlien(['skitter', 'hunter', 'spitter', 'brute', 'charger', 'spewer', 'flyer', 'burrower'][i % 8], p.x + Math.cos(t) * 320, p.y + Math.sin(t) * 320, true, true); }
      let bad = 0;
      for (let f = 0; f < 240; f++) {
        await new Promise(r => setTimeout(r, 16));
        if (![p.x, p.y, p.hp].every(Number.isFinite)) bad++;
        for (const a of G.aliens) if (![a.x, a.y, a.hp, a.vx, a.vy].every(Number.isFinite)) bad++;
      }
      return { bad, n: G.aliens.length };
    });
    check(r.bad === 0 && r.n > 0, 'positions and health stay finite through a 4 s brawl (' + JSON.stringify(r) + ')');
  }
} catch (e) {
  failures.push('crashed: ' + (e && e.message || e));
  console.log('  FAIL crashed: ' + (e && e.stack || e));
}
await browser.close(); server.close();
for (const e of new Set(errors)) { console.log('  FAIL ' + e); failures.push(e); }
console.log(failures.length ? `\n${failures.length} problem(s).` : '\nAll good.');
process.exit(failures.length ? 1 : 0);

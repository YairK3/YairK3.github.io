// Liberty Soldier online co-op test: a host and up to 3 joined players in headless Chromium, over a local PeerJS server.
//   npm i --no-save playwright peer && npx playwright install chromium   (once)
//   node tests/liberty_soldier/coop.mjs [players=4] [shotDir]
// Fails on page/console errors or when a check doesn't hold. Screenshots go to shotDir when given.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { PeerServer } = require('peer');
const N = Math.max(2, Math.min(4, +(process.argv[2] || 4))), SHOTS = process.argv[3];
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  if (p.includes('..')) { res.writeHead(403).end(); return; }
  if (p === '' || p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }).end(await readFile(join(ROOT, p))); } catch { res.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PPORT = 9100 + ((Math.random() * 800) | 0);
const peerSrv = await new Promise(r => { const s = PeerServer({ port: PPORT, path: '/', host: '127.0.0.1' }, () => r(s)); });
const URL_GAME = `http://127.0.0.1:${server.address().port}/assets/games/liberty_soldier/?peer=127.0.0.1:${PPORT}`;
const failures = [], errors = [];
const check = (ok, what) => { console.log((ok ? '  ok   ' : '  FAIL ') + what); if (!ok) failures.push(what); };
const step = async (what, pr) => { try { return await pr; } catch (e) { throw new Error(what + ': ' + e.message); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: join(SHOTS, name + '.png') }); };

async function open(i, save) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push('p' + i + ' page error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g|ERR_|WebRTC|ICE/i.test(m.text())) errors.push('p' + i + ' console error: ' + m.text()); });
  await page.addInitScript(s => { localStorage.clear(); localStorage.setItem('hive_drop_v1', JSON.stringify(s)); }, save);
  await page.goto(URL_GAME);
  await page.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 20000 });
  return page;
}
const base = { tutDone: true, level: 3, best: 3, difficulty: 1, wins: 2, samples: { c: 20, r: 2 } };
try {
  console.log('Lobby');
  const pages = [];
  pages.push(await open(0, base));
  await pages[0].evaluate(() => { setBriefTab('coop'); document.getElementById('coHost').click(); });
  await pages[0].waitForFunction(() => __net.NET.mode === 'host' && __net.NET.code, null, { timeout: 15000 });
  const code = await pages[0].evaluate(() => __net.NET.code);
  check(/^[A-Z]{4}$/.test(code), 'the host gets a 4-letter code (' + code + ')');
  const prims = ['shotgun', 'rifle', 'smg'];
  for (let i = 1; i < N; i++) {
    const pg = await open(i, Object.assign({}, base, { primary: prims[i - 1], unlocked: ['smg'] }));
    await pg.evaluate(c => { setBriefTab('coop'); document.getElementById('coJoinCode').value = c; document.getElementById('coJoin').click(); }, code);
    await pg.waitForFunction(() => __net.NET.mode === 'client', null, { timeout: 15000 });
    pages.push(pg);
  }
  await step('host sees joins', pages[0].waitForFunction(n => __net.NET.conns.filter(r => r.info).length === n - 1, N, { timeout: 10000 }));
  check(true, (N - 1) + ' players joined');
  await sleep(1200);
  check(await pages[N - 1].evaluate(() => document.getElementById('playBtn').disabled), 'a joined player cannot deploy (waits for the host)');
  await shot(pages[0], 'lobby-host'); await shot(pages[1], 'lobby-joined');

  console.log('Mission');
  await pages[0].evaluate(() => { deploy(); __g.G.players.forEach(p => { p.hp = 1e6; }); });
  for (let i = 1; i < N; i++) await pages[i].waitForFunction(() => __g.G.state === 'play' && __g.G.players && __g.G.aliens.length >= 0 && __g.G.player.dropT <= 0.01, null, { timeout: 15000 });
  check(await pages[0].evaluate(n => __g.G.players.length === n, N), 'the host simulates ' + N + ' soldiers');
  check(await pages[1].evaluate(n => __g.G.players.length === n, N), 'a joined player sees all ' + N + ' soldiers');
  // everyone walks right and shoots; the host spawns bugs ahead
  await pages[0].evaluate(() => { const p = __g.G.player; for (let i = 0; i < 8; i++) __g.spawnAlien(i < 3 ? 'brute' : 'skitter', p.x + 260 + i * 12, p.y + (i % 3) * 30 - 30, true); });
  const pos0 = await pages[1].evaluate(() => ({ x: __g.G.player.x, y: __g.G.player.y }));
  for (let i = 1; i < N; i++) { await pages[i].mouse.move(1000, 360); await pages[i].keyboard.down('KeyD'); }
  await sleep(900);
  for (let i = 1; i < N; i++) await pages[i].keyboard.up('KeyD');
  const pos1 = await pages[1].evaluate(() => ({ x: __g.G.player.x, y: __g.G.player.y }));
  check(pos1.x - pos0.x > 80, 'a joined player walks on their own screen (' + Math.round(pos1.x - pos0.x) + ' units)');
  await sleep(400);
  const hostSees = await pages[0].evaluate(() => { const q = __g.G.players[1]; return { x: q.x, y: q.y }; });
  check(Math.abs(hostSees.x - pos1.x) < 40, 'the host sees the joined player where they are (off by ' + Math.round(Math.abs(hostSees.x - pos1.x)) + ')');
  const shots0 = await pages[0].evaluate(() => __g.G.shots);
  for (let i = 1; i < N; i++) { await pages[i].mouse.move(1100, 380); await pages[i].mouse.down(); }
  await sleep(1500);
  await shot(pages[1], 'fight-joined');
  for (let i = 1; i < N; i++) await pages[i].mouse.up();
  check(await pages[0].evaluate(s => __g.G.shots > s, shots0), 'joined players fire on the host (' + (await pages[0].evaluate(s => __g.G.shots - s, shots0)) + ' shots)');
  check(await pages[1].evaluate(() => __g.G.aliens.length > 0), 'a joined player sees the bugs (' + await pages[1].evaluate(() => __g.G.aliens.length) + ')');
  // a stratagem from a joined player: reinforce code-free: use the first loadout stratagem via its arrow code
  const code1 = await pages[1].evaluate(() => __g.G.active[0].code);
  await pages[1].keyboard.down('Space');
  for (const ch of code1) { await pages[1].keyboard.press({ U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' }[ch]); await sleep(60); }
  await pages[1].keyboard.up('Space');
  await pages[1].waitForFunction(() => !!__g.CM.ready, null, { timeout: 3000 }).catch(() => {});
  check(await pages[1].evaluate(() => !!__g.CM.ready), 'a joined player types a stratagem code and holds the beacon');
  await pages[1].mouse.click(1000, 300);
  await sleep(700);
  check(await pages[0].evaluate(() => __g.G.beacons.length + __g.G.strikes.length + __g.G.pods.length + __g.G.zones.length > 0), 'their beacon lands in the host\'s game');
  await sleep(2500);
  await shot(pages[1], 'stratagem-joined'); await shot(pages[0], 'host-view');
  if (N > 2) await shot(pages[2], 'third-player');
  const kb = await pages[0].evaluate(() => { const r = __net.NET; return r.conns.map(c => c.p && c.p.fseq); });
  console.log('    fseq', kb.join(','));

  console.log('Win');
  await pages[0].evaluate(() => { __g.win(); const w = __g.G.world; __g.G.players.forEach(p => { p.x = w.extract.x + 112; p.y = w.extract.y + 14; }); __g.startExtraction ? 0 : 0; });
  await pages[0].evaluate(() => { startExtraction(); __g.G.extractT = 0.5; });
  await sleep(1500);
  await pages[1].evaluate(() => { const w = __g.G.world, p = __g.G.player; p.x = w.extract.x - 79; p.y = w.extract.y; });
  await pages[0].waitForFunction(() => __g.G.state === 'over', null, { timeout: 20000 });
  for (let i = 1; i < N; i++) await step('player ' + i + ' result screen', pages[i].waitForFunction(() => __g.G.state === 'over' && document.querySelector('.big-res.win'), null, { timeout: 10000 }));
  check(true, 'boarding wins for the whole squad');
  await sleep(2500); await shot(pages[1], 'result-joined');
  await pages[1].click('#againBtn');
  await sleep(500);
  check(await pages[1].evaluate(() => __g.G.state === 'menu' && __net.NET.mode === 'client'), 'a joined player goes back to the briefing and stays in the squad');
  await pages[0].click('#againBtn');
  await sleep(600);

  console.log('Leaving');
  await pages[N - 1].evaluate(() => document.getElementById('coLeave') ? document.getElementById('coLeave').click() : __net.netReset());
  await sleep(1500);
  check(await pages[0].evaluate(n => __net.NET.conns.length === n - 2, N), 'a player leaving frees their slot');
  await pages[0].evaluate(() => document.getElementById('coLeave').click());
  await pages[1].waitForFunction(() => __net.NET.mode === null, null, { timeout: 10000 }).catch(() => {});
  check(await pages[1].evaluate(() => __net.NET.mode === null), 'closing the lobby tells the others');
} catch (e) { failures.push('crashed: ' + (e && e.message || e)); console.log('  FAIL crashed: ' + (e && e.stack || e)); }
await browser.close(); server.close(); peerSrv.close && peerSrv.close();
for (const e of new Set(errors)) { console.log('  FAIL ' + e); failures.push(e); }
console.log(failures.length ? `\n${failures.length} problem(s).` : '\nAll good.');
process.exit(failures.length ? 1 : 0);

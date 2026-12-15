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
  function reset() { for (const k in cache) delete cache[k]; cardsHtml = null; H.trail = 100; H.trailT = 0; H.lastHp = null; H.kills = 0; H.streak = 0; H.streakT = 0; const s = $('streak'); if (s) s.className = ''; }
  const H = { set, reset, trail: 100, trailT: 0, lastHp: null, kills: 0, streak: 0, streakT: 0 };
  return H;
})();

/* objective cards: update the cards in place (matched by title) instead of rewriting the list, so a ticking timer
   doesn't restart every card's fade-in animation (that made the lower cards flash and look see-through) */
let cardsHtml = null;
function setCards(html) {
  if (html === cardsHtml) return;
  cardsHtml = html;
  const box = $('objectives'), t = document.createElement('template'); t.innerHTML = html;
  const nw = [...t.content.children], old = [...box.children], title = el => (el.querySelector('span') || el).textContent;
  if (nw.length !== old.length || nw.some((el, i) => title(el) !== title(old[i]))) { box.replaceChildren(...nw); return; }
  nw.forEach((el, i) => { const o = old[i]; if (o.className !== el.className) o.className = el.className; if (o.innerHTML !== el.innerHTML) o.innerHTML = el.innerHTML; });
}
/* ---------- icons (inline SVG, drawn for this game) ---------- */
const ARROW_SVG = '<path d="M6 .5 11.5 6.5H8.2V11.5H3.8V6.5H.5Z"/>';
function arrowsHtml(code, typed, dim) {
  let s = '';
  for (let i = 0; i < code.length; i++) {
    const on = typed && i < typed.length, nx = typed && !dim && i === typed.length;
    s += '<svg class="ar ar' + code[i] + (on ? ' hit' : '') + (nx ? ' nx' : '') + (dim ? ' dim' : '') + '" viewBox="0 0 12 12">' + ARROW_SVG + '</svg>';
  }
  return s;
}
const ICON = { // 48×48, flat two-tone: shapes fill with the category colour, class h = cream highlight; inside .ib a dark stroke under each shape cuts the gaps
  strafe: '<g transform="rotate(45 24 24) translate(24 24) scale(.98) translate(-24 -24)"><path d="M24 3l5 9v10l14 8v5l-14-3-1 7 6 4v4l-10-2-10 2v-4l6-4-1-7-14 3v-5l14-8V12z"/><path class="h" d="M24 9l2.6 5v5h-5.2v-5zM31 26l10 6v2l-10-3zM17 26l-10 6v2l10-3z"/></g><path class="h" d="M3 37l6-6 3 3-6 6zM10 44l6-6 3 3-6 6z"/>',
  precision: '<g transform="translate(-2 3) translate(24 24) scale(.9) translate(-24 -24)"><path class="h" fill-rule="evenodd" d="M15 25a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 5.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z"/><g transform="rotate(40 24 24)"><path d="M19.5 1h9v23l-4.5 10-4.5-10z"/><path d="M15.5 1h4v9zM28.5 1h4l-4 9z"/><path class="h" d="M19.5 17h9v4h-9z"/></g></g>',
  cluster: '<g transform="rotate(-45 24 24)"><path d="M17 4h14l3 6v12l-10 7-10-7V10z"/><path class="h" d="M17 10h14v4H17z"/></g><path class="h" d="M27 25l5 5-5 5-5-5zM38 23l4 4-4 4-4-4zM36 35l5 5-5 5-5-5zM24 38l4 4-4 4-4-4z"/><path d="M42 33l3 3-3 3-3-3zM31 40l2.5 2.5-2.5 2.5-2.5-2.5z"/>',
  napalm: '<path d="M24 2l6 10 5-4 5 13-1 11-5 8H14l-5-8-1-11 6-8 4 6z"/><path class="h" d="M24 17l6 9 1 7-4 5h-6l-4-5 1-7 3 3z"/><path d="M4 42h40v4H4z"/>',
  heavy: '<g transform="translate(1 2) translate(24 24) scale(.88) translate(-24 -24)"><g transform="rotate(-30 24 24)"><path d="M18 1h12v8h-12zM12 3h6v6zM30 3h6l-6 6z"/><path d="M16 10h16l3 6v14l-11 14-11-14V16z"/><path class="h" d="M13 30h22l-11 14zM13 19h22v4H13z"/></g></g>',
  barrage: '<g transform="translate(11 21) rotate(25) scale(1.25)"><path d="M-3-10h6v13l-3 6-3-6z"/><path class="h" d="M-3 2h6l-3 7z"/></g><g transform="translate(24 16) rotate(25) scale(1.25)"><path d="M-3-10h6v13l-3 6-3-6z"/><path class="h" d="M-3 2h6l-3 7z"/></g><g transform="translate(37 21) rotate(25) scale(1.25)"><path d="M-3-10h6v13l-3 6-3-6z"/><path class="h" d="M-3 2h6l-3 7z"/></g><path d="M3 42l6-4 5 2 6-5 6 4 6-4 5 3 7-2v10H3z"/>',
  laser: '<g transform="rotate(-45 35 13)"><path d="M31 9h8v8h-8zM23 11h7v4h-7zM40 11h7v4h-7z"/></g><path class="h" d="M32 15l4 3-19 22-4-3z"/><path d="M13 27l3 7 7-1-5 5 3 7-7-4-6 4 2-7-6-4 7-1z"/>',
  gas: '<path d="M10 31a8 8 0 0 1 4-14 11 11 0 0 1 20-4 9 9 0 0 1 9 15 6 6 0 0 1-4 5H13z"/><g transform="rotate(35 14 36)"><path class="h" d="M9 30h10v15H9zM11 26h6v4h-6z"/><path d="M9 35h10v3H9z"/></g><path class="h" d="M30 37l4 3-3 4-4-3zM38 37l3 2-2 3-3-2z"/>',
  stun: '<path d="M3 3h13v5H8v8H3zM45 3H32v5h8v8h5zM3 45h13v-5H8v-8H3zM45 45H32v-5h8v-8h5z"/><path class="h" d="M28 5L14 27h9l-4 17 16-24h-9l5-15z"/>',
  sentry: '<path d="M8 45l7-9h18l7 9z"/><path d="M20 28h8v9h-8z"/><g transform="rotate(-28 22 23)"><path d="M10 15h20l3 4v11H10z"/><path class="h" d="M33 17h13v3.5H33zM33 24h13v3.5H33z"/><path class="h" d="M13 18h8v4h-8z"/></g>',
  mortar: '<path d="M5 45l5-7h28l5 7z"/><path d="M13 38l6-10h4l-5 10zM35 38l-6-10h-4l5 10z"/><g transform="rotate(32 24 26)"><path d="M19 10h10v22h-10z"/><path d="M17 6h14v5H17z"/></g><g transform="translate(40 8) rotate(40)"><path class="h" d="M-3-5h6v6l-3 5-3-5z"/></g><path class="h" d="M30 13l3-3 2 2-3 3zM35 10l2-2 2 2-2 2z"/>',
  rsentry: '<path d="M8 45l7-9h18l7 9z"/><path d="M20 28h8v9h-8z"/><g transform="rotate(-28 22 23)"><path d="M8 13h24v18H8z"/><path class="h" d="M32 15h7l5 3.5-5 3.5h-7zM32 23h7l5 3.5-5 3.5h-7z"/><path class="h" d="M11 16h9v4h-9z"/></g>',
  mines: '<g transform="translate(24 25) scale(1.22) translate(-29 -30)"><path d="M19 22l10-4 10 4 4 9-4 9-10 4-10-4-4-9z"/><path class="h" d="M24 26l5-2 5 2 2 5-2 5-5 2-5-2-2-5z"/><path d="M27.5 11h3v6h-3zM16 13l2.4-2 4 5.5-2.4 2zM42 13l-2.4-2-4 5.5 2.4 2z"/></g>',
  shield: '<path fill-rule="evenodd" d="M3 38a21 21 0 0 1 42 0zM9.5 38a14.5 14.5 0 0 1 29 0z"/><path class="h" d="M7 21a20 20 0 0 1 14-12l1 5a15 15 0 0 0-10 9z"/><path class="h" d="M24 23a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM18 33h12l2 5H16z"/><path d="M2 40h44v5H2z"/>',
  mg: '<g transform="translate(24 24) scale(1.14) translate(-24 -24)"><g transform="rotate(-28 24 26)"><path d="M3 21l9-3v9l-7 2zM12 17h19v9H12zM31 19.5h13v3.5H31zM42 18h4v6.5h-4z"/><path d="M15 26h5l-2 7h-5z"/><path class="h" d="M22 26h8v9h-8zM14 13h12v3H14z"/></g><path class="h" d="M24 38h4v4h-4zM18 41h4v4h-4zM12 42h4v4h-4z"/></g>',
  rocket: '<g transform="translate(24 24) scale(1.14) translate(-24 -24)"><g transform="rotate(-40 24 24)"><path d="M3 19h29v11H3z"/><path d="M14 30h5l-2 8h-5zM20 13h6v6h-6z"/><path class="h" d="M33 19.5h6l7 5-7 5h-6z"/><path class="h" d="M6 22h4v5H6z"/></g><path class="h" d="M3 40l5-2 1 3-5 2zM8 45l3-4 2.5 2-3 4z"/></g>',
  flame: '<g transform="translate(24 24) scale(1.14) translate(-24 -24)"><g transform="rotate(-30 24 24)"><path d="M3 21h21v8H3zM24 22.5h7v5h-7z"/><path d="M8 29h6l-2 8H6z"/><path d="M6 15h11v6H6z"/></g><path class="h" d="M28 15l5-6 6-2-2 4 7-1-4 4 6 2-6 3 4 5-8-2-6 3z"/></g>',
  rail: '<g transform="translate(24 24) scale(1.14) translate(-24 -24)"><g transform="rotate(-32 24 24)"><path d="M1 21h33v8H1zM34 20h12v3H34zM34 27h12v3H34z"/><path d="M8 29h6l-2 8H6z"/><path class="h" d="M12 19h3v12h-3zM18 19h3v12h-3zM24 19h3v12h-3zM34 24h13v2H34z"/></g></g>',
  gl: '<g transform="translate(24 24) scale(1.14) translate(-24 -24)"><g transform="rotate(-25 24 24)"><path d="M3 19h26v8H3zM29 17h12v12H29z"/><path d="M6 27h5l-1 7H5z"/></g><path class="h" d="M19 23a7 7 0 1 1 0 14 7 7 0 0 1 0-14z"/><path d="M19 26a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM15 30a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM23 30a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/><path class="h" d="M41 3l4 3 1 5-4 3-5-2-1-5z"/></g>',
  arc: '<g transform="translate(24 24) scale(1.14) translate(-24 -24)"><g transform="rotate(-32 24 26)"><path d="M2 22h24v8H2zM26 20h6v12h-6z"/><path d="M7 30h6l-2 8H5z"/><path class="h" d="M14 20h3v12h-3z"/></g><path class="h" d="M32 17l8-11 2 2-5 7 7-1-9 11 4-1-5 6-3-2 3-4-6 1z"/></g>',
  jump: '<g transform="rotate(-12 24 24)"><path d="M15 4h18l3 5v22H12V9z"/><path d="M6 11h7v24H6zM35 11h7v24h-7z"/><path class="h" d="M21.5 9h5v17h-5z"/><path class="h" d="M6 37h7l-3.5 9zM35 37h7l-3.5 9z"/></g>',
  dog: '<path d="M8 12l4-4 28 28-4 4zM40 12l-4-4-28 28 4 4z"/><path class="h" d="M10 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM38 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM10 32a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM38 32a6 6 0 1 1 0 12 6 6 0 0 1 0-12z"/><path d="M20.5 16h7l4.5 4.5v7L27.5 32h-7L16 27.5v-7z"/><path class="h" d="M24 20.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z"/>',
  supplypack: '<path d="M17 3h14v6h-3V6h-8v3h-3z"/><path d="M12 9h24l4 5v29H8V14z"/><path class="h" d="M20 16h8v7h7v8h-7v7h-8v-7h-7v-8h7z"/>',
  shieldpack: '<path d="M24 2l17 6v15l-6 13-11 9-11-9-6-13V8z"/><path class="h" d="M24 9v29l-7-6-4-10V12z"/>',
  supply: '<path class="h" d="M11 12l3.5-8 3.5 8v14h-7zM20.5 9l3.5-8 3.5 8v17h-7zM30 12l3.5-8 3.5 8v14h-7z"/><path d="M3 22h42v23H3z"/><path class="h" d="M3 27h42v3.5H3z"/><path d="M14 22h3v-2h-3zM31 22h3v-2h-3z"/>',
  extract: '<path class="h" d="M24 2l17 15h-9l-8-7-8 7H7z"/><path d="M24 14l17 15h-9l-8-7-8 7H7z"/><path d="M14 35h20v4H14zM6 42h36v4H6z"/>',
  nuke: '<path d="M20.2 17.5L14 6.7A20 20 0 0 1 34 6.7L27.8 17.5A7.5 7.5 0 0 0 20.2 17.5zM31.5 24L44 24A20 20 0 0 1 34 41.3L27.8 30.5A7.5 7.5 0 0 0 31.5 24zM20.2 30.5L14 41.3A20 20 0 0 1 4 24L16.5 24A7.5 7.5 0 0 0 20.2 30.5z"/><path class="h" d="M24 19a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"/>',
  reinforce: '<path d="M5 33a17 17 0 0 1 34 0v5H5z"/><path class="h" d="M10 30h24v4H10z"/><path d="M12 40h20v5H12z"/><path class="h" d="M35 2h6v7h6v6h-6v7h-6v-7h-7V9h7z"/>',
  walker: '<path d="M10 9h17l6 6v9l-4 4H13l-5-5V12z"/><path d="M33 15h11v4.5H33zM42 13.5h4v7.5h-4z"/><path d="M11 2h13v6H11z"/><path class="h" d="M26 11h3l3.5 4H26zM13 4h9v2h-9z"/><path d="M16 27h6l-5 9h-6zM11 35l5-1 5 7h-6zM9 41h15v4.5H9z"/><path d="M24 27h5l3 8-4.5 1zM27 34.5h5l-1.5 6.5h-5zM23 41h14v4.5H23z"/>',
};
const CAT = { pack: ['#4fb4f2', 'rgba(16,52,86,.85)'], strike: ['#f04a38', 'rgba(120,24,18,.85)'], weapon: ['#4fb4f2', 'rgba(16,52,86,.85)'], defense: ['#6ee05e', 'rgba(30,62,20,.85)'], supply: ['#f0c84a', 'rgba(70,62,18,.85)'], extract: ['#ffd23c', 'rgba(90,72,10,.85)'], bonus: ['#ff9a1e', 'rgba(110,45,0,.9)'] };
function iconBox(id, cat, badge, cdFrac, cdSec) { // cdFrac: 0..1 of the cooldown left, drawn as a clockwise dark sweep
  const c = CAT[cat];
  return '<div class="ib" style="--c:' + c[0] + ';--cb:' + c[1] + '"><svg viewBox="0 0 48 48">' + ICON[id] + '</svg>' +
    (cdFrac > 0 ? '<i class="sweep" style="--p:' + cdFrac.toFixed(3) + '"></i><em class="cds">' + cdSec + '</em>' : '') +
    (badge != null ? '<b class="badge">' + badge + '</b>' : '') + '</div>';
}
const WSIL = {
  walker: '<path d="M1 4h22v12H1zM23 7h30v5H23zM52 5.5h8v8h-8zM4 16h6v3H4zM14 16h6v3h-6z"/>',
  flame: '<path d="M1 6h40v6H1zM41 7.5h10v3H41zM8 12h6l-2 7H6zM18 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/><path d="M51 9c6-6 10-4 12-1-2-1-4 0-4 1.5 2 0 3.5 2 3 4-2-2-5-2-11-4.5z"/>',
  rail: '<path d="M1 7h50v4H1zM51 8h12v2H51zM8 11h6l-2 7H6zM16 4h20v3H16z"/>',
  gl: '<path d="M1 5h34v9H1zM35 7h16v5H35zM8 14h6l-2 6H6z"/><circle cx="57" cy="9.5" r="5"/>',
  shotgun: '<path d="M1 7h30V5h4v2h27v3H35v2H22l-3 6h-5l2-6H10l-4 5H1l3-5H1z"/><path d="M38 11h12v2.5H38z"/>',
  smg: '<path d="M8 6h36v4H8zM44 7h12v2H44zM14 10h6l-1.5 8h-5zM26 10h4v7h-4zM1 7h7v2H1z"/>',
  dmr: '<path d="M1 7h44V5h4v2h13v2H44v3H30l-2.5 6h-5l1.5-6H14l-3.5 5H4l3.5-5H1zM22 2h14v3H22z"/>',
  arc: '<path d="M1 6h34v7H1zM35 7.5h8v4h-8zM8 13h6l-2 6H6zM45 9.5l4-3 3 4 4-3 3 4 3-2" stroke="currentColor" stroke-width="1.4"/>',
  rifle: '<path d="M1 7h40V5h6v2h15v3H48v2H31l-2.5 6h-5l1.5-6H15l-3.5 5H5l3.5-5H1z"/>',
  mg: '<path d="M1 6h44V4.5h17v3H46V11H33l-1.5 7.5h-6L27 11H19l-2 3h-4.5v-3H1zM20 11.5h8v4h-8z"/>',
  rocket: '<path d="M1 5.5h55l6 3.5-6 3.5H1zM17 12.5h5.5v6H17zM29 12.5h4.5v4H29z"/>',
  pistol: '<path d="M14 5h32v5H30l-1 1h-4l-2.5 8h-6l2-9h-4.5zM46 6h3v2.5h-3z"/>',
  revolver: '<path d="M22 5h28v3.5H33v3h-3l-4 8h-6l3-8.5h-1zM24 4h2v1h-2z"/><circle cx="30" cy="9" r="3.6"/>',
  mpistol: '<path d="M12 5h34v5H30l-1 1h-3v8h-5v-8h-1l-2.5 7h-5l2-8h-2.5zM46 6h4v2.5h-4z"/>',
};
Object.assign(ICON, W2_ICON, EMP_ICON, ARS_ICON); Object.assign(WSIL, W2_WSIL, ARS_WSIL); // charge cannon, tubes, autocannon, heat beam (04e-weapons2)
const SKULL = '<svg viewBox="0 0 16 16"><path fill-rule="evenodd" d="M8 1a6 6 0 0 0-6 6c0 2 1 3.4 2 4.2V14h2v-1.5h1V14h2v-1.5h1V14h2v-2.8c1-.8 2-2.2 2-4.2a6 6 0 0 0-6-6zM5.5 6.2a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2zm5 0a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z"/></svg>';
const OBJ_ICON = { // 48×48 objective glyphs in the stratagem icon style (fill = the objective colour, class h = cream highlight)
  uplink: '<path d="M21 26h6l5 19H16z"/><path d="M8 8a20 20 0 0 0 26 26z"/><path class="h" d="M12 13a14 14 0 0 0 16 16l-4 3a18 18 0 0 1-15-15z"/><path d="M22 20l4-4 3 3-4 4z"/><path class="h" d="M33 6a12 12 0 0 1 9 9l-4 1a8 8 0 0 0-6-6zM31 1a17 17 0 0 1 16 16h-3a14 14 0 0 0-13-13z"/>',
  nest: '<path d="M3 42c3-14 10-24 21-24s18 10 21 24z"/><path class="h" d="M15 42c1-7 4-12 9-12s8 5 9 12z"/><path d="M12 22l-4-9 6 6zM36 22l4-9-6 6zM24 18v-9l2 9z"/>',
  relay: '<path d="M14 9h20v34H14z"/><path d="M19 4h10v5H19z"/><path class="h" d="M26 13l-7 12h5l-2 12 8-14h-5l3-10z"/>',
  cantor: '<path d="M24 6c11 0 18 8 18 18 0 8-5 15-12 18v-6h-4v6h-4v-6h-4v6C11 39 6 32 6 24 6 14 13 6 24 6z"/><path class="h" d="M12 22l9 3-1 5-8-3zM36 22l-9 3 1 5 8-3z"/><path d="M8 10L2 2l10 5zM40 10l6-8-10 5z"/>',
  tower: '<path d="M18 45l3-30h6l3 30z"/><path d="M24 2l7 13H17z"/><path class="h" d="M21 22h6v4h-6zM20 32h8v4h-8z"/><path class="h" d="M8 12a3 3 0 1 1 0 .1zM40 9a3 3 0 1 1 0 .1zM38 22a2.5 2.5 0 1 1 0 .1zM9 25a2.5 2.5 0 1 1 0 .1z"/>',
  eggs: '<path d="M15 44c-6 0-9-4-9-10s4-14 9-14 9 8 9 14-3 10-9 10z"/><path d="M33 44c-6 0-9-4-9-10s4-14 9-14 9 8 9 14-3 10-9 10z"/><path d="M24 26c-5 0-8-4-8-9s3-13 8-13 8 8 8 13-3 9-8 9z"/><path class="h" d="M20 12c1-3 2-4 3-4l-1 6zM11 30c1-3 2-4 3-4l-1 6zM29 30c1-3 2-4 3-4l-1 6z"/>',
  post: '<path d="M20 4h8a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6h-8a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6z"/><path class="h" d="M19 10h10v3H19zM19 16h10v3H19z"/><path d="M8 20h4a12 12 0 0 0 24 0h4a16 16 0 0 1-14 16v6h7v4H15v-4h7v-6A16 16 0 0 1 8 20z"/>',
  blackbox: '<path d="M5 16h38v28H5z"/><path d="M16 8h16v8h-4v-4h-8v4h-4z"/><path class="h" d="M5 26h38v4H5z"/><path class="h" d="M20 33h8v6h-8z"/>',
  extract: '<path d="M24 2l9 12v18l6 6v6l-9-4H18l-9 4v-6l6-6V14z"/><path class="h" d="M21 16h6v6h-6z"/><path class="h" d="M20 40h8l-4 7z"/>',
  hazard: '<path d="M24 3l22 40H2z"/><path class="h" d="M21 16h6l-1 14h-4zM21 34h6v5h-6z"/>',
  order: '<path d="M24 2l6.5 14 15.5 1.7-11.6 10.4 3.3 15.3L24 35.5l-13.7 7.9 3.3-15.3L2 17.7l15.5-1.7z"/><path class="h" d="M24 9l3.8 8.5-3.8.5-3.8-.5z"/>',
  spire: '<path d="M24 2l7 30-7 8-7-8z"/><path d="M12 20l4 18-4 4-4-4zM36 20l4 18-4 4-4-4z"/><path class="h" d="M24 8l3 22-3 4z"/><path class="h" d="M6 44h36v3H6z"/>', // Coda spire
  fab: '<path d="M6 44V22l9-6v6l9-6v6l9-6v28z"/><path d="M34 44V8h7v36z"/><path class="h" d="M11 30h6v6h-6zM21 30h6v6h-6z"/><path class="h" d="M35.5 12h4v4h-4z"/>', // Tithe fabricator
  roost: '<path d="M18 46l3-24 3-20 3 20 3 24z"/><path class="h" d="M22 30h4v4h-4zM22.5 18h3v4h-3z"/><path d="M4 10c4-2 7-1 9 2 2-3 5-4 9-2-4 0-6 2-9 5-3-3-5-5-9-5zM30 20c3-2 6-1 7 2 2-3 4-3 7-2-3 0-5 2-7 4-2-2-4-4-7-4z"/>',
  samples: '<path d="M17 3h14v5h-2v11l11 20c2 4 0 6-4 6H12c-4 0-6-2-4-6l11-20V8h-2z"/><path class="h" d="M13 33h22l3 6c1 2 0 3-2 3H12c-2 0-3-1-2-3z"/>',
};
const EMBLEM = '<img class="emblem" src="logo.svg" alt="">'; // the game logo (logo.svg: stencilled armour plate)
const objIcon = k => '<svg viewBox="0 0 48 48">' + (OBJ_ICON[k] || OBJ_ICON.order) + '</svg>';
/* which glyph a HUD objective card shows, from its colour class and title */
function ocIcon(cls, text) {
  if (/\bhz\b/.test(cls)) return 'hazard';
  if (/\benv\b/.test(cls)) return envIconKey(); // 08b-daynight
  if (/\bpoi\b/.test(cls)) return poiIconKey(text); // 06d
  if (/\bcolo\b/.test(cls)) return coloIconKey(); // 04i
  { const q = qmIconKey(cls, text); if (q) return q; } // 06e: operation, Blitz, Eradication
  const t = text.toUpperCase();
  for (const [re, k] of [[/FABRICATOR|DROP/, 'fab'], [/SPIRE|RIFT/, 'spire'], [/EVACUATE|COLONIST/, 'evac'], [/HEART|SUNDER/, 'heart'], [/UPLOAD/, 'uplink'], [/NEST|BREACH|BROOD|HIVE/, t.includes('BROOD') ? 'eggs' : 'nest'], [/RELAY|CORE/, 'relay'], [/CANTOR/, 'cantor'], [/TOWER/, 'tower'], [/BLACK BOX/, 'blackbox'], [/POST/, 'post'], [/BELFRY/, 'roost'], [/EXTRACT|HERON|PAD/, 'extract'], [/ORDER/, 'order'], [/SAMPLE/, 'samples']]) if (re.test(t)) return k;
  return 'order';
}
const SMALL = {
  nade: '<svg class="sm" viewBox="0 0 16 16"><path d="M8 4.2a5.4 5.4 0 1 1 0 10.8A5.4 5.4 0 0 1 8 4.2zM6.2 1h3.6v2.6H6.2zM10.5 1.6l3 1.4-.8 1.4-2.6-1z"/></svg>',
  mag: '<svg class="sm" viewBox="0 0 16 16"><path d="M5 1h6.5v4.5L12.5 15H6L5 5.5z"/></svg>',
  stim: '<svg class="sm" viewBox="0 0 16 16"><path d="M1 6.8h9v2.4H1zM10 5.6h3v4.8h-3zM13 7.4h2.5v1.2H13zM2.6 4.6h1.4v6.8H2.6z"/></svg>',
};

/* weapon panel while piloting the walker: armour in the health bar, cannon rounds big, rockets as pips, the pilot's own health small */
function walkerHud(p, dt) {
  const wk = p.mech, hp = clamp(wk.hp / wk.maxHp * 100, 0, 100), lowA = wk.ammo <= WALKER.ammo * 0.2;
  HUD.set('slot', 'text', 'MECH');
  HUD.set('wName', 'text', 'OATHKEEPER');
  HUD.set('wSil', 'html', '<svg viewBox="0 0 64 20">' + WSIL.walker + '</svg>');
  HUD.set('roundTxt', 'html', '<b class="' + (wk.ammo === 0 ? 'empty' : lowA ? 'lowa' : '') + '">' + wk.ammo + '</b><small>/' + WALKER.ammo + '</small>');
  { let mp = ''; for (let i = 0; i < WALKER.rockets; i++) mp += '<i' + (i < wk.rockets ? ' class="on rk"' : ' class="rk"') + '></i>'; HUD.set('magPips', 'html', mp + '<span class="rkl">RKT</span>'); }
  HUD.set('ammoFill', 'width', (clamp(wk.ammo / WALKER.ammo, 0, 1) * 100).toFixed(1) + '%');
  HUD.set('ammoBar', 'cls', 'w-bar' + (lowA ? ' low' : ''));
  if (hp >= HUD.trail) { HUD.trail = hp; HUD.trailT = 0; } else { HUD.trailT += dt; if (HUD.trailT > 0.45) HUD.trail = Math.max(hp, HUD.trail - dt * 60); }
  if (hp < (HUD.lastHp == null ? hp : HUD.lastHp) - 0.5) { const el = $('hpBar'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  HUD.lastHp = hp;
  HUD.set('hpFill', 'width', hp.toFixed(1) + '%'); HUD.set('hpTrail', 'width', HUD.trail.toFixed(1) + '%'); HUD.set('shFill', 'width', '0%');
  HUD.set('hpNum', 'text', Math.ceil(wk.hp));
  HUD.set('wpn', 'cls', 'mech' + (hp < 30 ? ' low' : ''));
  HUD.set('stFill', 'width', (clamp(p.hp, 0, 100)).toFixed(1) + '%');
  HUD.set('nadeTxt', 'html', '<span>PILOT</span><small>' + Math.ceil(clamp(p.hp, 0, 100)) + '</small>');
  HUD.set('stimTxt', 'html', '');
  HUD.set('wAlt', 'html', '<span><kbd>RMB</kbd>ROCKETS</span><span><kbd>E</kbd>EXIT</span>');
  HUD.set('wPack', 'html', '');
}

let callT = 0;
function updateHUD(dt) {
  const p = G.player, w = G.world;
  // weapon panel (bottom-left): weapon, big round count, magazine pips, ammo/reload bar, health with a damage trail, stamina, kit
  if (p.mech) walkerHud(p, dt); else if (p.car) roverHud(p, dt); else { // piloting: the panel shows the walker
  const wpn = curWeapon(), d = wpn.def;
  HUD.set('slot', 'text', 'W' + (p.cur + 1));
  HUD.set('wName', 'text', d.name.toUpperCase());
  HUD.set('wSil', 'html', '<svg viewBox="0 0 64 20">' + WSIL[wpn.id] + '</svg>' + attHudTag());
  if (d.w2) w2Hud(p, wpn, d); else { // charge, heat, tubes or clips (04e-weapons2)
  const reloading = p.reloadT > 0, lowA = wpn.ammo <= d.mag * 0.25;
  HUD.set('roundTxt', 'html', reloading ? '<span class="rl">RELOADING</span>' : '<b class="' + (wpn.ammo === 0 ? 'empty' : lowA ? 'lowa' : '') + '">' + wpn.ammo + '</b><small>/' + d.mag + '</small>');
  { let mp = ''; // spare magazines as pips (a count when there are too many to draw)
    if (d.inf) mp = '<em>' + SMALL.mag + '×∞</em>';
    else if (d.maxMags <= 10) for (let i = 0; i < d.maxMags; i++) mp += '<i' + (i < wpn.mags ? ' class="on"' : '') + '></i>';
    else mp = '<em>' + SMALL.mag + '×' + wpn.mags + '</em>';
    HUD.set('magPips', 'html', mp + (wpn.mags === 0 && wpn.ammo <= d.mag * 0.25 ? '<span class="noammo">NO SPARE MAGS</span>' : ''));
  }
  const ammoF = reloading ? 1 - p.reloadT / (p.reloadMax || d.reload) : wpn.ammo / d.mag;
  HUD.set('ammoFill', 'width', (clamp(ammoF, 0, 1) * 100).toFixed(1) + '%');
  HUD.set('ammoBar', 'cls', 'w-bar' + (reloading ? ' rel' : lowA ? ' low' : ''));
  }
  { // health: the bar drops at once, a pale trail follows after a short delay
    const hp = clamp(p.hp, 0, 100);
    if (hp >= HUD.trail) { HUD.trail = hp; HUD.trailT = 0; } else { HUD.trailT += dt; if (HUD.trailT > 0.45) HUD.trail = Math.max(hp, HUD.trail - dt * 60); }
    if (hp < (HUD.lastHp == null ? hp : HUD.lastHp) - 0.5) { const el = $('hpBar'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
    HUD.lastHp = hp;
    HUD.set('hpFill', 'width', hp.toFixed(1) + '%'); HUD.set('hpTrail', 'width', HUD.trail.toFixed(1) + '%');
    HUD.set('hpNum', 'text', p.dead ? 'KIA' : Math.ceil(hp));
    const pk = p.pack, sh = pk && pk.id === 'shieldpack' ? pk.sh / pk.maxSh : 0;
    HUD.set('shFill', 'width', (sh * 100).toFixed(1) + '%');
    HUD.set('wpn', 'cls', (hp < 35 && !p.dead ? 'low' : '') + (p.healT > 0 ? ' heal' : ''));
    { const dc = injDollCls(p); if (HUD.dollCls !== dc) { HUD.dollCls = dc; $('doll').setAttribute('class', dc); } } // limb doll (an SVG: className is read-only)
  }
  HUD.set('stFill', 'width', (clamp(p.stam, 0, 1) * 100).toFixed(1) + '%');
  HUD.set('nadeTxt', 'html', SMALL.nade + '<span>' + p.nades + '</span><small>/' + maxNades() + '</small><em class="nk">' + THROWABLES[nadeId()].short + '</em>');
  { let pips = ''; for (let i = 0; i < maxStims(); i++) pips += '<i class="pip' + (i < p.stims ? ' on' : '') + '">' + SMALL.stim + '</i>'; HUD.set('stimTxt', 'html', pips); } // stims as syringe pips
  const other = p.weapons[p.cur === 2 ? p.lastMain : p.cur ? 0 : 1] || (p.cur === 2 ? p.weapons[0] : null), side = p.cur !== 2 && p.weapons[2];
  HUD.set('wAlt', 'html', (other ? '<span><kbd>Q</kbd>' + other.def.short + (other.ammo + other.mags === 0 ? ' <u>EMPTY</u>' : '') + '</span>' : '') + (side ? '<span><kbd>3</kbd>' + side.def.short + '</span>' : '') + '<span><kbd>V</kbd>' + (MELEE[SAVE.melee] || MELEE.knife).short + '</span>');
  { const pk = p.pack; HUD.set('wPack', 'html', !pk ? '' : '<svg viewBox="0 0 48 48">' + ICON[pk.id] + '</svg>' + (pk.id === 'jump' ? (pk.cd > 0 ? '<u>' + Math.ceil(pk.cd) + 's</u>' : '<kbd>X</kbd> JUMP') : pk.id === 'supplypack' ? '<kbd>X</kbd> ×' + pk.charges : pk.id === 'dog' ? 'DOG ' + pk.ammo : (pk.id === 'pavise' ? 'PAVISE ' : 'SHIELD ') + Math.round(pk.sh / pk.maxSh * 100) + '%')); }
  }

  // kill streak: kills within 2.5 s of each other chain up
  if (G.kills > (HUD.kills | 0)) { const n = G.kills - (HUD.kills | 0); HUD.streak = (HUD.streakT > 0 ? HUD.streak : 0) + n; HUD.streakT = 2.5; if (HUD.streak >= 3) { const el = $('streak'); el.innerHTML = '<b>×' + HUD.streak + '</b> KILL STREAK'; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }
  HUD.kills = G.kills;
  if (HUD.streakT > 0) { HUD.streakT -= dt; if (HUD.streakT <= 0) $('streak').classList.remove('pop'); }

  // tutorial box
  if (G.tut) {
    const st = TUT_STEPS[G.tut.i];
    HUD.set('tut', 'html', '<div class="tut-h">TUTORIAL ' + (G.tut.i + 1) + '/' + TUT_STEPS.length + '</div><div class="tut-t">' + st.text() + '</div><div class="tut-f">' + (st.info ? '<kbd>Enter</kbd> to continue' : '<span></span>') + '<button id="tutSkip">Skip</button></div>');
  }
  if (G.termPanel) {
    const P = G.termPanel;
    P.err = Math.max(0, P.err - dt);
    HUD.set('term', 'html', '<div class="term-h">' + (P.t.head || 'UPLINK ' + P.t.label) + ' · ENTER CODE</div><div class="term-c">' + arrowsHtml(P.t.code, P.input) + '</div><div class="term-f"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> / <kbd>WASD</kbd> · <kbd>Esc</kbd> close</div>');
  }
  HUD.set('bark', 'text', G.bark && G.bark.t > 0 ? '\u201C' + G.bark.text + '\u201D' : '');
  HUD.set('term', 'cls', G.termPanel ? (G.termPanel.err > 0 ? 'err' : '') : 'hidden');
  HUD.set('tut', 'cls', !G.tut ? 'hidden' : TUT_STEPS[G.tut.i].big ? 'big' : '');

  // mission info (top right, under the minimap) and objective cards
  const lim = missionLimit(), left = Math.max(0, lim - (G.clock || 0)); // destroyer countdown (shorter on Blitz and Eradication maps)
  HUD.set('mission', 'html', '<b>' + w.name.toUpperCase() + '</b> · M' + G.level + ' · ' + w.pal.name.toUpperCase() + ' · <b class="fac" style="color:' + facInfo(w.faction).col + '">' + facInfo(w.faction).short + '</b>' +
    '<span class="' + (G.departed || left < 180 ? 'late' : '') + '"><small>DESTROYER</small>' + (G.departed ? 'LEFT ORBIT' : fmtTime(Math.ceil(left))) + '</span>' +
    '<i class="tbar"><u style="width:' + (left / lim * 100).toFixed(1) + '%"></u></i>' +
    '<em>' + SKULL + G.kills + (G.lives != null ? ' <svg viewBox="0 0 48 48">' + ICON.reinforce + '</svg>' + G.lives : '') + '</em>');
  const done = doneCount(), nl = nestsLeft();
  let obj = '';
  // a card: diamond, text, count, optional sub line and progress bar (0..1)
  const card = (cls, text, cnt, sub, f) => '<div class="oc ' + cls + '">' + objIcon(ocIcon(cls, text)) + '<span>' + text + '</span>' + (cnt ? '<b>' + cnt + '</b>' : '') + (sub ? '<small>' + sub + '</small>' : '') + (f != null ? '<q><u style="width:' + (clamp(f, 0, 1) * 100).toFixed(1) + '%"></u></q>' : '') + '</div>';
  const pips = (n, of) => { let h = '<span class="opips">'; for (let i = 0; i < of; i++) h += '<i' + (i < n ? ' class="on"' : '') + '></i>'; return h + '</span>'; };
  if (G.phase === 'obj') {
    obj += mainCards(card, pips);
    obj += card('o' + (nl === 0 ? ' ok' : '') + (w.nestFree ? ' opt' : ''), 'DESTROY ' + nestWord(w, 2).toUpperCase(), (w.nests.length - nl) + '/' + w.nests.length, w.nests.length <= 8 ? pips(w.nests.length - nl, w.nests.length) : '');
    if (w.optional === 'tower') obj += card('o opt' + (G.optDone ? ' ok' : ''), 'SPORE TOWER', G.optDone ? '✔' : '', '');
    else if (w.blackbox) obj += card('y opt' + (G.optDone ? ' ok' : ''), 'BLACK BOX', G.optDone ? '✔' : w.blackbox.carried ? 'CARRYING' : '', '');
    else obj += extraOptCard(card);
    obj += roostCard(card);
    obj += coloCard(card); // 04i
    obj += poiCard(card); // 06d: shell carry, mast, wreck
  } else if (G.result === 'win') obj += card('y ok', 'EXTRACTED', '');
  else if (G.shuttle && G.shuttle.state === 'wait') obj += card('y act', 'BOARD THE HERON', '', 'Stand on the ramp', G.shuttle.board || 0);
  else if (G.shuttle) obj += card('y act', 'HOLD THE PAD', '', 'The Heron is landing');
  else if (G.extractT >= 0) obj += card('y act', 'HOLD THE PAD', fmtTime(G.extractT + 0.99), '', 1 - G.extractT / (G.extractMax || 60));
  else obj += card('y', 'EXTRACT', '', 'Pad terminal · <span class="code">' + arrowsHtml('ULDRU') + '</span>');
  if (SAVE.order && !G.tut && !isRookie()) { const o = SAVE.order, n = Math.min(o.goal, o.prog + (G.ord || 0)); obj += card('mo', 'MAJOR ORDER', n + '/' + o.goal, '', n / o.goal); }
  if (G.hz) { const hz = HAZARDS[G.hz.k], hx = typeof hazardNote === 'function' ? hazardNote(G.hz) : null, hn = hx ? hx.t : G.hz.on > 0 ? 'Storm: ' + Math.ceil(G.hz.on) + ' s' : G.hz.quake > 0 ? 'Quake!' : ''; obj += card('hz' + ((hx ? hx.act : G.hz.on > 0 || G.hz.quake > 0) ? ' act' : ''), hz.name.toUpperCase(), '', hn); } // acid rain, fire whirls, geysers: hazardNote (06e)
  obj += envCard(card); // time of day and weather (08b-daynight)
  if (G.carried.c + G.carried.r > 0 || G.sampleDrops.length) obj += card('g', 'SAMPLES', G.carried.c + (G.carried.r ? ' · ' + G.carried.r + ' rare' : ''), G.sampleDrops.length ? 'Recover dropped samples' : '');
  if ((G.breachBanner || 0) > 0) obj = card('o act', G.breachName || 'BUG BREACH', '') + obj;
  setCards(obj);
  drawCompass();

  // messages
  if (G.msgDirty) {
    G.msgDirty = false;
    const box = $('msg'), live = G.msgs || [];
    for (const el of [...box.children]) if (!el.classList.contains('out') && !live.includes(el._m)) { el.classList.add('out'); setTimeout(() => el.remove(), 320); }
    for (const m of live) if (!m.el || !m.el.isConnected) { const el = document.createElement('div'); el.style.color = m.color; el.innerHTML = m.text; el._m = m; m.el = el; box.appendChild(el); }
  }

  // stratagem panel (top-left, throttled)
  callT -= dt;
  if (callT <= 0 || CM.open !== HUD.lastOpen || CM.input !== HUD.lastInput || CM.ready !== HUD.lastReady) {
    callT = 0.12; HUD.lastOpen = CM.open; HUD.lastInput = CM.input; HUD.lastReady = CM.ready;
    const typing = CM.open && CM.input;
    let reinf = G.lives > 0 ? 'Ready' : 'None left';
    if (!G.departed && G.lives < G.maxLives && !G.tut) reinf += ' · +1 in ' + fmtTime(Math.ceil(reinforceTime() - (G.reinfT || 0)));
    if (p.dead && G.result == null) reinf = 'Inbound ' + Math.max(0, Math.ceil(p.respawnT)) + 's';
    let h = '<div class="ci info' + (CM.open ? ' off' : '') + '">' + iconBox('reinforce', 'supply', G.lives) + '<div class="tx"><div class="nm">Reinforce</div><div class="sq">' + reinf + '</div></div></div>';
    for (const c of G.active) {
      if (!callinVisible(c)) continue;
      const cd = G.cd[c.id] || 0, rdy = callinReady(c);
      const match = typing && rdy && c.code.startsWith(CM.input);
      const isReady = CM.ready === c;
      let sq;
      if (isReady) sq = '<span class="go">Click to throw · RMB cancels</span>';
      else if (jammed() && c.kind !== 'extract') sq = '<span class="cdt">JAMMED</span>';
      else if (c.uses && usesLeft(c) <= 0) sq = '<span class="cdt">Used up</span>';
      else if (c.falcon && G.falcon.re[c.id]) sq = '<span class="cdt">' + fmtTime(cd + 0.99) + '</span> ' + arrowsHtml(c.code, '', true);
      else if (cd > 0) sq = '<span class="cdt">' + fmtTime(cd + 0.99) + '</span> ' + arrowsHtml(c.code, '', true);
      else if (!rdy && c.kind === 'extract') sq = '<span class="cdt">Go to the pad terminal</span>';
      else sq = arrowsHtml(c.code, match ? CM.input : '', false);
      const cls = (CM.flashT > 0 && CM.flashId === c.id ? ' flash' : '') + (rdy ? '' : ' cd') + (!rdy && cd <= 0 ? ' na' : '') + (jammed() && c.kind !== 'extract' ? ' jam' : '') + ((typing && !match) || (CM.ready && !isReady) ? ' off' : '') + (match ? ' on' : '') + (isReady ? ' rdy' : '');
      const fr = c.falcon && G.falcon.re[c.id], cdMax = fr ? falconRearm() : c.falcon ? 2 : callinCd(c), cdv = cd;
      h += '<div class="ci' + cls + '">' + iconBox(c.icon, c.cat, c.bonus ? G.bonus[c.id] : c.falcon ? (G.falcon.uses[c.id] || 0) : c.uses ? usesLeft(c) : null, cdv > 0 && cdMax > 0 ? cdv / cdMax : 0, Math.ceil(cdv)) + '<div class="tx"><div class="nm">' + c.name + '</div><div class="sq">' + sq + '</div></div></div>';
    }
    HUD.set('callins', 'html', h);
    HUD.set('strat', 'cls', (CM.open || CM.ready ? 'open' : '') + (CM.err > 0 ? ' err' : '')); // collapsed to icons unless Space is held
  }
  HUD.set('callHint', 'html', CM.open ? '<kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> / <kbd>WASD</kbd>' + (CM.via === 'arrows' && CM.input ? ' · WASD moves' : '') : '');
  // center banner
  let c = '';
  if (p.dead && G.result == null) c = 'REINFORCING IN ' + Math.max(0, Math.ceil(p.respawnT));
  else if (G.oob) c = 'LEAVING MISSION AREA ' + Math.ceil(G.oobT);
  else if (G.extractT >= 0) c = 'HERON INBOUND ' + fmtTime(G.extractT + 0.99);
  HUD.set('center', 'text', c);

  $('hud').classList.toggle('map', !!keys.Tab);
  miniT -= dt;
  if (miniT <= 0) { miniT = 0.1; drawMinimap(); }
}
/* compass strip: heading follows your aim; diamonds for objectives with distances */
const compassCv = $('compass'), cctx = compassCv.getContext('2d');
HUD_DPR = 0; hudDpr(); // size the compass now that it exists
const COMPASS_LBL = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
function wrapAng(a) { return ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; }
const CMP_MARKS = [];
function drawCompass() {
  const W = 420, H = 46, p = G.player, w = G.world, head = p.ang + Math.PI / 2, span = Math.PI / 2;
  const px = rel => W / 2 + rel / span * (W / 2 - 14);
  cctx.setTransform(HUD_DPR, 0, 0, HUD_DPR, 0, 0);
  cctx.clearRect(0, 0, W, H);
  cctx.textAlign = 'center';
  const lbl = compassMarks(p, w, head, span, px); // which marks get a distance label: the heading text under them is skipped
  for (let d = 0; d < 360; d += 5) { // ticks every 5°, labels every 45°, numbers every 15°
    const rel = wrapAng(d * Math.PI / 180 - head); if (Math.abs(rel) > span) continue;
    const x = px(rel), major = d % 45 === 0, mid = d % 15 === 0, fade = 1 - Math.abs(rel) / span * 0.75;
    const h = major ? 10 : mid ? 6 : 3;
    cctx.fillStyle = 'rgba(232,236,241,' + (major ? 0.9 : mid ? 0.5 : 0.28) * fade + ')'; cctx.fillRect(x - 0.5, H - h, 1, h);
    const under = lbl.some(m => Math.abs(m.sx - x) < 16);
    if (under) { /* a distance label sits here */ }
    else if (major) { cctx.font = '700 14px "Barlow Condensed", sans-serif'; cctx.fillStyle = d === 0 ? 'rgba(255,90,60,' + fade + ')' : 'rgba(240,243,246,' + fade + ')'; cctx.fillText(COMPASS_LBL[d / 45], x, H - 13); }
    else if (mid && Math.abs(rel) > 0.12) { cctx.font = '600 10px "Barlow Condensed", sans-serif'; cctx.fillStyle = 'rgba(200,208,218,' + 0.55 * fade + ')'; cctx.fillText(d, x, H - 13); }
  }
  for (const m of CMP_MARKS) {
    const isNear = m.near;
    cctx.globalAlpha = m.off ? 0.4 : 1; cctx.fillStyle = m.col;
    const s = isNear ? 6 : 4.5, y0 = 9;
    cctx.beginPath(); cctx.moveTo(m.sx, y0 - s); cctx.lineTo(m.sx + s, y0); cctx.lineTo(m.sx, y0 + s); cctx.lineTo(m.sx - s, y0); cctx.closePath();
    cctx.strokeStyle = 'rgba(0,0,0,.6)'; cctx.lineWidth = 2; cctx.stroke(); cctx.fill();
    if (m.lbl) {
      cctx.font = (isNear ? '700 12px' : '600 10px') + ' "Barlow Condensed", sans-serif';
      cctx.fillStyle = isNear ? '#fff' : 'rgba(220,226,232,.8)'; cctx.fillText(Math.round(m.dist / 10) + 'm', m.sx, 28);
    }
  }
  cctx.globalAlpha = 1;
  // centre: heading pointer
  cctx.fillStyle = '#ffd23c'; cctx.beginPath(); cctx.moveTo(W / 2 - 6, H); cctx.lineTo(W / 2 + 6, H); cctx.lineTo(W / 2, H - 7); cctx.closePath(); cctx.fill();
}
/* objective marks: sorted left to right; a distance label only where it has room (and the nearest one always). Returns the labelled marks. */
function compassMarks(p, w, head, span, px) {
  CMP_MARKS.length = 0;
  const add = (x, y, col, pri) => { const rel = wrapAng(Math.atan2(x - p.x, -(y - p.y)) - head); CMP_MARKS.push({ rel, sx: px(clamp(rel, -span, span)), off: Math.abs(rel) > span, col, dist: Math.hypot(x - p.x, y - p.y), pri }); };
  if (G.phase === 'obj') { for (const t of w.terminals) if (!t.done) add(t.x, t.y, '#4fc3ff', 2); for (const n of w.nests) if (!n.dead) add(n.x, n.y, '#ff9a3a', w.main === 'blitz' ? 2 : 1); }
  add(w.extract.x, w.extract.y, G.phase === 'exfil' ? '#ffd23c' : 'rgba(255,210,60,.45)', G.phase === 'exfil' ? 3 : 0);
  if (w.tower && !w.tower.dead) add(w.tower.x, w.tower.y, '#ff6a3a', 1);
  if (w.blackbox && !w.blackbox.delivered && !w.blackbox.carried) add(w.blackbox.x, w.blackbox.y, 'rgba(255,210,60,.8)', 1);
  for (const q of objPoints()) add(q[0], q[1], q[2], q[4]);
  poiCompass(add); // 06d: found sites
  for (const sd of G.sampleDrops) add(sd.x, sd.y, '#7dff8a', 1);
  let near = null; for (const m of CMP_MARKS) if (m.pri > 0 && (!near || m.dist < near.dist)) near = m;
  CMP_MARKS.sort((a, b) => a.sx - b.sx);
  const taken = near && !near.off ? [near.sx] : [], out = [];
  for (const m of CMP_MARKS) {
    m.near = m === near; m.lbl = false;
    if (!m.off && (m.near || taken.every(x => Math.abs(x - m.sx) > 34))) { if (!m.near) taken.push(m.sx); m.lbl = true; out.push(m); }
  }
  return out;
}
function fmtTime(t) { const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + (s < 10 ? '0' : '') + s; }

/* ---------- screens ---------- */
function showScreen(html, cls, bg) { MTIP.hide(); const s = $('screen'); s.innerHTML = '<div class="panel ' + (cls || '') + '">' + html + '</div>'; s.className = bg || ''; s.scrollTop = 0; }
function hideScreen() { $('screen').classList.add('hidden'); }
function codesTable(list) {
  return '<div class="codes">' + list.map(c => '<div>' + iconBox(c.icon, c.cat) + '<span>' + c.name + '</span><span class="code">' + arrowsHtml(c.code) + '</span></div>').join('') + '</div>';
}
/* loadout picker on the briefing screen: pick up to MAX_LOADOUT stratagems */
const CAT_NAME = { strike: 'Strikes', defense: 'Defenses', weapon: 'Support weapons', pack: 'Backpacks', supply: 'Supply' };
function isUnlocked(id) {
  if (!SAVE.unlocked) SAVE.unlocked = START_UNLOCKED.concat((SAVE.loadout || []).filter(x => !START_UNLOCKED.includes(x))); // old saves keep what they had equipped
  return SAVE.unlocked.includes(id) || !UNLOCK_COST[id];
}
function loadoutHtml() {
  const sel = SAVE.loadout;
  let h = '<div class="lo-head"><h3>Choose your stratagems</h3><span class="lo-samples"><i class="smp"></i>' + SAVE.samples.c + ' <i class="smp r"></i>' + SAVE.samples.r + '</span><span class="lo-count' + (sel.length === MAX_LOADOUT ? ' full' : '') + '">' + sel.length + '/' + MAX_LOADOUT + '</span></div>';
  h += '<div class="lo-slots">';
  for (let i = 0; i < MAX_LOADOUT; i++) { const c = CALLIN_BY_ID[sel[i]]; h += c ? '<button class="lo-slot" data-id="' + c.id + '" title="Remove">' + iconBox(c.icon, c.cat) + '</button>' : '<div class="lo-slot empty"></div>'; }
  h += '</div>';
  for (const cat of Object.keys(CAT_NAME)) {
    h += '<div class="lo-cat">' + CAT_NAME[cat] + '</div><div class="lo-grid">';
    for (const c of CALLINS) {
      if (c.cat !== cat) continue;
      if (c.bonus || c.kind === 'extract') continue;
      const on = sel.includes(c.id), locked = !isUnlocked(c.id), blocked = !on && sel.length >= MAX_LOADOUT;
      const cost = UNLOCK_COST[c.id];
      h += '<button class="lo-card' + (on ? ' on' : '') + (blocked ? ' blocked' : '') + (locked ? ' locked' : '') + '" data-id="' + c.id + '" aria-label="' + c.name + '">' + iconBox(c.icon, c.cat) + '<span class="lo-nm">' + (locked ? '🔒 ' + cost.c + '<i class="smp"></i>' + (cost.r ? cost.r + '<i class="smp r"></i>' : '') : c.name) + '</span>' + (on ? '<i class="lo-n">' + (sel.indexOf(c.id) + 1) + '</i>' : '') + '</button>';
    }
    h += '</div>';
  }
  h += '<div id="lo-tip" class="hidden"></div>';
  return h;
}
function briefCdMul() { return DIFFS[clamp(SAVE.difficulty | 0, 0, DIFFS.length - 1)].cd / ((G.diff && G.diff.cd) || 1); } // the slider may differ from the running mission
function bindLoadout() {
  const box = $('loadout');
  box.innerHTML = loadoutHtml();
  $('playBtn').disabled = SAVE.loadout.length === 0;
  { const ss = document.querySelector('#ship .lo-samples'); if (ss) ss.innerHTML = '<i class="smp"></i>' + SAVE.samples.c + ' <i class="smp r"></i>' + SAVE.samples.r; } // keep the ship panel's sample count in step
  { const bs = $('bfSlots'), bm = $('bfSamples'); // the sticky deploy bar mirrors your picks and samples
    if (bs) bs.innerHTML = SAVE.loadout.map(id => { const c = CALLIN_BY_ID[id]; return c ? iconBox(c.icon, c.cat) : ''; }).join('') || '<small>No stratagems picked</small>';
    if (bm) bm.innerHTML = '<i class="smp"></i>' + SAVE.samples.c + ' <i class="smp r"></i>' + SAVE.samples.r;
    const bk = $('bankSamples'); if (bk) bk.innerHTML = '<i class="smp"></i>' + SAVE.samples.c + ' <i class="smp r"></i>' + SAVE.samples.r;
    const lc = $('loCount'); if (lc) { lc.textContent = SAVE.loadout.length + '/' + MAX_LOADOUT; lc.className = SAVE.loadout.length === MAX_LOADOUT ? 'full' : ''; } }
  box.onmouseover = e => { // tooltip: name, code, what it does, cooldown
    const b = e.target.closest('.lo-card'), tip = $('lo-tip'); if (!b) { tip.classList.add('hidden'); return; }
    const c = CALLIN_BY_ID[b.dataset.id];
    const cost = UNLOCK_COST[c.id], locked = !isUnlocked(c.id);
    tip.innerHTML = '<b>' + c.name + '</b><span class="code">' + arrowsHtml(c.code) + '</span><small>' + c.desc + '</small><small>' + (c.falcon ? 'Falcon-1: ' + falconMax(c) + ' uses, then a ' + Math.round(falconRearm() * briefCdMul()) + ' s rearm' : (c.uses ? c.uses + ' per mission, ' : '') + Math.round(callinCd(c) * briefCdMul()) + ' s cooldown') + '</small>' + (locked ? '<small class="lk">Locked · click to unlock for ' + cost.c + ' samples' + (cost.r ? ' + ' + cost.r + ' rare' : '') + '</small>' : '') + (c.pod && WEAPONS[c.pod] ? weaponPreviewHtml(c.pod, false) : '');
    tip.classList.remove('hidden');
    // fixed to the window, so it never changes the tab's scroll height (that made the cards jump under the cursor); below the card, or above it when there's no room
    const r = b.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    tip.style.left = clamp(r.left, 8, innerWidth - tw - 8) + 'px';
    tip.style.top = (r.bottom + 6 + th <= innerHeight - 8 ? r.bottom + 6 : Math.max(8, r.top - 6 - th)) + 'px';
  };
  box.onmouseleave = () => $('lo-tip').classList.add('hidden');
  { const tab = box.closest('.br-tab'); if (tab) tab.onscroll = () => $('lo-tip').classList.add('hidden'); } // a fixed tooltip would drift off its card while scrolling
  box.onclick = e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const id = b.dataset.id, sel = SAVE.loadout, i = sel.indexOf(id);
    if (!isUnlocked(id)) { // requisition: spend samples
      const cost = UNLOCK_COST[id];
      if (SAVE.samples.c >= cost.c && SAVE.samples.r >= cost.r) { SAVE.samples.c -= cost.c; SAVE.samples.r -= cost.r; SAVE.unlocked.push(id); saveGame(); AU.init(); AU.play('pickup'); bindLoadout(); }
      else { AU.init(); AU.play('err'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
      return;
    }
    if (i >= 0) sel.splice(i, 1);
    else if (sel.length < MAX_LOADOUT) sel.push(id);
    else { box.querySelector('.lo-count').classList.remove('shake'); void box.offsetWidth; box.querySelector('.lo-count').classList.add('shake'); AU.init(); AU.play('err'); return; }
    AU.init(); AU.play('beep', sel.length);
    saveGame(); buildActive(); bindLoadout();
  };
}
function controlsHtml() { // grouped key cards: Move, Fight, Stratagems & more
  const k = (...keys) => keys.map(x => '<kbd>' + x + '</kbd>').join('');
  const grp = (t, rows) => '<div class="ctl-g"><h4>' + t + '</h4>' + rows.map(([keys, what]) => '<div><span>' + keys + '</span><em>' + what + '</em></div>').join('') + '</div>';
  return '<div class="ctrls">' +
    grp('Move', [[k('W', 'A', 'S', 'D'), 'Move'], [k('Shift'), 'Sprint'], [k('C'), 'Dive'], [k('Tab'), 'Map (hold)']]) +
    grp('Fight', [[k('Mouse'), 'Aim'], [k('Click'), 'Shoot'], [k('R'), 'Reload'], [k('G'), 'Grenade'], [k('V'), 'Melee'], [k('1', '2') + ' ' + k('Q'), 'Switch weapon'], [k('3'), 'Sidearm']]) +
    grp('Stratagems & more', [[k('Space') + ' + ' + k('↑', '↓', '←', '→'), 'Call stratagem'], [k('E'), 'Use'], [k('F'), 'Stim (heal)'], [k('X'), 'Backpack'], [k('Z'), 'Ping (mark / tag)'], [k('Esc'), 'Pause']]) +
  '</div>';
}
/* menu tooltips: any element with data-tip shows it in one floating box (fixed, so it never moves the layout); '&#10;' breaks lines */
const MTIP = (() => {
  const el = document.createElement('div'); el.id = 'mtip'; el.className = 'hidden'; document.body.appendChild(el);
  let cur = null;
  const hide = () => { cur = null; el.classList.add('hidden'); };
  addEventListener('mouseover', e => {
    const t = e.target.closest && e.target.closest('#screen [data-tip]');
    if (!t || !t.dataset.tip) { if (cur) hide(); return; }
    if (t === cur) return;
    cur = t; el.textContent = t.dataset.tip; el.classList.remove('hidden');
    const r = t.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8) + 'px';
    el.style.top = (r.bottom + 8 + h <= innerHeight - 8 ? r.bottom + 8 : Math.max(8, r.top - 8 - h)) + 'px';
  });
  addEventListener('scroll', hide, true); addEventListener('mousedown', hide, true);
  return { hide };
})();
const BRIEF_TABS = [['mission', 'Mission'], ['war', 'War'], ['loadout', 'Loadout'], ['ship', 'Ship'], ['controls', 'Controls'], ['settings', 'Settings']];
const missionLevel = () => (G.daily ? dailyLevel(dayKey()) : SAVE.level); // the mission that Deploy starts
function setBriefTab(id) {
  G.briefTab = id;
  for (const b of document.querySelectorAll('.br-tabs button')) b.classList.toggle('on', b.dataset.tab === id);
  for (const t of document.querySelectorAll('.br-tab')) t.classList.toggle('hidden', t.dataset.tab !== id);
  const tip = $('lo-tip'); if (tip) tip.classList.add('hidden');
  if (id === 'loadout') lockPrimPrev();
}
/* the weapon preview keeps one height for every primary, so hovering a longer one doesn't push the panel */
function lockPrimPrev() {
  const box = $('primPrev'); if (!box || !box.offsetParent) return;
  const keep = box.innerHTML; box.style.minHeight = '';
  let h = 0;
  for (const k of PRIMARIES) { box.innerHTML = primPrevHtml(k); h = Math.max(h, box.offsetHeight); }
  box.innerHTML = keep; box.style.minHeight = h + 'px';
  const cv = box.querySelector('.wp-cv'); if (cv) startWeaponDemo(cv, box.dataset.id || primaryId());
}
addEventListener('resize', () => { if (G.state === 'menu') lockPrimPrev(); });
/* a brand-new player: no Major Order, ship modules or campaign restart to read through (briefing and HUD alike) */
function isRookie() { return !SAVE.wins && (SAVE.best || 1) <= 1 && !(SAVE.samples && (SAVE.samples.c || SAVE.samples.r)); }
function showStart() {
  const rookie = isRookie();
  G.state = 'menu';
  if (typeof warValidate === 'function' && warValidate()) startMission(SAVE.level); // the picked mission must be a reachable planet of this sector
  const w = G.world, med = !G.daily && SAVE.medals && SAVE.medals[SAVE.level];
  if (!G.briefTab) G.briefTab = 'mission';
  const objRow = (cls, icon, title, tip, tag) => '<div class="br-obj ' + cls + '" data-tip="' + tip + '"><i>' + objIcon(icon) + '</i><b>' + title + '</b>' + (tag ? '<em>' + tag + '</em>' : '') + '</div>';
  showScreen(
    '<div class="br-head">' +
      '<div class="br-logo">' + EMBLEM + '<div><div class="ship">' + SHIP_NAME.toUpperCase() + ' · LIBERTY COMMAND</div><h1>LIBERTY <span>SOLDIER</span></h1></div></div>' +
      '<div class="br-bank"><span class="lo-samples" id="bankSamples" data-tip="Sample bank: common and rare samples to spend on unlocks and ship modules."></span><span class="br-stats"><span class="vet" data-tip="Veteran rank. Details on the Settings tab.">★ ' + (SAVE.prestige ? 'P' + SAVE.prestige + ' · ' : '') + 'R' + vetRank() + '</span><span data-tip="Missions won">🏆 ' + SAVE.wins + '</span><span data-tip="Bugs killed">' + SKULL + ' ' + SAVE.kills + '</span></span></div>' +
    '</div>' +
    '<div class="war">' +
      '<div class="war-l">' +
        '<canvas id="planet" width="240" height="240"></canvas>' +
        '<div class="pl-name">' + w.name.toUpperCase() + '</div>' +
        '<div class="pl-biome">' + w.pal.name + (w.hazard ? ' · <b style="color:' + HAZARDS[w.hazard].col + '">⚠ ' + HAZARDS[w.hazard].name + '</b>' : '') + envTag(w) + '</div>' +
        '<div class="msel-row"><button class="msel" id="mPrev" title="Previous mission"' + (!G.daily && SAVE.level > 1 ? '' : ' disabled') + '>◀</button><span>' + (G.daily ? 'DAILY OP' : 'MISSION ' + SAVE.level) + '</span>' +
          '<button class="msel" id="mNext" title="Next mission"' + (!G.daily && SAVE.level < SAVE.best ? '' : ' disabled') + '>▶</button></div>' +
        dailyHtml() + (med ? '<div><span class="mmed ' + med + '" title="Best medal on this mission">' + med.toUpperCase() + ' MEDAL</span></div>' : '') +
        (typeof warColHtml === 'function' ? warColHtml() : '') +
        '<div class="lib"><span>Sector ' + (SAVE.sector || 1) + '</span><div class="lib-bar"><i style="width:' + (SAVE.lib || 0) + '%"></i></div><b>' + (SAVE.lib || 0) + '%</b></div>' +
        '<p class="slogan">\u201C' + SLOGANS[(Math.random() * SLOGANS.length) | 0] + '\u201D</p>' +
      '</div>' +
      '<div class="war-r">' +
        '<nav class="br-tabs">' + BRIEF_TABS.map(([id, n], i) => '<button data-tab="' + id + '"><em>' + (i + 1) + '</em>' + n + (id === 'ship' ? '<b id="shipCount"></b>' : id === 'loadout' ? '<b id="loCount"></b>' : '') + '</button>').join('') + '</nav>' +
        '<section class="br-tab" data-tab="mission">' + (typeof warAlertHtml === 'function' ? warAlertHtml() : '') + opBriefHtml() + // 06e: operation offer or progress
          '<h3 class="br-h">Objectives</h3><div class="br-objs">' +
            mainBrief(objRow) +
            (w.nestFree ? qmNestRow(objRow, w) : w.faction === CODA_ID ? objRow('o', 'spire', w.nests.length + ' ' + nestWord(w, w.nests.length), 'Shatter every spire. Explosives break the prongs round it.') : w.faction === MACH_ID ? objRow('o', 'fab', w.nests.length + ' ' + nestWord(w, w.nests.length), 'Destroy every fabricator. Throw a grenade into each vent, or hit it with a big blast.') : objRow('o', 'nest', w.nests.length + ' Nests', 'Destroy every hive nest. Grenades and explosives seal the holes.')) +
            optBrief(objRow) + roostBrief(objRow) + coloBrief(objRow) + outBrief(objRow) +
            objRow('y', 'extract', 'Extract', 'Call the Heron at the pad and hold for 60 s.') +
          '</div>' +
          '<div class="br-chips"><span class="chip" data-tip="The Super Destroyer leaves orbit after ' + (missionLimit() / 60) + ' minutes. After that: no stratagems, and dying ends the mission.">⏱ ' + (missionLimit() / 60) + ' MIN</span>' +
            (w.hazard ? '<span class="chip hz" style="--hz:' + HAZARDS[w.hazard].col + '" data-tip="' + HAZARDS[w.hazard].desc + '">⚠ ' + HAZARDS[w.hazard].name.toUpperCase() + '</span>' : '') + enemyChip(w) + envChips(w) + '</div>' +
          setupMissionHtml() +
          (rookie ? '' : '<div class="intel"><b>' + chapter().sub.toUpperCase() + ' · ' + chapter().title.toUpperCase() + '</b><span>' + (w.faction === MACH_ID ? titheIntel(SAVE.level) : w.faction === CODA_ID ? codaIntel(SAVE.level) : storyIntel()) + '</span></div>') +
          (rookie ? '' : orderHtml()) +
          (rookie ? '' : '<button class="restart" id="restartBtn">Restart campaign</button>') +
        '</section>' +
        '<section class="br-tab" data-tab="war">' + (typeof warTabHtml === 'function' ? warTabHtml() : '') + '</section>' +
        '<section class="br-tab" data-tab="loadout">' + setupLoadoutHtml() + '<div id="loadout"></div></section>' +
        '<section class="br-tab" data-tab="ship">' + (rookie ? '<h3 class="br-h">Super Destroyer modules</h3><p class="br-time">🔒 Extract with samples to unlock.</p>' : '<div id="ship"></div>') + '</section>' +
        '<section class="br-tab" data-tab="controls">' + controlsHtml() + '</section>' +
        '<section class="br-tab" data-tab="settings">' + settingsHtml() + '</section>' +
      '</div>' +
    '</div>' +
    '<div class="brief-foot"><div class="bf-slots" id="bfSlots"></div><span class="bf-kit" id="bfKit"></span><span class="bf-arm" id="bfArm"></span><span class="bf-diff" id="bfDiff"></span><span class="lo-samples" id="bfSamples"></span><button class="deploy" id="playBtn"><span class="fill"></span><b>HOLD TO DEPLOY</b></button></div>'
  , 'wide brief', 'war-bg');
  document.querySelector('.br-tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; AU.init(); AU.play('beep', 1); setBriefTab(b.dataset.tab); };
  bindLoadout();
  bindShip();
  bindSetup();
  bindSettings();
  setBriefTab(G.briefTab);
  bindHoldDeploy();
  startPlanet();
  const goMission = n => { G.daily = false; SAVE.level = clamp(n, 1, SAVE.best); saveGame(); AU.init(); AU.play('beep', 1); startMission(SAVE.level); showStart(); };
  $('mPrev').onclick = () => goMission(SAVE.level - 1);
  $('mNext').onclick = () => goMission(SAVE.level + 1);
  if (typeof bindWar === 'function') bindWar(); // war map tab, mission-tab alerts; the ◀ ▶ picker browses open planets
  bindOp(); // 06e: operation buttons
  let armed = 0; // restart needs a second click within 4 s
  if ($('restartBtn')) $('restartBtn').onclick = e => {
    const b = e.currentTarget;
    if (!armed) { armed = setTimeout(() => { armed = 0; b.textContent = 'Restart campaign'; b.classList.remove('armed'); }, 4000); b.textContent = 'Click again: wipes missions, samples and unlocks'; b.classList.add('armed'); AU.init(); AU.play('err'); return; }
    clearTimeout(armed);
    Object.assign(SAVE, { level: 1, best: 1, wins: 0, kills: 0, deaths: 0, samples: { c: 0, r: 0 }, unlocked: null, loadout: DEFAULT_LOADOUT.slice(), primary: 'rifle', lib: 0, sector: 1, ship: {}, order: null, medals: {}, war: null, op: null });
    saveGame(); startMission(1); showStart();
  };
}
/* number keys 1-4 switch briefing tabs */
addEventListener('keydown', e => {
  if (G.state !== 'menu' || !document.querySelector('.br-tabs') || e.target.tagName === 'INPUT') return;
  const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code); if (i >= 0) { setBriefTab(BRIEF_TABS[i][0]); AU.init(); AU.play('beep', 1); }
});
function orderHtml() {
  ensureOrder(); const o = SAVE.order;
  return '<div class="mo-card"' + (ORDER_FLAVOR[o.k] ? ' data-tip="' + ORDER_FLAVOR[o.k].replace(/"/g, '&quot;') + '"' : '') + '><div class="mo-h">' + objIcon('order') + 'MAJOR ORDER #' + o.n + '</div><div class="mo-t">' + orderText(o) + '</div><p class="mo-why">A campaign goal from Liberty Command. Progress carries over between missions.</p><div class="lib-bar"><i style="width:' + Math.round(o.prog / o.goal * 100) + '%"></i></div><small>' + o.prog + '/' + o.goal + ' · Reward ' + o.reward.c + '<i class="smp"></i>' + o.reward.r + '<i class="smp r"></i></small></div>';
}
/* Super Destroyer modules: permanent upgrades bought with samples */
function bindShip() {
  const box = $('ship'); if (!box) return;
  const tiers = SHIP_MODULES.reduce((n, m) => n + moduleLvl(m.id), 0), all = SHIP_MODULES.length * 3;
  { const sc = $('shipCount'), up = SHIP_MODULES.some(m => moduleLvl(m.id) < 3 && SAVE.samples.c >= SHIP_TIER_COST[moduleLvl(m.id)].c && SAVE.samples.r >= SHIP_TIER_COST[moduleLvl(m.id)].r);
    if (sc) { sc.textContent = tiers + '/' + all; sc.className = up ? 'up' : ''; sc.title = up ? 'Upgrade available' : ''; } }
  box.innerHTML = '<div class="lo-head"><h3>Super Destroyer modules <small>' + tiers + '/' + all + '</small></h3><span class="lo-samples"><i class="smp"></i>' + SAVE.samples.c + ' <i class="smp r"></i>' + SAVE.samples.r + '</span></div><div class="ship-grid">' +
    SHIP_MODULES.map(m => {
      const L = moduleLvl(m.id), max = L >= 3, cost = SHIP_TIER_COST[L], afford = !max && SAVE.samples.c >= cost.c && SAVE.samples.r >= cost.r;
      const tip = m.tiers.map((d, i) => (i < L ? '✔ ' : '') + ['I', 'II', 'III'][i] + ' · ' + d).join('&#10;');
      return '<button class="ship-card' + (max ? ' own' : '') + (afford ? ' can' : '') + '" data-mod="' + m.id + '" data-tip="' + tip + '"><b>' + m.name + '<span class="tp">' + [0, 1, 2].map(i => '<i' + (i < L ? ' class="on"' : '') + '></i>').join('') + '</span></b>' +
        '<small class="' + (max ? 'got' : 'next') + '">' + m.tiers[max ? 2 : L] + '</small>' +
        '<em>' + (max ? 'MAXED' : (L ? 'UPGRADE ' : 'INSTALL ') + cost.c + '<i class="smp"></i>' + (cost.r ? cost.r + '<i class="smp r"></i>' : '')) + '</em></button>';
    }).join('') + '</div>';
  box.onclick = e => {
    const b = e.target.closest('[data-mod]'); if (!b) return; const m = SHIP_MODULES.find(x => x.id === b.dataset.mod); AU.init();
    const L = moduleLvl(m.id); if (L >= 3) return; const cost = SHIP_TIER_COST[L];
    if (SAVE.samples.c >= cost.c && SAVE.samples.r >= cost.r) { SAVE.samples.c -= cost.c; SAVE.samples.r -= cost.r; SAVE.ship[m.id] = L + 1; saveGame(); AU.play('done'); bindShip(); bindLoadout(); }
    else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); AU.play('err'); }
  };
}
/* hold the button (or Enter) for 1 s to deploy */
function bindHoldDeploy() {
  const btn = $('playBtn'), fill = btn.querySelector('.fill');
  let t0 = 0, raf = 0;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; t0 = 0; fill.style.width = '0%'; };
  const tick = now => {
    if (!t0) t0 = now;
    const f = Math.min(1, (now - t0) / 1000); fill.style.width = (f * 100) + '%';
    if (f >= 1) { stop(); deploy(); return; }
    raf = requestAnimationFrame(tick);
  };
  const start = e => { if (btn.disabled || raf) return; if (e) e.preventDefault(); AU.init(); AU.play('beep', 2); raf = requestAnimationFrame(tick); };
  btn.addEventListener('pointerdown', start);
  btn.addEventListener('pointerup', stop); btn.addEventListener('pointerleave', stop);
  btn.addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'Space') start(e); });
  btn.addEventListener('keyup', e => { if (e.code === 'Enter' || e.code === 'Space') stop(); });
}
/* slowly rotating planet in the biome's colours, lit from the left */
function startPlanet() {
  const cv2 = $('planet'); if (!cv2) return;
  const g = cv2.getContext('2d'), pal = G.world.pal, r = mulberry32(G.level * 97 + 3);
  const tex = makeCanvas(512, 240), tg = tex.getContext('2d');
  tg.fillStyle = pal.ground; tg.fillRect(0, 0, 512, 240);
  for (let i = 0; i < 260; i++) { tg.fillStyle = pal.speck[(r() * pal.speck.length) | 0]; tg.globalAlpha = 0.5 + r() * 0.5; tg.beginPath(); tg.arc(r() * 512, r() * 240, 2 + r() * r() * 22, 0, TAU); tg.fill(); }
  tg.globalAlpha = 0.5; tg.fillStyle = 'rgb(' + pal.haze + ')'; for (let i = 0; i < 10; i++) { tg.beginPath(); tg.ellipse(r() * 512, r() * 240, 30 + r() * 50, 8 + r() * 12, 0, 0, TAU); tg.fill(); }
  tg.globalAlpha = 0.8; tg.strokeStyle = 'rgb(' + pal.crack + ')'; tg.lineWidth = 1.2;
  for (let i = 0; i < 12; i++) { let x = r() * 512, y = r() * 240; tg.beginPath(); tg.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 20; tg.lineTo(x, y); } tg.stroke(); }
  tg.globalAlpha = 1;
  const tex2 = makeCanvas(1024, 240), t2 = tex2.getContext('2d'); t2.drawImage(tex, 0, 0); t2.drawImage(tex, 512, 0); // two copies so a strip never wraps
  const dpr = Math.min(2, window.devicePixelRatio || 1); cv2.width = cv2.height = Math.round(240 * dpr);
  const stars = []; for (let i = 0; i < 70; i++) stars.push([r() * 240, r() * 240, 0.4 + r() * 1.1, r() * TAU]);
  const N = 72;
  const loop = now => {
    if (!cv2.isConnected) return;
    const R = 92, cx = 120, cy = 116, t = now / 1000;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, 240, 240);
    for (const s of stars) { g.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.5 + s[3]); g.fillStyle = '#dfe8ff'; g.fillRect(s[0], s[1], s[2], s[2]); }
    g.globalAlpha = 1;
    const glow = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.22); glow.addColorStop(0, 'rgba(' + pal.haze + ',.32)'); glow.addColorStop(1, 'rgba(' + pal.haze + ',0)');
    g.fillStyle = glow; g.fillRect(0, 0, 240, 240);
    const orbit = (front) => { g.save(); g.translate(cx, cy); g.rotate(-0.28); g.setLineDash([3, 5]); g.strokeStyle = 'rgba(200,220,255,' + (front ? 0.45 : 0.18) + ')'; g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, R * 1.24, R * 0.3, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); g.stroke(); g.setLineDash([]); g.restore(); };
    const sa = t * 0.35, shipFront = Math.sin(sa) > 0, ship = () => { const ex = Math.cos(sa) * R * 1.24, ey = Math.sin(sa) * R * 0.3, c = Math.cos(-0.28), s = Math.sin(-0.28); g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(cx + ex * c - ey * s, cy + ex * s + ey * c, 2.2, 0, TAU); g.fill(); };
    orbit(false); if (!shipFront) ship();
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
    const off = (now * 0.012) % 512, sw = (2 * R) / N;
    for (let k = 0; k < N; k++) { // each vertical strip samples the texture at its longitude: the surface bends round the sphere
      const x0 = -R + k * sw, l0 = Math.asin(clamp(x0 / R, -1, 1)), l1 = Math.asin(clamp((x0 + sw) / R, -1, 1));
      const u0 = off + (l0 / Math.PI + 0.5) * 256, u1 = off + (l1 / Math.PI + 0.5) * 256;
      g.drawImage(tex2, u0, 0, Math.max(0.5, u1 - u0), 240, cx + x0, cy - R, sw + 0.6, R * 2);
    }
    const sh = g.createRadialGradient(cx - 42, cy - 34, R * 0.15, cx - 10, cy, R * 1.22); sh.addColorStop(0, 'rgba(255,255,255,.16)'); sh.addColorStop(0.5, 'rgba(0,0,10,0)'); sh.addColorStop(1, 'rgba(0,0,10,.9)');
    g.fillStyle = sh; g.fillRect(0, 0, 240, 240);
    const dz = 0.5 + 0.5 * Math.sin(t * 5); // drop zone
    g.strokeStyle = 'rgba(255,210,60,' + (0.5 + 0.5 * dz) + ')'; g.lineWidth = 1.5; const zx = cx - 22, zy = cy - 14;
    g.beginPath(); g.arc(zx, zy, 6 + dz * 2, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(zx - 12, zy); g.lineTo(zx - 5, zy); g.moveTo(zx + 5, zy); g.lineTo(zx + 12, zy); g.moveTo(zx, zy - 12); g.lineTo(zx, zy - 5); g.moveTo(zx, zy + 5); g.lineTo(zx, zy + 12); g.stroke();
    g.restore();
    g.save(); g.shadowColor = 'rgba(' + pal.haze + ',.9)'; g.shadowBlur = 12; g.strokeStyle = 'rgba(' + pal.haze + ',.55)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, Math.PI * 0.55, Math.PI * 1.6); g.stroke(); g.restore(); // lit atmosphere rim
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
    orbit(true); if (shipFront) ship();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
/* weapon preview: silhouette, a small firing demo and stat bars (primary picker and support-weapon tooltips) */
const PEN_NAME = ['None', 'Light', 'Medium', 'Heavy', 'Anti-tank'];
function weaponStats(d) {
  if (d.w2) return w2Stats(d);
  const shot = d.blast ? d.blast.dmg + (d.impact || 0) : d.dmg * (d.pellets || 1);
  return [
    ['Damage', shot + (d.pellets ? ' (' + d.pellets + '×' + d.dmg + ')' : d.arc ? ' ×' + d.arc.chain + ' bugs' : ''), Math.min(1, Math.sqrt(shot / 450))],
    ['Fire rate', Math.round(60 / d.rate) + '/min', Math.min(1, 1 / d.rate / 15)],
    ['Magazine', d.mag + ' · ' + d.mags + ' spare', Math.min(1, d.mag / 100)],
    ['Range', Math.round(d.range / 10) + ' m', d.range / 1000],
    ['Armour pen', d.pen == null ? 'Ignores armour' : d.impact ? 'Anti-tank (direct hit)' : PEN_NAME[d.blast ? (d.blast.r < 60 ? 3 : d.blast.r < 100 ? 4 : 5) : d.pen], d.pen == null || d.impact ? 1 : (d.blast ? (d.blast.r < 60 ? 3 : 4) : d.pen) / 4],
  ];
}
function weaponPreviewHtml(id, demo) {
  const d = WEAPONS[id];
  return '<div class="wp">' + (demo ? '<div class="wp-top"><svg class="wp-sil" viewBox="0 0 64 20">' + WSIL[id] + '</svg><canvas class="wp-cv" width="440" height="80"></canvas></div>' : '<svg class="wp-sil sm" viewBox="0 0 64 20">' + WSIL[id] + '</svg>') +
    '<div class="wp-stats">' + weaponStats(d).map(s => '<div><span>' + s[0] + '</span><i><u style="width:' + Math.round(s[2] * 100) + '%"></u></i><em>' + s[1] + '</em></div>').join('') + '</div>' +
    (d.flags ? '<small class="wp-tag">' + d.flags + '</small>' : '') + '</div>';
}
/* the demo: the weapon fires at three dummy bugs at its own rate, spread and effect */
let WP_DEMO = 0;
function startWeaponDemo(cv, id) {
  if (WEAPONS[id].w2) { startW2Demo(cv, id, ++WP_DEMO); return; } // their own demo loops (04e-weapons2)
  const g = cv.getContext('2d'), d = WEAPONS[id], W = cv.width, H = cv.height, my = H / 2, tgt = [[W * 0.62, my - 14], [W * 0.78, my + 12], [W * 0.92, my - 4]];
  const shots = [], fx = []; let fireT = 0.3, last = 0; const run = ++WP_DEMO;
  const bugs = tgt.map((p, i) => ({ x: p[0], y: p[1], hx: p[0], r: 10, ang: Math.PI, type: ['skitter', 'spitter', 'hunter'][i], emerge: 0, flash: 0, burn: 0, slow: 0, leg: i, state: 0, kx: 0 }));
  const hitBug = (x, y, burn) => { const b = bugs.find(q => Math.abs(q.x - x) < 14 && Math.abs(q.y - y) < 12); if (b) { b.flash = 0.07; b.kx = Math.min(10, b.kx + (d.blast ? 9 : 3)); if (burn) b.burn = 0.8; } };
  const loop = now => {
    if (!cv.isConnected || run !== WP_DEMO) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0); last = now;
    fireT -= dt;
    if (fireT <= 0) {
      fireT = Math.max(d.rate, 0.06) * (d.mag <= 1 ? 1.6 : 1);
      if (d.arc) fx.push({ arc: true, t: 0.16 });
      else for (let i = 0; i < (d.pellets || 1); i++) { const a = (Math.random() - 0.5) * d.spread; shots.push({ x: 8, y: my, vx: Math.cos(a), vy: Math.sin(a), sp: d.flame ? 260 : d.pierce ? 2400 : d.blast ? 420 : 1100, life: (d.range / 1000) * W / (d.flame ? 260 : 1) * (d.flame ? 1 : 0.001), flame: d.flame, inc: d.incendiary, maxX: d.range / 1000 * W }); }
      fx.push({ flash: true, t: 0.06 });
    }
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(0, my - 1, W, 2);
    for (const b of bugs) { b.flash -= dt; b.burn -= dt; b.kx *= Math.pow(0.02, dt); b.leg += dt * 0.35; b.x = b.hx + b.kx; }
    withCtx(g, () => { for (const b of bugs) drawAlien(b); });
    g.globalCompositeOperation = 'lighter';
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.x += s.vx * s.sp * dt; s.y += s.vy * s.sp * dt;
      const hit = tgt.find(([tx, ty]) => Math.abs(s.x - tx) < 9 && Math.abs(s.y - ty) < 8);
      if ((hit && !d.pierce) || s.x > Math.min(W, s.maxX) || s.y < 0 || s.y > H) {
        if (d.blast) { fx.push({ boom: true, x: s.x, y: s.y, t: 0.35 }); for (const b of bugs) if (Math.abs(b.x - s.x) < 40) hitBug(b.x, b.y); }
        else if (hit) { hitBug(hit[0], hit[1], s.inc || s.flame); if (s.inc || s.flame) fx.push({ burn: true, x: hit[0], y: hit[1], t: 0.8 }); }
        shots.splice(i, 1); continue;
      }
      if (s.flame) { g.fillStyle = 'rgba(255,' + (120 + Math.random() * 80 | 0) + ',40,.5)'; g.beginPath(); g.arc(s.x, s.y, 3 + s.x / W * 9, 0, TAU); g.fill(); }
      else { g.strokeStyle = d.color; g.lineWidth = d.pierce ? 3 : 2; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * (d.pierce ? 60 : 14), s.y - s.vy * (d.pierce ? 60 : 14)); g.stroke(); }
    }
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]; f.t -= dt; if (f.t <= 0) { fx.splice(i, 1); continue; }
      if (f.flash) { g.fillStyle = 'rgba(255,220,140,.8)'; g.beginPath(); g.arc(10, my, 6, 0, TAU); g.fill(); }
      else if (f.boom) { g.fillStyle = 'rgba(255,150,60,' + f.t * 2 + ')'; g.beginPath(); g.arc(f.x, f.y, 26 * (1 - f.t), 0, TAU); g.fill(); }
      else if (f.burn) { for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(255,' + (110 + Math.random() * 90 | 0) + ',30,.6)'; g.beginPath(); g.arc(f.x + (Math.random() - 0.5) * 12, f.y - Math.random() * 12, 3, 0, TAU); g.fill(); } }
      else if (f.arc) {
        g.strokeStyle = 'rgba(160,225,255,' + f.t * 6 + ')'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, my);
        for (const [tx, ty] of tgt) { for (let k = 1; k < 5; k++) g.lineTo(tx - (5 - k) * 14 + (Math.random() - 0.5) * 6, ty + (Math.random() - 0.5) * 14); g.lineTo(tx, ty); }
        if (f.t > 0.13) for (const b of bugs) hitBug(b.x, b.y);
        g.stroke();
      }
    }
    g.globalCompositeOperation = 'source-over';
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function primPrevHtml(id) {
  return '<b class="wp-name">' + WEAPONS[id].name + (isUnlocked(id) ? '' : ' <span class="lk">🔒 ' + UNLOCK_COST[id].c + ' samples' + (UNLOCK_COST[id].r ? ' + ' + UNLOCK_COST[id].r + ' rare' : '') + '</span>') + '</b>' + weaponPreviewHtml(id, true);
}
function showPrimaryPreview(id) {
  const box = $('primPrev'); if (!box) return;
  box.innerHTML = primPrevHtml(id); box.dataset.id = id;
  startWeaponDemo(box.querySelector('.wp-cv'), id);
}
/* briefing: difficulty slider, melee choice, tutorial toggle */
function setupMissionHtml() {
  if (G.wantTut == null) G.wantTut = !SAVE.tutDone;
  return '<div class="setup">' +
    '<div class="set"><div class="set-h">Difficulty <b id="diffName"></b></div>' +
    '<input type="range" id="diff" min="0" max="' + (DIFFS.length - 1) + '" step="1" value="' + clamp(SAVE.difficulty | 0, 0, DIFFS.length - 1) + '">' +
    '<div class="ticks">' + DIFFS.map(d => '<span>' + d.name + '</span>').join('') + '</div></div>' +
    '<div class="set-col">' + modsHtml() + '<label class="chk"><input type="checkbox" id="tutChk"' + (G.wantTut ? ' checked' : '') + '> Play the tutorial</label></div>' +
    '</div>';
}
/* Daily Op and mission modifiers (Mission tab) */
function modsHtml() {
  const k = dayKey(), on = G.daily ? dailyMods(k) : SAVE.mods;
  const pay = on.reduce((n, id) => n + (modById(id) ? modById(id).pay : 0), 0);
  return '<div class="set"><div class="set-h">' + (G.daily ? 'Daily modifiers' : 'Modifiers') + ' <b id="modPay">' + (pay ? '+' + Math.round(pay * 100) + '% samples' : '') + '</b></div><div class="modrow" id="modRow">' +
    MODIFIERS.filter(m => !m.op).map(m => '<button class="mod' + (on.includes(m.id) ? ' on' : '') + '" data-mod="' + m.id + '"' + (G.daily ? ' disabled' : '') + ' data-tip="' + m.desc + ' +' + Math.round(m.pay * 100) + '% samples.">' + m.name + '</button>').join('') + '</div></div>';
}
/* the Daily Op button sits under the mission picker in the planet column */
function dailyHtml() {
  const best = SAVE.daily[dayKey()];
  return '<button class="daily' + (G.daily ? ' on' : '') + '" id="dailyBtn" data-tip="A new planet every day, Hard difficulty and two set modifiers, the same for everyone. Your best score is kept for each day. It does not change your campaign.">' + (G.daily ? '✔ DAILY OP · back to campaign' : 'DAILY OP · ' + dayKey()) + '</button>' +
    '<small class="dbest">' + (best ? 'Best today <b>' + best.score + '</b> · ' + best.kills + ' kills' : G.daily ? 'No score yet today' : '') + '</small>';
}
function bindMods() {
  $('dailyBtn').onclick = () => { G.daily = !G.daily; AU.init(); AU.play('beep', 2); startMission(missionLevel()); showStart(); };
  $('modRow').onclick = e => {
    const b = e.target.closest('[data-mod]'); if (!b || G.daily) return; const id = b.dataset.mod;
    SAVE.mods = SAVE.mods.includes(id) ? SAVE.mods.filter(x => x !== id) : SAVE.mods.concat(id); saveGame(); AU.init(); AU.play('beep', 3);
    b.classList.toggle('on', SAVE.mods.includes(id));
    const pay = SAVE.mods.reduce((n, x) => n + (modById(x) ? modById(x).pay : 0), 0); $('modPay').textContent = pay ? '+' + Math.round(pay * 100) + '% samples' : '';
  };
}
/* accessibility options (screen shake, flashes, camera kick, hitstop): shared by the briefing Settings tab and the pause screen */
const ACC_ROWS = [['shake', 'Screen shake', [['Off', 0], ['Half', 0.5], ['Full', 1]]], ['flash', 'Screen flashes', [['Off', 0], ['Half', 0.5], ['Full', 1]]], ['kick', 'Camera kick', [['Off', 0], ['Half', 0.5], ['Full', 1]]], ['stop', 'Hitstop on big kills', [['Off', false], ['On', true]]], ['sticky', 'Stratagem menu (Space)', [['Hold', false], ['Toggle', true]]]];
function accessHtml() {
  return ACC_ROWS.map(([k, label, opts]) => '<div class="pz-opt"><span>' + label + '</span><span class="seg" data-acc="' + k + '">' + opts.map(([n, v]) => '<button data-v="' + v + '" class="' + (SAVE.acc[k] === v ? 'on' : '') + '">' + n + '</button>').join('') + '</span></div>').join('');
}
function bindAccess() {
  for (const seg of document.querySelectorAll('[data-acc]')) seg.onclick = e => {
    const b = e.target.closest('[data-v]'); if (!b) return; const k = seg.dataset.acc, v = b.dataset.v === 'true' ? true : b.dataset.v === 'false' ? false : +b.dataset.v;
    SAVE.acc[k] = v; saveGame(); AU.init(); AU.play('beep', 3);
    for (const x of seg.children) x.classList.toggle('on', x === b);
  };
}
/* Settings tab: accessibility, volume, save tools (export, import, reset) */
function settingsHtml() {
  return '<div class="setcols"><div><h3 class="br-h">Accessibility</h3>' + accessHtml() + '<p class="note">Players whose system asks for reduced motion start with half shake and flashes and no hitstop.</p>' +
    '<h3 class="br-h">Sound</h3>' + volHtml() + '</div>' +
    '<div>' + vetHtml() + '<h3 class="br-h">Save data</h3><p class="note">Your progress lives in this browser. Export it to keep a copy or move it to another computer.</p>' +
    '<div class="savebtns"><button class="big alt" id="svExport">Export save</button><button class="big alt" id="svImport">Import save</button><input type="file" id="svFile" accept=".json,application/json" hidden></div>' +
    '<button class="restart" id="svReset">Reset all progress</button><p class="note" id="svMsg"></p></div></div>';
}
/* veteran rank panel (Settings tab) */
function vetHtml() {
  const r = rankOf(SAVE.xp), max = r.rank >= VET_MAX;
  return '<h3 class="br-h">Veteran rank</h3><div class="vetbox"><div class="vet-top"><b>' + (SAVE.prestige ? 'PRESTIGE ' + SAVE.prestige + ' · ' : '') + 'RANK ' + r.rank + '</b><span>' + (max ? 'MAX' : r.into + ' / ' + r.need + ' XP') + '</span></div>' +
    '<div class="lib-bar"><i style="width:' + (max ? 100 : Math.round(r.into / r.need * 100)) + '%"></i></div>' +
    '<ul class="perks">' + VET_PERKS.map(p => '<li class="' + (r.rank >= p.r ? 'on' : '') + '"><em>R' + p.r + '</em>' + p.text + '</li>').join('') + (SAVE.prestige ? '<li class="on"><em>★</em>+' + SAVE.prestige * 5 + '% samples from prestige</li>' : '') + '</ul>' +
    '<button class="restart' + (max ? '' : ' off') + '" id="vetPrestige"' + (max ? '' : ' disabled') + '>' + (max ? 'Prestige: back to rank 1, +5% samples for good' : 'Prestige unlocks at rank ' + VET_MAX) + '</button></div>';
}
function bindSettings() {
  bindAccess(); bindVol();
  { let pa = 0; const pb = $('vetPrestige'); pb.onclick = () => {
    if (vetRank() < VET_MAX) return;
    if (!pa) { pa = setTimeout(() => { pa = 0; pb.textContent = 'Prestige: back to rank 1, +5% samples for good'; pb.classList.remove('armed'); }, 4000); pb.textContent = 'Click again: rank and XP reset'; pb.classList.add('armed'); AU.init(); AU.play('err'); return; }
    clearTimeout(pa); SAVE.xp = 0; SAVE.prestige = Math.min(99, SAVE.prestige + 1); saveGame(); AU.play('done'); G.briefTab = 'settings'; showStart();
  }; }
  const msg = (t, bad) => { const m = $('svMsg'); m.textContent = t; m.className = 'note' + (bad ? ' err' : ''); };
  if (saveFailed) msg('This browser would not store the save (private mode or no space). Export it to keep your progress.', true);
  $('svExport').onclick = () => {
    const url = URL.createObjectURL(new Blob([exportSave()], { type: 'application/json' })), a = document.createElement('a');
    a.href = url; a.download = 'liberty-soldier-save-' + dayKey() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    msg('Save exported.');
  };
  $('svImport').onclick = () => $('svFile').click();
  $('svFile').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 1e6) { msg('That file is too large to be a save.', true); return; }
    const r = new FileReader();
    r.onload = () => {
      let o = null; try { o = JSON.parse(r.result); } catch (x) { /* handled below */ }
      if (!o || typeof o !== 'object' || Array.isArray(o) || !('level' in o || 'samples' in o)) { msg('That file is not a Liberty Soldier save.', true); return; }
      replaceSave(o); G.daily = false; G.briefTab = 'settings'; AU.applyVol(); startMission(SAVE.level); showStart(); const m = $('svMsg'); if (m) m.textContent = 'Save imported.';
    };
    r.readAsText(f);
  };
  let armed = 0;
  $('svReset').onclick = e => {
    const b = e.currentTarget;
    if (!armed) { armed = setTimeout(() => { armed = 0; b.textContent = 'Reset all progress'; b.classList.remove('armed'); }, 4000); b.textContent = 'Click again: wipes everything, settings included'; b.classList.add('armed'); AU.init(); AU.play('err'); return; }
    clearTimeout(armed); replaceSave(null); G.daily = false; G.briefTab = 'mission'; G.wantTut = null; AU.applyVol(); startMission(1); showStart();
  };
}
function setupLoadoutHtml() {
  return '<div class="setup lo-setup">' +
    '<div class="set-col">' +
    '<div class="set set-prim"><div class="set-h">Primary weapon</div><span class="seg" id="primSeg">' +
    PRIMARIES.map(k => { const c = UNLOCK_COST[k], lk = !isUnlocked(k); return '<button data-prim="' + k + '" data-tip="' + WEAPONS[k].name + ': ' + PRIMARY_DESC[k] + '"' + (lk ? ' class="locked"' : '') + '>' + WEAPONS[k].short + (lk ? ' <small>🔒 ' + c.c + '<i class="smp"></i>' + (c.r ? c.r + '<i class="smp r"></i>' : '') + '</small>' : '') + '</button>'; }).join('') +
    '</span><small id="primDesc" class="err"></small><div id="primPrev"></div><div id="attPanel"></div></div>' +
    armourSetHtml() + '</div>' +
    '<div class="set-col">' +
    '<div class="set"><div class="set-h">Melee <kbd>V</kbd></div><span class="seg" id="meleeSeg">' +
    Object.keys(MELEE).map(k => '<button data-melee="' + k + '" data-tip="' + MELEE[k].desc + '">' + MELEE[k].name + '</button>').join('') + '</span></div>' +
    '<div class="set"><div class="set-h">Sidearm <kbd>3</kbd></div><span class="seg" id="sideSeg">' + lockSeg(SIDEARMS, 'side', k => WEAPONS[k].short, k => WEAPONS[k].name + ': ' + SIDEARM_DESC[k]) + '</span></div>' +
    '<div class="set"><div class="set-h">Throwable <kbd>G</kbd></div><span class="seg" id="nadeSeg">' + lockSeg(Object.keys(THROWABLES), 'nade', k => THROWABLES[k].short, k => { const T = THROWABLES[k]; return T.name + ': ' + T.desc + '&#10;Carry ' + (4 + T.extra) + (T.extra ? ' (' + (T.extra > 0 ? '+' : '') + T.extra + ' vs. frag)' : '') + '.'; }) + '</span></div>' +
    '<div class="set"><div class="set-h">Booster</div><span class="seg" id="boostSeg">' + lockSeg(Object.keys(BOOSTERS), 'boost', k => BOOSTERS[k].name, k => BOOSTERS[k].name + ': ' + BOOSTERS[k].desc) + '</span></div>' +
    '</div></div>';
}
/* armour picker (Loadout tab): two sets per weight class, locked ones bought with samples like primaries */
function armourCardHtml(a) {
  const w = ARMOUR_WT[a.wt], lk = !isUnlocked(a.id), c = UNLOCK_COST[a.id];
  let pips = ''; for (let i = 0; i < 3; i++) pips += '<i' + (i < w.pips ? ' class="on"' : '') + '></i>';
  return '<button class="arm' + (lk ? ' locked' : '') + '" data-arm="' + a.id + '" style="--ac:' + a.col + '" data-tip="' + armourTip(a) + (lk ? '&#10;Locked: click to unlock for ' + c.c + ' samples' + (c.r ? ' + ' + c.r + ' rare' : '') : '') + '">' +
    '<b>' + a.name.replace(/^\S+ /, '') + '</b><span class="arm-w"><span class="pips">' + pips + '</span></span>' +
    '<em>' + (lk ? '🔒 ' + c.c + '<i class="smp"></i>' + (c.r ? c.r + '<i class="smp r"></i>' : '') : ARMOUR_PAS[a.pas].name) + '</em></button>';
}
function armourSetHtml() { return '<div class="set set-arm"><div class="set-h">Armour</div><div class="arm-grid" id="armGrid">' + ARMOURS.map(armourCardHtml).join('') + '</div></div>'; }
function bindArmour() {
  const grid = $('armGrid'); if (!grid) return;
  const show = () => { const id = armourId(), a = ARMOUR_BY_ID[id];
    for (const b of grid.children) b.classList.toggle('on', b.dataset.arm === id);
    const bf = $('bfArm'); if (bf) { bf.innerHTML = '<i style="background:' + a.col + '"></i>' + a.name.replace(/^\S+ /, ''); bf.dataset.tip = armourTip(a).replace(/&#10;/g, '\n'); } };
  grid.onclick = e => {
    const b = e.target.closest('[data-arm]'); if (!b) return; const id = b.dataset.arm; AU.init();
    if (!isUnlocked(id)) {
      const c = UNLOCK_COST[id];
      if (SAVE.samples.c < c.c || SAVE.samples.r < c.r) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); AU.play('err'); return; }
      SAVE.samples.c -= c.c; SAVE.samples.r -= c.r; SAVE.unlocked.push(id); AU.play('pickup');
      b.outerHTML = armourCardHtml(ARMOUR_BY_ID[id]); bindLoadout(); // refresh the sample counts
    } else AU.play('reload');
    SAVE.armour = id; saveGame(); show();
  };
  show();
}
/* a segmented picker whose locked entries show their sample cost (sidearms, throwables) */
function lockSeg(ids, attr, label, tip) {
  return ids.map(k => { const c = UNLOCK_COST[k], lk = !isUnlocked(k); return '<button data-' + attr + '="' + k + '" data-tip="' + tip(k) + '"' + (lk ? ' class="locked"' : '') + '>' + label(k) + (lk ? ' <small>🔒 ' + c.c + '<i class="smp"></i>' + (c.r ? c.r + '<i class="smp r"></i>' : '') + '</small>' : '') + '</button>'; }).join('');
}
/* click handler for lockSeg: buys a locked entry with samples, then sets SAVE[key] */
function bindLockSeg(el, attr, key, label, done) {
  el.onclick = e => {
    const b = e.target.closest('[data-' + attr + ']'); if (!b) return; const id = b.dataset[attr]; AU.init();
    if (!isUnlocked(id)) {
      const c = UNLOCK_COST[id];
      if (SAVE.samples.c >= c.c && SAVE.samples.r >= c.r) { SAVE.samples.c -= c.c; SAVE.samples.r -= c.r; SAVE.unlocked.push(id); AU.play('pickup'); b.classList.remove('locked'); b.textContent = label(id); bindLoadout(); }
      else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); AU.play('err'); $('primDesc').textContent = 'Not enough samples'; return; }
    } else AU.play(attr === 'side' ? 'equip' : attr === 'boost' ? 'beep' : 'nade', attr === 'boost' ? 3 : undefined);
    SAVE[key] = id; saveGame(); done();
  };
}
function bindSetup() {
  const show = () => {
    const d = DIFFS[clamp(SAVE.difficulty | 0, 0, DIFFS.length - 1)];
    $('diffName').textContent = d.name; $('diff').dataset.tip = d.desc; $('diffName').dataset.tip = d.desc;
    { const bd = $('bfDiff'); if (bd) { bd.textContent = d.name; bd.dataset.d = clamp(SAVE.difficulty | 0, 0, DIFFS.length - 1); } }
    for (const b of $('meleeSeg').children) b.classList.toggle('on', b.dataset.melee === SAVE.melee);
    const pid = primaryId();
    for (const b of $('primSeg').children) b.classList.toggle('on', b.dataset.prim === pid);
    $('primDesc').textContent = '';
    showPrimaryPreview(pid); attBind(); // customise panel (04g)
    if (!BOOSTERS[SAVE.booster] || !isUnlocked(SAVE.booster)) SAVE.booster = 'vitals';
    for (const b of $('boostSeg').children) b.classList.toggle('on', b.dataset.boost === SAVE.booster);
    const sid = sidearmId(), nid = nadeId();
    for (const b of $('sideSeg').children) b.classList.toggle('on', b.dataset.side === sid);
    for (const b of $('nadeSeg').children) b.classList.toggle('on', b.dataset.nade === nid);
    const bk = $('bfKit'); if (bk) bk.innerHTML = '<svg viewBox="0 0 64 20">' + WSIL[sid] + '</svg>' + WEAPONS[sid].short + ' · ' + SMALL.nade + THROWABLES[nid].short;
  };
  bindLockSeg($('sideSeg'), 'side', 'sidearm', k => WEAPONS[k].short, () => show());
  bindLockSeg($('nadeSeg'), 'nade', 'nade', k => THROWABLES[k].short, () => show());
  $('primSeg').onclick = e => {
    const b = e.target.closest('[data-prim]'); if (!b) return; const id = b.dataset.prim; AU.init();
    if (!isUnlocked(id)) { // requisition with samples, like stratagems
      const c = UNLOCK_COST[id];
      if (SAVE.samples.c >= c.c && SAVE.samples.r >= c.r) { SAVE.samples.c -= c.c; SAVE.samples.r -= c.r; SAVE.unlocked.push(id); AU.play('pickup'); }
      else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); AU.play('err'); $('primDesc').textContent = 'Not enough samples'; return; }
      b.classList.remove('locked'); b.textContent = WEAPONS[id].short; bindLoadout();
    } else AU.play('reload');
    SAVE.primary = id; saveGame(); show();
  };
  $('primSeg').onmouseover = e => { const b = e.target.closest('[data-prim]'); if (b) showPrimaryPreview(b.dataset.prim); };
  $('primSeg').onmouseleave = () => showPrimaryPreview(primaryId());
  bindLockSeg($('boostSeg'), 'boost', 'booster', k => BOOSTERS[k].name, () => show()); // new boosters are bought with samples
  $('diff').oninput = e => { SAVE.difficulty = +e.target.value; saveGame(); show(); };
  $('meleeSeg').onclick = e => { const b = e.target.closest('[data-melee]'); if (!b) return; SAVE.melee = b.dataset.melee; saveGame(); AU.init(); AU.play('swing'); show(); };
  $('tutChk').onchange = e => { G.wantTut = e.target.checked; };
  bindArmour();
  bindMods();
  show();
}
function deploy() {
  AU.init();
  try { window.focus(); } catch (e) { /* ignore */ }
  hideScreen();
  $('hud').classList.remove('hidden');
  HUD.reset();
  startMission(missionLevel()); // fresh mission with the chosen difficulty
  G.started = true;
  buildActive();
  if (G.wantTut) { startTutorial(); G.wantTut = false; } // once; the box is unticked for the next briefing
  G.intro = { t: 0 }; G.player.dropT = 2.4; G.zoom = 0.7; // fade in, ship and planet name, then the drop
  G.state = 'play'; input.active = true;
}
/* restarting or abandoning a campaign mission after 2 minutes counts as a loss for sector liberation (as dying out would) */
function quitCounts() { return !G.daily && !G.tut && (G.clock || 0) > 120 && G.result == null; }
function quitPenalty() { if (!quitCounts()) return; if (typeof warQuit === 'function') warQuit(G.level); else SAVE.lib = Math.max(0, (SAVE.lib || 0) - 3); SAVE.kills += G.kills; SAVE.deaths += G.deaths; saveGame(); }
function pauseGame() {
  if (G.state !== 'play') return;
  G.state = 'pause'; input.active = false; clearKeys(); closeMenu();
  const w = G.world, left = Math.max(0, missionLimit() - (G.clock || 0)), di = G.diffIdx;
  const stat = (k, v, cls) => '<div class="pz-st' + (cls ? ' ' + cls : '') + '"><small>' + k + '</small><b>' + v + '</b></div>';
  showScreen(
    '<div class="pz">' +
      '<div class="pz-l">' +
        '<h2>' + EMBLEM + 'PAUSED</h2><div class="pz-sub">' + w.name.toUpperCase() + ' · MISSION ' + G.level + ' · ' + DIFFS[di].name.toUpperCase() + '</div>' +
        '<button class="big" id="resumeBtn">Resume <kbd>Esc</kbd></button>' +
        '<div class="pz-opt"><span>Sound</span><span class="seg"><button id="sOn" class="' + (SAVE.sound ? 'on' : '') + '">On</button><button id="sOff" class="' + (SAVE.sound ? '' : 'on') + '">Off</button></span></div>' +
        volHtml() +
        '<div class="pz-opt"><span>Graphics</span><span class="seg"><button id="gHi" class="' + (SAVE.gfx !== 'low' ? 'on' : '') + '">High</button><button id="gLo" class="' + (SAVE.gfx === 'low' ? 'on' : '') + '">Low</button></span></div>' +
        '<details class="fold"><summary>ACCESSIBILITY</summary><div class="foldin">' + accessHtml() + '</div></details>' +
        (FX.autoLow && SAVE.gfx !== 'low' ? '<p class="note">Lighting was turned off because the game ran slowly.</p>' : '') +
        '<button class="big alt" id="restartMis">Restart mission</button>' +
        '<button class="big alt" id="quitBtn">Abandon mission</button>' +
      '</div>' +
      '<div class="pz-r">' +
        '<h3 class="br-h">Mission status</h3><div class="pz-stats">' +
          stat('Destroyer', G.departed ? 'GONE' : fmtTime(Math.ceil(left)), G.departed || left < 180 ? 'bad' : '') +
          (G.phase === 'obj' ? stat(mainStat()[0], mainStat()[1], 'b') + stat('Nests', (w.nests.length - nestsLeft()) + '/' + w.nests.length, 'o') : stat('Objective', 'EXTRACT', 'y')) +
          stat('Kills', G.kills) + stat('Reinforcements', G.lives) + stat('Samples', G.carried.c + (G.carried.r ? ' + ' + G.carried.r + 'R' : ''), 'g') +
        '</div>' +
        '<h3 class="br-h">Your stratagems</h3>' + codesTable(G.active) +
        '<details class="fold"><summary>CONTROLS</summary>' + controlsHtml() + '</details>' +
      '</div>' +
    '</div>'
  , 'wide pause');
  $('resumeBtn').onclick = resumeGame;
  $('sOn').onclick = () => { SAVE.sound = true; saveGame(); pauseGame.refresh(); };
  $('sOff').onclick = () => { SAVE.sound = false; saveGame(); pauseGame.refresh(); };
  bindVol(); bindAccess();
  $('gHi').onclick = () => { SAVE.gfx = 'high'; FX.autoLow = false; saveGame(); pauseGame.refresh(); };
  $('gLo').onclick = () => { SAVE.gfx = 'low'; saveGame(); pauseGame.refresh(); };
  let rarmed = 0; // restarting needs a second click within 3 s as well
  $('restartMis').onclick = e => {
    const b = e.currentTarget; AU.init();
    if (!rarmed) { rarmed = setTimeout(() => { rarmed = 0; b.textContent = 'Restart mission'; b.classList.remove('armed'); }, 3000); b.textContent = 'Click again to restart' + (quitCounts() ? ' (counts as a loss)' : ''); b.classList.add('armed'); AU.play('err'); return; }
    clearTimeout(rarmed); quitPenalty(); G.state = 'menu'; deploy(); // same planet, fresh drop, same loadout
  };
  let armed = 0; // abandoning needs a second click within 3 s
  $('quitBtn').onclick = e => {
    const b = e.currentTarget; AU.init();
    if (!armed) { armed = setTimeout(() => { armed = 0; b.textContent = 'Abandon mission'; b.classList.remove('armed'); }, 3000); b.textContent = 'Click again to abandon' + (quitCounts() ? ' (counts as a loss)' : ''); b.classList.add('armed'); AU.play('err'); return; }
    clearTimeout(armed); quitPenalty();
    G.state = 'menu'; startMission(missionLevel()); G.started = false; $('hud').classList.add('hidden'); showStart();
  };
}
/* volume sliders (pause screen): master, effects, music; saved when you let go */
const VOL_ROWS = [['vol', 'Volume', 1], ['sfxVol', 'Effects', 1], ['musVol', 'Music', 0.8]];
function volHtml() {
  return '<div class="vols">' + VOL_ROWS.map(([k, label, def]) => { const v = Math.round((SAVE[k] == null ? def : SAVE[k]) * 100);
    return '<label class="vol">' + label + '<input type="range" min="0" max="100" step="5" data-vol="' + k + '" value="' + v + '"><b>' + v + '%</b></label>'; }).join('') + '</div>';
}
function bindVol() {
  for (const el of document.querySelectorAll('[data-vol]')) {
    el.oninput = () => { SAVE[el.dataset.vol] = el.value / 100; el.nextElementSibling.textContent = el.value + '%'; AU.applyVol(); };
    el.onchange = () => { saveGame(); AU.init(); AU.play(el.dataset.vol === 'musVol' ? 'beep' : 'shot'); };
  }
}
pauseGame.refresh = () => { G.state = 'play'; pauseGame(); };
function resumeGame() { hideScreen(); G.state = 'play'; input.active = true; AU.init(); aqReset(false); }
function showResult(win) {
  G.state = 'over'; input.active = false; clearKeys();
  const acc = G.shots ? Math.round(G.hits / G.shots * 100) : 0, w = G.world, di = G.diffIdx;
  const rows = [['Bugs killed', G.kills, ''], ['Accuracy', Math.min(100, acc), '%'], ['Stratagems used', G.stratUsed, ''], ['Reinforcements used', G.deaths, ''], ['Killed by own fire', G.ffDeaths || 0, ''],
    win ? ['Samples extracted', G.earn ? G.earn.c + G.earn.r : 0, ''] : ['Samples lost', G.samples || 0, ''], ...poiRows(), ...outRows(), ['Mission time', Math.round(G.clock || 0), 'time']].filter(r => r[0] !== 'Killed by own fire' || r[1]); // only show friendly-fire deaths when there were some
  const medal = G.medal || '';
  const why = win ? '<p class="lib-res' + (G.earn && G.earn.mult > 1 ? ' up' : '') + '">' + (G.earn && G.earn.mult !== 1 ? 'Pay ×' + G.earn.mult + ' · ' : '') + (G.dayScore ? 'Daily score ' + G.dayScore.score + (G.dayScore.best ? ' (best today)' : '') + ' · ' : '') + 'Bank <i class="smp"></i>' + SAVE.samples.c + ' <i class="smp r"></i>' + SAVE.samples.r + '</p>'
    : '<p class="lib-res down">' + (G.dayScore ? 'Daily score ' + G.dayScore.score + (G.dayScore.best ? ' (best today)' : '') + ' · ' : '') + (G.failWhy || 'Mission failed') + (G.lastCause ? ' · last killed by ' + G.lastCause : '') + (G.salvage ? ' · ' + G.salvage + ' samples salvaged' : G.samples ? ' · samples lost' : '') + '</p>';
  const libFrom = G.libDone ? 0 : clamp((SAVE.lib || 0) - (G.libGain || 0), 0, 100), libTo = G.libDone ? 100 : (SAVE.lib || 0);
  const o = SAVE.order;
  showScreen(
    '<div class="res-head">' + EMBLEM + '<small>' + w.name.toUpperCase() + ' · MISSION ' + G.level + ' · ' + DIFFS[di].name.toUpperCase() + '</small>' +
    '<h2 class="big-res ' + (win ? 'win' : 'lose') + '">' + (win ? 'MISSION COMPLETE' : 'MISSION FAILED') + '</h2></div>' +
    '<div class="res-grid">' +
      '<div class="rrows">' + rows.map((r, i) => '<div class="rrow" id="rr' + i + '"><span>' + r[0] + '</span><b>–</b></div>').join('') + '</div>' +
      '<div class="res-side">' +
        '<div id="medal">' + (win ? '' : '<div class="res-x">✕</div>') + '</div>' + why +
        '<p class="lib-res up">+' + (G.xpGain || 0) + ' XP · rank ' + vetRank() + (G.rankUp ? ' · <b>RANK UP!</b>' + (VET_PERKS.find(p => p.r === G.rankUp) ? ' ' + VET_PERKS.find(p => p.r === G.rankUp).text : '') : '') + '</p>' +
        (typeof warResHtml === 'function' ? warResHtml() : '') + opResHtml() + // 06e: operation progress or summary
        '<div class="res-bar"><div><span>Sector ' + (G.libDone ? (SAVE.sector || 2) - 1 : (SAVE.sector || 1)) + ' liberation</span><b class="' + (G.libGain > 0 ? 'up' : G.libGain < 0 ? 'down' : '') + '">' + (G.libGain >= 0 ? '+' : '') + (G.libGain || 0) + '%</b></div><div class="lib-bar"><i id="libFill" style="width:' + libFrom + '%"></i></div>' + (G.libDone ? '<small class="up">SECTOR LIBERATED!</small>' : '<small>' + libTo + '%</small>') + '</div>' +
        (G.orderDone ? '<div class="res-bar mo"><div><span>Major order complete</span><b class="up">✔</b></div><small class="up">' + G.orderDone.text + ' · +' + G.orderDone.reward.c + ' samples, +' + G.orderDone.reward.r + ' rare</small></div>'
          : o && G.ord ? '<div class="res-bar mo"><div><span>Major order</span><b class="up">+' + G.ord + '</b></div><div class="lib-bar"><i style="width:' + Math.round(o.prog / o.goal * 100) + '%"></i></div><small>' + orderText(o) + ' · ' + o.prog + '/' + o.goal + '</small></div>' : '') +
      '</div>' +
    '</div>' +
    '<button class="big" id="againBtn">' + (G.daily ? (win ? 'Back to briefing' : 'Retry Daily Op') : opAgainText() || (win ? 'Next mission (' + SAVE.level + ')' : 'Retry mission')) + ' <kbd>Enter</kbd></button>' +
    (G.libDone ? '<p class="debrief end"><b>' + storyEnd().sub.toUpperCase() + ' COMPLETE · ' + storyEnd().title.toUpperCase() + '</b> ' + storyEnd().end + '</p>' : '') +
    '<p class="debrief">' + storyDebrief(win) + '</p>'
  , 'wide result', 'war-bg');
  rows.forEach((r, i) => setTimeout(() => { // count each row up in turn
    const el = $('rr' + i); if (!el) return;
    el.classList.add('in'); AU.play('tick');
    const t0 = performance.now(), fmt = v => r[2] === 'time' ? fmtTime(v) : v + r[2];
    const step = now => { const f = Math.min(1, (now - t0) / 400); el.lastChild.textContent = fmt(Math.round(r[1] * f)); if (f < 1 && el.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, 300 + i * 380));
  const tEnd = 300 + rows.length * 380;
  setTimeout(() => { const f = $('libFill'); if (f) f.style.width = libTo + '%'; }, tEnd - 200);
  if (typeof warResAnim === 'function') warResAnim(tEnd - 400); // liberation bar slides to its new value
  if (medal) setTimeout(() => { const m = $('medal'); if (!m) return; m.innerHTML = '<div class="medal ' + medal + '"><i></i><span>' + medal.toUpperCase() + ' MEDAL' + (G.medalNew ? '<small>NEW BEST</small>' : '') + '</span></div>'; AU.play('done'); }, tEnd + 200);
  let gone = false;
  const go = () => { gone = true; removeEventListener('keydown', onKey); startMission(missionLevel()); G.started = false; $('hud').classList.add('hidden'); showStart(); };
  const onKey = e => { if (e.code === 'Enter' && G.state === 'over' && $('againBtn')) { e.preventDefault(); go(); } };
  setTimeout(() => { if (!gone) addEventListener('keydown', onKey); }, 600); // a held key from the fight doesn't skip the screen
  $('againBtn').onclick = go;
}

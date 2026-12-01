# Clean the City

A first-person browser game: clean a city square buried in ~161,000 pieces of litter, empty your bag at the Recycling Center for coins, and buy better tools, upgrades and robots. The game runs from a single `index.html`, using three.js r128 from a CDN (`examples/js` add-ons: EffectComposer, RenderPass, ShaderPass, CopyShader, Sky). It has no build step.

## Code layout (inside one `<script>`, one async IIFE, shared scope)
Section markers look like `/* ===================== update ===================== */`. They come in this order:

utils, data (TOOLS / UPG / AUTO), state (`S` save object, derived stats, `HOOK` + `fire()`, `ENV`), renderer / scene, textures, geometry helpers, world gen (`grid`, `hAt`, `cellFree`), map meshes, props, recycling station, trash, flow field, player & tool rig, particles, audio, game state, entity models, input, update, visuals per frame, fx canvas, minimap, icons, shop, HUD, welcome / win, then MODULE A–F, then loop.

**Trash** uses typed arrays per item: `sx sz sy sox soz salive sgold sty …`. It is drawn as instanced chunks with LOD and compaction. Use `restSlot(i)` after moving an item and `hideSlot(i)` after it dies.

**Modules** each live between their own markers and register on hooks: `HOOK.update/visuals/collect/pick/sell/key/mouse/buy/fx/hud/start/mini`.
- A: missions, districts, events, achievements.
- B: game feel, day/night, wind, audio bed, photo mode.
- C: perfect clicks, right-click abilities, gadgets, tool hotkeys, prestige.
- D: realistic ground and facade shaders, interior-mapped windows, grading, reacts to `ENV`.
- E: outer city blocks, cars, street furniture. Solid objects write to `grid`; trash is relocated within `MAXD`; the flow field is rebuilt.
- F: weather (writes `ENV`), wildlife, spatial audio, camera and arm sway, footsteps.

## Rules
- Trash never respawns. The city must always be able to reach 100% clean.
- No walking pedestrians; the player asked for them to be removed.
- Performance matters. Avoid per-frame loops over all items and per-frame allocations. Prefer instanced or merged meshes and fake lights over real ones. Dynamic resolution and auto quality live in `loop()`.
- Saves are stored in localStorage under `cleanTheCityFPS_v2` (plus `_t` for trash bits and `_prestige`). Keep old saves loading.
- `window.__g`, `__gA` … `__gF` are debug handles for testing in the browser console.

## Suggested next step
Split `index.html` into ES modules / separate files (keeping it runnable with no build step or with a tiny one), one file per section or module.

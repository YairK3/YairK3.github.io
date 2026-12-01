# Clean the City

A first-person browser game: clean a city square buried in ~161,000 pieces of litter, empty your bag at the Recycling Center for coins, and buy better tools, upgrades and robots. Everything for the game lives in `assets/games/clean_the_city/`, and the entry page is `index.html` (served at `/assets/games/clean_the_city/`). It uses three.js r128 from a CDN (`examples/js` add-ons: EffectComposer, RenderPass, ShaderPass, CopyShader, Sky). It has no build step.

## Code layout (no build step)
Paths are relative to this folder.
- `index.html`: the markup, the three.js CDN tags, and a small inline loader. It uses relative paths, so the folder can move as a whole.
- `style.css`: all styles.
- `js/NN-section.js`: one file per section. The loader runs them in order, as classic scripts that share one global scope. Each file can use anything declared in earlier files, but not anything from a later file while it is loading (calling later code from inside functions is fine). The loader's `FILES` list says which loading message shows before which file. To add a file, add it to `FILES`.
- The loader adds `?v=VER` to every `js/` URL and `style.css` carries the same tag. Bump `VER` (and the stylesheet tag) in `index.html` whenever any of those files change, so browsers never run a mix of cached old files and new ones.
- Because the scope is global, top-level names must not clash with non-configurable `window` properties (e.g. `top`).

Each file holds one section, headed by a marker like `/* ===================== update ===================== */`. The sections come in this order:

utils, data (TOOLS / UPG / AUTO), state (`S` save object, derived stats, `HOOK` + `fire()`, `ENV`, `MODE`, `DEV`), renderer / scene, textures, geometry helpers, world gen (`grid`, `hAt`, `cellFree`, `TOP`), map meshes, props, recycling station, trash, flow field, player & tool rig, particles, audio, game state, entity models, input, update, visuals per frame, fx canvas, minimap, icons, shop, HUD, welcome / win, then MODULE A–I, then loop.

**Trash** uses typed arrays per item: `sx sz sy sox soz salive sgold sty …`. It is drawn as instanced chunks with LOD and compaction. Use `restSlot(i)` after moving an item and `hideSlot(i)` after it dies.

**Player movement**: hitbox radius `P_R` (0.22 m). `TOP` holds the walkable top height of some solid cells (cars, benches, dumpsters; filled in world gen and module E). `blockedP` / `movePlayer` / `groundAt` let the player step up to 0.35 m while walking and pull up 0.55 m while airborne, so a jump reaches car hoods and roofs. Other solid cells stay walls.

**Robots** (`updBot`): ground robots collide with radius `BOT_R` (0.24 m, under half a cell, so they fit every gap the flow field uses). Always drop a target with `botFree(r)` so its claim (`sclaim`) is released. `botUnstick` makes stuck robots detour, skip unreachable trash for 12 s, step out of obstacles, and as a last resort hop to a free spot nearby.

**Modules** each live between their own markers and register on hooks: `HOOK.update/visuals/collect/pick/sell/key/mouse/buy/fx/hud/start/mini/save`. `fire('save')` runs at the start of `save()`, so a module can write its state into `S` there.
- A: missions, districts, events, achievements.
- B: game feel, day/night, wind, audio bed, photo mode.
- C: perfect clicks, the right-click ability (Line Clean, the same for every tool: grabs a strip ahead whose length and width grow with reach and area), gadgets (the Trash Magnet has a 90 s cooldown, `S.c.mcd`), tool hotkeys, prestige.
- D: realistic ground and facade shaders, interior-mapped windows, grading, reacts to `ENV`.
- E: outer city blocks, cars, street furniture. Solid objects write to `grid`; trash is relocated within `MAXD`; the flow field is rebuilt.
- F: weather (writes `ENV`), wildlife, spatial audio, camera and arm sway, footsteps, moving traffic on the perimeter roads (north-south lanes turn onto the riverside road; nothing may drive across the river).
- G: conveyor belts (shop: Robots tab). B toggles build mode (`MODE.build`, which also idles module C's abilities and hotkeys). Pieces sit on a 2 m tile grid and point one of four ways. A bag emptied next to a belt rides it as bundles, which are sold when they leave a belt inside the drop-off zone. Belts are walk-through and never touch `grid` or the flow field. Placing one moves trash out of its footprint within `MAXD`. Save key `S.g`.
- I: city image, after Kevin Lynch's five elements: a river edge south of the map (module E skips the outer blocks there, the skyline leaves it clear, and the backdrop and asphalt planes are cut around it), rooftop landmarks (Recycling Beacon, Old Town Clock, TV Tower, St. Cobble Spire), four named nodes at the main crossings (roundels and solid lantern posts), district-coloured lamp banners, and the orange Plaza Ring path. The minimap draws all five. Painted lines sit at ground + 0.0015 with polygon offset, below the lowest litter, so they never hide trash. Keep new map features in the same colour language (orange paths/nodes, pink landmarks, blue edge).
- H: developer mode. Typing the code (`DEV_CODE` in the module) into the pause menu unlocks free-roam flying (V) and unlimited money. The unlock is remembered in localStorage (`KEY+'_dev'`). Unlimited money never reaches the save: the real balance is written while saving.

## Rules
- Trash never respawns. The city must always be able to reach 100% clean.
- World generation must be deterministic: use the seeded `mulberry` generators (`R()`), never `Math.random()`/`rnd()`, for anything that places objects, writes `grid`, or creates trash. Saved trash bits are indexed by item, and `WSIG` (a signature of the trash layout, stored as `S.wsig`) refuses bits saved from a different world.
- No walking pedestrians; the player asked for them to be removed.
- Performance matters. Avoid per-frame loops over all items and per-frame allocations. Prefer instanced or merged meshes and fake lights over real ones. Dynamic resolution and auto quality live in `loop()`.
- Auto-Ship is a levelled upgrade (`shipVal`, `shipCd`): it starts at 30% value every 120 s. Its cooldown is `S.shipT`.
- Saves are stored in localStorage under `cleanTheCityFPS_v2` (plus `_t` for trash bits and `_prestige`). Keep old saves loading.
- `window.__g`, `__gA` … `__gI` are debug handles for testing in the browser console.

## History and docs
- Git history is the full record of code changes. Use `git log --follow -- assets/games/clean_the_city/index.html` or `git log -- assets/games/` to see what changed before.
- `CHANGELOG.md` is the short, readable summary. With any change a player would notice (new feature, tool, module, balance or save change) or a structural code change, add one line under today's date heading (`## YYYY-MM-DD`, newest first; create the heading if missing) in the same commit. Start the line with `New:`, `Changed:`, `Fixed:`, `Removed:` or `Code:`. Skip tiny tweaks and internal refactors nobody would notice.
- Write commit messages that say what changed in the game and where, e.g. "Add weather module: rain, fog, thunder; writes ENV". Avoid vague messages like "update game".
- Keep this file describing the current state. When a change affects the file layout, a module's role, or a rule, update this file in the same commit. Don't add history here.

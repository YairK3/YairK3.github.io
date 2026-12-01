# Clean the City

A first-person browser game: clean a city square buried in ~161,000 pieces of litter, empty your bag at the Recycling Center for coins, and buy better tools, upgrades and robots. Everything for the game lives in `assets/games/clean_the_city/`, and the entry page is `index.html` (served at `/assets/games/clean_the_city/`). It uses three.js r128 from a CDN (`examples/js` add-ons: EffectComposer, RenderPass, ShaderPass, CopyShader, Sky). It has no build step.

## Code layout (no build step)
Paths are relative to this folder.
- `index.html`: the markup, the three.js CDN tags, and a small inline loader. It uses relative paths, so the folder can move as a whole.
- `style.css`: all styles.
- `js/NN-section.js`: one file per section. The loader runs them in order, as classic scripts that share one global scope. Each file can use anything declared in earlier files, but not anything from a later file while it is loading (calling later code from inside functions is fine). The loader's `FILES` list says which loading message shows before which file. To add a file, add it to `FILES`.
- Because the scope is global, top-level names must not clash with non-configurable `window` properties (e.g. `top`).

Each file holds one section, headed by a marker like `/* ===================== update ===================== */`. The sections come in this order:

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

## History and docs
- Git history is the full record of code changes. Use `git log --follow -- assets/games/clean_the_city/index.html` or `git log -- assets/games/` to see what changed before.
- `CHANGELOG.md` is the short, readable summary. With any change a player would notice (new feature, tool, module, balance or save change) or a structural code change, add one line under today's date heading (`## YYYY-MM-DD`, newest first; create the heading if missing) in the same commit. Start the line with `New:`, `Changed:`, `Fixed:`, `Removed:` or `Code:`. Skip tiny tweaks and internal refactors nobody would notice.
- Write commit messages that say what changed in the game and where, e.g. "Add weather module: rain, fog, thunder; writes ENV". Avoid vague messages like "update game".
- Keep this file describing the current state. When a change affects the file layout, a module's role, or a rule, update this file in the same commit. Don't add history here.

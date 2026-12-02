# Liberty Soldier

A 2D top-down shooter inspired by Helldivers. The player drops onto an alien planet, uploads data at 3 uplink terminals, destroys the hive nests, then goes to extraction, calls in the shuttle with an arrow code, survives a 60 s countdown and boards. Hold Space and type arrow-key codes to call in airstrikes, an orbital barrage, weapon drops, a sentry and resupply. PC only (keyboard and mouse); there are no touch controls. Plain `<canvas>`, no libraries, no build step. Served at `/assets/games/liberty_soldier/`. Its cover picture on the projects page is `/assets/images/libertysoldier_thumbnail.png` (drawn in JS Paint).

## Code layout
- `index.html`: markup for the HUD and screens, plus the inline loader. Bump `VER` in the loader **and** the `style.css?v=` tag whenever any js/ or css file changes.
- `style.css`: all styles (HUD, screens, a compact rule for short windows such as the projects-page iframe).
- `js/` (classic scripts sharing one global scope, loaded in order):
  - `01-core.js`: math helpers, `mulberry32`, the `SAVE` object and `saveGame()`, keyboard and mouse state (`keys`, `mouse`, `input` hooks), and `AU` (synthesised WebAudio sounds, `AU.play(name)`).
  - `02-data.js`: `WEAPONS` (rifle plus support weapons; flags `flame`, `pierce`, `blast`, `backblast`), `CALLINS` (19 stratagems: `kind`, `pod`, `icon` = a key of `ICON`, `cat` = strike/defense/weapon/supply/extract, `desc`; **no code may be a prefix of another**, checked with a console warning at load), `DEFAULT_LOADOUT`, `ALIENS`, the single `PALETTES` entry, planet name parts.
  - `03-world.js`: `genWorld(level)` builds the planet from a seeded RNG: start, extraction, terminals, nests (with creep radius, edge, veins, eggs, spores), sinkhole maws, acid pools, angular rocks (`out`/`top` vertex arrays), craters, haze patches, pebbles, lava cracks, bones, plus a rock grid. Collision helpers: `pushOut`, `rockHit`, `freeSpot`.
  - `04-entities.js`: the global state `G`, pools (`BULLETS`, `PARTS`, `DECALS`), `msg()`, the player (movement, weapons incl. flame/pierce bullets, grenades, stims, death and respawn), aliens (AI, stun, shield-dome push-out, spatial grid `AG` + `queryAliens` filling `NEAR`), bullets, nests, `explode()` (hurts the player too: friendly fire). `damageAlien`/`damageNest`/`hurtPlayer` take a `quiet` flag for damage over time (no particles or sound).
  - `05-callins.js`: stratagems. Loadout (`MAX_LOADOUT` = 5, `buildActive()` sets `G.active` = loadout + extraction), the arrow-code menu (`openMenu`, `menuArrow`, `throwBeacon`), beacons, scheduled strikes (`G.strikes`, optional `fire` leaves a napalm patch), drop pods and pickups, sentries (`type` `sentry` or `mortar`), area effects (`G.fires`, `G.lasers`, `G.beams`, `G.mines`, `G.shields`), `startExtraction`.
  - `06-mission.js`: `startMission(level)`, `spawnGroup`, objectives and phases (`G.phase`: `obj` → `exfil`), breach waves, extraction and shuttle, `endMission` (writes the save).
  - `07-art.js`: the look of the world, after the reference image: grey rock ground texture, warm haze, craters, glowing lava cracks, acid pools, bones, toothed sinkhole maws, purple hive creep with cyan veins/spores/eggs (baked per nest by `buildWorldArt`), spiked purple nest domes, faceted boulders, orange beetle aliens (drawn ~1.35x their hitbox), sentries, stratagem area effects. Static parts are drawn once into offscreen canvases.
  - `08-render.js`: canvas sizing (`VW`, `VH`, `SCALE`, `DPR`, `QUALITY`), the draw order, terminals, extraction, pods, beacons (`BEACON_RADIUS`), bullets, particles, explosions, jets, shuttle, player, minimap, screen-edge markers, crosshair.
  - `09-hud.js`: DOM HUD (`HUD.set` only touches the DOM when a value changes): the **stratagem panel** top-left (Reinforce row + `G.active`), the **weapon panel** bottom-left, inline SVG icons (`ICON`, `WSIL`, `SMALL`, colours in `CAT`), the briefing screen with the **loadout picker** (`loadoutHtml`/`bindLoadout`), pause and result screens. After a mission the result screen goes back to the briefing so the loadout can be changed.
  - `10-main.js`: key and mouse bindings, the main loop with auto quality, boot, `window.__g`.

## Rules for this game
- **Order inside a frame:** `buildAlienGrid` → player → aliens (which compact the alien array at the end) → `buildAlienGrid` again → bullets → call-ins → effects → mission → HUD. Grid indices are only valid until the next compaction, so rebuild the grid after anything that removes aliens before querying again.
- `queryAliens` writes into the shared `NEAR` array. Don't call anything that queries (e.g. `explode`) while iterating `NEAR`; collect the hit first and act after the loop (see `updateBullets`).
- World layout comes only from `genWorld`'s seeded RNG (seed from the level), so mission N is the same planet every time. Alien spawns and effects may use `Math.random()`.
- Rocks keep a 70-unit gap between each other and stay 170+ units from key points (start, extraction, terminals, nests), so everything is always reachable.
- Hot paths avoid allocations: bullets, particles and decals are fixed pools.
- Explosions (strikes, pods, grenades, rockets) hurt the player at 45% damage. The strafing run crosses the throw direction so it never sweeps back over the thrower.
- Esc: cancels a ready beacon, then closes the call-in menu, then pauses. The game pauses itself on blur or when the tab is hidden.

## Save
`localStorage['hive_drop_v1']` (the key keeps the game's first name, Hive Drop, so old saves load; don't rename it): `{ level, best, wins, kills, deaths, sound, loadout }` (`loadout` = up to 5 stratagem ids; invalid ids are dropped by `cleanLoadout`), merged over defaults on load. Only written when a mission ends or sound is toggled; there is no mid-mission save.

## Debug
`window.__g`: `G`, `SAVE`, `CM`, `startMission(level)`, `spawnAlien(type,x,y,aggro)`, `spawnGroup`, `explode`, `menuArrow('U')`, `win()` (completes all objectives), `tp(x,y)`, `god()`.

## Docs
Keep this file describing the current state. Add a line to `CHANGELOG.md` for any change a player would notice.

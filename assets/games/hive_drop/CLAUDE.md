# Hive Drop

A 2D top-down shooter inspired by Helldivers. The player drops onto an alien planet, uploads data at 3 uplink terminals, destroys the hive nests, then goes to extraction, calls in the shuttle with an arrow code, survives a 60 s countdown and boards. Hold Space and type arrow-key codes to call in airstrikes, an orbital barrage, weapon drops, a sentry and resupply. PC only (keyboard and mouse); there are no touch controls. Plain `<canvas>`, no libraries, no build step. Served at `/assets/games/hive_drop/`.

## Code layout
- `index.html`: markup for the HUD and screens, plus the inline loader. Bump `VER` in the loader **and** the `style.css?v=` tag whenever any js/ or css file changes.
- `style.css`: all styles (HUD, screens, a compact rule for short windows such as the projects-page iframe).
- `js/` (classic scripts sharing one global scope, loaded in order):
  - `01-core.js`: math helpers, `mulberry32`, the `SAVE` object and `saveGame()`, keyboard and mouse state (`keys`, `mouse`, `input` hooks), and `AU` (synthesised WebAudio sounds, `AU.play(name)`).
  - `02-data.js`: `WEAPONS`, `CALLINS` (each has `icon` = a key of `ICON` and `cat` = strike/weapon/defense/supply/extract; codes use the letters U/D/L/R; **no code may be a prefix of another**), `ALIENS`, `PALETTES`, planet name parts.
  - `03-world.js`: `genWorld(level)` builds the planet from a seeded RNG: start, extraction, terminals, nests, rocks (Path2D) and decor, plus a rock grid. Collision helpers: `pushOut`, `rockHit`, `freeSpot`.
  - `04-entities.js`: the global state `G`, pools (`BULLETS`, `PARTS`, `DECALS`), `msg()`, the player (movement, weapons, grenades, stims, death and respawn), aliens (AI, spatial grid `AG` + `queryAliens` filling `NEAR`), bullets, nests, `explode()` (hurts the player too: friendly fire), effects.
  - `05-callins.js`: the call-in menu (`CM` = `G.menu`, `openMenu`, `menuArrow`, `throwBeacon`), beacons, scheduled strikes, drop pods, pickups, sentry turrets, `startExtraction`.
  - `06-mission.js`: `startMission(level)`, `spawnGroup`, objectives and phases (`G.phase`: `obj` → `exfil`), breach waves, extraction and shuttle, `endMission` (writes the save).
  - `07-render.js`: canvas sizing (`VW`, `VH`, `SCALE`, `DPR`, `QUALITY`), world drawing, minimap, screen-edge objective markers, crosshair.
  - `08-hud.js`: DOM HUD (`HUD.set` only touches the DOM when a value changes): the **stratagem panel** top-left (header, Reinforce row with lives badge, one row per call-in: square category-coloured icon, upper-case name, arrow code or cooldown; rows that don't match the code being typed fade out) and the **weapon panel** bottom-left (grenades, magazines, rounds, weapon silhouette, `W1`/`W2` slot box, bracketed health bar, stims). Icons are inline SVG in `ICON`, `WSIL` and `SMALL`; category colours in `CAT`. Also the start/pause/result screens.
  - `09-main.js`: key and mouse bindings, the main loop with auto quality, boot, `window.__g`.

## Rules for this game
- **Order inside a frame:** `buildAlienGrid` → player → aliens (which compact the alien array at the end) → `buildAlienGrid` again → bullets → call-ins → effects → mission → HUD. Grid indices are only valid until the next compaction, so rebuild the grid after anything that removes aliens before querying again.
- `queryAliens` writes into the shared `NEAR` array. Don't call anything that queries (e.g. `explode`) while iterating `NEAR`; collect the hit first and act after the loop (see `updateBullets`).
- World layout comes only from `genWorld`'s seeded RNG (seed from the level), so mission N is the same planet every time. Alien spawns and effects may use `Math.random()`.
- Rocks keep a 70-unit gap between each other and stay 170+ units from key points (start, extraction, terminals, nests), so everything is always reachable.
- Hot paths avoid allocations: bullets, particles and decals are fixed pools.
- Explosions (strikes, pods, grenades, rockets) hurt the player at 45% damage. The strafing run crosses the throw direction so it never sweeps back over the thrower.
- Esc: cancels a ready beacon, then closes the call-in menu, then pauses. The game pauses itself on blur or when the tab is hidden.

## Save
`localStorage['hive_drop_v1']`: `{ level, best, wins, kills, deaths, sound }`, merged over defaults on load. Only written when a mission ends or sound is toggled; there is no mid-mission save.

## Debug
`window.__g`: `G`, `SAVE`, `CM`, `startMission(level)`, `spawnAlien(type,x,y,aggro)`, `spawnGroup`, `explode`, `menuArrow('U')`, `win()` (completes all objectives), `tp(x,y)`, `god()`.

## Docs
Keep this file describing the current state. Add a line to `CHANGELOG.md` for any change a player would notice.

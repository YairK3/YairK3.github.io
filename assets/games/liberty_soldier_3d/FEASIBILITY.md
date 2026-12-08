# Liberty Soldier in 3D: feasibility test

**Verdict: feasible, and cheaper than a rewrite.** Keep the 2D simulation as it is and put a Three.js renderer with a third-person camera on top. The prototype in this folder runs the **real game**, unmodified: missions, bugs, AI, weapons, stratagems, HUD and audio. Only `draw()` was swapped, plus 3 small hooks. The expensive part is the art (models and animation), not the code.

## What the prototype is
- `index.html` loads the live game's `js/01–10` and `style.css` from `../liberty_soldier/` (via `<base>`), then `main3d.js`, then the unchanged `11-main.js` loop.
- `main3d.js` (~420 lines) replaces `draw(dt)` with a Three.js scene and patches these at runtime (the live files are untouched):
  1. `screenToWorld()` returns the ground point under the screen-centre crosshair (a raycast from the camera), so every aim-based system (shooting, grenades, beacon throws, `aimPoint`) works with no other changes.
  2. `updatePlayer` / `startDive`: one line each, so WASD moves relative to the camera.
  3. `addLight()` also feeds a fixed pool of 3D point lights (muzzle flashes, explosions).
- Controls: click to capture the mouse (pointer lock). Mouse turns the camera, and the soldier faces where the camera looks. WASD moves relative to the camera. Everything else keeps its current key. Esc / losing pointer lock pauses.
- Drawn: ground with fog per biome, sun shadows, rocks extruded from the game's own `out`/`top` polygons (one merged mesh), uplinks, extraction pad, nests (mounds, glowing throats, spore stalks), caches, props, a placeholder soldier (walk cycle, dive, ragdoll, drop pod, flashlight), every bug as instanced meshes (body, head, eyes, 6 animated legs; hit flash, burning, emerging), tracers, all game particles (smoke, fire, sparks, debris), explosions, beacons with light columns, pods, turrets, fire, gas and shield domes.
- Not drawn yet: jets and the Heron shuttle, acid pools and lava cracks, corpses and scars, telegraph lanes, strike footprints and the aim preview, bug alert icons, the tactical map, menu-canvas art.

## Reuse
| Part | Lines | 3D |
|---|---|---|
| 01 core, 01a audio, 02 data, 03 world, 05 call-ins, 06 mission | ~2,270 | **Reused as is** |
| 04 entities (player, bugs, bullets) | ~1,000 | **Reused**, 1 hook for camera-relative movement |
| 10 HUD (DOM panels, compass, minimap, menus) | ~750 | **Reused as is.** The HUD works unchanged over the 3D view |
| 11 main (input, loop, auto quality) | ~140 | **Reused as is** |
| 07 art, 08 fx, 09 render (2D canvas drawing) | ~2,935 | **Replaced** by the 3D renderer |

About **55% of the code carries over untouched**. The 45% that's replaced is all drawing code.

## Design gaps a full version must solve
- **Height:** the simulation is flat 2D. Bullets fly at a fixed height, so pitch doesn't matter to hits, and jumps and hunter leaps are faked visually. That's fine for a Helldivers-style game. Real terrain height (hills, cover you can shoot over) would mean changing the simulation.
- **Seeing behind you:** top-down shows 360° and bugs attack from every side. In third person, bugs behind you are invisible. You'd need the existing hit-direction chevrons to be more prominent, maybe audio cues, and possibly slower flankers, lower bug density or less damage on Normal.
- **Stealth:** the sight cones were tuned for a top-down overview. They need retuning, since the player now sees less.
- **Stratagem throws:** the aim preview (circle/lane footprint) has to become a 3D decal on the ground. It's straightforward, but needed.
- **Camera collision:** the camera currently clips into big rocks. It needs a simple pull-in raycast.
- **Over-the-shoulder parallax:** handled by aiming at the ground point under the crosshair, which works well.

## Performance (measured in a headless cloud browser on a **software** GPU, so fps is meaningless there; CPU numbers are the useful part)
| Scene | CPU per frame |
|---|---|
| Current 2D game, ~110 bugs firing | 6.5 ms (includes 2D canvas raster) |
| 3D prototype, ~110–125 bugs firing | 2.5–4.5 ms (sim 0.7–1.0, render 1.4–3.2) |

At ~110 bugs the scene was 33–150 draw calls and 110–135k triangles. That's very light for any Mac GPU, including Intel integrated ones, and WebKit (Safari and the desktop app's WKWebView) supports WebGL2. The existing auto-quality (`QUALITY`) already drives the 3D pixel ratio. Expected: a solid 60 fps on Macs from roughly 2017 on. This **needs confirming on the real Mac app**, which I didn't run, as asked.

## Art and asset needs (the real cost)
- Soldier: a rigged low-poly model with run, sprint, dive, reload, throw, melee, ragdoll and death animations. Sources: Mixamo for animations, a CC0 or paid model, or commission one.
- 7 bug types, rigged, with walk, attack and death, plus the titan. The instanced primitives are a placeholder.
- Weapons (8+), pods, turrets, terminal, Heron shuttle, jets, props.
- Terrain: textures per biome, possibly heightmapped dunes for silhouette, and rock models.
- VFX: billboard explosions and smoke (the 2D sprite code in 08-fx is a good reference), decals for scorch and craters.
- Load size: three.js is 0.75 MB (vendored here, MIT). Models as glTF/GLB would add a few MB.

## Effort (one developer working with Claude, rough)
| Step | Time |
|---|---|
| Renderer to feature parity with 2D (all effects, footprints, telegraphs, corpses, jets, Heron, camera collision, settings) | 1–2 weeks |
| Gameplay retune for third person (density, flanking, stealth, HUD cues), plus playtesting | 1–2 weeks |
| Art: models and animations, from store or Mixamo assets, kept in the same style | 2–4 weeks (or months if custom-made) |
| Mac app check and performance pass | 2–3 days |

## Recommendation
Go ahead, **as a second mode first rather than a replacement**: ship "Liberty Soldier 3D" as a separate page that shares the same `js/01–06` and `10`–`11`, so both views stay in sync. Then:
1. Add the 3 hooks properly to the live code (`MOVE_XFORM`, an aim provider, and a `draw` switch) so the patching isn't needed.
2. Bring the renderer to parity and add camera collision.
3. Run a third-person balance pass.
4. Replace placeholders with rigged models, starting with the soldier and the skitter.

Swap the main game over only once 3D plays better. The risk is low because the simulation, which is the hard part, is already proven to work unchanged.

# Clean the City changelog

Changes that matter to a player or to whoever works on the game next, newest first. One line per change. See [CLAUDE.md](CLAUDE.md) for how to add entries.

## 2026-12-01
- Fixed: traffic drove across the river; north-south cars now turn along the riverside road.
- Fixed: a row of market stalls stood outside the map on the perimeter road.
- Fixed: the camera walked into the park trees' leaves; park trees are taller with raised canopies.
- Changed: no floating arms or aim ring while flying in developer mode.
- New: the city map follows Kevin Lynch's five elements: a river with bridges along the south edge, four rooftop landmarks (Recycling Beacon, Old Town Clock, TV Tower, St. Cobble Spire), four named crossings with roundels and lantern posts, district-coloured lamp banners, and the orange Plaza Ring trail. The minimap shows them all. Saves stay valid.
- Fixed: progress (cleaned trash) was lost on reload because the park's trees, bushes and flower beds were placed with Math.random, so the world changed every load. Saves now also carry a world signature.
- Fixed: you kept walking on your own after a ⌘ shortcut or switching apps (stuck keys).
- Fixed: the basketball court fence had no collision between posts; the sweeper also can no longer be unstuck through a fence.
- Fixed: stripes across the ground when flying high (z-fighting with the backdrop plane).
- Changed: Auto-Ship starts weak (30% value, once every 120 s) and has 10 upgrade levels, up to 75% value every 16 s.
- Changed: the right-click ability is now Line Clean for every tool: it cleans a long strip straight ahead.
- Changed: the Trash Magnet has a 90 s cooldown between throws.
- Fixed: the clock pill shown while speeding up time no longer hides under the ability card.
- New: developer mode, unlocked with a code in the pause menu: free-roam flying (V) and unlimited money.
- New: conveyor belts (Robots tab: Conveyor Belts, Belt Motors). Press B to build, hold and drag to draw a path, R to rotate, right-click to remove. Empty your bag next to a belt and it rides to the Recycling Center to be sold.
- New: jump onto cars, benches and dumpsters; you can reach car hoods and roofs.
- Changed: smaller player hitbox, so you no longer get stuck between objects.
- Changed: cleaner HUD: slimmer mission cards, a compact ability card, softer shadows, and the controls hint fades after 45 seconds of play.
- Removed: the screen swirl distortion when using a vacuum tool.
- Fixed: robots and drones no longer stop working (claims on trash were never released) or get stuck on poles while returning to the station.
- Code: game files load with a version tag, so a browser never mixes cached old files with new ones.
- Code: moved all game files into `assets/games/clean_the_city/`. The entry page is now `index.html`, and the game's URL is `/assets/games/clean_the_city/` (was `/assets/games/clean_the_city.html`).
- Code: added a "History and docs" section to CLAUDE.md (commit messages, keeping docs current, this changelog).
- Code: split the single page into `style.css` and 33 section files in `js/`, loaded in order by the entry page. No build step; gameplay and saves unchanged.
- New: Module F, immersion, life and weather: weather that changes over time, wildlife, spatial audio, camera and arm sway, footsteps.
- New: Module E, world objects and detail: outer city blocks, cars and street furniture.
- New: Module D, realistic surfaces and lighting: ground and facade shaders, windows with interiors, colour grading that reacts to weather.
- New: first version. First-person cleanup of a city square with ~161,000 pieces of litter, the Recycling Center, the shop (tools, upgrades, robots), plus Module A (missions, districts, events, achievements), Module B (game feel, day/night, photo mode) and Module C (perfect clicks, abilities, gadgets, prestige).

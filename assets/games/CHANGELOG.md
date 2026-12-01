# Clean the City changelog

Changes that matter to a player or to whoever works on the game next, newest first. One line per change. See [CLAUDE.md](CLAUDE.md) for how to add entries.

## 2026-12-01
- Code: added a "History and docs" section to CLAUDE.md (commit messages, keeping docs current, this changelog).
- Code: split the single page into `clean_the_city/style.css` and 33 section files in `clean_the_city/js/`, loaded in order by the entry page. No build step; gameplay and saves unchanged.
- New: Module F, immersion, life and weather: weather that changes over time, wildlife, spatial audio, camera and arm sway, footsteps.
- New: Module E, world objects and detail: outer city blocks, cars and street furniture.
- New: Module D, realistic surfaces and lighting: ground and facade shaders, windows with interiors, colour grading that reacts to weather.
- New: first version. First-person cleanup of a city square with ~161,000 pieces of litter, the Recycling Center, the shop (tools, upgrades, robots), plus Module A (missions, districts, events, achievements), Module B (game feel, day/night, photo mode) and Module C (perfect clicks, abilities, gadgets, prestige).

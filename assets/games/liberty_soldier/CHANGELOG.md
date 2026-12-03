# Changelog

## 2026-12-03
- Changed: much less text: a one-line objective summary on the briefing screen, short in-game messages, shorter tutorial steps, no hint lines that repeat the tutorial.
- New: the tutorial's last page shows the three objectives (Upload data, Destroy the hive nests, Extract) big and colour-coded.
- Fixed: the automatic graphics fallback only measures speed during real play, so menus or a background tab no longer switch lighting off.
- Changed: destroying hive nests now weakens the aliens: breaches, uplink defenders and extraction waves get smaller and rarer with every nest you destroy (down to 30% with all nests gone). Before, they grew.
- New: uplink rewards: the 1st and 2nd uplink each give 2 Napalm Barrages, the 3rd a Tactical Nuke (huge blast, kills nests). They appear in the stratagem list with a uses badge and don't take a loadout slot.
- Changed: attack stratagems land much faster after the beacon lands (e.g. Strafing Run 0.35 s, Precision Strike 0.8 s, Orbital Barrage starts after 1 s) and beacons fly faster, so strikes can be placed precisely.
- New: AAA-style graphics: dusk lighting with a soldier flashlight, glowing lava, hives, acid, alien eyes and projectiles, bloom, soft sprite smoke and additive fire, fireballs with shock rings, embers, debris, shell casings, impact flashes, drifting fog and dust, colour grading and film grain, ambient occlusion under rocks, a more detailed soldier with a flowing cape and glowing visor.
- New: Graphics High/Low in the pause menu; lighting turns itself off if the game runs slowly.
- New: difficulty slider on the briefing screen (Easy, Normal, Hard, Extreme). Hard is the old balance; the default is now Normal.
- New: melee on V or the middle mouse button: combat knife (fast, deadly) or fists (knock back and daze), chosen on the briefing screen.
- New: interactive tutorial (10 steps) at the start of the first mission, or whenever "Play the tutorial" is ticked; no aliens attack while it runs.
- Code: new 08-fx.js; render, hud and main renumbered to 09, 10, 11.

## 2026-12-02
- Changed: the game is now called Liberty Soldier (was Hive Drop); it lives in `assets/games/liberty_soldier/`. Saves carry over.
- New: 11 more stratagems: Precision Strike, Napalm Strike, Heavy Bomb, Orbital Laser, Stun Field, Mortar Sentry, Minefield, Shield Dome, Flamethrower, Railgun, Grenade Launcher.
- New: loadout picker on the briefing screen: choose up to 5 stratagems (saved); extraction is always added.
- Changed: new world look: grey cratered rock, glowing lava cracks, acid pools, bones, sinkhole maws, purple hive creep with glowing veins, spores and eggs, spiked hive domes, faceted boulders, orange beetle aliens.
- Code: split rendering into 07-art.js (world look) and 08-render.js; hud and main are now 09 and 10.
- Fixed: aliens digging out of the ground could crash a frame (negative size) and make the screen flicker.
- Changed: new HUD: stratagem list top-left (icons, names, arrow codes, cooldowns, Reinforce count) and a weapon panel bottom-left (grenades, magazines, rounds, weapon silhouette, health bar, stims). Call-ins are now called stratagems in the UI.
- New: Hive Drop, a top-down alien shooter for PC (keyboard and mouse). Seeded planets, 3 uplink terminals to defend, hive nests to destroy, then extraction with a 60 s hold-out and shuttle boarding.
- New: arrow-code call-ins (hold Space): Strafing Run, Cluster Bomb, Orbital Barrage, Sentry Turret, Machine Gun, Rocket Launcher, Resupply, Call Extraction.
- New: three alien types (skitters, spitters that shoot acid, brutes that charge), breach waves that get harder each mission, 5 reinforcements per mission.
- New: rifle, grenades, stims, sprint, minimap, objective markers, synthesised sound, pause menu with sound toggle, saved mission progress.

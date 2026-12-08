# Changelog

## 2026-12-16
- HUD: a new weapon panel with a big round counter, spare magazines as pips, an ammo bar that turns into a reload bar, a health bar that shows how much a hit took (a pale trail drains after it), your shield pack on the health bar and a stamina bar. The panel turns red at low health and green while a stim heals you.
- HUD: the crosshair has a ring that shows the magazine (red when low, yellow while reloading) and says RELOAD or NO AMMO when the magazine is empty.
- HUD: objective cards show progress pips and bars (uploads, extraction countdown, boarding, major order) and urgent ones pulse. The destroyer clock has a draining bar, with your kills and reinforcements under it. Kill streaks of 3 or more pop up.
- HUD: the compass has degree marks, a red N and no more overlapping distances (the nearest objective always shows its distance). Screen-edge arrows stay clear of the compass and weapon panel, labels sit on a plate and crowded labels hide instead of overlapping.
- HUD: a cleaner minimap with a grid, a view cone, lettered uplinks, nearby caches, beacons, samples and a pulsing extraction ring. While typing a code, the next arrow to press glows.
- Tactical map (Tab): grid letters and numbers, your grid square, mission progress and destroyer time in the header, labels for everything, a 50 m ring round you and a legend. The HUD steps back while it's open.
- Briefing: split into Mission, Loadout, Ship and Controls tabs (keys 1-4) beside the planet, with the objectives spelled out, your sample bank in the header and the difficulty on the deploy bar. Stratagem cards show their names (or unlock cost).
- Pause: shows mission status (destroyer time, uplinks, nests, kills, reinforcements, samples) next to your stratagem codes. Abandoning now needs a second click.
- Results: stats beside the medal and rewards; the liberation bar slides to its new value and the major order shows its progress. Enter continues.

## 2026-12-15
- Aiming: a ready stratagem shows its real blast area (a circle, or the lane a jet will bomb) and turns red with DANGER CLOSE when you're standing in it. Thrown strikes keep their area marked on the ground until the last bomb lands. Big strikes (Barrage, Heavy Bomb, Napalm Barrage, Nuke) throw farther and zoom the view out further.
- Calling: typing a full code for a stratagem that isn't ready now tells you why (cooldown time, out of uses, jammed) instead of just buzzing. Codes stay visible on cooldown, jammed stratagems are greyed out with a red slash, and you can keep walking with WASD while typing codes on the arrow keys. The last code key no longer walks your soldier off.
- New: Rocket Sentry (8 samples, 1 rare): fires rockets at armoured bugs for 60 s and cracks brutes and chargers.
- Sentries pick targets smarter: they shoot bugs hunting you first, look past rocks, leave unaware bugs alone, and the Machine Gun Sentry no longer wastes ammo on Bile Titans. The Mortar never aims near you and does half damage to you. Sentries show an ammo bar and range ring and beep when nearly spent.
- Heavy Bomb: 2 uses, 1500 damage, stuns what survives. Orbital Laser: shorter cooldown and keeps away from you. Orbital Barrage now really lasts 6 s. Shield Dome: cheaper, lasts 30 s, heals you 6 HP/s, and acid, bile and titan beams can't get through. Minefield: only bugs set off mines.
- Ship modules: Robotics now also improves shield domes and minefields; the Targeting Computer also widens Gas and Stun Field.
- Weapons and packs: rockets do 700 extra damage on a direct hit, and you carry 8. The jump pack recharges in 5 s and landing knocks small bugs away. The guard dog only shoots bugs it can hurt that are after you. Reloads keep going through jumps and dives. A weapon pod picks itself up when your support slot is empty, and dropped gear shows on the minimap.
- Progression: Easy now pays like Normal, a lost mission salvages half your common samples, and Precision Strike is in the starting loadout.
- Fixed: Stun Field no longer ignites gas. Stunned chargers no longer finish their charge. The Nuke and Barrage no longer stick to bugs. The ion storm no longer eats beacons that were already thrown. Death messages name your own fire, gas, laser, mines and sentries. The shield pack now stops the ragdoll when it soaks a blast. Resupply no longer removes the Engineering Bay's extra magazine.

## 2026-12-14
- Terrain: scorch marks, blast craters and your footprints now stay on the ground for the whole mission, and fresh craters glow as they cool.
- Terrain: each planet has its own ground: snow drifts and ice sheets on frost worlds, dark basalt flows with glowing embers on ash worlds, dry grass and amber resin on hive worlds. Frost nests sit in dark churned earth.
- Terrain: rocks have more varied shapes, rubble around their base and planet details (snow caps, sandstone layers, glowing fissures in darker basalt). Craters come in 4 shapes with rubble on the rim.
- HUD: the compass and minimap are sharp on high-resolution screens and the minimap has a targeting frame. Messages sit on a dark plate and fade out instead of flickering, banners get hazard stripes, and the HUD panels share one style. Stratagem icon colours match their beams.
- Menus: the deploy button and your stratagem picks stay at the bottom of the briefing while you scroll; ship modules and controls fold away. The planet is a proper sphere with stars, an orbit and a drop-zone marker, and weapon previews shoot at real bugs.
- Faster: the ground is now drawn once into cached tiles instead of being redrawn every frame (about 5× less ground drawing work).
- Graphics: jet strikes now drop their bombs as the jet passes overhead, and every incoming strike shows a falling streak and a growing shadow just before it hits. Meteors glow as they fall.
- Graphics: explosions throw a dust ring across the ground and hot debris; napalm and other fires leave rising smoke columns; smoke fades in softly.
- Graphics: burning bugs look charred and flicker orange, gassed bugs turn green (they no longer flash solid white), bug legs step at the speed they move, and the weak spot on brutes and chargers glows. Rock tops match each planet.
- Graphics: every weapon has its own shape in the soldier's hands, with recoil, a reload tilt and lowered arms while sprinting; the soldier walks and breathes more naturally, the jump pack fires flames, and a fallen soldier stays on the ground until the next pod.
- Graphics: soft bloom around bright lights, the screen slowly darkens towards dusk as the mission clock runs, ion storms turn the light blue with real lightning on the ground, and hot planets look warmer. Weather has depth: snow streaks in the wind, ash carries embers and spores glow.
- Graphics: the crosshair and markers have a dark outline so they stay readable on snow, and damage arrows stay red at low health. Low health now visibly drains the colour.
- Graphics: menus animate in, the result screen stamps its headline and drops the medal in, the title has a hazard stripe and buttons have cut corners.
- Faster: graphics quality now recovers on 60 Hz screens once the frame rate is fine again.

## 2026-12-13
- New: brutes and chargers have a weak spot on their back: hits from behind ignore armour and do 50% more damage. A Bile Titan's mouth is vulnerable while it charges and fires its beam.
- New: the crosshair shows how a hit landed: a grey ring when it bounced off armour, a dim X for half damage, an orange X on a weak spot, red on a kill. Killing a heavy bug gives a short freeze-frame and a shake.
- New: danger lanes: a charger or brute winding up shows where it will run, and a Bile Titan shows where its beam will sweep.
- New: themed bug breaches from mission 3: Swarm, Pack, Heavy and Artillery breaches, named on screen.
- New: gas clouds explode when fire or a big blast touches them.
- New: jet strikes rearm one at a time, so using up one strike no longer locks the others. A stratagem coming off cooldown now pings and flashes.
- New: a 5 s warning before an ion storm, and a message when the storm eats your beacon.
- New: harder difficulties pay more samples (Easy ×0.75, Hard ×1.4, Extreme ×1.8). Medals now scale with the map size and your best medal per mission is saved and shown in the mission picker.
- New: the result screen shows samples extracted or lost, deaths by your own fire, your sample bank, and why a mission failed. Dying shows what killed you, with a heavier death moment.
- Changed: spitters are no longer armoured, so the rifle, SMG and Scattergun do full damage to them. Stun Field stuns heavy bugs for 3.5 s and titans for 1.5 s (small bugs still 6 s). Bug acid is now bright green with a trail, so it stands out from your own tracers and fire. Big hits shake the screen more than small ones.
- Fixed: the tutorial no longer replays on every mission after the first. Dying mid-jump drops your gear on reachable ground. Respawning clears a ragdoll or dive in progress. Drop-pod debris no longer carries over to the next planet. Supply caches no longer overfill grenades and stims past your limit. The Arc Thrower no longer pushes accuracy above 100%. Engineering Bay's extra magazine now also works on the Rocket Launcher. The reinforcement recharge pauses while you're dead instead of restarting.
- Faster: the world behind the briefing and result screens is drawn at about 10 fps instead of every frame.

## 2026-12-12
- Fixed: with the Medical Bay you can use a stim at full health to refill your stamina.
- New: ship modules now have 3 upgrade tiers each (33 upgrades), and there are 5 new modules: Targeting Computer (wider, harder-hitting strikes), Hellpod Bay (faster pods, wider reinforcement crush, 2 s respawn), Medical Bay (stims refill stamina, slow out-of-combat healing, an extra stim), Logistics Deck (faster Resupply that also heals, double supply caches) and Signal Scramblers (bugs spot and hear you less). The existing six get two more tiers each. Modules you already bought carry over as tier 1 (Command Bridge as tier 2).

## 2026-12-11
- New: backpack stratagems (one on your back at a time, X to use, dropped where you die): Jump Pack (leap over bugs and rocks, 6 s recharge), Guard Dog (a drone circles you and shoots bugs), Supply Pack (4 self-resupplies) and Shield Pack (a bubble that soaks 150 damage and recharges).
- New: Super Destroyer ship modules, permanent upgrades bought with samples on the briefing screen: Orbital Cannons, Expanded Hangar, Armory, Engineering Bay, Robotics Workshop and Command Bridge.
- New: the reinforcement budget recharges one at a time (every 150 s, 90 s with the Command Bridge) while you're below the maximum.
- New: Major Orders: a campaign goal across missions (kill a bug type, seal holes, open caches, extract...) that pays out samples. Shown on the briefing screen, in the objectives and on the result screen.
- New: the Heron's door gunner shoots bugs around the landing pad while it comes in and waits for you.

## 2026-12-10
- Fixed: from about mission 7 skitters stopped appearing and spitters took over the swarm. The bug mix is now balanced on every mission (mission 8: about a third skitters, a quarter spitters, the rest hunters, brutes, spewers and chargers).

## 2026-12-09
- Changed: bugs are easier to sneak past. They only see you up close (shorter range when you stand still, longer when you sprint), never through rocks or wrecks, and need a moment to notice you: a yellow ? shows a suspicious bug, a red ! one that spotted you. Gunfire draws nearby bugs over to look. Break line of sight for 6 s and bugs that spotted you lose track and search where they last saw you.
- Changed: smaller swarms. Bug breaches are a third smaller, waves come less often, uplink and extraction waves are smaller, fewer bugs can be alive at once, and brutes and chargers show up less on later missions.
- New: Arc Thrower support weapon (lightning that chains through up to 5 bugs and stuns small ones) and Gas Strike stratagem (a toxic cloud that hurts and slows bugs for 10 s).
- Changed: crowd control buffs. Cluster bomb drops more bomblets, grenades have a bigger blast, the flamethrower reaches further, hits harder and sets bugs on fire, the Stun Field recharges faster.
- Changed: the Scattergun hits harder (8 × 24) and fires incendiary pellets that leave bugs burning for 3 s.
- New: weapon previews on the briefing screen: a firing demo and stat bars for each primary (hover to compare), and stats in the support weapon tooltips.
- Changed: the tutorial covers diving, supply caches, stealth and the mission timer.

## 2026-12-08
- New: planet hazards from mission 2: ion storms (stratagems offline for 15 s), meteor showers, scorching heat (slow stamina) or tremors (quakes that slow you and shake bugs loose). The briefing shows which one you'll face.
- New: a 25-minute mission timer. When it runs out the destroyer leaves orbit: no more stratagems or reinforcements, but you can still extract.
- New: choose your primary weapon (AR-7 Rifle, SG-8 Scattergun, SMG-9 Ranger, MR-3 Marksman) and a booster (Hardened Vitals, Marathon Lungs, Packed Pod, Extra Reinforcements) on the briefing screen. The SMG and Marksman cost samples. The SMG fires one-handed, even while you carry the black box.
- New: supply caches hidden around each planet. Press E to open one for ammo, grenades, stims or samples.
- New: sector liberation. Every win pushes it up (more on harder difficulties); at 100% the sector is liberated and the next one starts.
- New: go back to any mission you've reached with the arrows next to the mission number, or restart the whole campaign (button under the controls, click twice).

## 2026-12-07
- Changed: brutes and chargers turn slowly, so you can circle round to their weak back. They're winded for a moment after every charge, and a charger that slams into a rock is stunned for 3.5 s.
- Changed: your chosen stratagems stand out on the briefing screen (gold frame and glow; the rest are dimmed).
- New: steer your reinforcement pod with WASD while it falls. It kills anything it lands on, even a Bile Titan.

## 2026-12-06
- New: patrols roam the planet in groups; if one spots you, a bug calls for help in an orange spore plume. Kill it within 3 seconds or the ground cracks open in a bug breach. Breach waves now arrive the same way.
- Changed: reloading drops the old magazine (rifle carries 2 more mags); the machine gun, rocket launcher and railgun slow you down; weapons kick the camera and bloom the crosshair; barrels smoke after a burst.
- Changed: Falcon-1 jet strikes (strafing run, cluster bomb, napalm, heavy bomb) have a number of uses instead of cooldowns and rearm together after 45 s once all are spent. Beacons that land on big bugs stick to them.
- New: some missions have a spore tower that jams stratagems nearby until destroyed; others have a black box to carry to the landing pad. Both are optional and pay out samples.
- New: samples to collect (common and rare), lost if you die until you recover them, and kept when you extract. Spend them on the briefing screen to unlock stratagems; 8 start unlocked.

## 2026-12-05
- New: armour: weapons have penetration and bugs have armour. The rifle bounces off armour with sparks, the machine gun and grenade launcher do better, railgun, rockets and big blasts get through. Brutes and chargers are armoured at the front: shoot the glowing sac on their back.
- New bugs: hunters (fast, leap at you, in packs), chargers (charge in a straight line and get stunned when they hit a rock), bile spewers (lob bile that leaves burning puddles, marked on the ground) and, from mission 4 during extraction, the Bile Titan, a huge armoured boss that sweeps a bile beam.
- New: dive with C or Ctrl: a quick forward dive that dodges bug attacks for a moment and halves blast damage, then you get up. Big blasts now fling you spinning through the air.
- New: much richer sound: all audio runs through a compressor; big explosions muffle the world for a moment and low health keeps it dull; rifle and machine gun shots crack and thump; hits on bugs sound wet; orbital shells whistle down before they land; jets scream past from one ear to the other; drop pods whine as they fall and clank on landing; beacons beep faster as the strike gets close; nearby bugs chitter and brutes roar before they charge.
- New: dynamic music: a low drone that adds a pulsing beat when a big fight starts, and a rising line during extraction.
- New: short subtitle callouts from your soldier when calling a stratagem, reloading, getting badly hurt, on kill streaks, sealing a nest and calling extraction.
- Changed: new HUD: the stratagem panel shrinks to icons and slides open while you hold Space, with cooldowns shown as a dark sweep and seconds; a compass strip at the top shows uplinks, nests and extraction with distances; mission name, timer and objective cards sit on the right under the minimap; the weapon panel has a callsign, a 10-segment health bar and stim pips. New condensed font.
- New: hit markers at the crosshair (white on a hit, red on a kill), and a big tactical map while Tab is held.
- Changed: the briefing is a war table with a rotating planet, a Liberty Command slogan, an icon-only loadout with tooltips, and hold-to-deploy.
- Changed: the results screen counts up kills, accuracy, stratagems, reinforcements, samples and time, and awards a gold, silver or bronze medal for a win.

## 2026-12-04
- New: three biomes: Hive world (ochre ground, bile-glowing cracks, spores), Ash world (grey rock, lava, purple creep) and Frost world (pale ground, ice cracks, snow), each with its own light and colours. The briefing names the biome.
- Changed: bug nests are now clusters of 3–6 bug holes on dirt mounds with eggs and spore stalks. Only explosives close a hole (the flamethrower a little); a grenade landing next to a hole drops in and seals it. Bugs crawl out of the holes.
- Changed: the Swarm bugs are ochre with thick plate outlines and bile sacs; dead bugs leave bile and a corpse for 20 s; hits spray bile.
- Changed: the soldier wears bone armour with black webbing and yellow trim, a navy cape with a yellow border and chevron emblem, an angular helmet with a T-visor and a backpack with an antenna.
- New: uplinks are concrete pads with a turning satellite dish, console, lights and a generator; press E and type the code to start the upload; a finished uplink sends a data beam up.
- New: extraction happens at a hexagonal landing pad: call it at the pad terminal, then the Heron dropship sweeps in, lands with landing lights and dust, lowers its ramp, and you board by standing on the ramp.
- New: wrecked pods, broken sentries, bunkers and a fallen soldier with a flag lie around the map. The red map border is gone: outside is dark and foggy, and staying out for 10 s calls an orbital strike on you.
- New: stratagem beacons now throw a tall light column to the top of the screen, bounce when they land, show a countdown ring and a filled impact area, and leave a smoke trail in flight; the soldier holds the glowing beacon while aiming. Typing a code flashes its row with a lock sound; a wrong arrow flashes the panel red with a buzz.
- New: drop pods are dark capsules falling at an angle with a fiery re-entry trail, sparks and a growing shadow, crushing bugs on impact and leaving a crater and the opened pod behind. Reinforcements are marked by a blue beam first, and the soldier climbs out.
- New: missions open with a fade from black and the ship and planet name before the drop.
- New: explosions have a white-hot flash, a rising fireball, a fast shockwave ring, bouncing debris, wind-blown smoke columns and scorch craters with radial streaks; camera shake depends on how close you are. Napalm burns with flickering flame tongues and heat shimmer.
- Fixed: lighting no longer switches itself off after a few seconds. Speed is judged on the median of recent frames, ignores the first seconds after starting or resuming, warns once if it has to reduce lighting, and turns lighting back on if the game speeds up.
- Changed: getting hit no longer turns the whole screen red: red only shows at the screen edges, red chevrons point at whatever hit you, and at low health the colours fade a little with a heartbeat.
- Changed: the camera is about 20% closer and pulls out while sprinting, extracting or aiming a stratagem. The soldier is bigger, outlined, has a yellow ring under him and a red laser sight.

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

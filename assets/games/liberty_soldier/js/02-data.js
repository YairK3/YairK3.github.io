/* ===================== data: weapons, call-ins, aliens, planets ===================== */
const ARW = { U: '↑', D: '↓', L: '←', R: '→' };

const WEAPONS = {
  rifle: { name: 'AR-7 Rifle', short: 'RIFLE', mag: 30, mags: 6, maxMags: 8, rate: 0.1, dmg: 22, spread: 0.05, speed: 950, reload: 1.5, range: 700, sound: 'shot', color: '#ffe27a' },
  mg: { name: 'M-90 Machine Gun', short: 'MG', mag: 100, mags: 2, maxMags: 3, rate: 0.065, dmg: 30, spread: 0.09, speed: 1000, reload: 3.2, range: 800, sound: 'mg', color: '#ffcf5a' },
  rocket: { name: 'RL-4 Rocket Launcher', short: 'ROCKET', mag: 1, mags: 6, maxMags: 6, rate: 0.6, dmg: 0, blast: { r: 85, dmg: 320 }, spread: 0, speed: 560, reload: 2.0, range: 900, sound: 'rocket', color: '#ff8a3a', backblast: true },
  flame: { name: 'F-12 Flamethrower', short: 'FLAME', mag: 150, mags: 2, maxMags: 3, rate: 0.035, dmg: 7, spread: 0.3, speed: 430, reload: 2.6, range: 230, sound: 'flame', color: '#ff9a3a', flame: true },
  rail: { name: 'RG-2 Railgun', short: 'RAIL', mag: 1, mags: 14, maxMags: 20, rate: 0.8, dmg: 420, spread: 0, speed: 3200, reload: 1.0, range: 1000, sound: 'rail', color: '#9fe8ff', pierce: true },
  gl: { name: 'GL-6 Grenade Launcher', short: 'GL', mag: 8, mags: 3, maxMags: 4, rate: 0.45, dmg: 0, blast: { r: 65, dmg: 180 }, spread: 0.03, speed: 520, reload: 2.8, range: 480, sound: 'gl', color: '#ffb347' },
};

/* Stratagems. Pick up to 5 on the briefing screen; extraction is always added. No code may be a prefix of another. */
const CALLINS = [
  { id: 'strafe', name: 'Strafing Run', code: 'URR', cd: 15, delay: 1.0, kind: 'strafe', icon: 'strafe', cat: 'strike', tint: '#ff5a3c', desc: 'A jet strafes a line across your throw.' },
  { id: 'precision', name: 'Precision Strike', code: 'RRU', cd: 25, delay: 2.2, kind: 'precision', icon: 'precision', cat: 'strike', tint: '#ff5a3c', desc: 'One heavy orbital shell. Kills brutes and nests.' },
  { id: 'cluster', name: 'Cluster Bomb', code: 'URDDR', cd: 30, delay: 1.4, kind: 'cluster', icon: 'cluster', cat: 'strike', tint: '#ff5a3c', desc: 'Scatters bomblets over a wide area.' },
  { id: 'napalm', name: 'Napalm Strike', code: 'URDU', cd: 35, delay: 1.2, kind: 'napalm', icon: 'napalm', cat: 'strike', tint: '#ff5a3c', desc: 'Firebombs a line; the ground burns for 8 s.' },
  { id: 'heavy', name: 'Heavy Bomb', code: 'URDLD', cd: 45, delay: 1.2, kind: 'heavy', icon: 'heavy', cat: 'strike', tint: '#ff5a3c', desc: 'One huge bomb. Stand well back.' },
  { id: 'barrage', name: 'Orbital Barrage', code: 'RDLUU', cd: 70, delay: 2.5, kind: 'barrage', icon: 'barrage', cat: 'strike', tint: '#ff5a3c', desc: 'Shells rain on a big area for 6 s.' },
  { id: 'laser', name: 'Orbital Laser', code: 'RDURD', cd: 110, delay: 2.0, kind: 'laser', icon: 'laser', cat: 'strike', tint: '#ff5a3c', desc: 'A beam that hunts nearby aliens for 8 s.' },
  { id: 'stun', name: 'Stun Field', code: 'RUDLR', cd: 50, delay: 1.2, kind: 'stun', icon: 'stun', cat: 'strike', tint: '#9fe8ff', desc: 'Freezes every alien in the area for 6 s.' },
  { id: 'sentry', name: 'Sentry Turret', code: 'DURRU', cd: 75, delay: 1.2, kind: 'pod', pod: 'sentry', icon: 'sentry', cat: 'defense', tint: '#7dd65a', desc: 'Automatic machine gun for 45 s.' },
  { id: 'mortar', name: 'Mortar Sentry', code: 'DURRR', cd: 90, delay: 1.2, kind: 'pod', pod: 'mortar', icon: 'mortar', cat: 'defense', tint: '#7dd65a', desc: 'Shells distant aliens for 60 s. Friendly fire!' },
  { id: 'mines', name: 'Minefield', code: 'DLUR', cd: 60, delay: 1.0, kind: 'mines', icon: 'mines', cat: 'defense', tint: '#7dd65a', desc: '14 mines. They go off under you too.' },
  { id: 'shield', name: 'Shield Dome', code: 'DULRR', cd: 80, delay: 1.0, kind: 'pod', pod: 'shield', icon: 'shield', cat: 'defense', tint: '#7dd65a', desc: 'Aliens and acid cannot pass it for 20 s.' },
  { id: 'mg', name: 'Machine Gun', code: 'DLDUR', cd: 120, delay: 1.5, kind: 'pod', pod: 'mg', icon: 'mg', cat: 'weapon', tint: '#4fc3ff', desc: '100-round belt, high fire rate.' },
  { id: 'rocket', name: 'Rocket Launcher', code: 'DLRRL', cd: 120, delay: 1.5, kind: 'pod', pod: 'rocket', icon: 'rocket', cat: 'weapon', tint: '#4fc3ff', desc: 'Big blasts for brutes and nests.' },
  { id: 'flame', name: 'Flamethrower', code: 'DLUDU', cd: 110, delay: 1.5, kind: 'pod', pod: 'flame', icon: 'flame', cat: 'weapon', tint: '#4fc3ff', desc: 'Short-range fire stream that melts swarms.' },
  { id: 'rail', name: 'Railgun', code: 'DRDULR', cd: 110, delay: 1.5, kind: 'pod', pod: 'rail', icon: 'rail', cat: 'weapon', tint: '#4fc3ff', desc: 'Pierces every alien in a line.' },
  { id: 'gl', name: 'Grenade Launcher', code: 'DLULD', cd: 110, delay: 1.5, kind: 'pod', pod: 'gl', icon: 'gl', cat: 'weapon', tint: '#4fc3ff', desc: 'Explosive rounds, 8 per magazine.' },
  { id: 'resupply', name: 'Resupply', code: 'DDRU', cd: 80, delay: 1.5, kind: 'pod', pod: 'supply', icon: 'supply', cat: 'supply', tint: '#e0c84a', desc: 'Refills ammo, grenades and stims.' },
  { id: 'extract', name: 'Call Extraction', code: 'ULDRU', cd: 0, delay: 0, kind: 'extract', icon: 'extract', cat: 'extract', tint: '#ffd23c', desc: 'Always available once objectives are done.' },
];
const DEFAULT_LOADOUT = ['strafe', 'barrage', 'sentry', 'mg', 'resupply'];

const ALIENS = {
  skitter: { name: 'Skitter', r: 11, hp: 35, speed: 150, dmg: 9, atk: 0.75, color: '#d8a23e', dark: '#7a5418' },
  spitter: { name: 'Spitter', r: 15, hp: 75, speed: 92, dmg: 13, atk: 2.4, color: '#86d13a', dark: '#3c6a14', keep: 290 },
  brute: { name: 'Brute', r: 26, hp: 460, speed: 68, dmg: 30, atk: 1.3, color: '#c4523a', dark: '#5c1f14' },
};

/* one look for every planet: grey rock, warm haze, glowing cracks, purple hive creep */
const PALETTES = [
  { ground: '#6b6966', rock: '#5c5a57', rockHi: '#9a978f', rockMid: '#78756f', haze: 'rgba(150,78,36,', creep: '#2b1238', creepRim: '#6c3a8c', vein: '80,230,215', lava: '#e8681e', acid: '#86f03a' },
];

const NAME_A = ['Ka', 'Vor', 'Tel', 'Mar', 'Zeph', 'Ul', 'Dra', 'Hes', 'Nyx', 'Or', 'Qua', 'Sil', 'Thal', 'Ixa'];
const NAME_B = ['tos', 'ria', 'mund', 'kar', 'lune', 'phis', 'dor', 'vex', 'ra', 'neth', 'gal', 'cyon'];
const NAME_C = ['Prime', 'IV', 'Minor', 'II', 'VII', 'Major', 'IX'];

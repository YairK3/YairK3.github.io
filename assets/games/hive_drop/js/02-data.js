/* ===================== data: weapons, call-ins, aliens, planets ===================== */
const ARW = { U: '↑', D: '↓', L: '←', R: '→' };

const WEAPONS = {
  rifle: { name: 'AR-7 Rifle', short: 'RIFLE', mag: 30, mags: 6, maxMags: 8, rate: 0.1, dmg: 22, spread: 0.05, speed: 950, reload: 1.5, range: 700, sound: 'shot', color: '#ffe27a' },
  mg: { name: 'M-90 Machine Gun', short: 'MG', mag: 100, mags: 2, maxMags: 3, rate: 0.065, dmg: 30, spread: 0.09, speed: 1000, reload: 3.2, range: 800, sound: 'mg', color: '#ffcf5a' },
  rocket: { name: 'RL-4 Rocket Launcher', short: 'ROCKET', mag: 1, mags: 6, maxMags: 6, rate: 0.6, dmg: 0, blast: { r: 85, dmg: 320 }, spread: 0, speed: 560, reload: 2.0, range: 900, sound: 'rocket', color: '#ff8a3a' },
};

/* No code may be a prefix of another code. */
const CALLINS = [
  { id: 'strafe', name: 'Strafing Run', code: 'URR', cd: 15, delay: 1.0, kind: 'strafe', icon: 'strafe', cat: 'strike', tint: '#ff5a3c' },
  { id: 'cluster', name: 'Cluster Bomb', code: 'URDDR', cd: 30, delay: 1.4, kind: 'cluster', icon: 'cluster', cat: 'strike', tint: '#ff5a3c' },
  { id: 'barrage', name: 'Orbital Barrage', code: 'RDLUU', cd: 70, delay: 2.5, kind: 'barrage', icon: 'barrage', cat: 'strike', tint: '#ff5a3c' },
  { id: 'sentry', name: 'Sentry Turret', code: 'DURRU', cd: 75, delay: 1.2, kind: 'pod', pod: 'sentry', icon: 'sentry', cat: 'defense', tint: '#7dd65a' },
  { id: 'mg', name: 'Machine Gun', code: 'DLDUR', cd: 120, delay: 1.5, kind: 'pod', pod: 'mg', icon: 'mg', cat: 'weapon', tint: '#4fc3ff' },
  { id: 'rocket', name: 'Rocket Launcher', code: 'DLRRL', cd: 120, delay: 1.5, kind: 'pod', pod: 'rocket', icon: 'rocket', cat: 'weapon', tint: '#4fc3ff' },
  { id: 'resupply', name: 'Resupply', code: 'DDRU', cd: 80, delay: 1.5, kind: 'pod', pod: 'supply', icon: 'supply', cat: 'supply', tint: '#e0c84a' },
  { id: 'extract', name: 'Call Extraction', code: 'ULDRU', cd: 0, delay: 0, kind: 'extract', icon: 'extract', cat: 'extract', tint: '#ffd23c' },
];

const ALIENS = {
  skitter: { name: 'Skitter', r: 11, hp: 35, speed: 150, dmg: 9, atk: 0.75, color: '#d8a23e', dark: '#7a5418' },
  spitter: { name: 'Spitter', r: 15, hp: 75, speed: 92, dmg: 13, atk: 2.4, color: '#86d13a', dark: '#3c6a14', keep: 290 },
  brute: { name: 'Brute', r: 26, hp: 460, speed: 68, dmg: 30, atk: 1.3, color: '#c4523a', dark: '#5c1f14' },
};

const PALETTES = [
  { ground: '#6b4a32', speck: ['#7a573b', '#5c3f2a', '#83613f'], rock: '#4a3a30', rockHi: '#6d5747', crater: 'rgba(40,24,14,.35)', tuft: '#8a7a3a', fog: 'rgba(30,10,0,' },
  { ground: '#3d5a52', speck: ['#476a60', '#33504a', '#52766a'], rock: '#2c3c3a', rockHi: '#4c605c', crater: 'rgba(10,25,22,.35)', tuft: '#7cb07a', fog: 'rgba(0,20,18,' },
  { ground: '#8c8a96', speck: ['#9a98a4', '#7e7c88', '#a6a4b0'], rock: '#5a5866', rockHi: '#7e7c8c', crater: 'rgba(40,38,50,.3)', tuft: '#c8d4e0', fog: 'rgba(20,20,40,' },
  { ground: '#7a3b2e', speck: ['#8a4636', '#6a3226', '#93503e'], rock: '#3e211c', rockHi: '#5c3328', crater: 'rgba(30,8,4,.4)', tuft: '#d2843a', fog: 'rgba(40,0,0,' },
  { ground: '#4a4630', speck: ['#56523a', '#3e3a28', '#625e42'], rock: '#2e2c1e', rockHi: '#4c4834', crater: 'rgba(20,18,6,.35)', tuft: '#a4b04a', fog: 'rgba(15,15,0,' },
];

const NAME_A = ['Ka', 'Vor', 'Tel', 'Mar', 'Zeph', 'Ul', 'Dra', 'Hes', 'Nyx', 'Or', 'Qua', 'Sil', 'Thal', 'Ixa'];
const NAME_B = ['tos', 'ria', 'mund', 'kar', 'lune', 'phis', 'dor', 'vex', 'ra', 'neth', 'gal', 'cyon'];
const NAME_C = ['Prime', 'IV', 'Minor', 'II', 'VII', 'Major', 'IX'];

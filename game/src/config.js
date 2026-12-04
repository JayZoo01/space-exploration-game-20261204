// STARFALL SURVEY — tuning, palette, names and sector tables.
// One clear job: every number the game balances on lives here, so the
// rest of the code reads like the fiction instead of a spreadsheet.

export const VIEW = { width: 1280, height: 720 };
export const LOG_WIDTH = 268; // discovery-log panel on the right
export const PLAY_WIDTH = VIEW.width - LOG_WIDTH;

export const SHIP = {
  radius: 11,
  thrust: 300, // px per second squared
  maxSpeed: 430,
  fuelMax: 100,
  thrustFuelPerSec: 5.5, // fuel burned while thrusting
  pulseFuel: 2, // fuel a scan pulse costs
  hullMax: 3,
  invulnerableSec: 1.6, // grace after a hit
  scanRange: 62, // extra reach beyond a planet's edge while surveying
};

export const SECTOR = {
  windowSec: 150, // survey window: the clock that makes a route a decision
  sunRadius: 46,
  sunHeatRadius: 84, // inside this, hull burns
  sunGravity: 52000, // pull strength of the star
  planetGravity: 5200, // pull strength of a planet (scaled by its size)
  orbitCentre: { x: 470, y: 360 },
};

export const SCAN = {
  baseRate: 0.34, // fraction of a survey per second, before upgrades
  anomalyRate: 0.22, // anomalies take longer — they pay more
  pulseRadius: 260, // how far a scan pulse reaches
  pulseRevealSec: 2.5, // how long a pulse highlights hidden bodies
};

export const PALETTE = {
  spaceTop: '#070b1e',
  spaceBottom: '#0d1030',
  nebulaA: 'rgba(88, 60, 180, 0.20)',
  nebulaB: 'rgba(24, 120, 140, 0.16)',
  nebulaC: 'rgba(190, 70, 110, 0.13)',
  starWhite: '#ffffff',
  starBlue: '#9fc4ff',
  starGold: '#ffd9a0',
  sunCore: '#fff3c4',
  sunMid: '#ffb347',
  sunOuter: '#ff7b2f',
  shipHull: '#e8f4ff',
  shipTrim: '#37e0ff',
  flameA: '#ffd23e',
  flameB: '#ff7b2f',
  scanRing: '#5cf2c8',
  beacon: '#ffd23e',
  logPanel: 'rgba(8, 14, 34, 0.82)',
  logLine: 'rgba(120, 170, 255, 0.25)',
  text: '#eaf2ff',
  textDim: '#9db4d8',
  textGold: '#ffd23e',
  textGreen: '#5cf2c8',
  textRed: '#ff6b81',
  hudBar: 'rgba(10, 18, 40, 0.72)',
};

// Planet kinds: what a world can be, how it looks, and what it pays.
// The survey value is the score; the flavour line is what the log shows.
export const PLANET_KINDS = [
  { kind: 'ocean', label: 'Ocean World', colour: '#3fa7ff', glow: '#1c6fd9', dark: '#0b3a6e', value: 300, blurb: 'liquid water under thin cloud' },
  { kind: 'desert', label: 'Desert World', colour: '#e8b25a', glow: '#c98a2e', dark: '#7a4d16', value: 240, blurb: 'dune seas, buried riverbeds' },
  { kind: 'ice', label: 'Ice World', colour: '#bfe9ff', glow: '#7fb8d9', dark: '#3d6b8c', value: 260, blurb: 'frozen seas, warm vents below' },
  { kind: 'jungle', label: 'Jungle World', colour: '#59d68a', glow: '#2a9e58', dark: '#14532e', value: 340, blurb: 'canopy signals, chlorophyll bloom' },
  { kind: 'volcanic', label: 'Volcanic World', colour: '#ff8a4d', glow: '#d94f1c', dark: '#6e1f0b', value: 280, blurb: 'lava flows, sulphur skies' },
  { kind: 'gas', label: 'Gas Giant', colour: '#d9a0ff', glow: '#8f5fd9', dark: '#4a2a7a', value: 380, blurb: 'storm bands, ringed and restless' },
  { kind: 'barren', label: 'Barren World', colour: '#b8b0a4', glow: '#8a8074', dark: '#4a443c', value: 180, blurb: 'cratered rock, old impacts' },
  { kind: 'crystal', label: 'Crystal World', colour: '#7ef2e2', glow: '#2fbfae', dark: '#14655c', value: 420, blurb: 'singing crystal fields' },
];

// Anomaly kinds: rare finds that pay a bonus and change the next move.
export const ANOMALY_KINDS = [
  { kind: 'derelict', label: 'Derelict Station', colour: '#ffd23e', value: 350, blurb: 'cold hull, warm beacon, no crew' },
  { kind: 'monolith', label: 'Alien Monolith', colour: '#c9a0ff', value: 450, blurb: 'older than the star. It hums.' },
  { kind: 'comet', label: 'Comet Vault', colour: '#9fe8ff', value: 300, blurb: 'ice core, sealed samples inside' },
];

// Names the surveyor can pin on a new world: first part + second part.
export const NAME_A = ['Vesk', 'Talia', 'Orr', 'Mira', 'Keth', 'Sora', 'Ilya', 'Dren', 'Nara', 'Pell', 'Yara', 'Casp'];
export const NAME_B = ['Prime', 'Minor', 'Reach', 'Fall', 'Gate', 'Hollow', 'Rise', 'Veil', 'Shore', 'Deep'];

// How a sector grows as the surveyor pushes further out.
export function sectorTable(sector) {
  return {
    planets: Math.min(5 + sector, 8),
    asteroids: 10 + sector * 3,
    anomalies: sector === 1 ? 1 : 2,
    depots: 2,
    // Later sectors start you further from a full tank: the route matters more.
    startFuel: Math.max(70, 100 - (sector - 1) * 8),
  };
}

// Between-sector upgrades: pick one, it changes the next sector.
export const UPGRADES = [
  { id: 'tank', name: 'BIG TANK', desc: '+40 max fuel, tank refilled', colour: '#5cf2c8' },
  { id: 'scanner', name: 'FAST SCANNER', desc: 'surveys complete 45% faster', colour: '#7ef2e2' },
  { id: 'thrusters', name: 'ION THRUSTERS', desc: 'thrust burns 30% less fuel', colour: '#37e0ff' },
  { id: 'plating', name: 'ABLATIVE PLATING', desc: '+1 max hull, hull repaired', colour: '#ffd23e' },
  { id: 'ping', name: 'LONG-RANGE PING', desc: 'pulses cost no fuel, reach further', colour: '#c9a0ff' },
];

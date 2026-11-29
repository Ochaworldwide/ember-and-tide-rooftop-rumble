// config.js — every tunable number for Ember & Tide: Rooftop Rumble lives here.
// Fighter stats, move data (range / damage / timing), arena geometry and the
// colour palette. No logic in this file: the other modules read these tables
// so the feel of the game can be rebalanced by editing data, not code.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The wooden rooftop floor line (fighter feet rest here) and stage bounds.
export const FLOOR_Y = 648;
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;
export const GRAVITY = 2500;          // px per second squared
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;       // best of three rounds
export const METER_MAX = 100;
export const SPECIAL_COST = 50;

// ---------------------------------------------------------------------------
// Move data. startup / active / recovery are seconds. range is the forward
// reach of the hitbox in pixels, height is its vertical size, damage is hit
// points, chip is the damage a blocking opponent still takes, knock is the
// horizontal knockback impulse, stun is the hit-stun inflicted, meter is the
// meter the attacker gains when the move connects.
// ---------------------------------------------------------------------------
export const MOVES = {
  light: {
    name: 'Quick Jab',
    startup: 0.07, active: 0.10, recovery: 0.16,
    range: 86, height: 74, damage: 5, chip: 1, knock: 170, stun: 0.22, meter: 7,
  },
  heavy: {
    name: 'Power Strike',
    startup: 0.16, active: 0.13, recovery: 0.30,
    range: 118, height: 92, damage: 11, chip: 2, knock: 330, stun: 0.36, meter: 11,
  },
  airLight: {
    name: 'Air Snap',
    startup: 0.06, active: 0.14, recovery: 0.14,
    range: 82, height: 80, damage: 6, chip: 1, knock: 190, stun: 0.24, meter: 7,
  },
  airHeavy: {
    name: 'Sky Breaker',
    startup: 0.13, active: 0.16, recovery: 0.24,
    range: 104, height: 96, damage: 10, chip: 2, knock: 300, stun: 0.32, meter: 10,
  },
  crouchLight: {
    name: 'Low Sweep',
    startup: 0.09, active: 0.11, recovery: 0.20,
    range: 98, height: 40, damage: 5, chip: 1, knock: 210, stun: 0.24, meter: 7,
  },
  special: {
    name: 'Signature Art',
    startup: 0.12, active: 0.30, recovery: 0.34,
    range: 132, height: 100, damage: 15, chip: 3, knock: 430, stun: 0.45, meter: 0,
  },
};

// ---------------------------------------------------------------------------
// The two fighters. Ember is quick and light, with a far-travelling fireball
// and a flame dash built into her special. Tide is slower and heavier: his
// strikes hit harder, his water arc is wide, and his uppercut special rises.
// walk is px/sec, jumpV is the take-off velocity, power scales move damage.
// ---------------------------------------------------------------------------
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'The Rooftop Spark',
    walk: 356,
    backWalk: 286,
    jumpV: 1090,
    power: 0.92,
    weight: 0.92,            // lighter: takes a little more knockback
    width: 54,
    height: 168,
    crouchHeight: 118,
    specialKind: 'fireball', // projectile + short flame dash forward
    specialName: 'INFERNO DART',
    colours: {
      main: '#ff7a26',
      deep: '#c33d12',
      glow: '#ffc23d',
      skin: '#f2b183',
      hair: '#5d1d08',
      trim: '#ffe9b0',
      dark: '#40200f',
    },
    taunt: 'Catch the spark!',
  },
  tide: {
    id: 'tide',
    name: 'TIDE',
    title: 'The Harbour Wall',
    walk: 292,
    backWalk: 238,
    jumpV: 990,
    power: 1.14,
    weight: 1.12,            // heavier: shrugs off knockback
    width: 62,
    height: 178,
    crouchHeight: 126,
    specialKind: 'uppercut', // rising melee arc + a wide water wave
    specialName: 'TIDAL UPPER',
    colours: {
      main: '#1fa8c9',
      deep: '#0d5d86',
      glow: '#7fe7ff',
      skin: '#c98d5e',
      hair: '#0b2e3f',
      trim: '#d9fbff',
      dark: '#0e2c3a',
    },
    taunt: 'The tide does not hurry.',
  },
};

// Control bindings, also printed on the title screen. `code` values are
// KeyboardEvent.code strings so layout differences do not matter.
export const CONTROLS = {
  p1: {
    label: 'PLAYER 1 · EMBER',
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS',
    light: 'KeyF', heavy: 'KeyG', special: 'KeyH',
    pretty: {
      move: 'A / D', jump: 'W', block: 'S (crouch / block)',
      light: 'F', heavy: 'G', special: 'H',
    },
  },
  p2: {
    label: 'PLAYER 2 · TIDE',
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown',
    light: 'KeyK', heavy: 'KeyL', special: 'Semicolon',
    pretty: {
      move: '← / →', jump: '↑', block: '↓ (crouch / block)',
      light: 'K', heavy: 'L', special: ';',
    },
  },
};

// Sunset palette for the rooftop dojo arena.
export const PALETTE = {
  skyTop: '#2c1e4f',
  skyMid: '#8a3b63',
  skyLow: '#e2703a',
  sun: '#ffd97a',
  sunCore: '#fff3c4',
  cloud: 'rgba(255, 190, 150, 0.5)',
  farRoof: '#4a2c50',
  midRoof: '#5f3350',
  tower: '#3c2344',
  banner: '#8e2323',
  bannerTrim: '#f4c95d',
  wood: '#8a5a30',
  woodDark: '#6e4423',
  woodLine: '#59351a',
  lantern: '#ffb347',
  lanternGlow: 'rgba(255, 170, 60, 0.35)',
  hudPanel: 'rgba(16, 10, 28, 0.72)',
  hudEdge: 'rgba(255, 210, 130, 0.55)',
  hpFull: '#7ee081',
  hpMid: '#f4c95d',
  hpLow: '#ef5350',
  hpGhost: '#f7f3e8',
  meter: '#57c8ff',
  meterFull: '#b388ff',
  text: '#fff6e6',
  textDim: '#d8c6a8',
};

// Deterministic screenshot scenes recognised in the ?shot= query parameter.
export const SHOT_NAMES = ['title', 'fight', 'clash', 'winner'];

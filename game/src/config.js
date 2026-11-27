// Every tuning number and colour for Turkey Run, in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, and the world scrolls sideways through it, so no rule depends on screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

export const STEP = 1 / 60;

/** The run ends at the forest gate, 1000 metres from the farmhouse door. */
export const GOAL_X = 12200;
export const METRES_PER_PX = 1 / 12;

export const TURKEY = {
  width: 64,
  height: 52,
  cruiseSpeed: 265,
  sprintSpeed: 385,
  brakeSpeed: 150,
  accel: 900,
  jumpVelocity: 760,
  gravity: 1850,
  invulnerable: 1.6,
  stumbleSeconds: 0.9,
};

export const FARMER = {
  width: 58,
  height: 92,
  startGap: 300,
  baseSpeed: 232,
  rampPerSecond: 1.35,
  maxSpeed: 335,
  /** A stumble lets the farmer close this many extra pixels at once. */
  stumbleGain: 30,
};

export const LIVES = 3;

export const FENCE = { width: 20, height: 58 };
export const OVEN = { width: 90, height: 56 };

export const KNIFE = {
  width: 46,
  height: 14,
  /** Thrown knives fly low, skimming the dirt, so a jump clears them and braking lets one pass. */
  flyHeight: 20,
  speedBoost: 320,
  firstThrowAt: 7,
  interval: 3.0,
  intervalScale: 0.98,
  minInterval: 1.8,
  dodgePoints: 10,
};

export const CORN = { size: 26, points: 25 };
export const FEATHER = { size: 24, points: 50, burstSeconds: 1.3, burstSpeed: 430 };

/** How far ahead of the turkey the world pre-builds its hazards and pickups. */
export const SPAWN_AHEAD = 1500;
export const MIN_HAZARD_GAP = 380;

export const PALETTE = {
  backdrop: '#241a12',
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyLow: '#e3645a',
  sun: '#ffd97a',
  cloud: '#ffe9c9',
  hillFar: '#8a6b4a',
  hillNear: '#6b8f4e',
  barn: '#7a3b2e',
  barnRoof: '#5d2b21',
  ground: '#7a5230',
  dirt: '#8a5f36',
  grass: '#5d8a3c',
  grassLight: '#7fb14e',
  fenceWood: '#6b4423',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d20',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a2e'],
  head: '#d9c7a7',
  wattle: '#e5534b',
  beak: '#f2a93b',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3b5a8a',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9b36a',
  ovenBody: '#3d3d46',
  ovenDoor: '#1c1c22',
  ovenFire: '#ff7b2f',
  ovenGlow: '#ffb347',
  knifeBlade: '#d7dde6',
  knifeHandle: '#7a4a26',
  corn: '#f2c94c',
  cornHusk: '#5d8a3c',
  feather: '#f5f0e6',
  panel: '#2b1d12',
  panelEdge: '#f2a93b',
  text: '#fff6e6',
  muted: '#e8c9a0',
  danger: '#ff5a4e',
  good: '#8fe388',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'turkey-run.best';
export const BEST_DISTANCE_KEY = 'turkey-run.best-distance';

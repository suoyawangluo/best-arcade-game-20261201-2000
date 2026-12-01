// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 668 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 430,
  accel: 2600,
  friction: 5.2,
  invulnerable: 2.0,
};

export const LIVES = 3;

/** A wave lasts this long; each wave raises speeds and spawn rates, capped at WAVE.max. */
export const WAVE = { seconds: 20, max: 10 };

export const EMBER = {
  radius: 13,
  speed: 150,
  speedPerWave: 16,
  speedJitter: 60,
  sway: 42,
  interval: 0.7,
  intervalScale: 0.90,
  minInterval: 0.25,
  points: 10,
};

/** A missed ember only breaks the combo; a shard hit costs a life. */
export const SHARD = {
  radius: 15,
  speed: 230,
  speedPerWave: 22,
  speedJitter: 80,
  interval: 1.7,
  intervalScale: 0.88,
  minInterval: 0.55,
};

export const POWERUP = {
  radius: 16,
  speed: 120,
  interval: 11,
  intervalJitter: 5,
  shieldSeconds: 0, // shield lasts until it absorbs one hit
  magnetSeconds: 7,
  slowSeconds: 5,
};

/** Combo multiplier grows one step per catch, capped; a miss or a hit resets it. */
export const COMBO = { step: 6, max: 5 };

/** How many falling things can exist at once; the pools are allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  skyTop: '#070a18',
  skyMid: '#131a38',
  skyLow: '#1d2b52',
  ground: '#0d1526',
  hillFar: '#16224a',
  hillNear: '#0f1a33',
  emberCore: '#fff3c4',
  emberMid: '#ffc93c',
  emberEdge: '#ff7b2f',
  shardCore: '#e8d5ff',
  shardEdge: '#8b3dff',
  playerCore: '#eaffea',
  playerGlow: '#7dff9e',
  playerWing: '#b8ffce',
  text: '#f4f1e6',
  muted: '#9aa3c0',
  gold: '#ffd76a',
  danger: '#ff5d73',
  shield: '#7dd8ff',
  magnet: '#ff9de2',
  slow: '#a8b8ff',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'emberlight.best';

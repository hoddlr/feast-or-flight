// Feast or Flight: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Metres of running that earn the pardon: reach the kitchen door and the turkey is free. */
export const WIN_DISTANCE = 1500;

/** How many scrolled pixels make one metre of the escape. */
export const PX_PER_METRE = 24;

export const LIVES = 5;

export const TURKEY = {
  width: 96,
  height: 64,
  runSpeed: 420,
  jumpVy: -1000,
  gravity: 2100,
  slideHeight: 36,
  invulnerable: 1.5,
  homeX: 300,
};

export const FARMER = {
  width: 110,
  height: 92,
  advance: 22,
  surge: 50,
  cornPushback: 45,
  startX: -160,
};

export const KNIFE = {
  width: 46,
  height: 60,
  fall: 320,
  fallPerStage: 50,
  interval: 2,
  intervalScale: 0.85,
  minInterval: 0.7,
  dodgePoints: 1,
};

export const OVEN = {
  width: 110,
  height: 120,
  drawW: 150,
  drawH: 135,
  interval: 3.2,
};

export const FENCE = { width: 55, height: 45, interval: 2.5 };

export const BALE = { width: 84, height: 62, interval: 3.5 };

export const CORN = { size: 30, interval: 1.1, points: 10 };

export const FEATHER = { size: 34, interval: 9 };

export const SCROLL = { base: 280, perStage: 1.18 };

/** The escape's three legs: farmyard, barn, kitchen. Each names its backdrop and pace. */
export const STAGES = [
  { name: 'Farmyard', from: 0, to: 400, bg: 'farm', speed: 1.0 },
  { name: 'Barn', from: 400, to: 900, bg: 'farm', speed: 1.18 },
  { name: 'Kitchen', from: 900, to: 1500, bg: 'kitchen', speed: 1.38 },
];

/** How many falling and ground things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 72;

export const PALETTE = {
  backdrop: '#2a1a0e',
  ground: '#5c3a21',
  groundTop: '#7a4e2c',
  cream: '#f5e6c8',
  gold: '#f2c94c',
  orange: '#d2691e',
  red: '#b03a2e',
  brown: '#5c3a21',
  dark: '#2a1a0e',
  panel: '#3a2415',
  panelEdge: '#1d0f06',
  text: '#f5e6c8',
  muted: '#c9a06a',
  danger: '#e5534b',
  good: '#7fb069',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'feast-or-flight.best';

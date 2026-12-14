// Screen layout: a HUD strip on top, one whole table below it.
export const VIEW_W = 540;
export const VIEW_H = 1040;
export const HUD_H = 80;

// Geometry shared by every table (table space; the camera offsets it by HUD_H).
export const FIELD = {
  left: 20,
  laneWall: 475, // right edge of the playfield, left edge of the launch lane
  right: 520,
  top: 20,
  centerX: 247.5,
  hordeY: 925,
  drainY: 985,
  laneX: 497,
  laneFloorY: 905,
  laneStartY: 892,
};

export const FLIPPER = {
  leftPivot: { x: 160, y: 860 },
  rightPivot: { x: 335, y: 860 },
  length: 71, // leaves a gap of two ball widths between the tips
  restAngle: 0.52,
  upAngle: -0.5,
  upSpeed: 22, // rad/s
  downSpeed: 16,
  r0: 11,
  r1: 6,
};

// Feel: these are the numbers to play with.
export const PHYS = {
  step: 1 / 600, // seconds; small enough that fast balls can't pass through a flipper
  gravity: 1050,
  maxSpeed: 2200,
  ballR: 10,
  wallBounce: 0.45,
  bumperKick: 480,
  slingKick: 600,
  launchMin: 1000,
  launchMax: 1900,
  chargeRate: 1.1, // full charge in just under a second
};

export const JUMP = {
  side: 340, // minimum sideways speed after a jump
  boost: 120, // added when already moving that way
  up: 420, // minimum upward speed after a jump
  uncurl: 0.4, // seconds the demon stays uncurled (looks only)
};

export const COLORS = {
  bg: 0x0a0612,
  wallDim: 0x3a1a5c,
  wall: 0xb06cff,
  flipper: 0xff3b5c,
  bumper: 0x8a4dff,
  sling: 0x2fd6b5,
  platform: 0xf2c14e,
  horde: 0x8c1028,
  demon: 0x2fd6b5,
  demonSpent: 0x4a5570,
};

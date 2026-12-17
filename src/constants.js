// Screen layout: a HUD strip on top, one whole table below it.
export const VIEW_W = 540;
export const VIEW_H = 1040;
export const HUD_H = 80;

const BALL_R = 13;

// Geometry shared by every table (table space; the camera offsets it by HUD_H).
export const FIELD = {
  left: 20,
  laneWall: 475, // right edge of the playfield, left edge of the launch lane
  right: 520,
  top: 20,
  hordeY: 925,
  laneX: 497,
  laneFloorY: 905,
  laneStartY: 905 - 3 - BALL_R, // resting on the lane floor
};

// Tables are stacked, each above the last, with a pipe running through the space between.
export const TABLE_H = 960;
export const TABLE_GAP = 200;

export const FLIPPER = {
  pivotY: 860,
  length: 71,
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
  ballR: BALL_R,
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

const HORDE = 0x8c1028; // the demon and the horde are the same kind, so they share a color

export const FALL_SPEED = 250; // how fast you drop into the table below

export const COLORS = {
  bg: 0x0a0612,
  hudLine: 0x3a1a5c,
  flipper: 0xff3b5c,
  sling: 0x3a1a5c, // the playfield's one purple, shared with the HUD border and the Inferno's walls
  titlePurple: 0x6245b0, // the lighter purple of the angel's cape, for the title screen and the keyboard, where it reads better
  platform: 0xf2c14e,
  door: 0xe8f0f8,
  horde: HORDE,
  demon: HORDE,
  demonSpent: 0x4a5570,
  lifeLost: 0x2a2138,
};

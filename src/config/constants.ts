// Global tuning constants. Balance numbers that change per-content live in config/*.

export const GRID = {
  cols: 9,
  rows: 5,
  cell: 96, // px per cell
} as const;

/** Hand / draw rules. drawInterval + key income are TUNING TARGETS (GDD §3.5). */
export const HAND = {
  startHand: 5, // dealt at encounter start
  maxHand: 10, // draws pause at this cap
  drawInterval: 4.0, // seconds between draws — TUNE
} as const;

export const KEYS = {
  skyDropAmount: 25,
  skyDropLife: 9, // seconds a sky Key stays collectible
} as const;

/** Back Wall — the run-long error budget (GDD §3.7). */
export const WALL = {
  maxHp: 100,
  leakDamage: 12, // damage when an alien reaches the wall
} as const;

/** Pixel layout on the 1280x720 canvas. */
export const LAYOUT = {
  gridX: 210, // left edge of the grid (Back Wall sits just left of this)
  gridY: 70, // top edge of the grid
  handY: 596, // top edge of the hand row
  cardW: 104,
  cardH: 116,
  hudX: 16,
} as const;

export const TICK_HZ = 60;
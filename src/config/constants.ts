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

/** Pixel layout — PORTRAIT-FIRST: the design canvas is 720x1280 (see main.ts).
 *  Wide/desktop screens pillarbox the same portrait canvas (secondary). */
export const LAYOUT = {
  lawnX: 70, // left edge of the lawn (side margins hold scenery)
  lawnY: 210, // top edge of the lawn (taller sky band for saucer spawns)
  cellW: 116, // width per lane (grid rows map across x)
  cellH: 110, // height per depth step (grid cols map down y)
  handY: 1300, // top of the 5x2 hand grid
  cardW: 132,
  cardH: 104,
  hudX: 16,
} as const;

export const TICK_HZ = 60;
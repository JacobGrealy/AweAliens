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
  lawnX: 10, // left edge of the lawn
  lawnY: 96, // top edge of the lawn (aliens spawn up here, march down)
  cellW: 140, // width per lane (grid rows map across x)
  cellH: 128, // height per depth step (grid cols map down y)
  handY: 1320, // top of the hand fan
  cardW: 196,
  cardH: 200,
  handStep: 140, // horizontal overlap step for the hand fan
  hudX: 16,
} as const;

export const TICK_HZ = 60;
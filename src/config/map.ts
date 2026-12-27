import type { MapWeights } from '../core/mapgen';

/** Rows per run map (row 0 = battle on-ramp, last row = boss). */
export const MAP_ROWS = 12;

/** Weights for middle-row type assignment. battle/elite split the fixed
 *  battle budget; shop/rest/treasure are filler. */
export const MAP_WEIGHTS: MapWeights = { battle: 3, elite: 1, shop: 3, rest: 2, treasure: 2 };
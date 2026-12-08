import { HUMAN_TARGET_GRID_DISTANCES } from "../target-grid/HUMAN_TARGET_GRID_DISTANCES";

/**
 * The shares of the named distances.
 */
export const HUMAN_VARIATION_PLACE_DISTANCES: readonly number[] = [
  HUMAN_TARGET_GRID_DISTANCES.close,
  HUMAN_TARGET_GRID_DISTANCES.near,
  HUMAN_TARGET_GRID_DISTANCES.mid,
  HUMAN_TARGET_GRID_DISTANCES.far,
];

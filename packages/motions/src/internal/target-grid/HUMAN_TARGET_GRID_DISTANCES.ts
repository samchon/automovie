import type { IAutoMovieMotionHumanTargetGrid } from "@automovie/interface";

/**
 * The share of the arm (upper arm and forearm) each distance name is: `close`
 * at 0.1 (`raiseHand`), `near` at 0.25 (`wave`), `mid` at 0.6
 * (`HUMAN_TARGET_DEFAULTS.desk`), `far` at 0.8
 * (`HUMAN_TARGET_DEFAULTS.ahead`, `stopPalm`).
 */
export const HUMAN_TARGET_GRID_DISTANCES: Readonly<
  Record<IAutoMovieMotionHumanTargetGrid.Distance, number>
> = {
  close: 0.1,
  near: 0.25,
  mid: 0.6,
  far: 0.8,
};

import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanGait } from "@automovie/interface";

/**
 * Each pace's Froude number: the metabolic minimum of ordinary limbs (PMID
 * 21653821) and the slow and fast outdoor paces of healthy adults, 0.82 and
 * 1.72 m/s at the reference hip of 0.93 m (Murtagh et al. 2021, Sports Med
 * 51:125).
 */
export const FROUDE: Readonly<Record<IAutoMovieMotionHumanGait.WalkPace, number>> = {
  slow: (0.82 * 0.82) / (AutoMovieEngineGravity.STANDARD * 0.93),
  normal: 0.25,
  fast: (1.72 * 1.72) / (AutoMovieEngineGravity.STANDARD * 0.93),
};
